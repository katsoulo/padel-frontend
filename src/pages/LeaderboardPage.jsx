import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { Trophy, Medal, ChevronLeft, Crown, icons } from "lucide-react";
import logo from "../assets/elev8-logo.png";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

function LeaderboardPage() {
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))
    const navigate = useNavigate()

    useEffect (() => {
        apiClient
            .get('/users/leaderboard')
            .then((res) => setPlayers(res.data))
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση της κατάταξης'))
            .finally(() => setLoading(false))
    }, [])

    //Ποντιουμ στυλ για 3 πρωτες θεσεις
    const getRankStyle = (index) => {
        if (index === 0) return {
            icon: <Crown size = {18} className = "text-yellow-400" fill = "currentColor" />,
            ring: 'ring-1 ring-yellow-400/40',
            badge: 'bg-yellow-300/19 text-slate-300 border-slate-300/30',
        }
        if (index === 1) return {
            icon: <Medal size={18} className="text-slate-300" fill="currentColor" />,
            ring: 'ring-1 ring-slate-300/30',
            badge: 'bg-slate-300/10 text-slate-300 border-slate-300/30',
        }
        if (index === 2) return {
            icon: <Medal size = {18} className = "text-amber-600" fill = "currentColor" />,
            ring: 'ring-1 ring-amber-600/30',
            badge: 'bg-amber-600/10 text-amber-500 border-amber-600/30',
        }
        return null
    }

    if  (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg">
          {/*Hero Image*/}
          <div className = "relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
            <img
               src = {HERO_IMAGE} 
               alt = ""
               className = "absolute inset-0 w-full h-full object-cover" />
            <div className = "absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
            <div className = "absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

            <div className = "relative h-full p-6 md:p-8">
                <div className = "absolute top-1 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 md:right-8 flex justify-between items-start">
                    <Link to = "/dashboard">
                        <img src = {logo} alt = "elev8" className = "-ml-3 sm:ml-0 h-20 sm:h-20 md:h-30 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                    </Link>
                    <button
                         onClick = {() => navigate(-1)}
                         className = "flex items-center gap-1 text-xs sm:text-sm text-white/90 hover:text-brand-accent transition-colors bg-black/30 backdrop-blur-xs px-2.5 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                    >
                        <ChevronLeft size = {14} />
                        Πίσω 
                    </button>
                </div>
                <div className = "h-full flex-col flex items-center justify-center text-center pt-16 sm:pt-0">
                    <div className = "flex items-center gap-2 mb-2">
                        <Trophy size = {28} className = "text-brand-accent drop-shadow-md shrink-0 sm:w-7 sm:h-7" />
                        <h1 className = "text-lg sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md">
                            Κατάταξη Παικτών
                        </h1>
                    </div>
                    <p className = "text-slate-300 text-sm sm:text-base mt-1 drop-shadow-md px-4">
                        Δες που βρίσκεσαι ανάμεσα στους καλύτερους παίκτες
                    </p>
                </div>
            </div>   
        </div>

        <div className = "max-w-3xl mx-auto px-4 sm:px-6 pb-16">

            {error && (
                <div className = "mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-400 text-sm sm:text-base">
                    {error}
                </div>
            )}

            {/*Loading skeleton */}
            {loading && (
                <div className = "space-y-3">
                    {[0, 1, 2, 3, 4].map((i) => (
                        <div key = {i} className = "bg-brand-surface rounded-xl p-4 border border-white/5 animate-pulse flex items-center gap-4">
                            <div className = "h-6 w-6 bg-white/10 rounded-full" />
                            <div className = "h-4 w-40 bg-white/10 rounded flex-1" />
                            <div className = "h-4 w-12 bg-white/10 rounded" />
                        </div>
                    ))}
                </div>
            )}

            {!loading && (
                <div className = "space-y-3">
                    {players.map((player, index) => {
                        const isMe = user && player.id === user.id
                        const rankStyle = getRankStyle(index)
                        return (
                            <Link
                                to = {`/players/${player.id}`}
                                key = {player.id}
                                className = {`group relative flex items-center justify-between gap-4 bg-brand-surface rounded-xl border overflow-hidden p-4 sm:p-5 transition-all shadow-md shadow-black/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 ${
                                    isMe
                                        ? 'border-brand-accent/40 ring-1 ring-brand-accent/30 bg-brand-accent/5'
                                        : `border-white/5 hover:border-brand-accent/30 ${rankStyle?.ring || ''}`
                                }`}
                            >
                                <div className = "flex items-center gap-3 sm:gap-4 min-w-0">
                                    <span className = {`shrink-0 font-bold w-8 text-center text-base sm:text-lg ${
                                        index < 3 ? 'text-white' : 'text-slate-500'
                                    }`}>
                                        {index + 1}
                                    </span>

                                    {rankStyle && ( 
                                        <span className = {`shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full border ${rankStyle.badge}`}>
                                            {rankStyle.icon}
                                        </span>
                                    )}

                                    <span className ={`font-semibold text-base sm:text-lg truncate group-hover:underline ${isMe ? 'text-brand-accent' : 'text-white'}`}>
                                        {player.fullName}
                                        {isMe && <span className = "text-slate-400 font-normal"> (εσύ)</span>}
                                    </span>
                                </div>
                                <span className = "shrink-0 text-brand-accent font-bold text-base sm:text-lg">
                                    {player.rating}
                                </span>
                            </Link>
                        )
                    })}
                </div>
            )}
            {!loading && players.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center text-center py-16 px-4 bg-brand-surface/50 rounded-xl border border-dashed border-white/10">
                        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                            <Trophy size={24} className="text-slate-500" />
                        </div>
                        <p className="text-slate-300 text-base sm:text-lg font-medium">
                            Δεν υπάρχουν παίκτες ακόμα στην κατάταξη
                        </p>
                    </div>
            )}

        </div>
    </div>
    )
}

export default LeaderboardPage