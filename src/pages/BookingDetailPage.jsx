import { useLocation, useNavigate, Link } from "react-router-dom";
import { ChevronLeft, Plus, Clock, User } from "lucide-react";

function BookingDetailPage() {
    const location = useLocation() 
    const navigate = useNavigate()
    const item = location.state?.item
    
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

    //Ο δημιουργος: αν ειναι joined τον εχουμε απευθειας (raw.creator)· αλλιως προτιμαμε το matchRequest.creator αν υπαρχει,
    //αλλιως πεφτουμε πισω στον player της κρατησης (ειναι παντα ο ιδιος με τον δημιουργο, αφου η κρατηση εγινε απο αυτον)
    const creatorUser = item.isJoined ? raw.creator : (matchRequest?.creator || raw.player)

    return (
        <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
            <div className = "w-full max-w-lg"> 
                <div className = "justify-end mb-6">
                    <button onClick = {() => navigate(-1)} className = "text-brand-accent flex items-center gap-1 mb-6 cursor-pointer">
                        <ChevronLeft size = {18} />
                        Πίσω
                    </button>
                </div>

                {/* Βασικα στοιχεια γηπεδου/ωρας */}
                <div className = "bg-brand-surface p-6 rounded-lg mb-4 text-center flex flex-col items-center">
                    <h1 className = "text-white text-xl font-bold mb-1">{item.courtName}</h1>
                    <p className = "text-slate-400 text-base flex items-center gap-1.5 justify-center">
                        <Clock size = {14} />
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
                                        <div className={`w-15 h-15 rounded-full flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(player.fullName)}`}>
                                            {getInitials(player.fullName)}
                                        </div>
                                    </Link>
                                ) : (
                                    <div className={`w-15 h-15 rounded-full flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(player.fullName)}`}>
                                        {getInitials(player.fullName)}
                                    </div>
                                )
                            ) : (
                                <div className="w-12 h-12 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center text-zinc-500">
                                    <Plus size={20} />
                                </div>
                            )}
                            <span className="text-slate-300 text-sm max-w-[75px] text-center">
                                {player ? (
                                    <>
                                        <span className="block truncate">{player.fullName?.split(' ')[0] || '-'}</span>
                                        {player.rating !== undefined && <span className="block text-slate-400 whitespace-nowwrap">({player.rating})</span>}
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
                        const allPlayers = [creatorUser, ...matchRequest.participants.map((p) => p.user)].filter(Boolean)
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

                        const team1Players = [creatorUser, ...team1Participants.map((p) => p.user)].filter(Boolean)
                        const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                        const team2Players = team2Participants.map((p) => p.user)
                        const team2TotalSpots = totalSpots - ownTeamSize
                        const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                        slotsSection = (
                            <div className="flex items-start gap-6 flex-wrap justify-around w-full">
                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-400 text-xs font-semibold">Ομάδα Α</span>
                                    <div className="flex items-center gap-3">
                                        {team1Players.map((p, i) => renderSlot(p, p.id ?? `t1-${i}`))}
                                        {Array.from({ length: team1Empty }).map((_, i) => renderSlot(null, `t1-empty-${i}`))}
                                    </div>
                                </div>

                                <div className="w-px h-23 bg-zinc-600 flex-shrink-0 mt-5" />

                                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                    <span className="text-slate-400 text-xs font-semibold">Ομάδα Β</span>
                                    <div className="flex items-center gap-3">
                                        {team2Players.map((p, i) => renderSlot(p, p.id ?? `t2-${i}`))}
                                        {Array.from({ length: team2Empty }).map((_, i) => renderSlot(null, `t2-empty-${i}`))}
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    return (
                        <div className = "bg-brand-surface p-6 rounded-lg">
                            <div className="flex items-center gap-2 mb-1">
                                <h2 className = "text-white font-semibold flex items-center  gap-1.5">
                                    <User size = {16} className = "text-brand-accent" />
                                    Συμμετέχοντες
                                </h2>
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                                    matchRequest.isFriendlyMatchRequest
                                        ? 'bg-zinc-700 text-slate-300'
                                        : 'bg-brand-accent/20 text-brand-accent'
                                }`}>
                                    {matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                </span>
                            </div>
                            <p className = "text-brand-accent font-semibold text-sm mb-1">
                                {matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${matchRequest.playersNeeded - matchRequest.participants.length} παίκτες`}
                            </p>
                            <p className = "text-slate-500 text-sm mb-4">
                                {matchRequest.participants.length + 1}/{totalSpots} θέσεις γεμάτες
                            </p>

                            {slotsSection}
                        </div>
                    )
                })()}

                {/* Αν δεν υπάρχει matchRequest είναι απλη κανονικη κρατηση γηπεδου */}
                {!matchRequest && (
                    <div className = "bg-brand-surface p-6 rounded-lg">
                        <p className = "text-slate-400 text-sm">
                            Kανονική κράτηση γηπέδου - δεν συνδέεται με ανοιχτό αίτημα για ματς.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default BookingDetailPage