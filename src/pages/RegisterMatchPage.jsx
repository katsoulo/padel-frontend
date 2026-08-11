import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";

function RegisterMatchPage() {
    const navigate = useNavigate()
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [courtId, setCourtId] = useState('')
    const [team1PlayerIds, setTeam1PlayerIds] = useState([])
    const [team2PlayerIds, setTeam2PlayerIds] = useState([])
    const [team1Score, setTeam1Score] = useState('')
    const [team2Score, setTeam2Score] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [recentBookings, setRecentBookings] = useState([])

    //Φορτώνουμε γηπεδα και παικτες μια φορα στο ανοιγμα της σελίδας
    useEffect (() =>{
        apiClient.get('/courts/list').then((res) => setCourts(res.data))
        apiClient.get('/users').then((res) => 
            setPlayers(res.data.filter((u) => u.role === 'PLAYER')))
        apiClient.get('/bookings/recent-for-owner').then((res) => setRecentBookings(res.data)).catch(() => {})
    }, [])



    const [restrictedPlayers, setRestrictedPlayers] = useState(null) // null = όλοι, αλλιώς array

    const pickRecentBooking = (booking) => {
        setCourtId(String(booking.courtId))
        setTeam1PlayerIds([])
        setTeam2PlayerIds([])

        const actualPlayers = booking.matchRequest
            ? booking.matchRequest.participants.map((p) => p.user)
            : [booking.player]
        setRestrictedPlayers(actualPlayers)
    }

    //Βρισκουμε το επιλεγμενο γήπεδο για να ξέρουμε τον τυπο(PADEL/TENNIS)
    const selectedCourt = courts.find((c) => String(c.id) ===courtId)

    const isFlexibleTeamSize = selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'
    const teamSize = selectedCourt?.type === 'TENNIS' ? 1 : selectedCourt?.type === 'PADEL' ? 2 : null

    //Προσθέτει/αφαιρει τον παικτη απο μια ομάδα οταν κλικαρουμε το checkbox tou
    //Αν υπαρχει ηδη στην αλλη ομάδα τον αφαιρουμε απο εκει
    const toggleTeam1Player = (playerId) => {
        setTeam2PlayerIds((prev) => prev.filter((id) => id !== playerId))
        setTeam1PlayerIds((prev) =>
            prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId])
    }

    const toggleTeam2Player = (playerId) => {
        setTeam1PlayerIds((prev) => prev.filter((id) => id !== playerId))
        setTeam2PlayerIds((prev) =>
            prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
        )
    }


    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        //Ελεγχος πριν στείλουμε τίποτα στο backend
        if (!courtId) {
             setError('Επίλεξε γήπεδο')
            return
        }
        if (isFlexibleTeamSize) {
            if (team1PlayerIds.length < 1 || team2PlayerIds.length < 1) {
                setError('Κάθε ομάδα χρειάζεται τουλάχιστον 1 παίκτη')
                return
            }
            if (team1PlayerIds.length !== team2PlayerIds.length) {
                setError('Οι ομάδες πρέπει να έχουν ίσο αριθμό παικτών')
                return
            }
        } else {
            if (team1PlayerIds.length !== teamSize || team2PlayerIds.length !== teamSize) {
                setError(`Επίλεξε ακριβώς ${teamSize} παίκτη${teamSize > 1 ? 'ές' : ''} ανά ομάδα`)
                return
            }
        }

        if (team1Score === '' || team2Score === '') {
            setError('Συμλήρωσε το σκορ και των δυο ομάδων')
            return
        }

        try {
            await apiClient.post('/matches/register', {
                courtId: parseInt(courtId),
                team1PlayerIds,
                team2PlayerIds,
                team1Score: parseInt(team1Score),
                team2Score: parseInt(team2Score),
            })
            setSuccess('Το ματς καταγράφηκε επιτυχως!Τα ratings ενημερώθηκαν.')
            //Παμε στην καταταξη να δουμε τα νεα rating
            setTimeout(() => navigate('/leaderboard'),1500)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφαλμα κατά την καταγραφή του ματς')
        }
    }

    return (
        <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
            <div className = "w-full max-w-lg">
                <Link to = "/dashboard" className = "text-brand-accent block mb-6">Πίσω στο dashboard</Link>

                <h1 className = "text-white text-xl font-bold mb-6">Καταγραφή Αποτελέσματος Ματς</h1>
                {recentBookings.length > 0 && (
                  <div className="bg-brand-surface p-4 rounded-lg mb-4">
                        <p className="text-slate-400 text-sm mb-2">Πρόσφατα ματς (τελευταίες 48 ώρες):</p>
                            <div className="flex flex-wrap gap-2">
                                {recentBookings.map((b) => (
                                    <button
                                        key={b.id}
                                        onClick={() => pickRecentBooking(b)}
                                        className="bg-zinc-800 hover:bg-zinc-700 text-white text-sm px-3 py-1.5 rounded"
                                    >
                                        {b.court.name} — {new Date(b.startTime).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}
                                    </button>
                                ))}
                            </div>
                        </div>
                )}
                {success && <p className = "bg-green-900 text-green-300 p-3 rounded mb-4">{success}</p>}
                {error && <p className = "text-red-400 mb-4">{error}</p>}

                <form onSubmit = {handleSubmit} className = "bg-brand-surface p-6 rounded-lg">
                    <label className = "text-slate-300 text-sm block mb-2">Γήπεδο</label>
                    <select
                        value = {courtId}
                        onChange = {(e) => {
                            setCourtId(e.target.value)
                            //Καθαριζει τις επιλογες ων παικτων οταν αλλαζει το γηπεδο
                            setTeam1PlayerIds([])
                            setTeam2PlayerIds([])
                        }}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none"
                        required
                    >
                        <option value = "">Eπιλέξτε Γήπεδο</option>
                        {courts.map((c) => (
                            <option key = {c.id} value = {c.id} > {c.name} ({c.type})</option>
                        ))}
                    </select>

                    {selectedCourt && (
                        <p className="text-slate-400 text-xs mb-4">
                            {isFlexibleTeamSize
                                ? 'Ελεύθερος αριθμός παικτών ανά ομάδα (πρέπει να είναι ίσος)'
                                : `Απαιτούνται ${teamSize} παίκτης/ές ανά ομάδα`}
                        </p>
                    )}

                    <div className = "grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">
                                Ομαδα 1 ({team1PlayerIds.length}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className = "bg-zinc-800 rounded p-2 h-40 overflow-y-auto space-y-1">
                                {(restrictedPlayers || players).map ((p) => (
                                    <label key = {p.id} className = "flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type = "checkbox"
                                            checked = {team1PlayerIds.includes(p.id)}
                                            onChange = {() => toggleTeam1Player(p.id)}
                                            className = "accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">
                                Ομαδα 2 ({team2PlayerIds.length}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className = "bg-zinc-800 rounded p-2 h-40 overflow-y-auto space-y-1">
                                {(restrictedPlayers || players).map ((p) => (
                                    <label key = {p.id} className = "flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type = "checkbox"
                                            checked = {team2PlayerIds.includes(p.id)}
                                            onChange = {() => toggleTeam2Player(p.id)}
                                            className = "accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className = "grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">Σκορ Ομάδας 1</label>
                            <input 
                                type = "number"
                                min = "0"
                                value = {team1Score}
                                onChange = {(e) => setTeam1Score(e.target.value)}
                                className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                                required
                            />
                        </div>
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">Σκορ Ομάδας 2</label>
                            <input 
                                type = "number"
                                min = "0"
                                 value = {team2Score}
                                onChange = {(e) => setTeam2Score(e.target.value)}
                                className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                                required
                            />
                        </div>
                    </div>
            
                    <button
                         type = "submit"
                        className = "w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold"
                    >
                        Καταγραφή Ματς
                    </button>
                </form>
            </div>
        </div>
    )
}

export default RegisterMatchPage