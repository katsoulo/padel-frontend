import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Plus, Clock, Users, Check, LogOut, ChevronLeft } from "lucide-react";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png"
import Avatar from "../components/Avatar";

const HERO_IMAGE_URL =
    "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";


function OpenMatchesPage() {
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))
    const [searchParams] = useSearchParams()
    const highlightId = searchParams.get('highlight') // string ή null
    const [highlightActive, setHighlightActive] = useState(true) // ελέγχει αν δείχνουμε ακόμα το pulse
    const navigate = useNavigate()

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
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση ανοιχτών αιτημάτων'))
            .finally(() => setLoading(false))
    }

    useEffect (() => {
        loadRequests()
    }, [])

    // Μόλις φορτώσουν τα requests (και υπάρχει ?highlight=id στο URL), κάνουμε scroll
    // στη συγκεκριμένη κάρτα και ενεργοποιούμε προσωρινό pulse styling.
    useEffect(() => {
        if (loading || !highlightId) return

        // Μικρό delay ώστε να έχει προλάβει να γίνει render η κάρτα πριν το scrollIntoView
        const scrollTimeout = setTimeout(() => {
            const el = document.getElementById(`match-${highlightId}`)
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
        }, 100)

        return () => {
            clearTimeout(scrollTimeout)
            //clearTimeout(pulseTimeout)
        }
    }, [loading, highlightId])

    const handleJoin =  async (requestId, team) => {
        setError('')
        try {
            await apiClient.post(`/matches/open/${requestId}/join`, team ? {team} : {})
            //με το που μπεις σε ματσ σε παει στην σελιδα των κρατησεων
            navigate('/my-bookings')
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

    // Το "Πίσω" γίνεται context-aware: αν ήρθαμε εδώ από πρόταση παρόμοιου ματς
    // (?highlight=id) και ο χρήστης ΔΕΝ έχει μπει σε αυτό, τον στέλνουμε πίσω στο
    // "Ζήτησε Ματς" ώστε να συνεχίσει το δικό του αίτημα, αντί για dashboard.
    const handleBack = () => {
        if (highlightId) {
            const match = requests.find((r) => r.id === Number(highlightId))
            const joinedHighlighted = match && (
                match.creator?.id === user.id ||
                match.participants.some((p) => p.user?.id === user.id)
            )
            if (!joinedHighlighted) {
                navigate('/matches/request')
                return
            }
        }
        navigate('/dashboard')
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

    //Σταθερη συνολικη χωρητικότητα αθλήματος(ίδια λογική με το backend getRequiredTeamSize)
    const getFixedCapacity = (courtType) => {
        if (courtType === 'TENNIS') return 2
        if (courtType === 'PADEL') return 4
        return null //Ελευθερο τυπο (5χ5) δεν εχει σταθερη χωρητικοτητα
    }

    //Καθοριζει ποσες θεσεις ειναι η δικη σου ομαδα, για να δειξουμε διαχωριστικη γραμμη πριν τους αντιπαλους
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null //Ελευθερο τυπο (5χ5) δεν εχει σταθερη διαχωριση ομαδων
    }

    //Μετατρεπει εναν participant (registered ή guest) σε αντικειμενο "player-like" για εμφανιση
    const toPlayerLike = (p) => {
        if (!p) return null
        if (p.user) return p.user
        if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined }
        return null
    }    

    //Ενας κυκλος-θεση παικτη (γεματος με avatar, η κενος με "+")
    //canJoin: αν επιτρεπεται να μπει ο τρεχων χρηστης πατωντας αυτη τη θεση
    //team: 1 ή 2 (μονο για Τενις/Παντελ) - ποια ομαδα αντιστοιχει σε αυτη τη θεση
    const renderSlot = (player, key, canJoin, team, requestId, isAnonymous = false) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
            {isAnonymous ? (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-violet-500 flex items-center justify-center text-white text-lg font-semibold">
                    ?
                </div>
            ) :
            player ? (
                player.id ? (
                    <Link to={`/players/${player.id}`}>
                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-12 h-12 sm:w-16 sm:h-16" textSize="text-base sm:text-lg" />
                    </Link>
                ) : (
                    <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-lg" />
                )
            ) : (
                <div
                    onClick={canJoin ? () => handleJoin(requestId, team) : undefined}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-dashed flex items-center justify-center transition-colors
                        ${canJoin
                            ? 'border-brand-accent text-brand-accent cursor-pointer hover:bg-brand-accent hover:text-black'
                            : 'border-zinc-600 text-zinc-500'}`}
                >
                    <Plus size={24} />
                </div>
            )}
            <span className="text-slate-300 text-sm truncate max-w-[80px] text-center">
                {isAnonymous ? (
                    <span className="text-slate-300">GuestPlayer</span>
                ) : player ? (
                    <>
                        <span className="block">{player.fullName?.split(' ')[0] || '-'} </span>
                        {player.rating !== undefined && <span className="block text-slate-400">({player.rating})</span>}
                    </>
                ) : (
                    <span className="text-slate-500">Ελεύθερη</span>
                )}
            </span>
        </div>
    )


    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
    <div className="min-h-screen bg-brand-bg">
        {/* Hero img */}
        <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden">
            <img
                src={HERO_IMAGE_URL}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Σκουρο overlay για να ειναι πιο ομαλο στο φοντο της σελιδας */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

            <div className="relative h-full p-6 md:p-8">
                <div className="absolute top-1 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                    <Link to="/dashboard">
                        <img src={logo} alt="elev8" className="-ml-2 sm:ml-0 h-20 sm:h-16 md:h-32 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                    </Link>
                    <button
                        type = "button"
                        onClick = {handleBack}
                        className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                    >
                        <ChevronLeft size = {14} />
                        Πίσω 
                    </button>
                </div>

                <div className="h-full flex-col flex items-center justify-center text-center">
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-white drop-shadow-md px-4">
                        Ανοιχτές θέσεις
                    </h1>
                    <p className="text-slate-200 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-4">
                        {requests.length > 0
                            ? `${requests.length} ${requests.length === 1 ? 'ματς περιμένει' : 'ματς περιμένουν'} παίκτες αυτή τη στιγμή`
                            : 'Βρες ένα ματς και μπες στο γήπεδο'}
                    </p>
                </div>
            </div>
        </div>

        <div className="p-4 sm:p-6 md:p-8 -mt-2 sm:-mt-4 md:-mt-6 relative">

            {error && <p className="text-red-400 mb-4"> {error}</p>}

            <div className="space-y-4">
                {requests.map((req) => {
                    const isHighlighted = highlightId && Number(highlightId) === req.id && highlightActive
                    // Συνολικες θεσεις = δημιουργος + οσοι χρειάζονται
                    const totalSpots = req.playersNeeded + 1
                    const filledSpots = req.participants.length + 1
                    const spotsLeft = totalSpots - filledSpots

                    const isCreator = req.creator?.id === user.id
                    const alreadyJoined = req.participants.some((p) => p.user?.id === user.id)
                    const canJoin = !isCreator && !alreadyJoined && spotsLeft > 0
                    const isAlmostFull = spotsLeft > 0 && spotsLeft <= 1
                    const fillPercent = Math.min(100, Math.round((filledSpots / totalSpots) * 100))

                    // Ομαδοποιηση με βαση το αποθηκευμενο team
                    const ownTeamSize = req.isFriendlyMatchRequest ? null : getOwnTeamSize(req.court.type)
                    const team1Participants = req.participants.filter((p) => p.team === 1)
                    const team2Participants = req.participants.filter((p) => p.team !== 1)

                    let slotsSection

                    if (ownTeamSize === null) {
                        const allPlayers = [req.creator, ...req.participants.map(toPlayerLike)].filter(Boolean)
                        const fixedCapacity = getFixedCapacity(req.court.type)

                        let anonymousCount = 0
                        let emptyCount

                        if (fixedCapacity !== null) {
                            // PADEL/TENNIS φιλικό: ό,τι λείπει από τη σταθερή χωρητικότητα πέρα από
                            // τους πραγματικά ζητούμενους παίκτες, θεωρείται ήδη γεμάτο από ανώνυμα άτομα
                            anonymousCount = Math.max(fixedCapacity - allPlayers.length - spotsLeft, 0)
                            emptyCount = spotsLeft
                        } else {
                            // 5x5 - όπως και πριν, καμία υπόθεση για ανώνυμους
                            emptyCount = Math.max(totalSpots - allPlayers.length, 0)
                        }

                        slotsSection = (
                            <div className="flex items-center gap-4 mb-4 flex-wrap justify-center">
                                {allPlayers.map((p, i) => renderSlot(p, p.id ?? i, false, null, req.id))}
                                {Array.from({ length: anonymousCount }).map((_, i) =>
                                    renderSlot(null, `anon-${i}`, false, null, req.id, true)
                                )}
                                {Array.from({ length: emptyCount }).map((_, i) =>
                                    renderSlot(null, `empty-${i}`, canJoin, null, req.id)
                                )}
                            </div>
                        )
                    }
                    else {
                        const team1Players = [req.creator, ...team1Participants.map(toPlayerLike)].filter(Boolean)
                        const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                        const team2Players = team2Participants.map(toPlayerLike).filter(Boolean)
                        const team2TotalSpots = totalSpots - ownTeamSize
                        const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                        slotsSection = (
                            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-16 flex-wrap justify-center mb-4">
                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-400 text-sm font-semibold">Ομάδα Α</span>
                                    <div className="flex items-center gap-4">
                                        {team1Players.map((p, i) => renderSlot(p, p.id ?? `t1-${i}`, false, 1, req.id))}
                                        {Array.from({ length: team1Empty }).map((_, i) =>
                                            renderSlot(null, `t1-empty-${i}`, canJoin, 1, req.id)
                                        )}
                                    </div>
                                </div>

                                <div className="w-2/3 sm:w-px h-px sm:h-25 bg-zinc-600 flex-shrink-0" />

                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-400 text-sm font-semibold">Ομάδα Β</span>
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
                        <div
                            key={req.id}
                            id={`match-${req.id}`}
                            onClick={isHighlighted ? () => setHighlightActive(false) : undefined}
                            className={
                                `bg-brand-surface border ${
                                    isHighlighted ? 'border-brand-accent animate-pulse' : 'border-zinc-800'
                                } hover:border-brand-accent/60 ring-1 ${
                                    isHighlighted ? 'ring-2 ring-brand-accent' : isAlmostFull ? 'ring-brand-accent/60' : 'ring-brand-accent/10'
                                } rounded-xl p-4 sm:p-5 shadow-md shadow-black/20 transition-all duration-200 
                                hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40`}
                        >
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-4">
                                <div>
                                    <h2 className="text-white text-xl sm:text-2xl font-semibold flex items-center gap-1.5">{req.court.name}</h2>
                                    {/* Το PADEL badge σε desktop μενει εδω, κατω απο τον τιτλο */}
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                                            req.isFriendlyMatchRequest
                                                ? 'bg-zinc-700 text-slate-300'
                                                : 'bg-brand-accent/20 text-brand-accent'
                                        }`}>
                                            {req.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                        </span>
                                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-700 text-slate-300">
                                            {req.court.type}
                                        </span>
                                    </div>
                                </div>

                                <p className="text-slate-200 text-sm sm:text-base flex items-center gap-1">
                                    <Clock size={16} className="inline-block relative" />
                                    {formatRelative(req.requestedTime)} - {getEndTime(req.requestedTime, req.durationMinutes)}
                                </p>

                                <span className="font-bold text-sm whitespace-nowrap flex items-center gap-1.5 text-brand-accent">
                                    <Users size={16} />
                                    {spotsLeft > 0 ? `Χρειάζονται ${spotsLeft} ακόμα` : 'Γεμάτο'}
                                </span>
                            </div>

                            {/* Λεπτη μπαρα πληροτητας θεσεων */}
                            <div className="w-full h-0.5 bg-zinc-700 rounded-full overflow-hidden mb-5">
                                <div
                                    className={`h-full rounded-full transition-all ${spotsLeft === 0 ? 'bg-emerald-500' : 'bg-brand-accent'}`}
                                    style={{ width: `${fillPercent}%` }}
                                />
                            </div>

                            {slotsSection}

                            {isCreator && (
                                <p className="text-slate-500 text-sm mb-2">Το δικό σου αίτημα</p>
                            )}

                            {alreadyJoined && !isCreator && (
                                <div className="flex items-center justify-between">
                                    <p className="text-brand-accent text-sm mb-2 flex items-center gap-1.5">
                                        <Check size={16} />
                                        Εχεις ηδη μπει
                                    </p>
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
                <div className="flex flex-col items-center justify-center text-center py-16">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center mb-4">
                        <Users size={24} className="text-zinc-500" />
                    </div>
                    <p className="text-slate-400">Δεν υπάρχουν αυτή τη στιγμή ανοιχτά αιτήματα.</p>
                    <Link to="/dashboard" className="text-brand-accent text-sm mt-2 hover:underline">
                        Δημιούργησε ένα νέο ματς
                    </Link>
                </div>
            )}
        </div>
    </div>
)
}


export default OpenMatchesPage