import { useEffect, useRef } from 'react'
import { Shuffle, Users } from 'lucide-react'
import { getCourtImage } from '../../utils/courtImages'
import { courtTypeLabel } from '../../utils/bookingSlots'

//Σειρά εμφάνισης: πρώτα τα padel, μετά τένις και 5x5, και στο τέλος τα "όποιο είναι ελεύθερο"
const rank = (c) => (c.type === 'PADEL' ? 0 : c.type === 'TENNIS' ? 1 : 2)
const byOrder = (a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name), 'el', { numeric: true })

const base = 'flex items-center gap-3 p-2.5 rounded-xl border text-left cursor-pointer transition-colors'
const cardClass = (selected) => `${base} ${
    selected ? 'border-brand-accent bg-brand-accent/15' : 'border-zinc-600 bg-zinc-700/50 hover:bg-zinc-600/70'
}`

//Κάρτες γηπέδων με διαθεσιμότητα της επιλεγμένης ημέρας.
//summaries: { [courtId | 'any:TYPE']: { count } | undefined (ακόμα φορτώνει) }
//openCounts: { [courtId | 'any:TYPE']: πόσα ανοιχτά ματς (που ψάχνουν παίκτες) έχει η επιλεγμένη μέρα }
//Το "όποιο είναι ελεύθερο" υπάρχει ανά τύπο γηπέδου (π.χ. όποιο Padel), για τύπους με 2+ γήπεδα
function CourtPicker({ courts, value, onChange, summaries, openCounts = {} }) {
    const ref = useRef(null)

    //στο κινητό τα γήπεδα είναι οριζόντια λωρίδα (swipe): το επιλεγμένο έρχεται στο κέντρο
    useEffect(() => {
        const c = ref.current
        const el = c?.querySelector('[aria-checked="true"]')
        if (!c || !el || c.scrollWidth <= c.clientWidth) return
        c.scrollTo({ left: el.offsetLeft - (c.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
    }, [value])

    const availability = (key) => {
        const s = summaries[key]
        if (!s) return <span className="text-xs text-slate-400">Έλεγχος διαθεσιμότητας…</span>
        if (s.count === 0) return <span className="text-xs text-red-400">Δεν υπάρχει ελεύθερη ώρα</span>
        return (
            <span className="text-xs text-emerald-400">
                {s.count} {s.count === 1 ? 'ελεύθερη ώρα' : 'ελεύθερες ώρες'}
            </span>
        )
    }

    //ελεύθερες ώρες + (αν υπάρχουν) ανοιχτά ματς της μέρας
    const status = (key) => {
        const n = openCounts[key] ?? 0
        return (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {availability(key)}
                {n > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent">
                        <Users size={12} />
                        {n} {n === 1 ? 'ανοιχτό ματς' : 'ανοιχτά ματς'}
                    </span>
                )}
            </span>
        )
    }

    const courtCard = (c) => {
        const selected = value === String(c.id)
        return (
            <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(String(c.id))}
                className={`${cardClass(selected)} w-[240px] shrink-0 snap-start sm:w-auto sm:shrink`}
            >
                <img src={getCourtImage(c)} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                <span className="min-w-0">
                    <span className="block text-white text-sm font-semibold truncate">{c.name}</span>
                    <span className="block text-slate-400 text-xs truncate">
                        {c.type}{c.pricePerHour != null ? ` · ${c.pricePerHour}€/ώρα` : ''}
                    </span>
                    {status(String(c.id))}
                </span>
            </button>
        )
    }

    const sorted = [...courts].sort(byOrder)
    const padel = sorted.filter((c) => rank(c) === 0)
    const others = sorted.filter((c) => rank(c) > 0)
    //σε πλατιά οθόνη το πλαίσιο των γηπέδων είναι στενή στήλη, οπότε μία κάρτα ανά γραμμή
    //στο κινητό οι ομάδες γηπέδων "διαλύονται" (contents) ώστε όλες οι κάρτες να είναι σε μία οριζόντια λωρίδα
    const grid = 'contents sm:grid sm:grid-cols-2 xl:grid-cols-1 sm:gap-2'

    //τύποι με τουλάχιστον 2 γήπεδα
    const anyTypes = [...new Set(sorted.map((c) => c.type))].filter((t) => sorted.filter((c) => c.type === t).length > 1)

    return (
        <div ref={ref} role="radiogroup" aria-label="Γήπεδο" className="relative flex gap-2 overflow-x-auto snap-x pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:block sm:space-y-2 sm:overflow-visible sm:pb-0">
            {padel.length > 0 && <div className={grid}>{padel.map(courtCard)}</div>}
            {others.length > 0 && <div className={grid}>{others.map(courtCard)}</div>}

            {anyTypes.map((type) => {
                const key = `any:${type}`
                return (
                    <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={value === key}
                        onClick={() => onChange(key)}
                        className={`${cardClass(value === key)} w-[240px] shrink-0 snap-start sm:w-full justify-center`}
                    >
                        <span className="w-10 h-10 rounded-lg bg-brand-accent/20 text-brand-accent flex items-center justify-center shrink-0">
                            <Shuffle size={20} />
                        </span>
                        <span className="min-w-0">
                            <span className="block text-white text-sm font-semibold">Όποιο {courtTypeLabel(type)} είναι ελεύθερο</span>
                            {status(key)}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}

export default CourtPicker