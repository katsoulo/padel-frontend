import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2 } from "lucide-react";

function MyBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [joinedMatches, setJoinedMatches] = useState([])
    const [loading, setLoading] = useState (true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))
    const [showPast, setShowPast] = useState(false)
    const navigate = useNavigate()

    const loadBookings = () => {
        setLoading(true)
        Promise.all([
            apiClient.get('/bookings/list'),
            apiClient.get('/matches/my-joined'),
        ])
            .then(([bookingsRes, joinedRes]) => {
                //Πιο πρόσφατες πρωτα
                const mine = bookingsRes.data.filter((b) => b.playerId === user.id)
                setBookings(mine)
                setJoinedMatches(joinedRes.data)
            })
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση των κρατήσεων'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadBookings()
    }, [])

    const handleCancel = async (bookingId) => {
        if (!window.confirm('Σίγουρα θέλεις να ακυρώσεις αυτη τη κράτηση;')) return
        try {
            await apiClient.patch(`/bookings/${bookingId}/cancel-my-booking`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα την ακύρωση')
        }
    }

    const handleLeave = async (matchRequestId) => {
        if (!window.confirm('Σίγουρα θέλεις να αποχωρήσεις από αυτό το ματς;')) return
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/leave`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αποχώρηση')
        }
    }

    const handleDelete = async (bookingId) => {
    if (!window.confirm('Σίγουρα θέλεις να διαγράψεις οριστικά αυτή την κράτηση από το ιστορικό;')) return
    try {
        await apiClient.delete(`/bookings/${bookingId}/my-booking`)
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

    const statusLabel = {CONFIRMED: 'Επιβεβαιωμένη', CANCELLED: 'Ακυρωμένη'}
    const statusColor = {CONFIRMED: 'text-brand-accent', CANCELLED: 'text-red-400'}

    //Σημερα η Αυριο αλλιως πληρη ημερομηνια για κααλυτερη σαφηνεια
    const formatRelative = (iso) => {
        const date = new Date(iso)
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        const tommorow = new Date(now)
        tommorow.setDate(now.getDate() + 1)
        const isTommorow = date.toDateString() === tommorow.toDateString()
        
        const time = date.toLocaleString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false})
        if (isToday) return `Σήμερα, ${time}`
        if (isTommorow) return `Aύριο, ${time}`
        return formatDateTime(iso)
    }

    if (loading) return <p className = "text-slate-400 p-8">Φορτωση...</p>

    //Ενοποιουμε τα δυο ειδη σε μια λιστα ταξινομιση πιο κοντινα ματσ πρωατ
    const combined = [
        ...bookings.map((b) => ({
            key: `booking-${b.id}`,
            courtName: b.court?.name,
            startTime: b.startTime,
            endTime: b.endTime,
            status: b.status,
            bookingId: b.id,
            isJoined: false,
            raw: b,
        })),
        ...joinedMatches.map((m) => ({
            key: `joined-${m.id}`,
            courtName: m.court?.name,
            startTime: m.requestedTime,
            endTime: null,
            status: m.status === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED',
            creatorName: m.creator?.fullName,
            isJoined: true,
            matchRequestId: m.id,
            raw: m,
        })),
    ]   
        .filter((item) => item.status !== 'CANCELLED') //Οι ακυρωμενες αφαιρουνται απ την σελιδα οι κρατησεις μου
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))

    const now = new Date()
    
    const getDisplayStatus = (item) => {
        if (item.status === 'CANCELLED') return {label : 'Ακυρωμένη', color: 'text-red-400'}
        //Ελεγχος αν εχει τελειωσει ο αγωνας και παει στο ιστορικο με Label ΟΛΟΚΛΗΡΩΘΗΚΕ
        const isPast = new Date (item.endTime || item.startTime) < now
        if (isPast) return {label: 'Ολοκληρώθηκε', color: 'text-slate-500'}
        return {label: 'Επιβεβαιωμενη', color: 'text-brand-accent'}
    }
    const visibleCombined = showPast
    ? combined.filter((item) => new Date(item.endTime || item.startTime) < now)
    : combined.filter((item) => new Date(item.endTime || item.startTime) >= now)
    
    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Oι Κρατησεις μου</h1>
                <Link to="/dashboard" className = "text-brand-accent">Πίσω στο Dashboard</Link>
            </div>
            <div className="flex gap-2 mb-4">
                <button
                    onClick={() => setShowPast(false)}
                    className={`px-3 py-1.5 rounded text-sm font-semibold ${!showPast ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Επερχόμενες
                </button>
                <button
                    onClick={() => setShowPast(true)}
                    className={`px-3 py-1.5 rounded text-sm font-semibold ${showPast ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 cursor-pointer'}`}
                >
                    Ιστορικό
                </button>
            </div>
            <div className = "space-y-3">
                {visibleCombined.map((item) => (
                    <div 
                        key = {item.key} 
                        onClick = {() => navigate('/booking-detail', {state: {item} })}
                        className = "bg-brand-surface p-4 rounded-lg flex justify-between items-center cursor-pointer hover:bg-zinc-800"
                    >
                        <div>
                            <h2 className = "text-white font-semibold">
                                {item.courtName}
                                {item.isJoined && (
                                    <span className = "ml-2 text-xs bg-zinc-800 text-brand-accent px-2 py-0.5 rounded">
                                        Συμμετέχεις
                                    </span>
                                )}
                            </h2>
                            <p className = "text-slate-400 text-sm">
                                {formatRelative(item.startTime)} 
                                {item.endTime &&  ` - ${new Date(item.endTime).toLocaleString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false })}`}
                            </p>
                            {item.isJoined && (
                                <p className = "text-slate-500 text-xs">Δημιουργός: {item.creatorName}</p>
                            )}
                            
                            <p className={`text-sm ${getDisplayStatus(item).color}`}> {getDisplayStatus(item).label}</p>
                        </div>
                        {!showPast && !item.isJoined && item.status == 'CONFIRMED' && (
                            <button
                                onClick = {(e) => {e.stopPropagation(); handleCancel(item.bookingId)}}
                                className = "bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm cursor-pointer"
                            >
                                Ακύρωση
                            </button>    
                        )}
                        {!showPast && item.isJoined && item.status === 'CONFIRMED' && (
                            <button
                                onClick = {(e) =>{e.stopPropagation(); handleLeave(item.matchRequestId)}}
                                className = "bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm"
                            >
                                Αποχώρηση
                            </button>
                        )}
                        {showPast && !item.isJoined && (
                            <button
                                onClick = {(e) =>{ e.stopPropagation(); handleDelete(item.bookingId)}}
                                className = "bg-red-600 hover:bg-red-700 text-white p-2 rounded cursor-pointer"
                                title = "Διαγραφή"
                            >
                                <Trash2 size = {16} />
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {visibleCombined.length === 0 && !error && (
                <p className = "text-slate-400"> Δεν έχεις καμία κρατηση ακόμα.</p>
            )}
        </div>
    )
}

export default MyBookingsPage