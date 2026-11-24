import { useEffect, useRef, useState } from 'react'
import { Users } from 'lucide-react'
import { CLOSE_MIN, DURATIONS, OPEN_MIN, TIMELINE_END, bookedRange, minsToLabel, slotStatus, todayStr } from '../../utils/bookingSlots'

const SPAN = TIMELINE_END - OPEN_MIN
const SNAP = 15   //οι ώρες έναρξης είναι ανά τέταρτο
const pct = (m) => `${((m - OPEN_MIN) / SPAN) * 100}%`
const widthPct = (from, to) => ((to - from) / SPAN) * 100

const hours = []
for (let m = OPEN_MIN; m < TIMELINE_END; m += 60) hours.push(m)

//Κλεισμένο = κόκκινες ρίγες, ανοιχτό ματς = λαχανί ρίγες με διακεκομμένο περίγραμμα, παρελθόν = αχνές γκρι ρίγες
const BOOKED_BG = 'repeating-linear-gradient(135deg, rgba(248,113,113,.9) 0 6px, rgba(220,38,38,.8) 6px 12px)'
const OPEN_BG = 'repeating-linear-gradient(135deg, rgba(163,230,53,.32) 0 6px, rgba(163,230,53,.12) 6px 12px)'
const PAST_BG = 'repeating-linear-gradient(135deg, rgba(255,255,255,.07) 0 4px, transparent 4px 8px)'

//Στο κινητό το χρονοδιάγραμμα έχει σταθερό πλάτος 640px και κάνει οριζόντιο scroll (τα ονόματα μένουν σταθερά αριστερά)
const shortName = (n) => String(n).replace(/\s*court\s*/i, ' ').trim()

function useIsMobile() {
    const query = '(max-width: 639px)'
    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
    useEffect(() => {
        const mq = window.matchMedia(query)
        const onChange = (e) => setIsMobile(e.matches)
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [])
    return isMobile
}

//Μίνι χρονοδιάγραμμα της ημέρας: ελεύθερες ώρες (αχνό πράσινο), κλεισμένες (κόκκινο), ανοιχτά ματς (λαχανί, με θέσεις) και η επιλογή σου.
//rows: [{id, name, booked, open: [{id, startMs, spots}]}] - selection: { courtId, from, to } | null
//Αν δοθεί onPick, το χρονοδιάγραμμα γίνεται επιλογέας: κλικ σε ελεύθερο σημείο = έναρξη (με την τρέχουσα διάρκεια),
//σύρσιμο = έναρξη + διάρκεια (60/90/120'). onPick({ courtId, from, duration })
//onClear: απλό κλικ πάνω στην ήδη επιλεγμένη μπάρα την αποεπιλέγει
function DayMiniTimeline({ rows, date, selection, now, duration = 60, onPick, onClear, onOpenMatchClick, highlightId }) {
    const [hover, setHover] = useState(null)   // { rowId, from, ok }
    const [drag, setDrag] = useState(null)     // { rowId, anchor, end }
    const isMobile = useIsMobile()
    const scrollRef = useRef(null)

    //Στο κινητό φέρνουμε στο κέντρο της οθόνης την επιλογή (ή την ώρα "τώρα" αν δεν υπάρχει επιλογή)
    useEffect(() => {
        const c = scrollRef.current
        if (!c || c.scrollWidth <= c.clientWidth) return
        const dd = new Date(now)
        const nm = dd.getHours() * 60 + dd.getMinutes()
        const mins = selection ? selection.from : date === todayStr() && nm >= OPEN_MIN && nm < TIMELINE_END ? nm : OPEN_MIN
        const x = ((mins - OPEN_MIN) / SPAN) * c.firstElementChild.scrollWidth
        c.scrollTo({ left: Math.max(0, x - c.clientWidth / 3), behavior: selection ? 'smooth' : 'auto' })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selection?.from, selection?.courtId, date, rows.length])

    if (!rows.length) return null

    const interactive = typeof onPick === 'function'
    const d = new Date(now)
    const nowMin = d.getHours() * 60 + d.getMinutes()
    const isToday = date === todayStr()
    const showNow = isToday && nowMin >= OPEN_MIN && nowMin < TIMELINE_END
    const pastTo = isToday ? Math.min(Math.max(nowMin, OPEN_MIN), TIMELINE_END) : OPEN_MIN
    const hasOpen = rows.some((r) => r.open?.length)

    //Χωράει κράτηση διάρκειας dur που ξεκινά στο mins, στο γήπεδο της γραμμής;
    const canStart = (row, mins, dur) =>
        mins >= OPEN_MIN && mins < CLOSE_MIN &&
        slotStatus({ date, mins, duration: dur, bookedLists: [row.booked], now }) === 'free'

    //Θέση του δείκτη πάνω στη μπάρα -> λεπτά της ημέρας
    const minsAt = (e) => {
        const r = e.currentTarget.getBoundingClientRect()
        const x = Math.min(Math.max(e.clientX - r.left, 0), r.width)
        return OPEN_MIN + (x / r.width) * SPAN
    }

    const handleDown = (e, row) => {
        if (!interactive || e.button > 0 || e.target.closest('[data-open-block]')) return
        const raw = minsAt(e)
        const m = Math.floor(raw / SNAP) * SNAP
        //κλικ μέσα στην τρέχουσα επιλογή: αν δεν γίνει σύρσιμο, θα την καθαρίσουμε στο handleUp
        const onSelection = !!onClear && !!selection && String(selection.courtId) === String(row.id) &&
            raw >= selection.from && raw < Math.min(selection.to, TIMELINE_END)
        if (!onSelection && !canStart(row, m, DURATIONS[0])) return   //ούτε η μικρότερη διάρκεια δεν χωράει εκεί
        e.currentTarget.setPointerCapture(e.pointerId)
        setHover(null)
        setDrag({ rowId: row.id, anchor: m, end: m + SNAP, clearOnClick: onSelection })
    }

    const handleMove = (e, row) => {
        if (!interactive) return
        const raw = minsAt(e)
        if (drag) {
            if (drag.rowId !== row.id) return
            const end = Math.min(Math.max(Math.ceil(raw / SNAP) * SNAP, drag.anchor + SNAP), TIMELINE_END)
            if (end !== drag.end) setDrag({ ...drag, end })
            return
        }
        const m = Math.floor(raw / SNAP) * SNAP
        const ok = canStart(row, m, duration)
        if (!hover || hover.rowId !== row.id || hover.from !== m || hover.ok !== ok) setHover({ rowId: row.id, from: m, ok })
    }

    const handleUp = (row) => {
        if (!drag || drag.rowId !== row.id) return
        const len = drag.end - drag.anchor
        if (drag.clearOnClick && len < 30) {
            setDrag(null)
            onClear()
            return
        }
        const desc = [...DURATIONS].reverse()
        //σύρσιμο (>=30'): η μεγαλύτερη διάρκεια που χωράει στο τμήμα που σύρθηκε. Απλό κλικ: η τρέχουσα διάρκεια (ή μικρότερη αν δεν χωράει)
        const wanted = len >= 30 ? desc.filter((x) => x <= len) : [duration, ...desc.filter((x) => x < duration)]
        const picked = wanted.find((x) => canStart(row, drag.anchor, x))
        const from = drag.anchor
        setDrag(null)
        if (picked) onPick({ courtId: row.id, from, duration: picked })
    }

    const ghostBlock = (from, to, strong) => {
        const w = widthPct(from, Math.min(to, TIMELINE_END))
        return (
            <div
                className={`pointer-events-none absolute inset-y-1 rounded-md border border-dashed border-brand-accent/80 flex items-center justify-center overflow-hidden text-[11px] font-semibold text-brand-accent tabular-nums ${strong ? 'bg-brand-accent/40' : 'bg-brand-accent/20'}`}
                style={{ left: pct(from), width: `${w}%` }}
            >
                {w >= 10 ? `${minsToLabel(from)}–${minsToLabel(Math.min(to, TIMELINE_END))}` : '+'}
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex gap-2 sm:gap-2.5">
                {/* ονόματα γηπέδων: σταθερή στήλη, δεν κάνει scroll */}
                <div className="w-[72px] sm:w-24 shrink-0 space-y-2">
                    <div className="h-4" />
                    {rows.map((r) => {
                        const isSel = selection && String(selection.courtId) === String(r.id)
                        return (
                            <div key={r.id} className="h-10 sm:h-9 flex items-center">
                                <span className={`truncate text-[11px] sm:text-xs font-semibold ${isSel ? 'text-brand-accent' : 'text-slate-200'}`} title={r.name}>
                                    <span className="sm:hidden">{shortName(r.name)}</span>
                                    <span className="hidden sm:inline">{r.name}</span>
                                </span>
                            </div>
                        )
                    })}
                </div>

                <div ref={scrollRef} className="relative flex-1 min-w-0 overflow-x-auto sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="min-w-[640px] sm:min-w-0 px-2.5 sm:px-0 space-y-2">
                        <div className="relative h-4 text-[10px] text-slate-400">
                            {hours.map((m) => (
                                <span key={m} className="absolute -translate-x-1/2 tabular-nums" style={{ left: pct(m) }}>
                                    {String(m / 60).padStart(2, '0')}
                                </span>
                            ))}
                        </div>

            {rows.map((r) => {
                const isSelectedRow = selection && String(selection.courtId) === String(r.id)
                return (
                    <div key={r.id}>
                        <div
                            className="relative h-10 sm:h-9 rounded-lg border border-zinc-800 bg-brand-accent/[0.07] overflow-hidden select-none"
                            style={{
                                //desktop: σύρσιμο = διάρκεια. Κινητό: το δάχτυλο κάνει scroll (πλάγια και κάθετα), το πάτημα διαλέγει ώρα έναρξης
                                touchAction: interactive ? (isMobile ? 'pan-x pan-y' : 'pan-y') : undefined,
                                cursor: drag?.rowId === r.id ? 'ew-resize' : hover?.rowId === r.id && hover.ok ? 'pointer' : 'default',
                            }}
                            onPointerDown={(e) => handleDown(e, r)}
                            onPointerMove={(e) => handleMove(e, r)}
                            onPointerUp={() => handleUp(r)}
                            onPointerCancel={() => setDrag(null)}
                            onPointerLeave={() => !drag && setHover(null)}
                        >
                            {hours.slice(1).map((m) => (
                                <div key={m} className="absolute inset-y-0 w-px bg-white/10" style={{ left: pct(m) }} />
                            ))}

                            {pastTo > OPEN_MIN && (
                                <div className="absolute inset-y-0" style={{ left: 0, width: `${widthPct(OPEN_MIN, pastTo)}%`, background: PAST_BG }} />
                            )}

                            {r.booked.map((b, i) => {
                                const { from, to } = bookedRange(b, date)
                                if (to <= from) return null
                                const w = widthPct(from, to)
                                const startMs = new Date(b.startTime).getTime()
                                const om = r.open?.find((o) => Math.abs(o.startMs - startMs) < 60000)

                                //Ανοιχτό ματς: κλικ για να το δεις στη λίστα
                                if (om) {
                                    const highlighted = highlightId === om.id
                                    const spotsText = `${om.spots} ${om.spots === 1 ? 'θέση' : 'θέσεις'}`
                                    return (
                                        <button
                                            key={i}
                                            type="button"
                                            data-open-block
                                            onClick={() => onOpenMatchClick?.(om.id)}
                                            title={`Ανοιχτό ματς ${minsToLabel(from)}–${minsToLabel(to)} · ${spotsText}`}
                                            className={`absolute inset-y-1 rounded-md border-2 border-dashed flex items-center justify-center gap-1 overflow-hidden text-[11px] font-bold text-white tabular-nums cursor-pointer [text-shadow:0_1px_2px_rgba(0,0,0,.8)] transition-shadow ${
                                                highlighted ? 'border-white shadow-[0_0_0_2px_rgba(163,230,53,.9)]' : 'border-lime-300/80 hover:border-white'
                                            }`}
                                            style={{ left: pct(from), width: `${w}%`, background: OPEN_BG }}
                                        >
                                            {w >= 7 && <Users size={12} className="shrink-0" />}
                                            {w >= 16 ? `${minsToLabel(from)} · +${om.spots}` : w >= 7 ? `+${om.spots}` : null}
                                        </button>
                                    )
                                }

                                return (
                                    <div
                                        key={i}
                                        title={`Κλεισμένο ${minsToLabel(from)}–${minsToLabel(to)}`}
                                        className="absolute inset-y-1 rounded-md border border-red-300/70 flex items-center justify-center overflow-hidden text-[11px] font-bold text-white tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,.7)]"
                                        style={{ left: pct(from), width: `${w}%`, background: BOOKED_BG }}
                                    >
                                        {w >= 16 ? `${minsToLabel(from)}–${minsToLabel(to)}` : w >= 8 ? minsToLabel(from) : null}
                                    </div>
                                )
                            })}

                            {/* Προεπισκόπηση: με το ποντίκι από πάνω (τρέχουσα διάρκεια) ή όσο σύρεις */}
                            {!drag && hover?.rowId === r.id && hover.ok && ghostBlock(hover.from, hover.from + duration, false)}
                            {drag?.rowId === r.id && ghostBlock(drag.anchor, drag.end, true)}

                            {isSelectedRow && (() => {
                                const to = Math.min(selection.to, TIMELINE_END)
                                const w = widthPct(selection.from, to)
                                return (
                                    <div
                                        className="pointer-events-none absolute inset-y-1 rounded-md bg-brand-accent shadow-[0_0_12px_rgba(163,230,53,.55)] flex items-center justify-center overflow-hidden text-[11px] font-bold text-black tabular-nums"
                                        style={{ left: pct(selection.from), width: `${w}%` }}
                                    >
                                        {w >= 8 ? minsToLabel(selection.from) : null}
                                    </div>
                                )
                            })()}

                            {showNow && <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/80" style={{ left: pct(nowMin) }} />}
                        </div>
                    </div>
                )
            })}
                    </div>
                </div>
            </div>

            <div>
                <div className="space-y-1.5">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                        <span className="flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded-sm border border-red-300/70" style={{ background: BOOKED_BG }} /> Κλεισμένο</span>
                        {hasOpen && (
                            <span className="flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded-sm border border-dashed border-lime-300/80" style={{ background: OPEN_BG }} /> Ανοιχτό ματς (θέσεις)</span>
                        )}
                        <span className="flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded-sm border border-zinc-700 bg-brand-accent/[0.12]" /> Ελεύθερο</span>
                        <span className="flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded-sm bg-brand-accent" /> Η επιλογή σου</span>
                        {showNow && <span className="flex items-center gap-1.5"><i className="inline-block w-0.5 h-3 bg-white/80" /> Τώρα</span>}
                    </div>
                    {interactive && (
                        <p className="text-[11px] text-slate-400">
                            <span className="sm:hidden">Πάτα σε ελεύθερο σημείο για έναρξη. Σύρε πλάγια για να δεις όλη τη μέρα.</span>
                            <span className="hidden sm:inline">Κλικ σε ελεύθερο σημείο για έναρξη, ή σύρε για να ορίσεις και τη διάρκεια.</span>
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default DayMiniTimeline