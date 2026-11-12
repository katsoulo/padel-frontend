import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import apiClient from "../api/client";
import { PhoneCall, Search, X, Check, Sparkles, ArrowRight } from "lucide-react";
import Avatar from "../components/Avatar";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

//Προσυμπλήρωση από το χρονοδιάγραμμα του dashboard: /bookings/new?courtId=3&date=2026-11-09&start=17:30&until=19:00
const parsePrefill = (params) => {
    const out = { courtId: '', date: '', hour: '', minute: '', duration: '60' }

    const court = params.get('courtId')
    if (court && /^\d+$/.test(court)) out.courtId = court

    const date = params.get('date')
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) out.date = date

    const start = params.get('start')
    const m = start && /^(\d{1,2}):(\d{2})$/.exec(start)
    if (m) {
        //στρογγυλεύουμε προς τα πάνω στα 15', γιατί ο επιλογέας έχει μόνο 00/15/30/45
        const total = Math.ceil((Number(m[1]) * 60 + Number(m[2])) / 15) * 15
        const h = Math.floor(total / 60)
        //ο επιλογέας ωρών έχει μόνο 09 έως 22
        if (h >= 9 && h <= 22) {
            out.hour = String(h).padStart(2, '0')
            out.minute = String(total % 60).padStart(2, '0')

            //αν ξέρουμε πόσο χωράει (until): 90' αν χωράει, αλλιώς 60'
            const until = params.get('until')
            const u = until && /^(\d{1,2}):(\d{2})$/.exec(until)
            if (u) {
                const free = Number(u[1]) * 60 + Number(u[2]) - total
                out.duration = free >= 90 ? '90' : '60'
            }
            
            //αν ο owner διάλεξε λήξη με σύρσιμο: η μεγαλύτερη διάρκεια (60/90/120) που δεν περνάει τη λήξη
            const end = params.get('end')
            const e = end && /^(\d{1,2}):(\d{2})$/.exec(end)
            if (e) {
                const mins = Number(e[1]) * 60 + Number(e[2]) - total
                const fits = [60, 90, 120].filter((d) => d <= mins)
                if (fits.length) out.duration = String(fits[fits.length - 1])
            }
        }
    }
    return out
}

function CreateBookingPage() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const [prefill] = useState(() => parsePrefill(searchParams))   //διαβάζεται μία φορά, στο άνοιγμα της σελίδας
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const [courtId, setCourtId] = useState(prefill.courtId)
    const [date, setDate] = useState(prefill.date)
    const [startTime, setStartTime] = useState('')
    const [duration, setDuration] = useState(prefill.duration)
    const [availability, setAvailability] = useState([]) // πιασμένα slots [{startTime, endTime}]
    const [openMatch, setOpenMatch] = useState(false) // false = ολόκληρο γήπεδο, true = χρειάζονται κι άλλοι
    const [playersNeeded, setPlayersNeeded] = useState('1')
    const [isFriendlyMatch, setIsFriendlyMatch] = useState(false)
    const [teammates, setTeammates] = useState([]) // [{type:'registered', id, fullName, avatarUrl}] ή [{type:'guest', name}]
    const [teammateSearch, setTeammateSearch] = useState('')
    const [teammateGuestName, setTeammateGuestName] = useState('')
    const [dayMatches, setDayMatches] = useState([])
    const [dayMatchesLoading, setDayMatchesLoading] = useState(false)
    const [showDayMatches, setShowDayMatches] = useState(false)
    const [customPlayersMode, setCustomPlayersMode] = useState(false)
    

    //registered user ή ελεύθερο όνομα (τηλεφωνική κράτηση χωρίς λογαριασμό)
    const [customerMode, setCustomerMode] = useState('registered') // 'registered' || 'guest'
    const [playerSearch, setPlayerSearch] = useState('')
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
            })
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση δεδομένων'))
            .finally(() => setLoading(false))
    }, [])

    const filteredPlayers = playerSearch.trim()
        ? players.filter((p) =>
            p.fullName?.toLowerCase().includes(playerSearch.toLowerCase()) ||
            p.email?.toLowerCase().includes(playerSearch.toLowerCase())
          )
        : []

    const filteredTeammates = teammateSearch.trim()
        ? players.filter((p) =>
            p.id !== selectedPlayer?.id &&
            !teammates.some((t) => t.type === 'registered' && t.id === p.id) &&
            (p.fullName?.toLowerCase().includes(teammateSearch.toLowerCase()) ||
             p.email?.toLowerCase().includes(teammateSearch.toLowerCase()))
          )
        : []

    const addRegisteredTeammate = (p) => {
        setTeammates((prev) => [...prev, { type: 'registered', id: p.id, fullName: p.fullName, avatarUrl: p.avatarUrl }])
        setTeammateSearch('')
    }

    const addGuestTeammate = () => {
        if (!teammateGuestName.trim()) return
        setTeammates((prev) => [...prev, { type: 'guest', name: teammateGuestName.trim() }])
        setTeammateGuestName('')
    }

    const removeTeammate = (index) => {
        setTeammates((prev) => prev.filter((_, i) => i !== index))
    }

    const loadDayMatches = async () => {
        setShowDayMatches(true)
        setDayMatchesLoading(true)
        try {
            const res = await apiClient.get('/matches/open')
            const now = Date.now()
            const filtered = res.data.filter((m) => {
                const matchCourtId = m.courtId ?? m.court?.id
                const matchTime = new Date(m.requestedTime)
                const matchLocalDate = matchTime.toLocaleDateString('en-CA')
                return (
                    String(matchCourtId) === String(courtId) &&
                    matchLocalDate === date &&
                    matchTime.getTime() > now // μόνο ματς που δεν έχουν ξεκινήσει
                )
            })
            setDayMatches(filtered)
        } catch {
            setDayMatches([])
        } finally {
            setDayMatchesLoading(false)
        }
    }

    const getInitials = (name) => {
        if (!name) return '?'
        return name.split(' ').filter(Boolean).map((w) => w[0].toUpperCase()).slice(0, 2).join('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!courtId) return setError('Επίλεξε γήπεδο')
        if (!date || !startTime) return setError('Επίλεξε ημερομηνία και ώρα')
        if (customerMode === 'registered' && !selectedPlayer) return setError('Επίλεξε παίκτη')
        if (customerMode === 'guest' && !guestName.trim()) return setError('Συμπλήρωσε όνομα πελάτη')
        if (openMatch && (!playersNeeded || Number(playersNeeded) < 1)) return setError('Όρισε πόσοι παίκτες χρειάζονται ακόμα')
        
        const startDateTime = new Date(`${date}T${startTime}`)
        const endDateTime = new Date(startDateTime.getTime() + Number(duration) * 60000)

        //δεν επιτρέπεται ώρα στο παρελθόν
        if (startDateTime.getTime() < Date.now()) {
            return setError('Δεν μπορείς να επιλέξεις ώρα που έχει ήδη περάσει')
        }

        if (selectedConflict) {
            return setError('Το γήπεδο δεν είναι διαθέσιμο για αυτό το χρονικό διάστημα')
        }

        setSubmitting(true)
        try {
            await apiClient.post('/bookings/create-by-owner', {
                courtId: Number(courtId),
                playerId: customerMode === 'registered' ? selectedPlayer.id : null,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                ...(customerMode === 'guest' && {
                    guestName: guestName.trim(),
                    guestPhone: guestPhone.trim(),
                }),
                ...(customerMode === 'registered' && openMatch && {
                    openMatch: true,
                    playersNeeded: Number(playersNeeded),
                    // Ο owner βλέπει "πόσοι ΑΛΛΟΙ χρειάζονται" - το backend όμως θέλει το συνολικό αριθμό θέσεων πέρα από τον δημιουργό, άρα προσθέτουμε τους ήδη δηλωμένους teammates
                    playersNeeded: Number(playersNeeded) + teammates.length,
                    isFriendlyMatchRequest: isFriendlyMatch,
                    ...(teammates.some((t) => t.type === 'registered') && {
                        teammateIds: teammates.filter((t) => t.type === 'registered').map((t) => t.id),
                    }),
                    ...(teammates.some((t) => t.type === 'guest') && {
                        teammateGuestNames: teammates.filter((t) => t.type === 'guest').map((t) => t.name),
                    }),
                }),
            })
            setSuccess(true)
            setTimeout(() => navigate('/my-court-bookings'), 1200)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη δημιουργία κράτησης')
        } finally {
            setSubmitting(false)
        }
    }

    //για να βρισκουμε τυπο του γηπεδου(επιλογες στο χρειαζονται παικτες)
    const selectedCourt = courts.find((c) => String(c.id) === String(courtId))
    const isFlexibleCourtType = selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'

    const today = new Date().toISOString().split('T')[0] // "YYYY-MM-DD"

    const hours = Array.from({ length: 14 }, (_, i) => String(i + 9).padStart(2, '0')) //απο 09.00 εως 22.00
    const minutes = ['00', '15', '30', '45']

    const [selectedHour, setSelectedHour] = useState(prefill.hour)
    const [selectedMinute, setSelectedMinute] = useState(prefill.minute)

    // συγχρονισμός με το startTime κάθε φορά που αλλάζει ώρα/λεπτά
    useEffect(() => {
        if (selectedHour && selectedMinute) {
            setStartTime(`${selectedHour}:${selectedMinute}`)
        }
    }, [selectedHour, selectedMinute])

    useEffect(() => {
        if (!courtId || !date) {
            setAvailability([])
            return
        }
        apiClient.get(`/courts/${courtId}/availability`, { params: { date } })
            .then((res) => setAvailability(res.data.bookedSlots || []))
            .catch(() => setAvailability([]))
    }, [courtId, date])

    useEffect(() => {
        setShowDayMatches(false)
        setDayMatches([])
        setCustomPlayersMode(false)
    }, [courtId, date])

    const formatSlotTime = (iso) =>
        new Date(iso).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

    // Ελεγχος αν η επιλεγμένη ώρα+διάρκεια συγκρούεται με ήδη κλεισμένο slot
    const selectedConflict = (() => {
        if (!date || !startTime) return null
        const start = new Date(`${date}T${startTime}`)
        const end = new Date(start.getTime() + Number(duration) * 60000)
        return availability.find((slot) => {
            const slotStart = new Date(slot.startTime)
            const slotEnd = new Date(slot.endTime)
            return start < slotEnd && end > slotStart
        })
    })()


    if (loading) return <p className="text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className="relative min-h-screen overflow-hidden ">
            <PageBackground />
            {/* Hero band */}
            <PageHero
                title="Νέα Κράτηση"
                subtitle="Καταχώρησε νέα κράτηση για κάποιο από τα γήπεδά σου"
                icon={PhoneCall}
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 py-8">

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-brand-accent/10 border border-brand-accent/20 text-brand-accent text-sm flex items-center gap-2">
                        <Check size={16} />
                        Η κράτηση καταχωρήθηκε επιτυχώς!
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* Γήπεδο */}
                    <div className="bg-brand-surface rounded-xl p-4 border border-white/5 ring-1 ring-brand-accent/10">
                        <label className="block text-slate-200 text-sm font-semibold uppercase tracking-wide mb-2">Γήπεδο</label>
                        <select
                            value={courtId}
                            onChange={(e) => setCourtId(e.target.value)}
                            className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none cursor-pointer"
                        >
                            <option value="">Επίλεξε γήπεδο</option>
                            {courts.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Ημερομηνία / Ώρα / Διάρκεια */}
                    <div className="bg-brand-surface rounded-xl p-4 border border-white/5 ring-1 ring-brand-accent/10 space-y-4">
                        <label className="block text-slate-200 text-sm font-semibold uppercase tracking-wide">Ημερομηνία & ώρα</label>

                        <div>
                            <label className="block text-slate-300 text-xs mb-1.5">Ημερομηνία</label>
                            <input
                                type="date"
                                value={date}
                                min={today}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                            />
                        </div>

                        {courtId && date && (
                            <button
                                type="button"
                                onClick={loadDayMatches}
                                className="text-sm sm:text-base font-semibold text-brand-accent hover:underline cursor-pointer flex items-center gap-1.5 "
                            >
                                <Sparkles size={20} />
                                Δες ανοιχτά ματς αυτής της ημέρας σε αυτό το γήπεδο
                                <Sparkles size={20} />
                            </button>
                        )}

                        {showDayMatches && (
                            <div className="rounded-xl border border-brand-accent/30 bg-brand-accent/5 p-3">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-semibold text-white">Ανοιχτά ματς αυτής της ημέρας</p>
                                    <button
                                        type="button"
                                        onClick={() => setShowDayMatches(false)}
                                        className="text-slate-400 hover:text-white cursor-pointer"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>

                                {dayMatchesLoading && <p className="text-slate-400 text-xs">Φόρτωση...</p>}

                                {!dayMatchesLoading && dayMatches.length === 0 && (
                                    <p className="text-slate-400 text-xs">Δεν υπάρχουν ανοιχτά ματς αυτή τη μέρα σε αυτό το γήπεδο.</p>
                                )}

                                {!dayMatchesLoading && dayMatches.length > 0 && (
                                    <div className="space-y-2">
                                        {dayMatches.map((m) => {
                                            const totalSpots = m.playersNeeded + 1
                                            const openSpots = totalSpots - (m.participants.length + 1)
                                            return (
                                                <div
                                                    key={m.id}
                                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg bg-black/20 p-2.5"
                                                >
                                                    <div className="text-xs text-slate-300">
                                                        {new Date(m.requestedTime).toLocaleString('el-GR', {
                                                            hour: '2-digit', minute: '2-digit', hour12: false,
                                                        })}
                                                        {' · '}
                                                        {openSpots} {openSpots === 1 ? 'θέση' : 'θέσεις'} ελεύθερες
                                                        {' · '}
                                                        {m.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό'}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/my-court-bookings?highlightMatch=${m.id}`)}
                                                        className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-1 rounded-lg bg-brand-accent px-3 py-1.5 text-xs font-semibold text-black hover:bg-brand-accent-hover cursor-pointer"
                                                    >
                                                        Δες το ματς <ArrowRight size={12} />
                                                    </button>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                        {courtId && date && (
                            <div>
                                <label className="block text-slate-300 text-sm mb-1.5">Διαθεσιμότητα</label>
                                {availability.length === 0 ? (
                                    <p className="text-emerald-400 text-xs">Το γήπεδο είναι ελεύθερο όλη τη μέρα.</p>
                                ) : (
                                    <div className="flex flex-wrap gap-1.5">
                                        {availability.map((slot, i) => (
                                            <span key={i} className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-400 border border-red-500/20">
                                                {formatSlotTime(slot.startTime)} - {formatSlotTime(slot.endTime)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="block text-slate-300 text-xs mb-1.5">Ώρα (24ωρη μορφή)</label>
                            <div className="grid grid-cols-2 gap-3">
                                <select
                                    value={selectedHour}
                                    onChange={(e) => setSelectedHour(e.target.value)}
                                    className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none cursor-pointer"
                                >
                                    <option value="">Ώρα</option>
                                    {hours.map((h) => (
                                        <option key={h} value={h}>{h}</option>
                                    ))}
                                </select>

                                <select
                                    value={selectedMinute}
                                    onChange={(e) => setSelectedMinute(e.target.value)}
                                    className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none cursor-pointer"
                                >
                                    <option value="">Λεπτά</option>
                                    {minutes.map((m) => (
                                        <option key={m} value={m}>{m}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-slate-300 text-xs mb-2">Διάρκεια</label>
                            <div className="flex gap-2">
                                {['60', '90', '120'].map((mins) => (
                                    <button
                                        key={mins}
                                        type="button"
                                        onClick={() => setDuration(mins)}
                                        className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                            duration === mins ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                        }`}
                                    >
                                        {mins} λεπτά
                                    </button>
                                ))}
                            </div>
                            {selectedConflict && (
                                    <p className="text-red-400 text-xs mt-2">
                                        Η επιλεγμένη ώρα συγκρούεται με ήδη κλεισμένο slot ({formatSlotTime(selectedConflict.startTime)} - {formatSlotTime(selectedConflict.endTime)}).
                                    </p>
                                )}
                        </div>
                    </div>

                    {/* Πελάτης */}
                    <div className="bg-brand-surface rounded-xl p-4 border border-white/5 ring-1 ring-brand-accent/10">
                        <label className="block text-slate-200 text-sm font-semibold uppercase tracking-wide mb-3">Πελάτης</label>

                        <div className="flex gap-2 mb-4">
                            <button
                                type="button"
                                onClick={() => { setCustomerMode('registered'); setGuestName(''); setGuestPhone('') }}
                                className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                    customerMode === 'registered' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                Εγγεγραμμένος Παίκτης
                            </button>
                            <button
                                type="button"
                                onClick={() => { setCustomerMode('guest'); setSelectedPlayer(null); setPlayerSearch(''); setOpenMatch(false)  }}
                                className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                    customerMode === 'guest' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                Xωρίς λογαριασμό
                            </button>
                        </div>

                        {customerMode === 'registered' ? (
                            <div>
                                {selectedPlayer ? (
                                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-800 border border-brand-accent/30">
                                        <div className="flex items-center gap-3">
                                            <Avatar name={selectedPlayer.fullName} avatarUrl={selectedPlayer.avatarUrl} size="w-9 h-9" />
                                            <div>
                                                <p className="text-white text-sm font-medium">{selectedPlayer.fullName}</p>
                                                <p className="text-slate-500 text-xs">{selectedPlayer.email}</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {setSelectedPlayer(null); setTeammates([])}}
                                            className="text-slate-400 hover:text-white cursor-pointer p-1"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="relative">
                                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text"
                                            value={playerSearch}
                                            onChange={(e) => setPlayerSearch(e.target.value)}
                                            placeholder="Αναζήτηση με όνομα ή email..."
                                            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none"
                                        />
                                        {filteredPlayers.length > 0 && (
                                            <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-zinc-700 divide-y divide-zinc-800">
                                                {filteredPlayers.slice(0, 8).map((p) => (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => { setSelectedPlayer(p); setPlayerSearch('') }}
                                                        className="w-full flex items-center gap-3 px-3 py-2.5 bg-zinc-800 hover:bg-zinc-700 cursor-pointer text-left transition-colors"
                                                    >
                                                        <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                        <div className="min-w-0">
                                                            <p className="text-white text-sm truncate">{p.fullName}</p>
                                                            <p className="text-slate-500 text-xs truncate">{p.email}</p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <input
                                    type="text"
                                    value={guestName}
                                    onChange={(e) => setGuestName(e.target.value)}
                                    placeholder="Ονοματεπώνυμο πελάτη"
                                    className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none"
                                />
                                <input
                                    type="tel"
                                    value={guestPhone}
                                    onChange={(e) => setGuestPhone(e.target.value)}
                                    placeholder="Τηλέφωνο (προαιρετικό)"
                                    className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none"
                                />
                            </div>
                        )}
                    </div>

                    {customerMode === 'registered' && selectedPlayer && (
                        <div className="bg-brand-surface rounded-xl p-4 border border-white/5 ring-1 ring-brand-accent/10">
                            <label className="block text-slate-100 text-sm font-semibold uppercase tracking-wide mb-3">Επιλογές Ματς</label>

                            <div className="flex gap-2 mb-4">
                                <button
                                    type="button"
                                    onClick={() => {setOpenMatch(false); setTeammates([]); setTeammateGuestName('')}}
                                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                        !openMatch ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    Ολόκληρο γήπεδο
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpenMatch(true)}
                                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                        openMatch ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    Χρειάζονται κι άλλοι παίκτες
                                </button>
                            </div>

                            {openMatch && (
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-slate-300 text-xs mb-1.5">Συμπαίκτες (προαιρετικό)</label>

                                        {teammates.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mb-2">
                                                {teammates.map((t, i) => (
                                                    <span key={i} className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full bg-zinc-800 border border-brand-accent/30">
                                                        {t.type === 'registered' ? (
                                                            <>
                                                                <Avatar name={t.fullName} avatarUrl={t.avatarUrl} size="w-6 h-6" textSize="text-[10px]" />
                                                                <span className="text-white text-xs">{t.fullName}</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-[10px] text-slate-300">
                                                                    {getInitials(t.name)}
                                                                </span>
                                                                <span className="text-white text-xs">{t.name}</span>
                                                                <span className="text-slate-500 text-[10px]">(guest)</span>
                                                            </>
                                                        )}
                                                        <button type="button" onClick={() => removeTeammate(i)} className="text-slate-400 hover:text-white cursor-pointer">
                                                            <X size={12} />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        <div className="relative mb-2">
                                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                            <input
                                                type="text"
                                                value={teammateSearch}
                                                onChange={(e) => setTeammateSearch(e.target.value)}
                                                placeholder="Αναζήτηση εγγεγραμμένου συμπαίκτη..."
                                                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none"
                                            />
                                            {filteredTeammates.length > 0 && (
                                                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-zinc-700 divide-y divide-zinc-800">
                                                    {filteredTeammates.slice(0, 8).map((p) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            onClick={() => addRegisteredTeammate(p)}
                                                            className="w-full flex items-center gap-3 px-3 py-2.5 bg-zinc-800 hover:bg-zinc-700 cursor-pointer text-left transition-colors"
                                                        >
                                                            <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                            <div className="min-w-0">
                                                                <p className="text-white text-sm truncate">{p.fullName}</p>
                                                                <p className="text-slate-500 text-xs truncate">{p.email}</p>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <p className="text-slate-300 text-xs mb-1.5">Ή πρόσθεσε φίλο χωρίς λογαριασμό:</p>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={teammateGuestName}
                                                onChange={(e) => setTeammateGuestName(e.target.value)}
                                                placeholder="Όνομα guest συμπαίκτη"
                                                className="flex-1 p-2.5 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={addGuestTeammate}
                                                disabled={!teammateGuestName.trim()}
                                                className="px-4 rounded-lg bg-brand-accent text-black text-sm font-semibold hover:bg-brand-accent-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                            >
                                                Προσθήκη
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-slate-300 text-xs mb-1.5">
                                            Πόσοι άλλοι παίκτες χρειάζονται ακόμα (πέρα από τους παραπάνω συμπαίκτες);
                                        </label>
                                        <div className="flex gap-2">
                                            {['1', '2', '3'].map((n) => (
                                                <button
                                                    key={n}
                                                    type="button"
                                                    onClick={() => { setPlayersNeeded(n); setCustomPlayersMode(false) }}
                                                    className={`flex-1 rounded-lg py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                                                        playersNeeded === n && !customPlayersMode
                                                            ? 'bg-brand-accent text-black'
                                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                    }`}
                                                >
                                                    {n}
                                                </button>
                                            ))}
                                            {isFlexibleCourtType && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCustomPlayersMode(true)}
                                                    className={`flex-1 rounded-lg py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                                                        customPlayersMode
                                                            ? 'bg-brand-accent text-black'
                                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                    }`}
                                                >
                                                    Άλλο
                                                </button>
                                            )}
                                        </div>

                                        {customPlayersMode && (
                                            <input
                                                type="number"
                                                min="1"
                                                max="10"
                                                value={playersNeeded}
                                                onChange={(e) => setPlayersNeeded(e.target.value)}
                                                placeholder="Αριθμός παικτών"
                                                className="w-full mt-2 p-3 rounded-lg bg-zinc-800 text-white text-sm border border-brand-accent focus:outline-none"
                                                autoFocus
                                            />
                                        )}
                                    </div>
                                    <div className="pt-1">
                                        <label className="block text-slate-300 text-xs mb-1.5">Τύπος ματς</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setIsFriendlyMatch(false)}
                                                className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                                    !isFriendlyMatch ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                }`}
                                            >
                                                Ανταγωνιστικό
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setIsFriendlyMatch(true)}
                                                className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                                    isFriendlyMatch ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                }`}
                                            >
                                                Φιλικό
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-xs">Το ματς θα εμφανιστεί στις "Ανοιχτές θέσεις" για να μπουν κι άλλοι παίκτες.</p>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold py-3 rounded-lg cursor-pointer transition-colors"
                    >
                        {submitting ? 'Καταχώρηση...' : 'Καταχώρηση Κράτησης'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default CreateBookingPage