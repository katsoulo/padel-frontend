import { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import apiClient from "../api/client";
import { Trash2, Plus, X, CalendarClock, BellRing, Phone, Pencil, ChevronDown, Check, Clock, Search, CalendarDays } from "lucide-react";
import Avatar from "../components/Avatar";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import TopGlowLine from "../components/TopGlowLine";
import AddPlayerModal from "../components/AddPlayerModal";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";

// Πόσο συχνά ξανακάνουμε fetch τις κρατήσεις αυτόματα (σε ms) ώστε ο owner
// να βλέπει τις απαντήσεις επιβεβαίωσης των παικτών χωρίς να κάνει manual reload
const AUTO_REFRESH_INTERVAL = 120000 // 2 λεπτα
const HISTORY_FIRST_PAGE = 10   // πρώτη εμφάνιση ιστορικού
const HISTORY_PAGE_SIZE = 20    // πόσες ακόμα ανοίγει το «Εμφάνισε περισσότερα»
// Κινητό/tablet (αφής): το τηλέφωνο γίνεται link και πατώντας το ξεκινά κλήση. Στον υπολογιστή μένει απλό κείμενο
const IS_TOUCH_DEVICE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true

// Μεταδεδομένα (χρώμα/ετικέτα) για κάθε κατάσταση επιβεβαίωσης παρουσίας παίκτη
const CONFIRMATION_META = {
    PENDING:   { color: 'bg-amber-400',   label: 'Σε αναμονή' },
    CONFIRMED: { color: 'bg-emerald-400', label: 'Επιβεβαίωσε' },
    DECLINED:  { color: 'bg-red-400',     label: 'Δεν θα έρθει' },
}

// Χρώματα κειμένου ανά κατάσταση επιβεβαίωσης (για τις γραμμές της λίστας επιβεβαιώσεων)
const CONFIRMATION_TEXT = {
    PENDING:   'text-amber-400',
    CONFIRMED: 'text-emerald-400',
    DECLINED:  'text-red-400',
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


// Μικρά κουμπιά χειροκίνητης επιβεβαίωσης παρουσίας (✓ επιβεβαίωσε, ✕ δεν θα έρθει - το ✕ μόνο όσο είναι σε αναμονή)
function ConfirmButtons({ status, onConfirm, onDecline }) {
    return (
        <div className="flex items-center gap-1">
            <button
                type="button"
                onClick={onConfirm}
                title="Επιβεβαίωσε χειροκίνητα"
                aria-label="Επιβεβαίωσε χειροκίνητα"
                className="w-11 h-11 flex items-center justify-center rounded-lg border border-emerald-400/40 text-emerald-400 hover:bg-emerald-400 hover:text-black transition-colors cursor-pointer"
            >
                <Check size={18} />
            </button>
            {status === 'PENDING' && (
                <button
                    type="button"
                    onClick={onDecline}
                    title="Δεν θα έρθει"
                    aria-label="Δεν θα έρθει"
                    className="w-11 h-11 flex items-center justify-center rounded-lg border border-red-400/40 text-red-400 hover:bg-red-400 hover:text-black transition-colors cursor-pointer"
                >
                    <X size={18} />
                </button>
            )}
        </div>
    )
}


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

// Βοηθητικά για ώρες / ημερομηνίες / ομαδοποίηση ανά μέρα
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
const ymd = (d) => new Date(d).toLocaleDateString('sv-SE') // YYYY-MM-DD (τοπική ώρα)
const fmtShort = (s) => (s ? s.split('-').reverse().slice(0, 2).join('/') : '…') // 2026-11-26 -> 26/11

const dayLabel = (iso) => {
    const d = new Date(iso)
    const now = new Date()
    const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
    const full = d.toLocaleDateString('el-GR', {
        weekday: 'long', day: 'numeric', month: 'long',
        ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    })
    if (diff === 0) return `Σήμερα · ${full}`
    if (diff === 1) return `Αύριο · ${full}`
    return full
}

// Ομαδοποιεί μια ήδη ταξινομημένη λίστα κρατήσεων σε διαδοχικές ομάδες ανά ημέρα
const groupByDay = (list) => {
    const groups = []
    list.forEach((b) => {
        const key = new Date(b.startTime).toDateString()
        const last = groups[groups.length - 1]
        if (last && last.key === key) last.items.push(b)
        else groups.push({ key, label: dayLabel(b.startTime), items: [b] })
    })
    return groups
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
    const [showDates, setShowDates] = useState(false) // ανοίγει τα πεδία Από/Έως
    const [activeSlot, setActiveSlot] = useState({}) // { [matchRequestId]: team | 'free' }
    const [confirmingBookingId, setConfirmingBookingId] = useState(null) // ποιο αίτημα επιβεβαίωσης είναι σε εξέλιξη (loading state κουμπιού)
    const [searchParams, setSearchParams] = useSearchParams()
    const [highlightedBookingId, setHighlightedBookingId] = useState(null)
    const [historyVisible, setHistoryVisible] = useState(HISTORY_FIRST_PAGE) // πόσες κρατήσεις ιστορικού εμφανίζονται (10, μετά +20 κάθε φορά)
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
        const pastNewestFirst = bookings.filter((x) => new Date(x.endTime) < new Date()).sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
        const pastIndex = pastNewestFirst.findIndex((x) => x.id === target.id)
        if (pastIndex >= 0) setHistoryVisible((v) => Math.max(v, pastIndex + 1))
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

    const handleAddPlayer = async (matchRequestId, team, party = {}) => {
        const userId = selectedPlayer[matchRequestId]
        if (!userId) return
        setError('')
        try {
            const body = team ? { userId: parseInt(userId), team } : { userId: parseInt(userId) }
            if (party.teammateIds?.length) body.teammateIds = party.teammateIds
            if (party.teammateGuestNames?.length) body.teammateGuestNames = party.teammateGuestNames
            await apiClient.post(`/matches/open/${matchRequestId}/add-player`, body)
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
        if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined, phone: null, addedById: p.addedById ?? null }
        return null
    }

    // Ενα κυκλο-θεση παικτη, γεματος με avatar ή κενος.
    // Το `confirmation` (αν υπάρχει) δείχνει την κατάσταση επιβεβαίωσης παρουσίας
    // αυτού του παίκτη ως έγχρωμο δοτάκι πάνω-δεξιά στο avatar, και το τηλέφωνό
    // του από κάτω αν είναι ακόμα σε αναμονή ή δήλωσε πως δεν θα έρθει
    const renderAddableSlot = (player, key, canOpen, team, requestId, canRemove, confirmation, isAnonymous = false, bookingId = null, label = null, isCreator = false) => (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0 w-20 sm:w-24">
            <div className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full ${isCreator ? 'ring-2 ring-brand-accent ring-offset-2 ring-offset-brand-surface' : ''}`}>
                {isAnonymous ? (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-violet-500 flex items-center justify-center text-white text-lg font-semibold">
                    ?
                </div>
                ) : player ? (
                    player.id ? (
                        <Link to={`/players/${player.id}`} className="block">
                            <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-base sm:text-lg" />
                        </Link>
                    ) : (
                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-14 h-14 sm:w-16 sm:h-16" textSize="text-base sm:text-lg" />
                    )
                ) : (
                    <div
                        onClick={canOpen ? () => { setError(''); setActiveSlot({...activeSlot, [requestId]: team ?? 'free'}) } : undefined}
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
            <span className="text-slate-300 text-xs sm:text-sm truncate max-w-full text-center">
                {isAnonymous ? (
                <>
                    <span className="block text-slate-300">GuestPlayer</span>
                    {/* Ποιος πρόσθεσε τον guest: σε παρένθεση από κάτω (όπως το rating) */}
                    {label && (label.startsWith('(')
                        ? <span className="block text-slate-300" title={`Προστέθηκε από ${label.slice(1, -1)}`}>{label}</span>
                        : <span className="block text-xs text-slate-500">{label}</span>)}
                </>
                ) : player ? (
                    <>
                        <span className = "block" title={player.email}>{player.fullName?.split(' ')[0] || '-'}</span>
                        {player.rating !== undefined && <span className = "block text-slate-300">({player.rating})</span>}
                        {label && (label.startsWith('(')
                        ? <span className="block text-slate-300" title={`Προστέθηκε από ${label.slice(1, -1)}`}>{label}</span>
                        : <span className="block text-xs text-slate-500">{label}</span>)}
                    </>    
                ) : (
                    <span className="text-slate-500">Ελεύθερη</span>
                )}
            </span>    
            {/* Παρουσία: τηλέφωνο + χειροκίνητη επιβεβαίωση, ακριβώς κάτω από τον παίκτη που δεν έχει επιβεβαιώσει */}
            {bookingId != null && confirmation && confirmation.status !== 'CONFIRMED' && player?.id && (
                <div className="flex flex-col items-center gap-1">
                    {player.phone && (
                        <a
                            href={IS_TOUCH_DEVICE ? `tel:${player.phone}` : undefined}
                            onClick={(e) => e.stopPropagation()}
                            title={CONFIRMATION_META[confirmation.status]?.label}
                            className={`flex items-center gap-1 text-xs ${IS_TOUCH_DEVICE ? 'py-1 underline underline-offset-2' : 'cursor-default'} ${CONFIRMATION_TEXT[confirmation.status]}`}
                        >
                            <Phone size={10} />
                            {player.phone}
                        </a>
                    )}
                    <ConfirmButtons
                        status={confirmation.status}
                        onConfirm={() => handleManualConfirmation(bookingId, player.id, 'CONFIRMED')}
                        onDecline={() => handleManualConfirmation(bookingId, player.id, 'DECLINED')}
                    />
                </div>
            )}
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
        : isHistoryTab ? history.slice(0, historyVisible) : tabData[activeTab]

    // Η κράτηση που επεξεργαζόμαστε, πάντα από τα φρέσκα δεδομένα ώστε η λίστα παικτών να ενημερώνεται μετά από αφαίρεση
    const editingBooking = bookings.find((x) => x.id === editingBookingId)

    const tabs = [
        { id: 'ready', label: 'Έτοιμα', count: ready.length },
        { id: 'pending', label: 'Εκκρεμή', count: pending.length, warn: pending.length > 0 },
        { id: 'cancelled', label: 'Ακυρωμένα', count: cancelled.length },
        { id: 'history', label: 'Ιστορικό', count: history.length },
    ]

    // Γρήγορα φίλτρα ημερομηνίας
    const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d) }
    const quickRanges = [
        { id: 'today', label: 'Σήμερα', from: plusDays(0), to: plusDays(0) },
        { id: 'tomorrow', label: 'Αύριο', from: plusDays(1), to: plusDays(1) },
        { id: 'week', label: 'Αυτή την εβδομάδα', from: plusDays(0), to: plusDays(6) },
    ]
    const isRangeActive = (r) => dateFrom === r.from && dateTo === r.to
    const chipBase = 'h-11 px-3.5 rounded-[10px] border text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer'
    const chipOn = 'bg-brand-accent/15 border-brand-accent text-brand-accent'
    const chipOff = 'bg-brand-surface border-zinc-700 text-slate-300 hover:border-brand-accent/50'

    return (
        <div className="relative min-h-screen overflow-hidden ">
            <PageBackground />
            {/* Hero band */}
            <PageHero
                title="Οι Κρατήσεις μου"
                subtitle="Διαχειρίσου τις κρατήσεις και τα ματς σου"
                icon={CalendarClock}
                compact
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 mt-2 sm:mt-6">
                <div className="rounded-2xl bg-black/30 border border-white/5 backdrop-blur-sm p-3 sm:p-4 shadow-inner shadow-black/40">
                    {/* Καρτέλες (το κίτρινο badge στα Εκκρεμά αντικαθιστά το παλιό banner) */}
                    <div className="relative -mx-4 sm:mx-0">
                        <div
                            ref={tabsRef}
                            onScroll={updateTabsFade}
                            className="relative z-10 flex gap-2.5 overflow-x-auto pb-1 px-4 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                        >
                            {tabs.map((t) => {
                                const active = activeTab === t.id
                                return (
                                    <button
                                        key={t.id}
                                        onClick={() => { setActiveTab(t.id); setHistoryVisible(HISTORY_FIRST_PAGE) }}
                                        className={`h-11 px-4 rounded-[10px] border text-sm font-semibold whitespace-nowrap flex-shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                                            active ? 'bg-brand-accent border-brand-accent text-black' : 'bg-brand-surface border-zinc-700 text-slate-400 hover:bg-zinc-800'
                                        }`}
                                    >
                                        {t.label}
                                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                                            active ? 'bg-black text-brand-accent' : t.warn ? 'bg-amber-400 text-black' : 'bg-white/10 text-slate-300'
                                        }`}>
                                            {t.count}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                        <div
                            className={`pointer-events-none absolute right-0 top-0 bottom-1 w-14 z-20 sm:hidden bg-gradient-to-l from-brand-bg to-transparent transition-opacity duration-200 ${
                                showTabsFade ? 'opacity-100' : 'opacity-0'
                            }`}
                        />
                    </div>

                    {/* Αναζήτηση + γρήγορα φίλτρα ημερομηνίας σε μία γραμμή */}
                    <div className="mt-3 flex flex-wrap gap-2.5">
                        <div className="relative flex-1 min-w-[240px]">
                            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                aria-label="Αναζήτηση κρατήσεων"
                                placeholder="Γήπεδο, παίκτης, τηλέφωνο ή email…"
                                className="w-full h-11 pl-10 pr-3 rounded-[10px] bg-brand-surface text-white text-sm placeholder-slate-500 border border-zinc-700 focus:border-brand-accent focus:outline-none transition-colors"
                            />
                        </div>
                        {quickRanges.map((r) => (
                            <button
                                key={r.id}
                                onClick={() => (isRangeActive(r) ? (setDateFrom(''), setDateTo('')) : (setDateFrom(r.from), setDateTo(r.to)))}
                                className={`${chipBase} ${isRangeActive(r) ? chipOn : chipOff}`}
                            >
                                {r.label}
                            </button>
                        ))}
                        <button
                            onClick={() => setShowDates((v) => !v)}
                            className={`${chipBase} ${(dateFrom || dateTo) && !quickRanges.some(isRangeActive) ? chipOn : chipOff}`}
                        >
                            <CalendarDays size={16} />
                            {dateFrom || dateTo ? `${fmtShort(dateFrom)} – ${fmtShort(dateTo)}` : 'Ημερομηνίες'}
                        </button>
                    </div>

                    {showDates && (
                        <div className="mt-3 flex flex-wrap items-end gap-3">
                            <div className="flex flex-col gap-1 flex-1 min-w-[140px] sm:max-w-[200px]">
                                <label className="text-slate-400 text-xs font-medium">Από</label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                    className="h-11 px-3 rounded-[10px] bg-brand-surface text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                                />
                            </div>
                            <div className="flex flex-col gap-1 flex-1 min-w-[140px] sm:max-w-[200px]">
                                <label className="text-slate-400 text-xs font-medium">Έως</label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                    className="h-11 px-3 rounded-[10px] bg-brand-surface text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                                />
                            </div>
                            {(dateFrom || dateTo) && (
                                <button
                                    onClick={() => { setDateFrom(''); setDateTo('') }}
                                    className="h-11 text-slate-400 hover:text-white text-sm underline cursor-pointer"
                                >
                                    Καθαρισμός ημερομηνιών
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-1 rounded-3xl bg-black/30 border border-white/5 backdrop-blur-sm p-4 sm:p-6 shadow-inner shadow-black/40">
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
                    
                    {groupByDay(visibleBookings).map((g) => (
                        <section key={g.key}>
                            <div className="flex items-baseline gap-3 mt-8 mb-3 first:mt-5">
                                <h3 className="text-white text-base sm:text-lg font-semibold">{g.label}</h3>
                                <span className="text-slate-400 text-sm">{g.items.length} {g.items.length === 1 ? 'κράτηση' : 'κρατήσεις'}</span>
                            </div>
                            <div className="space-y-3.5">
                            {g.items.map((b) => {
                        const isPastBooking = new Date(b.startTime) < now

                        // Confirmation status του βασικού player (single-player κράτηση, χωρίς matchRequest)
                        const playerConfirmation = getConfirmationFor(b, b.player?.id)

                        // Επιβεβαιώσεις παρουσίας: μόνο για επερχόμενες ενεργές κρατήσεις και μόνο για εγγεγραμμένους παίκτες
                        const showConfirmations = !isPastBooking && b.status === 'CONFIRMED'
                        const confirmationPeople = showConfirmations
                            ? [b.player, ...(b.matchRequest?.participants || []).map(toPlayerLike)]
                                .filter((p) => p?.id)
                                .map((p) => ({ player: p, confirmation: getConfirmationFor(b, p.id) }))
                                .filter(({ confirmation }) => confirmation)
                            : []
                        const confirmedCount = confirmationPeople.filter(({ confirmation }) => confirmation.status === 'CONFIRMED').length
                        const needAction = confirmationPeople.filter(({ confirmation }) => confirmation.status !== 'CONFIRMED')
                        const allConfirmed = confirmationPeople.length > 0 && needAction.length === 0
                        const hasDeclined = needAction.some(({ confirmation }) => confirmation.status === 'DECLINED')
                        const summaryClass = allConfirmed
                            ? 'bg-emerald-400/10 text-emerald-400 border-emerald-400/30'
                            : hasDeclined
                                ? 'bg-red-400/10 text-red-400 border-red-400/30'
                                : 'bg-amber-400/10 text-amber-400 border-amber-400/30'
                        
                        const confirmBookingId = showConfirmations ? b.id : null

                        // Σύνοψη επιβεβαιώσεων παρουσίας (ένα pill)
                        const confirmPill = confirmationPeople.length > 0 && (
                            <span className={`whitespace-nowrap text-xs sm:text-sm font-semibold px-2.5 py-0.5 rounded-full border ${summaryClass}`}>
                                {allConfirmed
                                    ? `✓ Όλοι επιβεβαίωσαν (${confirmedCount}/${confirmationPeople.length})`
                                    : `${confirmedCount}/${confirmationPeople.length} επιβεβαίωσαν`}
                            </span>
                        )

                        // Κατάσταση κράτησης (κουκκίδα + κείμενο): μόνο όταν δεν υπάρχει pill και δεν λέει ήδη κάτι η μπάρα θέσεων
                        const showStatus = confirmationPeople.length === 0 && (!b.matchRequest || b.status === 'CANCELLED' || isPastBooking)
                        const statusBlock = showStatus && (
                            <div className="flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${b.status === 'CANCELLED' ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'}`} />
                                <p className={`text-sm sm:text-base font-medium ${statusColor[b.status]}`}>
                                    {(isPastBooking ? historyStatusLabel : statusLabel)[b.status] || b.status}
                                </p>
                            </div>
                        )

                        // Κράτηση χωρίς ματς: ένας παίκτης (ή πελάτης τηλεφωνικής) σαν slot, με τα ίδια κουμπιά παρουσίας
                        const soloSection = !b.matchRequest && (
                            b.player
                                ? renderAddableSlot(b.player, `solo-${b.id}`, false, null, null, false, playerConfirmation, false, confirmBookingId, null, true)
                                : b.guestName
                                    ? (
                                        <div className="flex flex-col items-center gap-1">
                                            {renderAddableSlot({ id: null, fullName: b.guestName, avatarUrl: null }, `guest-${b.id}`, false, null, null, false, null, false, null, 'Τηλεφωνική')}
                                            {b.guestPhone && (
                                                <a
                                                    href={IS_TOUCH_DEVICE ? `tel:${b.guestPhone}` : undefined}
                                                    className={`flex items-center gap-1 text-[13px] text-brand-accent py-0.5 ${IS_TOUCH_DEVICE ? 'underline underline-offset-2' : 'cursor-default'}`}
                                                >
                                                    <Phone size={10} />
                                                    {b.guestPhone}
                                                </a>
                                            )}
                                        </div>
                                    )
                                    : null
                        )

                        const start = new Date(b.startTime)
                        const weekday = start.toLocaleDateString('el-GR', { weekday: 'short' }).replace('.', '')
                        const month = start.toLocaleDateString('el-GR', { month: 'short' }).replace('.', '')
                        const minutes = Math.round((new Date(b.endTime) - start) / 60000)
                        const isCancelled = b.status === 'CANCELLED'
                        const tileTop = isCancelled ? 'bg-red-400 text-black' : isPastBooking ? 'bg-white/10 text-slate-200' : 'bg-brand-accent text-black'
                        const tileBottom = isCancelled ? 'bg-red-400/15 text-red-400' : isPastBooking ? 'bg-zinc-800 text-slate-300' : 'bg-brand-accent/15 text-brand-accent'
                        const tileRing = isCancelled ? 'ring-red-400/50' : isPastBooking ? 'ring-white/10' : 'ring-brand-accent/40'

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
                            // Πόσους συμπαίκτες χωράει ακόμα η θέση που πατήθηκε (ίδιοι κανόνες με το backend: ανά ομάδα σε ανταγωνιστικό, αλλιώς όλες οι ελεύθερες θέσεις)
                            const openSpotsLeft = Math.max(totalSpots - (b.matchRequest.participants.length + 1), 0)
                            const maxTeammatesFor = (slotTeam) => {
                                let teamFree = openSpotsLeft
                                if (ownTeamSize !== null && (slotTeam === 1 || slotTeam === 2)) {
                                    teamFree = slotTeam === 1
                                        ? ownTeamSize - (1 + b.matchRequest.participants.filter((p) => p.team === 1).length)
                                        : (totalSpots - ownTeamSize) - b.matchRequest.participants.filter((p) => p.team !== 1).length
                                }
                                return Math.max(Math.min(teamFree, openSpotsLeft) - 1, 0)
                            }
                            const canRemovePlayers = !isPastBooking && b.matchRequest.status !== 'CANCELLED'
                            const isCreator = (p) => Boolean(p.id && p.id === b.player?.id)
                            // Όνομα (σε παρένθεση) του παίκτη που πρόσθεσε έναν guest με όνομα, από το addedById που αποθηκεύει το backend

                            const adderLabelFor = (p) => {

                                if (p.id || !p.addedById) return null

                                const adder = allCurrentPlayers.find((x) => x.id === p.addedById)

                                return adder?.fullName ? `(${adder.fullName.split(' ')[0]})` : null

                            }

                            const creatorLabel = b.player?.fullName ? `(${b.player.fullName.split(' ')[0]})` : null   // ο guest μπαίνει πάντα από τον δημιουργό της κράτησης
                            let slotsSection
                            let guestSlots = 0   // θέσεις που έχουν κρατηθεί από guests (ανώνυμοι παίκτες) - μετράνε ως γεμάτες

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

                                guestSlots = anonymousCount

                                slotsSection = (
                                    <div className="flex items-start gap-2 sm:gap-3 flex-wrap justify-center w-full">
                                        {allPlayers.map((p, i) => renderAddableSlot(p, p.id ?? i, false, null, b.matchRequest.id, canRemovePlayers, getConfirmationFor(b, p.id), false, confirmBookingId, adderLabelFor(p), isCreator(p)))}
                                        {Array.from({ length: anonymousCount }).map((_, i) =>
                                            renderAddableSlot(null, `anon-${i}`, false, null, b.matchRequest.id, canRemovePlayers, null, true, null, creatorLabel)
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
                                    <div className="flex flex-col sm:flex-row items-center sm:items-stretch gap-3 sm:gap-3 justify-center lg:justify-start w-full lg:pl-3">
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Α</span>
                                            <div className="flex items-start gap-2 sm:gap-2.5">
                                                {team1Players.map((p, i) => renderAddableSlot(p, p.id ?? `t1-${i}`, false, 1, b.matchRequest.id, p.id !== b.player?.id && canRemovePlayers, getConfirmationFor(b, p.id), false, confirmBookingId, adderLabelFor(p), isCreator(p)))}
                                                {Array.from({ length: team1Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t1-empty-${i}`, isOpen, 1, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex flex-row sm:flex-col items-center gap-2 w-full max-w-[220px] sm:w-11 sm:max-w-none sm:h-[120px] sm:self-start flex-shrink-0" aria-hidden="true">
                                            <span className="flex-1 h-px sm:h-auto sm:w-px bg-gradient-to-r sm:bg-gradient-to-b from-transparent to-slate-400" />
                                            <span className="h-7 px-2.5 flex items-center rounded-full border border-slate-600 bg-zinc-900 text-slate-300 text-xs font-bold tracking-wide ring-4 ring-brand-surface">VS</span>
                                            <span className="flex-1 h-px sm:h-auto sm:w-px bg-gradient-to-r sm:bg-gradient-to-t from-slate-400 to-transparent" />
                                        </div>
                                        <div className="flex flex-col items-center gap-2 flex-shrink-0">
                                            <span className="text-slate-400 text-xs sm:text-sm font-semibold uppercase tracking-wide">Ομάδα Β</span>
                                            <div className="flex items-start gap-2 sm:gap-2.5">
                                                {team2Players.map((p, i) => renderAddableSlot(p, p.id ?? `t2-${i}`, false, 2, b.matchRequest.id, canRemovePlayers, getConfirmationFor(b, p.id), false, confirmBookingId, adderLabelFor(p), isCreator(p)))}
                                                {Array.from({ length: team2Empty }).map((_, i) =>
                                                    renderAddableSlot(null, `t2-empty-${i}`, isOpen, 2, b.matchRequest.id, false)
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            }

                            const displaySpots = totalSpots + guestSlots   // συνολικές θέσεις μαζί με τους guests
                            const filled = Math.min(b.matchRequest.participants.length + 1 + guestSlots, displaySpots)
                            const stillNeeded = Math.max(b.matchRequest.playersNeeded - b.matchRequest.participants.length, 0)
                            const infoSection = (
                                <>
                                    <div className="flex gap-1 mt-3 w-full max-w-[200px]" aria-hidden="true">
                                        {Array.from({ length: displaySpots }).map((_, i) => (
                                            <span key={i} className={`flex-1 h-1.5 rounded-full ${i < filled ? 'bg-emerald-400' : 'bg-zinc-700'}`} />
                                        ))}
                                    </div>
                                    <div className="mt-2 flex items-center gap-x-2.5 gap-y-1.5 flex-wrap text-sm sm:text-base font-semibold">
                                        {b.matchRequest.status === 'FULL'
                                            ? <span className="text-emerald-400 whitespace-nowrap">{filled}/{displaySpots} θέσεις γεμάτες</span>
                                            : <span className="text-brand-accent whitespace-nowrap">Χρειάζονται ακόμα {stillNeeded} · {filled}/{displaySpots}</span>}
                                        {confirmPill}
                                    </div>
                                </>
                            )

                            const teamsSection = (
                                <div className="w-full flex flex-col">
                                    {slotsSection}

                                    {isOpen && activeSlot[b.matchRequest.id] !== undefined && (
                                        <AddPlayerModal
                                            subtitle={[
                                                b.court?.name,
                                                fmtTime(b.startTime),
                                                activeSlot[b.matchRequest.id] === 1 ? 'Ομάδα Α' : activeSlot[b.matchRequest.id] === 2 ? 'Ομάδα Β' : null,
                                            ].filter(Boolean).join(' · ')}
                                            suggested={suggested}
                                            others={others}
                                            selectedId={selectedPlayer[b.matchRequest.id] || ''}
                                            onSelect={(id) => setSelectedPlayer((prev) => ({ ...prev, [b.matchRequest.id]: id }))}
                                            onAdd={(party) => {
                                                const team = activeSlot[b.matchRequest.id]
                                                handleAddPlayer(b.matchRequest.id, team === 'free' ? undefined : team, party)
                                            }}
                                            onClose={() => {
                                                setActiveSlot((prev) => { const c = {...prev}; delete c[b.matchRequest.id]; return c })
                                                setSelectedPlayer((prev) => { const c = {...prev}; delete c[b.matchRequest.id]; return c })
                                            }}
                                            error={error}
                                            maxTeammates={maxTeammatesFor(activeSlot[b.matchRequest.id])}
                                            allowGuests={Boolean(b.matchRequest.isFriendlyMatchRequest)}
                                        />
                                    )}
                                </div>
                            )

                            return { infoSection, teamsSection }
                        })()

                                                return (
                            <div
                                key={b.id}
                                ref={(el) => { bookingRefs.current[b.id] = el }}
                                className={`card-grain group relative bg-brand-surface rounded-2xl border border-t-0 overflow-hidden shadow-[0_12px_32px_-12px_rgba(0,0,0,0.8)] transition-all ring-1 [@media(hover:hover)]:hover:border-brand-accent/30 [@media(hover:hover)]:hover:bg-zinc-800/80 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-lg [@media(hover:hover)]:hover:shadow-black/40 ${
                                    highlightedBookingId === b.id
                                        ? 'border-brand-accent ring-2 ring-brand-accent animate-pulse'
                                        : 'border-white/5 ring-brand-accent/20'
                                }`}
                            >
                                {/* Λαχανί λάμψη στην κορυφή της κάρτας */}
                                <TopGlowLine />

                                {/* Status accent bar */}
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                    isCancelled ? 'bg-red-400' : isPastBooking ? 'bg-slate-500' : 'bg-brand-accent'
                                }`} />

                                {/* Επεξεργασία κράτησης */}
                                {!isPastBooking && b.status === 'CONFIRMED' && (
                                    <button
                                        onClick={() => openEdit(b)}
                                        title="Επεξεργασία κράτησης"
                                        aria-label="Επεξεργασία κράτησης"
                                        className="absolute top-3 right-3 z-10 w-11 h-11 flex items-center justify-center rounded-[10px] text-brand-accent border border-brand-accent/40 hover:bg-brand-accent hover:text-black transition-colors cursor-pointer"
                                    >
                                        <Pencil size={17} />
                                    </button>
                                )}

                                <div className={`py-5 pr-4 pl-5 sm:py-7 sm:pr-6 sm:pl-6 grid grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[96px_minmax(0,1fr)] ${b.matchRequest ? 'lg:grid-cols-[96px_minmax(0,1fr)_auto_auto]' : 'lg:grid-cols-[96px_minmax(0,1fr)_auto]'} gap-x-4 lg:gap-x-6 gap-y-4 items-center`}>
                                    {/* Ημερολόγιο + ώρα */}
                                    <div className={`rounded-xl overflow-hidden text-center ring-1 ${tileRing}`}>
                                        <div className={`py-1.5 sm:py-2 ${tileTop}`}>
                                            <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-wide opacity-75 leading-tight">{weekday}</span>
                                            <span className="block text-2xl sm:text-3xl font-bold leading-none my-0.5">{start.getDate()}</span>
                                            <span className="block text-[11px] sm:text-xs font-bold uppercase tracking-wide opacity-75 leading-tight">{month}</span>
                                        </div>
                                        <div className={`hidden sm:block py-2 text-sm font-bold ${tileBottom}`}>{fmtTime(b.startTime)}</div>
                                    </div>

                                    {/* Πληροφορίες */}
                                    <div className="min-w-0 pr-12 lg:pr-0">
                                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                                            <h2 className="text-white font-semibold text-lg sm:text-xl leading-tight whitespace-nowrap">{b.court?.name}</h2>
                                            {b.matchRequest && (
                                                <span className={`whitespace-nowrap shrink-0 text-xs sm:text-sm font-semibold px-2.5 py-0.5 rounded-full border ${
                                                    b.matchRequest.isFriendlyMatchRequest
                                                        ? 'bg-zinc-700 text-slate-300 border-white/10'
                                                        : 'bg-brand-accent/10 text-brand-accent border-brand-accent/20'
                                                }`} title={b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}>
                                                    {b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγ.'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-slate-400 text-sm sm:text-base mt-1.5 flex items-center gap-2">
                                            <Clock size={16} className="text-brand-accent shrink-0" />
                                            <span>
                                                <span className="text-white font-semibold">{fmtTime(b.startTime)} – {fmtTime(b.endTime)}</span>
                                                {minutes > 0 && ` · ${minutes}΄`}
                                            </span>
                                        </p>

                                        {matchRequestSections && <div>{matchRequestSections.infoSection}</div>}
                                        {!b.matchRequest && confirmPill && <div className="mt-3">{confirmPill}</div>}
                                        {statusBlock && <div className="mt-3">{statusBlock}</div>}
                                    </div>

                                    {/* Παίκτες */}
                                    {matchRequestSections ? (
                                        <div className="col-span-2 lg:col-span-1 flex justify-center lg:justify-start overflow-x-auto lg:overflow-visible py-2 -my-2">
                                            {matchRequestSections.teamsSection}
                                        </div>
                                    ) : soloSection ? (
                                        <div className="col-span-2 lg:col-span-1 flex justify-center lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2">{soloSection}</div>
                                    ) : (
                                        <div className="hidden lg:block" />
                                    )}

                                    {/* Ενέργειες: Ζήτησε επιβεβαίωση + Ακύρωση (το πρώτο κρύβεται όταν έχουν επιβεβαιώσει όλοι) */}
                                    {!isPastBooking && b.status === 'CONFIRMED' && (
                                        <div className="col-span-2 lg:col-span-1 flex flex-row lg:flex-col gap-2 lg:w-48 lg:pt-10">
                                            {b.player && !allConfirmed && (
                                                <button
                                                    onClick={() => handleRequestConfirmation(b.id)}
                                                    disabled={confirmingBookingId === b.id}
                                                    className="flex-1 lg:flex-none h-11 flex items-center justify-center gap-2 bg-brand-accent hover:bg-brand-accent-hover text-black border border-brand-accent px-3 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <BellRing size={16} />
                                                    {confirmingBookingId === b.id ? 'Αποστολή...' : 'Ζήτησε επιβεβαίωση'}
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleCancel(b.id)}
                                                className="flex-1 lg:flex-none h-11 bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white border border-white/10 hover:border-brand-accent px-4 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer"
                                            >
                                                Ακύρωση
                                            </button>
                                        </div>
                                    )}

                                    {isPastBooking && isCancelled && (
                                        <button
                                            onClick={() => handleDelete(b.id)}
                                            className="col-span-2 lg:col-span-1 justify-self-end w-11 h-11 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 text-slate-400 hover:text-white border border-transparent hover:border-brand-accent rounded-[10px] transition-colors cursor-pointer"
                                            title="Διαγραφή"
                                            aria-label="Διαγραφή"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                            })}
                            </div>
                        </section>
                    ))}

                    {/* Κενή κατάσταση: μέσα στην κάρτα, με μήνυμα ανά tab */}
                    {visibleBookings.length === 0 && !error && (
                        <div className="py-12 sm:py-16 flex flex-col items-center gap-3 text-center">
                            <CalendarDays size={32} className="text-slate-600" />
                            <p className="text-slate-400 text-sm sm:text-base">
                                {hasActiveFilters
                                    ? 'Δεν βρέθηκαν κρατήσεις που να ταιριάζουν με τα φίλτρα.'
                                    : activeTab === 'history'
                                        ? 'Δεν υπάρχουν παλαιότερες κρατήσεις.'
                                        : activeTab === 'cancelled'
                                            ? 'Δεν έχεις ακυρωμένες κρατήσεις.'
                                            : 'Δεν υπάρχουν κρατήσεις σε αυτή την κατηγορία.'}
                            </p>
                        </div>
                    )}

                    {/* Ιστορικό: φορτώνουμε σταδιακά (10 → +20 → +20 ...) για να μένει ελαφρύ */}
                    {isHistoryTab && !hasActiveFilters && history.length > historyVisible && (
                        <div className="mt-6 flex flex-col items-center gap-2">
                            <button
                                onClick={() => setHistoryVisible((v) => v + HISTORY_PAGE_SIZE)}
                                className="h-11 px-5 rounded-[10px] border border-brand-accent/40 text-brand-accent text-sm font-semibold hover:bg-brand-accent hover:text-black transition-colors cursor-pointer"
                            >
                                Εμφάνισε περισσότερα
                            </button>
                            <span className="text-slate-500 text-xs">
                                Εμφανίζονται {historyVisible} από {history.length}
                            </span>
                        </div>
                    )}
                </div>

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