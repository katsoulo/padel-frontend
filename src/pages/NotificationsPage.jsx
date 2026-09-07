import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import {
    CheckCheck, ChevronRight, ChevronLeft, Bell, UserPlus,
    Users, UserMinus, CalendarX2, CalendarCheck2, CalendarClock,
    Trophy, BellOff, AlertCircle, CalendarDays
} from "lucide-react";
import logo from "../assets/elev8-logo.png";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

// ---- Ομαδοποίηση τύπων ειδοποίησης σε λιγότερα, λογικά groups ----
// Κάθε τύπος κρατάει icon/label δικό του (για το ουδέτερο badge στην κάρτα)
// αλλά ανήκει σε ένα από τα παρακάτω GROUPS, που είναι αυτό που εμφανίζεται στα tabs.
const NOTIFICATION_TYPES = {
    JOIN_REQUEST: {
        label: 'Αιτήματα Παικτών', icon: UserPlus,
        needsAttention: true, group: 'ACTION',
    },
    ATTENDANCE_CONFIRM_REQUEST: {
        label: 'Επιβεβαίωση Παρουσίας', icon: CalendarClock,
        needsAttention: true, group: 'ACTION',
    },
    BOOKING_CONFIRMED: {
        label: 'Επιβεβαιώσεις', icon: CalendarCheck2, group: 'BOOKINGS',
    },
    BOOKING_CANCELLED: {
        label: 'Ακυρώσεις', icon: CalendarX2, group: 'BOOKINGS',
    },
    BOOKING_REMINDER: {
        label: 'Υπενθυμίσεις', icon: CalendarClock, group: 'BOOKINGS',
    },
    PLAYER_JOINED: {
        label: 'Συμμετοχές', icon: Users, group: 'PLAYERS',
    },
    PLAYER_LEFT: {
        label: 'Αποχωρήσεις', icon: UserMinus, group: 'PLAYERS',
    },
    ATTENDANCE_CONFIRMED: {
        label: 'Επιβεβαιώσεις Παρουσίας', icon: CalendarCheck2,
        needsAttention: true, group: 'PLAYERS',
    },
    ATTENDANCE_DECLINED: {
        label: 'Δηλώσεις Απουσίας', icon: CalendarX2,
        needsAttention: true, group: 'PLAYERS',
    },
    LEAGUE_MATCH_SCHEDULED: {
        label: 'Πρωτάθλημα', icon: Trophy, group: 'LEAGUE',
    },
    GENERAL: {
        label: 'Γενικά', icon: Bell, group: 'GENERAL',
    },
}
const DEFAULT_TYPE = NOTIFICATION_TYPES.GENERAL
const getTypeMeta = (type) => NOTIFICATION_TYPES[type] || DEFAULT_TYPE

// Meta για τα ίδια τα groups (αυτό εμφανίζεται στα tabs φιλτραρίσματος)
const GROUPS = {
    ACTION: { label: 'Εκκρεμότητες', icon: AlertCircle },
    BOOKINGS: { label: 'Κρατήσεις', icon: CalendarDays },
    PLAYERS: { label: 'Παίκτες', icon: Users },
    LEAGUE: { label: 'Πρωτάθλημα', icon: Trophy },
    GENERAL: { label: 'Γενικά', icon: Bell },
}
const GROUP_ORDER = ['ACTION', 'BOOKINGS', 'PLAYERS', 'LEAGUE', 'GENERAL']
const getGroupOfType = (type) => getTypeMeta(type).group || 'GENERAL'

function NotificationsPage() {
    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('ALL') // 'ALL' ή ένα από τα GROUP_ORDER

    useEffect(() => {
        apiClient
            .get('/notifications')
            .then((res) => setNotifications(res.data))
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση ειδοποιήσεων'))
            .finally(() => setLoading(false))
    }, [])

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    const formatRelative = (iso) => {
        const date = new Date(iso)
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        const yesterday = new Date(now)
        yesterday.setDate(now.getDate() - 1)
        const isYesterday = date.toDateString() === yesterday.toDateString()

        const time = date.toLocaleString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
        if (isToday) return `Σήμερα, ${time}`
        if (isYesterday) return `Χθες, ${time}`
        return formatDateTime(iso)
    }

    // Ετικέτα ενότητας ημερομηνίας (Σήμερα / Χθες / Παλιότερα) για τα date headers στη λίστα
    const getDateSectionLabel = (iso) => {
        const date = new Date(iso)
        const now = new Date()
        const isToday = date.toDateString() === now.toDateString()
        const yesterday = new Date(now)
        yesterday.setDate(now.getDate() - 1)
        const isYesterday = date.toDateString() === yesterday.toDateString()

        if (isToday) return 'Σήμερα'
        if (isYesterday) return 'Χθες'
        return 'Παλιότερα'
    }

    const handleClick = (n) => {
        if (!n.isRead) {
            apiClient.patch(`/notifications/${n.id}/read`).catch(() => {})
            setNotifications((prev) =>
                prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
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
        navigate('/booking-detail', { state: { item } })
    }

    // Μόνο τα groups που όντως έχουν έστω μία ειδοποίηση, με τη σειρά του GROUP_ORDER
    const presentGroups = GROUP_ORDER.filter((group) =>
        notifications.some((n) => getGroupOfType(n.type) === group)
    )

    const filteredNotifications = notifications.filter((n) => {
        if (activeTab === 'ALL') return true
        return getGroupOfType(n.type) === activeTab
    })

    // Ταξινόμηση κατά ημερομηνία (πιο πρόσφατα πρώτα) ώστε τα date headers να βγαίνουν σωστά
    const sortedNotifications = [...filteredNotifications].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    )

    const unreadCount = notifications.filter((n) => !n.isRead).length

    if (loading) return <p className="text-slate-400 p-8">Φόρτωση...</p>

    // Χτίζουμε τη λίστα με ενδιάμεσα date headers, όποτε αλλάζει η ενότητα ημερομηνίας
    let lastDateSection = null

    return (
        <div className="min-h-screen bg-brand-bg">
            {/* Πάνω εικόνα (hero) με τίτλο σελίδας */}
            <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
                <img src={HERO_IMAGE} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-6 md:p-8">
                    <div className="absolute top-1 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-3 sm:ml-0 h-20 sm:h-20 md:h-30 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <button
                            onClick={() => navigate(-1)}
                            className="flex items-center gap-1 text-xs sm:text-sm text-white/90 hover:text-brand-accent transition-colors bg-black/30 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap cursor-pointer"
                        >
                            <ChevronLeft size={14} />
                            Πίσω
                        </button>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-10 sm:pt-0">
                        <h1 className="flex items-center justify-center gap-2 sm:gap-3 text-xl sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                            <Bell className="hidden sm:block text-brand-accent shrink-0 w-7 h-7 md:w-8 md:h-8" />
                            <span>Ειδοποιήσεις</span>
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-base mt-2 drop-shadow-md px-4">
                            Ό,τι χρειάζεται την προσοχή σου, σε ένα μέρος
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-16">

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 sm:text-base">
                        {error}
                    </div>
                )}

                {/* Γραμμή με πλήθος μη αναγνωσμένων + κουμπί μαρκαρίσματος όλων ως διαβασμένα */}
                {unreadCount > 0 && (
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-4">
                        <p className="text-slate-400 text-sm">
                            <span className="text-brand-accent font-semibold">{unreadCount}</span> μη αναγνωσμένες
                        </p>
                        <button
                            onClick={() => {
                                apiClient.patch('/notifications/read-all').catch(() => {})
                                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                            }}
                            className="text-sm text-slate-400 hover:text-brand-accent cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap transition-colors self-start sm:self-auto       "
                        >
                            <CheckCheck size={16} />
                            Μαρκάρισε όλα ως διαβασμένα
                        </button>
                    </div>
                )}

                {/* Φίλτρα κατά GROUP (όχι πλέον κατά raw type) */}
                <div className="flex gap-2 mb-6 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <button
                        onClick={() => setActiveTab('ALL')}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
                            activeTab === 'ALL' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                        }`}
                    >
                        Όλες ({notifications.length})
                    </button>
                    {presentGroups.map((group) => {
                        // Το count υπολογίζεται πάνω στο ΣΥΝΟΛΟ των notifications (όχι στα ήδη φιλτραρισμένα),
                        // ώστε ο αριθμός δίπλα σε κάθε tab να μένει σταθερός ανεξάρτητα ποιο tab είναι ενεργό
                        const meta = GROUPS[group]
                        const Icon = meta.icon
                        const count = notifications.filter((n) => getGroupOfType(n.type) === group).length
                        return (
                            <button
                                key={group}
                                onClick={() => setActiveTab(group)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
                                    activeTab === group ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                <Icon size={15} />
                                {meta.label} ({count})
                            </button>
                        )
                    })}
                </div>

                {/* Σκελετός φόρτωσης (skeleton) όσο περιμένουμε την απάντηση του API */}
                {loading && (
                    <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="bg-brand-surface rounded-xl p-4 border border-white/5 animate-pulse">
                                <div className="h-4 w-32 bg-white/10 rounded mb-3" />
                                <div className="h-3 w-48 bg-white/10 rounded mb-2" />
                                <div className="h-3 w-24 bg-white/10 rounded" />
                            </div>
                        ))}
                    </div>
                )}

                {!loading && (
                    <div className="space-y-3">
                        {sortedNotifications.map((n) => {
                            const isClickable = Boolean(n.booking)
                            const meta = getTypeMeta(n.type)
                            const Icon = meta.icon

                            // Αν αλλάζει η ενότητα ημερομηνίας σε σχέση με την προηγούμενη κάρτα, βάζουμε header
                            const sectionLabel = getDateSectionLabel(n.createdAt)
                            const showHeader = sectionLabel !== lastDateSection
                            lastDateSection = sectionLabel

                            return (
                                // Το wrapper div εδώ χρειάζεται για να χωράει το προαιρετικό date header πάνω από κάθε κάρτα
                                <div key={n.id}>
                                    {showHeader && (
                                        <p className="text-slate-500 text-xs font-semibold uppercase tracking-wide mb-2 mt-4 first:mt-0">
                                            {sectionLabel}
                                        </p>
                                    )}
                                    <div
                                        onClick={() => handleClick(n)}
                                        className={`group relative bg-brand-surface rounded-xl border border-white/5 overflow-hidden transition-all ring-1 ring-white/5 ${
                                            isClickable ? 'cursor-pointer hover:border-brand-accent/30 hover:bg-zinc-800/80 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40' : ''
                                        }`}
                                    >
                                        {/* Unread accent bar - πάντα brand accent, δεν διαφοροποιείται ανά τύπο */}
                                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${n.isRead ? 'bg-transparent' : 'bg-brand-accent'}`} />

                                        <div className="p-4 sm:p-5 pl-5 sm:pl-6 flex items-start gap-4">
                                            {/* Ουδέτερο icon badge για όλους τους τύπους */}
                                            <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center border ${
                                                meta.needsAttention
                                                    ? 'bg-brand-accent/10 border-brand-accent/20'
                                                    : 'bg-zinc-800 border-white/10'
                                            }`}>
                                                <Icon size={18} className={meta.needsAttention ? 'text-brand-accent' : 'text-slate-400'} />
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                                                        {meta.label}
                                                    </span>
                                                    {!n.isRead && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                                                    )}
                                                </div>
                                                <p className={`text-sm sm:text-base leading-relaxed ${n.isRead ? 'text-slate-400' : 'text-white'}`}>
                                                    {n.message}
                                                </p>
                                                <div className="flex justify-between items-center mt-2">
                                                    <p className="text-slate-500 text-xs">{formatRelative(n.createdAt)}</p>
                                                    {isClickable && (
                                                        <p className="text-brand-accent text-xs inline-flex items-center gap-0.5">
                                                            Δες λεπτομέρειες
                                                            <ChevronRight size={13} />
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}

                {!loading && filteredNotifications.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center text-center py-16 px-4 bg-brand-surface/50 rounded-xl border border-dashed border-white/10">
                        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                            <BellOff size={24} className="text-slate-500" />
                        </div>
                        <p className="text-slate-300 text-base sm:text-lg font-medium">
                            Δεν υπάρχουν ειδοποιήσεις
                        </p>
                        <p className="text-slate-500 text-sm sm:text-base mt-1">
                            Θα ενημερωθείς εδώ μόλις υπάρξει κάτι νέο
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default NotificationsPage
