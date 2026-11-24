import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CheckCircle2, ChevronDown } from 'lucide-react'
import { formatTime, formatDuration, withGaps } from '../utils/daySchedule'
import { getOwnerIssues } from '../utils/issueTypes'
import { CLOSE_HOUR } from '../utils/clubHours'
import BookingRow from './BookingRow'
import TopGlowLine from './TopGlowLine'
import SkeletonRows from './SkeletonRows'

//ΓΙΑ DASHBOARD / MY COURT BOOKINGS: ενότητα με τις κρατήσεις της ημέρας και τις εκκρεμότητες του owner
//Ενιαία ενότητα που αντικαθιστά το Πρόγραμμα σήμερα (TodaySchedule) και τις Εκκρεμότητες (PendingActions)
const VIEW_KEY = 'dayOverviewView'
const FILTER_KEY = 'dayOverviewFilter'
const OPEN_KEY = 'dayOverviewOpen'

const readLS = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const writeLS = (key, value) => {
  try { localStorage.setItem(key, value) } catch { /* ιδιωτική περιήγηση: αγνοούμε */ }
}

const p2 = (n) => String(n).padStart(2, '0')
const dateKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
const hhmm = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`

//Σκούρο πλαίσιο που δίνει βάθος στις ενότητες (γήπεδα, Επόμενα/Τώρα/Ολοκληρώθηκαν, Άλλες ημέρες)
const PANEL = 'rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 px-1.5 sm:px-4 pb-2.5 sm:pb-4'

//Στήλες ανάλογα με το πόσα γήπεδα υπάρχουν (στατικά classes για το Tailwind)
const COURT_GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 lg:grid-cols-2',
  3: 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3',
}

//Ελεύθερος χρόνος: διακεκομμένη γραμμή με σύνδεσμο σε νέα κράτηση (η σελίδα /bookings/new διαβάζει τα query params)
//stacked: για τις προτάσεις ισορροπίας: κείμενο πάνω, "Πρόσθεσε κράτηση" από κάτω, και ύψος ίδιο με μιας κράτησης
//Στο dashboard δείχνουμε "Ελεύθερο" μόνο για κενά από 1 ώρα και πάνω (τα χρονοδιαγράμματα μένουν ως έχουν)
const MIN_VISIBLE_GAP_MINUTES = 60

function GapRow({ from, to, minutes, courtId, stacked = false }) {
  const p = new URLSearchParams({ date: dateKey(from), start: hhmm(from), until: hhmm(to) })
  if (courtId != null) p.set('courtId', courtId)
  return (
    <div className={`rounded-xl border border-dashed border-zinc-700 px-3 text-center text-xs sm:text-sm text-slate-400 ${stacked ? 'flex min-h-[73px] flex-col items-center justify-center gap-0.5 py-2 transition-colors has-[a:hover]:border-brand-accent' : 'flex flex-wrap items-center justify-center gap-x-3'}`}>
      <span className={stacked ? '' : 'py-2'}>Ελεύθερο {formatTime(from)} – {formatTime(to)} · {formatDuration(minutes)}</span>
      <Link to={`/bookings/new?${p}`} className={`inline-flex items-center font-semibold text-brand-accent hover:underline ${stacked ? 'min-h-[28px]' : 'min-h-[44px]'}`}>
        {stacked ? '+ Πρόσθεσε κράτηση' : '+ Κράτηση'}
      </Link>
    </div>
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

function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-shrink-0 whitespace-nowrap rounded-lg border border-zinc-700 overflow-hidden text-xs sm:text-sm">
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`px-3 sm:px-4 py-1.5 sm:py-2 cursor-pointer transition-colors ${value === key ? 'bg-brand-accent text-black font-semibold' : 'text-slate-300 hover:bg-zinc-800'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

//dayBookings: οι κρατήσεις της επιλεγμένης μέρας, courtBookings: όλες (για τις εκκρεμότητες των άλλων ημερών)
function DayOverview({ dayBookings, courtBookings, date, isToday = true, loading = false, onAcknowledge }) {
  const [now, setNow] = useState(new Date())
  const [showDone, setShowDone] = useState(false)
  const [open, setOpen] = useState(() => readLS(OPEN_KEY, '1') === '1')
  const [filter, setFilter] = useState(() => (readLS(FILTER_KEY, 'all') === 'action' ? 'action' : 'all'))
  const [view, setView] = useState(() => {
    const saved = readLS(VIEW_KEY, '')
    if (saved === 'time' || saved === 'court') return saved
    return window.innerWidth >= 1024 ? 'court' : 'time'
  })

  //Ανανέωση του "τώρα" κάθε 30'' ώστε τα Εν εξελίξει / Ολοκληρώθηκαν να αλλάζουν μόνα τους
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const toggleOpen = () => setOpen((p) => { writeLS(OPEN_KEY, p ? '0' : '1'); return !p })
  const changeView = (v) => { setView(v); writeLS(VIEW_KEY, v) }
  const changeFilter = (f) => { setFilter(f); writeLS(FILTER_KEY, f) }

  //id κράτησης -> εκκρεμότητες (μόνο όσες έχουν)
  const issueMap = useMemo(() => {
    const m = new Map()
    courtBookings.forEach((b) => {
      const issues = getOwnerIssues(b, now)
      if (issues.length) m.set(b.id, issues)
    })
    return m
  }, [courtBookings, now])

  const dayStr = date.toDateString()

  //Εκκρεμότητες άλλων ημερών: επερχόμενες (η πιο κοντινή πρώτη), μετά περασμένες (η πιο πρόσφατη πρώτη)
  const otherRows = useMemo(() => {
    const rows = courtBookings.filter((b) => issueMap.has(b.id) && new Date(b.startTime).toDateString() !== dayStr)
    const byStart = (a, c) => new Date(a.startTime) - new Date(c.startTime)
    const upcoming = rows.filter((b) => new Date(b.endTime) >= now).sort(byStart)
    const past = rows.filter((b) => new Date(b.endTime) < now).sort((a, c) => byStart(c, a))
    return [...upcoming, ...past]
  }, [courtBookings, issueMap, dayStr, now])

  const total = dayBookings.length
  const dayIssueCount = dayBookings.filter((b) => issueMap.has(b.id)).length
  const shown = filter === 'action' ? dayBookings.filter((b) => issueMap.has(b.id)) : dayBookings

  const { live, upcoming, done, nextId } = useMemo(() => {
    const live = [], upcoming = [], done = []
    shown.forEach((b) => {
      if (new Date(b.endTime) < now) done.push(b)
      else if (new Date(b.startTime) <= now) live.push(b)
      else upcoming.push(b)
    })
    return { live, upcoming, done, nextId: upcoming[0]?.id }
  }, [shown, now])

  //Ομαδοποίηση ανά γήπεδο (για την προβολή "Γήπεδο")
  const byCourt = useMemo(() => {
    const map = new Map()
    shown.forEach((b) => {
      const key = b.court?.name || '-'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(b)
    })
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'el', { numeric: true }))
  }, [shown])

  //Ισορροπία στην προβολή Γήπεδο: τα γήπεδα με λιγότερες κρατήσεις παίρνουν από κάτω προτάσεις ελεύθερων slots των 90'
  //(διαδοχικά, από τη λήξη της τελευταίας κράτησης) μέχρι να έχουν όσες έχει το γήπεδο με τις περισσότερες. Μόνο με φίλτρο Όλα.
  const fillMap = useMemo(() => {
    const out = new Map()
    if (filter !== 'all' || byCourt.length < 2) return out
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (dayStart < todayStart) return out   //περασμένη μέρα: δεν προτείνουμε τίποτα
    const close = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), CLOSE_HOUR)
    const earliest = dayStart.getTime() === todayStart.getTime() ? new Date(Math.ceil(now.getTime() / 900000) * 900000) : null
    const target = Math.max(...byCourt.map(([, l]) => l.length))

    byCourt.forEach(([court, list]) => {
      const sorted = [...list].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      if (!sorted.length) return
      let from = new Date(Math.max(...sorted.map((b) => new Date(b.endTime).getTime())))
      if (earliest && from < earliest) from = earliest
      const slots = []
      while (list.length + slots.length < target) {
        const to = new Date(from.getTime() + 90 * 60000)
        if (to > close) break   //δεν χωράει άλλη κράτηση πριν το κλείσιμο
        slots.push({ id: `fill-${court}-${slots.length}`, from, to })
        from = to
      }
      if (slots.length) out.set(court, slots)
    })
    return out
  }, [filter, byCourt, date, now])

  const courtGridClass = COURT_GRID[byCourt.length] || 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4'

  const renderRow = (b, extra = {}) => (
    <BookingRow key={b.id} b={b} now={now} issues={issueMap.get(b.id) || []} onAcknowledge={onAcknowledge} hideStartsIn={view === 'court' && filter === 'all'} {...extra} />
  )

  //Chip εκκρεμοτήτων: φίλτρο για τη μέρα, ή scroll στις άλλες ημέρες αν η μέρα είναι καθαρή
  const chipLabel = [
    dayIssueCount > 0 && `${dayIssueCount} ${dayIssueCount === 1 ? 'χρειάζεται' : 'χρειάζονται'} ενέργεια`,
    otherRows.length > 0 && `${otherRows.length} σε άλλες ημέρες`,
  ].filter(Boolean).join(' · ')

  const onChip = () => {
    if (dayIssueCount > 0) changeFilter(filter === 'action' ? 'all' : 'action')
    else document.getElementById('other-days')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const allClear = filter === 'action' && shown.length === 0 && otherRows.length === 0

  return (
    <div className="relative mb-6 animate-fade-in-up">
      <div className="relative overflow-hidden bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-xl p-2.5 sm:p-5 shadow-lg shadow-black/40 card-grain card-glow">
        <TopGlowLine />

        {/* Header: τίτλος αριστερά, chips στο κέντρο, φίλτρο + προβολή δεξιά (στο κινητό στοιβάζονται) */}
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
              {isToday ? 'Σήμερα' : 'Πρόγραμμα ημέρας'}
            </button>
          </h2>

          <div className="flex flex-nowrap sm:flex-wrap items-center justify-start lg:justify-center gap-1 sm:gap-2">
            {total === 0 ? (
              !loading && <span className="text-sm text-slate-400">Καμία κράτηση</span>
            ) : (
              <span className="text-[11px] max-[360px]:text-[10px] sm:text-sm font-semibold whitespace-nowrap px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-brand-accent bg-brand-accent/10">
                {total} {total === 1 ? 'κράτηση' : 'κρατήσεις'}
              </span>
            )}
            {isToday && live.length > 0 && (
              <span className="text-[11px] max-[360px]:text-[10px] sm:text-sm font-semibold whitespace-nowrap px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-sky-400 bg-sky-400/10">
                {live.length} σε εξέλιξη
              </span>
            )}
            {chipLabel && (
              <button
                type="button"
                onClick={onChip}
                aria-pressed={filter === 'action'}
                className={`text-[11px] max-[360px]:text-[10px] sm:text-sm font-semibold whitespace-nowrap px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-amber-400 cursor-pointer transition-colors ${filter === 'action' ? 'bg-amber-400/25 ring-1 ring-amber-400/60' : 'bg-amber-400/10 hover:bg-amber-400/20'}`}
              >
                {chipLabel}
              </button>
            )}
          </div>

          {open && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-400 justify-self-start lg:justify-self-end">
              {(dayIssueCount > 0 || filter === 'action') && (
                <div className="flex items-center gap-2">
                  Φίλτρο:
                  <Segmented value={filter} onChange={changeFilter} options={[['all', 'Όλα'], ['action', 'Χρειάζεται ενέργεια']]} />
                </div>
              )}
              {total > 1 && (
                <div className="flex items-center gap-2">
                  Προβολή:
                  <Segmented value={view} onChange={changeView} options={[['time', 'Ώρα'], ['court', 'Γήπεδο']]} />
                </div>
              )}
            </div>
          )}
        </div>

        {!open ? null : loading && total === 0 ? (
          <SkeletonRows rows={3} />
        ) : allClear ? (
          <p className="flex items-center justify-center gap-2 text-slate-400 text-sm py-4">
            <CheckCircle2 size={16} className="text-emerald-400" />
            Όλα εντάξει, δεν χρειάζεται καμία ενέργεια
          </p>
        ) : (
          <>
            {total === 0 ? (
              <p className="text-slate-400 text-sm py-4 text-center">Δεν υπάρχουν κρατήσεις για αυτή την ημέρα</p>
            ) : shown.length === 0 ? (
              <p className="flex items-center justify-center gap-2 text-slate-400 text-sm py-4">
                <CheckCircle2 size={16} className="text-emerald-400" />
                Καμία ενέργεια για αυτή την ημέρα
              </p>
            ) : view === 'court' ? (
              /* Προβολή ανά γήπεδο: στήλες σε μεγάλες οθόνες */
              <div className={`grid ${courtGridClass} items-stretch gap-4 mt-3`}>
                {byCourt.map(([court, list]) => (
                  <div key={court} className={PANEL}>
                    <SectionLabel count={list.length}>{court}</SectionLabel>
                    {/* Λαχανί γραμμή-χωρισμός κάτω από τον τίτλο του γηπέδου */}
                    <div aria-hidden="true" className="mb-2.5 h-px bg-brand-accent/80" />
                    <div className="flex flex-col gap-2">
                      {/* Με φίλτρο δεν βάζουμε κενά/"τώρα": θα ήταν παραπλανητικά ανάμεσα σε μισές κρατήσεις */}
                      {(filter === 'action' ? list : withGaps(list, now).filter((item) => !item.nowLine && !(item.gap && item.minutes < MIN_VISIBLE_GAP_MINUTES))).map((item) =>
                        item.gap ? (
                          <GapRow key={item.id} from={item.from} to={item.to} minutes={item.minutes} courtId={list[0]?.court?.id ?? list[0]?.courtId} />
                        ) : (
                          renderRow(item, { isNext: item.id === nextId, showCourt: false })
                        )
                      )}
                      {/* Προτάσεις 90' για να ισορροπήσει με τα υπόλοιπα γήπεδα */}
                      {(fillMap.get(court) || []).map((f) => (
                        <GapRow key={f.id} stacked from={f.from} to={f.to} minutes={90} courtId={list[0]?.court?.id ?? list[0]?.courtId} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Προβολή ανά ώρα: Τώρα / Επόμενα / Ολοκληρώθηκαν, κάθε ενότητα στο ίδιο σκούρο πλαίσιο με τα γήπεδα και τις άλλες ημέρες */
              <div className="flex flex-col gap-4 mt-3">
                {live.length > 0 && (
                  <div className={PANEL}>
                    <SectionLabel count={live.length}>Τώρα</SectionLabel>
                    <div className="flex flex-col gap-2">{live.map((b) => renderRow(b))}</div>
                  </div>
                )}
                {upcoming.length > 0 && (
                  <div className={PANEL}>
                    <SectionLabel count={upcoming.length}>Επόμενα</SectionLabel>
                    <div className="flex flex-col gap-2">{upcoming.map((b) => renderRow(b, { isNext: b.id === nextId }))}</div>
                  </div>
                )}
                {done.length > 0 && (
                  <div className={PANEL}>
                    <SectionLabel count={done.length} open={showDone || filter === 'action'} onClick={() => setShowDone((p) => !p)}>
                      Ολοκληρώθηκαν
                    </SectionLabel>
                    {(showDone || filter === 'action') && (
                      <div className="flex flex-col gap-2">{done.map((b) => renderRow(b))}</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Εκκρεμότητες άλλων ημερών (πάντα ορατές, ανεξάρτητα από το φίλτρο) */}
            {otherRows.length > 0 && (
              <div id="other-days" className={`scroll-mt-4 mt-4 ${PANEL}`}>
                <SectionLabel count={otherRows.length}>Άλλες ημέρες με εκκρεμότητα</SectionLabel>
                <div className="flex flex-col gap-2">
                  {otherRows.map((b) => renderRow(b, { showDate: true }))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Κουμπί πάνω στο κάτω περίγραμμα: μισό μέσα, μισό έξω */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={open ? 'Σύμπτυξη' : 'Εμφάνιση'}
        className="absolute bottom-0 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-brand-accent/40 bg-brand-surface text-brand-accent shadow-md shadow-black/40 transition-colors hover:bg-brand-accent hover:text-black cursor-pointer"
      >
        <ChevronDown size={18} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

export default DayOverview