import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2, Plus, X, ChevronLeft, CalendarClock } from "lucide-react";
import logo from "../assets/elev8-logo.png";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";

function MyCourtBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] =useState(true)
    const [error, setError] = useState('')
    const [activeTab, setActiveTab] = useState('ready') //'έτοιμη' || 'pending' || 'ακυρωμενη' || 'istoriko'
    const [players, setPlayers] = useState([])
    const [selectedPlayer, setSelectedPlayer] = useState({})  // { [matchRequestId]: playerId }
    const [searchQuery, setSearchQuery] = useState('')
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [activeSlot, setActiveSlot] = useState({}) // { [matchRequestId]: team | 'free' }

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

    const handleAddPlayer = async (matchRequestId, team) => {
        const userId = selectedPlayer[matchRequestId]
        if (!userId) return
        setError('')
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/add-player`,
                team ? { userId: parseInt(userId), team } : {userId: parseInt(userId)}
            )
            setActiveSlot((prev) => { const c = {...prev}; delete c[matchRequestId]; return c})
            setSelectedPlayer((prev) => { const c = {...prev}; delete c[matchRequestId]; return c})
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα την προσθήκη παίκη')
        }
    }

    const handleDelete = async (bookingId) => {
        if (!window.confirm('Σιγουρα θέλεις να διαγράψεις οριστικά αυτή την κράτηση από το ιστορικό;')) return
        try {
            await apiClient.delete(`/bookings/${bookingId}`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        }
    }

    const handleRemovePlayer = async (matchRequestId, userId) => {
        if (!window.confirm('Σιγουρα θέλεις να αφαιρέσεις αύτον τον παίκτη;')) return
        setError('')
        try {
            await apiClient.delete(`/matches/open/${matchRequestId}/players/${userId}`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αφαίρεση παίκτη')
        }
    }

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            weekday: 'long', 
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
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

    //Σταθερα χρωματα avatar με βαση το ονομα
    const avatarColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500']
    const getAvatarColor = (name) => {
        if (!name) return 'bg-zinc-600'
        const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
        return avatarColors[sum % avatarColors.length]
    }

    //Ποσες θεσεις εχει η δικη σου ομαδα (Τενις/Παντελ εχουν σταθερο διαχωρισμο)
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null
    }

    //Ενα κυκλο-θεση παικτη, γεματος με avatar ή κενος
    const renderAddableSlot = (player, key, canOpen, team, requestId, canRemove) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
            <div className = "relative">
                {player ? (
                    player.id ? (
                        <Link to={`/players/${player.id}`}>
                            <div className= {`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-white text-base sm:text-lg font-bold ${getAvatarColor(player.fullName)}`}>
                                {getInitials(player.fullName)}
                            </div>
                        </Link>
                    ) : (
                        <div className= {`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-white text-base sm:text-lg font-bold ${getAvatarColor(player.fullName)}`}>
                            {getInitials(player.fullName)}
                        </div>
                    )
                ) : (
                    <div
                        onClick={canOpen ? () => setActiveSlot({...activeSlot, [requestId]: team ?? 'free'}) : undefined}
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-dashed flex items-center justify-center transition-colors
                            ${canOpen
                                ? 'border-brand-accent text-brand-accent cursor-pointer hover:bg-brand-accent hover:text-black'
                                : 'border-zinc-600 text-zinc-500'}`}
                    >
                        <Plus size={18} />
                    </div>
                )}
                {canRemove && (
                    <button
                        type = "button"
                        onClick = {() => handleRemovePlayer(requestId, player.id)}
                        className = "absolute -bottom-1 -right-1 bg-red-600 hover:bg-red-700 text-white rounded-full w-4 h-4 flex items-center justify-center cursor-pointer"
                        title = "Αφαίρεση παίκτη"
                    >
                        <X size = {12} />
                    </button>
                )}
            </div>
            <span className="text-slate-300 text-xs sm:text-sm truncate max-w-[80px] sm:max-w-[100px] text-center">
                {player ? (
                    <>
                        <span className = "block">{player.fullName?.split(' ')[0] || '-'}</span>
                        {player.rating !== undefined && <span className = "block text-slate-300">({player.rating})</span>}
                    </>    
                ) : (
                    <span className="text-slate-500">Ελεύθερη</span>
                )}
            </span>    
        </div>
    )


    const statusLabel = {CONFIRMED: 'Επιβεβαιωμένη', CANCELLED: 'Ακυρωμένη'}
    const historyStatusLabel = {CONFIRMED: 'Ολοκληρώθηκε', CANCELLED: 'Ακυρωμένη'}
    const statusColor = {CONFIRMED: 'text-brand-accent', CANCELLED:'text-red-400'}

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    //Ελεγχος οταν τελειωσει ο αγωνας να παει στο ιστορικο
    const now = new Date()
    const history = bookings
        .filter((b) => new Date(b.endTime) < now)
        .sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
    const upcoming = bookings.filter((b) => new Date(b.endTime) >= now)

    //Kατηγοριες μεσα στ επερχομενα
    //εκκρεεμη,ακυρωμενα,ετοιμα
    const pending = upcoming.filter((b) => b.status === 'CONFIRMED' && b.matchRequest && b.matchRequest.status === 'OPEN')
    const cancelled = upcoming.filter((b) => b.status === 'CANCELLED')
    const ready = upcoming.filter((b) => b.status === 'CONFIRMED' && !(b.matchRequest && b.matchRequest.status === 'OPEN'))

    const tabData = { ready, pending, cancelled, history }
    const isHistoryTab = activeTab === 'history'
    const hasActiveFilters = Boolean(searchQuery.trim() || dateFrom || dateTo)

    const applyFilter = (list) => list.filter((b) => {
        const bookingDate = new Date(b.startTime)
        if (dateFrom) {
            const from = new Date(dateFrom)
            from.setHours(0, 0, 0, 0)
            if (bookingDate < from) return false
        }

        if (dateTo) {
            const to = new Date(dateTo)
            to.setHours(23, 59, 59, 999)
            if (bookingDate > to) return false
        }

       if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase()
            const matches = 
                b.court?.name?.toLowerCase().includes(q)  ||
                b.player?.fullName?.toLowerCase().includes(q) ||
                b.player?.email?.toLowerCase().includes(q) ||
                b.guestName?.toLowerCase().includes(q) ||
                b.guestPhone?.toLowerCase().includes(q)
            if (!matches) return (false)
        }
        
        return true
    })

    //Αν υπάρχει ενεργό φίλτρο ψάχνουμε σε ΟΛΕΣ τις κρατησεις αγνοωντας το tab αλλιως δειχνουμε κανονικα το ενεργο tab.
    const visibleBookings =  applyFilter (tabData[activeTab])



            return (
        <div className="min-h-screen bg-brand-bg">
            {/* Hero band */}
            <div className="relative h-50 sm:h-72 md:h-80 w-full overflow-hidden">
                <img
                    src={HERO_IMAGE}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-10 md:p-8">
                    <div className="absolute top-1 sm:top-6 md:top-8 -left-1 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-4 -mt-1 sm:-ml-8 sm:-mt-5 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <Link
                            to="/dashboard"
                            className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                        >
                            <ChevronLeft size={14} />
                            Πίσω
                        </Link>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-12 sm:pt-10">
                        <h1 className="flex items-center justify-center gap-2 sm:gap-3 text-xl sm:text-3xl md:text-4xl font-bold text-white drop-shadow-md px-4 leading-tight">
                            <CalendarClock className="hidden sm:block text-brand-accent shrink-0 w-8 h-8 md:w-10 md:h-10" />
                            <span>Κρατήσεις στα Γήπεδά μου</span>
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-4">
                            Διαχειρίσου τις κρατήσεις και τα ματς σου
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-brand-surface rounded-lg p-4 mb-6 space-y-4">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Αναζήτηση με γήπεδο, παίκτη, τηλέφωνο ή email..."
                    className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm placeholder-slate-500 border border-zinc-700 focus:border-brand-accent focus:outline-none transition-colors"
                />

                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                        <label className="text-slate-400 text-xs font-medium">Από</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-slate-400 text-xs font-medium">Έως</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                        />
                    </div>
                </div>

                {(dateFrom || dateTo) && (
                    <button
                        onClick={() => { setDateFrom(''); setDateTo('') }}
                        className="text-slate-400 hover:text-white text-xs underline cursor-pointer"
                    >
                        Καθαρισμός ημερομηνιών
                    </button>
                )}
            

                <div className="flex gap-2.5 mb-6 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                    <button
                        onClick={() => setActiveTab('ready')}
                        className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'ready' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                    >
                        Έτοιμα ({ready.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'pending' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                    >
                        Εκκρεμή ({pending.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('cancelled')}
                        className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'cancelled' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                    >
                        Ακυρωμένα ({cancelled.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'history' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                    >
                        Ιστορικό ({history.length})
                    </button>
                </div>

                <div className="space-y-3">
                    {visibleBookings.map((b) => {
                        const isPastBooking = new Date(b.startTime) < now
                        const showStatusLabel = true

                        const matchRequestSections = b.matchRequest && (() => {
                            const allCurrentPlayers = [b.player, ...b.matchRequest.participants.map((p) => p.user)].filter(Boolean)
                            const avgRating = allCurrentPlayers.length > 0
                                ? allCurrentPlayers.reduce((sum, p) => sum + (p.rating ?? 1000), 0) / allCurrentPlayers.length
                                : 1000
                            const RATING_RANGE = 100
                            const availablePlayers = players.filter((p) =>
                                p.id !== b.player?.id &&
                                !b.matchRequest.participants.some((part) => part.user.id === p.id))
                            const suggested = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) <= RATING_RANGE)
                            const others = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) > RATING_RANGE)

                            const totalSpots = b.matchRequest.playersNeeded + 1
                            const ownTeamSize = getOwnTeamSize(b.court?.type)
                            const isOpen = !isPastBooking && b.matchRequest.status === 'OPEN'
                            const canRemovePlayers = !isPastBooking && b.matchRequest.status !== 'CANCELLED'
                            let slotsSection

                            if (ownTeamSize === null) {
                                const allPlayers = b.matchRequest.participants.map((p) => p.user)
                                const emptyCount = Math.max(totalSpots - allPlayers.length - 1, 0)
                                slotsSection = (
                                    <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-between w-full">
                                        {allPlayers.map((p, i) => renderAddableSlot(p, p.id ?? i, false, null, b.matchRequest.id, canRemovePlayers))}
                                        {Array.from({ length: emptyCount }).map((_, i) =>
                                            renderAddableSlot(null, `empty-${i}`, isOpen, null, b.matchRequest.id, false)
                                        )}
                                    </div>
                                )
                            } else {
                                const team1Participants = b.matchRequest.participants.filter((p) => p.team === 1)
                                const team2Participants = b.matchRequest.participants.filter((p) => p.team !== 1)

                                const team1Players = [b.player, ...team1Participants.map((p) => p.user)].filter(Boolean)
                                const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                                const team2Players = team2Participants.map((p) => p.user)
                                const team2TotalSpots = totalSpots - ownTeamSize
                                const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                                slotsSection = (
                                    <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 md:gap-20 justify-center w-full">
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Α</span>
                                            <div className="flex items-center gap-3 sm:gap-4">
                                                {team1Players.map((p, i) => renderAddableSlot(p, p.id ?? `t1-${i}`, false, 1, b.matchRequest.id, p.id !== b.player?.id && canRemovePlayers))}
                                                {Array.from({ length: team1Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t1-empty-${i}`, isOpen, 1, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                        <div className="w-24 h-px sm:w-px sm:h-28 bg-zinc-600 flex-shrink-0 sm:mt-5" />
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Β</span>
                                            <div className="flex items-center gap-3 sm:gap-4">
                                                {team2Players.map((p, i) => renderAddableSlot(p, p.id ?? `t2-${i}`, false, 2, b.matchRequest.id, canRemovePlayers))}
                                                {Array.from({ length: team2Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t2-empty-${i}`, isOpen, 2, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            }

                            const infoSection = (
                                <>
                                    <p className="text-brand-accent text-sm sm:text-base font-semibold">
                                        {b.matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${b.matchRequest.playersNeeded - b.matchRequest.participants.length} παίκτες`}
                                    </p>
                                    <p className="text-slate-500 text-xs sm:text-sm mb-1">
                                        {b.matchRequest.participants.length + 1}/{b.matchRequest.playersNeeded + 1} θέσεις γεμάτες
                                    </p>
                                </>
                            )

                            const teamsSection = (
                                <div className="w-full flex flex-col">
                                    {slotsSection}

                                    {isOpen && activeSlot[b.matchRequest.id] !== undefined && (
                                        <div className="flex flex-wrap gap-2 mt-3 items-center bg-zinc-800/50 p-2 rounded">
                                            <span className="text-slate-400 text-xs whitespace-nowrap">
                                                {activeSlot[b.matchRequest.id] === 1 ? 'Ομάδα Α:' : activeSlot[b.matchRequest.id] === 2 ? 'Ομάδα Β:' : 'Παίκτης:'}
                                            </span>
                                            <select
                                                value={selectedPlayer[b.matchRequest.id] || ''}
                                                onChange={(e) => setSelectedPlayer({...selectedPlayer, [b.matchRequest.id]: e.target.value})}
                                                className="flex-1 min-w-[140px] p-1.5 rounded bg-zinc-800 text-white text-sm cursor-pointer"
                                            >
                                                <option value="">Επιλέξτε παίκτη</option>
                                                {suggested.length > 0 && (
                                                    <optgroup label="Κοντινό Elo">
                                                        {suggested.map((p) => (
                                                            <option key={p.id} value={p.id}>{p.fullName} ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                                {others.length > 0 && (
                                                    <optgroup label="Άλλοι παίκτες">
                                                        {others.map((p) => (
                                                            <option key={p.id} value={p.id}>{p.fullName} ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                            </select>
                                            <button
                                                onClick={() => {
                                                    const team = activeSlot[b.matchRequest.id]
                                                    handleAddPlayer(b.matchRequest.id, team === 'free' ? undefined : team)
                                                }}
                                                className="bg-brand-accent hover:bg-brand-accent-hover text-black px-3 py-1.5 rounded text-sm font-semibold cursor-pointer"
                                            >
                                                Πρόσθεσε
                                            </button>
                                            <button
                                                onClick={() => setActiveSlot((prev) => { const c = {...prev}; delete c[b.matchRequest.id]; return c })}
                                                className="text-slate-400 hover:text-white text-sm px-2 cursor-pointer"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )

                            return { infoSection, teamsSection }
                        })()

                        return (
                            <div 
                                key={b.id} 
                                className="group relative bg-brand-surface rounded-xl border border-white/5 overflow-hidden transition-all hover:border-brand-accent/30 hover:bg-zinc-800/80 ring-1 ring-brand-accent/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40"
                            >
                                {/*Status accent bar */}
                                <div className = {`absolute left-0 top-0 bottom-0 w-1 ${
                                    b.status === 'CANCELLED' ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'
                                }`}
                                 />
                                <div className = "p-4 sm:p-5 pl-5 sm:pl-6 flex flex-col lg:flex-row lg:justify-between lg:items-centermgap-4">
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h2 className="text-white font-semibold text-base sm:text-lg">{b.court?.name}</h2>
                                            {b.matchRequest && (
                                                <span className={`text-xs sm:text-sm font-semibold px-2 py-0.5 rounded-full border ${
                                                    b.matchRequest.isFriendlyMatchRequest
                                                        ? 'bg-zinc-700 text-slate-300 border-white/10'
                                                        : 'bg-brand-accent/10 text-brand-accent border-brand-accent/20'
                                                }`}>
                                                    {b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-slate-400 text-sm sm:text-base mt-1">
                                            {formatRelative(b.startTime)}-{new Date(b.endTime).toLocaleTimeString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false})}
                                        </p>
                                        {b.player ? (
                                            <>
                                                <p className="text-slate-400 text-sm sm:text-base">
                                                    Παίκτης:{' '}
                                                    <Link to={`/players/${b.player.id}`} className="text-brand-accent hover:underline">
                                                        {b.player.fullName}
                                                    </Link>
                                                </p>
                                                <p className="text-slate-500 text-xs sm:text-sm">
                                                    {' '}({b.player.email})
                                                </p>
                                            </>
                                        ) : b.guestName ? (
                                            <>
                                                <p className="text-slate-400 text-sm sm:text-base">
                                                    Πελάτης: <span className="text-brand-accent">{b.guestName}</span>
                                                    <span className="text-slate-500 text-xs ml-1.5">(τηλεφωνική)</span>
                                                </p>
                                                {b.guestPhone && (
                                                    <p className="text-slate-500 text-xs sm:text-sm">
                                                        {' '}({b.guestPhone})
                                                    </p>
                                                )}
                                            </>
                                        ) : null}
                                        <p className="text-slate-500 text-xs sm:text-sm">
                                            {' '}({b.player?.email})
                                        </p>
                                        {showStatusLabel && (
                                            <div className =  "flex items-center gap-1.5 mt-1">
                                                <span className = {`w-1.5 h-1.5 rounded-full ${
                                                    b.status === 'CANCELLED' ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'
                                                }`} />
                                                <p className ={`text-sm sm:text-base font-medium ${statusColor[b.status]}`}>
                                                    {(isPastBooking ? historyStatusLabel : statusLabel)[b.status] || b.status}
                                                </p>
                                            </div>
                                        )}
                                        {matchRequestSections && (
                                            <div className="mt-2 pt-2 border-t border-zinc-800">
                                                {matchRequestSections.infoSection}
                                            </div>
                                        )}
                                    </div>

                                    {matchRequestSections && (
                                        <div className="flex-1 flex justify-center overflow-x-auto mb-6">
                                            {matchRequestSections.teamsSection}
                                        </div>
                                    )}

                                    {!isPastBooking && b.status === 'CONFIRMED' && (
                                        <button
                                            onClick={() => handleCancel(b.id)}
                                            className="bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white border border-white/10 hover:border-brand-accent px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer flex-shrink-0 w-full lg:w-auto self-stretch lg:self-center"
                                        >
                                            Ακύρωση
                                        </button>
                                    )}
                                    {isPastBooking && b.status === 'CANCELLED' && (
                                        <button
                                            onClick={() => handleDelete(b.id)}
                                            className="bg-zinc-800 hover:bg-zinc-700 text-slate-400 hover:text-white border border-transparent hover:border-brand-accent p-2.5 rounded-lg transition-colors cursor-pointer felx-shrink-0 self-end lg:self-center"
                                            title="Διαγραφή"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {visibleBookings.length === 0 && !error && (
                    <p className="text-slate-400 text-sm sm:text-base">
                        {hasActiveFilters
                            ? 'Δεν βρέθηκαν κρατήσεις που να ταιριάζουν με τα φίλτρα'
                            : (isHistoryTab ? 'Δεν υπάρχουν παλαιότερες κρατήσεις.' : 'Δεν υπάρχουν  κρατήσεις σε αυτή τη κατηγορία.')}
                    </p>
                )}
            </div>
        </div>
    )
}

export default MyCourtBookingsPage