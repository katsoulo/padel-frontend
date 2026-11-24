import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Check, ClipboardList, Clock, Phone } from 'lucide-react'
import { getBookingStatus, getLevelRange } from '../utils/bookingStatus'
import { formatTime } from '../utils/daySchedule'
import { formatWhen } from '../utils/issueTypes'
import StatusDot from './StatusDot'
import BookingSeats from './BookingSeats'


//ΓΙΑ DASBOARD / MY COURT BOOKINGS: μια γραμμή κράτησης με τις εκκρεμότητες του owner (απουσίες, λείπουν παίκτες, χωρίς αποτέλεσμα, σε αναμονή επιβεβαίωσης)
//Χρώμα λωρίδας (στατικά classes για το Tailwind):
//λαχανί = δεν χρειάζεται ενέργεια, κόκκινο = απουσίες, κεχριμπαρί = λείπουν παίκτες,
//γαλάζιο = λείπει αποτέλεσμα, γκρι = μόνο αναμονή επιβεβαίωσης
const STRIPE = {
  ok: 'border-l-brand-accent',
  red: 'border-l-red-400',
  amber: 'border-l-amber-400',
  sky: 'border-l-sky-400',
  zinc: 'border-l-zinc-600',
  done: 'border-l-zinc-600',   //το ματς τελείωσε και δεν χρειάζεται ενέργεια
}

//Χρώμα βέλους: ίδιο με τη λωρίδα της γραμμής (στατικά classes για το Tailwind)
const CHEVRON = {
  ok: 'text-brand-accent',
  red: 'text-red-400',
  amber: 'text-amber-400',
  sky: 'text-sky-400',
  zinc: 'text-zinc-500',
  done: 'text-zinc-500',
}

const rowTone = (issues) => {
  const types = issues.map((i) => i.type)
  if (types.includes('DECLINED')) return 'red'
  if (types.includes('OPEN_SPOTS')) return 'amber'
  if (types.includes('NO_RESULT')) return 'sky'
  if (types.includes('UNCONFIRMED')) return 'amber'
  return 'ok'
}

const rowLink = (b, issues) => {
  if (issues.some((i) => i.type === 'NO_RESULT')) return '/matches/register'
  return b.matchRequest ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}` : '/my-court-bookings'
}

const ACTION_BTN = 'flex-shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm px-2.5 sm:px-3 py-1 sm:py-1.5 min-h-[36px] rounded-md border border-zinc-700 text-slate-300 hover:border-brand-accent hover:text-brand-accent cursor-pointer transition-colors'

//Χρώμα του chip χρόνου: σε εξέλιξη = λαχανί, ξεκινά σε ≤30′ = κεχριμπαρί, αλλιώς ουδέτερο γκρι
const TIME_TONE = {
  live: 'text-brand-accent bg-brand-accent/10 ring-brand-accent/30',
  soon: 'text-amber-300 bg-amber-400/10 ring-amber-400/30',
  later: 'text-slate-200 bg-white/5 ring-white/10',
}

//Λεπτά -> "42′" ή "2ώ 10′"
const fmtMins = (m) => {
  if (m < 60) return `${m}′`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h}ώ ${r}′` : `${h}ώ`
}

//Έξτρα πληροφορίες για το κενό στη μέση της γραμμής:
//χρόνος (σε εξέλιξη: πόσο απομένει + progress bar, επόμενο: σε πόση ώρα ξεκινά) και επίπεδο παικτών όταν λείπουν παίκτες
const getExtras = (b, now, st, showDate, hideStartsIn) => {
  const start = new Date(b.startTime), end = new Date(b.endTime)
  let time = null
  if (!showDate) {
    if (start <= now && end >= now) {
      const total = end - start
      time = { live: true, label: `Απομένουν ${fmtMins(Math.max(Math.ceil((end - now) / 60000), 1))}`, progress: total > 0 ? Math.min(Math.max((now - start) / total, 0), 1) : 0 }
    } else if (start > now && !hideStartsIn) {
      const mins = Math.max(Math.ceil((start - now) / 60000), 1)
      time = { live: false, soon: mins <= 30, label: `Ξεκινά σε ${fmtMins(mins)}` }
    }
  }
  const range = st.missingPlayers > 0 ? getLevelRange(b) : null
  const level = range ? (range.min === range.max ? `${range.min}` : `${range.min}–${range.max}`) : null
  return time || level ? { time, level } : null
}

//Μια γραμμή κράτησης: ώρα | όνομα | κατάσταση + ενέργεια | βελάκι
//Κινητό: όλα στοιβάζονται και το βελάκι μένει κεντραρισμένο δεξιά
//issues: οι εκκρεμότητες της κράτησης (από το getOwnerIssues), showDate: ημερομηνία αντί για ώρες (ενότητα Άλλες ημέρες)
//hideStartsIn: κρύβει το "Ξεκινά σε…" (το DayOverview το ζητά στο φίλτρο Όλα + προβολή Γήπεδο)
//Στη μέση της γραμμής: χρόνος (πόσο απομένει / σε πόση ώρα ξεκινά) και επίπεδο παικτών (όταν λείπουν παίκτες)
function BookingRow({ b, now, issues = [], isNext = false, showCourt = true, showDate = false, hideStartsIn = false, onAcknowledge }) {
  const navigate = useNavigate()
  const start = new Date(b.startTime)
  const end = new Date(b.endTime)
  const isNow = start <= now && end >= now
  const isPast = end < now && issues.length === 0 && !showDate
  const st = getBookingStatus(b)
  const who = b.player?.fullName || b.guestName || '-'
  const needsResult = issues.some((i) => i.type === 'NO_RESULT')
  const declined = issues.find((i) => i.type === 'DECLINED')

  //Χωρίς matchRequest και χωρίς θέσεις παικτών = κράτηση ολόκληρου γηπέδου
  const type = b.matchRequest
    ? (b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό')
    : st.total === null ? 'Ολόκληρο γήπεδο' : null
  const extras = getExtras(b, now, st, showDate, hideStartsIn)
  const sub = [showCourt ? b.court?.name : null, type].filter(Boolean).join(' · ')

  //Το κλικ στα κουμπιά δεν πρέπει να ανοίγει τη σελίδα της κράτησης (γι' αυτό το preventDefault)
  const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn() }

  return (
    <div className="@container">
    <Link
      to={rowLink(b, issues)}
      className={`relative flex items-center gap-2 p-2.5 rounded-xl border-y border-r border-zinc-800 border-l-4 ${STRIPE[isPast ? 'done' : rowTone(issues)]} bg-zinc-900/70 shadow-md shadow-black/30 hover:bg-zinc-800/80 transition-colors sm:p-3 sm:grid sm:gap-x-4 sm:grid-cols-[150px_minmax(0,1fr)_auto_20px] sm:items-center ${isPast ? 'opacity-50' : ''}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:contents">
        {/* Ώρα (ή ημερομηνία) */}
        <div>
          {showDate ? (
            <p className="text-base sm:text-lg font-bold tabular-nums text-white">{formatWhen(b.startTime)}</p>
          ) : (
            <>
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
            </>
          )}
        </div>

        {/* Όνομα + τύπος / γήπεδο */}
        <div className="min-w-0">
          <p className="text-white text-[15px] sm:text-lg font-semibold truncate">{who}</p>
          {sub && <p className="text-slate-400 text-xs sm:text-sm truncate">{sub}</p>}
        </div>

        {/* Κατάσταση + ενέργεια. Αν είναι άδειο κρύβεται στο κινητό, για να μην αφήνει κενό */}
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 sm:justify-end empty:hidden sm:empty:flex">
          {!isPast && <BookingSeats b={b} />}
          {/* Το "4/4 παίκτες" δεν λέει κάτι όταν είναι γεμάτο, το δείχνουμε μόνο όταν λείπουν παίκτες */}
          {st.total !== null && st.missingPlayers > 0 && (
            <StatusDot className={`${st.missingPlayers > 0 ? 'text-amber-400' : 'text-brand-accent'} max-sm:text-xs`}>
              {st.filled}/{st.total} παίκτες
            </StatusDot>
          )}
          {st.pendingConf > 0 && <StatusDot className="text-amber-400 max-sm:text-xs"><Phone size={14} aria-hidden="true" />{st.pendingConf} σε αναμονή</StatusDot>}
          {st.declinedConf > 0 && <StatusDot className="text-red-400 max-sm:text-xs">{st.declinedConf} δεν θα έρθουν</StatusDot>}
          {declined && (
            <button
              type="button"
              onClick={stop(() => onAcknowledge?.(declined.ids))}
              title="Ενημερώθηκα, να φύγει από τις εκκρεμότητες"
              className={ACTION_BTN}
            >
              <Check size={14} />
              Ενημερώθηκα
            </button>
          )}
          {needsResult && (
            <>
              <StatusDot className="text-sky-400 max-sm:text-xs">Χωρίς αποτέλεσμα</StatusDot>
              
            </>
          )}
        </div>
      </div>

      {/* Χρόνος (πάνω) + επίπεδο (κάτω): κεντραρισμένα στο κάτω μέρος της κάρτας. Μόνο όταν η γραμμή είναι αρκετά πλατιά */}
      {extras && (
        <div className="pointer-events-none absolute bottom-1.5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap @3xl:flex">
          {extras.time && (
            <div className="flex flex-col items-center gap-1">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ring-1 ring-inset ${TIME_TONE[extras.time.live ? 'live' : extras.time.soon ? 'soon' : 'later']}`}>
                <Clock size={12} aria-hidden="true" />
                {extras.time.label}
              </span>
              {extras.time.live && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-700" aria-hidden="true">
                  <div className="h-full rounded-full bg-brand-accent" style={{ width: `${Math.round(extras.time.progress * 100)}%` }} />
                </div>
              )}
            </div>
          )}
          {extras.level && (
            <span className="text-sm text-slate-200" title="Rating των παικτών που έχουν ήδη μπει">
              Επίπεδο <span className="font-semibold text-brand-accent tabular-nums">{extras.level.split('–').map((n, i) => (i === 0 ? n : <span key={i}><span className="text-slate-500 ml-1 mr-1">–</span>{n}</span>))}</span>
            </span>
          )}
        </div>
      )}

      <ChevronRight size={20} className={`flex-shrink-0 sm:justify-self-end ${CHEVRON[isPast ? 'done' : rowTone(issues)]} ${isPast ? '' : 'animate-nudge-x motion-reduce:animate-none'}`} />
    </Link>
    </div>
  )
}

export default BookingRow