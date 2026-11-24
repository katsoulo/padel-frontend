import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, MapPin, LogOut, Podium } from "lucide-react";
import Avatar from "./Avatar";
import NotificationBell from "./NotificationBell";

function HeaderActions() {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user'))

    const [menuOpen, setMenuOpen] = useState(false)
    const menuRef = useRef(null)

    //Κλεινει το dropdown οταν κανεις κλικ εξω απο αυτο
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
    }

    if (!user) return null

    return (
        <div className="flex items-center gap-3 sm:gap-4">
            <NotificationBell />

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