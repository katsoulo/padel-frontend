import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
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

    //Σταθερα χρωματα avatar με βαση το ονομα ωστε καθε παικτης να εχει παντα το ιδιο χρωμα
    const avatarColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500']
    const getAvatarColor = (name) => {
        if (!name) return 'bg-zinc-600'
        const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
        return avatarColors[sum % avatarColors.length]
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

                    //Ολες οι "θεσεις" με τη σειρα: δημιουργος, μετα οσοι εχουν μπει, μετα τα κενα slots
                    const filledPlayers = [req.creator, ...req.participants.map((p) => p.user)].filter(Boolean)
                    const emptySlotsCount = Math.max(totalSpots - filledPlayers.length, 0)

                    return (
                       <div key={req.id} className="bg-brand-surface p-5 rounded-lg">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h2 className="text-white text-lg font-semibold">{req.court.name}</h2>
                                    <p className="text-slate-400 text-sm">{req.court.type} — 
                                        {formatRelative(req.requestedTime)}  - {getEndTime(req.requestedTime, req.durationMinutes)}
                                    </p>
                                </div>
                                <span className="text-brand-accent font-bold text-sm whitespace-nowrap">
                                    {spotsLeft > 0 ? `Χρειάζονται ${spotsLeft} ακόμα` : 'Γεμάτο'}
                                </span>
                            </div>

                            {/* Κυκλοι παικτων - γεματες θεσεις με αρχικα, κενες θεσεις με "+" */}
                            <div className="flex items-center gap-4 mb-4 overflow-x-auto">
                                {filledPlayers.map((p, i) => (
                                    <div key={p.id ?? i} className="flex flex-col items-center gap-1 flex-shrink-0">
                                        {p.id ? (
                                            <Link to={`/players/${p.id}`}>
                                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(p.fullName)}`}>
                                                    {getInitials(p.fullName)}
                                                </div>
                                            </Link>
                                        ) : (
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(p.fullName)}`}>
                                                {getInitials(p.fullName)}
                                            </div>
                                        )}
                                        <span className="text-slate-300 text-xs truncate max-w-[64px]">{p.fullName?.split(' ')[0] || '-'}</span>
                                    </div>
                                ))}

                                {Array.from({ length: emptySlotsCount }).map((_, i) => (
                                    <div key={`empty-${i}`} className="flex flex-col items-center gap-1 flex-shrink-0">
                                        <div className="w-12 h-12 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center text-zinc-500">
                                            <Plus size={20} />
                                        </div>
                                        <span className="text-slate-500 text-xs">Ελεύθερη</span>
                                    </div>
                                ))}
                            </div>

                            {isCreator && (
                                <p className="text-slate-500 text-sm mb-2">Το δικό σου αίτημα</p>
                            )}
                            {alreadyJoined && !isCreator && (
                                <p className="text-brand-accent text-sm mb-2">Εχεις ηδη μπει</p>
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
                <p className="text-slate-400">Δεν υπαρχουν αυτή τη στιγμη ανοιχτά αιτηματα.</p>
            )}
        </div>
    )
}

export default OpenMatchesPage