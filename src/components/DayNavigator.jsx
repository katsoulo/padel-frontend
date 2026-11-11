import { useRef } from 'react'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'

export const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
export const addDays = (d, n) => { const x = startOfDay(d); x.setDate(x.getDate() + n); return x }
export const isSameDay = (a, b) => a.toDateString() === b.toDateString()

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const pad = (n) => String(n).padStart(2, '0')
//Μορφή YYYY-MM-DD με τοπική ώρα (όχι toISOString, που μπορεί να γυρίσει μία μέρα πίσω)
const toInputValue = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

//Μπάρα ημέρας: μπαίνει μέσα στην κάρτα του Χρονοδιαγράμματος και ελέγχει και το Πρόγραμμα
function DayNavigator({ date, onChange, bare = false }) {
  const pickerRef = useRef(null)
  const diff = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
  const full = cap(date.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' }))

  //Σήμερα/Χθες/Αύριο: τίτλος η λέξη, από κάτω η ημερομηνία. Αλλιώς: τίτλος η ημερομηνία, από κάτω "σε Χ μέρες"
  const title = diff === 0 ? 'Σήμερα' : diff === -1 ? 'Χθες' : diff === 1 ? 'Αύριο' : full
  const subtitle = Math.abs(diff) <= 1 ? full : diff > 0 ? `σε ${diff} μέρες` : `πριν ${-diff} μέρες`

  const openPicker = () => {
    const el = pickerRef.current
    if (!el) return
    try { el.showPicker() } catch { el.focus(); el.click() }
  }

  const handlePick = (e) => {
    const v = e.target.value
    if (!v) return
    const [y, m, d] = v.split('-').map(Number)
    onChange(new Date(y, m - 1, d))
  }

  const arrow =
    'w-11 h-11 sm:w-12 sm:h-12 flex-shrink-0 rounded-lg border border-zinc-700 bg-brand-accent/90 text-black  flex items-center justify-center hover:bg-brand-accent hover:text-black hover:border-brand-accent transition-colors cursor-pointer'

  return (
    <div className={bare
      ? 'relative flex items-center justify-center gap-3'
      : 'mx-auto mb-4 flex w-full max-w-lg items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-black/30 px-3 py-2 shadow-inner shadow-black/40'}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="dn-brush" x="-5%" y="-100%" width="110%" height="300%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.45" numOctaves="2" seed="5" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <button type="button" onClick={() => onChange(addDays(date, -1))} aria-label="Προηγούμενη μέρα" className={arrow}>
        <ChevronLeft size={22} />
      </button>

      <div className="relative flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={openPicker}
          aria-label="Επιλογή ημερομηνίας"
          className="group relative flex min-w-[220px] flex-col items-center px-8 pt-1 pb-4 text-center cursor-pointer"
        >
          <span className="flex items-center gap-2 text-white text-lg sm:text-xl font-bold uppercase tracking-wide">
            {title}
            <CalendarDays size={18} className="flex-shrink-0 text-brand-accent" />
          </span>
          <span className="text-slate-400 text-sm">{subtitle}</span>

          {/* Πινελιά-υπογράμμιση: μυτερή στις άκρες, λαχανί */}
          <svg
            viewBox="0 0 400 18"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-2 h-4 w-[calc(100%-1rem)] transition-[filter] duration-200 group-hover:brightness-125"          >
            <path
              d="M4 10 C60 4 140 6 230 5 C300 4 360 7 396 9 C360 14 300 14 230 13 C140 12 60 15 4 10 Z"
              className="fill-brand-accent"
              filter="url(#dn-brush)"
            />
          </svg>
        </button>


        {/* Κρυφό πεδίο ημερομηνίας: υπάρχει μόνο για να ανοίγει το ημερολόγιο κάτω από την ημέρα */}
        <input
          ref={pickerRef}
          type="date"
          value={toInputValue(date)}
          onChange={handlePick}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-0 h-px w-px -translate-x-1/2 opacity-0 [color-scheme:dark]"
        />
      </div>

      <button type="button" onClick={() => onChange(addDays(date, 1))} aria-label="Επόμενη μέρα" className={arrow}>
        <ChevronRight size={22} />
      </button>
      {diff !== 0 && (
        <button
          type="button"
          onClick={() => onChange(startOfDay(new Date()))}
          className={`rounded-full bg-lime-400 px-3.5 py-1 text-xs font-bold text-black shadow-md shadow-black/30 hover:bg-lime-300 transition-colors cursor-pointer ${
            bare ? 'absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap' : ''
          }`}
        >
          Επιστροφή
        </button>
      )}
    </div>
  )
}

export default DayNavigator