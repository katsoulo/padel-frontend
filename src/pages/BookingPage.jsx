import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import apiClient from '../api/client'
import { ChevronLeft, CalendarDays, Clock, Timer, CheckCircle2 } from "lucide-react";
import logo from "../assets/elev8-logo.png";

const COURT_IMAGES = {
    "padel court 1": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiMeCenStJI4p9D_jaV7i3U5JfR06Dlfuxp0rR_th4jQ&s=10",
    "padel court 2": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThtOFMf8dYnYJfJcZ0Uu70CMTju8qqOy-mX6gmVEjAJg&s=10",
    "tennis court 1": "https://www.fortylove.gr/images/text_images/10374770125733266cdde828.04565399.jpg",
}

//Επιστρεφει την εικονα του γηπεδου με βαση το ονομα, αλλιως fallback με βαση τον τυπο
function getCourtImage(court) {
    const key = court?.name?.trim().toLowerCase()
    if (key && COURT_IMAGES[key]) return COURT_IMAGES[key]

    const type = court?.type?.toLowerCase() || ''
    if (type.includes('tennis')) return COURT_IMAGES["tennis court 1"]
    return COURT_IMAGES["padel court 1"]
}

function BookingPage() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [court, setCourt] = useState(null)
    const [date, setDate] = useState('')
    const [hour, setHour] = useState('')
    const [minute, setMinute] = useState('00')
    const [duration, setDuration] = useState('60')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        apiClient
            .get('/courts/list')
            .then((res) => {
                const found = res.data.find((c) => String(c.id) === id)
                setCourt(found || null)
            })
            .catch(() => setError('Δεν ηταν δυνατη η φορτωση των γηπεδων'))
    }, [id])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess(false)

        if (!date || !hour) {
            setError("Συμπληρωσε ημερομηνία και ωρα")
            return
        }

        const startDateTime = new Date(`${date}T${hour}:${minute}:00`)
        const endDateTime = new Date(startDateTime.getTime() + parseInt(duration) * 60000)

        try {
            await apiClient.post('/bookings/register', {
                courtId: parseInt(id),
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString()
            })
            setSuccess(true)
            setTimeout(() => navigate('/courts'), 1500)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφαλμα κατα την κράτηση')
        }
    }

    return (
        <div className="min-h-screen bg-brand-bg">
            {/* Hero Image */}
            <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
                <img
                    src={getCourtImage(court)}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-6 md:p-8">
                    <div className="absolute top-1 sm:top-2 md:top-4 -left-4 sm:left-2 md:left-4 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="h-25 sm:h-30 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <button
                            onClick={() => navigate(-1)}
                            className= "flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                        >
                            <ChevronLeft size={14} />
                            Πίσω
                        </button>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-16 sm:pt-0">
                        <h1 className="text-lg sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                            {court ? court.name : 'Φόρτωση...'}
                        </h1>
                        {court && (
                            <p className="text-slate-300 text-xs sm:text-base mt-2 drop-shadow-md px-4">
                                {court.type} · {court.pricePerHour}€/ώρα
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <div className="w-full max-w-md mx-auto px-4 pb-16 flex flex-col items-center">
                {success && (
                    <div className="w-full flex items-center gap-2 bg-green-900/40 border border-green-700/50 text-green-300 p-3 rounded-lg mb-4">
                        <CheckCircle2 size={18} className="shrink-0" />
                        <p className="text-sm">Η κράτηση έγινε επιτυχώς! Μεταφορά στα γήπεδα...</p>
                    </div>
                )}
                {error && (
                    <div className="w-full bg-red-900/30 border border-red-700/40 text-red-300 p-3 rounded-lg mb-4 text-sm">
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="w-full bg-brand-surface p-6 rounded-lg border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20"
                >
                    <label className="text-slate-300 text-sm flex items-center gap-2 mb-2">
                        <CalendarDays size={16} className="text-brand-accent" />
                        Ημερομηνία
                    </label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none focus:ring-2 focus:ring-brand-accent/50 transition-shadow [color-scheme:dark] cursor-pointer"
                        required
                    />

                    <label className="text-slate-300 text-sm flex items-center gap-2 mb-2">
                        <Clock size={16} className="text-brand-accent" />
                        Ώρα έναρξης
                    </label>
                    <div className="flex gap-2 mb-4">
                        <select
                            value={hour}
                            onChange={(e) => setHour(e.target.value)}
                            className="w-1/2 p-2 rounded bg-zinc-800 text-white outline-none focus:ring-2 focus:ring-brand-accent/50 transition-shadow cursor-pointer"
                            required
                        >
                            <option value="">Ώρα</option>
                            {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map((h) => (
                                <option key={h} value={h}>{h}</option>
                            ))}
                        </select>
                        <select
                            value={minute}
                            onChange={(e) => setMinute(e.target.value)}
                            className="w-1/2 p-2 rounded bg-zinc-800 text-white outline-none focus:ring-2 focus:ring-brand-accent/50 transition-shadow cursor-pointer"
                        >
                            <option value="00">00</option>
                            <option value="15">15</option>
                            <option value="30">30</option>
                            <option value="45">45</option>
                        </select>
                    </div>

                    <label className="text-slate-300 text-sm flex items-center gap-2 mb-2">
                        <Timer size={16} className="text-brand-accent" />
                        Διάρκεια
                    </label>
                    <select
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full p-2 mb-6 rounded bg-zinc-800 text-white outline-none focus:ring-2 focus:ring-brand-accent/50 transition-shadow cursor-pointer"
                    >
                        <option value="60">1 ώρα</option>
                        <option value="90">1.5 ώρα</option>
                        <option value="120">2 ώρες</option>
                    </select>

                    <button
                        type="submit"
                        className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-3 rounded font-semibold transition-colors cursor-pointer"
                    >
                        Επιβεβαίωση Κράτησης
                    </button>
                </form>
            </div>
        </div>
    )
}

export default BookingPage