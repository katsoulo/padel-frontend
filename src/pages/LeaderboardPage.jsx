import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function LeaderboardPage() {
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))

    useEffect (() => {
        apiClient
            .get('/users/leaderboard')
            .then((res) => setPlayers(res.data))
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση της κατάταξης'))
            .finally(() => setLoading(false))
    }, [])

    if  (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Κατάταξη Παικτών</h1>
                <Link to = "/dashboard" className = "text-brand-accent">Πίσω στο dashboard</Link>
            </div>

            {error && <p className = "text-red-400 mb-4">{error}</p>}

            <div className = "bg-brand-surface rounded-lg overflow-hidden">
                {players.map((player, index) => {
                    const isMe = user && player.id === user.id
                    return (
                        <div key = {player.id} className = {`flex items-center justify-between p-4 ${
                             index !== players.length - 1 ? 'border-b border-zinc-800' : ''
                             } ${isMe ? 'bg-zinc-800' : ''}`}
                        >
                            <div className = "flex-items-center gap-4">
                                <span className = "text-slate-500 font-bold w-6 text-center">{index + 1} </span>
                                <Link to={`/players/${player.id}`} className={`font-semibold hover:underline ${isMe ? 'text-brand-accent' : 'text-white'}`}>
                                    {player.fullName}{isMe && ' (εσύ)'}
                                </Link>
                            </div>
                            <span className = "text-brand-accent font-bold">{player.rating}</span>
                        </div>
                    )
                })}
            </div>

            {players.length === 0 && !error && (
                <p className = "text-slate-400">Δεν υπάρχουν παίκτες ακόμα στην κατάταξη</p>
            )}
        </div>
    )
}

export default LeaderboardPage