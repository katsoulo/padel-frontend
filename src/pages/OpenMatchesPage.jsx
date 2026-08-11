import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function OpenMatchesPage() {
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))

    const loadRequests = () => {
        setLoading(true)
        apiClient
            .get('/matches/open')
            .then((res) => {
                console.log(JSON.stringify(res.data[0], null, 2))
                const now = new Date()
                const upcoming = res.data.filter((r) => new Date(r.requestedTime) >= now)
                setRequests(upcoming)
            })
            .catch(() => setError('Δεν ηταν δυνατή η φόρτωση ανοιχών αιτημάτων'))
            .finally(() => setLoading(false))
    }

    useEffect (() => {
        loadRequests()
    }, [])

    const handleJoin =  async (requestId) => {
        setError('')
        try {
            await apiClient.post(`/matches/open/${requestId}/join`)
            //ξαναφορτωωνουμε τη λιστα,για να φανει η ενημερωμεενη κατασταση των θεσεων
            loadRequests()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα τη συμμετοχη')
        }
    }

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            weekday: 'long',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Υπολογιζει την ωρα που τελειωνει ο αγωνας
    const getEndTime = (startIso, durationMinutes) => {
        const end = new Date(new Date(startIso).getTime() + durationMinutes * 60000)
        return end.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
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

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Ανοιχτές θέσεις</h1>
                <Link to = "/dashboard" className = "text-brand-accent">Πίσω στο Dashboard</Link>
            </div>

            {error && <p className = "text-red-400 mb-4"> {error}</p>}

            <div className = "space-y-4">
                {requests.map((req) => {
                    //Συνολικες θεσεις= δημιουργος + οσοι χρειάζονται
                    const totalSpots = req.playersNeeded + 1
                    const filledSpots = req.participants.length
                    const spotsLeft = totalSpots - filledSpots

                    const isCreator = req.creator?.id === user.id
                    const alreadyJoined = req.participants.some((p) => p.user?.id === user.id)
                    const canJoin = !isCreator && !alreadyJoined && spotsLeft > 0
                    
                    return (
                       <div key={req.id} className="bg-brand-surface p-5 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h2 className="text-white text-lg font-semibold">{req.court.name}</h2>
                                    <p className="text-slate-400 text-sm">{req.court.type} — 
                                        {formatRelative(req.requestedTime)}  - {getEndTime(req.requestedTime, req.durationMinutes)}
                                    </p>
                                    <p className="text-slate-500 text-sm">Δημιουργός: {req.creator?.fullName || 'Άγνωστος'}</p>
                                </div>
                                <span className="text-brand-accent font-bold text-sm whitespace-nowrap">
                                    {spotsLeft > 0 ? `Χρειάζονται ${spotsLeft} ακόμα` : 'Γεμάτο'}
                                </span>
                            </div>

                            <p className="text-slate-500 text-xs mb-1">{filledSpots}/{totalSpots} θέσεις γεμάτες</p>
                            {/* Μπάρα προόδου - πόσες θέσεις έχουν γεμίσει */}
                            <div className="w-full bg-zinc-800 rounded-full h-2 mb-3">
                                <div
                                    className="bg-brand-accent h-2 rounded-full"
                                    style={{ width: `${(filledSpots / totalSpots) * 100}%` }}
                                />
                            </div>

                            <p className="text-slate-400 text-xs mb-3">
                                Παίκτες μέσα: {' '}
                                {req.participants.map((p, i) => (
                                    <span key = {p.id} >
                                        {p.user ? (
                                            <Link to = {`/players/${p.user.id}`} className = "text-brand-accent hover:underline">
                                                {p.user.fullName}
                                            </Link>
                                        ) : '-'}
                                        {i < req.participants.length - 1 && ', '}
                                    </span>
                                ))}
                            </p>

                            {isCreator && (
                                <p className="text-slate-500 text-sm">Το δικό σου αίτημα</p>
                            )}
                            {alreadyJoined && !isCreator && (
                                <p className="text-brand-accent text-sm">Εχεις ηδη μπει</p>
                            )}
                            {canJoin && (
                                <button
                                    onClick={() => handleJoin(req.id)}
                                    className="bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold cursor-pointer"
                                >
                                    Μπες στο ματς
                                </button>
                            )}
                        </div>
                    )
                })}
            </div>

            {requests.length === 0 && !error && (
                <p className="text-slate-400">Δεν υπαρχουν αυτή τη στιγμη ανοιχτ αιτηματα.</p>
            )}
        </div>
    )
}

export default OpenMatchesPage
