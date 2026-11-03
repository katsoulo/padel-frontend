import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChevronRight, User, MapPin, LogOut, Podium } from "lucide-react";
import apiClient from "../api/client";
import Avatar from "./Avatar";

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

function HeaderActions() {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user'))

    const [menuOpen, setMenuOpen] = useState(false)
    const [notifOpen, setNotifOpen] = useState(false)
    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const menuRef = useRef(null)
    const notifRef = useRef(null)

    //Φέρνει ειδοποιήσεις και badge, και ξαναδοκιμάζει κάθε 60''
    useEffect(() => {
        const load = () =>
            apiClient
                .get('/notifications/summary', { skipLoading: true })
                .then(({ data }) => {
                    setNotifications(data.recent)
                    setUnreadCount(data.unreadCount)
                })
                .catch(() => {})

        load()
        const interval = setInterval(load, 60000)
        return () => clearInterval(interval)
    }, [])

    //Κλεινει τα dropdown οταν κανεις κλικ εξω απο αυτο
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
            if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    //Κλικ σε ειδοποιηση: μαρκαρισμα ως διαβασμενη + navigation αν εχει booking
    const handleNotifClick = (n) => {
        if (!n.isRead) {
            apiClient.patch(`/notifications/${n.id}/read`).catch(() => {})
            setNotifications((prev) =>
                prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
            )
            setUnreadCount((c) => Math.max(0, c - 1))
        }
        setNotifOpen(false)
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

    const handleMarkAllRead = (e) => {
        e.stopPropagation()
        apiClient.patch('/notifications/read-all').catch(() => {})
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
        setUnreadCount(0)
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
    }

    //Δειχνουμε μονο τις 5 πιο πρόσφατες στο dropdown
    const recentNotifications = notifications.slice(0, 5)

    if (!user) return null

    return (
        <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative" ref={notifRef}>
                <button
                    onClick={() => setNotifOpen((prev) => !prev)}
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
                    <div className="fixed left-1/2 top-20 z-50 w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:z-10 sm:mt-2 sm:w-80 sm:translate-x-0">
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

                        <div className="max-h-80 overflow-y-auto">
                            {recentNotifications.length === 0 && (
                                <p className="text-slate-400 text-sm px-4 py-6 text-center">Δεν υπάρχουν ειδοποιήσεις</p>
                            )}
                            {recentNotifications.map((n) => (
                                <div
                                    key={n.id}
                                    onClick={() => handleNotifClick(n)}
                                    className={`flex items-start gap-2 px-4 py-3 border-b border-zinc-800 cursor-pointer hover:bg-zinc-800 ${
                                        n.isRead ? '' : 'bg-zinc-800/40'
                                    }`}
                                >
                                    {!n.isRead && (
                                        <span className="inline-block w-2 h-2 rounded-full bg-brand-accent mt-1.5 flex-shrink-0" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm leading-snug ${n.isRead ? 'text-slate-400' : 'text-white'}`}>
                                            {n.message}
                                        </p>
                                        <p className="text-slate-500 text-xs mt-1">{formatRelative(n.createdAt)}</p>
                                    </div>
                                    {n.booking && (
                                        <ChevronRight size={16} className="text-brand-accent flex-shrink-0 mt-1" />
                                    )}
                                </div>
                            ))}
                        </div>

                        <Link
                            to="/notifications"
                            onClick={() => setNotifOpen(false)}
                            className="block text-center text-sm text-brand-accent py-3 hover:bg-zinc-800"
                        >
                            Δες όλες τις ειδοποιήσεις
                        </Link>
                    </div>
                )}
            </div>

            <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="block rounded-full ring-2 ring-brand-accent cursor-pointer hover:opacity-80 transition-opacity"
                >
                    <Avatar name={user.fullName} avatarUrl={user.avatarUrl} size="w-10 h-10 lg:w-14 lg:h-14" textSize="text-base lg:text-xl" />
                </button>

                {menuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-lg shadow-lg overflow-hidden z-10">
                        <div className="px-4 py-3 border-b border-zinc-700">
                            <p className="text-white text-sm font-semibold truncate">{user.fullName}</p>
                            <p className="text-slate-400 text-xs truncate">{user.email}</p>
                        </div>

                        <Link
                            to="/profile"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                        >
                            <span className="w-32 flex items-center gap-2">
                                <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                                    <User size={16} />
                                </span>
                                Το Προφίλ μου
                            </span>
                        </Link>

                        <Link
                            to="/leaderboard"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                        >
                            <span className="w-32 flex items-center gap-2">
                                <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                                    <Podium size={20} />
                                </span>
                                Κατάταξη
                            </span>
                        </Link>

                        {user.role === 'OWNER' && (
                            <Link
                                to="/my-courts"
                                onClick={() => setMenuOpen(false)}
                                className="flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                            >
                                <span className="w-32 flex items-center gap-2">
                                    <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                                        <MapPin size={16} />
                                    </span>
                                    Τα Γήπεδά μου
                                </span>
                            </Link>
                        )}

                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center px-4 py-2 text-red-400 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                        >
                            <span className="w-32 flex items-center gap-2">
                                <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                                    <LogOut size={16} />
                                </span>
                                Αποσύνδεση
                            </span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default HeaderActions