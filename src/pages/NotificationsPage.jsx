import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function NotificationsPage() {
    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect (() => {
        apiClient
            .get('/notifications')
            .then((res) => {
                const sorted = [...res.data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                setNotifications(sorted)
            })
            .catch(() => setError('Δεν ήταν δυνατη η φόρτωση ειδοποιήσεων'))
            .finally(() => setLoading(false))
    }, [])

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold tex-white">Ειδοποιήσεις</h1>
                <Link to = "/dashboard" className = "text-brand-accent"> Πίσω στο Dashbaord</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error} </p>}

            <div className = "space-y-3">
                {notifications.map((n) => (
                    <div key={n.id} className = "bg-brand-surface p-4 rounded-lg">
                        <p className = "text-white"> {n.message} </p>
                        <p className = "text-slate-500 text-xs mt-1"> {formatDateTime(n.createdAt)}</p>
                    </div>
                ))}
            </div>

            {notifications.length === 0 && !error && (
                <p className = "text-slate-400">Δεν υπάρχουν ειδοποιήσεις</p>
            )}
        </div>
    )
}

export default NotificationsPage