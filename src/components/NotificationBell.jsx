import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChevronRight, AlertCircle, Check, UserPlus, UserX, UserCheck } from "lucide-react";
import apiClient from "../api/client";
import {
    getTypeMeta, getOpenSpots, isActionable, formatDayLabel, formatTime,
    cleanMessage, buildItems, getAttendanceSummary,
} from "../utils/notificationHelpers";

//Μορφοποιηση ωρας σαν στο Dashboard (Σημερα/Χθες/Αυριο/πληρης ημερομηνια)
const formatRelative = (iso) => {
    const date = new Date(iso)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()

    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    const isYesterday = date.toDateString() === yesterday.toDateString()

    const tomorrow = new Date(now)
    tomorrow.setDate(now.getDate() + 1)
    const isTomorrow = date.toDateString() === tomorrow.toDateString()

    const time = date.toLocaleString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
    if (isToday) return `Σήμερα, ${time}`
    if (isYesterday) return `Χθες, ${time}`
    if (isTomorrow) return `Αύριο, ${time}`
    return date.toLocaleString('el-GR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
    })
}

//Καμπανάκι ειδοποιήσεων + dropdown. Κοινό για όλες τις σελίδες (Πίνακας, hero των υπόλοιπων σελίδων)
function NotificationBell() {
    const navigate = useNavigate()
    const [notifOpen, setNotifOpen] = useState(false)
    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [confirmDeclineId, setConfirmDeclineId] = useState(null)  //booking id που περιμένει επιβεβαίωση "Δεν θα έρθω"
    const [respondingId, setRespondingId] = useState(null)            //booking id που στέλνει απάντηση
    const [notifError, setNotifError] = useState('')
    const notifRef = useRef(null)

    //Φέρνει ειδοποιήσεις και badge, και ξαναδοκιμάζει κάθε 60''
    const loadSummary = useCallback(() =>
        apiClient
            .get('/notifications/summary', { skipLoading: true })
            .then(({ data }) => {
                setNotifications(data.recent)
                setUnreadCount(data.unreadCount)
            })
            .catch(() => {}), [])

    useEffect(() => {
        loadSummary()
        const interval = setInterval(loadSummary, 60000)
        //Άλλα σημεία της εφαρμογής (π.χ. το modal υπενθυμίσεων) ειδοποιούν όταν μαρκάρουν ειδοποιήσεις ως διαβασμένες
        const onChanged = () => setTimeout(loadSummary, 400)
        window.addEventListener('notifications:changed', onChanged)
        return () => {
            clearInterval(interval)
            window.removeEventListener('notifications:changed', onChanged)
        }
    }, [loadSummary])

    //Κλείνει το dropdown όταν κάνεις κλικ έξω από αυτό
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) { setNotifOpen(false); setConfirmDeclineId(null); setNotifError('') }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const closeNotif = () => {
        setNotifOpen(false)
        setConfirmDeclineId(null)
        setNotifError('')
    }

    //Μαρκάρει μια λίστα ειδοποιήσεων ως διαβασμένες (τοπικά + στο backend) και μειώνει το badge
    const markManyRead = (ids) => {
        if (ids.length === 0) return
        ids.forEach((id) => apiClient.patch(`/notifications/${id}/read`).catch(() => {}))
        setNotifications((prev) => prev.map((x) => (ids.includes(x.id) ? { ...x, isRead: true } : x)))
        setUnreadCount((c) => Math.max(0, c - ids.length))
    }

    const openBooking = (booking) => {
        const item = {
            courtName: booking.court?.name,
            startTime: booking.startTime,
            endTime: booking.endTime,
            isJoined: false,
            raw: booking,
        }
        navigate('/booking-detail', { state: { item } })
    }

    //Κλικ σε κράτηση: μαρκάρει διαβασμένες ΜΟΝΟ τις δικές της (όχι τις εκκρεμότητες) και ανοίγει την κράτηση
    const handleGroupClick = (group) => {
        markManyRead(group.notifications.filter((x) => !x.isRead && !isActionable(x)).map((x) => x.id))
        closeNotif()
        openBooking(group.booking)
    }

    //Ειδοποίηση χωρίς κράτηση: απλά μαρκάρεται διαβασμένη
    const handleSingleClick = (n) => {
        markManyRead(n.isRead ? [] : [n.id])
        closeNotif()
    }

    //Απάντηση παρουσίας κατευθείαν από το dropdown (ίδιο endpoint με τη σελίδα ειδοποιήσεων)
    const respondAttendance = async (n, status) => {
        setRespondingId(n.booking.id)
        setNotifError('')
        try {
            await apiClient.patch(`/bookings/${n.booking.id}/confirm`, { status }, { skipLoading: true })
            //Μαρκάρουμε όλα τα αιτήματα παρουσίας της ίδιας κράτησης, για να μην ξαναεμφανιστεί εκκρεμότητα
            markManyRead(
                notifications
                    .filter((x) => x.booking?.id === n.booking.id && x.type === 'ATTENDANCE_CONFIRM_REQUEST' && !x.isRead)
                    .map((x) => x.id)
            )
            setConfirmDeclineId(null)
            loadSummary()
        } catch (err) {
            setNotifError(err.response?.data?.message || 'Σφάλμα κατά την αποστολή της απάντησης')
        } finally {
            setRespondingId(null)
        }
    }

    //Τα "Όλα διαβασμένα" δεν αγγίζουν τις εκκρεμότητες παρουσίας (μένουν αδιάβαστες μέχρι να απαντήσει ο παίκτης)
    const handleMarkAllRead = (e) => {
        e.stopPropagation()
        apiClient.patch('/notifications/read-all').then(loadSummary).catch(() => {})
        setNotifications((prev) => prev.map((n) => (n.type === 'ATTENDANCE_CONFIRM_REQUEST' ? n : { ...n, isRead: true })))
        setUnreadCount(notifications.filter((n) => n.type === 'ATTENDANCE_CONFIRM_REQUEST' && !n.isRead).length)
    }

    const bookingTitle = (b) => {
        const start = new Date(b.startTime)
        return `${b.court?.name || 'Κράτηση'} · ${formatDayLabel(start)} ${formatTime(start)}`
    }

    //Όλες οι ειδοποιήσεις ομαδοποιούνται ανά κράτηση (νεότερες πρώτα)
    const allItems = buildItems([...notifications].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))

    //Εκκρεμότητες: κρατήσεις που περιμένουν ενέργεια, με πρώτο το πιο κοντινό ματς (μέχρι 3 στο dropdown)
    const pendingGroups = allItems
        .filter((it) => it.kind === 'group' && it.notifications.some(isActionable))
        .sort((a, b) => new Date(a.booking.startTime) - new Date(b.booking.startTime))

    //Στο "Πρόσφατα" δείχνουμε τις 5 πρώτες κρατήσεις (ή μονές ειδοποιήσεις)
    const recentItems = allItems.slice(0, 5)

    //Περίληψη μιας κράτησης για τη γραμμή του dropdown
    const describeGroup = (g) => {
        const start = new Date(g.booking.startTime)
        const { declinedNames, confirmedNames } = getAttendanceSummary(g.notifications)
        const rest = g.notifications.filter((x) =>
            !isActionable(x) && x.type !== 'ATTENDANCE_CONFIRMED' && x.type !== 'ATTENDANCE_DECLINED'
        )
        const highlight = rest.find((x) => !x.isRead && getTypeMeta(x.type).prominent)
        const counts = new Map()
        rest.forEach((x) => counts.set(x.type, (counts.get(x.type) || 0) + 1))
        const labels = [...counts].map(([type, count]) => `${getTypeMeta(type).label} ×${count}`).join(' · ')
        return {
            declinedNames,
            confirmedNames,
            summary: highlight ? cleanMessage(highlight.message) : labels,
            unread: g.notifications.filter((x) => !x.isRead && !isActionable(x)).length,
            declinedUpcoming: declinedNames.length > 0 && g.booking.status !== 'CANCELLED' && start > new Date(),
        }
    }

    return (
        <div className="relative" ref={notifRef}>
            <button
                onClick={() => { setNotifOpen((prev) => !prev); setConfirmDeclineId(null); setNotifError('') }}
                className="relative w-11 h-11 lg:w-14 lg:h-14 flex items-center justify-center text-brand-accent hover:text-brand-accent cursor-pointer"
            >
                {/* Wrapper με το μέγεθος του εικονιδίου, ώστε το badge να κολλάει πάνω στην καμπάνα */}
                <span className="relative inline-flex w-[35px] h-[35px] lg:w-11 lg:h-11">
                    <Bell className="w-full h-full" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 lg:-top-1.5 lg:-right-1.5 bg-red-500 text-white text-[10px] lg:text-xs font-bold rounded-full min-w-[16px] h-4 lg:min-w-[20px] lg:h-5 px-1 flex items-center justify-center ring-2 ring-brand-bg">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </span>
            </button>

            {notifOpen && (
                <div className="fixed left-1/2 top-20 z-50 w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:z-10 sm:mt-2 sm:w-96 sm:translate-x-0">
                    <div className="flex justify-between items-center px-4 py-3 border-b border-zinc-700">
                        <p className="text-white text-sm font-semibold">Ειδοποιήσεις</p>
                        {unreadCount > 0 && (
                            <button
                                onClick={handleMarkAllRead}
                                className="text-xs text-slate-400 hover:text-brand-accent cursor-pointer inline-flex items-center gap-1"
                            >
                                <CheckCheck size={14} />
                                Όλα διαβασμένα
                            </button>
                        )}
                    </div>

                    <div className="max-h-[26rem] overflow-y-auto">
                        {notifError && (
                            <p role="alert" className="mx-3 mt-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                                {notifError}
                            </p>
                        )}

                        {/* Εκκρεμότητες: ό,τι περιμένει απάντηση, με κουμπιά μέσα στο dropdown */}
                        {pendingGroups.length > 0 && (
                            <div className="px-3 pt-3 pb-1">
                                <p className="flex items-center gap-1.5 text-brand-accent text-[11px] font-semibold uppercase tracking-wide mb-2">
                                    <AlertCircle size={13} aria-hidden="true" />
                                    Χρειάζονται ενέργεια
                                </p>
                                <div className="space-y-2">
                                    {pendingGroups.slice(0, 3).map((g) => {
                                        const attendanceRequest = g.notifications.find((x) => x.type === 'ATTENDANCE_CONFIRM_REQUEST' && isActionable(x))
                                        const joinRequests = g.notifications.filter((x) => x.type === 'JOIN_REQUEST' && isActionable(x))
                                        const confirming = confirmDeclineId === g.booking.id
                                        const busy = respondingId === g.booking.id
                                        return (
                                            <div key={g.key} className="rounded-lg border border-brand-accent/30 bg-brand-accent/5 px-3 py-2.5">
                                                <p className="text-white text-sm font-semibold">{bookingTitle(g.booking)}</p>

                                                {attendanceRequest && !confirming && (
                                                    <>
                                                        <p className="text-slate-300 text-sm mt-0.5">Θα έρθεις στο ματς;</p>
                                                        <div className="flex gap-2 mt-2.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => respondAttendance(attendanceRequest, 'CONFIRMED')}
                                                                disabled={busy}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-accent text-black text-xs font-semibold cursor-pointer disabled:opacity-50"
                                                            >
                                                                <Check size={14} aria-hidden="true" />
                                                                Θα έρθω
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => { setNotifError(''); setConfirmDeclineId(g.booking.id) }}
                                                                disabled={busy}
                                                                className="px-3 py-1.5 rounded-md bg-zinc-800 text-slate-300 hover:bg-zinc-700 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                                            >
                                                                Δεν θα έρθω
                                                            </button>
                                                        </div>
                                                    </>
                                                )}

                                                {/* Επιβεβαίωση πριν σταλεί το "Δεν θα έρθω" */}
                                                {attendanceRequest && confirming && (
                                                    <>
                                                        <p className="text-red-300 text-sm mt-0.5">Σίγουρα δεν θα έρθεις;</p>
                                                        <p className="text-slate-400 text-xs mt-0.5">Θα ενημερωθεί ο διοργανωτής.</p>
                                                        <div className="flex gap-2 mt-2.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => respondAttendance(attendanceRequest, 'DECLINED')}
                                                                disabled={busy}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                                            >
                                                                <UserX size={14} aria-hidden="true" />
                                                                {busy ? 'Αποστολή...' : 'Ναι, δεν θα έρθω'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmDeclineId(null)}
                                                                disabled={busy}
                                                                className="px-3 py-1.5 rounded-md bg-zinc-800 text-slate-300 hover:bg-zinc-700 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                                            >
                                                                Πίσω
                                                            </button>
                                                        </div>
                                                    </>
                                                )}

                                                {joinRequests.length > 0 && (
                                                    <>
                                                        <p className="text-amber-300 text-sm mt-1">
                                                            {joinRequests.length === 1 ? 'Νέο αίτημα παίκτη' : `${joinRequests.length} νέα αιτήματα παικτών`}
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                markManyRead(joinRequests.filter((x) => !x.isRead).map((x) => x.id))
                                                                closeNotif()
                                                                navigate(`/my-court-bookings?highlightMatch=${g.booking.matchRequest.id}`)
                                                            }}
                                                            className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-accent text-black text-xs font-semibold cursor-pointer"
                                                        >
                                                            <UserPlus size={14} aria-hidden="true" />
                                                            Συμπλήρωσε το ματς (λείπουν {getOpenSpots(g.booking.matchRequest)})
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                                {pendingGroups.length > 3 && (
                                    <Link
                                        to="/notifications"
                                        onClick={closeNotif}
                                        className="block text-xs text-slate-400 hover:text-brand-accent mt-2"
                                    >
                                        +{pendingGroups.length - 3} ακόμα εκκρεμότητες
                                    </Link>
                                )}
                            </div>
                        )}

                        {recentItems.length === 0 && pendingGroups.length === 0 && (
                            <p className="text-slate-400 text-sm px-4 py-6 text-center">Δεν υπάρχουν ειδοποιήσεις</p>
                        )}

                        {recentItems.length > 0 && (
                            <p className="px-4 pt-3 pb-1 text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Πρόσφατα</p>
                        )}

                        {recentItems.map((item) => {
                            //Ειδοποίηση χωρίς κράτηση: απλή γραμμή
                            if (item.kind === 'single') {
                                const n = item.n
                                return (
                                    <div
                                        key={n.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleSingleClick(n)}
                                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSingleClick(n) } }}
                                        className={`flex items-start gap-2 px-4 py-3 border-t border-zinc-800 cursor-pointer hover:bg-zinc-800 ${n.isRead ? '' : 'bg-zinc-800/40'}`}
                                    >
                                        {!n.isRead && <span className="inline-block w-2 h-2 rounded-full bg-brand-accent mt-1.5 flex-shrink-0" />}
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm leading-snug ${n.isRead ? 'text-slate-400' : 'text-white'}`}>{cleanMessage(n.message)}</p>
                                            <p className="text-slate-500 text-xs mt-1">{formatRelative(n.createdAt)}</p>
                                        </div>
                                    </div>
                                )
                            }

                            //Κράτηση: μία γραμμή με τίτλο, παρουσίες και περίληψη
                            const d = describeGroup(item)
                            const barTone = d.declinedUpcoming ? 'bg-red-500/70' : d.unread > 0 ? 'bg-brand-accent' : 'bg-transparent'
                            return (
                                <div
                                    key={item.key}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handleGroupClick(item)}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleGroupClick(item) } }}
                                    className={`relative pl-4 pr-3 py-3 border-t border-zinc-800 cursor-pointer hover:bg-zinc-800 ${d.unread > 0 ? 'bg-zinc-800/40' : ''}`}
                                >
                                    <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${barTone}`} />
                                    <div className="flex items-center gap-2">
                                        <span className={`flex-1 min-w-0 truncate text-sm font-semibold ${d.unread > 0 ? 'text-white' : 'text-slate-400'}`}>
                                            {bookingTitle(item.booking)}
                                        </span>
                                        {item.booking.status === 'CANCELLED' && (
                                            <span className="px-1.5 py-0.5 rounded-md bg-red-500/10 text-red-400 text-[11px] font-semibold">Ακυρώθηκε</span>
                                        )}
                                        {d.unread > 0 && (
                                            <span className="min-w-5 h-5 px-1 rounded-full bg-brand-accent text-black text-[11px] font-semibold inline-flex items-center justify-center" aria-label={`${d.unread} μη αναγνωσμένες`}>
                                                {d.unread}
                                            </span>
                                        )}
                                        <ChevronRight size={16} className={`flex-shrink-0 ${d.unread > 0 ? 'text-brand-accent' : 'text-zinc-600'}`} aria-hidden="true" />
                                    </div>

                                    {(d.declinedNames.length > 0 || d.confirmedNames.length > 0) && (
                                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                                            {d.declinedNames.map((name) => (
                                                <span key={`d-${name}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/25 text-red-300 text-[11px]">
                                                    <UserX size={12} aria-hidden="true" />
                                                    {name} · Δεν θα έρθει
                                                </span>
                                            ))}
                                            {d.confirmedNames.slice(0, 2).map((name) => (
                                                <span key={`c-${name}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-accent/10 border border-brand-accent/25 text-brand-accent text-[11px]">
                                                    <UserCheck size={12} aria-hidden="true" />
                                                    {name} · Θα έρθει
                                                </span>
                                            ))}
                                            {d.confirmedNames.length > 2 && (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/5 text-slate-400 text-[11px]">
                                                    +{d.confirmedNames.length - 2}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {d.summary && (
                                        <p className={`text-xs mt-1.5 ${d.unread > 0 ? 'text-slate-300' : 'text-slate-500'}`}>{d.summary}</p>
                                    )}
                                    <p className="text-slate-500 text-[11px] mt-1.5">{formatRelative(item.at)}</p>
                                </div>
                            )
                        })}
                    </div>

                    <Link
                        to="/notifications"
                        onClick={closeNotif}
                        className="block text-center text-sm text-brand-accent py-3 border-t border-zinc-700 hover:bg-zinc-800"
                    >
                        Δες όλες τις ειδοποιήσεις
                    </Link>
                </div>
            )}
        </div>
    )
}

export default NotificationBell