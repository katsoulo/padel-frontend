import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";

function NotificationsPage() {
    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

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

    //Κλικ σε ειδοποισηση με booking παει στη σελιδα λεπτομερειων
    const handleClick = (n) => {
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

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Ειδοποιήσεις</h1>
                <Link to = "/dashboard" className = "text-brand-accent"> Πίσω στο Dashbaord</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error} </p>}

            <div className = "space-y-3">
                {notifications.map((n) => {
                    const isClickable = Boolean (n.booking)
                    return (
                        <div
                            key = {n.id}
                            onClick ={() => handleClick(n)}
                            className = {`bg-brand-surface p-4 rounded-lg border-l-4 border-brand-accent transition-colors ${ isClickable ? 'cursor-pointer hover:bg-zinc-800' : ''}`}
                        >
                            <div className = "flex justify-between items-start gap-4">
                                <p className = "text-white text-sm leading-relaxed flex-1">{n.message}</p>
                                {isClickable && (
                                    <span className = "text-brand-accent text-lg leading-none flex-shrink-0">›</span>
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

            {notifications.length === 0 && !error && (
                <p className = "text-slate-400">Δεν υπάρχουν ειδοποιήσεις</p>
            )}
        </div>
    )
}

export default NotificationsPage