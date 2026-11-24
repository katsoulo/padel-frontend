import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'

//Οθόνη επιβεβαίωσης μετά την καταχώρηση
function BookingSuccess({ details, onAnother, title = 'Η κράτηση καταχωρήθηκε' }) {
    return (
        <div className="max-w-md mx-auto bg-zinc-800/80 rounded-xl p-6 border border-white/10 ring-1 ring-brand-accent/20 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-brand-accent/15 text-brand-accent flex items-center justify-center mb-4">
                <Check size={28} />
            </div>
            <h2 className="text-white text-xl font-bold">{title}</h2>
            <dl className="mt-5 space-y-2 text-sm text-left">
                {details.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                        <dt className="text-slate-400">{label}</dt>
                        <dd className="text-white text-right">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="mt-6 flex flex-col sm:flex-row gap-2">
                <button
                    type="button"
                    onClick={onAnother}
                    className="flex-1 bg-brand-accent hover:bg-brand-accent-hover text-black font-semibold py-3 rounded-lg cursor-pointer transition-colors"
                >
                    Νέα κράτηση
                </button>
                <Link
                    to="/my-court-bookings"
                    className="flex-1 bg-zinc-700/60 hover:bg-zinc-600/80 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                    Δες τις κρατήσεις
                </Link>
            </div>
        </div>
    )
}

export default BookingSuccess