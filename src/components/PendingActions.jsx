import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronRight, Users, Clock, UserX, ClipboardList, Check } from 'lucide-react'
import { getPendingIssues } from '../utils/bookingStatus'
import TopGlowLine from './TopGlowLine'
import StatusDot from './StatusDot'
import SkeletonRows from './SkeletonRows'

const LOOKBACK_HOURS = 48  //ματς χωρίς αποτέλεσμα: κοιτάμε μόνο τις τελευταίες 48 ώρες
const PREVIEW_COUNT = 3    //πόσες γραμμές δείχνουμε ανά ομάδα (προβολή Τύπος) πριν το "Εμφάνιση όλων"
const VIEW_KEY = 'pendingActionsView'

//Ρυθμίσεις ανά τύπο εκκρεμότητας (σειρά = σειρά εμφάνισης στην προβολή Τύπος)
//text: για την προβολή Ώρα, rowText: σύντομη εκδοχή για την προβολή Τύπος, chipText: chip σύνοψης κεφαλίδας
//Χρώματα με νόημα: κεχριμπαρί = λείπουν παίκτες (θέλει ενέργεια), γκρι = αναμονή (δεν είναι επείγον),
//κόκκινο = απουσίες (πρόβλημα), γαλάζιο = λείπει αποτέλεσμα
const GROUPS = [
  {
    type: 'OPEN_SPOTS', label: 'Ανοιχτές θέσεις', icon: Users, tone: 'amber',
    text: (i) => `Λείπουν ${i.count} ${i.count === 1 ? 'παίκτης' : 'παίκτες'} (${i.filled}/${i.total})`,
    rowText: (i) => `${i.count} λείπουν (${i.filled}/${i.total})`,
    chipText: (n) => (n === 1 ? '1 ματς με ανοιχτή θέση' : `${n} ματς με ανοιχτές θέσεις`),
    link: (b) => `/my-court-bookings?highlightMatch=${b.matchRequest?.id}`,
  },
  {
    type: 'UNCONFIRMED', label: 'Αναμονή', icon: Clock, tone: 'amber',
    text: (i) => `${i.count} σε αναμονή επιβεβαίωσης`,
    rowText: (i) => `${i.count} σε αναμονή`,
    chipText: (n) => `${n} αναμονή`,
    link: (b) => (b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'),
  },
  {
    type: 'DECLINED', label: 'Δεν θα έρθουν', icon: UserX, tone: 'red',
    text: (i) => `${i.count} ${i.count === 1 ? 'παίκτης δήλωσε' : 'παίκτες δήλωσαν'} απουσία`,
    rowText: (i) => `${i.count} ${i.count === 1 ? 'απουσία' : 'απουσίες'}`,
    chipText: (n) => (n === 1 ? '1 απουσία' : `${n} απουσίες`),
    link: (b) => (b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'),
  },
  {
    type: 'NO_RESULT', label: 'Χωρίς αποτέλεσμα', icon: ClipboardList, tone: 'sky',
    text: () => 'Δεν έχει καταγραφεί αποτέλεσμα',
    //χωρίς rowText: ο τίτλος της ομάδας λέει ήδη "Χωρίς αποτέλεσμα"
    chipText: (n) => `${n} χωρίς αποτέλεσμα`,
    link: () => '/matches/register',
  },
]
const GROUP_BY_TYPE = Object.fromEntries(GROUPS.map((g) => [g.type, g]))

//text: χρώμα κειμένου/τελίτσας, chip: chip κεφαλίδας, stripe: λωρίδα αριστερά (στατικά classes για το Tailwind)
const TONES = {
  amber: { text: 'text-amber-400', chip: 'text-amber-400 bg-amber-400/10', stripe: 'border-l-amber-400' },
  zinc: { text: 'text-zinc-400', chip: 'text-zinc-300 bg-white/5', stripe: 'border-l-zinc-600' },
  red: { text: 'text-red-400', chip: 'text-red-400 bg-red-400/10', stripe: 'border-l-red-400' },
  sky: { text: 'text-sky-400', chip: 'text-sky-400 bg-sky-400/10', stripe: 'border-l-sky-400' },
}

//4 ομάδες: 2 στήλες στα lg, και οι 4 σε μία γραμμή από τα 2xl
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
  <div className="flex items-center gap-2 pt-2.5 pb-1.5 sm:pt-3 sm:pb-2 text-xs sm:text-sm font-semibold uppercase tracking-wide text-slate-300">
    {children} <span className="text-slate-400">({count})</span>
  </div>
)

//Κουμπί "Ενημερώθηκα": το κλικ δεν πρέπει να ανοίγει τη σελίδα της κράτησης (γι' αυτό το preventDefault)
function AckButton({ ids, onAcknowledge }) {
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAcknowledge?.(ids) }}
      title="Ενημερώθηκα, να φύγει από τις εκκρεμότητες"
      className="flex-shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md border border-zinc-700 text-slate-300 hover:border-brand-accent hover:text-brand-accent cursor-pointer transition-colors"
    >
      <Check size={14} />
      Ενημερώθηκα
    </button>
  )
}


//Γραμμή κράτησης με όλες τις εκκρεμότητές της (προβολή Ώρα): ώρα | όνομα | κατάσταση | βελάκι
//Κινητό: όλα στοιβάζονται και το βελάκι μένει κεντραρισμένο δεξιά
function PendingRow({ b, issues, onAcknowledge }) {
  const who = b.player?.fullName || b.guestName || '-'
  const main = GROUP_BY_TYPE[issues[0].type]
  const type = b.matchRequest ? (b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό') : null
  const sub = [b.court?.name, type].filter(Boolean).join(' · ')
  return (
    <Link
      to={main.link(b)}
      className={`relative flex items-center gap-2 p-2.5 rounded-xl border-y border-r border-zinc-800 border-l-4 ${TONES[main.tone].stripe} bg-zinc-900/70 shadow-md shadow-black/30 hover:bg-zinc-800/80 transition-colors sm:p-3 sm:grid sm:gap-x-4 sm:grid-cols-[150px_minmax(0,1fr)_auto_20px] sm:items-center`}
    >
      {/* Κινητό: στοιβάζονται αριστερά, βελάκι κεντραρισμένο δεξιά. Από sm και πάνω το sm:contents τα κάνει στήλες */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:contents">
        <p className="text-base sm:text-lg font-bold text-white tabular-nums">{formatWhen(b.startTime)}</p>

        <div className="min-w-0">
          <p className="text-white text-[15px] sm:text-lg font-semibold truncate">{who}</p>
          {sub && <p className="text-slate-400 text-xs sm:text-sm truncate">{sub}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 sm:justify-end">
          {issues.map((issue) => {
            const g = GROUP_BY_TYPE[issue.type]
            return (
              <span key={issue.type} className="inline-flex flex-wrap items-center gap-2">
                <StatusDot className={`${TONES[g.tone].text} max-sm:text-xs`}>{g.text(issue)}</StatusDot>
                {issue.type === 'DECLINED' && <AckButton ids={issue.ids} onAcknowledge={onAcknowledge} />}
              </span>
            )
          })}
        </div>
      </div>

      <ChevronRight size={20} className="flex-shrink-0 sm:justify-self-end text-brand-accent animate-nudge-x motion-reduce:animate-none" />
    </Link>
  )
}

function PendingActions({ bookings, onAcknowledge, loading = false }) {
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
    //το id χρησιμοποιείται από τα κουμπιά "δες παρακάτω" / KPI για scroll εδώ
    <div id="pending-actions" className="relative overflow-hidden scroll-mt-4 bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-xl p-2.5 sm:p-5 shadow-lg shadow-black/40 mb-6 animate-fade-in-up card-grain">
      <TopGlowLine />

      {/* Header: τίτλος αριστερά, chips στο κέντρο, toggle δεξιά (στο κινητό στοιβάζονται) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-2 sm:gap-y-3 mb-3">
        <h2 className="flex items-center gap-2 text-white text-base lg:text-lg font-bold uppercase tracking-wide">
          <span aria-hidden="true" className="w-[5px] h-7 sm:h-[34px] rounded-full bg-lime-400 shadow-[0_0_14px_rgba(163,230,53,.6)] flex-shrink-0" />
          <AlertCircle size={24} strokeWidth={2} className="-ml-1 h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0 text-white" />
          Εκκρεμότητες
        </h2>

        <div className="flex flex-wrap items-center justify-start lg:justify-center gap-1.5 sm:gap-2">
          {totalIssues === 0 ? (
            !loading && <span className="text-sm text-slate-400">Καμία εκκρεμότητα</span>
          ) : (
            groups.map((g) => (
              <span key={g.type} className={`text-xs sm:text-sm font-semibold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full ${TONES[g.tone].chip}`}>
                {g.chipText(g.items.length)}
              </span>
            ))
          )}
        </div>

        {totalIssues > 0 ? (
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 justify-self-start lg:justify-self-end">
            Ομαδοποίηση:
            <div className="flex rounded-lg border border-zinc-700 overflow-hidden text-xs sm:text-sm">
              {[['time', 'Ώρα'], ['type', 'Τύπος']].map(([key, label]) => (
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

      {loading && totalIssues === 0 ? (
        <SkeletonRows rows={2} />
      ) : totalIssues === 0 ? (
        <p className="flex items-center justify-center gap-2 text-slate-400 text-sm py-4">
          <CheckCircle2 size={16} className="text-emerald-400" />
          Όλα εντάξει, δεν χρειάζεται καμία ενέργεια
        </p>
      ) : view === 'time' ? (
        <>
          {upcoming.length > 0 && (
            <div>
              <SectionLabel count={upcoming.length}>Επερχόμενα</SectionLabel>
              <div className="flex flex-col gap-2">
                {upcoming.map((r) => <PendingRow key={r.b.id} b={r.b} issues={r.issues} onAcknowledge={onAcknowledge} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <SectionLabel count={past.length}>Έχουν περάσει</SectionLabel>
              <div className="flex flex-col gap-2">
                {past.map((r) => <PendingRow key={r.b.id} b={r.b} issues={r.issues} onAcknowledge={onAcknowledge} />)}
              </div>
            </div>
          )}
        </>
      ) : (
        //items-start: κάθε στήλη παίρνει ύψος ανάλογο του περιεχομένου της (χωρίς μεγάλο άδειο κάτω μέρος)
        <div className={`grid ${GRID[groups.length] || GRID[4]} items-start gap-3 mt-3`}>
          {groups.map((g) => {
            const Icon = g.icon
            const tone = TONES[g.tone]
            const isOpen = expanded[g.type]
            const visible = isOpen ? g.items : g.items.slice(0, PREVIEW_COUNT)

            return (
              <div key={g.type} className="rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 px-1.5 sm:px-3 pb-2.5 sm:pb-3 min-w-0">
                <div className="flex items-center gap-2 pt-2.5 pb-1.5 sm:pt-3 sm:pb-2 text-xs sm:text-sm font-semibold uppercase tracking-wide text-slate-300">
                  <Icon size={14} className={`flex-shrink-0 ${tone.text}`} />
                  <span className="truncate">{g.label}</span>
                  <span className="text-slate-400">({g.items.length})</span>
                </div>

                <div className="flex flex-col gap-2">
                  {visible.map(({ b, issue }) => (
                    <Link
                      key={`${g.type}-${b.id}`}
                      to={g.link(b)}
                      className={`flex items-center gap-2 p-2.5 sm:p-3 rounded-xl border-y border-r border-zinc-800 border-l-4 ${tone.stripe} bg-zinc-900/70 shadow-md shadow-black/30 hover:bg-zinc-800/80 transition-colors`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-[15px] sm:text-base font-semibold truncate">
                          {b.player?.fullName || b.guestName || '-'}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm mt-0.5">
                          {g.rowText && <StatusDot className={`${tone.text} max-sm:text-xs`}>{g.rowText(issue)}</StatusDot>}
                          <span className="text-slate-400">{b.court?.name} · {formatWhen(b.startTime)}</span>
                        </p>
                      </div>
                      {g.type === 'DECLINED' && <AckButton ids={issue.ids} onAcknowledge={onAcknowledge} />}
                      <ChevronRight size={20} className="flex-shrink-0 text-brand-accent animate-nudge-x motion-reduce:animate-none" />
                    </Link>
                  ))}
                </div>

                {g.items.length > PREVIEW_COUNT && (
                  <button
                    onClick={() => setExpanded((p) => ({ ...p, [g.type]: !p[g.type] }))}
                    className="w-full min-h-[44px] mt-2 rounded-lg border border-zinc-700 text-sm font-semibold text-slate-200 hover:border-brand-accent hover:text-brand-accent cursor-pointer transition-colors"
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