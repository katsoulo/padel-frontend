import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import apiClient from '../api/client'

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

        const startDateTime = new Date (`${date}T${hour}:${minute}:00`)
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
        <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
            <div className = "w-full max-w-md">
                <Link to = "/courts" className = "text-brand-accent block mb-6"> Πισω στα γήπεδα </Link>

                <div className = "bg-brand-surface p-6 rounded-lg mb-6">
                    <h1 className = "text-white text-xl font-bold mb-1">
                        {court ? court.name : 'Φορτωση..'}
                    </h1>
                    {court && (
                        <p className = "text-slate-400 text-sm">{court.type} - {court.pricePerHour}€/ώρα</p>
                    )}
                </div>

                {success && (
                    <p className = "bg-green-900 text-green-300 p-3 rounded mb-4">
                        Η κράτηση εγινε επιτυχώς! Μεταφορα στα γήπεδα...
                    </p>
                )}
                {error && <p className = "text-red-400 mb-4">{error}</p>}

                <form onSubmit = {handleSubmit} className = "bg-brand-surface p-6 rounded-lg">
                    <label className = "text-slate-300 text-sm block mb-2"> Ημερομηνία</label>
                    <input 
                        type="date"
                        value = {date}
                        onChange = {(e) => setDate(e.target.value)}
                        min = {new Date().toISOString().split('T')[0]}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none"
                        required
                    />

                    <label className="text-slate-300 text-sm block mb-2">Ώρα εναρξης</label>
                    <div className="flex gap-2 mb-4">
                        <select
                            value={hour}
                            onChange={(e) => setHour(e.target.value)}
                            className="w-1/2 p-2 rounded bg-zinc-800 text-white outline-none"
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
                            className="w-1/2 p-2 rounded bg-zinc-800 text-white outline-none"
                        >
                            <option value="00">00</option>
                            <option value="15">15</option>
                            <option value="30">30</option>
                            <option value="45">45</option>
                        </select>
                    </div>

                    <label className = "text-slate-300 text-sm block mb-2">Διάρκεια</label>
                    <select
                        value = {duration}
                        onChange = {(e) => setDuration(e.target.value)}
                        className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                    >
                        <option value = "60">1 ώρα</option>
                        <option value = "90">1.5 ώρα</option>
                        <option value = "120">2 ώρες</option>
                    </select>

                    <button
                        type = "submit"
                        className = "w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold"
                    >
                        Επιβεβαίωση Κράτησης
                    </button>    
                </form>
            </div>
        </div>
    )
}

export default BookingPage