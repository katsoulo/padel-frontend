import { useLocation, useNavigate, Link } from "react-router-dom";
import { Plus, Clock, User, LogOut, Trophy, CalendarDays } from "lucide-react";
import apiClient from "../api/client";
import { useState, useEffect } from "react";
import Avatar from "../components/Avatar";
import MatchTypeBadge from "../components/MatchTypeBadge";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import MatchCourt from "../components/MatchCourt";
import TopGlowLine from "../components/TopGlowLine";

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

    const SHORT_WEEKDAYS = ['Κυρ.', 'Δευτ.', 'Τρίτ.', 'Τετ.', 'Πέμπ.', 'Παρασ.', 'Σαββ.']

    //Ετικέτα ημερομηνίας: "Σήμερα" / "Αύριο" / "Παρασ. 30/10" (χωρίς έτος)
    const formatDateLabel = (iso) => {
        const date = new Date(iso)
        const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
        const today = startOfDay(new Date())
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)
        const dateDay = startOfDay(date)

        if (dateDay.getTime() === today.getTime()) return 'Σήμερα'
        if (dateDay.getTime() === tomorrow.getTime()) return 'Αύριο'

        const dd = String(date.getDate()).padStart(2, '0')
        const mm = String(date.getMonth() + 1).padStart(2, '0')
        return `${SHORT_WEEKDAYS[date.getDay()]} ${dd}/${mm}`
    }

    //Ποσες θεσεις εχει η δικη σου ομαδα (Τενις/Παντελ εχουν σταθερο διαχωρισμο, αλλιως ελευθερο)
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null
    }

    //Σταθερη συνολικη χωρητικοτητα αθλήματος
    const getFixedCapacity = (courtType) => {
        if (courtType === 'TENNIS') return 2
        if (courtType === 'PADEL') return 4
        return null //Ελευθερο τυπο (5χ5)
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
            await apiClient.patch(`/bookings/${bookingId}/cancel-my-booking`)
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
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Λεπτομέρειες κράτησης"
                image={HERO_IMAGE}
                compact
            />

            {/* Περιεχόμενο */}
            <div className="relative z-10 p-3 pb-9 sm:p-8 sm:pb-16 flex flex-col items-center">
                <div className="w-full max-w-5xl"> 

                    {/* Βασικα στοιχεια γηπεδου/ωρας */}
                    <div className="relative bg-brand-surface border border-t-0 border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 rounded-lg mb-4 overflow-hidden">
                        <TopGlowLine />
                        {/* Κεφαλίδα: γήπεδο + τύπος ματς */}
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 border-b border-zinc-700">
                            <h1 className="text-white text-lg sm:text-xl font-bold">{item.courtName}</h1>
                            {matchRequest && (
                                <MatchTypeBadge isFriendly={matchRequest.isFriendlyMatchRequest} className="text-sm" />
                            )}
                        </div>

                        {/* Ημερομηνία | Ώρα */}
                        <div className="grid grid-cols-2 divide-x divide-zinc-800">
                            <div className="flex items-center justify-center sm:justify-start gap-3 px-3 py-4 sm:px-6 min-w-0">
                                <span className="hidden sm:flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-accent/10 ring-1 ring-brand-accent/30">
                                    <CalendarDays size={18} className="text-brand-accent" />
                                </span>
                                <div className="min-w-0 text-center sm:text-left">
                                    <span className="flex items-center justify-center sm:justify-start gap-1 text-xs text-slate-400">
                                        <CalendarDays size={12} className="sm:hidden text-brand-accent" />
                                        Ημερομηνία
                                    </span>
                                    <span className="block whitespace-nowrap text-slate-100 font-semibold text-sm sm:text-base">
                                        {formatDateLabel(item.startTime)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center justify-center sm:justify-start gap-3 px-3 py-4 sm:px-6 min-w-0">
                                <span className="hidden sm:flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-accent/10 ring-1 ring-brand-accent/30">
                                    <Clock size={18} className="text-brand-accent" />
                                </span>
                                <div className="min-w-0 text-center sm:text-left">
                                    <span className="flex items-center justify-center sm:justify-start gap-1 text-xs text-slate-400 whitespace-nowrap">
                                        <Clock size={12} className="sm:hidden text-brand-accent" />
                                        Ώρα
                                        {item.endTime && (
                                            <span>· {Math.round((new Date(item.endTime) - new Date(item.startTime)) / 60000)} λεπτά</span>
                                        )}
                                    </span>
                                    <span className="block whitespace-nowrap text-slate-100 font-semibold text-sm sm:text-base">
                                        {formatDateTime(item.startTime).split(',')[1]?.trim()}
                                        {item.endTime && ` - ${new Date(item.endTime).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })}`}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Αν υπαρχει ανοιχτο αιτημα(matchRequest) δειχνουμε ομαδες με avatar κυκλους */}
                    {matchRequest && (() => {
                        const totalSpots = matchRequest.playersNeeded + 1
                        const ownTeamSize = matchRequest.isFriendlyMatchRequest ? null : getOwnTeamSize(courtType) 

                        const renderSlot = (player, key, isAnonymous = false) => (
                            <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
                                {isAnonymous ? (
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-violet-500 flex items-center justify-center text-white text-lg font-semibold">
                                        ?
                                    </div>
                                ) : player ? (
                                    player.id ? (
                                        <Link to={`/players/${player.id}`}>
                                            <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-lg" />
                                        </Link>
                                    ) : (
                                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-lg" />
                                    )
                                ) : (
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center text-zinc-500">
                                        <Plus size={24} />
                                    </div>
                                )}
                                <span className="text-slate-300 text-sm sm:text-base max-w-[64px] sm:max-w-[80px] text-center">
                                    {isAnonymous ? (
                                        <span className="block truncate">GuestPlayer</span>
                                    ) : player ? (
                                        <>
                                            <span className="block truncate">{player.fullName?.split(' ')[0] || '-'}</span>
                                            {player.rating !== undefined && <span className="block text-slate-400 whitespace-nowrap text-sm">({player.rating})</span>}
                                        </>
                                    ) : (
                                        <span className="text-slate-500">Ελεύθερη</span>
                                    )}
                                </span>
                            </div>
                        )

                        const isPadel = courtType === 'PADEL'
                        const youId = item.isJoined ? null : creatorUser?.id //στις δικές σου κρατήσεις ο δημιουργός είσαι εσύ
                        const toSeat = (p) => ({ type: 'player', player: p })
                        const emptySeats = (n) => Array.from({ length: n }, () => ({ type: 'empty' }))
                        const anonSeats = (n) => Array.from({ length: n }, () => ({ type: 'anonymous' }))
                        let courtProps = null

                        let slotsSection

                        if (ownTeamSize === null) {
                            //Ελευθερος τυπος γηπεδου (5χ5) ή φιλικο - χωρις διαχωρισμο ομαδων
                            const fixedCapacity = getFixedCapacity(courtType)
                            //Ανω οριο θεσεων: 2 για Τενις, 4 για Παντελ, αλλιως οσες ζητηθηκαν
                            const capacity = fixedCapacity ?? totalSpots

                            //Ποτε δεν δειχνουμε περισσοτερους παικτες απο τη χωρητικοτητα
                            const allPlayers = [creatorUser, ...matchRequest.participants.map(toPlayerLike)]
                                .filter(Boolean)
                                .slice(0, capacity)

                            const remaining = capacity - allPlayers.length
                            const spotsLeft = Math.max(totalSpots - allPlayers.length, 0)

                            //Οι πραγματικα ελευθερες θεσεις δεν ξεπερνουν τις διαθεσιμες
                            const emptyCount = Math.min(spotsLeft, remaining)
                            //Ο,τι περισσευει μεχρι τη χωρητικοτητα ειναι ανωνυμοι παικτες (μονο Παντελ/Τενις)
                            const anonymousCount = fixedCapacity !== null ? remaining - emptyCount : 0

                            if (isPadel) {
                                const seats = [...allPlayers.map(toSeat), ...anonSeats(anonymousCount), ...emptySeats(emptyCount)]
                                courtProps = {
                                    leftSeats: seats.slice(0, 2),
                                    rightSeats: seats.slice(2, 4),
                                    caption: 'Ελεύθερη σύνθεση ομάδων',
                                }
                            }

                            slotsSection = (
                                <div className="flex items-start gap-3 flex-wrap justify-center">
                                    {allPlayers.map((p, i) => renderSlot(p, p.id ?? i))}
                                    {Array.from({ length: anonymousCount }).map((_, i) => renderSlot(null, `anon-${i}`, true))}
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

                            if (isPadel) {
                                courtProps = {
                                    leftSeats: [...team1Players.map(toSeat), ...emptySeats(team1Empty)],
                                    rightSeats: [...team2Players.map(toSeat), ...emptySeats(team2Empty)],
                                    leftLabel: item.isJoined ? 'Ομάδα Α' : 'Η ομάδα σου',
                                    rightLabel: item.isJoined ? 'Ομάδα Β' : 'Αντίπαλοι',
                                }
                            }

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

                        if (courtProps) {
                            const needed = matchRequest.playersNeeded - matchRequest.participants.length
                            return (
                                <MatchCourt
                                    {...courtProps}
                                    youId={youId}
                                    header={
                                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                            <h2 className="flex items-center gap-1.5 text-base font-semibold text-white sm:text-lg">
                                                <User size={18} className="text-brand-accent" />
                                                Συμμετέχοντες
                                            </h2>
                                            <p className="text-sm text-white/80">
                                                <span className="font-semibold text-brand-accent">
                                                    {matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${needed} παίκτες`}
                                                </span>
                                                {' · '}
                                                {matchRequest.participants.length + 1}/{totalSpots} θέσεις
                                            </p>
                                        </div>
                                    }
                                    footer={
                                        showActionButton && (
                                            <div className="flex flex-col items-center px-4 py-4 sm:px-6">
                                                <button
                                                    onClick={item.isJoined ? handleLeave : handleCancel}
                                                    disabled={actionLoading}
                                                    className="group flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-zinc-700 bg-white/[0.03] px-6 py-2.5 text-sm font-semibold text-slate-300 transition-all hover:border-red-400/60 hover:bg-red-500/10 hover:text-red-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                                >
                                                    <LogOut size={15} className="text-slate-400 transition-colors group-hover:text-red-300" />
                                                    {actionLoading
                                                        ? 'Επεξεργασία...'
                                                        : item.isJoined
                                                            ? 'Αποχώρηση από το Ματς'
                                                            : 'Ακύρωση Κράτησης'}
                                                </button>
                                                {actionError && (
                                                    <p className="mt-2 text-center text-sm text-red-400">{actionError}</p>
                                                )}
                                            </div>
                                        )
                                    }
                                />
                            )
                        }

                        return (
                            <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg mb-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h2 className="text-white text-lg font-semibold flex items-center gap-1.5">
                                        <User size={18} className="text-brand-accent" />
                                        Συμμετέχοντες
                                    </h2>
                                    {/* Badge τύπου ματς (Φιλικό / Ανταγωνιστικό). Όταν το πατάς, ανοίγει επεξήγηση. */}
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
                                            onClick={item.isJoined ? handleLeave : handleCancel} 
                                            disabled={actionLoading} 
                                            className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:border-red-400/60 border border-zinc-900 transition-colors py-3 rounded-lg font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-black/20 ring-1 ring-brand-accent/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40"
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
                            <p className="text-center text-slate-300 text-lg">
                                Kράτηση ολόκληρου γηπέδου.
                            </p>
                        </div>
                    )}
                    {/* Στατιστικα Παικτων */}
                    {matchRequest && (
                        <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20 p-4 sm:p-6 rounded-lg mb-4 flex flex-col justify-between">
                            <div>
                                <h2 className="text-white text-lg font-semibold flex items-center gap-2 pb-3 mb-1 border-b border-zinc-600">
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