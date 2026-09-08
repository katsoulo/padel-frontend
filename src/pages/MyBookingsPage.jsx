import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2, ChevronLeft, ChevronRight, Calendar, Clock, Users, LogOut, X, CalendarX2 } from "lucide-react";
import logo from "../assets/elev8-logo.png";


const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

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
            endTime: m.booking?.endTime ?? null,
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
        <div className = "min-h-screen bg-brand-bg">
            {/*Hero image*/}
            <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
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
                            <img src={logo} alt="elev8" className="-ml-3 sm:ml-0 h-20 sm:h-20 md:h-30 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <button
                            onClick = {() => navigate(-1)}
                            className = "flex items-center gap-1 text-xs sm:text-sm text-white/90 hover:text-brand-accent transition-colors bg-black/30 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                        >
                            <ChevronLeft size = {14} />
                            Πίσω 
                        </button>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-10 sm:pt-0">
                        <h1 className="text-xl sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                            Oι Κρατήσεις μου
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-base mt-2 drop-shadow-md px-4">
                            Διαχειρίσου τις κρατήσεις και τα ματς στα οποία συμμετέχεις
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-16">

                {/*Kαρτελες Επερχομενες και Ιστορικο*/}
                <div className = "relative z-10 inline-flex p-1 rounded-lg bg-brand-surface border border-white/5 mb-6 shadow-md shadow-black/20 ring-1 ring-brand-accent/10">
                    <button
                        onClick={() => setShowPast(false)}
                        className={`px-4 sm:px-5 py-2 rounded-md text-sm sm:text-base font-semibold transition-colors cursor-pointer ${!showPast ? 'bg-brand-accent text-black' : 'text-slate-400 hover:text-white'}`}
                    >
                        Επερχόμενες
                    </button>
                    <button
                        onClick={() => setShowPast(true)}
                        className={`px-4 sm:p-5 py-2 rounded-md text-sm sm:text-base font-semibold transition-colors cursor-pointer ${showPast ? 'bg-brand-accent text-black' : 'text-slate-400 hover:text-white '}`}
                    >
                        Ιστορικό
                    </button>
                </div>

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 sm:text-base">
                        {error}
                    </div>
                )}

                {/* Loading skeleton */}
                {loading && (
                    <div className = "space-y-3">
                        {[0, 1, 2].map((i) => (
                            <div key = {i} className = "bg-brand-surface rounded-xl p-4 border border-white/5 animate-pulse">
                                <div className = "h-4 w-32 bg-white/10 rounded mb-3" />
                                <div className = "h-3 w-48 bg-white/10 rounded mb-2" />
                                <div className = "h-3 w-24 bg-white/10 rounded " />
                            </div>
                        ))}
                    </div>
                )}

              {!loading && (
              <div className = "space-y-3">
                {visibleCombined.map((item) => {
                    const status = getDisplayStatus(item)
                    return (
                        <div 
                            key = {item.key} 
                            onClick = {() => navigate('/booking-detail', {state: {item} })}
                            className = "group relative bg-brand-surface rounded-xl border border-white/5 overflow-hidden cursor-pointer transition-all hover:border-brand-accent/30 hover:bg-zinc-800/80 hover:shadow-lg hover:shadow-black/20 ring-1 ring-brand-accent/20 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40"
                        >

                            {/* Status accent bar */}
                            <div className = {`absolute left-0 top-0 bottom-0 w-1 ${status.dot}`} />

                            <div className = "p-4 sm:p-5 pl-5 sm:pl-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className = "min-w-0">
                                    <div className = "flex items-center justify-between gap-2 mb-2">
                                        <div className = "flex items-center gap-2 flex-wrap min-w-0">
                                            <h2 className = "text-white text-base sm:text-lg font-semibold leading-tight">
                                                {item.courtName}
                                            </h2>
                                            {item.isJoined && (
                                                <span className = "inline-flex items-center gap-1 text-xs sm:text-sm font-medium bg-brand-accent/10 text-brand-accent px-2.5 py-1 rounded-full border border-brand-accent/20">
                                                    <Users size = {13} />
                                                    Συμμετέχεις
                                                </span>
                                            )}
                                        </div>

                                        {/* Ένδειξη ότι η κάρτα είναι clickable - πλήρες κείμενο σε desktop, μόνο βελάκι σε mobile */}
                                        <span className = "hidden sm:inline-flex items-center gap-0.5 text-brand-accent text-xs opacity-80 group-hover:opacity-100 transition-opacity shrink-0 whitespace-nowrap">
                                            Δες λεπτομέριες
                                            <ChevronRight size = {13} />
                                        </span>
                                        <ChevronRight size = {18} className = "sm:hidden text-brand-accent shrink-0" />
                                    </div>

                                    <div className = "flex items-center gap-1.5 text-slate-400 text-sm sm:text-base mb-1 flex-wrap">
                                        <Calendar size = {15} className = "shrink-0 text-slate-100" />
                                        <span className = "truncate">
                                            {formatRelative(item.startTime).split(', ')[0]} 
                                        </span>
                                    </div>
                                    <div className = "flex items-center gap-1.5 text-slate-400 text-sm sm:text-base mb-1.5">
                                        <Clock size={14} className="shrink-0 text-slate-100" />
                                        <span>
                                            {new Date(item.startTime).toLocaleString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })}
                                            {item.endTime && (
                                                <>-{new Date(item.endTime).toLocaleString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })}</>
                                            )}
                                        </span>
                                    </div>

                                    {item.isJoined && (
                                        <p className = "text-slate-400 text-sm mb-1.5">Δημιουργός: {item.creatorName} </p>                                        
                                    )}

                                    <div className = "flex items-center gap-1.5">
                                        <span className = {`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                                        <p className = {`text-sm sm:text-base font-medium ${status.color}`}>{status.label}</p>
                                    </div>
                                </div>

                                <div className = "shrink-0 w-full sm:w-auto">
                                    {!showPast && !item.isJoined && item.status === 'CONFIRMED' && (
                                        <button
                                            onClick = {(e) => {e.stopPropagation(); handleCancel(item.bookingId)}}
                                            className = "w-full sm:w-auto flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white border border-white/10 hover:border-brand-accent px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors cursor-pointer"
                                        >
                                            <X size={15} />
                                            <span >Ακύρωση</span>
                                        </button>
                                    )}
                                    {!showPast && item.isJoined && item.status === 'CONFIRMED' && (
                                        <button
                                            onClick = {(e) =>{e.stopPropagation(); handleLeave(item.matchRequestId)}}
                                            className = "w-full sm:w-auto flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white border border-white/10 hover:border-brand-accent px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors cursor-pointer"
                                        >
                                            <LogOut size={15} />
                                            <span >Αποχώρηση</span>
                                        </button>
                                    )}
                                    {showPast && !item.isJoined && (
                                        <button
                                            onClick = {(e) =>{ e.stopPropagation(); handleDelete(item.bookingId)}}
                                            className = "w-full sm:w-auto flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-slate-400 hover:text-white border border-transparent hover:border-brand-accent p-2.5 rounded-lg transition-colors cursor-pointer"
                                            title = "Διαγραφή"
                                        >
                                            <Trash2 size = {16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
               })}
            </div>
        )}
        {!loading && visibleCombined.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center text-center py-16 px-4 bg-brand-surface/50 rounded-xl border border-dashed border-white/10">
                        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                            <CalendarX2 size={24} className="text-slate-500" />
                        </div>
                        <p className = "text-slate-300 text-base sm:text-lg font-medium">
                            {showPast ? 'Δεν υπάρχει ιστορικό κρατήσεων' : 'Δεν έχεις καμία κράτηση ακόμα'}
                        </p>
                        {!showPast && (
                            <p className="text-slate-500 text-sm sm:text-base mt-1">
                                Κλείσε γήπεδο ή μπες σε ένα ματς για να το δεις εδώ
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default MyBookingsPage
                            