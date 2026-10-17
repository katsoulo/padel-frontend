import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronRight, Users, Clock, UserX, ClipboardList, Check } from 'lucide-react'
import { getPendingIssues } from '../utils/bookingStatus'

const LOOKBACK_HOURS = 48  //ματς χωρίς αποτέλεσμα: κοιτάμε μόνο τις τελευταίες 48 ώρες
const PREVIEW_COUNT = 3    //πόσες γραμμές δείχνουμε ανά ομάδα (προβολή Τύπος) πριν το "Εμφάνιση όλων"
const VIEW_KEY = 'pendingActionsView'

//Ρυθμίσεις ανά τύπο εκκρεμότητας (σειρά = σειρά εμφάνισης στην προβολή Τύπος)
//text: για τα chips στην προβολή Ώρα, rowText: σύντομη εκδοχή για την προβολή Τύπος
const GROUPS = [
  {
    type: 'OPEN_SPOTS', label: 'Ανοιχτές θέσεις', icon: Users, tone: 'amber',
    text: (i) => `Λείπουν ${i.count} ${i.count === 1 ? 'παίκτης' : 'παίκτες'} (${i.filled}/${i.total})`,
    rowText: (i) => `${i.count} λείπουν (${i.filled}/${i.total})`,
    link: (b) => `/my-court-bookings?highlightMatch=${b.matchRequest?.id}`,
  },
  {
    type: 'UNCONFIRMED', label: 'Αναμονή', icon: Clock, tone: 'amber',
    text: (i) => `${i.count} σε αναμονή επιβεβαίωσης`,
    rowText: (i) => `${i.count} σε αναμονή`,
    link: (b) => (b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'),
  },
  {
    type: 'DECLINED', label: 'Δεν θα έρθουν', icon: UserX, tone: 'red',
    text: (i) => `${i.count} ${i.count === 1 ? 'παίκτης δήλωσε' : 'παίκτες δήλωσαν'} απουσία`,
    rowText: (i) => `${i.count} ${i.count === 1 ? 'απουσία' : 'απουσίες'}`,
    link: (b) => (b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'),
  },
  {
    type: 'NO_RESULT', label: 'Χωρίς αποτέλεσμα', icon: ClipboardList, tone: 'sky',
    text: () => 'Δεν έχει καταγραφεί αποτέλεσμα',
    //χωρίς rowText: ο τίτλος της ομάδας λέει ήδη "Χωρίς αποτέλεσμα"
    link: () => '/matches/register',
  },
]
const GROUP_BY_TYPE = Object.fromEntries(GROUPS.map((g) => [g.type, g]))

const TONES = {
  amber: { text: 'text-amber-400', chip: 'text-amber-400 border-amber-400/40 bg-amber-400/10' },
  red: { text: 'text-red-400', chip: 'text-red-400 border-red-400/40 bg-red-400/10' },
  sky: { text: 'text-sky-400', chip: 'text-sky-400 border-sky-400/40 bg-sky-400/10' },
}

//4 ομάδες: 2 στήλες στα xl, και οι 4 σε μία γραμμή από τα 2xl
const GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 lg:grid-cols-2',
  3: 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4',
}

//Σήμερα / Αύριο / Χθες / ημερομηνία + ώρα
const formatWhen = (iso) => {
  const d = new Date(iso)
  const now = new Date()
  const time = d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
  const dayDiff = Math.round((new Date(d.toDateString()) - new Date(now.toDateString())) / 86400000)
  if (dayDiff === 0) return `Σήμερα, ${time}`
  if (dayDiff === 1) return `Αύριο, ${time}`
  if (dayDiff === -1) return `Χθες, ${time}`
  return `${d.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit' })}, ${time}`
}

const SectionLabel = ({ children, count }) => (
  <div className="flex items-center gap-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
    {children} <span className="text-slate-500">({count})</span>
  </div>
)

//Κουμπί "Ενημερώθηκα": το κλικ δεν πρέπει να ανοίγει τη σελίδα της κράτησης (γι' αυτό το preventDefault)
function AckButton({ ids, onAcknowledge }) {
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAcknowledge?.(ids) }}
      title="Ενημερώθηκα, να φύγει από τις εκκρεμότητες"
      className="flex-shrink-0 inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border border-zinc-700 text-slate-300 hover:border-brand-accent hover:text-brand-accent cursor-pointer transition-colors"
    >
      <Check size={12} />
      Ενημερώθηκα
    </button>
  )
}


//Γραμμή κράτησης με όλες τις εκκρεμότητές της (προβολή Ώρα)
function PendingRow({ b, issues, onAcknowledge }) {
  const who = b.player?.fullName || b.guestName || '-'
  return (
    <Link
      to={GROUP_BY_TYPE[issues[0].type].link(b)}
      className="flex items-start gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-zinc-800/60 transition-colors"
    >
      <div className="flex-shrink-0 w-28 sm:w-32">
        <p className="text-sm sm:text-base font-semibold text-white flex items-center gap-1.5">
          <Clock size={14} className="flex-shrink-0" />
          {formatWhen(b.startTime)}
        </p>
      </div>

      <div className="flex-1 min-w-0 md:flex md:items-center md:justify-between md:gap-4">
        <p className="text-slate-200 text-sm sm:text-base truncate">
          {b.court?.name} · {who}
          {b.matchRequest && (
            <span className="text-slate-400"> · {b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 mt-1 md:mt-0 md:justify-end md:flex-shrink-0">
          {issues.map((issue) => {
            const g = GROUP_BY_TYPE[issue.type]
            const Icon = g.icon
            return (
              <span key={issue.type} className="inline-flex items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${TONES[g.tone].chip}`}>
                  <Icon size={12} />
                  {g.text(issue)}
                </span>
                {issue.type === 'DECLINED' && <AckButton ids={issue.ids} onAcknowledge={onAcknowledge} />}
              </span>
            )
          })}
        </div>
      </div>

      <ChevronRight size={16} className="text-slate-500 flex-shrink-0 mt-1" />
    </Link>
  )
}

function PendingActions({ bookings, onAcknowledge  }) {
  const [now, setNow] = useState(new Date())
  const [expanded, setExpanded] = useState({})
  const [view, setView] = useState(() => {
    try { return localStorage.getItem(VIEW_KEY) || 'time' } catch { return 'time' }
  })

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const changeView = (v) => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch {}
  }

  //Κράτηση -> εκκρεμότητες (μόνο όσες έχουν). Όριο: ματς που τελείωσαν πριν από LOOKBACK_HOURS δεν μετράνε
  const rows = useMemo(() => {
    const cutoff = new Date(now.getTime() - LOOKBACK_HOURS * 60 * 60 * 1000)

    const list = []
    bookings.forEach((b) => {
      if (new Date(b.endTime) < cutoff) return

      //Κρατήσεις χωρίς λογαριασμό (τηλεφωνικές/επιτόπιες) δεν έχουν elo,
      //άρα δεν χρειάζονται καταγραφή αποτελέσματος
      const isGuestBooking = !b.player

      const issues = getPendingIssues(b, now).filter(
        (i) => !(i.type === 'NO_RESULT' && isGuestBooking)
      )
      if (issues.length) list.push({ b, issues, ended: new Date(b.endTime) < now })
    })
    return list
  }, [bookings, now])

  //Προβολή Ώρα: επερχόμενα (το πιο κοντινό πρώτο), περασμένα (το πιο πρόσφατο πρώτο)
  const upcoming = useMemo(
    () => rows.filter((r) => !r.ended).sort((a, c) => new Date(a.b.startTime) - new Date(c.b.startTime)),
    [rows]
  )
  const past = useMemo(
    () => rows.filter((r) => r.ended).sort((a, c) => new Date(c.b.startTime) - new Date(a.b.startTime)),
    [rows]
  )

  //Προβολή Τύπος: ομάδες
  const groups = useMemo(() => {
    return GROUPS
      .map((g) => ({
        ...g,
        items: rows
          .flatMap((r) => r.issues.filter((i) => i.type === g.type).map((issue) => ({ b: r.b, issue })))
          .sort((a, c) =>
            g.type === 'NO_RESULT'
              ? new Date(c.b.startTime) - new Date(a.b.startTime)
              : new Date(a.b.startTime) - new Date(c.b.startTime)
          ),
      }))
      .filter((g) => g.items.length)
  }, [rows])

  const totalIssues = groups.reduce((sum, g) => sum + g.items.length, 0)

  return (
    <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl p-4 sm:p-5 shadow-md shadow-black/20 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 className="flex items-center gap-2 text-white text-base lg:text-lg font-bold uppercase tracking-wide">
          <span className="w-10 h-10 rounded-lg bg-brand-accent/10 text-brand-accent flex items-center justify-center flex-shrink-0">
            <AlertCircle size={20} />
          </span>
          Εκκρεμότητες
        </h2>

        <div className="flex items-center gap-3">
          <span className={`text-sm ${totalIssues > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
            {totalIssues === 0 ? 'Καμία εκκρεμότητα' : `${totalIssues} ${totalIssues === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}`}
          </span>

          {totalIssues > 0 && (
            <div className="flex rounded-lg border border-zinc-700 overflow-hidden text-xs">
              {[['time', 'Ώρα'], ['type', 'Τύπος']].map(([key, label]) => (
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

      {totalIssues === 0 ? (
        <p className="flex items-center justify-center gap-2 text-slate-500 text-sm py-4">
          <CheckCircle2 size={16} className="text-emerald-400" />
          Όλα εντάξει, δεν χρειάζεται καμία ενέργεια
        </p>
      ) : view === 'time' ? (
        <>
          {upcoming.length > 0 && (
            <div>
              <SectionLabel count={upcoming.length}>Επερχόμενα</SectionLabel>
              <div className="divide-y divide-zinc-800">
                {upcoming.map((r) => <PendingRow key={r.b.id} b={r.b} issues={r.issues} onAcknowledge={onAcknowledge} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <SectionLabel count={past.length}>Έχουν περάσει</SectionLabel>
              <div className="divide-y divide-zinc-800">
                {past.map((r) => <PendingRow key={r.b.id} b={r.b} issues={r.issues} onAcknowledge={onAcknowledge} />)}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className={`grid ${GRID[groups.length] || GRID[4]} gap-3 mt-3`}>
          {groups.map((g) => {
            const Icon = g.icon
            const tone = TONES[g.tone]
            const isOpen = expanded[g.type]
            const visible = isOpen ? g.items : g.items.slice(0, PREVIEW_COUNT)

            return (
              <div key={g.type} className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 pb-1 min-w-0">
                <div className="flex items-center gap-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Icon size={14} className={`flex-shrink-0 ${tone.text}`} />
                  <span className="truncate">{g.label}</span>
                  <span className="text-slate-500">({g.items.length})</span>
                </div>

                <div className="divide-y divide-zinc-800">
                  {visible.map(({ b, issue }) => (
                    <Link
                      key={`${g.type}-${b.id}`}
                      to={g.link(b)}
                      className="flex items-center gap-2 py-2 px-2 -mx-2 rounded-lg hover:bg-zinc-800/60 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-200 text-sm truncate">
                          {b.court?.name} · {b.player?.fullName || b.guestName || '-'}
                        </p>
                        <p className="text-xs truncate">
                          {g.rowText && <span className={tone.text}>{g.rowText(issue)} · </span>}
                          <span className="text-slate-500">{formatWhen(b.startTime)}</span>
                        </p>
                      </div>
                      {g.type === 'DECLINED' && <AckButton ids={issue.ids} onAcknowledge={onAcknowledge} />}
                      <ChevronRight size={16} className="text-slate-500 flex-shrink-0" />
                    </Link>
                  ))}
                </div>

                {g.items.length > PREVIEW_COUNT && (
                  <button
                    onClick={() => setExpanded((p) => ({ ...p, [g.type]: !p[g.type] }))}
                    className="w-full text-xs text-slate-400 hover:text-brand-accent py-2 cursor-pointer transition-colors"
                  >
                    {isOpen ? 'Εμφάνιση λιγότερων' : `Εμφάνιση όλων (${g.items.length})`}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default PendingActions