import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Bell, LogOut, User, CheckCheck, ChevronRight } from "lucide-react";
import apiClient from "../api/client";

function DashboardPage() {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user'))
    const [menuOpen, setMenuOpen] = useState(false)
    const [notifOpen, setNotifOpen] = useState(false)
    const [notifications, setNotifications] = useState([])
    const menuRef = useRef(null)
    const notifRef = useRef(null)

    const unreadCount = notifications.filter((n) =>!n.isRead).length

    //Παιρνει τα αρχικα απο το ονομα (πχ "Alex User" -> "AU")
    const getInitials = (name) => {
      if (!name) return '?'
      return name
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0].toUpperCase())
        .slice(0, 2)
        .join('')
    }

    //Φερνει τον αριθμο ων αδιαβαστων ειδοποιησεων
    useEffect(() => {
      apiClient
        .get('/notifications')
        .then((res) => setNotifications(res.data))
        .catch(() => {})
    }, [])

    //Μορφοποιηση ωρας σαν στο NotificationsPage (Σημερα/Χθες/πληρης ημερομηνια)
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
        return date.toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Κλικ σε ειδοποιηση απο το dropdown: μαρκαρισμα ως διαβασμενη + navigation αν εχει booking
    const handleNotifClick = (n) => {
        if (!n.isRead) {
            apiClient.patch(`/notifications/${n.id}/read`).catch(() => {})
            setNotifications((prev) =>
                prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
            )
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
    }

    
    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
    }
    
    //Κλεινει τα dropdown οταν κανεις κλικ εξω απο αυτο
    useEffect (() => {
      const handleClickOutside = (e) => {
        if (menuRef.current && !menuRef.current.contains(e.target)) {
          setMenuOpen(false)
        }
         if (notifRef.current && !notifRef.current.contains(e.target)) {
          setNotifOpen(false)
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    },  [])

    //Δειχνουμε μονο τις 5 πιο πρόσφατες στο dropdown
    const recentNotifications = notifications.slice(0, 5)

    return (
        <div className="min-h-screen bg-brand-bg p-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-2xl font-bold text-white">
              Καλώς ήρθες, {user.fullName} <span className = "text-brand-accent">({user.role})</span>
            </h1>
            <div className = "flex items-center gap-4">
              <div className = "relative" ref = {notifRef}>
                <button
                  onClick = {() => setNotifOpen((prev) => !prev)}
                  className = "relative text-slate-300 hover:text-brand-accent cursor-pointer"
                >
                  <Bell size = {28} />
                  {unreadCount > 0 && (
                    <span className = "absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center ring-2 ring-brand-bg">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className = "absolute right-0 mt-2 w-80 bg-brand-surface rounded-lg shadow-lg overflow-hidden z-10">
                    <div className = "flex justify-between items-center px-4 py-3 border-b border-zinc-700">
                      <p className = "text-white text-sm font-semibold">Ειδοποιήσεις</p>
                      {unreadCount > 0 && (
                        <button
                          onClick = {handleMarkAllRead}
                          className = "text-xs text-slate-400 hover:text-brand-accent cursor-pointer inline-flex items-center gap-1"
                        >
                          <CheckCheck size = {14} />
                          Όλα διαβασμένα
                        </button>
                      )}
                    </div>

                    <div className = "max-h-80 overflow-y-auto">
                      {recentNotifications.length === 0 && (
                        <p className = "text-slate-400 text-sm px-4 py-6 text-center">Δεν υπάρχουν ειδοποιήσεις</p>
                      )}
                      {recentNotifications.map((n) => (
                        <div
                          key = {n.id}
                          onClick = {() => handleNotifClick(n)}
                          className = {`flex items-start gap-2 px-4 py-3 border-b border-zinc-800 cursor-pointer hover:bg-zinc-800 ${
                            n.isRead ? '' : 'bg-zinc-800/40'
                          }`}
                        >
                          {!n.isRead && (
                            <span className = "inline-block w-2 h-2 rounded-full bg-brand-accent mt-1.5 flex-shrink-0" />
                          )}
                          <div className = "flex-1 min-w-0">
                            <p className = {`text-sm leading-snug ${n.isRead ? 'text-slate-400' : 'text-white'}`}>
                              {n.message}
                            </p>
                            <p className = "text-slate-500 text-xs mt-1">{formatRelative(n.createdAt)}</p>
                          </div>
                          {n.booking && (
                            <ChevronRight size = {16} className = "text-brand-accent flex-shrink-0 mt-1" />
                          )}
                        </div>
                      ))}
                    </div>

                    <Link
                      to = "/notifications"
                      onClick = {() => setNotifOpen(false)}
                      className = "block text-center text-sm text-brand-accent py-3 hover:bg-zinc-800"
                    >
                      Δες όλες τις ειδοποιήσεις
                    </Link>
                  </div>
                )}
              </div>

              <div className = "relative" ref = {menuRef}>
                <button
                  onClick = {() => setMenuOpen((prev) => !prev)} 
                  className = "w-11 h-11 rounded-full bg-brand-accent text-black font-bold text-base flex items-center justify-center cursor-pointer hover:bg-brand-accent-hover"
                >
                  {getInitials(user.fullName)} 
                </button>

                {menuOpen && (
                  <div className = "absolute right-0 mt-2 w-56 bg-brand-surface rounded-lg shadow-lg overflow-hidden z-10">
                    <div className = "px-4 py-3 border-b border-zinc-700">
                      <p className = "text-white text-sm font-semibold truncate">{user.fullName}</p>
                      <p className = "text-slate-400 text-xs truncate">{user.email}</p>
                    </div>
                    
                    <Link
                      to = "/profile"
                      onClick = {() => setMenuOpen(false)}
                      className = "flex items-center justify-center gap-2 px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                    >
                      <User size = {16} />
                      To Προφίλ μου
                    </Link>
                    <button
                      onClick = {handleLogout}
                      className = "w-full flex items-center justify-center gap-2 px-4 py-2 text-red-400 hover:bg-zinc-800 cursor-pointer whitespace-nowrap cursor-pointer"
                    >
                      <LogOut size = {16} />
                      Αποσύνδεση
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <p className="text-slate-400">
            {user.role === 'PLAYER' && (
              <Link to="/courts" className="inline-block bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                 Δες Γήπεδα
              </Link>
            )}
            {user.role === 'PLAYER' && (
              <Link to = "/matches/request" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Ζήτησε Μάτς
              </Link>
            )}
            {user.role === 'PLAYER' && (
                <Link to = "/matches/open" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                  Ανοιχτές θέσεις
                </Link>
              )}
            {user.role === 'PLAYER' && (
              <Link to = "/my-bookings" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Οι κρατήσεις μου
              </Link>
            )}
            {user.role === 'OWNER' && (
              <Link to = "/my-court-bookings" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Κρατήσεις στα Γήπεδά μου
              </Link>
            )}
            {user.role === 'OWNER' && (
              <Link to = "/matches/register" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Καταγραφή Ματς
              </Link>
            )}
            {user.role === 'OWNER' && (
              <Link to ="/my-courts" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Tα γήπεδά μου
              </Link>
            )}
            <Link to="/leaderboard" className="inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
              Κατάταξη
            </Link>
          </p>
        </div>
    )
}


export default DashboardPage
