import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Clock, ChevronRight, ChevronDown, Users, UserX } from 'lucide-react'
import { getBookingStatus } from '../utils/bookingStatus'

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

const VIEW_KEY = 'todayScheduleView'

//Στήλες ανάλογα με το πόσα γήπεδα υπάρχουν (στατικά classes για το Tailwind)
const COURT_GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 lg:grid-cols-2',
  3: 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3',
}

//Μια γραμμή κράτησης
function BookingRow({ b, now, isNext, showCourt = true, wide = false }) {
  const start = new Date(b.startTime)
  const end = new Date(b.endTime)
  const isNow = start <= now && end >= now
  const isPast = end < now
  const st = getBookingStatus(b)
  const who = b.player?.fullName || b.guestName || '-'

  return (
    <Link
      to={b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'}
      className={`flex items-start gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-zinc-800/60 transition-colors ${isPast ? 'opacity-50' : ''}`}
    >
      {/* Ώρα + badge κατάστασης */}
      <div className="flex-shrink-0 w-28 sm:w-32">
        <p className={`text-sm sm:text-base font-semibold flex items-center gap-1.5 ${isNow ? 'text-brand-accent' : 'text-white'}`}>
          <Clock size={14} className="flex-shrink-0" />
          {formatTime(b.startTime)} – {formatTime(b.endTime)}
        </p>
        {isNow && (
          <p className="text-brand-accent text-xs mt-0.5 flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-accent" />
            </span>
            Εν εξελίξει
          </p>
        )}
        {isNext && <p className="text-sky-400 text-xs mt-0.5">Επόμενο</p>}
      </div>

      {/* Γήπεδο / παίκτης / τύπος + chips */}
      <div className={`flex-1 min-w-0 ${wide ? 'md:flex md:items-center md:justify-between md:gap-4' : ''}`}>
        <p className="text-slate-200 text-sm sm:text-base truncate">
          {showCourt && <>{b.court?.name} · </>}{who}
          {b.matchRequest && (
            <span className="text-slate-400"> · {b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}</span>
          )}
        </p>

        {(st.total !== null || st.pendingConf > 0 || st.declinedConf > 0) && (
          <div className={`flex flex-wrap items-center gap-1.5 mt-1 ${wide ? 'md:mt-0 md:justify-end md:flex-shrink-0' : ''}`}>
            {st.total !== null && (
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
                st.missingPlayers > 0
                  ? 'text-amber-400 border-amber-400/40 bg-amber-400/10'
                  : 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10'
              }`}>
                <Users size={12} />
                {st.filled}/{st.total} παίκτες
              </span>
            )}
            {st.pendingConf > 0 && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border text-amber-400 border-amber-400/40 bg-amber-400/10">
                <Clock size={12} />
                {st.pendingConf} σε αναμονή
              </span>
            )}
            {st.declinedConf > 0 && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border text-red-400 border-red-400/40 bg-red-400/10">
                <UserX size={12} />
                {st.declinedConf} δεν θα έρθουν
              </span>
            )}
          </div>
        )}
      </div>

      <ChevronRight size={16} className="text-slate-500 flex-shrink-0 mt-1" />
    </Link>
  )
}

//Τίτλος ενότητας (Τώρα / Επόμενα / Ολοκληρώθηκαν / όνομα γηπέδου)
const SectionLabel = ({ children, count, onClick, open }) => (
  <div
    onClick={onClick}
    className={`flex items-center gap-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 ${onClick ? 'cursor-pointer hover:text-slate-200' : ''}`}
  >
    {onClick && <ChevronDown size={14} className={`transition-transform ${open ? '' : '-rotate-90'}`} />}
    {children} <span className="text-slate-500">({count})</span>
  </div>
)

function TodaySchedule({ bookings }) {
  const [now, setNow] = useState(new Date())
  const [showDone, setShowDone] = useState(false)
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) || (window.innerWidth >= 1024 ? 'court' : 'time')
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
      issuesCount: bookings.filter((b) => new Date(b.endTime) >= now && getBookingStatus(b).needsAction).length,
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

  return (
    <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl p-4 sm:p-5 shadow-md shadow-black/20 mb-6">
      {/* Header + σύνοψη */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 className="flex items-center gap-2 text-white text-base lg:text-lg font-bold uppercase tracking-wide">
          <span className="w-10 h-10 rounded-lg bg-brand-accent/10 text-brand-accent flex items-center justify-center flex-shrink-0">
            <CalendarDays size={20} />
          </span>
          Πρόγραμμα σήμερα
        </h2>

        <div className="flex items-center gap-3 gap-x-3 gap-y-2">
          <p className="text-sm text-slate-400">
            {total === 0 ? 'Καμία κράτηση' : `${total} ${total === 1 ? 'κράτηση' : 'κρατήσεις'}`}
            {live.length > 0 && <span className="text-brand-accent"> · {live.length} σε εξέλιξη</span>}
            {issuesCount > 0 && <span className="text-amber-400"> · {issuesCount} με εκκρεμότητα</span>}
          </p>

          {total > 1 && (
            <div className="flex  flex-shrink-0 whitespace-nowrap rounded-lg border border-zinc-700 overflow-hidden text-xs">
              {[['time', 'Ώρα'], ['court', 'Γήπεδο']].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => changeView(key)}
                  className={`px-3 py-1 cursor-pointer transition-colors ${view === key ? 'bg-brand-accent text-black font-semibold' : 'text-slate-400 hover:bg-zinc-800'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {total === 0 ? (
        <p className="text-slate-500 text-sm py-4 text-center">Δεν υπάρχουν κρατήσεις για σήμερα</p>
      ) : view === 'court' ? (
        /* Προβολή ανά γήπεδο: στήλες σε μεγάλες οθόνες */
        <div className={`grid ${courtGridClass} gap-4 mt-3`}>
          {byCourt.map(([court, list]) => (
            <div key={court} className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-4 pb-2">
              <SectionLabel count={list.length}>{court}</SectionLabel>
              <div className="divide-y divide-zinc-800">
                {list.map((b) => (
                  <BookingRow key={b.id} b={b} now={now} isNext={b.id === nextId} showCourt={false} />
                ))}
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
              <div className="divide-y divide-zinc-800">
                {live.map((b) => <BookingRow key={b.id} b={b} now={now} wide />)}
              </div>
            </div>
          )}

          {upcoming.length > 0 && (
            <div>
              <SectionLabel count={upcoming.length}>Επόμενα</SectionLabel>
              <div className="divide-y divide-zinc-800">
                {upcoming.map((b) => <BookingRow key={b.id} b={b} now={now} isNext={b.id === nextId} wide />)}
              </div>
            </div>
          )}

          {done.length > 0 && (
            <div>
              <SectionLabel count={done.length} open={showDone} onClick={() => setShowDone((p) => !p)}>
                Ολοκληρώθηκαν
              </SectionLabel>
              {showDone && (
                <div className="divide-y divide-zinc-800">
                  {done.map((b) => <BookingRow key={b.id} b={b} now={now} wide />)}
                </div>
              )}
            </div>
          )}

          {live.length === 0 && upcoming.length === 0 && (
            <p className="text-slate-500 text-sm pt-3 text-center">Δεν υπάρχουν άλλες κρατήσεις για σήμερα</p>
          )}
        </>
      )}
    </div>
  )
}

export default TodaySchedule