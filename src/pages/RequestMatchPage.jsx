import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function RequestMatchPage() {
    const [courts, setCourts] = useState([])
    const [courtId, setCourtId] = useState('')
    const [date, setDate] = useState('')
    const [hour, setHour] = useState('')
    const [minute, setMinute] = useState('00')
    const [playersNeeded, setPlayersNeeded] = useState('1')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [duration, setDuration] = useState('60')
    
    useEffect(() => {
        apiClient.get('/courts/list').then((res) => setCourts(res.data))
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (!courtId || !date || !hour) {
            setError('Συμπλήρωσε όλα τα πεδία')
            return
        }

        const requestedTime = new Date(`${date}T${hour}:${minute}:00`).toISOString()

        try {
            const res = await apiClient.post('/matches/request-open', {
                courtId: parseInt(courtId),
                requestedTime,
                playersNeeded: parseInt(playersNeeded),
                durationMinutes: parseInt(duration),
            })
            setSuccess('Το αίτημά σου δημιουργήθηκε! Οι άλλοι παίκτες θα το δουν στις "Ανοιχτές Θέσεις".')
        } catch (err) {
            setError(err.response?.data?.message || 'Σφαλμαα κατάα την αποστολή του αιτήματος')
        }
    }

    return (
        <div className = "min-h-screen bg-brand-bg flex flex-col items-center p-8">
            <div className = "w-full max-w-md">
                <Link to = "/dashboard" className = "text-brand-accent block mb-6">Πίσω στο dashboard</Link>

                <h1 className = "text-white text-xl font-bold mb-6"> Ζήτησε Ματς</h1>

                {success && <p className = "bg-green-900 text-green-300 p-3 rounded mb-4">{success}</p>}
                {error && <p className = "text-red-400 mb-4"> {error}</p>}

                <form onSubmit = {handleSubmit} className = "bg-brand-surface p-6 rounded-lg">
                    <label className = "text-slate-300 text-sm block mb-2">Γήπεδο</label>
                    <select
                        value = {courtId}
                        onChange = {(e) => setCourtId (e.target.value)}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none"
                        required
                    >
                        <option value = "">Επιλέξτε γήπεδο</option>
                        {courts.map((c) => (
                            <option key = {c.id} value = {c.id}>{c.name} ({c.type})</option>
                        ))}
                    </select>

                    <label className = "text-slate-300 text-sm block mb-2">Ημερομηνία</label>
                    <input
                        type = "date"
                        value = {date}
                        onChange = {(e) => setDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none"
                        required
                    />

                    <label className = "text-slate-300 text-sm block mb-2"> Ωρα </label>
                    <div className = "flex gap-2 mb-4">
                        <select
                            value = {hour}
                            onChange = {(e) => setHour(e.target.value)}
                            className = "w-1/2 p-2 rounded bg-zinc-800 text-white outline-none"
                            required
                        >
                            <option value = ""> Ώρα </option>
                            {Array.from({ length:24}, (_, i) => String(i).padStart(2, '0')).map((h) => (
                                <option key = {h} value = {h}>{h}</option>
                            ))}    
                        </select>
                        <select
                            value = {minute}
                            onChange = {(e) => setMinute(e.target.value)}
                            className = "w-12 p-2 rounded bg-zinc-800 text-white outline-none"
                        >
                            <option value = "00">00</option>
                            <option value = "15">15</option>
                            <option value = "30">30</option>
                            <option value = "45">45</option>
                        </select>
                    </div>

                    <label className = "text-slate-300 text-sm block">Πόσους παίκτες χρειάζεσαι;</label>
                    <select
                        value = {playersNeeded}
                        onChange = {(e) => setPlayersNeeded(e.target.value)}
                        className = "w-full p-2 mb-6 rounded bg-zinc-800 text-white outline-none"
                    >
                        <option value = "1">1</option>
                        <option value = "2">2</option>
                        <option value = "3">3</option>
                    </select>
                    <label className="text-slate-300 text-sm block mb-2">Διάρκεια</label>
                    <select
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full p-2 mb-6 rounded bg-zinc-800 text-white outline-none"
                    >
                        <option value="60">1 ώρα</option>
                        <option value="90">1.5 ώρα</option>
                        <option value="120">2 ώρες</option>
                    </select>
                    <button
                        type = "submit"
                        className = "w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold">
                            Αποστολή Αιτήματος
                        </button>
                </form>
            </div>
        </div>
    )
}

export default RequestMatchPage