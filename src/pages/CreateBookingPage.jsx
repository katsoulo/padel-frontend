import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import apiClient from "../api/client";
import { PhoneCall, Check, CalendarClock, Clock, User, AlertCircle } from "lucide-react";
import PageHero from "../components/PageHero";
import TopGlowLine from "../components/TopGlowLine";
import PageBackground from "../components/PageBackground";
import DateStrip from "../components/booking/DateStrip";
import CourtPicker from "../components/booking/CourtPicker";
import TimeSlotGrid from "../components/booking/TimeSlotGrid";
import DayMiniTimeline from "../components/booking/DayMiniTimeline";
import CustomerPicker from "../components/booking/CustomerPicker";
import MatchOptions from "../components/booking/MatchOptions";
import BookingSummary from "../components/booking/BookingSummary";
import BookingSuccess from "../components/booking/BookingSuccess";
import OpenMatchesPanel from "../components/booking/OpenMatchesPanel";
import MatchPreviewModal from "../components/MatchPreviewModal";
import { formatDuration } from "../utils/daySchedule";
import {
    DURATIONS, STATUS_MESSAGES, buildSlotTimes, dateTimeOf, formatDateLong,
    isRangeFree, minsToLabel, slotStatus, todayStr, courtTypeLabel,
    matchTimeLabel, openSpotsOf, getOwnerMatchFit, toDateStr, unavailableSlots,
} from "../utils/bookingSlots";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";
const RECENTS_KEY = 'elev8.recentBookingPlayers'

const readRecentIds = () => {
    try { return JSON.parse(localStorage.getItem(RECENTS_KEY)) || [] } catch { return [] }
}
const saveRecentId = (id) => {
    try { localStorage.setItem(RECENTS_KEY, JSON.stringify([id, ...readRecentIds().filter((x) => x !== id)].slice(0, 5))) } catch { /* αγνοούμε */ }
}

//Προσυμπλήρωση από το χρονοδιάγραμμα του dashboard: /bookings/new?courtId=3&date=2026-11-09&start=17:30&until=19:00
const parsePrefill = (params) => {
    const out = { courtId: '', date: '', startMins: null, duration: 60 }

    const court = params.get('courtId')
    if (court && /^\d+$/.test(court)) out.courtId = court

    const date = params.get('date')
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= todayStr()) out.date = date

    const start = params.get('start')
    const m = start && /^(\d{1,2}):(\d{2})$/.exec(start)
    if (m) {
        //στρογγυλεύουμε προς τα πάνω στα 15'
        const total = Math.ceil((Number(m[1]) * 60 + Number(m[2])) / 15) * 15
        const h = Math.floor(total / 60)
        //το ωράριο ξεκινάει στις 09 και η τελευταία έναρξη είναι 22:45
        if (h >= 9 && h <= 22) {
            out.startMins = total

            //αν ξέρουμε πόσο χωράει (until): 90' αν χωράει, αλλιώς 60'
            const until = params.get('until')
            const u = until && /^(\d{1,2}):(\d{2})$/.exec(until)
            if (u) {
                const free = Number(u[1]) * 60 + Number(u[2]) - total
                out.duration = free >= 90 ? 90 : 60
            }

            //αν ο owner διάλεξε λήξη με σύρσιμο: η μεγαλύτερη διάρκεια (60/90/120) που δεν περνάει τη λήξη
            const end = params.get('end')
            const e = end && /^(\d{1,2}):(\d{2})$/.exec(end)
            if (e) {
                const mins = Number(e[1]) * 60 + Number(e[2]) - total
                const fits = DURATIONS.filter((d) => d <= mins)
                if (fits.length) out.duration = fits[fits.length - 1]
            }
        }
    }
    return out
}

//Σκούρο πλαίσιο μέσα στην κάρτα, ίδιο με το χρονοδιάγραμμα του dashboard (με την αχνή λαχανί λάμψη στη γωνία)
const frameClass = "relative overflow-hidden rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 p-3 sm:p-4 card-grain card-glow"
const frameLabel = "text-xs text-slate-300 mb-2"

const sectionClass = "relative bg-zinc-800/80 rounded-xl p-2.5 sm:p-5 border border-white/10 ring-1 ring-brand-accent/10 card-grain"

function SectionTitle({ children, done }) {
    return (
        <h2 className="flex items-center gap-2 text-white text-base font-semibold mb-3">
            {children}
            {done && (
                <span className="w-4 h-4 rounded-full bg-brand-accent text-black flex items-center justify-center" aria-label="Ολοκληρώθηκε">
                    <Check size={11} strokeWidth={3} />
                </span>
            )}
        </h2>
    )
}

//Τίτλος πλαισίου με φωτεινή μπάρα και εικονίδιο, όπως το "Χρονοδιάγραμμα" του dashboard
function FrameHeading({ icon: Icon, children, done, className = '' }) {
    return (
        <h3 className={`flex items-center gap-2 text-white text-base font-bold uppercase tracking-wide mb-4 ${className}`}>
            <span aria-hidden="true" className="w-[5px] h-[28px] rounded-full bg-lime-400 shadow-[0_0_14px_rgba(163,230,53,.6)] shrink-0" />
            <Icon size={20} strokeWidth={2} className="-ml-1 shrink-0 text-white" />
            {children}
            {done && (
                <span className="w-4 h-4 rounded-full bg-brand-accent text-black flex items-center justify-center" aria-label="Ολοκληρώθηκε">
                    <Check size={11} strokeWidth={3} />
                </span>
            )}
        </h3>
    )
}

function CreateBookingForm({ usePrefill, onReset }) {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const [prefill] = useState(() => usePrefill ? parsePrefill(searchParams) : parsePrefill(new URLSearchParams()))   //διαβάζεται μία φορά, στο άνοιγμα της σελίδας
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [serverError, setServerError] = useState('')
    const [previewOpen, setPreviewOpen] = useState(false)   //modal επιβεβαίωσης με την πλήρη σύνοψη
    const [attempted, setAttempted] = useState(false)
    const [created, setCreated] = useState(null)   //στοιχεία της κράτησης για την οθόνη επιβεβαίωσης

    const [courtId, setCourtId] = useState(prefill.courtId)   // '' | 'any' | id γηπέδου
    const [date, setDate] = useState(prefill.date || todayStr())
    const [startMins, setStartMins] = useState(prefill.startMins)
    const [duration, setDuration] = useState(prefill.duration)
    const [availState, setAvailState] = useState({ key: '', data: {} })   // data: { [courtId]: πιασμένα slots [{startTime, endTime}] }
    const [now, setNow] = useState(() => Date.now())

    const [openMatch, setOpenMatch] = useState(false)   // false = ολόκληρο γήπεδο, true = χρειάζονται κι άλλοι
    const [playersNeeded, setPlayersNeeded] = useState('1')
    const [isFriendlyMatch, setIsFriendlyMatch] = useState(false)
    const [teammates, setTeammates] = useState([])   // [{type:'registered', id, fullName, avatarUrl}] ή [{type:'guest', name}]

    const [openMatches, setOpenMatches] = useState([])               // όλα τα ανοιχτά αιτήματα ματς (φιλτράρονται ανά μέρα/γήπεδο παρακάτω)
    const [highlightMatchId, setHighlightMatchId] = useState(null)   // ματς που επιλέχθηκε από το χρονοδιάγραμμα ή το grid ωρών
    const [addingMatchId, setAddingMatchId] = useState(null)
    const [matchError, setMatchError] = useState('')
    //Modal "Προσθήκη παίκτη" σε ανοιχτό ματς (πελάτης + προαιρετικά συμπαίκτες)
    const [previewMatch, setPreviewMatch] = useState(null)
    const [party, setParty] = useState([])                 // συμπαίκτες του πελάτη: [{type:'registered', id, fullName}] ή [{type:'guest', name}]
    const [partyQuery, setPartyQuery] = useState('')
    const [partyGuestName, setPartyGuestName] = useState('')
    const [joinError, setJoinError] = useState('')
    const [successTitle, setSuccessTitle] = useState('Η κράτηση καταχωρήθηκε')

    //registered user ή ελεύθερο όνομα (τηλεφωνική κράτηση χωρίς λογαριασμό)
    const [customerMode, setCustomerMode] = useState('registered')   // 'registered' || 'guest'
    const [selectedPlayer, setSelectedPlayer] = useState(null)
    const [guestName, setGuestName] = useState('')
    const [guestPhone, setGuestPhone] = useState('')

    useEffect(() => {
        Promise.all([
            apiClient.get('/courts/my-courts'),
            apiClient.get('/users'),
        ])
            .then(([courtsRes, usersRes]) => {
                setCourts(courtsRes.data)
                setPlayers(usersRes.data.filter((u) => u.role === 'PLAYER'))
                //αν έχει μόνο ένα γήπεδο, το επιλέγουμε μόνοι μας
                if (courtsRes.data.length === 1) setCourtId((cur) => cur || String(courtsRes.data[0].id))
            })
            .catch(() => setServerError('Δεν ήταν δυνατή η φόρτωση δεδομένων'))
            .finally(() => setLoading(false))
    }, [])

    //Η "τώρα" ανανεώνεται κάθε λεπτό ώστε οι ώρες που περνάνε να κλειδώνουν μόνες τους
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 60000)
        return () => clearInterval(id)
    }, [])

    //Τα ανοιχτά ματς φορτώνονται μία φορά (και ανανεώνονται κάθε λεπτό, όπως η "τώρα") και φιλτράρονται τοπικά ανά μέρα και γήπεδο
    const loadOpenMatches = () =>
        apiClient.get('/matches/open', { skipLoading: true })
            .then((res) => setOpenMatches(res.data))
            .catch(() => {})

    useEffect(() => {
        loadOpenMatches()
        const id = setInterval(loadOpenMatches, 60000)
        return () => clearInterval(id)
    }, [])

    const availKey = `${date}|${courts.length}`
    const availability = availState.data
    const availLoading = courts.length > 0 && availState.key !== availKey

    //Διαθεσιμότητα ΟΛΩΝ των γηπέδων για την επιλεγμένη μέρα (για τις κάρτες, το "όποιο είναι ελεύθερο" και το χρονοδιάγραμμα)
    useEffect(() => {
        if (!courts.length) return
        let cancelled = false
        Promise.all(courts.map((c) =>
            apiClient.get(`/courts/${c.id}/availability`, { params: { date } })
                .then((res) => [String(c.id), unavailableSlots(res.data)])
                .catch(() => [String(c.id), []])
        )).then((entries) => {
            if (cancelled) return
            setAvailState({ key: availKey, data: Object.fromEntries(entries) })
        })
        return () => { cancelled = true }
    }, [courts, date, availKey])

    // ---------- Παράγωγα ----------
    //"όποιο είναι ελεύθερο" ισχύει ανά τύπο γηπέδου (courtId = 'any:PADEL'), ώστε να μην κλείνει π.χ. τένις όταν θες padel
    const anyMode = courtId.startsWith('any:')
    const anyType = anyMode ? courtId.slice(4) : ''
    const scopeCourts = anyMode
        ? courts.filter((c) => c.type === anyType)
        : courtId ? courts.filter((c) => String(c.id) === courtId) : courts
    const bookedLists = scopeCourts.map((c) => availability[String(c.id)] ?? [])
    const statusOf = (mins) => slotStatus({ date, mins, duration, bookedLists, now })
    const firstFree = buildSlotTimes(15).find((m) => statusOf(m) === 'free') ?? null

    //για κάθε κάρτα γηπέδου: πόσες ώρες έναρξης (ανά 30') είναι ελεύθερες
    const countFree = (list) => buildSlotTimes(30).filter((m) => slotStatus({ date, mins: m, duration, bookedLists: list, now }) === 'free').length
    const typeKeys = [...new Set(courts.map((c) => c.type))].filter((t) => courts.filter((c) => c.type === t).length > 1)
    const summaries = availLoading ? {} : {
        ...Object.fromEntries(courts.map((c) => [String(c.id), { count: countFree([availability[String(c.id)] ?? []]) }])),
        ...Object.fromEntries(typeKeys.map((t) => [`any:${t}`, { count: countFree(courts.filter((c) => c.type === t).map((c) => availability[String(c.id)] ?? [])) }])),
    }

    // ---------- Ανοιχτά ματς της επιλεγμένης μέρας (μόνο στα γήπεδα του owner) ----------
    const ownedCourtIds = new Set(courts.map((c) => String(c.id)))
    const dayOpen = openMatches
        .map((m) => ({ ...m, cid: String(m.courtId ?? m.court?.id), spots: openSpotsOf(m) }))
        .filter((m) =>
            ownedCourtIds.has(m.cid) && m.spots > 0 &&
            toDateStr(new Date(m.requestedTime)) === date &&
            new Date(m.requestedTime).getTime() > now   // μόνο ματς που δεν έχουν ξεκινήσει
        )
        .sort((a, b) => new Date(a.requestedTime) - new Date(b.requestedTime))
    const courtTypeOf = (cid) => courts.find((c) => String(c.id) === cid)?.type
    const openCounts = {
        ...Object.fromEntries(courts.map((c) => [String(c.id), dayOpen.filter((m) => m.cid === String(c.id)).length])),
        ...Object.fromEntries(typeKeys.map((t) => [`any:${t}`, dayOpen.filter((m) => courtTypeOf(m.cid) === t).length])),
    }
    //ώρες του grid στις οποίες ξεκινά ανοιχτό ματς σε γήπεδο που ισχύει για την τρέχουσα επιλογή
    const scopeIds = new Set(scopeCourts.map((c) => String(c.id)))
    const openHours = new Set(dayOpen.filter((m) => scopeIds.has(m.cid)).map((m) => new Date(m.requestedTime).getHours()))

    //Το χρονοδιάγραμμα δείχνει όλα τα γήπεδα του ίδιου τύπου με την επιλογή (π.χ. και τα δύο Padel), ώστε να συγκρίνεις και να αλλάζεις γήπεδο με ένα κλικ
    const selectedCourt = courtId && !courtId.startsWith('any:') ? courts.find((c) => String(c.id) === courtId) : null
    const timelineType = courtId.startsWith('any:') ? courtId.slice(4) : selectedCourt?.type
    const timelineCourts = timelineType ? courts.filter((c) => c.type === timelineType) : courts
    const timelineIds = new Set(timelineCourts.map((c) => String(c.id)))
    const panelMatches = dayOpen.filter((m) => timelineIds.has(m.cid))

    //Το γήπεδο που τελικά θα κλειστεί (στο "όποιο είναι ελεύθερο": το πρώτο ελεύθερο στην ώρα που διάλεξες)
    const resolvedCourt = (() => {
        if (!courtId) return null
        if (!anyMode) return courts.find((c) => String(c.id) === courtId) ?? null
        if (startMins == null) return null
        const startMs = dateTimeOf(date, startMins).getTime()
        return scopeCourts.find((c) => isRangeFree(availability[String(c.id)] ?? [], startMs, duration)) ?? null
    })()
    const isFlexibleCourtType = resolvedCourt && resolvedCourt.type !== 'TENNIS' && resolvedCourt.type !== 'PADEL'
    const isTennis = resolvedCourt?.type === 'TENNIS'

    //Στο ανταγωνιστικό δεν υπάρχει "Αντίπαλη ομάδα", και το 1 υπάρχει μόνο στο tennis χωρίς συμπαίκτη (single).
    //Αν η τιμή δεν ισχύει πια, πάμε στη μεγαλύτερη έγκυρη
    useEffect(() => {
        if (!openMatch || isFlexibleCourtType || isFriendlyMatch) return
        const minNeeded = isTennis && teammates.length === 0 ? 1 : 2
        if (playersNeeded === 'team' || Number(playersNeeded) < minNeeded) setPlayersNeeded(String(3 - teammates.length))
    }, [openMatch, isFlexibleCourtType, isFriendlyMatch, isTennis, playersNeeded, teammates.length])

    const selectedStatus = startMins == null ? null : statusOf(startMins)
    const endMins = startMins == null ? null : startMins + duration

    const recents = readRecentIds().map((id) => players.find((p) => p.id === id)).filter(Boolean)

    //Ανταγωνιστικό ανοιχτό ματς σε padel/tennis: με 2 θέσεις χρειάζεται συμπαίκτης
    const competitive = openMatch && !isFlexibleCourtType && !isFriendlyMatch

    //Μηνύματα επικύρωσης (εμφανίζονται μετά την πρώτη προσπάθεια καταχώρησης)
    const errors = {
        court: !courtId ? 'Επίλεξε γήπεδο' : '',
        time: startMins == null
            ? 'Επίλεξε ώρα έναρξης'
            : selectedStatus && selectedStatus !== 'free' ? STATUS_MESSAGES[selectedStatus] : '',
        customer: customerMode === 'registered' && !selectedPlayer ? 'Επίλεξε παίκτη'
            : customerMode === 'guest' && !guestName.trim() ? 'Συμπλήρωσε όνομα πελάτη' : '',
        players: openMatch && (!playersNeeded || (playersNeeded !== 'team' && Number(playersNeeded) < 1))
            ? 'Όρισε πόσοι παίκτες χρειάζονται ακόμα'
            : competitive && playersNeeded === '2' && teammates.length === 0
                ? 'Με 2 παίκτες χρειάζεσαι συμπαίκτη'
                : '',
    }
    const firstError = errors.court || errors.time || errors.customer || errors.players
    const show = (key) => (attempted ? errors[key] : '')
    //η ώρα που δεν χωράει εμφανίζεται αμέσως (όχι μόνο μετά το submit), γιατί αλλάζει όταν αλλάξεις διάρκεια
    const timeError = show('time') || (selectedStatus && selectedStatus !== 'free' ? STATUS_MESSAGES[selectedStatus] : '')

    const customerLabel = customerMode === 'registered' ? selectedPlayer?.fullName : guestName.trim()
    const price = resolvedCourt?.pricePerHour != null ? ((Number(resolvedCourt.pricePerHour) * duration) / 60).toFixed(2) : null
    const timeLabel = startMins != null ? `${minsToLabel(startMins)}–${minsToLabel(endMins)}` : ''
    const matchLabel = openMatch
        ? `Ανοιχτό · ${playersNeeded === 'team' ? 'Αντίπαλη ομάδα' : `${Number(playersNeeded) || 0} ${Number(playersNeeded) === 1 ? 'θέση' : 'θέσεις'}`} · ${isFriendlyMatch ? 'Φιλικό' : 'Ανταγωνιστικό'}`
        : ''
    const missing = [
        !courtId && 'γήπεδο',
        startMins == null && 'ώρα',
        errors.customer && 'πελάτης',
    ].filter(Boolean)

    // ---------- Ενέργειες ----------
    const switchCustomerMode = (mode) => {
        setCustomerMode(mode)
        if (mode === 'registered') {
            setGuestName(''); setGuestPhone('')
        } else {
            setSelectedPlayer(null); setOpenMatch(false); setTeammates([])
        }
    }

    //Από το χρονοδιάγραμμα: κλικ/σύρσιμο σε ελεύθερο σημείο ορίζει γήπεδο, ώρα και διάρκεια με μία κίνηση
    const pickFromTimeline = ({ courtId: pickedCourt, from, duration: pickedDuration }) => {
        setCourtId(String(pickedCourt))
        setStartMins(from)
        setDuration(pickedDuration)
    }

    //Κλικ σε ανοιχτό ματς (χρονοδιάγραμμα ή grid ωρών): το επιλέγουμε στη λίστα. Στο κινητό η λίστα είναι μέσα στη ροή, οπότε πάμε εκεί
    const focusOpenMatch = (id) => {
        setHighlightMatchId(id)
        if (window.matchMedia('(max-width: 1023px)').matches) {
            document.getElementById('open-matches-inline')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
    }
    const focusOpenHour = (h) => {
        const m = panelMatches.find((x) => new Date(x.requestedTime).getHours() === h)
        if (m) focusOpenMatch(m.id)
    }

    //Ανοίγει το modal για να βάλεις τον επιλεγμένο πελάτη (και συμπαίκτες του) σε ανοιχτό ματς, αντί να κλείσεις νέο γήπεδο
    const openJoinPreview = (m) => {
        if (customerMode !== 'registered' || !selectedPlayer) return
        setMatchError('')
        setJoinError('')
        setParty([])
        setPartyQuery('')
        setPartyGuestName('')
        setPreviewMatch(m)
    }
    const closeJoinPreview = () => { setPreviewMatch(null); setPartyQuery(''); setPartyGuestName('') }

    const addPartyMember = (u, limit) => {
        if (party.length >= limit) return
        if (party.some((t) => t.type === 'registered' && t.id === u.id)) return
        setParty((prev) => [...prev, { type: 'registered', id: u.id, fullName: u.fullName }])
        setPartyQuery('')
    }
    const addPartyGuest = (limit) => {
        if (!partyGuestName.trim() || party.length >= limit) return
        setParty((prev) => [...prev, { type: 'guest', name: partyGuestName.trim() }])
        setPartyGuestName('')
    }

    const confirmJoin = async () => {
        const m = previewMatch
        if (!m || !selectedPlayer) return
        const fit = getOwnerMatchFit(m, party)
        setJoinError('')
        setAddingMatchId(m.id)
        try {
            await apiClient.post(`/matches/open/${m.id}/add-player`, {
                userId: selectedPlayer.id,
                team: fit.team,
                teammateIds: party.filter((t) => t.type === 'registered').map((t) => t.id),
                teammateGuestNames: party.filter((t) => t.type === 'guest').map((t) => t.name),
            })
            saveRecentId(selectedPlayer.id)
            setPreviewMatch(null)
            setSuccessTitle(party.length > 0 ? 'Οι παίκτες μπήκαν στο ματς' : 'Ο παίκτης μπήκε στο ματς')
            setCreated([
                ['Ματς', m.court?.name ?? ''],
                ['Ημερομηνία', formatDateLong(date)],
                ['Ώρα', matchTimeLabel(m)],
                ['Παίκτες', [selectedPlayer.fullName, ...party.map((t) => (t.type === 'registered' ? t.fullName : `${t.name} (guest)`))].join(', ')],
            ])
        } catch (err) {
            setJoinError(err.response?.data?.message || 'Δεν ήταν δυνατή η προσθήκη στο ματς')
            loadOpenMatches()   // ίσως γέμισε στο μεταξύ
        } finally {
            setAddingMatchId(null)
        }
    }

    //Αναζήτηση συμπαικτών από τη λίστα παικτών που έχουμε ήδη φορτώσει
    const pq = partyQuery.trim().toLowerCase()
    const partyResults = pq.length >= 2
        ? players.filter((p) => p.id !== selectedPlayer?.id && p.fullName?.toLowerCase().includes(pq)).slice(0, 8)
        : []

    //Κουμπί "Προεπισκόπηση κράτησης": αν λείπει κάτι πάμε στο πρώτο λάθος, αλλιώς ανοίγει το modal επιβεβαίωσης
    const openPreview = () => {
        setServerError('')
        setAttempted(true)
        if (firstError || !resolvedCourt) {
            requestAnimationFrame(() => [...document.querySelectorAll('[data-invalid="true"]')].find((el) => el.offsetParent !== null)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
            return
        }
        setPreviewOpen(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setServerError('')
        setAttempted(true)

        if (firstError || !resolvedCourt) {
            requestAnimationFrame(() => [...document.querySelectorAll('[data-invalid="true"]')].find((el) => el.offsetParent !== null)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
            return
        }

        const startDateTime = dateTimeOf(date, startMins)
        const endDateTime = new Date(startDateTime.getTime() + duration * 60000)

        setSubmitting(true)
        try {
            await apiClient.post('/bookings/create-by-owner', {
                courtId: Number(resolvedCourt.id),
                playerId: customerMode === 'registered' ? selectedPlayer.id : null,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                ...(customerMode === 'guest' && {
                    guestName: guestName.trim(),
                    guestPhone: guestPhone.trim(),
                }),
                ...(customerMode === 'registered' && openMatch && {
                    openMatch: true,
                    // Ο owner βλέπει "πόσοι ΑΛΛΟΙ χρειάζονται" - το backend όμως θέλει το συνολικό αριθμό θέσεων πέρα από τον δημιουργό, άρα προσθέτουμε τους ήδη δηλωμένους teammates
                    playersNeeded: (playersNeeded === 'team' ? 8 : Number(playersNeeded)) + (isFlexibleCourtType ? 0 : teammates.length),   // 'Αντίπαλη ομάδα' = 8 (ίδια τιμή με το RequestMatchPage)
                    isFriendlyMatchRequest: isFriendlyMatch,
                    //στο 5x5 δεν υπάρχει επιλογή συμπαίκτη
                    ...(!isFlexibleCourtType && teammates.some((t) => t.type === 'registered') && {
                        teammateIds: teammates.filter((t) => t.type === 'registered').map((t) => t.id),
                    }),
                    ...(!isFlexibleCourtType && teammates.some((t) => t.type === 'guest') && {
                        teammateGuestNames: teammates.filter((t) => t.type === 'guest').map((t) => t.name),
                    }),
                }),
            })
            if (selectedPlayer) saveRecentId(selectedPlayer.id)
            setCreated([
                ['Γήπεδο', resolvedCourt.name],
                ['Ημερομηνία', formatDateLong(date)],
                ['Ώρα', `${timeLabel} (${formatDuration(duration)})`],
                ['Πελάτης', customerLabel],
                ...(price != null ? [['Κόστος', `${price}€`]] : []),
            ])
        } catch (err) {
            setServerError(err.response?.data?.message || 'Σφάλμα κατά τη δημιουργία κράτησης')
            //αν είναι ανοιχτό το modal, το σφάλμα φαίνεται μέσα του
            if (!previewOpen) window.scrollTo({ top: 0, behavior: 'smooth' })
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <p className="text-slate-400 p-8">Φόρτωση...</p>

    const miniRows = timelineCourts.map((c) => ({
        id: c.id,
        name: c.name,
        booked: availability[String(c.id)] ?? [],
        open: dayOpen.filter((m) => m.cid === String(c.id)).map((m) => ({ id: m.id, startMs: new Date(m.requestedTime).getTime(), spots: m.spots })),
    }))

    const matchesPanel = panelMatches.length > 0 ? (
        <OpenMatchesPanel
            matches={panelMatches}
            selectedPlayer={selectedPlayer}
            customerMode={customerMode}
            highlightId={highlightMatchId}
            addingId={addingMatchId}
            error={matchError}
            onAdd={openJoinPreview}
        />
    ) : null

    return (
        <div className="relative min-h-screen overflow-hidden ">
            <PageBackground />
            <PageHero
                title="Νέα Κράτηση"
                subtitle="Καταχώρησε νέα κράτηση στα γήπεδά σου"
                icon={PhoneCall}
                compact
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="relative z-10 max-w-[1480px] mx-auto px-4 sm:px-6 pt-3 sm:pt-8 pb-28">
                {serverError && !previewOpen && (
                    <div role="alert" className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                        {serverError}
                    </div>
                )}

                {created ? (
                    <BookingSuccess details={created} onAnother={onReset} title={successTitle} />
                ) : (
                    <form onSubmit={handleSubmit} noValidate className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
                        <div className="space-y-5 min-w-0">

                            {/* Πού και πότε */}
                            <section className={`${sectionClass} flex flex-col gap-2.5 sm:gap-4`}>
                                <TopGlowLine />
                                <FrameHeading className="!mb-0 px-1.5 sm:px-0" icon={CalendarClock} done={!!courtId && startMins != null && !timeError}>Πού και πότε</FrameHeading>

                                {/* Ημερομηνία */}
                                <div className={frameClass}>
                                    <p className={frameLabel}>Ημερομηνία</p>
                                    <DateStrip value={date} onChange={setDate} />
                                    <p className="text-slate-300 text-xs mt-2">{formatDateLong(date)}</p>
                                </div>

                                <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start">
                                    {/* Γήπεδο */}
                                    <div className={frameClass} data-invalid={!!show('court')}>
                                        <p className={`${frameLabel} flex items-center gap-2`}>
                                            Γήπεδο
                                            {courtId && (
                                                <span className="w-4 h-4 rounded-full bg-brand-accent text-black flex items-center justify-center" aria-label="Ολοκληρώθηκε">
                                                    <Check size={11} strokeWidth={3} />
                                                </span>
                                            )}
                                        </p>
                                        <CourtPicker
                                            courts={courts}
                                            value={courtId}
                                            onChange={setCourtId}
                                            summaries={summaries}
                                            openCounts={openCounts}
                                        />
                                        {show('court') && <p className="text-red-400 text-xs mt-2">{errors.court}</p>}
                                    </div>

                                    {/* Η μέρα με μια ματιά (επιλογέας) + ώρα + διάρκεια */}
                                    <div className={frameClass} data-invalid={!!timeError}>
                                        <FrameHeading icon={Clock} done={startMins != null && !timeError}>Η μέρα με μια ματιά</FrameHeading>
                                        {availLoading ? (
                                            <div className="h-28 rounded-lg bg-zinc-700/40 animate-pulse" aria-busy="true" />
                                        ) : (
                                            <DayMiniTimeline
                                                rows={miniRows}
                                                date={date}
                                                now={now}
                                                duration={duration}
                                                selection={resolvedCourt && startMins != null ? { courtId: resolvedCourt.id, from: startMins, to: endMins } : null}
                                                onPick={pickFromTimeline}
                                                onClear={() => setStartMins(null)}
                                                onOpenMatchClick={focusOpenMatch}
                                                highlightId={highlightMatchId}
                                            />
                                        )}

                                        <div className="mt-5 border-t border-white/10 pt-4">
                                            <p className={frameLabel}>Ώρα έναρξης</p>
                                            {courtId ? (
                                                <TimeSlotGrid
                                                    statusOf={statusOf}
                                                    startMins={startMins}
                                                    duration={duration}
                                                    onPick={setStartMins}
                                                    firstFree={firstFree}
                                                    loading={availLoading}
                                                    openHours={openHours}
                                                    onOpenHour={focusOpenHour}
                                                />
                                            ) : (
                                                <p className="text-slate-400 text-sm">Επίλεξε γήπεδο ή κάνε κλικ σε ελεύθερο σημείο του χρονοδιαγράμματος.</p>
                                            )}
                                            {timeError && (
                                                <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-300">
                                                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                                    {timeError}
                                                </p>
                                            )}
                                            {anyMode && resolvedCourt && !timeError && (
                                                <p className="text-slate-300 text-xs mt-2">Θα κλειστεί το γήπεδο «{resolvedCourt.name}».</p>
                                            )}

                                            {/* Διάρκεια */}
                                            <div className="mt-4" style={{ display: 'grid', gridTemplateColumns: '52px 1fr', columnGap: '10px', alignItems: 'center' }}>
                                                <span className="text-xs text-slate-300">Διάρκεια</span>
                                                <div className="flex gap-2">
                                                    {DURATIONS.map((mins) => (
                                                        <button
                                                            key={mins}
                                                            type="button"
                                                            aria-pressed={duration === mins}
                                                            onClick={() => setDuration(mins)}
                                                            className={`flex-1 whitespace-nowrap px-1.5 py-2.5 rounded-lg text-[13px] sm:text-sm font-semibold cursor-pointer transition-colors ${
                                                                duration === mins ? 'bg-brand-accent text-black' : 'bg-zinc-700/60 text-slate-200 hover:bg-zinc-600/80'
                                                            }`}
                                                        >
                                                            {formatDuration(mins)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="mt-3 text-sm text-slate-200">
                                                {startMins != null ? (
                                                    <>
                                                        Έναρξη <span className="font-semibold text-brand-accent">{minsToLabel(startMins)}</span>
                                                        {' → '}
                                                        λήξη <span className="font-semibold text-brand-accent">{minsToLabel(endMins)}</span>
                                                    </>
                                                ) : (
                                                    'Διάλεξε ώρα έναρξης για να δεις πότε τελειώνει.'
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Ανοιχτά ματς - στο κινητό μέσα στη ροή, στο desktop στη δεξιά στήλη κάτω από τη σύνοψη (με δικό τους scroll) */}
                            {matchesPanel && <div id="open-matches-inline" className="lg:hidden">{matchesPanel}</div>}

                            {/* Πελάτης και επιλογές ματς σε μία κάρτα: πρώτα ο πελάτης, μετά τι ματς θέλει */}
                            <section className={`${sectionClass} flex flex-col gap-2.5 sm:gap-4`} data-invalid={!!(show('customer') || show('players'))}>
                                <TopGlowLine />
                                <FrameHeading className="!mb-0 px-1.5 sm:px-0" icon={User} done={!errors.customer && !errors.players}>Πελάτης και επιλογές ματς</FrameHeading>

                                <div className={frameClass}>
                                    <p className={frameLabel}>Πελάτης</p>
                                    <CustomerPicker
                                        mode={customerMode}
                                        onModeChange={switchCustomerMode}
                                        players={players}
                                        recents={recents}
                                        selectedPlayer={selectedPlayer}
                                        onSelect={(p) => {
                                            setSelectedPlayer(p)
                                            //ο πελάτης δεν μπορεί να είναι και συμπαίκτης του εαυτού του
                                            setTeammates((prev) => prev.filter((t) => !(t.type === 'registered' && t.id === p?.id)))
                                        }}
                                        onClear={() => setSelectedPlayer(null)}
                                        onUseAsGuest={(name) => { switchCustomerMode('guest'); setGuestName(name) }}
                                        guestName={guestName}
                                        onGuestName={setGuestName}
                                        guestPhone={guestPhone}
                                        onGuestPhone={setGuestPhone}
                                        error={show('customer')}
                                    />
                                </div>

                                <div className={frameClass}>
                                    <p className={frameLabel}>Ματς</p>
                                    <MatchOptions
                                            players={players}
                                            selectedPlayer={selectedPlayer}
                                            openMatch={openMatch}
                                            onOpenMatchChange={(v) => { setOpenMatch(v); if (!v) setTeammates([]) }}
                                            teammates={teammates}
                                            onTeammatesChange={(list) => {
                                                setTeammates(list)
                                                //το σύνολο δεν μπορεί να ξεπερνά τους 4: μειώνουμε τις θέσεις που ζητάμε αν χρειάζεται
                                                if (!isFlexibleCourtType && Number(playersNeeded) > 3 - list.length) setPlayersNeeded(String(Math.max(3 - list.length, 1)))
                                            }}
                                            playersNeeded={playersNeeded}
                                            onPlayersNeededChange={setPlayersNeeded}
                                            isFlexibleCourtType={isFlexibleCourtType}
                                            isTennis={isTennis}
                                            openMatchDisabled={customerMode === 'guest'}
                                            isFriendlyMatch={isFriendlyMatch}
                                            onFriendlyChange={(friendly) => {
                                                setIsFriendlyMatch(friendly)
                                                //Στο ανταγωνιστικό: μόνο εγγεγραμμένοι και ένα ζευγάρι → κόβουμε guests/περισσότερους συμπαίκτες
                                                if (!friendly) {
                                                    const registered = teammates.filter((t) => t.type === 'registered')
                                                    const kept = isFlexibleCourtType ? registered : registered.slice(0, 1)
                                                    setTeammates(kept)
                                                    if (!isFlexibleCourtType && Number(playersNeeded) > 3 - kept.length) setPlayersNeeded(String(3 - kept.length))
                                                }
                                            }}
                                            error={show('players')}
                                        />
                                </div>
                            </section>
                        </div>

                        <BookingSummary
                            courtName={resolvedCourt?.name ?? (anyMode ? `Όποιο ${courtTypeLabel(anyType)} ελεύθερο` : '')}
                            dateLabel={formatDateLong(date)}
                            timeLabel={timeLabel}
                            durationLabel={formatDuration(duration)}
                            customer={customerLabel}
                            matchLabel={matchLabel}
                            price={startMins != null ? price : null}
                            missing={missing}
                            submitting={submitting}
                            onPreview={openPreview}
                            previewOpen={previewOpen}
                            onClosePreview={() => setPreviewOpen(false)}
                            serverError={serverError}
                        >
                            {matchesPanel}
                        </BookingSummary>
                    </form>
                )}
            </div>

            {previewMatch && selectedPlayer && (() => {
                const fit = getOwnerMatchFit(previewMatch, party)
                return (
                    <MatchPreviewModal
                        match={previewMatch}
                        fit={fit}
                        team={fit.team}
                        joiner={selectedPlayer}
                        teammates={party}
                        joining={addingMatchId === previewMatch.id}
                        error={joinError}
                        hideOpenPage
                        teammateQuery={partyQuery}
                        onTeammateQueryChange={setPartyQuery}
                        teammateResults={partyResults}
                        onAddTeammate={(u) => addPartyMember(u, fit.maxTeammates)}
                        onRemoveTeammate={(i) => setParty((prev) => prev.filter((_, idx) => idx !== i))}
                        guestName={partyGuestName}
                        onGuestNameChange={setPartyGuestName}
                        onAddGuest={() => addPartyGuest(fit.maxTeammates)}
                        onJoin={confirmJoin}
                        onClose={closeJoinPreview}
                    />
                )
            })()}
        </div>
    )
}

//Το "Νέα κράτηση" μετά την επιβεβαίωση ξαναφτιάχνει τη φόρμα από την αρχή (χωρίς την προσυμπλήρωση του URL)
function CreateBookingPage() {
    const [run, setRun] = useState(0)
    return <CreateBookingForm key={run} usePrefill={run === 0} onReset={() => setRun((r) => r + 1)} />
}

export default CreateBookingPage