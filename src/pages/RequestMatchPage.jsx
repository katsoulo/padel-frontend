import { useState, useEffect } from "react";
import { generatePath, Link } from "react-router-dom";
import apiClient from "../api/client";
import { FlaskConical } from "lucide-react";
import { Calendar } from "lucide-react"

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
    const [isFriendlyMatchRequest, setIsFriendlyMatchRequest] = useState(false)
    const [teammates, setTeammates] = useState([]) //[{id}, {fullNAme}]
    const [teammateQuery, setTeammateQuery] = useState('')
    const [teammateResults, setTeammateResults] = useState([])



    useEffect(() => {
        apiClient.get('/courts/list').then((res) => setCourts(res.data))
    }, [])

    useEffect(() => {
        if (teammateQuery.trim().length < 2) {
            setTeammateResults([])
            return
        }
        const timeout = setTimeout(() => {
            apiClient
                .get('/users/search', { params: { query: teammateQuery}})
                .then((res) => setTeammateResults(res.data))
                .catch(() => setTeammateResults([]))
        }, 300)
        return () => clearTimeout(timeout)
    }, [teammateQuery])

    //Βρισκουμε το επιλεγμενο γηπεδο για να ξερουμε τι τυπος είναι
    const selectedCourt = courts.find((c) => String(c.id) === courtId)
    const isFlexibleCourtType = selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'

        //Καθοριζουμε ποιες επιλογες playersNeeded επιτρεπονται
    const getPlayerOption = () => {
        if (!selectedCourt) return ['1', '2', '3']
        if (selectedCourt.type === 'TENNIS') return ['1']
        if (selectedCourt.type === 'PADEL') return ['1', '2', '3']
        //Ελευθερς τυπος (5Χ5) μεχρι 4 ή ολοκληρη αντιπαλη ομαδα για φιλικο
        return  ['1', '2', '3', '4', 'team']
    }
    const playerOptions = getPlayerOption()

    //Mονο ενας συμπαικτης επιτρέπεται (δημιοηυργος +ενας ακομα)
    const addTeammate = (user) => {
        if (teammates.some ((t) => t.id === user.id)) return
        if (teammates.length >= 1) return
        setTeammates((prev) => [...prev, user])
        setTeammateQuery('')
        setTeammateResults([])
    }

    const removeTeammate = (id) => {
        setTeammates((prev) => prev.filter((t) => t.id !== id))
    }


    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (!courtId || !date || !hour) {
            setError('Συμπλήρωσε όλα τα πεδία')
            return
        }

        const requestedTime = new Date(`${date}T${hour}:${minute}:00`).toISOString()
        const playersNeededValue = playersNeeded === 'team' ? 8 : parseInt(playersNeeded)
        const playersNeededToSend = playersNeededValue + teammates.length

        try {
            const res = await apiClient.post('/matches/request-open', {
                courtId: parseInt(courtId),
                requestedTime,
                playersNeeded: playersNeededToSend,
                durationMinutes: parseInt(duration),
                isFriendlyMatchRequest,
                teammateIds: teammates.map((t) => t.id),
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
                        onChange = {(e) =>{ 
                            const id = e.target.value
                            setCourtId (id)
                            const court = courts.find((c) => String(c.id) === id)
                            const flexible = court && court.type !== 'TENNIS' && court.type !== 'PADEL'
                            setIsFriendlyMatchRequest(!!flexible)
                            setPlayersNeeded('1')
                            setTeammates([])
                        }}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none cursor-pointer" 
                        required
                    >
                        <option value = "">Επιλέξτε γήπεδο</option>
                        {courts.map((c) => (
                            <option key = {c.id} value = {c.id}>{c.name} ({c.type})</option>
                        ))}
                    </select>

                    <label className = "text-slate-300 text-sm block mb-2">Ημερομηνία</label>
                    <div className = "relative mb-4">
                        <input
                            type = "date"
                            value = {date}
                            onChange = {(e) => setDate(e.target.value)}
                            min = {new Date().toISOString().split('T')[0]}
                            className = "w-full p-2 rounded bg-zinc-800 text-white outline-none [&::-webkit-calendar-picker-indicator]:opacity-0"
                            required
                        />
                        <div className = "absolute inset-y-0 right-3 flex items-center pointer-events-none">
                            <Calendar className = "text-brand-accent" size = {18} />
                        </div>
                    </div>        
                    <label className = "text-slate-300 text-sm block mb-2"> Ωρα </label>
                    <div className = "flex gap-2 mb-4">
                        <select
                            value = {hour}
                            onChange = {(e) => setHour(e.target.value)}
                            className = "w-1/2 p-2 rounded bg-zinc-800 text-white outline-none cursor-pointer"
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
                            className = "w-14 p-2 rounded bg-zinc-800 text-white outline-none cursor-pointer"
                        >
                            <option value = "00">00</option>
                            <option value = "15">15</option>
                            <option value = "30">30</option>
                            <option value = "45">45</option>
                        </select>
                    </div>

                    {selectedCourt && !isFlexibleCourtType  && (
                        <>
                            <label className = "text-slate-300 text-sm block mb-2"> Τύπος Ματς</label>
                            <div className = "grid grid-cols-2 gap-2 mb-4">
                                <button
                                    type = "button"
                                    onClick = {() => {
                                        setIsFriendlyMatchRequest(false)
                                        setPlayersNeeded('1')
                                    }}
                                    className = {`p-2 py-1.5 rounded font-semibold text-sm cursor-pointer ${
                                        !isFriendlyMatchRequest
                                            ? 'bg-brand-accent text-black'
                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    Ανταγωνιστικό
                                </button>
                                <button
                                    type = "button"
                                    onClick = {() => {
                                        setIsFriendlyMatchRequest(true)
                                        setPlayersNeeded('1')
                                        setTeammates([])
                                    }}
                                    className = {`p-2 py-1.5 rounded font-semibold text-sm cursor-pointer ${
                                        isFriendlyMatchRequest
                                            ? 'bg-brand-accent text-black'
                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    Φιλίκο
                                </button>
                            </div>
                        </>
                    )}
                    
                    {selectedCourt?.type === 'PADEL' && !isFriendlyMatchRequest && (
                        <div className = "mb-4">
                            <label className = "text-slate-300 text-sm block mb-2">Συμπαίκτης (προαιρετικό)</label>

                            {teammates.length > 0 && (
                                <div className = "flex flex-wrap gap-2 mb-2">
                                    {teammates.map((t) => (
                                        <span
                                            key = {t.id}
                                            className = "bg-brand-accent text-black text-sm px-3 py-1 rounded-full flex items-center gap-2"
                                        >
                                            {t.fullName}
                                            <button
                                                type = "button"
                                                onClick = {() => removeTeammate(t.id)}
                                                className = "cursor-pointer font-bold"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {teammates.length === 0 && (
                                <div className = "relative">
                                    <input
                                        type = "text"
                                        value = {teammateQuery}
                                        onChange = {(e) => setTeammateQuery(e.target.value)}
                                        placeholder = "Αναζήτησε συμπαίκτη με όνομα..."
                                        className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                                    />
                                    {teammateResults.length > 0 && (
                                        <div className = "absolute z-10 w-full bg-zinc-800 rounded mt-1 max-h-40 overflow-y-auto">
                                            {teammateResults.map((u) => (
                                                <button
                                                    type = "button"
                                                    key = {u.id}
                                                    onClick = {() => addTeammate(u)}
                                                    className = "w-full text-left px-3 py-2 text-slate-200 hover:bg-zinc-700 cursor-pointer"
                                                >
                                                    {u.fullName} <span className = "text-slate-500 text-xs">({u.rating})</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {isFlexibleCourtType && isFriendlyMatchRequest && (
                        <div className = "mb-4">
                            <label className = "text-slate-300 text-sm block mb-2">Τύπος Ματς</label>
                            <div className="p-2 py-1.5 rounded font-semibold text-sm bg-brand-accent text-black text-center">
                                Φιλίκο
                            </div>
                            <p className = "text-slate-500 text-xs mt-2">
                                Μπορείς να ζητήσεις μέχρι 4 παίκτες ή να σου βρούμε αντίπαλη ομάδα
                            </p>
                        </div>
                    )}

                    <label className = "text-slate-300 text-sm block">Πόσους παίκτες χρειάζεσαι;</label>
                    <select
                        value = {playersNeeded}
                        onChange = {(e) => setPlayersNeeded(e.target.value)}
                        className = "w-full p-2 mb-6 rounded bg-zinc-800 text-white outline-none cursor-pointer"
                    >
                        {playerOptions.map((n) => (
                            <option key = {n} value = {n}>
                                {n === 'team' ? 'Βρες μου αντίπαλη ομάδα' : n}
                            </option>
                        ))}
                    </select>
                    <label className="text-slate-300 text-sm block mb-2 ">Διάρκεια</label>
                    <select
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full p-2 mb-6 rounded bg-zinc-800 text-white outline-none cursor-pointer"
                    >
                        <option value="60">1 ώρα</option>
                        <option value="90">1.5 ώρα</option>
                        <option value="120">2 ώρες</option>
                    </select>
                    <button
                        type = "submit"
                        className = "w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold cursor-pointer">
                            Αποστολή Αιτήματος
                        </button>
                </form>
            </div>
        </div>
    )
}

export default RequestMatchPage