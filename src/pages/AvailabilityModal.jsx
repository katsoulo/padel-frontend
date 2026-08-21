import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from '../api/client';
import { X } from "lucide-react";

const COURT_IMAGES = {
    "padel court 1": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiMeCenStJI4p9D_jaV7i3U5JfR06Dlfuxp0rR_th4jQ&s=10",
    "padel court 2": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThtOFMf8dYnYJfJcZ0Uu70CMTju8qqOy-mX6gmVEjAJg&s=10",
    "tennis court 1": "https://www.fortylove.gr/images/text_images/10374770125733266cdde828.04565399.jpg",
}

function getCourtImage(court) {
    const key = court?.name?.trim().toLowerCase()
    if (key && COURT_IMAGES[key]) return COURT_IMAGES[key]

    const type = court?.type?.toLowerCase() || ''
    if (type.includes('tennis')) return COURT_IMAGES["tennis court 1"]
    return COURT_IMAGES["padel court 1"]
}

function AvailabilityModal({ courtId, onClose }) {
    const [court, setCourt] = useState(null)
    const [date, setDate] = useState('')
    const [bookedSlots, setBookedSlots] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        apiClient
            .get('/courts/list')
            .then((res) => {
                const found = res.data.find((c) => String(c.id) === String(courtId))
                setCourt(found || null)
            })
            .catch(() => setError('Δεν ήταν δυνατη η φορτωση στοιχείων γηπέδου'))
    }, [courtId])

    useEffect(() => {
        if (!date) {
            setBookedSlots([])
            return
        }
        setLoading(true)
        setError('')
        apiClient
            .get(`/courts/${courtId}/availability`, { params: { date } })
            .then((res) => setBookedSlots(res.data.bookedSlots))
            .catch(() => setError('Δεν ήταν δυνατη η φόρτωση διαθεσιμότητας'))
            .finally(() => setLoading(false))
    }, [date, courtId])

    // Κλείσιμο με Escape
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKey)
        return () => window.removeEventListener('keydown', handleKey)
    }, [onClose])

    const formatTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    return (
        // Backdrop
        <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={onClose}
        >
            {/* Modal card — σταματάμε το click propagation ώστε να μην κλείνει όταν πατάς μέσα */}
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md bg-brand-surface rounded-lg border border-zinc-800 ring-1 ring-brand-accent/20 shadow-xl shadow-black/40 overflow-hidden max-h-[90vh] overflow-y-auto"
            >
                {/* Mini hero */}
                <div className="relative h-32 sm:h-40 w-full overflow-hidden">
                    <img
                        src={getCourtImage(court)}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-brand-surface" />

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            onClose()
                        }}
                        className="absolute top-3 right-3 z-10 bg-black/30 hover:bg-black/50 backdrop-blur-xs text-white/80 hover:text-white rounded-full p-1.5 transition-colors cursor-pointer"
                        aria-label="Κλείσιμο"
                    >
                        <X size={18} />
                    </button>

                    <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
                        <h2 className="text-lg sm:text-xl font-bold text-white drop-shadow-md">
                            {court ? court.name : 'Φόρτωση...'}
                        </h2>
                        {court && (
                            <p className="text-slate-300 text-xs sm:text-sm mt-1 drop-shadow-md">
                                {court.type} · {court.pricePerHour}€/ώρα
                            </p>
                        )}
                    </div>
                </div>

                {/* Περιεχόμενο */}
                <div className="p-6">
                    <label className="text-slate-300 text-sm block mb-2">Επιλέξτε ημερομηνία</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full p-2 rounded bg-zinc-800 text-white outline-none [color-scheme:dark] focus:ring-2 focus:ring-brand-accent/50 transition-shadow"
                    />
                    {error && <p className="text-red-400 mt-3 text-sm">{error}</p>}
                    {loading && <p className="text-slate-400 mt-3 text-sm">Φόρτωση διαθεσιμότητας..</p>}

                    {!loading && date && (
                        <>
                            {bookedSlots.length === 0 ? (
                                <p className="text-brand-accent mt-4">
                                    Το γήπεδο είναι τελείως ελεύθερο αυτή την ημέρα!
                                </p>
                            ) : (
                                <>
                                    <p className="text-slate-400 text-sm mt-4 mb-2">Κλεισμένες ώρες:</p>
                                    <div className="space-y-2 mb-2">
                                        {bookedSlots.map((slot, i) => (
                                            <div key={i} className="bg-red-900/40 text-red-300 p-2 rounded text-sm">
                                                {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-slate-300 text-sm">
                                        Οποιαδήποτε ώρα δεν αναφέρεται παραπάνω είναι διαθέσιμη.
                                    </p>
                                </>
                            )}

                            <Link
                                to={`/courts/${courtId}/book`}
                                className="block text-center mt-4 bg-brand-accent hover:bg-brand-accent-hover text-black p-2.5 rounded font-semibold transition-colors"
                            >
                                Κράτησε τώρα
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default AvailabilityModal