import { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2, Plus, X, CalendarClock, BellRing, Phone, Pencil,ChevronDown } from "lucide-react";
import Avatar from "../components/Avatar";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";

// Πόσο συχνά ξανακάνουμε fetch τις κρατήσεις αυτόματα (σε ms) ώστε ο owner
// να βλέπει τις απαντήσεις επιβεβαίωσης των παικτών χωρίς να κάνει manual reload
const AUTO_REFRESH_INTERVAL = 120000 // 2 λεπτα

// Μεταδεδομένα (χρώμα/ετικέτα) για κάθε κατάσταση επιβεβαίωσης παρουσίας παίκτη
const CONFIRMATION_META = {
    PENDING:   { color: 'bg-amber-400',   label: 'Σε αναμονή' },
    CONFIRMED: { color: 'bg-emerald-400', label: 'Επιβεβαίωσε' },
    DECLINED:  { color: 'bg-red-400',     label: 'Δεν θα έρθει' },
}

// Βρίσκει το confirmation record ενός συγκεκριμένου παίκτη (userId) μέσα σε μια κράτηση.
// Επιστρέφει null αν δεν έχει ζητηθεί ποτέ επιβεβαίωση γι' αυτόν τον παίκτη σε αυτή την κράτηση.
const getConfirmationFor = (booking, userId) => {
    if (!userId || !booking.confirmations) return null
    return booking.confirmations.find((c) => c.userId === userId) || null
}

// Επιλογέας ώρας 24ωρης μορφής (ώρα + λεπτά ανά 15'), ανεξάρτητος από τη γλώσσα του browser.
// value / onChange δουλεύουν με string "HH:MM", όπως το type="time"
const MINUTES = ['00', '15', '30', '45']

function TimeSelect24({ value, onChange, maxHour = 22 }) {
    // Ώρες από 09 μέχρι maxHour
    const hours = Array.from({ length: maxHour - 8 }, (_, i) => String(i + 9).padStart(2, '0'))
    const [h = '09', m = '00'] = (value || '09:00').split(':')

    // Αν η υπάρχουσα ώρα είναι εκτός ορίων, την προσθέτουμε ώστε να μη δείχνει λάθος τιμή
    const hourOptions = hours.includes(h) ? hours : [...hours, h].sort()
    const minuteOptions = MINUTES.includes(m) ? MINUTES : [...MINUTES, m].sort()
    const selectClass = "w-full appearance-none p-2.5 pr-8 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none cursor-pointer"

    return (
        <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
                <select value={h} onChange={(e) => onChange(`${e.target.value}:${m}`)} className={selectClass}>
                    {hourOptions.map((hh) => <option key={hh} value={hh}>{hh}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-200" />
            </div>
            <span className="text-slate-400 font-semibold">:</span>
            <div className="relative flex-1">
                <select value={m} onChange={(e) => onChange(`${h}:${e.target.value}`)} className={selectClass}>
                    {minuteOptions.map((mm) => <option key={mm} value={mm}>{mm}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-200" />
            </div>
        </div>
    )
}

function MyCourtBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] =useState(true)
    const [error, setError] = useState('')
    const [activeTab, setActiveTab] = useState('ready') //'έτοιμη' || 'pending' || 'ακυρωμενη' || 'istoriko'
    const [players, setPlayers] = useState([])
    const [selectedPlayer, setSelectedPlayer] = useState({})  // { [matchRequestId]: playerId }
    const [searchQuery, setSearchQuery] = useState('')
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [activeSlot, setActiveSlot] = useState({}) // { [matchRequestId]: team | 'free' }
    const [confirmingBookingId, setConfirmingBookingId] = useState(null) // ποιο αίτημα επιβεβαίωσης είναι σε εξέλιξη (loading state κουμπιού)
    const [searchParams, setSearchParams] = useSearchParams()
    const [highlightedBookingId, setHighlightedBookingId] = useState(null)
    // Επεξεργασία κράτησης (modal)
    const [editingBookingId, setEditingBookingId] = useState(null)
    const [editDate, setEditDate] = useState('')
    const [editStart, setEditStart] = useState('')
    const [editEnd, setEditEnd] = useState('')
    const [editSaving, setEditSaving] = useState(false)
    const [editError, setEditError] = useState('')
    const bookingRefs = useRef({})  //[bookinggId]: HTMElement}
    const highlightHandledRef = useRef(false)// αποφεύγει διπλό trigger σε re-renders



    // Κρατάμε ref για να ξέρουμε αν είναι το πρώτο load (δείχνουμε skeleton)
    // ή ένα σιωπηλό auto-refresh (δεν δείχνουμε skeleton, μόνο ενημερώνουμε δεδομένα)
    const isFirstLoad = useRef(true)

    // silent = true σημαίνει «φόρτωσε στο παρασκήνιο χωρίς να δείξεις loading spinner»
    // το χρησιμοποιούμε στο auto-refresh ώστε να μην τρεμοπαίζει η οθόνη κάθε 30''
    const loadBookings = (silent = false) => {
        if (!silent) setLoading(true)
        apiClient
            .get('/bookings/my-court-bookings', { skipLoading: silent })
            .then((res) => {
                const sorted = [...res.data].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
                setBookings(sorted)
                setError('')
            })
            .catch(() => {
                // Σε σιωπηλό refresh δεν πειράζουμε το error state για να μην πετάγεται
                // μήνυμα λάθους κάθε φορά που αποτυγχάνει ένα background poll
                if (!silent) setError('Δεν ηταν δυνατή η φόρτωση κρατήσεων')
            })
            .finally(() => {
                if (!silent) setLoading(false)
                isFirstLoad.current = false
            })
    }

    useEffect(() => {
        // Αρχικό (κανονικό) φόρτωμα με loading spinner
        loadBookings()
        apiClient.get('/users').then((res) => setPlayers(res.data.filter((u) => u.role === 'PLAYER')))

        // Auto-refresh: κάθε 30'' ξαναφέρνουμε σιωπηλά τις κρατήσεις,
        // ώστε να ενημερώνονται τα badges επιβεβαίωσης χωρίς χειροκίνητο reload
        const interval = setInterval(() => loadBookings(true), AUTO_REFRESH_INTERVAL)
        return () => clearInterval(interval)
    }, [])

    useEffect(() => {
        if (highlightHandledRef.current) return
        const highlightMatch = searchParams.get('highlightMatch')
        if (!highlightMatch || bookings.length === 0) return

        const target = bookings.find((b) => b.matchRequest && String(b.matchRequest.id) === highlightMatch)
        if (!target) return

        highlightHandledRef.current = true
        setActiveTab(getBookingTab(target, new Date()))
        setHighlightedBookingId(target.id)

        // Καθαρίζουμε το query param ώστε ένα refresh να μην ξανατριγκάρει το highlight
        setSearchParams({}, { replace: true })

        // Scroll στην κράτηση μόλις μπει στο DOM (μετά το tab switch)
        setTimeout(() => {
            bookingRefs.current[target.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 100)

        // Αφαιρούμε το οπτικό highlight μετά από λίγο
        setTimeout(() => setHighlightedBookingId(null), 4000)
    }, [bookings, searchParams])

    // Αναζήτηση από το dashboard: /my-court-bookings?q=... γεμίζει το πεδίο και καθαρίζει το URL
    useEffect(() => {
        const q = searchParams.get('q')
        if (q === null) return
        setSearchQuery(q)
        const next = new URLSearchParams(searchParams)
        next.delete('q')
        setSearchParams(next, { replace: true })
    }, [searchParams])

    // Ελέγχει αν υπάρχει περιεχόμενο δεξιά που δεν φαίνεται
    const updateTabsFade = () => {
        const el = tabsRef.current
        if (!el) return
        setShowTabsFade(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    }

    // Τρέχει όταν τελειώσει το loading (τότε εμφανίζονται τα tabs) και σε αλλαγή μεγέθους οθόνης
    useEffect(() => {
        updateTabsFade()
        window.addEventListener('resize', updateTabsFade)
        return () => window.removeEventListener('resize', updateTabsFade)
    }, [loading])

    const handleCancel = async (bookingId) => {
        if (!window.confirm('Σιγουρα θέλεις να ακυρώσεις αυτή ην κράτηση;')) return
        try {
            await apiClient.patch(`/bookings/${bookingId}/cancel`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την ακύρωση')
        }
    }

    // Ο owner ζητάει επιβεβαίωση παρουσίας από όλους τους registered παίκτες μιας κράτησης
    // (δημιουργεί BookingConfirmation PENDING + notification σε καθέναν, backend side)
    const handleRequestConfirmation = async (bookingId) => {
        setError('')
        setConfirmingBookingId(bookingId)
        try {
            await apiClient.post(`/bookings/${bookingId}/request-confirmation`)
            loadBookings(true) // σιωπηλό refresh για να φανούν αμέσως τα badges PENDING
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά το αίτημα επιβεβαίωσης')
        } finally {
            setConfirmingBookingId(null)
        }
    }

    // Ο owner ορίζει χειροκίνητα την παρουσία ενός παίκτη (π.χ. μετά από τηλεφωνική επικοινωνία)
    const handleManualConfirmation = async (bookingId, userId, status) => {
        setError('')
        try {
            await apiClient.patch(`/bookings/${bookingId}/confirmations/${userId}`, { status })
            loadBookings(true)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την ενημέρωση επιβεβαίωσης')
        }
    }

    const handleAddPlayer = async (matchRequestId, team) => {
        const userId = selectedPlayer[matchRequestId]
        if (!userId) return
        setError('')
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/add-player`,
                team ? { userId: parseInt(userId), team } : {userId: parseInt(userId)}
            )
            setActiveSlot((prev) => { const c = {...prev}; delete c[matchRequestId]; return c})
            setSelectedPlayer((prev) => { const c = {...prev}; delete c[matchRequestId]; return c})
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα την προσθήκη παίκη')
        }
    }

    const handleDelete = async (bookingId) => {
        if (!window.confirm('Σιγουρα θέλεις να διαγράψεις οριστικά αυτή την κράτηση από το ιστορικό;')) return
        try {
            await apiClient.delete(`/bookings/${bookingId}`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        }
    }

    const handleRemovePlayer = async (matchRequestId, userId) => {
        if (!window.confirm('Σιγουρα θέλεις να αφαιρέσεις αύτον τον παίκτη;')) return
        setError('')
        try {
            await apiClient.delete(`/matches/open/${matchRequestId}/players/${userId}`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αφαίρεση παίκτη')
        }
    }

    const handleRemoveAnonymousSlot = async (matchRequestId) => {
        setError('')
        try {
            await apiClient.patch(`/matches/open/${matchRequestId}/remove-anonymous-slot`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αφαίρεση θέσης')
        }
    }

    // Αφαίρεση guest (παίκτη χωρίς λογαριασμό) με το id της εγγραφής participant
    const handleRemoveGuest = async (matchRequestId, participantId) => {
        if (!window.confirm('Σίγουρα θέλεις να αφαιρέσεις αυτόν τον guest;')) return
        setError('')
        try {
            await apiClient.delete(`/matches/open/${matchRequestId}/guests/${participantId}`)
            loadBookings(true)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αφαίρεση guest')
        }
    }

    // Ανοίγει το modal και γεμίζει τα πεδία με την τρέχουσα ώρα της κράτησης
    const openEdit = (b) => {
        setEditingBookingId(b.id)
        setEditDate(new Date(b.startTime).toLocaleDateString('sv-SE')) // μορφή YYYY-MM-DD
        setEditStart(new Date(b.startTime).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false }))
        setEditEnd(new Date(b.endTime).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false }))
        setEditError('')
    }

    const closeEdit = () => {
        setEditingBookingId(null)
        setEditError('')
    }
    
    //Από το dashboard: /my-court-bookings?edit=ID ανοίγει κατευθείαν το modal αλλαγής ώρας
    const editHandledRef = useRef(false)
    useEffect(() => {
    if (editHandledRef.current) return
    const editId = searchParams.get('edit')
    if (!editId || bookings.length === 0) return
    const target = bookings.find((b) => String(b.id) === editId)
    if (!target) return
    editHandledRef.current = true
    openEdit(target)
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    setSearchParams(next, { replace: true })
    }, [bookings, searchParams])

    // Αποθηκεύει τη νέα ώρα (καλεί το PATCH /bookings/:id/reschedule)
    const handleSaveTime = async () => {
        const start = new Date(`${editDate}T${editStart}`)
        const end = new Date(`${editDate}T${editEnd}`)
        if (isNaN(start) || isNaN(end)) return setEditError('Συμπλήρωσε ημερομηνία και ώρες')
        if (end <= start) return setEditError('Η ώρα λήξης πρέπει να είναι μετά την ώρα έναρξης')

        setEditSaving(true)
        setEditError('')
        try {
            await apiClient.patch(`/bookings/${editingBookingId}/reschedule`, {
                startTime: start.toISOString(),
                endTime: end.toISOString(),
            })
            loadBookings(true)
            closeEdit()
        } catch (err) {
            setEditError(err.response?.data?.message || 'Σφάλμα κατά την αλλαγή ώρας')
        } finally {
            setEditSaving(false)
        }
    }
    

    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            weekday: 'long', 
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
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

    //Σταθερα χρωματα avatar με βαση το ονομα
    const avatarColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500']
    const getAvatarColor = (name) => {
        if (!name) return 'bg-zinc-600'
        const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
        return avatarColors[sum % avatarColors.length]
    }

    //Σταθερη συνολικη χωρητικότητα αθλήματος(ίδια λογική με το backend getRequiredTeamSize)
    const getFixedCapacity = (courtType) => {
        if (courtType === 'TENNIS') return 2
        if (courtType === 'PADEL') return 4
        return null //Ελευθερο τυπο (5χ5) δεν εχει σταθερη χωρητικοτητα
    }

    //Ποσες θεσεις εχει η δικη σου ομαδα (Τενις/Παντελ εχουν σταθερο διαχωρισμο)
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null
    }

    //Μετατρεπει εναν participant (registered ή guest) σε αντικειμενο "player-like" για εμφανιση.
    //Guests δεν εχουν p.user (null), εχουν μονο guestName.
    const toPlayerLike = (p) => {
        if (!p) return null
        if (p.user) return p.user
        if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined, phone: null }
        return null
    }

    // Ενα κυκλο-θεση παικτη, γεματος με avatar ή κενος.
    // Το `confirmation` (αν υπάρχει) δείχνει την κατάσταση επιβεβαίωσης παρουσίας
    // αυτού του παίκτη ως έγχρωμο δοτάκι πάνω-δεξιά στο avatar, και το τηλέφωνό
    // του από κάτω αν είναι ακόμα σε αναμονή ή δήλωσε πως δεν θα έρθει
    const renderAddableSlot = (player, key, canOpen, team, requestId, canRemove, confirmation, isAnonymous = false) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
            <div className = "relative">
                {isAnonymous ? (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-violet-500 flex items-center justify-center text-white text-lg font-semibold">
                    ?
                </div>
                ) : player ? (
                    player.id ? (
                        <Link to={`/players/${player.id}`}>
                            <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-base sm:text-lg" />
                        </Link>
                    ) : (
                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-base sm:text-lg" />
                    )
                ) : (
                    <div
                        onClick={canOpen ? () => setActiveSlot({...activeSlot, [requestId]: team ?? 'free'}) : undefined}
                        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-dashed flex items-center justify-center transition-colors
                            ${canOpen
                                ? 'border-brand-accent text-brand-accent cursor-pointer hover:bg-brand-accent hover:text-black'
                                : 'border-zinc-600 text-zinc-500'}`}
                    >
                        <Plus size={22} />
                    </div>
                )}
                
                {/* Δοτάκι κατάστασης επιβεβαίωσης παρουσίας - φαίνεται μόνο αν έχει ζητηθεί ποτέ επιβεβαίωση */}
                {confirmation && (
                    <span
                        title={CONFIRMATION_META[confirmation.status]?.label}
                        className={`absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-brand-surface ${CONFIRMATION_META[confirmation.status]?.color}`}
                    />
                )}
            </div>
            <span className="text-slate-300 text-xs sm:text-sm truncate max-w-[80px] sm:max-w-[100px] text-center">
                {isAnonymous ? (
                <span className="text-slate-300">GuestPlayer</span>
                ) : player ? (
                    <>
                        <span className = "block">{player.fullName?.split(' ')[0] || '-'}</span>
                        {player.rating !== undefined && <span className = "block text-slate-300">({player.rating})</span>}
                        {/* Μικρό κλικαρίσιμο εικονίδιο τηλεφώνου φαίνεται όσο υπάρχει ενεργό
                           αίτημα επιβεβαίωσης, χρωματισμένο ανάλογα με την κατάσταση. Το tel: link
                           ανοίγει κατευθείαν κλήση όταν πατηθεί από κινητό */}
                        {confirmation && player.phone && (
                            <a
                                href={`tel:${player.phone}`}
                                onClick={(e) => e.stopPropagation()} 
                                title={`${CONFIRMATION_META[confirmation.status]?.label} — ${player.phone}`}
                                className={`flex items-center justify-center gap-0.5 mt-0.5 ${
                                    confirmation.status === 'DECLINED' ? 'text-red-400 hover:text-red-300'
                                    : confirmation.status === 'CONFIRMED' ? 'text-emerald-400 hover:text-emerald-300'
                                    : 'text-amber-400 hover:text-amber-300'
                                }`}>
                                    <Phone size={11} />
                            </a>
                        )}
                    </>    
                ) : (
                    <span className="text-slate-500">Ελεύθερη</span>
                )}
            </span>    
        </div>
    )


    const statusLabel = {CONFIRMED: 'Ενεργή Κράτηση', CANCELLED: 'Ακυρωμένη'}
    const historyStatusLabel = {CONFIRMED: 'Ολοκληρώθηκε', CANCELLED: 'Ακυρωμένη'}
    const statusColor = {CONFIRMED: 'text-brand-accent', CANCELLED:'text-red-400'}
    // Tabs: δείχνουμε fade δεξιά όσο υπάρχουν κι άλλα tabs που δεν φαίνονται
    const tabsRef = useRef(null)
    const [showTabsFade, setShowTabsFade] = useState(false)

    // Skeleton μόνο στο πρώτο φόρτωμα - στα σιωπηλά auto-refresh δεν ξαναδείχνουμε αυτή την οθόνη
    if (loading && isFirstLoad.current) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    //Ελεγχος οταν τελειωσει ο αγωνας να παει στο ιστορικο
    const now = new Date()
    const history = bookings
        .filter((b) => new Date(b.endTime) < now)
        .sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
    const upcoming = bookings.filter((b) => new Date(b.endTime) >= now)

    //Kατηγοριες μεσα στ επερχομενα
    //εκκρεεμη,ακυρωμενα,ετοιμα
    const pending = upcoming.filter((b) => b.status === 'CONFIRMED' && b.matchRequest && b.matchRequest.status === 'OPEN')
    const cancelled = upcoming.filter((b) => b.status === 'CANCELLED')
    const ready = upcoming.filter((b) => b.status === 'CONFIRMED' && !(b.matchRequest && b.matchRequest.status === 'OPEN'))

    const tabData = { ready, pending, cancelled, history }
    const isHistoryTab = activeTab === 'history'
    const hasActiveFilters = Boolean(searchQuery.trim() || dateFrom || dateTo)

    const applyFilter = (list) => list.filter((b) => {
        const bookingDate = new Date(b.startTime)
        if (dateFrom) {
            const from = new Date(dateFrom)
            from.setHours(0, 0, 0, 0)
            if (bookingDate < from) return false
        }

        if (dateTo) {
            const to = new Date(dateTo)
            to.setHours(23, 59, 59, 999)
            if (bookingDate > to) return false
        }

       if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase()
            // Για το τηλέφωνο συγκρίνουμε μόνο ψηφία, ώστε να βρίσκει και με κενά/παύλες/+30
            const qDigits = q.replace(/\D/g, '')

            // Όλοι όσοι εμπλέκονται στην κράτηση: δημιουργός + συμμετέχοντες (registered και guests)
            const people = [
                b.player,
                ...(b.matchRequest?.participants || []).map(toPlayerLike),
            ].filter(Boolean)

            const matchesPerson = people.some((p) =>
                p.fullName?.toLowerCase().includes(q) ||
                p.email?.toLowerCase().includes(q) ||
                p.phone?.toLowerCase().includes(q) ||
                (qDigits.length >= 3 && p.phone?.replace(/\D/g, '').includes(qDigits))
            )

            const matches =
                b.court?.name?.toLowerCase().includes(q) ||
                b.guestName?.toLowerCase().includes(q) ||
                b.guestPhone?.toLowerCase().includes(q) ||
                (qDigits.length >= 3 && b.guestPhone?.replace(/\D/g, '').includes(qDigits)) ||
                matchesPerson

            if (!matches) return false
        }
        
        return true
    })

    const getBookingTab = (b, now) => {
        const isPast = new Date(b.endTime) < now
        if (isPast) return 'history'
        if (b.status === 'CANCELLED') return 'cancelled'
        if (b.status === 'CONFIRMED' && b.matchRequest && b.matchRequest.status === 'OPEN') return 'pending'
        return 'ready'
    }

    //Αν υπάρχει ενεργό φίλτρο ψάχνουμε σε ΟΛΕΣ τις κρατήσεις (επερχόμενες πρώτα, μετά ιστορικό), αλλιώς δείχνουμε το ενεργό tab
    const visibleBookings = hasActiveFilters
        ? applyFilter([...upcoming, ...history])
        : tabData[activeTab]

    // Η κράτηση που επεξεργαζόμαστε, πάντα από τα φρέσκα δεδομένα ώστε η λίστα παικτών να ενημερώνεται μετά από αφαίρεση
    const editingBooking = bookings.find((x) => x.id === editingBookingId)

    return (
        <div className="relative min-h-screen overflow-hidden ">
            <PageBackground />
            {/* Hero band */}
            <PageHero
                title="Οι Κρατήσεις μου"
                subtitle="Διαχειρίσου τις κρατήσεις και τα ματς σου"
                icon={CalendarClock}
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="bg-brand-surface rounded-lg p-4 mb-6 space-y-4">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Αναζήτηση με γήπεδο, παίκτη, τηλέφωνο ή email..."
                    className="relative z-10 w-full p-3 rounded-lg bg-zinc-800 text-white text-sm placeholder-slate-500 border border-zinc-700 focus:border-brand-accent focus:outline-none transition-colors"
                />

                <div className="relative z-10 grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                        <label className="text-slate-400 text-xs font-medium">Από</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-slate-400 text-xs font-medium">Έως</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                        />
                    </div>
                </div>

                {(dateFrom || dateTo) && (
                    <button
                        onClick={() => { setDateFrom(''); setDateTo('') }}
                        className="text-slate-400 hover:text-white text-xs underline cursor-pointer"
                    >
                        Καθαρισμός ημερομηνιών
                    </button>
                )}
                
                {/* Banner προειδοποίησης όταν υπάρχει τουλάχιστον 1 εκκρεμής κράτηση, ώστε
                να μην περνάει απαρατήρητη - ορατό ανεξαρτήτως ποιο tab είναι ενεργό */}

                {pending.length > 0 && (
                    <div
                        onClick = {() => setActiveTab('pending')}
                        className = "mb-4 px-4 py-3 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 text-sm sm:text-base flex items-center justify-between gap-2 cursor-pointer hover:bg-amber-400/15 transition-colors"
                    >
                        <span>
                            ⚠️ Έχεις {pending.length} {pending.length === 1 ? 'εκκρεμή κράτηση' : 'εκκρεμείς κρατήσεις'} που {pending.length === 1 ? 'χρειάζεται' : 'χρειάζονται'} προσθήκη παικτών
                        </span>
                        <span className = "font-semibold whitespace-nowrap"> Δες τη →</span>
                    </div>
                )}
            
                <div className="relative -mx-4 sm:mx-0 mb-6">
                    <div
                        ref={tabsRef}
                        onScroll={updateTabsFade}
                        className="relative z-10 flex gap-2.5 overflow-x-auto pb-1 px-4 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                    >
                        <button
                            onClick={() => setActiveTab('ready')}
                            className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'ready' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                        >
                            Έτοιμα ({ready.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('pending')}
                            className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'pending' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                        >
                            Εκκρεμή ({pending.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('cancelled')}
                            className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'cancelled' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                        >
                            Ακυρωμένα ({cancelled.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${activeTab === 'history' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-400 hover:bg-zinc-700 cursor-pointer'}`}
                        >
                            Ιστορικό ({history.length})
                        </button>
                    </div>

                    {/* Fade δεξιά: δείχνει ότι υπάρχουν κι άλλα tabs. Κρύβεται όταν φτάσεις στο τέλος και σε μεγάλες οθόνες */}
                    <div
                        className={`pointer-events-none absolute right-0 top-0 bottom-1 w-14 z-20 sm:hidden bg-gradient-to-l from-brand-surface to-transparent transition-opacity duration-200 ${
                            showTabsFade ? 'opacity-100' : 'opacity-0'
                        }`}
                    />
                </div>

                <div className="space-y-3">
                    {hasActiveFilters && (
                        <div className="flex items-center justify-between gap-3 text-sm text-slate-400">
                            <span>
                                {visibleBookings.length} {visibleBookings.length === 1 ? 'αποτέλεσμα' : 'αποτελέσματα'} σε όλες τις κρατήσεις
                            </span>
                            <button
                                onClick={() => { setSearchQuery(''); setDateFrom(''); setDateTo('') }}
                                className="text-brand-accent hover:underline cursor-pointer"
                            >
                                Καθαρισμός αναζήτησης
                            </button>
                        </div>
                    )}
                    
                    {visibleBookings.map((b) => {
                        const isPastBooking = new Date(b.startTime) < now
                        const showStatusLabel = true

                        // Confirmation status του βασικού player (single-player κράτηση, χωρίς matchRequest)
                        const playerConfirmation = getConfirmationFor(b, b.player?.id)

                        const matchRequestSections = b.matchRequest && (() => {
                            const allCurrentPlayers = [b.player, ...b.matchRequest.participants.map(toPlayerLike)].filter(Boolean)
                            const avgRating = allCurrentPlayers.length > 0
                                ? allCurrentPlayers.reduce((sum, p) => sum + (p.rating ?? 1000), 0) / allCurrentPlayers.length
                                : 1000
                            const RATING_RANGE = 100
                            const availablePlayers = players.filter((p) =>
                                p.id !== b.player?.id &&
                                !b.matchRequest.participants.some((part) => part.user?.id === p.id))
                            const suggested = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) <= RATING_RANGE)
                            const others = availablePlayers.filter((p) => Math.abs(p.rating - avgRating) > RATING_RANGE)

                            const totalSpots = b.matchRequest.playersNeeded + 1
                            const ownTeamSize = b.matchRequest.isFriendlyMatchRequest ? null : getOwnTeamSize(b.court?.type)
                            const isOpen = !isPastBooking && b.matchRequest.status === 'OPEN'
                            const canRemovePlayers = !isPastBooking && b.matchRequest.status !== 'CANCELLED'
                            let slotsSection

                           if (ownTeamSize === null) {
                                const allPlayers = [b.player, ...b.matchRequest.participants.map(toPlayerLike)].filter(Boolean)
                                const fixedCapacity = getFixedCapacity(b.court?.type)
                                const spotsLeft = Math.max(totalSpots - allPlayers.length, 0)

                                let anonymousCount = 0
                                let emptyCount

                                if (fixedCapacity !== null) {
                                    anonymousCount = Math.max(fixedCapacity - allPlayers.length - spotsLeft, 0)
                                    emptyCount = spotsLeft
                                } else {
                                    emptyCount = spotsLeft
                                }

                                slotsSection = (
                                    <div className="flex items-start gap-4 sm:gap-8 flex-wrap justify-center w-full">
                                        {allPlayers.map((p, i) => renderAddableSlot(p, p.id ?? i, false, null, b.matchRequest.id, canRemovePlayers, getConfirmationFor(b, p.id)))}
                                        {Array.from({ length: anonymousCount }).map((_, i) =>
                                            renderAddableSlot(null, `anon-${i}`, false, null, b.matchRequest.id, canRemovePlayers, null, true)
                                        )}
                                        {Array.from({ length: emptyCount }).map((_, i) =>
                                            renderAddableSlot(null, `empty-${i}`, isOpen, null, b.matchRequest.id, false)
                                        )}
                                    </div>
                                )
                            } else {
                                const team1Participants = b.matchRequest.participants.filter((p) => p.team === 1)
                                const team2Participants = b.matchRequest.participants.filter((p) => p.team !== 1)

                                const team1Players = [b.player, ...team1Participants.map(toPlayerLike)].filter(Boolean)
                                const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)

                                const team2Players = team2Participants.map(toPlayerLike).filter(Boolean)
                                const team2TotalSpots = totalSpots - ownTeamSize
                                const team2Empty = Math.max(team2TotalSpots - team2Players.length, 0)

                                slotsSection = (
                                    <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 md:gap-20 justify-center w-full">
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Α</span>
                                            <div className="flex items-center gap-3 sm:gap-4">
                                                {team1Players.map((p, i) => renderAddableSlot(p, p.id ?? `t1-${i}`, false, 1, b.matchRequest.id, p.id !== b.player?.id && canRemovePlayers, getConfirmationFor(b, p.id)))}
                                                {Array.from({ length: team1Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t1-empty-${i}`, isOpen, 1, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                        <div className="w-24 h-px sm:w-px sm:h-28 bg-zinc-600 flex-shrink-0 sm:mt-5" />
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Β</span>
                                            <div className="flex items-center gap-3 sm:gap-4">
                                                {team2Players.map((p, i) => renderAddableSlot(p, p.id ?? `t2-${i}`, false, 2, b.matchRequest.id, canRemovePlayers, getConfirmationFor(b, p.id)))}
                                                {Array.from({ length: team2Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t2-empty-${i}`, isOpen, 2, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            }
                            // Συγκεντρωτική λίστα όλων των παικτών (όλων των ομάδων/χωρίς ομάδα) που
                            // έχουν ενεργό αίτημα επιβεβαίωσης παρουσίας αλλά ΔΕΝ έχουν επιβεβαιώσει ακόμα
                            // (PENDING) ή δήλωσαν πως δεν θα έρθουν (DECLINED) - για γρήγορη κλήση χωρίς
                            // να χρειάζεται να ψάχνει ο owner avatar-avatar
                            const needCallList = allCurrentPlayers
                                .map((p) => ({ player: p, confirmation: getConfirmationFor(b, p.id) }))
                                .filter(({player, confirmation}) =>
                                    (confirmation?.status === 'PENDING' || confirmation?.status === 'DECLINED') && player.phone
                                )

                            const infoSection = (
                                <>
                                    <p className="text-brand-accent text-sm sm:text-base font-semibold">
                                        {b.matchRequest.status === 'FULL' ? 'Οι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${b.matchRequest.playersNeeded - b.matchRequest.participants.length} παίκτες`}
                                    </p>
                                    <p className="text-slate-500 text-xs sm:text-sm mb-1">
                                        {b.matchRequest.participants.length + 1}/{b.matchRequest.playersNeeded + 1} θέσεις γεμάτες
                                    </p>
                                </>
                            )

                            const teamsSection = (
                                <div className="w-full flex flex-col">
                                    {slotsSection}

                                    {/* Β: Συγκεντρωτική λίστα τηλεφώνων για γρήγορη κλήση - μόνο όσοι
                                        δεν έχουν επιβεβαιώσει ή δήλωσαν πως δεν θα έρθουν */}
                                    {needCallList.length > 0 && (
                                        <div className = "mt-3 pt-3 border-t border-zinc-800 flex flex-col gap-1.5">
                                            <span className = "text-slate-500 text-xs font-semibold uppercase tracking-wide">
                                                Χρειάζονται κλήση
                                            </span>
                                            {needCallList.map(({player, confirmation}) => (
                                                <div key={player.id} className="flex items-center gap-x-10 gap-y-1.5 flex-wrap">
                                                    <a
                                                        href={`tel:${player.phone}`}
                                                        className={`flex items-center gap-1.5 text-xs sm:text-sm w-fit ${
                                                            confirmation.status === 'DECLINED' ? 'text-red-400 hover:text-red-300' : 'text-amber-400 hover:text-amber-300'
                                                        }`}
                                                    >
                                                        <Phone size={12} />
                                                        {player.fullName} - {player.phone}
                                                        <span className="text-slate-500">({CONFIRMATION_META[confirmation.status]?.label})</span>
                                                    </a>
                                                    <button
                                                        onClick={() => handleManualConfirmation(b.id, player.id, 'CONFIRMED')}
                                                        className="text-xs font-semibold px-2 py-0.5 rounded border border-emerald-400/40 text-emerald-400 hover:bg-emerald-400 hover:text-black transition-colors cursor-pointer"
                                                    >
                                                        ✓ Επιβεβαίωσε
                                                    </button>
                                                    {confirmation.status === 'PENDING' && (
                                                        <button
                                                            onClick={() => handleManualConfirmation(b.id, player.id, 'DECLINED')}
                                                            className="text-xs font-semibold px-2 py-0.5 rounded border border-red-400/40 text-red-400 hover:bg-red-400 hover:text-black transition-colors cursor-pointer"
                                                        >
                                                            ✕ Δεν θα έρθει
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {isOpen && activeSlot[b.matchRequest.id] !== undefined && (
                                        <div className="flex flex-wrap gap-2 mt-3 items-center bg-zinc-800/50 p-2 rounded">
                                            <span className="text-slate-400 text-xs whitespace-nowrap">
                                                {activeSlot[b.matchRequest.id] === 1 ? 'Ομάδα Α:' : activeSlot[b.matchRequest.id] === 2 ? 'Ομάδα Β:' : 'Παίκτης:'}
                                            </span>
                                            <select
                                                value={selectedPlayer[b.matchRequest.id] || ''}
                                                onChange={(e) => setSelectedPlayer({...selectedPlayer, [b.matchRequest.id]: e.target.value})}
                                                className="flex-1 min-w-[140px] p-1.5 rounded bg-zinc-800 text-white text-sm cursor-pointer"
                                            >
                                                <option value="">Επιλέξτε παίκτη</option>
                                                {suggested.length > 0 && (
                                                    <optgroup label="Κοντινό Elo">
                                                        {suggested.map((p) => (
                                                            <option key={p.id} value={p.id}>{p.fullName} ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                                {others.length > 0 && (
                                                    <optgroup label="Άλλοι παίκτες">
                                                        {others.map((p) => (
                                                            <option key={p.id} value={p.id}>{p.fullName} ({p.rating})</option>
                                                        ))}
                                                    </optgroup>
                                                )}
                                            </select>
                                            <button
                                                onClick={() => {
                                                    const team = activeSlot[b.matchRequest.id]
                                                    handleAddPlayer(b.matchRequest.id, team === 'free' ? undefined : team)
                                                }}
                                                className="bg-brand-accent hover:bg-brand-accent-hover text-black px-3 py-1.5 rounded text-sm font-semibold cursor-pointer"
                                            >
                                                Πρόσθεσε
                                            </button>
                                            <button
                                                onClick={() => setActiveSlot((prev) => { const c = {...prev}; delete c[b.matchRequest.id]; return c })}
                                                className="text-slate-400 hover:text-white text-sm px-2 cursor-pointer"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )

                            return { infoSection, teamsSection }
                        })()

                        return (
                            <div 
                                key={b.id}
                                ref={(el) => {bookingRefs.current[b.id] = el }} 
                                className={`group relative bg-brand-surface rounded-xl border overflow-hidden transition-all ring-1 [@media(hover:hover)]:hover:border-brand-accent/30 [@media(hover:hover)]:hover:bg-zinc-800/80 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-lg [@media(hover:hover)]:hover:shadow-black/40 ${
                                    highlightedBookingId === b.id
                                        ? 'border-brand-accent ring-2 ring-brand-accent animate-pulse'
                                        : 'border-white/5 ring-brand-accent/20'
                                }`}
                            >
                                {/*Status accent bar */}
                                <div className = {`absolute left-0 top-0 bottom-0 w-1 ${
                                    b.status === 'CANCELLED' ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'
                                }`}
                                 />
                                {/* Κουμπί επεξεργασίας πάνω δεξιά: διακριτικό περίγραμμα, accent στο hover */}
                                {!isPastBooking && b.status === 'CONFIRMED' && (
                                    <button
                                        onClick={() => openEdit(b)}
                                        title="Επεξεργασία κράτησης"
                                        aria-label="Επεξεργασία κράτησης"
                                        className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg text-brand-accent border border-brand-accent/40 hover:bg-brand-accent hover:text-black transition-colors cursor-pointer"
                                    >
                                        <Pencil size={16} />
                                    </button>
                                )}
                                <div className = "p-4 sm:p-5 pl-5 sm:pl-6 flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap pr-8">
                                            <h2 className="text-white font-semibold text-base sm:text-lg">{b.court?.name}</h2>
                                            {b.matchRequest && (
                                                <span className={`text-xs sm:text-sm font-semibold px-2 py-0.5 rounded-full border ${
                                                    b.matchRequest.isFriendlyMatchRequest
                                                        ? 'bg-zinc-700 text-slate-300 border-white/10'
                                                        : 'bg-brand-accent/10 text-brand-accent border-brand-accent/20'
                                                }`}>
                                                    {b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-slate-400 text-sm sm:text-base mt-1">
                                            {formatRelative(b.startTime)}-{new Date(b.endTime).toLocaleTimeString('el-GR', {hour: '2-digit', minute: '2-digit', hour12: false})}
                                        </p>
                                        {b.player ? (
                                            <>
                                                <p className="text-slate-400 text-sm sm:text-base flex items-center gap-1.5 flex-wrap">
                                                    Παίκτης:{' '}
                                                    <Link to={`/players/${b.player.id}`} className="text-brand-accent hover:underline">
                                                        {b.player.fullName}
                                                    </Link>
                                                    {/* Μικρό δοτάκι κατάστασης επιβεβαίωσης, δίπλα στο όνομα, μόνο για single-player κρατήσεις */}
                                                    {playerConfirmation && (
                                                        <span
                                                            title={CONFIRMATION_META[playerConfirmation.status]?.label}
                                                            className={`w-2 h-2 rounded-full ${CONFIRMATION_META[playerConfirmation.status]?.color}`}
                                                        />
                                                    )}
                                                </p>
                                                <p className="text-slate-500 text-xs sm:text-sm">
                                                    {' '}({b.player.email})
                                                </p>
                                                {/* Τηλέφωνο φαίνεται εδώ όταν ο παίκτης δεν έχει ακόμα επιβεβαιώσει παρουσία */}
                                                {playerConfirmation && b.player.phone && (
                                                    <p className={`text-xs sm:text-sm ${
                                                        playerConfirmation.status === 'DECLINED' ? 'text-red-400' 
                                                        : playerConfirmation.status === 'CONFIRMED' ? 'text-emerald-400'
                                                        : 'text-amber-400'
                                                    }`}>
                                                        📞 {b.player.phone} — {CONFIRMATION_META[playerConfirmation.status]?.label}
                                                    </p>
                                                )}
                                                {playerConfirmation && playerConfirmation.status !== 'CONFIRMED' && (
                                                    <button
                                                        onClick={() => handleManualConfirmation(b.id, b.player.id, 'CONFIRMED')}
                                                        className="mt-1 text-xs font-semibold px-2 py-0.5 rounded border border-emerald-400/40 text-emerald-400 hover:bg-emerald-400 hover:text-black transition-colors cursor-pointer"
                                                    >
                                                        ✓ Επιβεβαίωσε χειροκίνητα
                                                    </button>
                                                )}
                                            </>
                                        ) : b.guestName ? (
                                            <>
                                                <p className="text-slate-400 text-sm sm:text-base">
                                                    Πελάτης: <span className="text-brand-accent">{b.guestName}</span>
                                                    <span className="text-slate-500 text-xs ml-1.5">(τηλεφωνική)</span>
                                                </p>
                                                {b.guestPhone && (
                                                    <p className="text-slate-500 text-xs sm:text-sm">
                                                        {' '}({b.guestPhone})
                                                    </p>
                                                )}
                                            </>
                                        ) : null}
                                    
                                        {showStatusLabel && (
                                            <div className =  "flex items-center gap-1.5 mt-1">
                                                <span className = {`w-1.5 h-1.5 rounded-full ${
                                                    b.status === 'CANCELLED' ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'
                                                }`} />
                                                <p className ={`text-sm sm:text-base font-medium ${statusColor[b.status]}`}>
                                                    {(isPastBooking ? historyStatusLabel : statusLabel)[b.status] || b.status}
                                                </p>
                                            </div>
                                        )}
                                        {matchRequestSections && (
                                            <div className="mt-2 pt-2 border-t border-zinc-800">
                                                {matchRequestSections.infoSection}
                                            </div>
                                        )}
                                    </div>

                                    {matchRequestSections && (
                                        <div className="flex-1 flex justify-center overflow-x-auto mb-6">
                                            {matchRequestSections.teamsSection}
                                        </div>
                                    )}

                                    {/* Κουμπιά ενεργειών: Ζήτησε επιβεβαίωση + Ακύρωση, μόνο για επερχόμενες επιβεβαιωμένες κρατήσεις */}
                                    {!isPastBooking && b.status === 'CONFIRMED' && (
                                        <div className="flex flex-col gap-2 w-full lg:w-auto flex-shrink-0 self-stretch lg:self-center">
                                            <button
                                                onClick={() => handleRequestConfirmation(b.id)}
                                                disabled={confirmingBookingId === b.id}
                                                className="flex items-center justify-center gap-1.5 bg-brand-accent/10 [@media(hover:hover)]:hover:bg-brand-accent/20 text-brand-accent border border-brand-accent/30 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                <BellRing size={15} />
                                                {confirmingBookingId === b.id ? 'Αποστολή...' : 'Ζήτησε επιβεβαίωση'}
                                            </button>
                                            <button
                                                onClick={() => handleCancel(b.id)}
                                                className="bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white border border-white/10 hover:border-brand-accent px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                                            >
                                                Ακύρωση
                                            </button>
                                        </div>
                                    )}
                                    {isPastBooking && b.status === 'CANCELLED' && (
                                        <button
                                            onClick={() => handleDelete(b.id)}
                                            className="bg-zinc-800 hover:bg-zinc-700 text-slate-400 hover:text-white border border-transparent hover:border-brand-accent p-2.5 rounded-lg transition-colors cursor-pointer flex-shrink-0 self-end lg:self-center"
                                            title="Διαγραφή"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {visibleBookings.length === 0 && !error && (
                    <p className="text-slate-400 text-sm sm:text-base">
                        {hasActiveFilters
                            ? 'Δεν βρέθηκαν κρατήσεις που να ταιριάζουν με τα φίλτρα'
                            : (isHistoryTab ? 'Δεν υπάρχουν παλαιότερες κρατήσεις.' : 'Δεν υπάρχουν  κρατήσεις σε αυτή τη κατηγορία.')}
                    </p>
                )}
            </div>
            {/* Modal επεξεργασίας κράτησης */}
            {editingBooking && (
                <div
                    onClick={closeEdit}
                    className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 cursor-pointer"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-lg shadow-black/40 cursor-default"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
                            <div>
                                <p className="text-white font-semibold">Επεξεργασία κράτησης</p>
                                <p className="text-slate-400 text-xs">{editingBooking.court?.name}</p>
                            </div>
                            <button onClick={closeEdit} className="text-slate-400 hover:text-white cursor-pointer">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Αλλαγή ώρας */}
                        <div className="px-5 py-4 border-b border-zinc-800 space-y-3">
                            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide">Ημερομηνία & ώρα</p>
                            <input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                className="w-full p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex flex-col gap-1">
                                    <label className="text-slate-400 text-xs">Έναρξη</label>
                                    <TimeSelect24 value={editStart} onChange={setEditStart} maxHour={22} />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-slate-400 text-xs">Λήξη</label>
                                    <TimeSelect24 value={editEnd} onChange={setEditEnd} maxHour={23} />
                                </div>
                            </div>
                            {editError && <p className="text-red-400 text-sm">{editError}</p>}
                            <button
                                onClick={handleSaveTime}
                                disabled={editSaving}
                                className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black py-2.5 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {editSaving ? 'Αποθήκευση...' : 'Αποθήκευση ώρας'}
                            </button>
                        </div>

                        {/* Παίκτες */}
                        {editingBooking.matchRequest && (
                            <div className="px-5 py-4">
                                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">Παίκτες</p>
                                <div className="divide-y divide-zinc-800">

                                    {/* Ο δημιουργός δεν αφαιρείται, αν θες να φύγει ακυρώνεις την κράτηση */}
                                    {editingBooking.player && (
                                        <div className="py-2.5 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Avatar name={editingBooking.player.fullName} avatarUrl={editingBooking.player.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                <span className="text-slate-200 text-sm truncate">{editingBooking.player.fullName}</span>
                                            </div>
                                            <span className="text-slate-500 text-xs flex-shrink-0">Δημιουργός</span>
                                        </div>
                                    )}

                                    {/* Συμμετέχοντες (registered + guests) */}
                                    {editingBooking.matchRequest.participants.map((part) => {
                                        const p = toPlayerLike(part)
                                        if (!p) return null
                                        return (
                                            <div key={part.id} className="py-2.5 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                    <span className="text-slate-200 text-sm truncate">{p.fullName}</span>
                                                    {!p.id && <span className="text-slate-500 text-xs">(guest)</span>}
                                                </div>
                                                <button
                                                    onClick={() => p.id
                                                        ? handleRemovePlayer(editingBooking.matchRequest.id, p.id)
                                                        : handleRemoveGuest(editingBooking.matchRequest.id, part.id)}
                                                    className="flex-shrink-0 text-red-400 hover:text-red-300 text-xs font-semibold cursor-pointer"
                                                >
                                                    Αφαίρεση
                                                </button>
                                            </div>
                                        )
                                    })}

                                    {/* Ανώνυμες θέσεις (μωβ "?") - μόνο σε φιλικά PADEL/TENNIS και όσο το αίτημα είναι OPEN */}
                                    {(() => {
                                        const mr = editingBooking.matchRequest
                                        const cap = getFixedCapacity(editingBooking.court?.type)
                                        const anon = mr.isFriendlyMatchRequest && cap !== null && mr.status === 'OPEN'
                                            ? Math.max(cap - (mr.playersNeeded + 1), 0)
                                            : 0
                                        return Array.from({ length: anon }).map((_, i) => (
                                            <div key={`anon-${i}`} className="py-2.5 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-white text-xs font-semibold">?</div>
                                                    <span className="text-slate-200 text-sm">GuestPlayer</span>
                                                </div>
                                                <button
                                                    onClick={() => handleRemoveAnonymousSlot(mr.id)}
                                                    className="flex-shrink-0 text-red-400 hover:text-red-300 text-xs font-semibold cursor-pointer"
                                                >
                                                    Αφαίρεση
                                                </button>
                                            </div>
                                        ))
                                    })()}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

export default MyCourtBookingsPage
