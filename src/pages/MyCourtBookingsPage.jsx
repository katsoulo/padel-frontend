import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2, Plus } from "lucide-react";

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
    const renderAddableSlot = (player, key, canOpen, team, requestId) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
            {player ? (
                player.id ? (
                    <Link to={`/players/${player.id}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(player.fullName)}`}>
                            {getInitials(player.fullName)}
                        </div>
                    </Link>
                ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(player.fullName)}`}>
                        {getInitials(player.fullName)}
                    </div>
                )
            ) : (
                <div
                    onClick={canOpen ? () => setActiveSlot({...activeSlot, [requestId]: team ?? 'free'}) : undefined}
                    className={`w-10 h-10 rounded-full border-2 border-dashed flex items-center justify-center transition-colors
                        ${canOpen
                            ? 'border-brand-accent text-brand-accent cursor-pointer hover:bg-brand-accent hover:text-black'
                            : 'border-zinc-600 text-zinc-500'}`}
                >
                    <Plus size={16} />
                </div>
            )}
            <span className="text-slate-300 text-xs truncate max-w-[56px]">
                {player ? (player.fullName?.split(' ')[0] || '-') : (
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
                b.player?.email?.toLowerCase().includes(q)
            if (!matches) return (false)
        }

        return true
    })

    //Αν υπάρχει ενεργό φίλτρο ψάχνουμε σε ΟΛΕΣ τις κρατησεις αγνοωντας το tab αλλιως δειχνουμε κανονικα το ενεργο tab.
    const visibleBookings =  applyFilter (tabData[activeTab])



    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Κρατήσεις στα Γήπεδά μου</h1>
                <Link to = "/dashboard" className="text-brand-accent">← Πίσω στο Dashboard</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error}</p>}
            
            <input
                type = "text"
                value = {searchQuery}
                onChange = {(e) => setSearchQuery(e.target.value)}
                placeholder = "Αναζήτηση με γήπεδο, παίκτη ή email..."
                className = "w-full p-2 mb-3 rounded bg-zinc-800 text-white text-sm placeholder-slate-500"
            />

            <div className = "flex gap-2 mb-4 items-center">
                <label className = "text-slate-400 text-sm">Από:</label>
                <input
                    type = "date"
                    value = {dateFrom}
                    onChange = {(e) => setDateFrom(e.target.value)}
                    className = "p-1.5 rounded bg-zinc-800 text-white text-sm"
                />
                <label className = "text-slate-400 text-sm">Έως:</label>
                <input
                    type = "date"
                    value = {dateTo}
                    onChange = {(e) => setDateTo(e.target.value)}
                    className = "p-1.5 rounded bg-zinc-800 text-white text-sm"
                />
                {(dateFrom || dateTo) && (
                    <button
                        onClick = {() => { setDateFrom(''); setDateTo('') }}
                        className = "text-slate-400 text-xs underline cursor-pointer"
                    >
                        Καθαρισμός
                    </button>
                )}
            </div>
            <div className = "flex gap-2 mb-4">
                <button
                    onClick = {() => setActiveTab('ready')}
                    className = {`px-3 py-1.5 rounded text-sm font-semibold ${activeTab === 'ready' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Έτοιμα ({ready.length})
                </button>
                <button
                    onClick = {() => setActiveTab('pending')}
                    className = {`px-3 py-1.5 rounded text-sm font-semibold ${activeTab === 'pending' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Εκκρεμή ({pending.length})
                </button>
                <button
                    onClick = {() => setActiveTab('cancelled')}
                    className = {`px-3 py-1.5 rounded text-sm font-semibold ${activeTab === 'cancelled' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Ακυρωμένα ({cancelled.length})
                </button>
                <button
                    onClick = {() => setActiveTab('history')}
                    className = {`px-3 py-1.5 rounded text-sm font-semibold ${activeTab === 'history' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Ιστορικό ({history.length})
                </button>
            </div>

            <div className = "space-y-3">
                {visibleBookings.map((b) => {
                    const isPastBooking = new Date(b.startTime) < now
                    const showStatusLabel = true
                    return (
                        <div key = {b.id} className = "bg-brand-surface p-4 rounded-lg flex justify-between items-center">
                            <div>
                                <h2 className = "text-white font-semibold"> {b.court?.name} </h2>
                                <p className = "text-slate-400 text-sm">
                                    {formatRelative(b.startTime)}-{new Date(b.endTime).toLocaleTimeString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false})}
                                </p>
                                <p className = "text-slate-400 text-sm">
                                    Παίκτης: {' '}
                                    <Link to = {`/players/${b.player?.id}`} className = "text-brand-accent hover:underline">
                                        {b.player?.fullName} 
                                    </Link>
                                    {' '}({b.player?.email})
                                </p>
                                {showStatusLabel && (
                                    <p className = {`text-sm ${statusColor[b.status]}`} > {(isPastBooking ? historyStatusLabel : statusLabel) [b.status] || b.status}</p>
                                )}
                               
                                {b.matchRequest && (() => {
                                    const avgRating = b.matchRequest.participants.reduce((sum, p) => sum + p.user.rating, 0) / b.matchRequest.participants.length
                                    const RATING_RANGE = 100
                                    const availablePlayers = players.filter((p) =>
                                        p.id !== b.player?.id &&
                                        !b.matchRequest.participants.some((part) => part.user.id === p.id))
                                    const suggested = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) <= RATING_RANGE)
                                    const others = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) > RATING_RANGE)

                                    const totalSpots = b.matchRequest.playersNeeded + 1
                                    const ownTeamSize = getOwnTeamSize(b.court?.type)
                                    const isOpen = !isPastBooking && b.matchRequest.status === 'OPEN'

                                    let slotsSection

                                    if (ownTeamSize === null) {
                                        const allPlayers = b.matchRequest.participants.map((p) => p.user)
                                        const emptyCount = Math.max(totalSpots - allPlayers.length - 1, 0) // -1 για τον booking.player που κρατάει μια θέση
                                        slotsSection = (
                                            <div className="flex items-center gap-3 mt-2 overflow-x-auto">
                                                {allPlayers.map((p, i) => renderAddableSlot(p, p.id ?? i, false, null, b.matchRequest.id))}
                                                {Array.from({ length: emptyCount }).map((_, i) =>
                                                    renderAddableSlot(null, `empty-${i}`, isOpen, null, b.matchRequest.id)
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
                                            <div className="flex items-start gap-4 mt-2 overflow-x-auto">
                                                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                                                    <span className="text-slate-500 text-xs font-semibold">Ομάδα Α</span>
                                                    <div className="flex items-center gap-3">
                                                        {team1Players.map((p, i) => renderAddableSlot(p, p.id ?? `t1-${i}`, false, 1, b.matchRequest.id))}
                                                        {Array.from({ length: team1Empty }).map((_, i) =>
                                                            renderAddableSlot(null, `t1-empty-${i}`, isOpen, 1, b.matchRequest.id)
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="w-px h-14 bg-zinc-600 flex-shrink-0 mt-5" />
                                                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                                                    <span className="text-slate-500 text-xs font-semibold">Ομάδα Β</span>
                                                    <div className="flex items-center gap-3">
                                                        {team2Players.map((p, i) => renderAddableSlot(p, p.id ?? `t2-${i}`, false, 2, b.matchRequest.id))}
                                                        {Array.from({ length: team2Empty }).map((_, i) =>
                                                            renderAddableSlot(null, `t2-empty-${i}`, isOpen, 2, b.matchRequest.id)
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    }

                                    return (
                                        <div className="mt-2 pt-2 border-t border-zinc-800">
                                            {b.matchRequest.isFriendlyMatchRequest && (
                                                <p className="text-brand-accent text-xs font-semibold mb-1">
                                                    Ζητείται ολόκληρη αντίπαλη ομάδα (φιλίκο)
                                                </p>
                                            )}
                                            <p className="text-brand-accent text-sm font-semibold">
                                                {b.matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${b.matchRequest.playersNeeded - b.matchRequest.participants.length} παίκτες`}
                                            </p>
                                            <p className="text-slate-500 text-xs mb-1">
                                                {b.matchRequest.participants.length + 1}/{b.matchRequest.playersNeeded + 1} θέσεις γεμάτες
                                            </p>

                                            {slotsSection}

                                            {isOpen && activeSlot[b.matchRequest.id] !== undefined && (
                                                <div className="flex gap-2 mt-3 items-center bg-zinc-800/50 p-2 rounded">
                                                    <span className="text-slate-400 text-xs whitespace-nowrap">
                                                        {activeSlot[b.matchRequest.id] === 1 ? 'Ομάδα Α:' : activeSlot[b.matchRequest.id] === 2 ? 'Ομάδα Β:' : 'Παίκτης:'}
                                                    </span>
                                                    <select
                                                        value={selectedPlayer[b.matchRequest.id] || ''}
                                                        onChange={(e) => setSelectedPlayer({...selectedPlayer, [b.matchRequest.id]: e.target.value})}
                                                        className="flex-1 p-1.5 rounded bg-zinc-800 text-white text-sm cursor-pointer"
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
                                })()}
                            </div>

                            {!isPastBooking && b.status === 'CONFIRMED' && (
                                <button
                                    onClick = {() => handleCancel(b.id)}
                                    className = "bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm cursor-pointer"
                                >
                                    Ακύρωση
                                </button>
                            )}
                            {isPastBooking && b.status === 'CANCELLED' && (
                                <button
                                    onClick = {() => handleDelete(b.id)}
                                    className = "bg-red-600 hover:bg-red-700 text-white p-2 rounded cursor-pointer"
                                    title = "Διαγραφή"
                                >
                                    <Trash2 size = {16} />
                                </button>
                            )}
                        </div>
                    )    
                })}
            </div>

            {visibleBookings.length === 0 && !error && (
                <p className="text-slate-400">
                    {hasActiveFilters
                        ? 'Δεν βρέθηκαν κρατήσεις που να ταιριάζουν με τα φίλτρα'
                        : (isHistoryTab ? 'Δεν υπάρχουν παλαιότερες κρατήσεις.' : 'Δεν υπάρχουν  κρατήσεις σε αυτή τη κατηγορία.')}
                </p>
            )}
        </div>
    )
}

export default MyCourtBookingsPage