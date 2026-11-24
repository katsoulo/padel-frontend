import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, parseDateStr, todayStr } from '../../utils/bookingSlots'

const DAYS = 7
const MOBILE_DAYS = 14   //στο κινητό δεν υπάρχουν βελάκια: η λωρίδα σέρνεται (swipe), οπότε δείχνουμε 14 μέρες
const diffDays = (a, b) => Math.round((parseDateStr(b) - parseDateStr(a)) / 86400000)

const arrowClass = 'w-9 shrink-0 rounded-xl bg-zinc-700/60 text-slate-200 hover:bg-zinc-600/80 disabled:opacity-30 disabled:cursor-not-allowed hidden sm:flex items-center justify-center cursor-pointer transition-colors'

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

//7 ημέρες με βελάκια για επόμενη/προηγούμενη εβδομάδα (χωρίς scrollbar) + ημερολόγιο για οποιαδήποτε άλλη μέρα
function DateStrip({ value, onChange }) {
    const today = todayStr()
    const [offset, setOffset] = useState(() => {
        const d = diffDays(today, value)
        return d >= DAYS ? d - 3 : 0
    })
    const pickerRef = useRef(null)
    const stripRef = useRef(null)
    const isMobile = useIsMobile()
    const count = isMobile ? MOBILE_DAYS : DAYS
    const days = Array.from({ length: count }, (_, i) => addDays(today, offset + i))

    const pick = (dateStr) => {
        onChange(dateStr)
        const d = diffDays(today, dateStr)
        if (d < offset || d >= offset + count) setOffset(Math.max(0, d - 3))
    }

    //στο κινητό η επιλεγμένη μέρα έρχεται στο κέντρο της λωρίδας
    useEffect(() => {
        if (!isMobile) return
        const c = stripRef.current
        const el = c?.querySelector('[aria-pressed="true"]')
        if (c && el) c.scrollTo({ left: el.offsetLeft - (c.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
    }, [value, offset, isMobile])

    const openPicker = () => {
        const el = pickerRef.current
        if (!el) return
        try { el.showPicker() } catch { el.click() }
    }

    const label = (dateStr) => {
        if (dateStr === today) return 'Σήμερα'
        if (dateStr === addDays(today, 1)) return 'Αύριο'
        return parseDateStr(dateStr).toLocaleDateString('el-GR', { weekday: 'short' })
    }

    return (
        <div className="flex items-stretch gap-2">
            <button type="button" aria-label="Προηγούμενες μέρες" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - DAYS))} className={arrowClass}>
                <ChevronLeft size={18} />
            </button>

            <div ref={stripRef} className="relative flex-1 min-w-0 flex gap-2 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {days.map((dateStr) => {
                    const d = parseDateStr(dateStr)
                    const selected = dateStr === value
                    return (
                        <button
                            key={dateStr}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => pick(dateStr)}
                            className={`snap-start shrink-0 w-[60px] sm:shrink sm:w-auto sm:flex-1 sm:min-w-[56px] py-2 rounded-xl flex flex-col items-center cursor-pointer transition-colors ${
                                selected ? 'bg-brand-accent text-black' : 'bg-zinc-700/60 text-slate-200 hover:bg-zinc-600/80'
                            }`}
                        >
                            <span className="text-[11px] font-medium">{label(dateStr)}</span>
                            <span className="text-lg font-bold leading-tight">{d.getDate()}</span>
                            <span className="text-[11px] opacity-80">{d.toLocaleDateString('el-GR', { month: 'short' })}</span>
                        </button>
                    )
                })}
            </div>

            <button type="button" aria-label="Επόμενες μέρες" onClick={() => setOffset(offset + DAYS)} className={arrowClass}>
                <ChevronRight size={18} />
            </button>

            <div className="relative shrink-0">
                <button
                    type="button"
                    onClick={openPicker}
                    aria-label="Άλλη μέρα"
                    className="h-full px-3.5 sm:px-3 rounded-xl bg-zinc-700/60 text-slate-200 hover:bg-zinc-600/80 flex flex-col items-center justify-center gap-1 text-[11px] cursor-pointer transition-colors"
                >
                    <CalendarDays size={18} />
                    <span className="hidden sm:inline">Άλλη μέρα</span>
                </button>
                <input
                    ref={pickerRef}
                    type="date"
                    tabIndex={-1}
                    aria-label="Επιλογή ημερομηνίας"
                    min={today}
                    value={value}
                    onChange={(e) => e.target.value && pick(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 pointer-events-none [color-scheme:dark]"
                />
            </div>
        </div>
    )
}

export default DateStrip