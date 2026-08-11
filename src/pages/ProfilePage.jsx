import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../api/client";

function ProfilePage() {
    const {id} = useParams()
    const loggedInUser = JSON.parse(localStorage.getItem('user'))
    //Αν δεν υπαρχει :id στο  URL(/profile) δειχνουμε τον ιδιο τον χρηστη
    const targetId = id || loggedInUser.id
    const isOwnProfile = String(targetId) === String(loggedInUser.id)

    const [player, setPlayer] = useState(null)
    const [stats, setStats] = useState(null)
    const [matches, setMatches] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate =useNavigate()

    useEffect (() => {
        setLoading(true)
        Promise.all ([
            apiClient.get(`/users/${targetId}`),
            apiClient.get(`/users/${targetId}/stats`),
            apiClient.get(`/users/${targetId}/matches`),
        ])
            .then(([userRes, statsRes, matchesRes]) => {
                setPlayer(userRes.data)
                setStats(statsRes.data)
                const sorted = [...matchesRes.data].sort(
                    (a, b) => new Date(b.match.playedAt) - new Date(a.match.playedAt)
                )
                setMatches(sorted)
            })
            .catch(() => setError(' Δεν ηταν δυνατη η φόρτωση του προφίλ'))
            .finally(() => setLoading(false))
    }, [targetId])

    const formatDate = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>
    if (error) return <p className = "text-red-400 p-8">{error}</p>
    if (!player) return <p className = "text-slate-400 p-8">O παίκτης δεν βρέθηκε</p>
    
    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">
                    {isOwnProfile ? 'Το προφίλ μου' : 'Προφίλ Παίκτη'}
                </h1>
                <button onClick = {() => navigate(-1)} className = "text-brand-accent cursor-pointer">
                    Πίσω    
                </button>                 
            </div>

            {/*Βασικά στοιχεία*/}
            <div className = "bg-brand-surface p-6 rounded-lg mb-6">
                <h2 className = "text-white text-xl font-semibold">{player.fullName}</h2>
                {isOwnProfile && <p className = "text-slate-400 text-sm">{loggedInUser.email}</p>}
                <p className = "text-brand-accent text-sm mt-1">Ρόλος: {player.role}</p>
            </div>

            {/*Στατιστικα*/}
            {stats && (
                <div className = "grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Elo Rating</p>
                        <p className = "text-brand-accent text-2xl font-bold">{player.rating}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Mατς</p>
                        <p className = "text-white text-2xl font-bold">{stats.totalMatches}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Νίκες/Ήττες</p>
                        <p className = "text-white text-2xl font-bold">{stats.wins} - {stats.losses}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Win Rate</p>
                        <p className = "text-white text-2xl font-bold">{stats.winRate}%</p>
                    </div>
                </div>
            )}

            {/*Ιστορικό ματς*/}
            <h2 className = "text-white text-lg font-semibold mb-3">Ιστορικό Ματς</h2>
            <div className = "space-y-3">
                {matches.map((participation) => {
                    const {match} = participation
                    const myTeam = participation.team
                    const won = myTeam === match.winningTeam
                    const teammates = match.participants.filter(
                        (p) => p.team === myTeam && p.user.id !== player.id
                    )
                    const opponents = match.participants.filter((p) => p.team !== myTeam)

                    return (
                        <div key = {participation.id} className = "bg-brand-surface p-4 rounded-lg">
                            <div className = "flex justify-between items-center mb-2">
                                <span className = {`font-semibold ${won ? 'text-brand-accent' : 'text-red-400'}`}>
                                    {won ? 'Νίκη' : 'Ηττα'}
                                </span>
                                <span className = "text-slate-500 text-xs">{formatDate(match.playedAt)} </span>
                            </div>
                            <p className = "text-white text-sm">
                                {match.team1Score} - {match.team2Score}
                            </p>
                            {teammates.length > 0 && (
                                <p className = "text-slate-400 text-xs mt-1">
                                    Με: {teammates.map((t) => t.user.fullName).join(', ')}
                                </p>
                            )}
                            <p className = "text-slate-400 text-xs">
                                Εναντίον: {opponents.map((o) => o.user.fullName).join(', ')}
                            </p>
                        </div>
                    )
                })}
            </div>
            {matches.length === 0 && !error && (
                <p className = "text-slate-400">
                    {isOwnProfile ? 'Δεν έχεις παίξει ακόμα κανένα ματσς' : 'Δεν εχεις παίξει ακόμα κανένα ματς'}
                </p>
            )}
        </div>
    )
}

export default ProfilePage