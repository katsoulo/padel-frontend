import { useLocation, useNavigate, Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, Plus, Clock, User, LogOut, Trophy } from "lucide-react";
import logo from "../assets/elev8-logo.png";
import apiClient from "../api/client";
import { useState, useEffect } from "react";
import Avatar from "../components/Avatar";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

function BookingDetailPage() {
    const location = useLocation() 
    const navigate = useNavigate()
    const item = location.state?.item
    const [actionLoading, setActionLoading] = useState(false)
    const [actionError, setActionError] = useState('')
    const [playerStats, setPlayerStats] = useState({})
    
    const formatDateTime = (iso) => {
    const date = new Date(iso)
    const now = new Date()

    //Καθαριζουμε τις ωρες για να συγκρινουμε μονο τις ημερες
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

    const dateDay = startOfDay(date)
    const today = startOfDay(now)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const time = date.toLocaleString('el-GR', {
        hour: '2-digit', minute: '2-digit', hour12: false,
    })

    if (dateDay.getTime() === today.getTime()) {
        return `Σήμερα, ${time}`
    }
    if (dateDay.getTime() === tomorrow.getTime()) {
        return `Αύριο, ${time}`
    }

    const fullDate = date.toLocaleString('el-GR', {
        weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
    })
    return fullDate
}

    //Παιρνει τα αρχικα απο το ονομα για τα avatar 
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

    //Ποσες θεσεις εχει η δικη σου ομαδα (Τενις/Παντελ εχουν σταθερο διαχωρισμο, αλλιως ελευθερο)
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null
    }

    //Μετατρεπει εναν participant (registered ή guest) σε αντικειμενο "player-like" για εμφανιση.
    //Guests δεν εχουν p.user (null), εχουν μονο guestName.
    const toPlayerLike = (p) => {
        if (!p) return null
        if (p.user) return p.user
        if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined }
        return null
    }

    //Aν ο χρηστης μπηκε κατευθειαν στο URL(χωρις να ερθει απο κλικ στη λιστα) δεν εχουμε δεδομενα τον στελνουμ πισω
    if (!item) {
        return(
            <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
                <p className = "text-slate-400 mb-4">Δεν βρεθηκαν στοιχεία για αυτή την κράτηση</p>
                <Link to ="/my-bookings" className = "text-brand-accent">Πίσω στις κρατήσεις μου</Link>
            </div>
        )
    }

    const raw = item.raw
     //Δυο σημεια εισοδου:
    //- απο Ειδοποιησεις (isJoined πάντα false): raw = booking, εχει raw.matchRequest + raw.court
    //- απο "Οι κρατησεις μου" (isJoined false = δικια σου κρατηση, true = εκανες join σε ματς αλλου):
    //  false: raw = booking, οπως πανω
    //  true: raw = το ιδιο το matchRequest (εχει raw.court, raw.creator απευθειας)
    const matchRequest = item.isJoined ? raw : raw.matchRequest
    const courtType = raw.court?.type
    const bookingId = item.bookingId ?? raw.id
    const matchRequestId = item.matchRequestId ?? matchRequest?.id

    //Ο δημιουργος: αν ειναι joined τον εχουμε απευθειας (raw.creator)· αλλιως προτιμαμε το matchRequest.creator αν υπαρχει,
    //αλλιως πεφτουμε πισω στον player της κρατησης (ειναι παντα ο ιδιος με τον δημιουργο, αφου η κρατηση εγινε απο αυτον)
    const creatorUser = item.isJoined ? raw.creator : (matchRequest?.creator || raw.player)

    useEffect(() => {
        if (!matchRequest) return;
        const ids = new Set();
        if (creatorUser?.id) ids.add(creatorUser.id);
        matchRequest.participants?.forEach((p) => {
            if (p.user?.id) ids.add(p.user.id);
        });
        console.log('fetching stats for ids:', [...ids])
        ids.forEach((id) => {
            apiClient.get(`/users/${id}/stats`)
                .then((res) => {
                    setPlayerStats((prev) => ({ ...prev, [id]: res.data }))
                })
                .catch((err) => {
                    setPlayerStats((prev) => ({ ...prev, [id]: null }))
                });
        });
    }, [matchRequest])

    const handleCancel = async () => {
        if (!window.confirm('Σίγουρα θέλεις να ακυρώσεις αυτή τη κράτηση;')) return
        setActionLoading(true)
        setActionError('')
        try {
            await apiClient.patch(`/booking/${bookingId}/cancel-my-booking`)
            navigate(-1)
        } catch (err) {
            setActionError(err.response?.data?.message || 'Σφάλμα κατα την ακύρωση')
            setActionLoading(false)
        }
    }

    const handleLeave = async () => {
        if (!window.confirm('Σίγουρα θέλεις να αποχωρήσεις από αυτό το ματς')) return
        setActionLoading(true)
        setActionError('')
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/leave`)
            navigate (-1)
        } catch (err) {
            setActionError(err.response?.data?.message || 'Σφάλμα κατά την αποχώρηση')
            setActionLoading(false)
        }
    }

    const isCancelled = raw.status === 'CANCELLED' || matchRequest?.status === 'CANCELLED'
    const isPast = new Date(item.endTime || item.startTime) < new Date()
    const showActionButton = !isCancelled && !isPast

    //ΔΟΚΙΜΗ
    const joinedPlayers = matchRequest 
        ? [creatorUser, ...matchRequest.participants.map(toPlayerLike)].filter(Boolean) 
        : [];

   return (
        <div className="min-h-screen bg-brand-bg overflow-x-hidden">
            {/*Hero image*/}
            <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden">
                <img
                    src={HERO_IMAGE}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-6 md:p-8">
                    <div className="absolute top-1 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-4 sm:ml-0 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <button
                            onClick = {() => navigate(-1)}
                            className = "flex items-center gap-1 text-xs sm:text-sm text-white/90 hover:text-brand-accent transition-colors bg-black/30 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                        >
                            <ChevronLeft size = {14} />
                            Πίσω
                        </button>
                    </div>

                    <div className="h-full felx-col flex items-center justify-center text-center">
                        <h1 className="text-xl sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                            Λεπτομέρειες κράτησης
                        </h1>
                    </div>
                </div>
            </div>

            {/* Περιεχόμενο */}
            <div className="relative z-10 p-3 sm:p-8 flex flex-col items-center">
                <div className="w-full max-w-5xl"> 

                    {/* Βασικα στοιχεια γηπεδου/ωρας */}
                    <div className="bg-brand-surface border border-zinc-800 ring-1   ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg mb-4 text-center flex flex-col items-center">
                        <h1 className="text-white text-xl sm:text-2xl font-bold mb-1">{item.courtName}</h1>
                        <p className="text-slate-300 text-base sm:text-lg flex items-center gap-1.5 justify-center text-center">
                            <Clock size={16} />
                            {formatDateTime(item.startTime)}
                            {item.endTime && (
                                formatDateTime(item.startTime).split(',')[0] === formatDateTime(item.endTime).split(',')[0]
                                    ? ` - ${formatDateTime(item.endTime).split(',')[1].trim()}`
                                    : `- ${formatDateTime(item.endTime)}`
                            )}
                        </p>
                    </div>

                    {/* Αν υπαρχει ανοιχτο αιτημα(matchRequest) δειχνουμε ομαδες με avatar κυκλους */}
                    {matchRequest && (() => {
                        const totalSpots = matchRequest.playersNeeded + 1
                        const ownTeamSize = getOwnTeamSize(courtType) 

                        const renderSlot = (player, key) => (
                            <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
                                {player ? (
                                    player.id ? (
                                        <Link to={`/players/${player.id}`}>
                                            <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-lg" />
                                        </Link>
                                    ) : (
                                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-lg" />
                                    )
                                ) : (
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center text-zinc-500">
                                        <Plus size={18} />
                                    </div>
                                )}
                                <span className="text-slate-300 text-sm sm:text-base max-w-[64px] sm:max-w-[80px] text-center">
                                    {player ? (
                                        <>
                                            <span className="block truncate">{player.fullName?.split(' ')[0] || '-'}</span>
                                            {player.rating !== undefined && <span className="block text-slate-400 whitespace-nowwrap text-sm">({player.rating})</span>}
                                        </>
                                    ) : (
                                        <span className="text-slate-500">Ελεύθερη</span>
                                    )}
                                </span>
                            </div>
                        )

                        let slotsSection

                        if (ownTeamSize === null) {
                            //Ελευθερος τυπος γηπεδου (π.χ. 5χ5) - χωρις σταθερη διαιρεση ομαδων
                            const allPlayers = [creatorUser, ...matchRequest.participants.map(toPlayerLike)].filter(Boolean)
                            const emptyCount = Math.max(totalSpots - allPlayers.length, 0)
                            slotsSection = (
                                <div className="flex items-center gap-3 flex-wrap justify-center">
                                    {allPlayers.map((p, i) => renderSlot(p, p.id ?? i))}
                                    {Array.from({ length: emptyCount }).map((_, i) => renderSlot(null, `empty-${i}`))}
                                </div>
                            )
                        } else {
                            //Τενις/Παντελ - σταθερος διαχωρισμος σε 2 ομαδες, με βαση το αποθηκευμενο team
                            const team1Participants = matchRequest.participants.filter((p) => p.team === 1)
                            const team2Participants = matchRequest.participants.filter((p) => p.team !== 1)

                            const team1Players = [creatorUser, ...team1Participants.map(toPlayerLike)].filter(Boolean)
                            const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                            const team2Players = team2Participants.map(toPlayerLike).filter(Boolean)
                            const team2TotalSpots = totalSpots - ownTeamSize
                            const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                            slotsSection = (
                                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-16 sm:justify-center w-full">
                                    <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                        <span className="text-slate-400 text-sm font-semibold">Ομάδα Α</span>
                                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
                                            {team1Players.map((p, i) => renderSlot(p, p.id ?? `t1-${i}`))}
                                            {Array.from({ length: team1Empty }).map((_, i) => renderSlot(null, `t1-empty-${i}`))}
                                        </div>
                                    </div>

                                    <div className="hidden sm:block w-px h-23 bg-zinc-600 flex-shrink-0 mt-5" />
                                    <div className = "block sm:hidden w-2/3 h-px bg-zinc-600" />

                                    <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                        <span className="text-slate-400 text-sm font-semibold">Ομάδα Β</span>
                                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
                                            {team2Players.map((p, i) => renderSlot(p, p.id ?? `t2-${i}`))}
                                            {Array.from({ length: team2Empty }).map((_, i) => renderSlot(null, `t2-empty-${i}`))}
                                        </div>
                                    </div>
                                </div>
                            )
                        }

                        return (
                            <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg mb-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-white text-lg font-semibold flex items-center gap-1.5">
                                        <User size={18} className="text-brand-accent" />
                                        Συμμετέχοντες
                                    </h2>
                                    <span className={`text-sm font-semibold px-2 py-0.5 rounded ${
                                        matchRequest.isFriendlyMatchRequest
                                            ? 'bg-zinc-700 text-slate-300'
                                            : 'bg-brand-accent/20 text-brand-accent'
                                    }`}>
                                        {matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                    </span>
                                </div>
                                <p className="text-brand-accent font-semibold text-base mb-1">
                                    {matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${matchRequest.playersNeeded - matchRequest.participants.length} παίκτες`}
                                </p>
                                <p className="text-slate-500 text-base mb-4">
                                    {matchRequest.participants.length + 1}/{totalSpots} θέσεις γεμάτες
                                </p>

                                {slotsSection}
                                {/* Κουμπί Ακύρωσης / Αποχώρησης */}
                                {showActionButton && (
                                    <div className="mt-6 pt-4 border-t border-zinc-800">
                                        <button
                                            onClick={item.isJoined ? handleLeave : handleCancel} disabled={actionLoading} className="w-full flex items-center justify-center gap-2 text-slate-300 hover:border-brand-accent/60 border border-zinc-800 transition-colors py-3 rounded-lg font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-black/20 ring-1 ring-brand-accent/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40"
                                        >
                                            <LogOut size={16} />
                                            {actionLoading
                                                ? 'Επεξεργασία...'
                                                : item.isJoined
                                                    ? 'Αποχώρηση από το Ματς'
                                                    : 'Ακύρωση Κράτησης'}
                                        </button>
                                        {actionError && (
                                            <p className="text-red-400 text-sm text-center mt-2">{actionError}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })()}

                    {/* Αν δεν υπάρχει matchRequest είναι απλη κανονικη κρατηση γηπεδου */}
                    {!matchRequest && (
                        <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg">
                            <p className="text-slate-400 text-sm">
                                Kανονική κράτηση γηπέδου - δεν συνδέεται με ανοιχτό αίτημα για ματς.
                            </p>
                        </div>
                    )}
                    {/* Στατιστικα Παικτων */}
                    {matchRequest && (
                        <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg flex flex-col justify-between">
                            <div>
                                <h2 className="text-white text-lg font-semibold flex items-center gap-2 mb-4">
                                    <Trophy size={18} className="text-brand-accent" />
                                    Στατιστικά Παικτών
                                </h2>

                                <div className="divide-y divide-zinc-800">
                                    {joinedPlayers.map((player) => {
                                        const stats = playerStats[player?.id]
                                        const content = (
                                            <div className = "py-3 flex items-center justify-between gap-2">
                                                <div className = "flex items-center gap-2.5">
                                                    <Avatar name={player?.fullName} avatarUrl={player?.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                    <span className="text-slate-200 font-medium text-sm">
                                                        {player?.fullName}
                                                    </span>
                                                </div>

                                                <div>
                                                    {stats ? (
                                                        <div className="text-right">
                                                            <span className="text-sm text-slate-300 font-semibold block">
                                                                {stats.wins}Ν - {stats.losses}Η
                                                            </span>
                                                            <span className="text-xs text-brand-accent block">
                                                                {stats.winRate}% Νίκες
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-500">Μη διαθέσιμα</span>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                        return player?.id ? (
                                            <Link
                                                key = {player.id}
                                                to = {`/players/${player.id}`}
                                                className = "block hover:bg-zinc-800/60 transition-colors -mx-2 px-2 rounded"
                                            >
                                                {content}
                                            </Link>
                                        ) : (
                                            <div key = {player?.id ?? Math.random()}>
                                                {content}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {actionError && (
                        <p className="text-red-400 text-sm text-center mt-2">{actionError}</p>
                    )}
                </div>
            </div>
        </div>
    )
} 

export default BookingDetailPage