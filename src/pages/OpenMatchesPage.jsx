import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Clock, Users, Check, LogOut } from "lucide-react";
import apiClient from "../api/client";

function OpenMatchesPage() {
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))

    const loadRequests = () => {
        setLoading(true)
        apiClient
            .get('/matches/open')
            .then((res) => {
                console.log(JSON.stringify(res.data[0], null, 2))
                const now = new Date()
                const upcoming = res.data.filter((r) => new Date(r.requestedTime) >= now)
                setRequests(upcoming)
            })
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση ανοιχών αιτημάτων'))
            .finally(() => setLoading(false))
    }

    useEffect (() => {
        loadRequests()
    }, [])

    const handleJoin =  async (requestId, team) => {
        setError('')
        try {
            await apiClient.post(`/matches/open/${requestId}/join`, team ? {team} : {})
            //ξαναφορτωωνουμε τη λιστα,για να φανει η ενημερωμεενη κατασταση των θεσεων
            loadRequests()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα τη συμμετοχη')
        }
    }

    const handleLeave = async (requestId) => {
    setError('')
    try {
        await apiClient.post(`/matches/open/${requestId}/leave`)
        loadRequests()
    } catch (err) {
        setError(err.response?.data?.message || 'Σφάλμα κατα την αποχώρηση')
    }
}

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            weekday: 'long',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Υπολογιζει την ωρα που τελειωνει ο αγωνας
    const getEndTime = (startIso, durationMinutes) => {
        const end = new Date(new Date(startIso).getTime() + durationMinutes * 60000)
        return end.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
    }


    //Εμφανιζει σημερα και αυριο αντι για ημερομηνεια για καλυτερη σαφηνεια
    const formatRelative = (iso) => {
        const date = new Date(iso)
        const now = new Date()

        const isToday = date.toDateString() === now.toDateString()

        const tommorow = new Date(now)
        tommorow.setDate(now.getDate() + 1)
        const isTommorow = date.toDateString() === tommorow.toDateString()

        const time = date.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false})

        if(isToday) return `Σήμερα, ${time}`
        if (isTommorow) return `Αύριο, ${time}`

        return formatDateTime(iso)
    }

    //Παιρνει τα αρχικα απο το ονομα για τα avatar οταν δεν υπαρχει φωτο
    const getInitials = (name) => {
        if (!name) return '?'
        return name
            .split(' ')
            .filter(Boolean)
            .map((w) => w[0].toUpperCase())
            .slice(0, 2)
            .join('')
    }

    //Σταθερα χρωματα avatar με βαση το ονομα ωστε καθε παικτης να εχει παντα το ιδιο χρωμα
    const avatarColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500']
    const getAvatarColor = (name) => {
        if (!name) return 'bg-zinc-600'
        const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
        return avatarColors[sum % avatarColors.length]
    }

    //Καθοριζει ποσες θεσεις ειναι η δικη σου ομαδα, για να δειξουμε διαχωριστικη γραμμη πριν τους αντιπαλους
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null //Ελευθερο τυπο (5χ5) δεν εχει σταθερη διαχωριση ομαδων
    }

    //Ενας κυκλος-θεση παικτη (γεματος με avatar, η κενος με "+")
    //canJoin: αν επιτρεπεται να μπει ο τρεχων χρηστης πατωντας αυτη τη θεση
    //team: 1 ή 2 (μονο για Τενις/Παντελ) - ποια ομαδα αντιστοιχει σε αυτη τη θεση
    const renderSlot = (player, key, canJoin, team, requestId) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
            {player ? (
                player.id ? (
                    <Link to={`/players/${player.id}`}>
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-lg font-bold ${getAvatarColor(player.fullName)}`}>
                            {getInitials(player.fullName)}
                        </div>
                    </Link>
                ) : (
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-lg font-bold ${getAvatarColor(player.fullName)}`}>
                        {getInitials(player.fullName)}
                    </div>
                )
            ) : (
                <div
                    onClick={canJoin ? () => handleJoin(requestId, team) : undefined}
                    className={`w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center transition-colors
                        ${canJoin
                            ? 'border-brand-accent text-brand-accent cursor-pointer hover:bg-brand-accent hover:text-black'
                            : 'border-zinc-600 text-zinc-500'}`}
                >
                    <Plus size={24} />
                </div>
            )}
            <span className="text-slate-300 text-xs truncate max-w-[80px] text-center">
                {player ? (
                    <>
                        <span className = "block">{player.fullName?.split(' ')[0] || '-'} </span>
                        {player.rating !== undefined && <span className = "block text-slate-400">({player.rating})</span>}                        
                    </>      
                ) : (
                    <span className="text-slate-500">Ελεύθερη</span>
                )}
            </span>
        </div>
    )


    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Ανοιχτές θέσεις</h1>
                <Link to = "/dashboard" className = "text-brand-accent">Πίσω στο Dashboard</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error}</p>}

            <div className = "space-y-4">
                {requests.map((req) => {
                    //Συνολικες θεσεις= δημιουργος + οσοι χρειάζονται
                    const totalSpots = req.playersNeeded + 1
                    const filledSpots = req.participants.length + 1
                    const spotsLeft = totalSpots - filledSpots

                    const isCreator = req.creator?.id === user.id
                    const alreadyJoined = req.participants.some((p) => p.user?.id === user.id)
                    const canJoin = !isCreator && !alreadyJoined && spotsLeft > 0

                    //Ομαδοποιηση με βαση το αποθηκευμενο team
                    const ownTeamSize = getOwnTeamSize(req.court.type)
                    const team1Participants = req.participants.filter((p) => p.team === 1)
                    const team2Participants = req.participants.filter((p) => p.team !== 1)

                    let slotsSection

                    if (ownTeamSize === null) {
                        //Ελευθερος τυπος γηπεδου (π.χ. 5χ5) - χωρις σταθερη διαιρεση ομαδων
                        const allPlayers = [req.creator, ...req.participants.map((p) => p.user)].filter(Boolean)
                        const emptyCount = Math.max(totalSpots - allPlayers.length, 0)

                        slotsSection = (
                            <div className="flex items-center gap-4 mb-4 flex-wrap justify-center">
                                {allPlayers.map((p, i) => renderSlot(p, p.id ?? i, false, null, req.id))}
                                {Array.from({ length: emptyCount }).map((_, i) =>
                                    renderSlot(null, `empty-${i}`, canJoin, null, req.id)
                                )}
                            </div>
                        )
                    } else {
                        //Τενις/Παντελ - σταθερος διαχωρισμος σε 2 ομαδες, με βαση το αποθηκευμενο team
                        const team1Players = [req.creator, ...team1Participants.map((p) => p.user)].filter(Boolean)
                        const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                        const team2Players = team2Participants.map((p) => p.user).filter(Boolean)
                        const team2TotalSpots = totalSpots - ownTeamSize
                        const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                        slotsSection = (
                            <div className="flex items-start gap-16 flex-wrap justify-center mb-4">
                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-500 text-sm font-semibold">Ομάδα Α</span>
                                    <div className="flex items-center gap-4">
                                        {team1Players.map((p, i) => renderSlot(p, p.id ?? `t1-${i}`, false, 1, req.id))}
                                        {Array.from({ length: team1Empty }).map((_, i) =>
                                            renderSlot(null, `t1-empty-${i}`, canJoin, 1, req.id)
                                        )}
                                    </div>
                                </div>

                                <div className="w-px h-32 bg-zinc-600 flex-shrink-0 " />

                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-500 text-sm font-semibold">Ομάδα Β</span>
                                    <div className="flex items-center gap-4">
                                        {team2Players.map((p, i) => renderSlot(p, p.id ?? `t2-${i}`, false, 2, req.id))}
                                        {Array.from({ length: team2Empty }).map((_, i) =>
                                            renderSlot(null, `t2-empty-${i}`, canJoin, 2, req.id)
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    return (
                       <div key={req.id} className="bg-brand-surface pt-3 pb-5 px-5 rounded-lg">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h2 className="text-white text-lg font-semibold flex items-center gap-1.5">{req.court.name}</h2>
                                    <span className = {`text-xs font-semibold px-2 py-0.5 rounded  ${
                                        req.isFriendlyMatchRequest
                                        ? 'bg-zinc-700 text-slate-300'
                                        : 'bg-brand-accent/20 text-brand-accent'
                                    }`}>
                                        {req.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                    </span>
                                </div>
                                <p className="text-slate-300 text-sm flex items-center gap-1">
                                    {req.court.type} —
                                    <Clock size = {14} className = "inline-block relative" /> 
                                    {formatRelative(req.requestedTime)}  - {getEndTime(req.requestedTime, req.durationMinutes)}
                                </p>                                
                                <span className="text-brand-accent font-bold text-sm whitespace-nowrap flex items-center gap-1.5">
                                    <Users size = {16} />
                                    {spotsLeft > 0 ? `Χρειάζονται ${spotsLeft} ακόμα` : 'Γεμάτο'}
                                </span>
                            </div>

                            {slotsSection}

                            {isCreator && (
                                <p className="text-slate-500 text-sm mb-2">Το δικό σου αίτημα</p>
                            )}
                            
                            {alreadyJoined && !isCreator && (
                                <div className="flex items-center justify-between">
                                    <p className="text-brand-accent text-sm mb-2 flex items-center gap-1.5">
                                        <Check size = {16} />
                                        Εχεις ηδη μπει</p>
                                    <button
                                        onClick={() => handleLeave(req.id)}
                                        className="text-red-400 hover:text-red-300 text-sm font-semibold cursor-pointer flex items-center gap-1"
                                    >
                                        <LogOut size={14} />
                                        Αποχώρηση
                                    </button>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {requests.length === 0 && !error && (
                <p className="text-slate-400">Δεν υπαρχουν αυτή τη στιγμη ανοιχτά αιτηματα.</p>
            )}
        </div>
    )
}


export default OpenMatchesPage