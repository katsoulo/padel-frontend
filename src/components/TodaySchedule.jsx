import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronRight, ChevronDown } from 'lucide-react'
import { getBookingStatus, getPendingIssues } from '../utils/bookingStatus'
import { formatTime, formatDuration, withGaps, bookingTone } from '../utils/daySchedule'
import TopGlowLine from './TopGlowLine'
import StatusDot from './StatusDot'
import SkeletonRows from './SkeletonRows'

const VIEW_KEY = 'todayScheduleView'
const OPEN_KEY = 'todayScheduleOpen'

//Διακεκομμένη γραμμή ελεύθερου χρόνου (το κενό ανάμεσα στις κάρτες το δίνει το gap-2 του γονέα)
function GapRow({ from, to, minutes }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-700 px-3 py-2 text-center text-xs sm:text-sm text-slate-400">
      Ελεύθερο {formatTime(from)} – {formatTime(to)} · {formatDuration(minutes)}
    </div>
  )
}

//Γραμμή "τώρα" ανάμεσα στις κρατήσεις
function NowLine({ now }) {
  return (
    <div className="flex items-center gap-2 text-xs font-bold text-brand-accent">
      <span className="h-2 w-2 rounded-full bg-brand-accent flex-shrink-0" />
      {formatTime(now)} · τώρα
      <span className="h-px flex-1 bg-brand-accent/50" />
    </div>
  )
}

//Χρώμα λωρίδας: λαχανί = δεν χρειάζεται ενέργεια (γεμάτο ματς ή ολόκληρο γήπεδο),
//κεχριμπαρί = λείπουν παίκτες, κόκκινο = απουσίες. Η "αναμονή" είναι ουδέτερη και δεν αλλάζει τη λωρίδα
const STRIPE = {
  ok: 'border-l-brand-accent',
  amber: 'border-l-amber-400',
  red: 'border-l-red-400',
}

//Στήλες ανάλογα με το πόσα γήπεδα υπάρχουν (στατικά classes για το Tailwind)
const COURT_GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 lg:grid-cols-2',
  3: 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3',
}

//Μια γραμμή κράτησης, σαν γραμμή πίνακα: ώρα | όνομα | κατάσταση | βελάκι
//Κινητό: όλα στοιβάζονται (ώρα, όνομα, κατάσταση) και το βελάκι μένει κεντραρισμένο δεξιά
function BookingRow({ b, now, isNext, showCourt = true }) {
  const start = new Date(b.startTime)
  const end = new Date(b.endTime)
  const isNow = start <= now && end >= now
  const isPast = end < now
  const st = getBookingStatus(b)
  const who = b.player?.fullName || b.guestName || '-'
  //Χωρίς matchRequest και χωρίς θέσεις παικτών = κράτηση ολόκληρου γηπέδου (ίδιο κριτήριο με την κάρτα στο hover)
  const type = b.matchRequest
    ? (b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό')
    : st.total === null ? 'Ολόκληρο γήπεδο' : null
  
    const sub = [showCourt ? b.court?.name : null, type].filter(Boolean).join(' · ')

  return (
    <Link
      to={b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'}
      className={`relative flex items-center gap-2 p-2.5 rounded-xl border-y border-r border-zinc-800 border-l-4 ${STRIPE[bookingTone(st)]} bg-zinc-900/70 shadow-md shadow-black/30 hover:bg-zinc-800/80 transition-colors sm:p-3 sm:grid sm:gap-x-4 sm:grid-cols-[150px_minmax(0,1fr)_auto_20px] sm:items-center ${isPast ? 'opacity-50' : ''}`}
    >
      {/* Κινητό: τα τρία κομμάτια στοιβάζονται αριστερά και το βελάκι μένει κεντραρισμένο δεξιά. Από sm και πάνω το sm:contents τα κάνει στήλες του grid */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:contents">
        {/* Ώρα */}
        <div>
          <p className={`text-base sm:text-lg font-bold tabular-nums whitespace-nowrap ${isNow ? 'text-brand-accent' : 'text-white'}`}>
            {formatTime(b.startTime)} – {formatTime(b.endTime)}
          </p>
          {isNow && (
            <p className="text-brand-accent text-xs sm:text-sm flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-accent" />
              </span>
              Εν εξελίξει
            </p>
          )}
          {isNext && <p className="text-sky-400 text-xs sm:text-sm font-semibold">Επόμενο</p>}
        </div>

        {/* Όνομα + τύπος / γήπεδο */}
        <div className="min-w-0">
          <p className="text-white text-[15px] sm:text-lg font-semibold truncate">{who}</p>
          {sub && <p className="text-slate-400 text-xs sm:text-sm truncate">{sub}</p>}
        </div>

        {/* Κατάσταση (τελίτσα + κείμενο). Αν είναι άδειο κρύβεται στο κινητό, για να μην αφήνει κενό */}
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-0.5 sm:gap-y-1 sm:justify-end empty:hidden sm:empty:flex">
          {st.total !== null && (
            <StatusDot className={`${st.missingPlayers > 0 ? 'text-amber-400' : 'text-brand-accent'} max-sm:text-xs`}>
              {st.filled}/{st.total} παίκτες
            </StatusDot>
          )}
          {st.pendingConf > 0 && <StatusDot className="text-amber-400 max-sm:text-xs">{st.pendingConf} σε αναμονή</StatusDot>}
          {st.declinedConf > 0 && <StatusDot className="text-red-400 max-sm:text-xs">{st.declinedConf} δεν θα έρθουν</StatusDot>}
        </div>
      </div>

      {/* Βελάκι: δεξιά, κεντραρισμένο κάθετα (στο κινητό είναι αδελφό του στοιβαγμένου περιεχομένου, από sm στην τελευταία στήλη) */}
      <ChevronRight size={20} className="flex-shrink-0 sm:justify-self-end text-brand-accent animate-nudge-x motion-reduce:animate-none" />
    </Link>
  )
}

//Τίτλος ενότητας (Τώρα / Επόμενα / Ολοκληρώθηκαν / όνομα γηπέδου)
const SectionLabel = ({ children, count, onClick, open }) => (
  <div
    onClick={onClick}
    className={`flex items-center gap-2 pt-2.5 pb-1.5 sm:pt-3 sm:pb-2 text-xs sm:text-sm font-semibold uppercase tracking-wide text-slate-300 ${onClick ? 'cursor-pointer hover:text-slate-200' : ''}`}
  >
    {onClick && <ChevronDown size={14} className={`transition-transform ${open ? '' : '-rotate-90'}`} />}
    {children} <span className="text-slate-400">({count})</span>
  </div>
)

function TodaySchedule({ bookings, loading = false, isToday = true }) {
  const [now, setNow] = useState(new Date())
  const [showDone, setShowDone] = useState(false)
  //Κλειστό από προεπιλογή: το Χρονοδιάγραμμα δείχνει ήδη τις ίδιες κρατήσεις. Η επιλογή του owner θυμάται
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(OPEN_KEY) === '1' } catch { return false }
  })

  const toggleOpen = () => {
    setOpen((p) => {
      try { localStorage.setItem(OPEN_KEY, p ? '0' : '1') } catch {}
      return !p
    })
  }
  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY)
      //το χρονοδιάγραμμα είναι πια ξεχωριστή ενότητα, οπότε αγνοούμε παλιές αποθηκευμένες τιμές
      if (saved === 'time' || saved === 'court') return saved
      return window.innerWidth >= 1024 ? 'court' : 'time'
    } catch {
      return 'time'
    }
  })

  //Ανανέωση του "τώρα" κάθε 30'' ώστε τα Εν εξελίξει / Ολοκληρώθηκαν να αλλάζουν μόνα τους
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const changeView = (v) => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch {}
  }

  const { live, upcoming, done, nextId, issuesCount } = useMemo(() => {
    const live = [], upcoming = [], done = []
    bookings.forEach((b) => {
      if (new Date(b.endTime) < now) done.push(b)
      else if (new Date(b.startTime) <= now) live.push(b)
      else upcoming.push(b)
    })
    return {
      live, upcoming, done,
      nextId: upcoming[0]?.id,
      issuesCount: bookings.filter((b) =>
        new Date(b.endTime).getTime() >= now.getTime() - 48 * 3600 * 1000 &&
        getPendingIssues(b, now).some((i) => !(i.type === 'NO_RESULT' && !b.player))
      ).length,
    }
  }, [bookings, now])

  //Ομαδοποίηση ανά γήπεδο (για την προβολή "Γήπεδο")
  const byCourt = useMemo(() => {
    const map = new Map()
    bookings.forEach((b) => {
      const key = b.court?.name || '-'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(b)
    })
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'el', { numeric: true }))
  }, [bookings])

  const courtGridClass = COURT_GRID[byCourt.length] || 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4'
  const total = bookings.length

  const goToPending = () =>
    document.getElementById('pending-actions')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="relative mb-6 animate-fade-in-up">
      <div className="relative overflow-hidden bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-xl p-2.5 sm:p-5 shadow-lg shadow-black/40 card-grain">
        <TopGlowLine />

        {/* Header: τίτλος αριστερά, chips στο κέντρο, toggle δεξιά (στο κινητό στοιβάζονται) */}
        <div className={`grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-2 sm:gap-y-3 ${open ? 'mb-3' : ''}`}>
          <h2 className="text-white text-base lg:text-lg font-bold uppercase tracking-wide">
            <button
              type="button"
              onClick={toggleOpen}
              aria-expanded={open}
              className="group flex w-full items-center gap-2 text-left uppercase tracking-wide cursor-pointer"
            >
              <span aria-hidden="true" className="w-[5px] h-7 sm:h-[34px] rounded-full bg-lime-400 shadow-[0_0_14px_rgba(163,230,53,.6)] flex-shrink-0" />
              <CalendarDays size={24} strokeWidth={2} className="-ml-1 h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0 text-white" />
              {isToday ? 'Πρόγραμμα σήμερα' : 'Πρόγραμμα ημέρας'}
            </button>
          </h2>

          <div className="flex flex-wrap items-center justify-start lg:justify-center gap-1.5 sm:gap-2">
            {total === 0 ? (
              !loading && <span className="text-sm text-slate-400">Καμία κράτηση</span>
            ) : (
              <span className="text-xs sm:text-sm font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-brand-accent bg-brand-accent/10">
                {total} {total === 1 ? 'κράτηση' : 'κρατήσεις'}
              </span>
            )}
            {live.length > 0 && (
              <span className="text-xs sm:text-sm font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-sky-400 bg-sky-400/10">
                {live.length} σε εξέλιξη
              </span>
            )}
            {/* Κλικ: κάνει scroll στην ενότητα Εκκρεμότητες (αντί να επαναλαμβάνουμε την ίδια πληροφορία) */}
            {issuesCount > 0 && (
              <button
                type="button"
                onClick={goToPending}
                className="text-xs sm:text-sm font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-amber-400 bg-amber-400/10 hover:bg-amber-400/20 cursor-pointer transition-colors"
              >
                {issuesCount} {issuesCount === 1 ? 'κράτηση' : 'κρατήσεις'} με εκκρεμότητα
              </button>
            )}
          </div>

          {total > 1 && open ? (
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 justify-self-start lg:justify-self-end">
              Προβολή:
              <div className="flex flex-shrink-0 whitespace-nowrap rounded-lg border border-zinc-700 overflow-hidden text-xs sm:text-sm">
                {[['time', 'Ώρα'], ['court', 'Γήπεδο']].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => changeView(key)}
                    className={`px-3 sm:px-4 py-1.5 sm:py-2 cursor-pointer transition-colors ${view === key ? 'bg-brand-accent text-black font-semibold' : 'text-slate-300 hover:bg-zinc-800'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="hidden lg:block" />   //κενή στήλη ώστε τα chips να μένουν στο κέντρο
          )}
        </div>

        {!open ? null : loading && total === 0 ? (
          <SkeletonRows rows={3} />
        ) : total === 0 ? (
          <p className="text-slate-400 text-sm py-4 text-center">Δεν υπάρχουν κρατήσεις για σήμερα</p>
        ) : view === 'court' ? (
          /* Προβολή ανά γήπεδο: στήλες σε μεγάλες οθόνες */
          <div className={`grid ${courtGridClass} items-start gap-4 mt-3`}>
            {byCourt.map(([court, list]) => (
              <div key={court} className="rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 px-1.5 sm:px-4 pb-2.5 sm:pb-4">
                <SectionLabel count={list.length}>{court}</SectionLabel>
                <div className="flex flex-col gap-2">
                  {withGaps(list, now).map((item) =>
                    item.nowLine ? (
                      isToday ? <NowLine key={item.id} now={now} /> : null
                    ) : item.gap ? (
                      <GapRow key={item.id} from={item.from} to={item.to} minutes={item.minutes} />
                    ) : (
                      <BookingRow key={item.id} b={item} now={now} isNext={item.id === nextId} showCourt={false} />
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Προβολή ανά ώρα: Τώρα / Επόμενα / Ολοκληρώθηκαν */
          <>
            {live.length > 0 && (
              <div>
                <SectionLabel count={live.length}>Τώρα</SectionLabel>
                <div className="flex flex-col gap-2">
                  {live.map((b) => <BookingRow key={b.id} b={b} now={now} />)}
                </div>
              </div>
            )}

            {upcoming.length > 0 && (
              <div>
                <SectionLabel count={upcoming.length}>Επόμενα</SectionLabel>
                <div className="flex flex-col gap-2">
                  {upcoming.map((b) => <BookingRow key={b.id} b={b} now={now} isNext={b.id === nextId} />)}
                </div>
              </div>
            )}

            {done.length > 0 && (
              <div>
                <SectionLabel count={done.length} open={showDone} onClick={() => setShowDone((p) => !p)}>
                  Ολοκληρώθηκαν
                </SectionLabel>
                {showDone && (
                  <div className="flex flex-col gap-2">
                    {done.map((b) => <BookingRow key={b.id} b={b} now={now} />)}
                  </div>
                )}
              </div>
            )}

            {live.length === 0 && upcoming.length === 0 && (
              <p className="text-slate-400 text-sm pt-3 text-center">Δεν υπάρχουν άλλες κρατήσεις για σήμερα</p>
            )}
          </>
        )}
      </div>
      {/* Κουμπί πάνω στο κάτω περίγραμμα: μισό μέσα, μισό έξω */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={open ? 'Σύμπτυξη προγράμματος' : 'Εμφάνιση προγράμματος'}
        className="absolute bottom-0 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-brand-accent/40 bg-brand-surface text-brand-accent shadow-md shadow-black/40 transition-colors hover:bg-brand-accent hover:text-black cursor-pointer"
      >
        <ChevronDown size={18} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
    </div>   
  )
}

export default TodaySchedule