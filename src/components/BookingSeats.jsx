import { Plus } from 'lucide-react'
import Avatar from './Avatar'
import { getBookingSeats } from '../utils/bookingStatus'

//ΓΙΑ DASHBOARD / MY COURT BOOKINGS: avatar των παικτών μιας κράτησης + διακεκομμένες κενές θέσεις (όπως στις κρατήσεις του παίκτη)
//Δοτάκι πάνω-δεξιά στο avatar = κατάσταση επιβεβαίωσης παρουσίας (εμφανίζεται μόνο αν έχει ζητηθεί επιβεβαίωση)
const DOT = {
  CONFIRMED: { color: 'bg-emerald-400', label: 'Επιβεβαίωσε' },
  PENDING: { color: 'bg-amber-400', label: 'Σε αναμονή επιβεβαίωσης' },
  DECLINED: { color: 'bg-red-400', label: 'Δεν θα έρθει' },
}

const SIZE = 'w-9 h-9 sm:w-10 sm:h-10'

function Seat({ seat }) {
  if (seat.kind === 'empty') {
    return (
      <div
        title="Ελεύθερη θέση"
        className={`${SIZE} -ml-2 first:ml-0 rounded-full border-[1.5px] border-dashed border-brand-accent text-brand-accent bg-brand-surface flex items-center justify-center flex-shrink-0`}
      >
        <Plus size={14} />
      </div>
    )
  }
  if (seat.kind === 'anon') {
    return (
      <div
        title="GuestPlayer"
        className={`${SIZE} -ml-2 first:ml-0 rounded-full ring-2 ring-brand-surface bg-violet-500 text-white text-sm font-bold flex items-center justify-center flex-shrink-0`}
      >
        ?
      </div>
    )
  }
  const dot = DOT[seat.confirmation?.status]
  return (
    <div title={seat.player.fullName} className="relative -ml-2 first:ml-0 rounded-full ring-2 ring-brand-surface flex-shrink-0">
      <Avatar name={seat.player.fullName} avatarUrl={seat.player.avatarUrl} size={SIZE} textSize="text-xs" />
      {dot && (
        <span
          title={dot.label}
          className={`absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-brand-surface ${dot.color}`}
        />
      )}
    </div>
  )
}

const Stack = ({ seats }) => (
  <div className="flex items-center">
    {seats.map((s, i) => <Seat key={i} seat={s} />)}
  </div>
)

function BookingSeats({ b }) {
  const { teams, seats } = getBookingSeats(b)

  if (teams) {
    return (
      <div className="flex items-center gap-2">
        <Stack seats={teams[0]} />
        <span className="text-[10px] font-bold text-slate-500" aria-hidden="true">VS</span>
        <Stack seats={teams[1]} />
      </div>
    )
  }
  if (!seats.length) return null
  return <Stack seats={seats} />
}

export default BookingSeats