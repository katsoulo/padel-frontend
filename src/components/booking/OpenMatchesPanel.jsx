import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Users } from 'lucide-react'
import Avatar from '../Avatar'
import TopGlowLine from '../TopGlowLine'
import { matchTimeLabel } from '../../utils/bookingSlots'

//Κάρτα με τα ανοιχτά ματς της μέρας (που ψάχνουν παίκτες). Ο owner μπορεί να βάλει τον πελάτη του σε ένα από αυτά
//αντί να κλείσει νέο γήπεδο.
//matches: [{ ...matchRequest, cid, spots }] - highlightId: ματς που επιλέχθηκε από το χρονοδιάγραμμα / το grid ωρών
function OpenMatchesPanel({ matches, selectedPlayer, customerMode, highlightId, addingId, error, onAdd }) {
    const listRef = useRef(null)
    //Μαζεύεται/ανοίγει με το βελάκι ΜΟΝΟ σε κινητό/tablet (κάτω από lg). Στο desktop είναι πάντα ανοιχτό (το βελάκι κρύβεται με CSS).
    //Στο κινητό (εκεί που είναι μέσα στη ροή της σελίδας) ξεκινά μαζεμένο
    const [open, setOpen] = useState(() => !(typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches))

    //Όταν επιλεγεί ματς από το χρονοδιάγραμμα ανοίγει η κάρτα και η λίστα κυλάει (μόνο η ίδια, όχι η σελίδα) πάνω του
    useEffect(() => {
        if (highlightId != null) setOpen(true)
    }, [highlightId])

    useEffect(() => {
        const list = listRef.current
        if (!list || highlightId == null) return
        const el = list.querySelector(`[data-match-id="${highlightId}"]`)
        if (el) list.scrollTo({ top: Math.max(el.offsetTop - 8, 0), behavior: 'smooth' })
    }, [highlightId, open])

    const isRegistered = customerMode === 'registered'
    const hint = !isRegistered
        ? 'Η προσθήκη σε ματς γίνεται μόνο για εγγεγραμμένους παίκτες.'
        : selectedPlayer
            ? 'Πάτα «Προσθήκη παίκτη» για να βάλεις τον πελάτη (και συμπαίκτη του) σε ένα από αυτά αντί να κλείσεις νέο γήπεδο.'
            : 'Διάλεξε πελάτη για να τον βάλεις σε ένα από αυτά.'

    const seat = (key, p) => (
        <Avatar
            key={key}
            name={p?.fullName ?? p?.guestName}
            avatarUrl={p?.avatarUrl}
            size="w-7 h-7"
            textSize="text-[10px]"
        />
    )

    return (
        <section data-open-matches-panel className="relative bg-zinc-800/80 rounded-xl p-4 border border-white/10 ring-1 ring-brand-accent/10 card-grain">
            <TopGlowLine />
            <h2>
                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    aria-expanded={open}
                    className="w-full flex items-center gap-2 text-white text-base font-semibold text-left cursor-pointer lg:pointer-events-none lg:cursor-default"
                >
                    <Users size={16} className="text-brand-accent" />
                    Ανοιχτά ματς
                    <span className="ml-auto rounded-full bg-brand-accent/15 px-2 py-0.5 text-xs font-bold text-brand-accent">{matches.length}</span>
                    <ChevronDown size={18} className={`lg:hidden shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
            </h2>

            {/* Κάτω από lg κρύβεται όταν είναι μαζεμένο, στο desktop φαίνεται πάντα */}
            <div className={`${open ? '' : 'hidden'} lg:block`}>
            <p className="mt-1 mb-3 text-xs text-slate-400">{hint}</p>

            <ul ref={listRef} className="relative space-y-2 overflow-y-auto pr-2 max-h-72 lg:max-h-[max(140px,calc(100vh-640px))] [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.22)_transparent]">
                {matches.map((m) => {
                    const highlighted = highlightId === m.id
                    const alreadyIn = !!selectedPlayer && (
                        m.creator?.id === selectedPlayer.id ||
                        (m.participants ?? []).some((p) => p.user?.id === selectedPlayer.id)
                    )
                    const adding = addingId === m.id
                    const canAdd = isRegistered && !!selectedPlayer && !alreadyIn && addingId == null
                    const players = [m.creator, ...(m.participants ?? []).map((p) => p.user ?? { guestName: p.guestName })].filter(Boolean)

                    return (
                        <li
                            key={m.id}
                            data-match-id={m.id}
                            className={`rounded-xl border p-3 transition-colors ${
                                highlighted ? 'border-brand-accent bg-brand-accent/10' : 'border-zinc-700 bg-zinc-900/40'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-white text-sm font-bold tabular-nums">{matchTimeLabel(m)}</p>
                                    <p className="truncate text-xs text-slate-400">{m.court?.name}</p>
                                </div>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    m.isFriendlyMatchRequest ? 'bg-sky-500/15 text-sky-300' : 'bg-amber-500/15 text-amber-300'
                                }`}>
                                    {m.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                </span>
                            </div>

                            <div className="mt-2 flex items-center gap-1.5">
                                {players.map((p, i) => seat(i, p))}
                                {Array.from({ length: m.spots }).map((_, i) => (
                                    <span key={`e${i}`} className="w-7 h-7 rounded-full border-2 border-dashed border-lime-300/60" aria-hidden="true" />
                                ))}
                                <span className="ml-1 text-xs font-semibold text-brand-accent">
                                    {m.spots} {m.spots === 1 ? 'θέση' : 'θέσεις'}
                                </span>
                            </div>

                            <button
                                type="button"
                                disabled={!canAdd}
                                onClick={() => onAdd(m)}
                                className="mt-3 w-full rounded-lg bg-brand-accent px-3 py-2 text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover cursor-pointer disabled:cursor-not-allowed disabled:bg-zinc-700/60 disabled:text-slate-400"
                            >
                                {adding
                                    ? 'Προσθήκη…'
                                    : alreadyIn
                                        ? 'Είναι ήδη στο ματς'
                                        : isRegistered && selectedPlayer
                                            ? 'Προσθήκη παίκτη'
                                            : 'Διάλεξε πελάτη'}
                            </button>
                        </li>
                    )
                })}
            </ul>
            </div>

            {error && (
                <p role="alert" className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</p>
            )}
        </section>
    )
}

export default OpenMatchesPanel