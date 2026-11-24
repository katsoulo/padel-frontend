import { Users } from 'lucide-react'
import { OPEN_MIN, CLOSE_MIN, minsToLabel } from '../../utils/bookingSlots'

const HOURS = []
for (let h = OPEN_MIN / 60; h < CLOSE_MIN / 60; h++) HOURS.push(h)
const MINUTES = [0, 15, 30, 45]

//Κινητό: η ετικέτα πάνω από τα κουμπιά, 7 ώρες ανά γραμμή (2 γραμμές) και 4 λεπτά σε ίσες στήλες. Από sm και πάνω όπως πριν.
const rowClass = 'space-y-1.5 sm:space-y-0 sm:grid sm:grid-cols-[52px_1fr] sm:gap-x-2.5 sm:items-center'
const hoursClass = 'grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(54px,1fr))]'
const minutesClass = 'grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(4,minmax(0,80px))]'

const chipClass = ({ selected, disabled }) => {
    if (selected) return 'bg-brand-accent text-black font-bold'
    if (disabled) return 'bg-zinc-900/40 text-zinc-500 line-through cursor-not-allowed'
    return 'bg-zinc-700/60 text-white hover:bg-zinc-600/80 cursor-pointer'
}

//Ώρα που είναι πιασμένη αλλά ξεκινά ανοιχτό ματς: δεν κλείνεται, αλλά δείχνει το ματς (λαχανί διακεκομμένο)
const openChipClass = 'border border-dashed border-lime-300/70 bg-brand-accent/10 text-lime-200 hover:bg-brand-accent/20 cursor-pointer'

//Επιλογή ώρας έναρξης σε δύο βήματα: πρώτα η ώρα, μετά τα λεπτά (00/15/30/45) - μένει συμπαγές ακόμα και με τετάρτα
//openHours: Set με τις ώρες (0-23) στις οποίες ξεκινά ανοιχτό ματς - onOpenHour(h): κλικ σε τέτοια ώρα
function TimeSlotGrid({ statusOf, startMins, duration, onPick, firstFree, loading, openHours, onOpenHour }) {
    if (loading) {
        return (
            <div className={hoursClass} aria-busy="true">
                {HOURS.map((h) => <div key={h} className="h-11 sm:h-10 rounded-lg bg-zinc-700/40 animate-pulse" />)}
            </div>
        )
    }

    const selHour = startMins != null ? Math.floor(startMins / 60) : null
    const selMin = startMins != null ? startMins % 60 : null
    const hourHasFree = (h) => MINUTES.some((m) => statusOf(h * 60 + m) === 'free')
    const hasOpen = (h) => !!openHours?.has(h)
    const anyOpen = HOURS.some(hasOpen)

    //Όταν αλλάζεις ώρα κρατάμε τα ίδια λεπτά αν είναι ελεύθερα, αλλιώς πάμε στο πρώτο ελεύθερο τέταρτο
    //Κλικ σε ήδη επιλεγμένη ώρα = αποεπιλογή (καθαρίζει την ώρα έναρξης)
    const pickHour = (h) => {
        if (h === selHour) return onPick(null)
        const preferred = selMin ?? 0
        if (statusOf(h * 60 + preferred) === 'free') return onPick(h * 60 + preferred)
        const m = MINUTES.find((x) => statusOf(h * 60 + x) === 'free')
        if (m != null) onPick(h * 60 + m)
    }

    return (
        <div className="space-y-3">
            {firstFree != null ? (
                <button type="button" onClick={() => onPick(firstFree)} className="text-sm text-brand-accent hover:underline cursor-pointer">
                    Πρώτη ελεύθερη ώρα: <span className="font-semibold">{minsToLabel(firstFree)}</span>
                </button>
            ) : (
                <p className="text-sm text-red-400">Δεν υπάρχει ελεύθερη ώρα για {duration} λεπτά αυτή τη μέρα.</p>
            )}

            <div className={rowClass}>
                <span className="text-xs text-slate-300">Ώρα</span>
                <div className={hoursClass}>
                    {HOURS.map((h) => {
                        const selected = h === selHour
                        const disabled = !selected && !hourHasFree(h)
                        const open = hasOpen(h)
                        const label = String(h).padStart(2, '0')

                        //Πιασμένη ώρα με ανοιχτό ματς: κλικ = δες το ματς στη λίστα
                        if (disabled && open) {
                            return (
                                <button
                                    key={h}
                                    type="button"
                                    onClick={() => onOpenHour?.(h)}
                                    title="Ανοιχτό ματς σε αυτή την ώρα"
                                    className={`relative h-11 sm:h-10 rounded-lg text-sm tabular-nums transition-colors ${openChipClass}`}
                                >
                                    {label}
                                    <Users size={10} className="absolute top-1 right-1" />
                                </button>
                            )
                        }

                        return (
                            <button
                                key={h}
                                type="button"
                                disabled={disabled}
                                aria-pressed={selected}
                                title={selected ? 'Πάτα ξανά για αποεπιλογή' : undefined}
                                onClick={() => pickHour(h)}
                                className={`relative h-11 sm:h-10 rounded-lg text-sm tabular-nums transition-colors ${chipClass({ selected, disabled })}`}
                            >
                                {label}
                                {open && (
                                    <span
                                        title="Ξεκινά ανοιχτό ματς"
                                        className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${selected ? 'bg-black/70' : 'bg-brand-accent'}`}
                                    />
                                )}
                            </button>
                        )
                    })}
                </div>
            </div>

            <div className={rowClass}>
                <span className="text-xs text-slate-300">Λεπτά</span>
                <div className={minutesClass}>
                    {MINUTES.map((m) => {
                        const selected = selMin === m
                        const disabled = !selected && (selHour == null || statusOf(selHour * 60 + m) !== 'free')
                        return (
                            <button
                                key={m}
                                type="button"
                                disabled={disabled}
                                aria-pressed={selected}
                                onClick={() => onPick(selHour * 60 + m)}
                                className={`h-11 sm:h-10 rounded-lg text-sm tabular-nums transition-colors ${chipClass({ selected, disabled })}`}
                            >
                                :{String(m).padStart(2, '0')}
                            </button>
                        )
                    })}
                </div>
            </div>

            {anyOpen && (
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Users size={11} className="text-brand-accent" /> Οι ώρες με λαχανί σήμανση έχουν ανοιχτό ματς που ψάχνει παίκτες.
                </p>
            )}
        </div>
    )
}

export default TimeSlotGrid