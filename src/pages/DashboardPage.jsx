import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState, useMemo } from "react";
import { Bell, LogOut, User, CheckCheck, ChevronRight, ChevronLeft,
        MapPin, Swords, UserPlus, Users, CalendarDays, Building2, 
        ClipboardList, Podium, X, Award, Percent, AlarmClockCheck, 
        Plus, ChartSpline, Trophy, PhoneCall, Clock, Share2, Search} from "lucide-react";
import apiClient from "../api/client";
import Avatar from "../components/Avatar";
import logo from "../assets/elev8-logo.png";
import ModalShell from "../components/ModalShell";
import PageBackground from "../components/PageBackground";
import TodaySchedule from "../components/TodaySchedule";
import PendingActions from "../components/PendingActions";
import MatchTypeBadge from "../components/MatchTypeBadge";
import PlayModal from "../components/PlayModal";
import Card, {GLOW} from "../components/Card";
import TopGlowLine from "../components/TopGlowLine";
import DayTimeline from "../components/DayTimeline";
import { startOfDay, isSameDay } from "../components/DayNavigator";
import { getPendingIssues } from "../utils/bookingStatus";

//Φωτογραφιες, ηπρωτη σαν hero οι υποπλοιπες gallery
const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg"
const GALLERY_IMAGES = [
  "https://static.wixstatic.com/media/821c26_3ada3fe7df02441bace8f9c36cf7599e~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_3ada3fe7df02441bace8f9c36cf7599e~mv2.jpg",
  "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg",
  "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg",
  "https://static.wixstatic.com/media/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg",
  "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800011.jpg",
  "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg",
  "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800012.jpg",
  "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev8100004.jpg",
  "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev8100002.jpg",
]

const LoadError = ({ onRetry }) => (
  <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
    <span>Δεν φορτώθηκαν τα δεδομένα. Δοκίμασε ξανά.</span>
    <button type="button" onClick={onRetry} className="font-semibold whitespace-nowrap text-red-200 hover:text-white cursor-pointer">
      Δοκίμασε ξανά
    </button>
  </div>
)

//Αction card αντικατασταση απο κουμπια
const ActionCard = ({to, onClick, icon: Icon, label, subtitle, compact, primary}) => {
  const Wrapper = to ? Link : 'button'
  const wrapperProps = to ? { to } : { type: 'button', onClick }

  const base = `group relative overflow-hidden flex flex-row items-center gap-3 rounded-xl px-5 py-3 ${compact ? 'justify-start' : 'justify-center gap-4 sm:p-6'} transition-all duration-200 hover:-translate-y-1 sm:min-h-0 min-w-0 w-full cursor-pointer`
  const look = primary
    ? 'bg-gradient-to-br from-brand-accent to-lime-500 text-black border border-lime-300/40 shadow-lg shadow-brand-accent/25 hover:shadow-xl hover:shadow-brand-accent/40'
    : `${GLOW} hover:bg-zinc-800 border border-t-0 border-zinc-800 hover:border-brand-accent/60 ring-1 ring-brand-accent/10 shadow-md shadow-black/20 hover:shadow-lg hover:shadow-black/40`
  return (
    <Wrapper {...wrapperProps} className={`${base} ${look}`}>
      {primary && (
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-white/30 blur-sm animate-shine" />
      )}
      {!primary && <TopGlowLine />}

      <div className={`relative rounded-full flex items-center justify-center transition-colors flex-shrink-0 ${
        compact ? 'w-12 h-12' : 'w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16'
      } ${
        primary
          ? 'bg-black/15 text-black group-hover:bg-black group-hover:text-brand-accent'
          : 'bg-brand-accent/10 text-brand-accent group-hover:bg-brand-accent group-hover:text-black'
      }`}>
        <Icon size={24} className={compact ? '' : 'md:w-7 md:h-7'} />
      </div>

      <div className={`relative flex flex-col gap-1.5 flex-1 min-w-0 ${compact ? 'items-start text-left' : 'items-center justify-center text-center'}`}>
        <span className={`${primary ? 'text-black font-bold' : 'text-white font-semibold'} ${compact ? 'text-base sm:text-lg leading-tight' :  'text-base sm:text-lg lg:text-xl whitespace-nowrap'}`}> {label} </span>
        {subtitle && (
          <>
            <span className={`w-40 max-w-full h-px ${primary ? 'bg-black/80' : 'bg-brand-accent'}`} />
            <span className={`${primary ? 'text-black/80' : 'text-slate-400'} text-[11px] sm:text-xs lg:text-sm font-normal leading-snug`}> {subtitle} </span>
          </>
        )}
      </div>
    </Wrapper>
  )
}

//Φιλική ημερομηνία: "Σήμερα · 19:00", "Αύριο · 19:00" ή "Παρ 30 Οκτ · 20:30"
const formatMatchDate = (iso) => {
  const d = new Date(iso)
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  const time = d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

  if (d.toDateString() === now.toDateString()) return `Σήμερα · ${time}`
  if (d.toDateString() === tomorrow.toDateString()) return `Αύριο · ${time}`

  const day = d.toLocaleDateString('el-GR', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${day} · ${time}`
}

function DashboardPage() {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user'))
    const [menuOpen, setMenuOpen] = useState(false)
    const [notifOpen, setNotifOpen] = useState(false)
    const [notifications, setNotifications] = useState([])
    const menuRef = useRef(null)
    const notifRef = useRef(null)
    const galleryRef = useRef(null)
    const [lightboxIndex, setLightboxIndex] = useState(null)
    const [nextMatch, setNextMatch] = useState(null)
    const [stats, setStats] = useState(null)
    const [currentRating, setCurrentRating] = useState(user.rating)
    const [showReminderModal, setShowReminderModal] = useState(false)
    const [reminderNotifs, setReminderNotifs] = useState([])
    const [shareCopied, setShareCopied] = useState(false)
    const [playOpen, setPlayOpen] = useState(false)

    const [unreadCount, setUnreadCount] = useState(0)   //το badge έρχεται πια από το backend
    const [popupNotifs, setPopupNotifs] = useState([])  //ειδοποιήσεις για το modal υπενθυμίσεων

    const [courtBookings, setCourtBookings] = useState([])  //όλες οι επιβεβαιωμένες κρατήσεις στα γήπεδα του owner
    const [courts, setCourts] = useState([])   //όλα τα γήπεδα του owner (για το χρονοδιάγραμμα και την πληρότητα)
    const [courtError, setCourtError] = useState(false)
    const [playerError, setPlayerError] = useState(false)
    const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()))   //η μέρα που βλέπει ο owner
    const [courtLoaded, setCourtLoaded] = useState(false)   //για τους σκελετούς φόρτωσης

    const [nextOpenMatches, setNextOpenMatches] = useState([])
    const openCarouselRef = useRef(null)
    const [openIndex, setOpenIndex] = useState(0)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchOpen, setSearchOpen] = useState(false)
    const [activeIdx, setActiveIdx] = useState(-1)
    const searchRef = useRef(null)

    //Ref στην κανονική κάρτα "Παίξε Τώρα" και flag αν φαίνεται στην οθόνη
    const playCardRef = useRef(null)
    const [playCardVisible, setPlayCardVisible] = useState(true)

    const dayBookings = useMemo(
      () => courtBookings
        .filter((b) => isSameDay(new Date(b.startTime), selectedDate))
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime)),
      [courtBookings, selectedDate]
    )
    const isSelectedToday = isSameDay(selectedDate, new Date())

    //Στο χρονοδιάγραμμα φαίνονται προς το παρόν μόνο τα γήπεδα Padel          
    const padelCourts = useMemo(() => courts.filter((c) => c.type === 'PADEL'), [courts])                              
    const timelineBookings = useMemo(() => dayBookings.filter((b) => b.court?.type === 'PADEL'), [dayBookings])        

    //Οι σημερινές κρατήσεις υπολογίζονται από τις παραπάνω (για το Πρόγραμμα σήμερα)
    const todayBookings = useMemo(() => {
      const today = new Date().toDateString()
      return courtBookings
        .filter((b) => new Date(b.startTime).toDateString() === today)
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    }, [courtBookings])

    //Αριθμοί για τη γραμμή εντολών του owner: σημερινές, σε εξέλιξη, χωρίς αποτέλεσμα
    const ownerStats = useMemo(() => {
      const now = new Date()
      const cutoff = now.getTime() - 48 * 3600 * 1000   //ίδιο όριο με τις Εκκρεμότητες
      return {
        today: todayBookings.length,
        live: todayBookings.filter((b) => new Date(b.startTime) <= now && new Date(b.endTime) >= now).length,
        noResult: courtBookings.filter((b) =>
          b.player &&   //οι κρατήσεις χωρίς λογαριασμό δεν έχουν αποτέλεσμα
          new Date(b.endTime).getTime() >= cutoff &&
          getPendingIssues(b, now).some((i) => i.type === 'NO_RESULT')
        ).length,
      }
    }, [courtBookings, todayBookings])

    //Αναζήτηση χωρίς τόνους/κεφαλαία (π.χ. "αλεξ" βρίσκει "Άλεξ")
    const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ')

    const searchResults = useMemo(() => {
      const q = norm(searchQuery.trim())
      if (q.length < 2) return []
      const now = Date.now()
      return courtBookings
        .filter((b) =>
          [b.player?.fullName, b.guestName, b.court?.name, b.player?.phone, b.guestPhone]
            .some((f) => norm(f).includes(q))
        )
        //πρώτα οι επερχόμενες (η πιο κοντινή πρώτη), μετά οι περασμένες (η πιο πρόσφατη πρώτη)
        .sort((a, b) => {
          const ta = new Date(a.startTime).getTime(), tb = new Date(b.startTime).getTime()
          const fa = ta >= now, fb = tb >= now
          if (fa !== fb) return fa ? -1 : 1
          return fa ? ta - tb : tb - ta
        })
        .slice(0, 5)
    }, [searchQuery, courtBookings])

    const openResult = (b) => {
      setSearchOpen(false)
      const who = b.player?.fullName || b.guestName || ''
      navigate(b.matchRequest
        ? `/my-court-bookings?highlightMatch=${b.matchRequest.id}`
        : `/my-court-bookings?q=${encodeURIComponent(who)}`)
    }

    const handleSearchKey = (e) => {
      if (e.key === 'Escape') { setSearchOpen(false); return }
      if (!searchResults.length) return
      if (e.key === 'ArrowDown') { e.preventDefault(); setSearchOpen(true); setActiveIdx((i) => (i + 1) % searchResults.length) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => (i <= 0 ? searchResults.length - 1 : i - 1)) }
    }

    //"Ενημερώθηκα" για απουσίες: ενημερώνουμε αμέσως την οθόνη και αποθηκεύουμε στο backend (ισχύει σε όλες τις συσκευές)
    const acknowledgeDeclines = async (ids) => {
      if (!ids || ids.length === 0) return
      const idSet = new Set(ids)
      const previous = courtBookings
      setCourtBookings((cur) =>
        cur.map((b) => ({
          ...b,
          confirmations: (b.confirmations || []).map((c) =>
            idSet.has(c.id) ? { ...c, ownerAcknowledgedAt: new Date().toISOString() } : c
          ),
        }))
      )
      try {
        await apiClient.post('/bookings/confirmations/acknowledge', { ids })
      } catch {
        setCourtBookings(previous)   //αν αποτύχει η αποθήκευση, η απουσία ξαναεμφανίζεται
      }
    }

    //Από την κάρτα στο hover του Χρονοδιαγράμματος
    const cancelBooking = async (b) => {
      if (!window.confirm('Σίγουρα θέλεις να ακυρώσεις αυτή την κράτηση;')) return
      try {
        await apiClient.patch(`/bookings/${b.id}/cancel`)
        loadCourtBookings(true)
      } catch (err) {
        window.alert(err.response?.data?.message || 'Σφάλμα κατά την ακύρωση')
      }
    }
    const moveBooking = (b) => navigate(`/my-court-bookings?edit=${b.id}`)

    const requestConfirmation = async (b) => {
      try {
        await apiClient.post(`/bookings/${b.id}/request-confirmation`)
        loadCourtBookings(true)
      } catch (err) {
        window.alert(err.response?.data?.message || 'Σφάλμα κατά το αίτημα επιβεβαίωσης')
        throw err   //ώστε η κάρτα να μη δείξει "Στάλθηκε"
      }
    }

    //Ποσες θεσεις εχει η δικη σου ομαδα (Τενις/Παντελ εχουν σταθερο διαχωρισμο, αλλιως ελευθερο)
    const getOwnTeamSize = (courtType) => {
        if (courtType === 'TENNIS') return 1
        if (courtType === 'PADEL') return 2
        return null
    }

    //Σταθερη συνολικη χωρητικοτητα αθλήματος
    const getFixedCapacity = (courtType) => {
        if (courtType === 'TENNIS') return 2
        if (courtType === 'PADEL') return 4
        return null //Ελευθερο τυπο (5χ5)
    }

    //Μετατρεπει εναν participant (registered ή guest) σε αντικειμενο "player-like" για εμφανιση
    const toPlayerLike = (p) => {
        if (!p) return null
        if (p.user) return p.user
        if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined }
        return null
    }

    //Φέρνει ειδοποιήσεις, badge και popups με ένα request, και ξαναδοκιμάζει κάθε 60''
    useEffect(() => {
      const load = () =>
        apiClient
          .get('/notifications/summary', { skipLoading: true })
          .then(({ data }) => {
            setNotifications(data.recent)
            setUnreadCount(data.unreadCount)
            //το αίτημα παρουσίας το χειρίζεται το AttendanceConfirmModal
            setPopupNotifs(data.popups.filter((n) => n.type !== 'ATTENDANCE_CONFIRM_REQUEST'))
          })
          .catch(() => {})

      load()
      const interval = setInterval(load, 60000)
      return () => clearInterval(interval)
    }, [])

    //Δείχνει modal με υπενθυμίσεις και αλλαγές ώρας (μια φορά ανά session)
    //Το φιλτράρισμα (αδιάβαστο, μελλοντικό ματς) γίνεται στο backend
    useEffect(() => {
      if (popupNotifs.length === 0) return

      const shownIds = JSON.parse(sessionStorage.getItem('shownReminderIds') || '[]')
      const newReminders = popupNotifs.filter((n) => !shownIds.includes(n.id))

      if (newReminders.length > 0) {
        setReminderNotifs(newReminders)
        setShowReminderModal(true)
        sessionStorage.setItem(
          'shownReminderIds',
          JSON.stringify([...shownIds, ...newReminders.map((n) => n.id)])
        )
      }
    }, [popupNotifs])

    //Μετακινει το carousel(φωτογραφιες) αριστερα δεξια(με λουπα φωτογραφιων)
    const scrollGallery = (direction) => {
      if (!galleryRef.current) return
      const el = galleryRef.current
      const scrollAmount = galleryRef.current.clientWidth * 0.9
      const maxScroll = el.scrollWidth - el.clientWidth

      if (direction === 'right') {
        //Aν ειμαστε σχεδον στο τελος γυρναμε στην αρχη
        if (el.scrollLeft >= maxScroll - 10) {    //10px πριν το τελος
          el.scrollTo({ left: 0, behavior: 'smooth'})
        } else {
          el.scrollBy ({left: scrollAmount, behavior: 'smooth'})
        }
      } else {
        //Αν ειμαστε σχεδον στηναρχη γυρναμε στο τελος
        if (el.scrollLeft <= 10) {
          el.scrollTo({left: maxScroll, behavior: 'smooth'})
        } else {
          el.scrollBy({ left: -scrollAmount, behavior: 'smooth'})
        }
      }
    }

    //Ενημερώνει ποια τελίτσα είναι ενεργή όταν γίνεται swipe
    const handleOpenScroll = (e) => {
      const el = e.currentTarget
      setOpenIndex(Math.round(el.scrollLeft / el.clientWidth))
    }

    //Κλικ σε τελίτσα: πάει στο αντίστοιχο ματς
    const goToOpenMatch = (i) => {
      const el = openCarouselRef.current
      if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    }

    //Κλεινει το lightbox(κλικ σε φωτογραφια) με το κουμπι Esc
    useEffect (() => {
      const handleKeyDown = (e) => {
        if (lightboxIndex === null) return
        if (e.key === 'Escape') setLightboxIndex(null)
        if (e.key === 'ArrowRight') showNextImage()
        if (e.key === 'ArrowLeft') showPrevImage()
      }
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    },[lightboxIndex])

    //Παρακολουθεί αν η κανονική κάρτα "Παίξε Τώρα" φαίνεται στην οθόνη (για το floating κουμπί στο κινητό)
    useEffect(() => {
      const el = playCardRef.current
      if (!el) return   //για OWNER δεν υπάρχει primary κάρτα, άρα δεν κάνουμε τίποτα

      const observer = new IntersectionObserver(
        ([entry]) => setPlayCardVisible(entry.isIntersecting),
        { threshold: 0.1 }   //θεωρείται ορατή όταν φαίνεται το 20% της
      )
      observer.observe(el)
      return () => observer.disconnect()   //καθαρισμός όταν φεύγει η σελίδα
    }, [])

    //Φερνει το επόμενο ματς το πιο οντινο ατς μςς ανοιχτη θεση και τα στατιστικα του παικτη(μονο για ρολο PLAYER)
    const loadPlayerData = () => {
      setPlayerError(false) 

      Promise.all([
        apiClient.get('/bookings/list'),
        apiClient.get('/matches/my-joined'),
        apiClient.get('/matches/open'),
        apiClient.get('/users/me/stats'),
        apiClient.get(`/users/${user.id}`),
      ])

        .then(([bookingsRes, joinedRes, openRes, statsRes, userRes]) => {
          const now = new Date()

          //Το δικο μου επομενο ματς (κρατηση η ματς που εκανα join)
          const myBookings = bookingsRes.data
            .filter((b) => b.playerId === user.id && b.status === 'CONFIRMED' && new Date(b.endTime) >= now)
            .map ((b) => ({startTime: b.startTime, isJoined: false, raw: b}))

          const myJoined = joinedRes.data
            .filter((m) => m.status !== 'CANCELLED' && new Date(m.requestedTime) >= now)
            .map((m) => ({ startTime: m.requestedTime, isJoined: true, raw: m}))

          const combined = [...myBookings, ...myJoined].sort(
            (a, b) => new Date(a.startTime) - new Date(b.startTime)
          )

          setNextMatch(combined[0] || null)

          //Το πιο κοντινο ΑΝΟΙΧΤΟ αιτημα που δεν συμμετεχω η εχω δημιουργησει
          const upcomingOpen = openRes.data
            .filter((r) => {
              const isCreator = r.creator?.id === user.id || r.creator === user.id
              const isParticipant = r.participants?.some((p) => p.user?.id === user.id || p.userId === user.id)
              return r.status === 'OPEN' && new Date(r.requestedTime) >= now && !isCreator && !isParticipant
            })
            .sort((a, b) => new Date(a.requestedTime) - new Date(b.requestedTime))
          setNextOpenMatches(upcomingOpen.slice(0, 4) || [])  //πρώτα 4 για το carousel


          setStats(statsRes.data)
          setCurrentRating(userRes.data.rating)
        })
        .catch(() => setPlayerError(true))
    }
    useEffect(() => {
      if (user.role !== 'PLAYER') return
      loadPlayerData()                            
    }, [])


    //Κρατήσεις στα γήπεδα του OWNER: τις φέρνουμε όλες, και οι σημερινές υπολογίζονται από το useMemo
    const loadCourtBookings = (silent = false) =>
      apiClient
        .get('/bookings/my-court-bookings', { skipLoading: silent })
        .then((res) => {
          setCourtBookings(res.data.filter((b) => b.status === 'CONFIRMED'))
          setCourtError(false)
        })
        .catch(() => setCourtError(true))
        .finally(() => setCourtLoaded(true))


    useEffect(() => {
      if (user.role !== 'OWNER') return
      apiClient.get('/courts/my-courts').then((res) => setCourts(res.data)).catch(() => {})
    }, [])

    useEffect(() => {
      if (user.role !== 'OWNER') return
      loadCourtBookings()
      const interval = setInterval(() => loadCourtBookings(true), 120000)
      return () => clearInterval(interval)
    }, [])

    //Άνοιγμα του ματς (χρησιμοποιείται και από την κάρτα και από το κουμπί "Λεπτομέρειες")
    const openNextMatch = () => {
      if (!nextMatch) return
      const item = {
        courtName: nextMatch.raw.court?.name,
        startTime: nextMatch.startTime,
        endTime: nextMatch.raw.endTime || null,
        isJoined: nextMatch.isJoined,
        raw: nextMatch.raw,
      }
      navigate('/booking-detail', { state: { item } })
    }

    //Αντιγραφή που δουλεύει και σε http (όταν δεν υπάρχει navigator.clipboard)
    const copyText = async (text) => {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        return
      }
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (!ok) throw new Error('copy failed')
    }

    //Μοίρασμα: native share στο κινητό (WhatsApp/Viber κλπ), αλλιώς αντιγραφή στο clipboard
    const handleShareNextMatch = async (e) => {
      e.stopPropagation()   //να μην ανοίξει η κάρτα
      if (!nextMatch) return
      const court = nextMatch.raw.court?.name || 'elev8'
      const text = `Παίζουμε padel στο ${court}, ${formatMatchDate(nextMatch.startTime)}. Έλα κι εσύ!`

      try {
        if (navigator.share) {
          await navigator.share({ title: 'elev8 Padel Club', text, url: window.location.origin })
        } else {
          await copyText(`${text} ${window.location.origin}`)
          setShareCopied(true)
          setTimeout(() => setShareCopied(false), 2000)
        }
      } catch (err) {
        //AbortError = ο χρήστης έκλεισε το παράθυρο share, δεν είναι σφάλμα
        if (err?.name !== 'AbortError') console.error('Share failed:', err)
      }
    }

    //Ενα avatar-κυκλο με ονομα+rating απο κατω (χρησιμοποιειται και στις δυο καρτες: επομενο ματς + κοντινο ανοιχτο)
    const renderMiniSlot = (player, key, isAnonymous = false) => {
      return (
        <div key={key} className="flex flex-col items-center gap-1 flex-shrink-0">
          {isAnonymous ? (
            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 rounded-full bg-violet-500 flex items-center justify-center text-white text-sm sm:text-base font-semibold">
              ?
            </div>
          ) : player ? (
            <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16" textSize="text-xs sm:text-sm lg:text-base" />
          ) : (
            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center text-zinc-500">
              <Plus size={14} />
            </div>
          )}
          <span className="text-slate-300 text-[10px] sm:text-xs lg:text-sm max-w-[52px] sm:max-w-[64px] lg:max-w-[80px] text-center">
            {isAnonymous ? (
              <span className="block">Guest</span>
            ) : player ? (
              <>
                <span className="block">{player.fullName?.split(' ')[0] || '-'}</span>
                {player.rating !== undefined && <span className="block text-slate-500">({player.rating})</span>}
              </>
            ) : (
              <span className="text-slate-500">Ελεύθερη</span>
            )}
          </span>
        </div>
      )
    }


    //Compact γραμμη με avatar (Ομαδα Α/Β για Τενις/Παντελ, απλη λιστα αλλιως) - δεχεται matchRequest, creator, court type
    const renderAvatarsRow = (matchRequestObj, creatorUser, courtType) => {
        const totalSpots = matchRequestObj.playersNeeded + 1
        //Στα φιλικα δεν εχει ομαδες
        const ownTeamSize = matchRequestObj.isFriendlyMatchRequest ? null : getOwnTeamSize(courtType)

        if (ownTeamSize === null) {
            //Φιλικο ή ελευθερος τυπος γηπεδου - χωρις ομαδες
            const fixedCapacity = getFixedCapacity(courtType)
            const capacity = fixedCapacity ?? totalSpots

            const allPlayers = [creatorUser, ...matchRequestObj.participants.map(toPlayerLike)]
                .filter(Boolean)
                .slice(0, capacity)

            const remaining = capacity - allPlayers.length
            const spotsLeft = Math.max(totalSpots - allPlayers.length, 0)
            const emptyCount = Math.min(spotsLeft, remaining)
            const anonymousCount = fixedCapacity !== null ? remaining - emptyCount : 0

            return (
                <div className="flex items-start gap-1.5 lg:gap-4 flex-wrap justify-center">
                    {allPlayers.map((p, i) => renderMiniSlot(p, p.id ?? i))}
                    {Array.from({ length: anonymousCount }).map((_, i) => renderMiniSlot(null, `a-${i}`, true))}
                    {Array.from({ length: emptyCount }).map((_, i) => renderMiniSlot(null, `e-${i}`))}
                </div>
            )
        }

        //Ανταγωνιστικο Τενις/Παντελ - Ομαδα Α / Ομαδα Β
        const team1Participants = matchRequestObj.participants.filter((p) => p.team === 1)
        const team2Participants = matchRequestObj.participants.filter((p) => p.team !== 1)
        const team1Players = [creatorUser, ...team1Participants.map(toPlayerLike)].filter(Boolean)
        const team1Empty = Math.max(ownTeamSize - team1Players.length, 0)
        const team2Players = team2Participants.map(toPlayerLike).filter(Boolean)
        const team2Empty = Math.max((totalSpots - ownTeamSize) - team2Players.length, 0)

        return (
            <div className="flex items-start gap-1.5 lg:gap-4">
                {team1Players.map((p, i) => renderMiniSlot(p, p.id ?? `t1-${i}`))}
                {Array.from({ length: team1Empty }).map((_, i) => renderMiniSlot(null, `t1e-${i}`))}
                <div className="w-px h-14 sm:h-16 lg:h-20 bg-zinc-600 mx-2 flex-shrink-0" />
                {team2Players.map((p, i) => renderMiniSlot(p, p.id ?? `t2-${i}`))}
                {Array.from({ length: team2Empty }).map((_, i) => renderMiniSlot(null, `t2e-${i}`))}
            </div>
        )
    }


    //Μορφοποιηση ωρας σαν στο NotificationsPage (Σημερα/Χθες/πληρης ημερομηνια)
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

    //Κλικ σε ειδοποιηση απο το dropdown: μαρκαρισμα ως διαβασμενη + navigation αν εχει booking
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
    
    //Κλεινει τα dropdown οταν κανεις κλικ εξω απο αυτο
    useEffect (() => {
      const handleClickOutside = (e) => {
        if (menuRef.current && !menuRef.current.contains(e.target)) {
          setMenuOpen(false)
        }
         if (notifRef.current && !notifRef.current.contains(e.target)) {
          setNotifOpen(false)
        }
        if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false)
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    },  [])

    //Δειχνουμε μονο τις 5 πιο πρόσφατες στο dropdown
    const recentNotifications = notifications.slice(0, 5)

    const playerAction = [
      {onClick: () => setPlayOpen(true), icon: Swords, label: 'Παίξε Τώρα', subtitle: 'Κλείσε γήπεδο, βρες ματς ή παίκτες!', primary: true},
      {to: '/my-bookings', icon: CalendarDays, label: 'Οι κρατήσεις μου', subtitle: 'Διαχειρίσου τις κρατήσεις σου!'},
    ]

    

    const actions = user.role === 'PLAYER' ? playerAction : []

    const isOwner = user.role === 'OWNER'
    //Ημερομηνία για το μικρό hero του owner, π.χ. "Κυριακή 8 Νοεμβρίου"
    const todayLabel = (() => {
      const s = new Date().toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' })
      return s.charAt(0).toUpperCase() + s.slice(1)
    })()


    //Πηγαίνει στην επόμενη/προηγούμενη φωτογραφία μέσα στο lightbox, με κυκλική περιήγηση
    const showNextImage = () => {
        setLightboxIndex((prev) => (prev + 1) % GALLERY_IMAGES.length)
    }
    const showPrevImage = () => {
        setLightboxIndex((prev) => (prev - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length)
    }

    //Για να κρυβουμε τις καρτες επομενο ματς, ανοιχτα ματς και στατιστικων οταν δεν υπαρχουν
    const hasNextMatch = !!nextMatch
    const hasStats = stats && (stats.wins + stats.losses) > 0
    const hasOpenMatches = nextOpenMatches.length > 0

    const actionsGrid = (
      <div className={`grid gap-3 ${
          user.role === 'OWNER'
            ? 'mb-6 grid-cols-1 sm:grid-cols-3'
            : 'mb-10 grid-cols-1 sm:grid-cols-2'
      }`}>
        {actions.map((a) => (
          //Το ref μπαίνει μόνο στην primary κάρτα (Παίξε Τώρα). Το key πήγε από το ActionCard στο div
          <div key={a.label} ref={a.primary ? playCardRef : null}>
            <ActionCard
              to={a.to}
              onClick={a.onClick}
              icon={a.icon}
              label={a.label}
              subtitle={a.subtitle}
              compact={user.role === 'OWNER'}
              primary={a.primary}
            />
          </div>
        ))}
      </div>
    )

    const handleSearch = (e) => {
      e.preventDefault()
      if (activeIdx >= 0 && searchResults[activeIdx]) return openResult(searchResults[activeIdx])
      const q = searchQuery.trim()
      if (q) { setSearchOpen(false); navigate(`/my-court-bookings?q=${encodeURIComponent(q)}`) }
    }

    const ownerBar = (
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center gap-3 rounded-[28px] border border-zinc-800 ring-1 ring-brand-accent/10 bg-brand-surface p-3 shadow-lg shadow-black/40 card-grain">
        <Link
          to="/bookings/new"
          className="group relative overflow-hidden flex items-center justify-center gap-3 h-14 lg:h-[68px] px-7 rounded-[20px] bg-gradient-to-br from-brand-accent to-lime-500 text-black font-bold text-lg lg:text-xl border border-lime-300/40 shadow-lg shadow-brand-accent/30 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-accent/40 transition-all duration-200 cursor-pointer"
        >
          <span className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-white/30 blur-sm animate-shine" />
          <Plus size={24} strokeWidth={2.5} className="relative" />
          <span className="relative whitespace-nowrap ">Νέα Κράτηση</span>
        </Link>

        <form ref={searchRef} onSubmit={handleSearch} className="relative flex-1 min-w-0">
          <label className="flex items-center gap-2 sm:gap-3 h-14 lg:h-[68px] px-4 sm:px-5 rounded-[20px] bg-zinc-900 border border-zinc-600 text-slate-400 focus-within:border-brand-accent/60 transition-colors">
            <Search size={20} className="flex-shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); setActiveIdx(-1) }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleSearchKey}
              placeholder="Παίκτη, γήπεδο ή τηλέφωνο…"
              aria-label="Αναζήτηση κρατήσεων"
              autoComplete="off"
              className="w-full min-w-0 bg-transparent text-white placeholder:text-slate-500 outline-none"
            />
          </label>

          {searchOpen && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 p-2 shadow-xl shadow-black/60">
              {searchResults.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-slate-400">Δεν βρέθηκε κράτηση</p>
              ) : (
                <>
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Κρατήσεις</p>
                  {searchResults.map((b, i) => {
                    const who = b.player?.fullName || b.guestName || '-'
                    const missing = b.matchRequest?.playersNeeded
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onMouseEnter={() => setActiveIdx(i)}
                        onClick={() => openResult(b)}
                        className={`block w-full cursor-pointer rounded-xl border-l-4 px-3 py-2 text-left transition-colors ${
                          i === activeIdx ? 'bg-zinc-800 border-l-brand-accent' : 'border-l-zinc-700 hover:bg-zinc-800'
                        }`}
                      >
                        <p className="truncate text-white font-semibold">
                          {who} <span className="font-normal text-slate-400">· {b.court?.name}</span>
                        </p>
                        <p className="text-sm text-slate-400">{formatMatchDate(b.startTime)}</p>
                      </button>
                    )
                  })}
                  <p className="px-3 pb-1 pt-2 text-xs text-slate-500">Enter για όλα τα αποτελέσματα</p>
                </>
              )}
            </div>
          )}
        </form>

        <div className="hidden lg:block w-px h-11 bg-zinc-700" />
        
        <div className="grid grid-cols-2 lg:flex gap-2 sm:gap-3">
          <TopGlowLine />
          <Link
            to="/my-court-bookings"
            className="group flex items-center gap-2 sm:gap-3 min-h-14 lg:h-[68px] py-2 lg:py-0 pl-3 sm:pl-4 pr-2.5 sm:pr-3 lg:pl-5 rounded-[20px] bg-zinc-800 border border-brand-accent/50 shadow-md shadow-black/30 hover:border-brand-accent/60 hover:bg-zinc-700 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold text-brand-accent tabular-nums shrink-0">{ownerStats.today}</span>
            <span className="min-w-0 text-xs sm:text-sm font-semibold leading-tight text-slate-200">Κρατήσεις<br />στα γήπεδα μου</span>
            <ChevronRight size={20} className="hidden sm:block ml-auto shrink-0 text-brand-accent group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <Link
            to="/matches/register"
            className="group flex items-center gap-2 sm:gap-3 min-h-14 lg:h-[68px] py-2 lg:py-0 pl-3 sm:pl-4 pr-2.5 sm:pr-3 lg:pl-5 rounded-[20px] bg-zinc-800 border border-sky-500/40 shadow-md shadow-black/30 hover:border-sky-400 hover:bg-[#12354a] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold text-sky-400 tabular-nums shrink-0">{ownerStats.noResult}</span>
            <span className="min-w-0 whitespace-nowrap text-xs sm:text-sm font-semibold leading-tight text-slate-200">
              Καταγραφή Ματς
              <span className="block text-sky-400 font-medium">
                <span className="sm:hidden">σε αναμονή</span>
                <span className="hidden sm:inline">περιμένουν αποτέλεσμα</span>
              </span>
            </span>
            <ChevronRight size={20} className="hidden sm:block ml-auto shrink-0 text-sky-400 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    )

    return (
      <div className="relative min-h-screen overflow-hidden">
        <PageBackground variant="ball"/>

        {/* Hero band μεφωτο γηπεδου */}
        <div 
          className="relative z-20 bg-cover bg-center"
          style={{backgroundImage: `linear-gradient(180deg, rgba(0, 5, 16, 0.55), rgba(10,10,10,0.98)), url(${HERO_IMAGE})`}}
        >
          <div className="p-1 sm:p-8 sm:py-10 lg:py-16 pb-8 sm:pb-10 lg:pb-16 w-full flex flex-wrap md:flex-nowrap items-center gap-3">

            {/* Λογότυπο - αριστερή στήλη */}
            <div className="order-1 flex-1 md:flex-1 relative flex justify-start">
              <button
                  onClick={() => window.location.reload()}
                  className="cursor-pointer md:absolute md:left-0 md:top-1/2 md:-translate-y-1/2"
              >
                <img src={logo} alt="Elev8 Padel Club" className="-ml-5 sm:-ml-2 lg:-ml-6 h-22 sm:h-14 md:h-25 lg:h-36 xl:h-40 w-auto object-contain" />
              </button>
            </div>

            {/* Bell + avatar - πάντα ορατά. Στο κινητό: πάνω γραμμή, τέρμα δεξιά. Στο tablet/desktop: δεξιά στήλη */}
            <div className="order-2 md:order-3 flex-shrink-0 md:w-auto md:flex-1 flex justify-end items-center gap-3 sm:gap-4  pr-1.5 sm:pr-0">
              <div className = "relative" ref = {notifRef}>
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
                  <div className = "fixed left-1/2 top-20 z-50 w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:z-10 sm:mt-2 sm:w-80 sm:translate-x-0">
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
                  className = "block rounded-full ring-2 ring-brand-accent cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <Avatar name={user.fullName} avatarUrl={user.avatarUrl} size="w-10 h-10 lg:w-14 lg:h-14" textSize="text-base lg:text-xl" />
                </button>

                {menuOpen && (
                  <div className = "absolute right-0 mt-2 w-56 bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-lg shadow-lg overflow-hidden z-10">
                    <div className = "px-4 py-3 border-b border-zinc-700">
                      <p className = "text-white text-sm font-semibold truncate">{user.fullName}</p>
                      <p className = "text-slate-400 text-xs truncate">{user.email}</p>
                    </div>
                    
                    <Link
                      to = "/profile"
                      onClick = {() => setMenuOpen(false)}
                      className = "flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                    >
                      <span className = "w-32 flex items-center gap-2">
                        <span className = "w-5 h-5 flex items-center justify-center flex-shrink-0">
                          <User size = {16} />
                        </span>
                        Το Προφίλ μου
                      </span>
                    </Link>

                    <Link
                      to = "/leaderboard"
                      onClick = {() => setMenuOpen(false)}
                      className = "flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                    >
                      <span className = "w-32 flex items-center gap-2">
                        <span className = "w-5 h-5 flex items-center justify-center flex-shrink-0">
                          <Podium size = {20} />
                        </span>
                        Κατάταξη
                      </span>
                    </Link>

                    {user.role === 'OWNER' && (
                      <>
                        <Link
                          to = "/my-courts"
                          onClick = {() => setMenuOpen(false)}
                          className = "flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                        >
                          <span className = "w-32 flex items-center gap-2">
                            <span className = "w-5 h-5 flex items-center justify-center flex-shrink-0">
                              <MapPin size = {16} />
                            </span>
                            Τα Γήπεδά μου
                          </span>
                        </Link>

                        <Link
                          to="/my-leagues"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-center px-4 py-2 text-slate-300 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                        >
                          <span className="w-32 flex items-center gap-2">
                            <span className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                              <Trophy size={16} />
                            </span>
                            Πρωταθλήματα
                          </span>
                        </Link>
                      </>
                    )}

                    <button
                      onClick = {handleLogout}
                      className = "w-full flex items-center justify-center px-4 py-2 text-red-400 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
                    >
                      <span className = "w-32 flex items-center gap-2">
                        <span className = "w-5 h-5 flex items-center justify-center flex-shrink-0">
                          <LogOut size = {16} />
                        </span>
                        Αποσύνδεση
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Κέντρο: κείμενο */}
            <div className="order-3 md:order-2 w-full md:w-auto flex flex-col items-center text-center">
              <h1 className="text-2xl sm:text-3xl md:text-3xl lg:text-4xl font-bold text-white">
                Καλώς ήρθες, {user.fullName} 
              </h1>
              <p className="text-slate-200 text-xs sm:text-sm md:text-base lg:text-lg mt-1 sm:mt-2">
                {isOwner ? todayLabel : 'Ετοιμος για το επόμενο ματς;'}
              </p>
            </div>

          </div>
        </div>  
            
        <div className={`relative z-10 p-4 sm:p-8 pt-6 pb-24 sm:pb-24 md:pb-8 mx-auto max-w-7xl ${user.role === 'OWNER' ? '2xl:max-w-[1800px]' : ''}`}>
          {user.role === 'PLAYER' && (
                <div className = "grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 items-stretch">
                  {/*Το δικο μου επομενο ματς - με avatar οπως στο BookingDetailPage */}
                  <Card
                      onClick={openNextMatch}
                      hover={hasNextMatch}
                      className={`p-4 ${hasNextMatch ? 'cursor-pointer' : 'hidden md:block'}`}
                    >

                    {nextMatch ? (() => {
                      const raw = nextMatch.raw
                      const matchRequestObj = nextMatch.isJoined ? raw : raw.matchRequest
                      const courtType = raw.court?.type
                      const creatorUser = nextMatch.isJoined ? raw.creator : (matchRequestObj?.creator || raw.player)

                      return (
                          <div className="relative">
                              <div className="absolute top-0 left-0 w-10 h-10 rounded-lg bg-white/10 text-white flex items-center justify-center">
                                <AlarmClockCheck size={20} />
                              </div>

                              {/* Share πάνω δεξιά */}
                              <button
                                onClick={handleShareNextMatch}
                                aria-label="Μοίρασε"
                                className="absolute top-0 right-0 w-10 h-10 rounded-lg border border-brand-accent/40 bg-brand-accent/10 text-brand-accent hover:bg-brand-accent hover:text-black flex items-center justify-center transition-colors cursor-pointer"
                              >
                                {shareCopied ? <CheckCheck size={18} /> : <Share2 size={18} />}
                              </button>

                              <div className="text-center">
                                  <p className="text-brand-accent text-xs sm:text-sm uppercase tracking-wide font-semibold">Επόμενο ματς</p>
                                  <p className="text-white text-base lg:text-lg font-bold truncate mt-0.5">{formatMatchDate(nextMatch.startTime)}</p>
                                  <p className="text-slate-400 text-xs sm:text-sm mb-2">{raw.court?.name}</p>
                                  <div className="flex justify-center">
                                    {matchRequestObj && renderAvatarsRow(matchRequestObj, creatorUser, courtType)}
                                  </div>
                              </div>
                          </div>
                      )
                    })() : (
                          //Empty state: γεμίζει όλο το ύψος της κάρτας και κεντράρει εικονίδιο + κείμενο
                          <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-2 text-center">
                              <div className="w-10 h-10 rounded-lg bg-white/10 text-white flex items-center justify-center">
                                  <AlarmClockCheck size={20} />
                              </div>
                              <p className="text-slate-400 text-sm">Δεν έχεις προγραμματισμένο ματς</p>
                          </div>
                      )}
                  </Card>

                  {/*Τα 4 πιο κοντινά ανοιχτά αιτήματα - carousel με τελίτσες */}
                    <Card
                        hover={hasOpenMatches}
                        className={`relative p-4 flex-col ${hasOpenMatches ? 'flex' : 'hidden md:flex'}`}
                      >
                        {nextOpenMatches.length > 0 ? (
                      <>
                        <div
                          ref={openCarouselRef}
                          onScroll={handleOpenScroll}
                          className="flex flex-1 overflow-x-auto snap-x snap-mandatory scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                        >
                          {nextOpenMatches.map((m) => (
                            <Link
                              key={m.id}
                              to={`/matches/open?highlight=${m.id}`}
                              className="min-w-full snap-center block relative"
                            >
                              <div className="absolute top-0 left-0 w-10 h-10 rounded-lg bg-white/10 text-white text-brand-accent flex items-center justify-center">
                                <UserPlus size={20} />
                              </div>

                              {/* Badge πάνω δεξιά: κινητό + μεγάλες οθόνες (όχι σε md, όπου η κάρτα είναι στενή) */}
                              <div
                                className="absolute top-0 right-0 h-10 flex items-center z-10 md:hidden lg:flex"
                                onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
                              >
                                <MatchTypeBadge isFriendly={m.isFriendlyMatchRequest} short={true} className="text-[10px] sm:text-xs" />
                              </div>

                              <div className="text-center">
                                <p className="text-brand-accent text-xs sm:text-sm uppercase tracking-wide">Kανε JOIN και Παιξε!</p>
                                <p className="text-white text-sm sm:text-base lg:text-lg font-semibold truncate">{formatMatchDate(m.requestedTime)}</p>

                                {/* Badge μέσα στη ροή: μόνο σε md (768–1023px) */}
                                <div
                                  className="hidden md:flex lg:hidden justify-center mt-1"
                                  onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
                                >
                                  <MatchTypeBadge isFriendly={m.isFriendlyMatchRequest} short={true} className="text-[10px]" />
                                </div>

                                <p className="text-slate-400 text-xs sm:text-sm mb-2">{m.court?.name}</p>
                                <div className="flex justify-center">
                                  {renderAvatarsRow(m, m.creator, m.court?.type)}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>

                        {/* Βελάκια - μόνο σε υπολογιστή */}
                        {nextOpenMatches.length > 1 && (
                          <>
                            <button
                              onClick={() => goToOpenMatch((openIndex - 1 + nextOpenMatches.length) % nextOpenMatches.length)}
                              aria-label="Προηγούμενο ματς"
                              className="hidden md:flex absolute left-1 top-1/2 -translate-y-1/2 w-6 h-6 items-center justify-center text-brand-accent hover:opacity-70 cursor-pointer transition-opacity"                            >
                              <ChevronLeft size={18} />
                            </button>
                            <button
                              onClick={() => goToOpenMatch((openIndex + 1) % nextOpenMatches.length)}
                              aria-label="Επόμενο ματς"
                              className="hidden md:flex absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 items-center justify-center text-brand-accent hover:opacity-70 cursor-pointer transition-opacity"
                            >
                              <ChevronRight size={18} />
                            </button>
                          </>
                        )}

                        {/* Τελίτσες */}
                        {nextOpenMatches.length > 1 && (
                          <div className="flex justify-center gap-1.5 mt-3">
                            {nextOpenMatches.map((m, i) => (
                              <button
                                key={m.id}
                                onClick={() => goToOpenMatch(i)}
                                aria-label={`Ματς ${i + 1}`}
                                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                  i === openIndex ? 'w-4 bg-brand-accent' : 'w-1.5 bg-zinc-600'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                        <div className="w-10 h-10 rounded-lg bg-white/10 text-white flex items-center justify-center">
                          <UserPlus size={20} />
                        </div>
                        <p className="text-slate-400 text-sm">Δεν υπάρχουν ανοιχτά αιτήματα αυτή τη στιγμή</p>
                      </div>
                    )}
                  </Card>

                  {/* Μini στατιστικα*/}
                  <Card
                    as={Link}
                    to="/profile"
                    className={`p-4 flex-col ${hasStats ? 'flex' : 'hidden md:flex'}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-white/10 text-white flex items-center justify-center flex-shrink-0">
                        <ChartSpline size={20} />
                      </div>
                        <p className="flex-1 text-white text-sm sm:text-base lg:text-lg font-bold uppercase tracking-wide text-center truncate">
                        τα Στατιστικα μου
                      </p>
                      <div className="w-10 h-10 flex-shrink-0" aria-hidden="true" />
                    </div>
                    <div className="flex items-center justify-around flex-1">
                      <div className = "flex flex-col items-center gap-1">
                        <Podium className = "text-brand-accent w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                        <span className = "text-white text-sm sm:text-base lg:text-2xl font-bold">{currentRating}</span>
                        <span className = "text-slate-500 text-[10px] sm:text-xs lg:text-sm uppercase">Rating</span>
                      </div>
                      <div className = "flex flex-col items-center gap-1">
                        <Award className = "text-brand-accent w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                        <span className = "text-white text-sm sm:text-base lg:text-2xl font-bold">{stats ? `${stats.wins}-${stats.losses}` : '-'}</span>
                        <span className = "text-slate-500 text-[10px] sm:text-xs lg:text-sm uppercase">Νίκες-Ήττες</span>
                      </div>
                      <div className = "flex flex-col items-center gap-1">
                        <Percent className = "text-brand-accent w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                        <span className = "text-white text-sm sm:text-base lg:text-2xl font-bold">{stats ? `${stats.winRate}%` : '-'}</span>
                        <span className = "text-slate-500 text-[10px] sm:text-xs lg:text-sm uppercase">Win Rate</span>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {/* OWNER: κουμπιά, πρόγραμμα και εκκρεμότητες */}
              {isOwner && ownerBar}
              {isOwner && courtError && <LoadError onRetry={() => loadCourtBookings()} />}
              {isOwner && <DayTimeline bookings={timelineBookings} courts={padelCourts} loading={!courtLoaded} date={selectedDate} onDateChange={setSelectedDate} onMoveBooking={moveBooking} onCancelBooking={cancelBooking} onRequestConfirmation={requestConfirmation} />}
              {isOwner && <TodaySchedule bookings={dayBookings} loading={!courtLoaded} date={selectedDate} isToday={isSelectedToday} />}
              {isOwner && <PendingActions bookings={courtBookings} onAcknowledge={acknowledgeDeclines} loading={!courtLoaded} />}


              {/* PLAYER: κουμπιά κάτω από τις κάρτες (όπως πριν) */}
              {user.role !== 'OWNER' && actionsGrid}

                {/*Gallery με λωριδα απο φωτο του καλπμ*/}
                {user.role !== 'OWNER' && (
                  <div>
                    <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-wide mb-3">Oι Εγκαταστάσεις μας</h2>
                    <div className = "relative group">
                      <div 
                        ref = {galleryRef}
                        className = "flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                      >
                        {GALLERY_IMAGES.map((src, index) => (
                          <div key = {src} 
                            onClick = {() => setLightboxIndex(index)}
                            className="flex-shrink-0 w-[92%] sm:w-[45%] lg:w-[31%] aspect-video rounded-xl overflow-hidden bg-zinc-900 cursor-pointer snap-start ring-1 ring-brand-accent/10"
                          >
                            <img src= {src} loading="lazy" decoding="async" alt="Elev8 Padel Club" className="w-full h-full object-cover hover:scale-105 transition-transform duration-150" />
                          </div>
                        ))}
                      </div>

                      <button   
                        onClick = {() => scrollGallery('left')}
                        className = "absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 bg-black/60 hover:bg-black/80 text-white rounded-full p-2 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      >
                        <ChevronLeft size = {20} />  
                      </button>
                      <button   
                        onClick = {() => scrollGallery('right')}
                        className = "absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 bg-black/60 hover:bg-black/80 text-white rounded-full p-2 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      >
                        <ChevronRight size = {20} />  
                      </button>                    
                    </div>
                  </div>
                )}

                {/* Floating "Παίξε Τώρα": μόνο κινητό (md:hidden), εμφανίζεται όταν η κανονική κάρτα δεν φαίνεται */}
                {user.role === 'PLAYER' && (
                  <div
                    className={`md:hidden fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-sm transition-all duration-300 ${
                      playCardVisible
                        ? 'opacity-0 translate-y-6 pointer-events-none'   //κρυμμένο και μη-πατήσιμο όταν φαίνεται η κανονική κάρτα
                        : 'opacity-100 translate-y-0'                      //εμφανίζεται με animation από κάτω
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPlayOpen(true)}   //ανοίγει το ίδιο PlayModal με την κανονική κάρτα
                      className="w-full flex items-center justify-center gap-3 rounded-full px-6 py-3 bg-gradient-to-br from-brand-accent to-lime-500 text-black font-bold border border-lime-300/40 shadow-md shadow-brand-accent/40 cursor-pointer"
                    >
                      <Swords size={22} />
                      Παίξε Τώρα
                    </button>
                  </div>
                )}

                {playOpen && (
                  <PlayModal onClose={() => setPlayOpen(false)} openCount={nextOpenMatches.length} />
                )}
            
                {/* Modal υπενθυμίσεων ματς - μία φορά ανά session μετά το login */}
                {showReminderModal && (
                  <ModalShell
                    onClose={() => setShowReminderModal(false)}
                    title={
                      <span className="flex items-center gap-2 text-brand-accent">
                        <AlarmClockCheck size={20} />
                        <span className="text-white">
                          {reminderNotifs.every((n) => n.type === 'BOOKING_RESCHEDULED')
                            ? 'Αλλαγή ώρας ματς'
                            : reminderNotifs.every((n) => n.type === 'BOOKING_REMINDER')
                              ? 'Υπενθύμιση Ματς'
                              : 'Ενημερώσεις Ματς'}
                        </span>
                      </span>
                    }
                  >
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-800">
                      {reminderNotifs.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setShowReminderModal(false)
                            handleNotifClick(n)
                          }}
                          className="px-5 py-4 hover:bg-zinc-800 cursor-pointer transition-colors"
                        >
                          {n.booking?.court?.name && (
                            <p className="text-white font-semibold text-sm mb-1">{n.booking.court.name}</p>
                          )}
                          <p className="text-slate-300 text-sm leading-snug">{n.message}</p>
                          {n.booking?.startTime && (
                            <p className="text-slate-500 text-xs mt-1">{formatRelative(n.booking.startTime)}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        reminderNotifs.forEach((n) => {
                          apiClient.patch(`/notifications/${n.id}/read`).catch(() => {})
                        })
                        setNotifications((prev) =>
                          prev.map((x) =>
                            reminderNotifs.some((r) => r.id === x.id) ? { ...x, isRead: true } : x
                          )
                        )
                        setUnreadCount((c) => Math.max(0, c - reminderNotifs.length))
                        setShowReminderModal(false)
                      }}
                      className="w-full py-3 text-sm font-semibold text-brand-accent hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Tο είδα
                    </button>
                  </ModalShell>
                )}

                {/*Lightbox μεγενθυμενη φωτο κλεινει με κλικ εξω η στο Χ η με Esc*/}
                {/*Lightbox μεγενθυμενη φωτο - κλεινει με κλικ εξω/Χ/Esc, navigation με βελη ή κλικ */}
                {lightboxIndex !== null && (
                  <div  
                      onClick = {() => setLightboxIndex(null)}
                      className = "fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-8 cursor-pointer"
                  >
                      <button
                          onClick = {() => setLightboxIndex(null)}
                          className = "absolute top-2 right-6 text-white hover:text-brand-accent cursor-pointer"
                      >
                          <X size = {32} />
                      </button>

                      <button
                          onClick = {(e) => { e.stopPropagation(); showPrevImage() }}
                          className = "absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/80 text-white rounded-full p-2 sm:p-3 cursor-pointer"
                      >
                          <ChevronLeft size = {20} />
                      </button>

                      <img  
                          src = {GALLERY_IMAGES[lightboxIndex]}
                          alt = "Elev8 Padel Club"
                          onClick = {(e) => e.stopPropagation()}
                          className = "max-w-full max-h-full rounded-xl object-contain"
                      />

                      <button
                          onClick = {(e) => { e.stopPropagation(); showNextImage() }}
                          className = "absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/80 text-white rounded-full p-2 sm:p-3 cursor-pointer"
                      >
                          <ChevronRight size = {20} />
                       </button>
                  </div>
                )}
        </div>
      </div>
    )
}


export default DashboardPage
