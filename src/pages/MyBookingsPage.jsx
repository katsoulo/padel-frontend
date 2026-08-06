import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function MyBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState (true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))

    const loadBookings = () => {
        setLoading(true)
        apiClient
            .get('/bookings/list')
            .then((res) => {
                const mine = res.data.filter((b) => b.playerId === user.id)
                //Πιο πρόσφατες πρωτα
                mine.sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
                setBookings(mine)
            })
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση των κρατήσεων'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadBookings()
    }, [])

    const hanldeCancel = async (bookingId) => {
        if (!window.confirm('Σίγουρα θέλεις να ακυρώσεις αυτη τη κράτηση;')) return
        try {
            await apiClient.patch(`/bookings/${bookingId}/cancel-my-booking`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα την ακύρωση')
        }
    }

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    const statusLabel = {CONFIRMED: 'Επιβεβαιωμένη', CANCELLED: 'Ακυρωμένη'}
    const statusColor = {CONFIRMED: 'text-brand-accent', CANCELLED: 'text-red-400'}

    if (loading) return <p className = "text-slate-400 p-8">Φορτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Oι Κρατησεις μου</h1>
                <Link to="/dashboard" className = "text-brand-accent">Πίσω στο Dashboard</Link>
            </div>    
            <div className = "space-y-3">
                {bookings.map((b) => (
                    <div key={b.id} className = "bg-brand-surface p-4 rounded-lg flex justify-between items-center">
                        <div>
                            <h2 className = "tex-white font-semibold">{b.court?.name}</h2>
                            <p className = "text-slate-400 text-sm">
                                {formatDateTime(b.startTime)} - {formatDateTime(b.endTime)}
                            </p>
                           <p className = {`text-sm ${statusColor[b.status]}`}> {statusLabel[b.status] || b.status}</p>
                        </div>
                        {b.status == 'CONFIRMED' && (
                            <button
                                onClick = {() => hanldeCancel(b.id)}
                                className = "bg-red-600 hover:bg-red-700 tex-white px-3 py-1.5 rounded text-sm"
                            >
                                Ακύρωση
                            </button>    
                        )}
                    </div>
                ))}
            </div>

            {bookings.length === 0 && !error && (
                <p className = "text-slate-400"> Δεν έχεις καμία κρατηση ακόμα.</p>
            )}
        </div>
    )
}

export default MyBookingsPage