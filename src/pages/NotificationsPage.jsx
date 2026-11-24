import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import {
    CheckCheck, ChevronRight, ChevronDown, Bell, UserPlus,
    Users, CalendarClock,
    Trophy, BellOff, AlertCircle, CalendarDays, Trash2, X, CheckSquare, Check, MoreHorizontal,
    UserX, UserCheck
} from "lucide-react";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import {
    CHIP_TONES, ROW_TONES, getTypeMeta, getOpenSpots, isActionable, dayDiffFromToday,
    formatDayLabel, formatTime, formatShort, cleanMessage, getDateSectionLabel,
    buildItems, getAttendanceSummary,
} from "../utils/notificationHelpers";


const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

const PAGE_SIZE = 30 // πόσες ειδοποιήσεις φορτώνουμε κάθε φορά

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
    const [loadingMore, setLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(false)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState('ALL') // 'ALL' ή ένα από τα GROUP_ORDER
    const [selectMode, setSelectMode] = useState(false)   // λειτουργία επιλογής
    const [selectedIds, setSelectedIds] = useState([])    // ids επιλεγμένων
    const [deleting, setDeleting] = useState(false)
    const [respondingId, setRespondingId] = useState(null) // id ειδοποίησης που στέλνει απάντηση
    const [expandedKeys, setExpandedKeys] = useState([])   // ανοιχτές ομάδες κράτησης
    const [menuOpen, setMenuOpen] = useState(false)        // μενού "⋯"
    const menuRef = useRef(null)

    useEffect(() => {
        apiClient
            .get(`/notifications?limit=${PAGE_SIZE}`)
            .then((res) => {
                setNotifications(res.data)
                setHasMore(res.data.length === PAGE_SIZE)
            })
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση ειδοποιήσεων'))
            .finally(() => setLoading(false))
    }, [])

    // Το μενού "⋯" κλείνει με κλικ έξω ή με Esc
    useEffect(() => {
        if (!menuOpen) return
        const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false) }
        const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [menuOpen])

    const loadMore = async () => {
        setLoadingMore(true)
        setError('')
        try {
            const res = await apiClient.get(`/notifications?limit=${PAGE_SIZE}&skip=${notifications.length}`)
            setNotifications((prev) => {
                const known = new Set(prev.map((x) => x.id))
                return [...prev, ...res.data.filter((x) => !known.has(x.id))]
            })
            setHasMore(res.data.length === PAGE_SIZE)
        } catch {
            setError('Δεν ήταν δυνατή η φόρτωση περισσότερων ειδοποιήσεων')
        } finally {
            setLoadingMore(false)
        }
    }

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    const formatRelative = (iso) => {
        const date = new Date(iso)
        const diff = dayDiffFromToday(date)
        const time = formatTime(date)
        if (diff === 0) return `Σήμερα, ${time}`
        if (diff === -1) return `Χθες, ${time}`
        return formatDateTime(iso)
    }

    const markRead = (id) => {
        apiClient.patch(`/notifications/${id}/read`).catch(() => {})
        setNotifications((prev) => prev.map((x) => (x.id === id ? { ...x, isRead: true } : x)))
    }

    const markManyRead = (ids) => {
        ids.forEach((id) => apiClient.patch(`/notifications/${id}/read`).catch(() => {}))
        setNotifications((prev) => prev.map((x) => (ids.includes(x.id) ? { ...x, isRead: true } : x)))
    }

    // Απάντηση παρουσίας κατευθείαν από την κάρτα (ίδιο endpoint με το popup του dashboard)
    const respondAttendance = async (n, status) => {
        setRespondingId(n.id)
        setError('')
        try {
            await apiClient.patch(`/bookings/${n.booking.id}/confirm`, { status })
            // Μαρκάρουμε όλα τα αιτήματα παρουσίας της ίδιας κράτησης, για να μην ξαναεμφανιστεί εκκρεμότητα
            const sameBookingIds = notifications
                .filter((x) => x.booking?.id === n.booking.id && x.type === 'ATTENDANCE_CONFIRM_REQUEST' && !x.isRead)
                .map((x) => x.id)
            markManyRead(sameBookingIds.length > 0 ? sameBookingIds : [n.id])
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αποστολή της απάντησης')
        } finally {
            setRespondingId(null)
        }
    }

    // Ο owner πάει στο ματς για να προσθέσει παίκτες
    const goFillMatch = (n) => {
        markRead(n.id)
        navigate(`/my-court-bookings?highlightMatch=${n.booking.matchRequest.id}`)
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

    const handleClick = (n) => {
        if (selectMode) {
            toggleSelected(n.id)
            return
        }
        if (!n.isRead && !isActionable(n)) markRead(n.id)
        if (n.booking) openBooking(n.booking)
    }

    const toggleGroupExpanded = (group) => {
        const opening = !expandedKeys.includes(group.key)
        setExpandedKeys((prev) => opening ? [...prev, group.key] : prev.filter((k) => k !== group.key))
        if (opening) {
            const unreadIds = group.notifications.filter((x) => !x.isRead && !isActionable(x)).map((x) => x.id)
            if (unreadIds.length > 0) markManyRead(unreadIds)
        }
    }

    const exitSelectMode = () => {
        setSelectMode(false)
        setSelectedIds([])
    }

    const toggleSelected = (id) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
    }

    // Επιλογή/αποεπιλογή όλων των ειδοποιήσεων μιας ομάδας
    const toggleGroupSelected = (ids) => {
        setSelectedIds((prev) => {
            const allSelected = ids.every((id) => prev.includes(id))
            return allSelected ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])]
        })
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
            setHasMore(false)
            exitSelectMode()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        } finally {
            setDeleting(false)
        }
    }

    // Το tab "Εκκρεμότητες" δείχνει μόνο ό,τι περιμένει ακόμα ενέργεια και κρύβεται όταν δεν υπάρχει τίποτα
    const belongsToGroup = (n, group) =>
        group === 'ACTION' ? isActionable(n) : getGroupOfType(n.type) === group

    // Μόνο τα groups που όντως έχουν έστω μία ειδοποίηση, με τη σειρά του GROUP_ORDER
    const presentGroups = GROUP_ORDER.filter((group) =>
        notifications.some((n) => belongsToGroup(n, group))
    )

    // Αν το ενεργό tab άδειασε (π.χ. απάντησες στην τελευταία εκκρεμότητα), γυρνάμε στο "Όλες"
    const currentTab = activeTab === 'ALL' || presentGroups.includes(activeTab) ? activeTab : 'ALL'

    const filteredNotifications = notifications.filter((n) => {
        if (currentTab === 'ALL') return true
        return belongsToGroup(n, currentTab)
    })

    // Οι εκκρεμότητες μετράνε για το επικεφαλίδα της ενότητας (πλήθος ενεργειών που περιμένουν)
    const pendingNotifications = filteredNotifications.filter(isActionable)

    // ΟΛΕΣ οι ειδοποιήσεις (και οι εκκρεμότητες) ταξινομούνται κατά ημερομηνία και ομαδοποιούνται ανά κράτηση
    const sortedNotifications = [...filteredNotifications]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const allItems = buildItems(sortedNotifications)

    // Οι κάρτες κρατήσεων που περιμένουν ενέργεια πάνε πάνω, με πρώτο το ματς που είναι πιο κοντά στο χρόνο
    const pendingItems = allItems
        .filter((it) => it.kind === 'group' && it.notifications.some(isActionable))
        .sort((a, b) => new Date(a.booking.startTime) - new Date(b.booking.startTime))
    const items = allItems.filter((it) => !pendingItems.includes(it))

    // Οι εκκρεμότητες μετράνε στην ενότητά τους, όχι στο "μη αναγνωσμένες"
    const unreadCount = notifications.filter((n) => !n.isRead && !isActionable(n)).length

    // Χτίζουμε τη λίστα με ενδιάμεσα date headers, όποτε αλλάζει η ενότητα ημερομηνίας
    let lastDateSection = null

    // Κοινό για τις κάρτες-"κουμπιά": Enter/Space ενεργοποιούν την κάρτα (όχι όταν η εστίαση είναι σε εσωτερικό κουμπί)
    const onCardKey = (e, fn) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fn()
        }
    }

    const cardClass = (n, interactive, extra = '') =>
        `group relative bg-brand-surface rounded-xl border ${extra} overflow-hidden transition-all ring-1 ring-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
            interactive ? 'cursor-pointer hover:border-brand-accent/30 hover:bg-zinc-800/80' : ''
        }${selectMode && selectedIds.includes(n.id) ? ' border-brand-accent/60 bg-zinc-800/80' : ''}`

    // Κάρτα ειδοποίησης (κοινή για τις εκκρεμότητες και για τη λίστα με τα date headers)
    const renderCard = (n) => {
        const isClickable = Boolean(n.booking)
        // Οι ειδοποιήσεις χωρίς κράτηση δεν πηγαίνουν πουθενά: είναι κλικαμπλ μόνο για να μαρκαριστούν διαβασμένες
        const interactive = isClickable || !n.isRead || selectMode
        const meta = getTypeMeta(n.type)
        const Icon = meta.icon
        const pending = isActionable(n)
        // Πλήρης κάρτα μόνο για εκκρεμότητες και για σημαντικές αδιάβαστες (ακύρωση, απουσία, αλλαγή ώρας...).
        // Όλα τα υπόλοιπα είναι συμπαγείς γραμμές, ώστε να χωράνε περισσότερα στην οθόνη.
        const prominent = Boolean(meta.prominent) && !n.isRead
        const compact = !pending && !prominent && !selectMode
        const text = cleanMessage(n.message)

        // Πού αφορά (γήπεδο + ώρα ματς): τα περισσότερα μηνύματα δεν έχουν ώρα μέσα, οπότε την προσθέτουμε εμείς
        const start = n.booking ? new Date(n.booking.startTime) : null
        const context = start && !/\d{1,2}:\d{2}/.test(text)
            ? `${n.booking.court?.name || 'Κράτηση'} · ${formatDayLabel(start)} ${formatTime(start)}`
            : null

        const a11y = interactive
            ? {
                role: 'button', tabIndex: 0,
                onClick: () => handleClick(n),
                onKeyDown: (e) => onCardKey(e, () => handleClick(n)),
            }
            : {}

        // Συμπαγής μορφή: μία γραμμή (οι αδιάβαστες έχουν τελίτσα και λευκό κείμενο)
        if (compact) {
            return (
                <div key={n.id} {...a11y} className={cardClass(n, interactive, n.isRead ? 'border-white/5 !bg-brand-surface/60' : 'border-white/10')}>
                    <div className="px-3 py-2.5 sm:px-4 flex items-center gap-3">
                        <Icon size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
                        {!n.isRead && (
                            <>
                                <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
                                <span className="sr-only">Μη αναγνωσμένη</span>
                            </>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className={`text-sm ${n.isRead ? 'text-slate-400' : 'text-white'}`}>{text}</p>
                            {context && <p className="md:hidden text-xs text-slate-500 mt-0.5">{context}</p>}
                        </div>
                        {context && (
                            <span className="hidden md:inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 text-xs text-slate-400 whitespace-nowrap">
                                <CalendarDays size={12} aria-hidden="true" />
                                {context}
                            </span>
                        )}
                        <span className="shrink-0 text-xs text-slate-500 whitespace-nowrap w-24 text-right">{formatShort(n.createdAt)}</span>
                        {isClickable ? <ChevronRight size={14} className="shrink-0 text-slate-600" aria-hidden="true" /> : <span className="w-3.5 shrink-0" aria-hidden="true" />}
                    </div>
                </div>
            )
        }

        return (
            <div key={n.id} {...a11y} className={cardClass(n, interactive, pending ? 'border-brand-accent/30' : 'border-white/5')}>
                {/* Unread accent bar - πάντα brand accent, δεν διαφοροποιείται ανά τύπο */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${n.isRead ? 'bg-transparent' : 'bg-brand-accent'}`} />

                <div className="p-4 sm:p-5 pl-5 sm:pl-6 flex items-start gap-4">
                    {selectMode && (
                        <input
                            type="checkbox"
                            aria-label="Επιλογή ειδοποίησης"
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
                        <Icon size={18} aria-hidden="true" className={meta.needsAttention ? 'text-brand-accent' : 'text-slate-400'} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
                                {meta.label}
                            </span>
                            {!n.isRead && (
                                <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
                                    <span className="sr-only">Μη αναγνωσμένη</span>
                                </>
                            )}
                        </div>
                        <p className={`text-sm sm:text-base leading-relaxed ${n.isRead ? 'text-slate-400' : 'text-white'}`}>
                            {text}
                        </p>
                        {context && (
                            <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-1.5">
                                <CalendarDays size={13} aria-hidden="true" />
                                {context}
                            </p>
                        )}

                        {/* Κουμπιά δράσης μέσα στην κάρτα, μόνο για εκκρεμότητες */}
                        {pending && !selectMode && n.type === 'ATTENDANCE_CONFIRM_REQUEST' && (
                            <div className="flex gap-2 mt-3">
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); respondAttendance(n, 'CONFIRMED') }}
                                    disabled={respondingId === n.id}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-accent text-black text-sm font-semibold cursor-pointer disabled:opacity-50"
                                >
                                    <Check size={15} aria-hidden="true" />
                                    Θα έρθω
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); respondAttendance(n, 'DECLINED') }}
                                    disabled={respondingId === n.id}
                                    className="px-4 py-2 rounded-lg bg-zinc-800 text-slate-300 hover:bg-zinc-700 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                >
                                    Δεν θα έρθω
                                </button>
                            </div>
                        )}
                        {pending && !selectMode && n.type === 'JOIN_REQUEST' && (
                            <div className="mt-3">
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); goFillMatch(n) }}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-accent text-black text-sm font-semibold cursor-pointer"
                                >
                                    <UserPlus size={15} aria-hidden="true" />
                                    Συμπλήρωσε το ματς (λείπουν {getOpenSpots(n.booking.matchRequest)})
                                </button>
                            </div>
                        )}

                        <div className="flex justify-between items-center mt-2">
                            <p className="text-slate-500 text-xs">{formatRelative(n.createdAt)}</p>
                            {/* Ολόκληρη η κάρτα ανοίγει την κράτηση, οπότε αρκεί ένα διακριτικό βελάκι */}
                            {isClickable && !selectMode && (
                                <ChevronRight size={16} className="text-slate-500 group-hover:text-brand-accent transition-colors" aria-hidden="true" />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Κάρτα κράτησης: ΟΛΕΣ οι ειδοποιήσεις που αφορούν το ίδιο ματς, μαζί με τις εκκρεμότητες
    const renderGroup = (group) => {
        const ids = group.notifications.map((x) => x.id)
        const unread = group.notifications.filter((x) => !x.isRead).length
        const expanded = expandedKeys.includes(group.key)
        const start = new Date(group.booking.startTime)
        const title = `${group.booking.court?.name || 'Κράτηση'} · ${formatDayLabel(start)} ${formatTime(start)}`
        const isCancelled = group.booking.status === 'CANCELLED'
        const isUpcoming = !isCancelled && start > new Date()

        // Εκκρεμότητες που ζητούν ενέργεια: εμφανίζονται πάντα μέσα στην κάρτα, χωρίς να χρειάζεται να την ανοίξεις
        const attendanceRequest = group.notifications.find((x) => x.type === 'ATTENDANCE_CONFIRM_REQUEST' && isActionable(x))
        const joinRequests = group.notifications.filter((x) => x.type === 'JOIN_REQUEST' && isActionable(x))
        const joinLines = [...new Set(joinRequests.map((x) => cleanMessage(x.message)))]
        const hasPending = Boolean(attendanceRequest) || joinRequests.length > 0

        // Παρουσίες ανά παίκτη (η πιο πρόσφατη απάντηση κερδίζει: η λίστα είναι ήδη νεότερα πρώτα)
        const { declinedNames, confirmedNames } = getAttendanceSummary(group.notifications)
        const hasDeclinedUpcoming = isUpcoming && declinedNames.length > 0

        // Η πιο πρόσφατη αδιάβαστη "σημαντική" ειδοποίηση (ακύρωση, αλλαγή ώρας) φαίνεται κατευθείαν στην κάρτα
        const highlight = group.notifications.find((x) =>
            !x.isRead && getTypeMeta(x.type).prominent && !isActionable(x) && x.type !== 'ATTENDANCE_DECLINED'
        )

        // Πόσες ειδοποιήσεις έχει κάθε τύπο (chips). Οι παρουσίες φαίνονται αναλυτικά με ονόματα, οπότε δεν μπαίνουν εδώ
        const counts = new Map()
        group.notifications.forEach((x) => {
            if (x.type === 'ATTENDANCE_CONFIRMED' || x.type === 'ATTENDANCE_DECLINED') return
            counts.set(x.type, (counts.get(x.type) || 0) + 1)
        })

        // Στη λίστα που ανοίγει: ίδιες ειδοποιήσεις γίνονται μία γραμμή "×N". Οι εκκρεμότητες έχουν ήδη το δικό τους πλαίσιο
        const rowsByKey = new Map()
        group.notifications.filter((x) => !isActionable(x)).forEach((x) => {
            const text = cleanMessage(x.message)
            const key = `${x.type}|${text}`
            const row = rowsByKey.get(key)
            if (row) {
                row.count += 1
            } else {
                rowsByKey.set(key, { key, type: x.type, text, at: x.createdAt, count: 1 })
            }
        })
        const rows = [...rowsByKey.values()]

        const allSelected = ids.every((id) => selectedIds.includes(id))

        const borderTone = hasPending ? 'border-brand-accent/30' : hasDeclinedUpcoming ? 'border-red-500/25' : 'border-white/5'
        const barTone = hasDeclinedUpcoming ? 'bg-red-500/70' : unread > 0 ? 'bg-brand-accent' : 'bg-transparent'

        return (
            <div key={group.key} className={cardClass({ id: -1 }, false, borderTone)}>
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${barTone}`} />

                <div className="flex items-center">
                    {selectMode && (
                        <input
                            type="checkbox"
                            aria-label="Επιλογή όλων των ειδοποιήσεων της κράτησης"
                            checked={allSelected}
                            onChange={() => toggleGroupSelected(ids)}
                            className="ml-5 sm:ml-6 w-4 h-4 shrink-0 accent-[#a3e635] cursor-pointer"
                        />
                    )}
                    <button
                        type="button"
                        onClick={() => toggleGroupExpanded(group)}
                        aria-expanded={expanded}
                        className="flex-1 min-w-0 flex items-center gap-4 p-4 sm:p-5 pl-5 sm:pl-6 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-xl"
                    >
                        <div className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center border bg-zinc-800 border-white/10">
                            <CalendarDays size={18} className="text-slate-400" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-sm sm:text-base font-semibold ${unread > 0 ? 'text-white' : 'text-slate-300'}`}>{title}</span>
                                {isCancelled && (
                                    <span className="px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 text-xs font-semibold">Ακυρώθηκε</span>
                                )}
                                {unread > 0 && (
                                    <>
                                        <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
                                        <span className="sr-only">{unread} μη αναγνωσμένες</span>
                                    </>
                                )}
                            </div>
                            {highlight && (
                                <p className="text-sm text-white mt-1">{cleanMessage(highlight.message)}</p>
                            )}

                            {/* Παρουσίες παικτών: οι απουσίες πρώτες και με κόκκινο, ώστε να φαίνονται με την πρώτη ματιά */}
                            {(declinedNames.length > 0 || confirmedNames.length > 0) && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {declinedNames.map((name) => (
                                        <span key={`d-${name}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-medium">
                                            <UserX size={13} aria-hidden="true" />
                                            {name} · Δεν θα έρθει
                                        </span>
                                    ))}
                                    {confirmedNames.slice(0, 3).map((name) => (
                                        <span key={`c-${name}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-accent/10 border border-brand-accent/20 text-brand-accent text-xs font-medium">
                                            <UserCheck size={13} aria-hidden="true" />
                                            {name} · Θα έρθει
                                        </span>
                                    ))}
                                    {confirmedNames.length > 3 && (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/5 text-slate-400 text-xs font-medium">
                                            +{confirmedNames.length - 3} επιβεβαιωμένοι
                                        </span>
                                    )}
                                </div>
                            )}

                            {counts.size > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {[...counts.entries()].map(([type, count]) => {
                                        const m = getTypeMeta(type)
                                        const ChipIcon = m.icon
                                        return (
                                            <span key={type} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs ${CHIP_TONES[m.tone] || CHIP_TONES.default}`}>
                                                <ChipIcon size={12} aria-hidden="true" />
                                                {m.label} ×{count}
                                            </span>
                                        )
                                    })}
                                </div>
                            )}
                            <p className="text-slate-500 text-xs mt-2">Τελευταία ενημέρωση: {formatRelative(group.at)}</p>
                        </div>
                        <span className="shrink-0 min-w-6 px-1.5 h-6 rounded-full bg-white/5 text-slate-300 text-xs font-semibold inline-flex items-center justify-center" aria-label={`${group.notifications.length} ειδοποιήσεις`}>
                            {group.notifications.length}
                        </span>
                        <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                    </button>
                </div>

                {/* Εκκρεμότητες: κουμπιά δράσης μέσα στην κάρτα της κράτησης */}
                {hasPending && !selectMode && (
                    <div className="px-5 sm:px-6 pb-4 space-y-2">
                        {attendanceRequest && (
                            <div className="rounded-lg border border-brand-accent/25 bg-brand-accent/5 p-3 sm:p-4">
                                <p className="flex items-center gap-1.5 text-brand-accent text-xs font-semibold uppercase tracking-wide mb-1">
                                    <CalendarClock size={13} aria-hidden="true" />
                                    Επιβεβαίωση παρουσίας
                                </p>
                                <p className="text-sm text-white leading-relaxed">{cleanMessage(attendanceRequest.message)}</p>
                                <div className="flex gap-2 mt-3">
                                    <button
                                        type="button"
                                        onClick={() => respondAttendance(attendanceRequest, 'CONFIRMED')}
                                        disabled={respondingId === attendanceRequest.id}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-accent text-black text-sm font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                        <Check size={15} aria-hidden="true" />
                                        Θα έρθω
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => respondAttendance(attendanceRequest, 'DECLINED')}
                                        disabled={respondingId === attendanceRequest.id}
                                        className="px-4 py-2 rounded-lg bg-zinc-800 text-slate-300 hover:bg-zinc-700 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                    >
                                        Δεν θα έρθω
                                    </button>
                                </div>
                            </div>
                        )}
                        {joinRequests.length > 0 && (
                            <div className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 sm:p-4">
                                <p className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold uppercase tracking-wide mb-1">
                                    <UserPlus size={13} aria-hidden="true" />
                                    Αιτήματα παικτών
                                </p>
                                <ul className="space-y-1">
                                    {joinLines.map((line) => (
                                        <li key={line} className="text-sm text-white leading-relaxed">{line}</li>
                                    ))}
                                </ul>
                                <button
                                    type="button"
                                    onClick={() => {
                                        markManyRead(joinRequests.map((x) => x.id))
                                        navigate(`/my-court-bookings?highlightMatch=${group.booking.matchRequest.id}`)
                                    }}
                                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-accent text-black text-sm font-semibold cursor-pointer"
                                >
                                    <UserPlus size={15} aria-hidden="true" />
                                    Συμπλήρωσε το ματς (λείπουν {getOpenSpots(group.booking.matchRequest)})
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {expanded && (
                    <div className="px-5 sm:px-6 pb-4 -mt-1">
                        {rows.length > 0 && (
                            <ul className="space-y-2 border-t border-white/5 pt-3">
                                {rows.map((row) => {
                                    const rowMeta = getTypeMeta(row.type)
                                    const RowIcon = rowMeta.icon
                                    const tone = ROW_TONES[rowMeta.tone] || ROW_TONES.default
                                    return (
                                        <li key={row.key} className="flex items-start gap-2 text-sm">
                                            <RowIcon size={14} className={`shrink-0 mt-1 ${tone.icon}`} aria-hidden="true" />
                                            <span className={`flex-1 min-w-0 ${tone.text}`}>
                                                {row.text}
                                                {row.count > 1 && <span className="ml-1.5 text-xs text-slate-500">×{row.count}</span>}
                                            </span>
                                            <span className="shrink-0 text-xs text-slate-500 whitespace-nowrap">{formatShort(row.at)}</span>
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                        {!selectMode && (
                            <button
                                type="button"
                                onClick={() => openBooking(group.booking)}
                                className={`${rows.length > 0 ? 'mt-3' : 'mt-1 border-t border-white/5 pt-3 w-full text-left'} inline-flex items-center gap-0.5 text-brand-accent text-sm cursor-pointer hover:underline`}
                            >
                                Άνοιγμα κράτησης
                                <ChevronRight size={14} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            {/* Πάνω εικόνα (hero) με τίτλο σελίδας */}
            <PageHero
                title="Ειδοποιήσεις"
                subtitle="Ο,τι χρειάζεται την προσοχή σου, σε ένα μέρος !"
                icon={Bell}
                compact
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">

                {error && (
                    <div role="alert" className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 sm:text-base">
                        {error}
                    </div>
                )}

                {/* Κάρτα-φόντο πίσω από τα controls (ίδιο στυλ με τη σελίδα Οι Κρατήσεις μου) */}
                <div className="mt-4 mb-4 rounded-2xl bg-black/30 border border-white/5 backdrop-blur-sm p-3 sm:p-4 shadow-inner shadow-black/40">
                {/* Μία μπάρα: πλήθος αδιάβαστων αριστερά, ενέργειες δεξιά (Επιλογή, μενού "⋯") */}
                {notifications.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3">
                        <p className="text-slate-400 text-sm" aria-live="polite">
                            {selectMode
                                ? `${selectedIds.length} επιλεγμένες`
                                : unreadCount > 0
                                    ? <><span className="text-brand-accent font-semibold">{unreadCount}</span> μη αναγνωσμένες</>
                                    : 'Όλα διαβασμένα'}
                        </p>

                        {!selectMode ? (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            apiClient.patch('/notifications/read-all').catch(() => {})
                                            setNotifications((prev) => prev.map((n) =>
                                                n.type === 'ATTENDANCE_CONFIRM_REQUEST' ? n : { ...n, isRead: true }
                                            ))
                                        }}
                                        className="text-sm text-slate-400 hover:text-brand-accent cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                                    >
                                        <CheckCheck size={16} aria-hidden="true" />
                                        Μαρκάρισε όλα ως διαβασμένα
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setSelectMode(true)}
                                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-brand-accent cursor-pointer transition-colors"
                                >
                                    <CheckSquare size={16} aria-hidden="true" />
                                    Επιλογή
                                </button>

                                {/* Η "Διαγραφή όλων" κρύβεται σε μενού ώστε να μην πατιέται κατά λάθος */}
                                <div className="relative" ref={menuRef}>
                                    <button
                                        type="button"
                                        onClick={() => setMenuOpen((v) => !v)}
                                        aria-haspopup="menu"
                                        aria-expanded={menuOpen}
                                        aria-label="Περισσότερες ενέργειες"
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-zinc-800 cursor-pointer transition-colors"
                                    >
                                        <MoreHorizontal size={18} aria-hidden="true" />
                                    </button>
                                    {menuOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 mt-1 w-48 z-20 rounded-lg border border-white/10 bg-zinc-900 shadow-lg shadow-black/50 py-1"
                                        >
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => { setMenuOpen(false); handleDeleteAll() }}
                                                disabled={deleting}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                                            >
                                                <Trash2 size={15} aria-hidden="true" />
                                                Διαγραφή όλων
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                <button
                                    type="button"
                                    onClick={toggleSelectAllVisible}
                                    className="text-sm text-slate-300 hover:text-brand-accent cursor-pointer transition-colors"
                                >
                                    {filteredNotifications.length > 0 && filteredNotifications.every((n) => selectedIds.includes(n.id))
                                        ? 'Αποεπιλογή όλων'
                                        : 'Επιλογή όλων'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDeleteSelected}
                                    disabled={selectedIds.length === 0 || deleting}
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 hover:text-red-300 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <Trash2 size={16} aria-hidden="true" />
                                    Διαγραφή ({selectedIds.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={exitSelectMode}
                                    className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white cursor-pointer transition-colors"
                                >
                                    <X size={16} aria-hidden="true" />
                                    Ακύρωση
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Φίλτρα κατά GROUP (όχι πλέον κατά raw type) */}
                <div className="flex gap-2 overflow-x-auto pb-1 -mx-3 px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <button
                        type="button"
                        onClick={() => setActiveTab('ALL')}
                        aria-pressed={currentTab === 'ALL'}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
                            currentTab === 'ALL' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                        }`}
                    >
                        Όλες ({notifications.length})
                    </button>
                    {presentGroups.map((group) => {
                        // Το count υπολογίζεται πάνω στο ΣΥΝΟΛΟ των notifications (όχι στα ήδη φιλτραρισμένα),
                        // ώστε ο αριθμός δίπλα σε κάθε tab να μένει σταθερός ανεξάρτητα ποιο tab είναι ενεργό
                        const meta = GROUPS[group]
                        const Icon = meta.icon
                        const count = notifications.filter((n) => belongsToGroup(n, group)).length
                        return (
                            <button
                                type="button"
                                key={group}
                                onClick={() => setActiveTab(group)}
                                aria-pressed={currentTab === group}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
                                    currentTab === group ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                <Icon size={15} aria-hidden="true" />
                                {meta.label} ({count})
                            </button>
                        )
                    })}
                </div>

                </div>

                {/* Κάρτα-φόντο πίσω από τη λίστα ειδοποιήσεων */}
                <div className="rounded-3xl bg-black/30 border border-white/5 backdrop-blur-sm p-4 sm:p-6 shadow-inner shadow-black/40">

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

                {!loading && pendingNotifications.length > 0 && (
                    <div className="mb-6">
                        <p className="flex items-center gap-1.5 text-brand-accent text-xs font-semibold uppercase tracking-wide mb-2">
                            <AlertCircle size={14} aria-hidden="true" />
                            Χρειάζονται ενέργεια ({pendingNotifications.length})
                        </p>
                        <div className="space-y-3">
                            {pendingItems.map((group) => renderGroup(group))}
                        </div>
                    </div>
                )}

                {!loading && (
                    <div className="space-y-3">
                        {items.map((item) => {
                            // Αν αλλάζει η ενότητα ημερομηνίας σε σχέση με την προηγούμενη κάρτα, βάζουμε header
                            const sectionLabel = getDateSectionLabel(item.at)
                            const showHeader = sectionLabel !== lastDateSection
                            lastDateSection = sectionLabel

                            return (
                                // Το wrapper div εδώ χρειάζεται για να χωράει το προαιρετικό date header πάνω από κάθε κάρτα
                                <div key={item.kind === 'group' ? item.key : item.n.id}>
                                    {showHeader && (
                                        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2 mt-4 first:mt-0">
                                            {sectionLabel}
                                        </p>
                                    )}
                                    {item.kind === 'group' ? renderGroup(item) : renderCard(item.n)}
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* Σελιδοποίηση: φορτώνουμε κι άλλες όταν η προηγούμενη σελίδα ήταν γεμάτη */}
                {!loading && hasMore && (
                    <div className="flex justify-center mt-6">
                        <button
                            type="button"
                            onClick={loadMore}
                            disabled={loadingMore}
                            className="px-5 py-2 rounded-lg bg-zinc-800 text-slate-300 hover:bg-zinc-700 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                        >
                            {loadingMore ? 'Φόρτωση...' : 'Φόρτωσε κι άλλες'}
                        </button>
                    </div>
                )}

                {!loading && filteredNotifications.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center text-center py-16 px-4 bg-brand-surface/50 rounded-xl border border-dashed border-white/10">
                        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                            <BellOff size={24} className="text-slate-500" aria-hidden="true" />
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
        </div>
    )
}

export default NotificationsPage