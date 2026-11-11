import { Link } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { formatTime } from '../utils/daySchedule'
import StatusDot from './StatusDot'

const W = 300     //πλάτος κάρτας
const H = 200     //εκτίμηση ύψους, για να αποφασίσουμε αν χωράει από κάτω

//Κάρτα στο hover πάνω από μπλοκ κράτησης του Χρονοδιαγράμματος.
//Είναι position:fixed (όχι μέσα στη γραμμή) γιατί η γραμμή και ο scroll container την κόβουν με overflow.
//data: { b, st, to, needsResult, rect }   onMove / onCancel: προαιρετικά, τα κουμπιά φαίνονται μόνο αν δοθούν
function BookingHoverCard({ data, onEnter, onLeave, onMove, onCancel }) {
  const { b, st, to, needsResult, rect } = data
  const who = b.player?.fullName || b.guestName || '-'
  const type = b.matchRequest ? (b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό') : null
  const phone = b.player?.phone || b.guestPhone || null

  const left = Math.min(Math.max(8, rect.left), window.innerWidth - W - 8)
  const below = rect.bottom + H < window.innerHeight
  const pos = below
    ? { top: rect.bottom + 6 }
    : { top: rect.top - 6, transform: 'translateY(-100%)' }

  const meta = [type, st.total !== null ? `${st.filled}/${st.total} παίκτες` : null].filter(Boolean).join(' · ')

  return (
    <div
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className="fixed z-50 rounded-xl border border-zinc-700 bg-zinc-900 p-3.5 shadow-xl shadow-black/60"
      style={{ left, width: W, ...pos }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="truncate text-base font-bold text-white">{who}</p>
        <p className="flex-shrink-0 text-sm tabular-nums text-slate-400">
          {formatTime(b.startTime)} – {formatTime(b.endTime)}
        </p>
      </div>

      {meta && <p className="mt-0.5 text-sm text-slate-400">{meta}</p>}

      <div className="mt-2 flex flex-col gap-1 text-sm">
        {st.missingPlayers > 0 && <StatusDot className="text-amber-400">Λείπουν {st.missingPlayers} παίκτες</StatusDot>}
        {st.pendingConf > 0 && <StatusDot className="text-amber-400">{st.pendingConf} σε αναμονή επιβεβαίωσης</StatusDot>}
        {st.declinedConf > 0 && <StatusDot className="text-red-400">{st.declinedConf} δεν θα έρθουν</StatusDot>}
        {needsResult && <StatusDot className="text-sky-400">Χωρίς αποτέλεσμα</StatusDot>}
        {phone && (
          <p className="mt-0.5 flex items-center gap-1.5 font-semibold tabular-nums text-white">
            <Phone size={14} className="text-red-400" />
            {phone}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
        {phone && (
          <a href={`tel:${phone}`} className="rounded-md bg-brand-accent px-3 py-1.5 text-black hover:brightness-110 transition">
            Κλήση
          </a>
        )}
        <Link to={to} className="rounded-md border border-zinc-600 px-3 py-1.5 text-white hover:border-brand-accent hover:text-brand-accent transition-colors">
          {needsResult ? 'Αποτέλεσμα' : 'Άνοιγμα'}
        </Link>
        {onMove && (
          <button type="button" onClick={() => onMove(b)} className="rounded-md border border-zinc-600 px-3 py-1.5 text-white hover:border-brand-accent hover:text-brand-accent cursor-pointer transition-colors">
            Μετακίνηση
          </button>
        )}
        {onCancel && (
          <button type="button" onClick={() => onCancel(b)} className="rounded-md border border-red-400/50 px-3 py-1.5 text-red-400 hover:bg-red-400/10 cursor-pointer transition-colors">
            Ακύρωση
          </button>
        )}
      </div>
    </div>
  )
}

export default BookingHoverCard