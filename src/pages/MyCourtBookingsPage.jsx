import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function MyCourtBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] =useState(true)
    const [error, setError] = useState('')
    const [showPast, setShowPast] = useState(false)
    const [players, setPlayers] = useState([])
    const [selectedPlayer, setSelectedPlayer] = useState({})  // { [matchRequestId]: playerId }

    const loadBookings = () => {
        setLoading(true)
        apiClient
            .get('/bookings/my-court-bookings')
            .then((res) => {
                const sorted = [...res.data].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
                setBookings(sorted)
            })
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση κρατήσεων'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadBookings()
        apiClient.get('/users').then((res) => setPlayers(res.data.filter((u) => u.role === 'PLAYER')))
    }, [])

    const handleCancel = async (bookingId) => {
        if (!window.confirm('Σιγουρα θέλεις να ακυρώσεις αυτή ην κράτηση;')) return
        try {
            await apiClient.patch(`/bookings/${bookingId}/cancel`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την ακύρωση')
        }
    }

    const handleAddPlayer = async (matchRequestId) => {
        const userId = selectedPlayer[matchRequestId]
        if (!userId) return
        setError('')
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/add-player`, { userId: parseInt(userId) })
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κα΄τατ την προσθήκη παίκη')
        }
    }

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    const statusLabel = {CONFIRMED: 'Επιβεβαιωμένη', CANCELLED: 'Ακυρωμένη'}
    const statusColor = {CONFIRMED: 'text-brand-accent', CANCELLED:'text-red-400'}

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    const now = new Date()
    const visibleBookings = showPast
        ? bookings
        : bookings.filter((b) => new Date(b.startTime) >= now)
    
    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-white">Κρατήσεις στα Γήπεδά μου</h1>
                <Link to="/dashboard" className="text-brand-accent">← Πίσω στο Dashboard</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error}</p>}
            
            <div className="flex gap-2 mb-4">
                <button
                    onClick={() => setShowPast(false)}
                    className={`px-3 py-1.5 rounded text-sm font-semibold ${!showPast ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400'}`}
                >
                    Επερχόμενες
                </button>
                <button
                    onClick={() => setShowPast(true)}
                    className={`px-3 py-1.5 rounded text-sm font-semibold ${showPast ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400'}`}
                >
                    Ιστορικό
                </button>
            </div>

            <div className = "space-y-3">
                {visibleBookings.map((b) => (
                    <div key = {b.id} className = "bg-brand-surface p-4 rounded-lg flex justify-between items-center">
                        <div>
                            <h2 className = "text-white font-semibold"> {b.court?.name} </h2>
                            <p className = "text-slate-400 text-sm">
                                {formatDateTime(b.startTime)} - {formatDateTime(b.endTime)}
                            </p>
                            <p className = "text-slate-400 text-sm">
                                Παίκτης: {b.player?.fullName} ({b.player?.email})
                            </p>
                            <p className = {`text-sm ${statusColor[b.status]}`} > {statusLabel[b.status] || b.status}</p>
                            
                            {b.matchRequest && (() => {
                                //Υπολογιζουμε το μεσο elo rating των παικτων ππου ειναι ηδη μεσα στο αίτημα
                                const avgRating = b.matchRequest.participants.reduce((sum, p) => sum + p.user.rating, 0) / b.matchRequest.participants.length
                                const RATING_RANGE = 100
                                const availablePlayers = players.filter((p) => !b.matchRequest.participants.some((part) => part.user.id === p.id))
                                const suggested = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) <= RATING_RANGE)
                                const others = availablePlayers.filter((p) => Math.abs(p.rating -avgRating) > RATING_RANGE)
                                
                               return (
                                <div className = "mt-2 pt-2 border-t border-zinc-800">
                                    <p className = "text-brand-accent text-sm font-semibold">
                                        {b.matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : 'Ψάχνει ακόμα παίκτες'}
                                    </p>
                                    <p className = "text-slate-400 text-xs">
                                        Θέσεις: {b.matchRequest.participants.length}/{b.matchRequest.playersNeeded +1}
                                        {' '}({b.matchRequest.participants.map((p) => p.user.fullName).join(', ')})
                                    </p>
                            
                                    {b.matchRequest.status === 'OPEN' && (
                                        <div className = "flex gap-2 mt-2">
                                            <select 
                                                value = {selectedPlayer[b.matchRequest.id] || ''}
                                                onChange = {(e) => setSelectedPlayer({...selectedPlayer, [b.matchRequest.id]: e.target.value})}
                                                className = "flex-1 p-1.5 rounded bg-zinc-800 text-white text-sm"
                                            >
                                                <option value ="">Επιλέξτε παίκτη</option>
                                                {suggested.length > 0 && (
                                                    <optgroup label = "Κοντινό Elo">
                                                        {suggested.map((p) => (
                                                            <option key = {p.id} value = {p.id} > {p.fullName} ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                                {others.length > 0 && (
                                                    <optgroup label = "Άλλοι παίκτες">
                                                        {others.map((p) => (
                                                            <option key = {p.id} value = {p.id} > {p.fullName}  ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                            </select>
                                            <button
                                                onClick = {() => handleAddPlayer(b.matchRequest.id)}
                                                className = "bg-brand-accent hover:bg-brand-accent-hover text-black px-3 py-1.5 rounded text-sm font-semibold"
                                            >
                                                Πρόσθεσε
                                            </button>
                                        </div>
                                    )}
                                </div>
                               )
                            })()}
                        </div>
                        {b.status === 'CONFIRMED' && (
                            <button
                                onClick={() => handleCancel(b.id)}
                                className = "bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm"
                            >
                                Ακύρωση
                            </button>
                        )}
                    </div>
                ))}
            </div>

           {visibleBookings.length === 0 && !error && (
                <p className="text-slate-400">
                    {showPast ? 'Δεν υπάρχουν κρατήσεις.' : 'Δεν υπάρχουν επερχόμενες κρατήσεις.'}
                </p>
            )}
        </div>
    )
}

export default MyCourtBookingsPage