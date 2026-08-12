import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { CheckCheck, ChevronRight } from "lucide-react";

function NotificationsPage() {
    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('ALL')

    useEffect (() => {
        apiClient
            .get('/notifications')
            .then((res) => setNotifications(res.data))
            .catch(() => setError('Δεν ήταν δυνατη η φόρτωση ειδοποιήσεων'))
            .finally(() => setLoading(false))
    }, [])

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Νεα μορφη ειδοποιησεω πιο ευκολη στο διαβασμα(καινουργιες: Σημερα 14.30, χθες 10¨30, πληρης ημερομηνια αν ειναι παλιοτερο)
    const formatRelative = (iso) => {
        const date = new Date(iso)
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        const yesterday = new Date(now)
        yesterday.setDate(now.getDate() - 1 )
        const isYesterday = date.toDateString() === yesterday.toDateString()

        const time = date.toLocaleString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false})
        if (isToday) return `Σήμερα, ${time}`
        if (isYesterday) return `Χθες, ${time}`
        return formatDateTime(iso)
    }

    //Μεταφραζει τον τυπο γηπεδου σε ελληνικα για εμφανιση
    const formatCourtType = (type) => {
        if (type === 'TENNIS') return 'Tennis'
        if (type === 'PADEL') return 'Padel'
        return '5x5'
    }
    
    //Κλικ σε ειδοποιηση με booking παει στη σελιδα λεπτομερειων
    const handleClick = (n) => {
        if (!n.isRead) {
            apiClient
                .patch(`/notifications/${n.id}/read`)
                .catch(() => {})
            setNotifications((prev) =>
                prev.map((x) => (x.id === n.id ? {...x, isRead: true} : x))
            )
        }
        if (!n.booking) return 
        const item = {
            courtName: n.booking.court?.name,
            startTime: n.booking.startTime,
            endTime: n.booking.endTime,
            isJoined: false,
            raw: n.booking,
        }
        navigate('/booking-detail', {state : {item} })
    }


    //Φιλτραρει τις ειδοποιησεις αναλογα με το tab
    const filteredNotifications = notifications.filter((n) => {
        if (activeTab === 'ALL') return true
        const type = n.booking?.court?.type
        if (activeTab === 'FLEX') return type && type && type !== 'TENNIS' && type !== 'PADEL'
        return type === activeTab
    })

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-start mb-2">
                <h1 className = "text-3xl font-bold text-white">Ειδοποιήσεις</h1>
                <Link to = "/dashboard" className = "text-brand-accent"> Πίσω στο Dashboard</Link>
            </div>

            {notifications.some((n) => !n.isRead) && (
                <div className = "flex justify-end mb-4">
                    <button
                        onClick={() => {
                            apiClient.patch('/notifications/read-all').catch(() => {})
                            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                        }}
                        className="text-sm text-slate-400 hover:text-brand-accent cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                        <CheckCheck size={16} />
                        Μαρκάρισε όλα ως διαβασμένα
                    </button>
                </div>
            )}

            <div className = "mb-6">
                <button
                    onClick = {() => setActiveTab('ALL')}
                    className = {`px-6 py-1.5 rounded text-sm font-semibold cursor-pointer mb-2 ${
                        activeTab === 'ALL'
                            ? ' bg-brand-accent text-black'
                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                    }`}
                >
                    Όλες οι Ειδοποιήσεις
                </button>
                <div className = "flex gap-2">
                    {[
                        {key: 'PADEL', label:'Padel'},
                        {key: 'TENNIS', label: 'Tennis'},
                        {key: 'FLEX', label: '5x5'},
                    ].map((tab) => (
                        <button
                            key = {tab.key}
                            onClick = {() => setActiveTab(tab.key)}
                            className = {`px-3 py-1.5 rounded text-sm font-semibold cursor-pointer ${
                                activeTab === tab.key
                                    ? 'bg-brand-accent text-black'
                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error} </p>}

            <div className = "space-y-3">
                {filteredNotifications.map((n) => {
                    const isClickable = Boolean (n.booking)
                    return (
                        <div
                            key = {n.id}
                            onClick ={() => handleClick(n)}
                            className = {`bg-brand-surface p-4 rounded-lg border-l-4 transition-colors ${
                                n.isRead ? 'border-zinc-700' : 'border-brand-accent'
                            } ${ isClickable ? 'cursor-pointer hover:bg-zinc-800' : ''}`}
                        >
                            <div className = "flex justify-between items-start gap-4">
                                <div className = "flex-1">
                                    {n.booking?.court?.type && (
                                        <span className = "inline-block bg-zinc-800 text-brand-accent text-xs px-2 py-0.5 rounded mb-1">
                                            {formatCourtType(n.booking.court.type)}
                                        </span>
                                    )}
                                    <p className = {`text-sm leading-relaxed ${n.isRead ? 'text-slate-400' : 'text-white'}`}>
                                        {!n.isRead && (
                                            <span className = "inline-block w-2 h-2 rounded-full bg-brand-accent mr-2 align-middle" />
                                        )}
                                        {n.message}    
                                    </p>
                                </div>
                                {isClickable && (
                                    <ChevronRight size = {20} className = "text-brand-accent flex-shrink-0" />
                                )}
                            </div>
                            <div className = "flex justify-between items-center mt-2">
                                <p className = "text-slate-500 text-xs">{formatRelative(n.createdAt)}</p>
                                {isClickable && (
                                    <p className = "text-brand-accent text-xs">Δες λεπτομέριες</p>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>

            {filteredNotifications.length === 0 && !error && (
                <p className = "text-slate-400">Δεν υπάρχουν ειδοποιήσεις</p>
            )}
        </div>
    )
}

export default NotificationsPage