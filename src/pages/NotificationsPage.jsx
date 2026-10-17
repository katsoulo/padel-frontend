import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import {
    CheckCheck, ChevronRight, ChevronLeft, Bell, UserPlus,
    Users, UserMinus, CalendarX2, CalendarCheck2, CalendarClock,
    Trophy, BellOff, AlertCircle, CalendarDays,Trash2, X, CheckSquare
} from "lucide-react";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";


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
    const [selectMode, setSelectMode] = useState(false)   // λειτουργία επιλογής
    const [selectedIds, setSelectedIds] = useState([])    // ids επιλεγμένων
    const [deleting, setDeleting] = useState(false)
    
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
        if (selectMode) {
            toggleSelected(n.id)
            return
        }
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

    const exitSelectMode = () => {
        setSelectMode(false)
        setSelectedIds([])
    }

    const toggleSelected = (id) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
    }

    // Επιλογή όλων όσων φαίνονται τώρα (σύμφωνα με το ενεργό tab)
    const toggleSelectAllVisible = () => {
        const visibleIds = filteredNotifications.map((n) => n.id)
        const allSelected = visibleIds.every((id) => selectedIds.includes(id))
        setSelectedIds(allSelected ? [] : visibleIds)
    }

    const handleDeleteSelected = async () => {
        if (selectedIds.length === 0) return
        if (!window.confirm(`Σίγουρα θέλεις να διαγράψεις ${selectedIds.length} ειδοποιήσεις;`)) return
        setDeleting(true)
        setError('')
        try {
            await apiClient.post('/notifications/delete', { ids: selectedIds })
            setNotifications((prev) => prev.filter((n) => !selectedIds.includes(n.id)))
            exitSelectMode()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        } finally {
            setDeleting(false)
        }
    }

    const handleDeleteAll = async () => {
        if (!window.confirm('Σίγουρα θέλεις να διαγράψεις ΟΛΕΣ τις ειδοποιήσεις;')) return
        setDeleting(true)
        setError('')
        try {
            await apiClient.delete('/notifications/all')
            setNotifications([])
            exitSelectMode()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        } finally {
            setDeleting(false)
        }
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

    // Χτίζουμε τη λίστα με ενδιάμεσα date headers, όποτε αλλάζει η ενότητα ημερομηνίας
    let lastDateSection = null

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            {/* Πάνω εικόνα (hero) με τίτλο σελίδας */}
            <PageHero
                title="Ειδοποιήσεις"
                subtitle="Ο,τι χρειάζεται την προσοχή σου, σε ένα μέρος !"
                icon={Bell}
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-16">

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 sm:text-base">
                        {error}
                    </div>
                )}

                {/* Γραμμή με πλήθος μη αναγνωσμένων + κουμπί μαρκαρίσματος όλων ως διαβασμένα */}
                {unreadCount > 0 && (
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mt-4 mb-4">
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

                {/* Μπάρα διαχείρισης: Επιλογή / Διαγραφή όλων, ή ενέργειες επιλογής */}
                {notifications.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4 mt-4">
                        {!selectMode ? (
                            <>
                                <button
                                    onClick={() => setSelectMode(true)}
                                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-brand-accent cursor-pointer transition-colors"
                                >
                                    <CheckSquare size={16} />
                                    Επιλογή
                                </button>
                                <button
                                    onClick={handleDeleteAll}
                                    disabled={deleting}
                                    className="inline-flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 cursor-pointer transition-colors disabled:opacity-50"
                                >
                                    <Trash2 size={16} />
                                    Διαγραφή όλων
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={toggleSelectAllVisible}
                                    className="text-sm text-slate-300 hover:text-brand-accent cursor-pointer transition-colors"
                                >
                                    {filteredNotifications.length > 0 && filteredNotifications.every((n) => selectedIds.includes(n.id))
                                        ? 'Αποεπιλογή όλων'
                                        : 'Επιλογή όλων'}
                                </button>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={handleDeleteSelected}
                                        disabled={selectedIds.length === 0 || deleting}
                                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 hover:text-red-300 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <Trash2 size={16} />
                                        Διαγραφή ({selectedIds.length})
                                    </button>
                                    <button
                                        onClick={exitSelectMode}
                                        className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white cursor-pointer transition-colors"
                                    >
                                        <X size={16} />
                                        Ακύρωση
                                    </button>
                                </div>
                            </>
                        )}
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
                                        }${selectMode && selectedIds.includes(n.id) ? ' border-brand-accent/60 bg-zinc-800/80' : ''
                                        }`}
                                    >
                                        {/* Unread accent bar - πάντα brand accent, δεν διαφοροποιείται ανά τύπο */}
                                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${n.isRead ? 'bg-transparent' : 'bg-brand-accent'}`} />

                                        <div className="p-4 sm:p-5 pl-5 sm:pl-6 flex items-start gap-4">
                                            {selectMode && (
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(n.id)}
                                                    onChange={() => toggleSelected(n.id)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="mt-2.5 w-4 h-4 shrink-0 accent-[#a3e635] cursor-pointer"
                                                />
                                            )}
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
                                                    {isClickable && !selectMode && (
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
