import { useState, useEffect, useMemo, useRef } from "react";
import { ClipboardList, X, Trophy, Search, Minus, Plus, Check, ArrowLeft } from "lucide-react";
import apiClient from "../api/client";
import Avatar from "../components/Avatar";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";

const HERO_IMAGE = "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg";

// Σε αυτή τη σελίδα καταγράφονται ΜΟΝΟ ανταγωνιστικά ματς (επηρεάζουν το elo).
// Τα φιλικά, οι ακυρωμένες κρατήσεις και οι κρατήσεις με guest πελάτη δεν εμφανίζονται.
const isCompetitiveBooking = (b) => {
    if (b.status === 'CANCELLED') return false
    if (b.matchRequest) return !b.matchRequest.isFriendlyMatchRequest
    return Boolean(b.player) // κράτηση ολόκληρου γηπέδου από εγγεγραμμένο παίκτη
}

// Μορφοποίηση ημέρας και ώρας (24ωρη μορφή) για τις κάρτες
const formatBookingDate = (iso) => {
    const d = new Date(iso)
    const day = d.toLocaleDateString('el-GR', { weekday: 'short', day: '2-digit', month: '2-digit' })
    const time = d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
    return { day, time }
}

// Στήλη ομάδας: avatars των παικτών + διακεκομμένα κενά για τις θέσεις που λείπουν.
// Στο κινητό τα avatars είναι μικρότερα ώστε να χωράνε δύο ομάδες δίπλα-δίπλα.
function TeamColumn({ label, players, size }) {
    const empty = size ? Math.max(size - players.length, 0) : 0
    return (
        <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
            <span className="text-slate-300 text-sm font-semibold">
                {label}
                <span className="text-slate-500 font-normal"> ({players.length}{size ? `/${size}` : ''})</span>
            </span>
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 min-h-[64px] sm:min-h-[76px]">
                {players.map((p) => (
                    <div key={p.id} className="flex flex-col items-center gap-1 w-14 sm:w-16">
                        <Avatar name={p.name} avatarUrl={p.avatarUrl} size="w-10 h-10 sm:w-12 sm:h-12" textSize="text-xs sm:text-sm" />
                        <span className="text-slate-200 text-xs truncate max-w-full">{p.name?.split(' ')[0]}</span>
                    </div>
                ))}
                {Array.from({ length: empty }).map((_, i) => (
                    <div key={`e-${i}`} className="flex flex-col items-center gap-1 w-14 sm:w-16">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-dashed border-zinc-600" />
                        <span className="text-slate-600 text-xs">Κενή</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

// Πεδίο σκορ με κουμπιά +/- (πιο εύκολο στο κινητό από το πληκτρολόγιο).
// Τα μεγέθη μικραίνουν σε στενές οθόνες ώστε να χωράνε και οι δύο ομάδες στην ίδια γραμμή.
function ScoreStepper({ label, value, onChange, highlight }) {
    const num = value === '' ? 0 : Number(value)
    const stepBtn = 'w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0 rounded-lg bg-zinc-800 border border-zinc-700 text-slate-300 hover:bg-zinc-700 flex items-center justify-center cursor-pointer'
    return (
        <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
            <span className="text-slate-300 text-sm font-semibold">{label}</span>
            <div className="flex items-center gap-1 sm:gap-2">
                <button type="button" onClick={() => onChange(String(Math.max(num - 1, 0)))} className={stepBtn} aria-label="Μείωση">
                    <Minus size={16} />
                </button>
                <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="0"
                    // text-2xl/3xl (≥16px) ώστε το iOS να μη κάνει αυτόματο zoom στο focus
                    className={`w-12 h-12 sm:w-16 sm:h-14 text-center text-2xl sm:text-3xl font-bold rounded-lg bg-zinc-800 border outline-none focus:border-brand-accent/60 transition-colors [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                        highlight ? 'border-brand-accent text-brand-accent' : 'border-zinc-700 text-white'
                    }`}
                />
                <button type="button" onClick={() => onChange(String(num + 1))} className={stepBtn} aria-label="Αύξηση">
                    <Plus size={16} />
                </button>
            </div>
        </div>
    )
}

function RegisterMatchPage() {
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [recentBookings, setRecentBookings] = useState([])

    const [selectedBookingId, setSelectedBookingId] = useState(null)
    const [courtId, setCourtId] = useState('')
    // Ρόστερ παικτών: [{ id, name, avatarUrl, rating, team: 1 | 2 | null }]
    // team = null σημαίνει ότι ο παίκτης δεν έχει μπει ακόμα σε ομάδα
    const [roster, setRoster] = useState([])
    const [playerSearch, setPlayerSearch] = useState('')
    const [team1Score, setTeam1Score] = useState('')
    const [team2Score, setTeam2Score] = useState('')

    const [confirming, setConfirming] = useState(false) // true = δείχνουμε την οθόνη επιβεβαίωσης
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const feedbackRef = useRef(null)

    // Φόρτωση γηπέδων, παικτών και πρόσφατων κρατήσεων μία φορά στο άνοιγμα της σελίδας
    useEffect(() => {
        apiClient.get('/courts/list').then((res) => setCourts(res.data))
        apiClient.get('/users').then((res) => setPlayers(res.data.filter((u) => u.role === 'PLAYER')))
        apiClient.get('/bookings/recent-for-owner')
            .then((res) => setRecentBookings(res.data))
            .catch(() => {})
    }, [])

    // Όταν εμφανιστεί μήνυμα λάθους/επιτυχίας το φέρνουμε στο κέντρο της οθόνης,
    // γιατί στο κινητό η φόρμα είναι μεγάλη και το μήνυμα θα μπορούσε να μην φαίνεται
    useEffect(() => {
        if (error || success) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, [error, success])

    // Μόνο ανταγωνιστικά, από το νεότερο στο παλαιότερο
    const competitiveBookings = useMemo(
        () => recentBookings
            .filter(isCompetitiveBooking)
            .sort((a, b) => new Date(b.startTime) - new Date(a.startTime)),
        [recentBookings]
    )

    const selectedBooking = competitiveBookings.find((b) => b.id === selectedBookingId) || null
    // Αν η κράτηση έχει matchRequest, οι παίκτες είναι δεδομένοι και δεν προστίθενται/αφαιρούνται.
    // Αν είναι απλή κράτηση ολόκληρου γηπέδου (ή χειροκίνητη καταχώρηση), ο owner διαλέγει τους παίκτες.
    const rosterLocked = Boolean(selectedBooking?.matchRequest)

    const selectedCourt = courts.find((c) => String(c.id) === String(courtId))
    // Τένις/Πάντελ έχουν σταθερό μέγεθος ομάδας, τα υπόλοιπα (π.χ. 5x5) είναι ελεύθερα
    const isFlexibleTeamSize = Boolean(selectedCourt) && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'
    const teamSize = selectedCourt?.type === 'TENNIS' ? 1 : selectedCourt?.type === 'PADEL' ? 2 : null

    const team1 = roster.filter((r) => r.team === 1)
    const team2 = roster.filter((r) => r.team === 2)
    const unassigned = roster.filter((r) => r.team === null)

    // Μετατρέπει έναν χρήστη του backend σε στοιχείο του ρόστερ
    const toRosterItem = (u, team) => ({
        id: u.id, name: u.fullName, avatarUrl: u.avatarUrl, rating: u.rating, team,
    })

    // Καθαρίζει τη φόρμα (μετά από επιτυχή καταχώρηση ή όταν ο owner αλλάζει επιλογή)
    const resetForm = () => {
        setSelectedBookingId(null)
        setCourtId('')
        setRoster([])
        setPlayerSearch('')
        setTeam1Score('')
        setTeam2Score('')
        setConfirming(false)
    }

    // Επιλογή πρόσφατου ματς: συμπληρώνει γήπεδο και ομάδες. Ξαναπάτημα = αποεπιλογή.
    const pickBooking = (booking) => {
        setError('')
        setSuccess('')
        setConfirming(false)

        if (selectedBookingId === booking.id) {
            resetForm()
            return
        }

        setSelectedBookingId(booking.id)
        setCourtId(String(booking.courtId))
        setPlayerSearch('')

        const mr = booking.matchRequest
        const creator = mr?.creator ?? booking.player
        const people = []
        // Ο δημιουργός μπαίνει πάντα στην Ομάδα Α
        if (creator) people.push(toRosterItem(creator, 1))
        mr?.participants.forEach((p) => {
            if (!p.user) return // στα ανταγωνιστικά δεν υπάρχουν guests
            people.push(toRosterItem(p.user, p.team === 1 ? 1 : 2))
        })
        setRoster(people)
    }

    // Βάζει τον παίκτη στην ομάδα που πατήθηκε. Αν είναι ήδη εκεί, τον βγάζει (team = null)
    const setTeam = (id, team) =>
        setRoster((prev) => prev.map((r) => (r.id === id ? { ...r, team: r.team === team ? null : team } : r)))

    const addPlayer = (u) => {
        setRoster((prev) => [...prev, toRosterItem(u, null)])
        setPlayerSearch('')
    }

    const removePlayer = (id) => setRoster((prev) => prev.filter((r) => r.id !== id))

    // Αναζήτηση παικτών (όνομα ή email), χωρίς όσους είναι ήδη στο ρόστερ
    const searchResults = useMemo(() => {
        const q = playerSearch.trim().toLowerCase()
        if (!q) return []
        return players
            .filter((p) => !roster.some((r) => r.id === p.id))
            .filter((p) => p.fullName?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q))
            .slice(0, 6)
    }, [playerSearch, players, roster])

    // Επιστρέφει μήνυμα λάθους ή null αν η φόρμα είναι έγκυρη
    const getValidationError = () => {
        if (!courtId) return 'Επίλεξε γήπεδο ή ένα από τα πρόσφατα ματς'
        if (unassigned.length > 0) return 'Βάλε όλους τους παίκτες σε ομάδα (Α ή Β)'
        if (isFlexibleTeamSize) {
            if (team1.length < 1 || team2.length < 1) return 'Κάθε ομάδα χρειάζεται τουλάχιστον 1 παίκτη'
            if (team1.length !== team2.length) return 'Οι ομάδες πρέπει να έχουν ίσο αριθμό παικτών'
        } else if (team1.length !== teamSize || team2.length !== teamSize) {
            return `Κάθε ομάδα χρειάζεται ακριβώς ${teamSize} ${teamSize === 1 ? 'παίκτη' : 'παίκτες'}`
        }
        if (team1Score === '' || team2Score === '') return 'Συμπλήρωσε το σκορ και των δύο ομάδων'
        if (team1Score === team2Score) return 'Το ματς δεν μπορεί να λήξει ισόπαλο'
        return null
    }

    // Πρώτο βήμα: έλεγχος φόρμας και μετά οθόνη επιβεβαίωσης (δεν στέλνει ακόμα τίποτα)
    const handleReview = (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        const err = getValidationError()
        if (err) return setError(err)
        setConfirming(true)
    }

    // Δεύτερο βήμα: οριστική αποστολή στο backend
    const handleSubmit = async () => {
        setSubmitting(true)
        setError('')
        try {
            await apiClient.post('/matches/register', {
                courtId: parseInt(courtId),
                matchType: 'COMPETITIVE',
                bookingId: selectedBookingId,
                team1Players: team1.map((r) => ({ userId: r.id })),
                team2Players: team2.map((r) => ({ userId: r.id })),
                team1Score: parseInt(team1Score),
                team2Score: parseInt(team2Score),
            })
            // Η κράτηση που καταγράφηκε φεύγει από τη λίστα των πρόσφατων
            if (selectedBookingId) {
                setRecentBookings((prev) => prev.filter((b) => b.id !== selectedBookingId))
            }
            resetForm()
            setSuccess('Το ματς καταγράφηκε και τα ratings ενημερώθηκαν!')
        } catch (err) {
            setConfirming(false)
            setError(err.response?.data?.message || 'Σφάλμα κατά την καταγραφή του ματς')
        } finally {
            setSubmitting(false)
        }
    }

    // Ποια ομάδα κερδίζει (για το highlight στο σκορ και στη σύνοψη)
    const s1 = Number(team1Score)
    const s2 = Number(team2Score)
    const hasScores = team1Score !== '' && team2Score !== ''
    const team1Wins = hasScores && s1 > s2
    const team2Wins = hasScores && s2 > s1

    const cardClass = 'bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-md shadow-black/20'
    const sectionTitle = 'text-slate-200 text-sm font-semibold mb-3'

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Καταγραφή Αποτελέσματος"
                subtitle="Καταχώρησε το αποτέλεσμα ενός ματς που ολοκληρώθηκε"
                icon={ClipboardList}
                image={HERO_IMAGE}
                backTo="/dashboard"
                compactTitle
            />

            <div className="relative z-10 px-3 sm:px-8 py-4 sm:py-6 flex flex-col items-center">
                <div className="w-full max-w-2xl space-y-4">

                    {/* 1. Πρόσφατα ματς: κάρτες, μία στήλη στο κινητό και δύο από sm και πάνω */}
                    <div className={`${cardClass} p-3 sm:p-4`}>
                        <p className={sectionTitle}>Πρόσφατα ανταγωνιστικά ματς (τελευταίες 48 ώρες)</p>

                        {competitiveBookings.length === 0 ? (
                            <p className="text-slate-400 text-sm">
                                Δεν υπάρχουν πρόσφατα ανταγωνιστικά ματς προς καταγραφή. Μπορείς να καταχωρήσεις χειροκίνητα παρακάτω.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {competitiveBookings.map((b) => {
                                    const { day, time } = formatBookingDate(b.startTime)
                                    const creator = b.matchRequest?.creator ?? b.player
                                    const people = [creator, ...(b.matchRequest?.participants.map((p) => p.user) || [])].filter(Boolean)
                                    const active = selectedBookingId === b.id
                                    return (
                                        <button
                                            key={b.id}
                                            type="button"
                                            onClick={() => pickBooking(b)}
                                            className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                                                active
                                                    ? 'bg-brand-accent/10 border-brand-accent'
                                                    : 'bg-zinc-800/60 border-zinc-700 hover:border-brand-accent/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-white text-sm font-semibold truncate">{b.court?.name}</span>
                                                {active && <Check size={16} className="text-brand-accent flex-shrink-0" />}
                                            </div>
                                            <p className="text-slate-400 text-xs mt-0.5">{day}, {time}</p>
                                            <div className="flex -space-x-2 mt-2">
                                                {people.slice(0, 4).map((p) => (
                                                    <div key={p.id} className="rounded-full ring-2 ring-zinc-800">
                                                        <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-7 h-7" textSize="text-[10px]" />
                                                    </div>
                                                ))}
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleReview} className="space-y-4">

                        {/* 2. Γήπεδο: read-only όταν έχει επιλεγεί κράτηση, αλλιώς dropdown */}
                        <div className={`${cardClass} p-3 sm:p-4`}>
                            <p className={sectionTitle}>Γήπεδο</p>
                            {selectedBooking ? (
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-white text-sm font-semibold truncate">{selectedBooking.court?.name}</p>
                                        <p className="text-slate-400 text-xs">
                                            {formatBookingDate(selectedBooking.startTime).day}, {formatBookingDate(selectedBooking.startTime).time}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="flex-shrink-0 text-slate-400 hover:text-white text-xs underline py-2 px-1 cursor-pointer"
                                    >
                                        Αλλαγή
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <select
                                        value={courtId}
                                        onChange={(e) => { setCourtId(e.target.value); setRoster([]) }}
                                        // text-base στο κινητό για να μη γίνεται zoom στο iOS
                                        className="w-full p-3 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-base sm:text-sm outline-none cursor-pointer focus:border-brand-accent/60 transition-colors"
                                    >
                                        <option value="">Επίλεξε γήπεδο</option>
                                        {courts.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                                        ))}
                                    </select>
                                    <p className="text-slate-500 text-xs mt-2">
                                        Ή διάλεξε ένα από τα πρόσφατα ματς παραπάνω για αυτόματη συμπλήρωση.
                                    </p>
                                </>
                            )}
                            {selectedCourt && (
                                <p className="text-slate-400 text-xs mt-3">
                                    {isFlexibleTeamSize
                                        ? 'Ελεύθερος αριθμός παικτών ανά ομάδα (πρέπει να είναι ίσος).'
                                        : `${teamSize} ${teamSize === 1 ? 'παίκτης' : 'παίκτες'} ανά ομάδα.`}
                                </p>
                            )}
                        </div>

                        {/* 3. Παίκτες & ομάδες */}
                        {courtId && (
                            <div className={`${cardClass} p-3 sm:p-4`}>
                                <p className={sectionTitle}>Παίκτες</p>

                                {/* Αναζήτηση/προσθήκη παικτών: μόνο όταν η κράτηση δεν έχει ήδη δηλωμένους παίκτες */}
                                {!rosterLocked && (
                                    <div className="relative mb-3">
                                        <Search size={16} className="absolute left-3 top-[22px] -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text"
                                            value={playerSearch}
                                            onChange={(e) => setPlayerSearch(e.target.value)}
                                            placeholder="Αναζήτηση παίκτη με όνομα ή email..."
                                            className="w-full pl-9 pr-3 py-3 rounded-lg bg-zinc-800 text-white text-base sm:text-sm border border-zinc-700 focus:border-brand-accent/60 focus:outline-none"
                                        />
                                        {searchResults.length > 0 && (
                                            <div className="mt-2 rounded-lg border border-zinc-700 divide-y divide-zinc-800 overflow-hidden">
                                                {searchResults.map((p) => (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => addPlayer(p)}
                                                        className="w-full flex items-center gap-3 px-3 py-2.5 bg-zinc-800 hover:bg-zinc-700 cursor-pointer text-left transition-colors"
                                                    >
                                                        <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                                        <div className="min-w-0">
                                                            <p className="text-white text-sm truncate">{p.fullName} ({p.rating})</p>
                                                            <p className="text-slate-500 text-xs truncate">{p.email}</p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {roster.length === 0 ? (
                                    <p className="text-slate-400 text-sm">Πρόσθεσε τους παίκτες που έπαιξαν.</p>
                                ) : (
                                    <div className="divide-y divide-zinc-800">
                                        {roster.map((r) => (
                                            // Κινητό: όνομα πάνω, κουμπιά ομάδας από κάτω σε όλο το πλάτος.
                                            // Από sm και πάνω: όλα στην ίδια γραμμή.
                                            <div key={r.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                <div className="flex items-center justify-between gap-2 min-w-0">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <Avatar name={r.name} avatarUrl={r.avatarUrl} size="w-9 h-9" textSize="text-xs" />
                                                        <div className="min-w-0">
                                                            <p className="text-white text-sm truncate">{r.name}</p>
                                                            <p className="text-slate-500 text-xs">Rating {r.rating}</p>
                                                        </div>
                                                    </div>
                                                    {/* Το Χ φαίνεται δίπλα στο όνομα μόνο στο κινητό */}
                                                    {!rosterLocked && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removePlayer(r.id)}
                                                            className="sm:hidden flex-shrink-0 text-slate-500 hover:text-red-400 p-2 cursor-pointer"
                                                            aria-label="Αφαίρεση παίκτη"
                                                        >
                                                            <X size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1.5 sm:flex-shrink-0">
                                                    {[1, 2].map((t) => (
                                                        <button
                                                            key={t}
                                                            type="button"
                                                            onClick={() => setTeam(r.id, t)}
                                                            className={`flex-1 sm:flex-none sm:w-16 py-2.5 sm:py-1.5 rounded-lg text-sm sm:text-xs font-semibold cursor-pointer transition-colors ${
                                                                r.team === t
                                                                    ? 'bg-brand-accent text-black'
                                                                    : 'bg-zinc-800 text-slate-300 border border-zinc-700 hover:bg-zinc-700'
                                                            }`}
                                                        >
                                                            Ομάδα {t === 1 ? 'Α' : 'Β'}
                                                        </button>
                                                    ))}
                                                    {/* Το Χ στο desktop, δίπλα στα κουμπιά ομάδας */}
                                                    {!rosterLocked && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removePlayer(r.id)}
                                                            className="hidden sm:block text-slate-500 hover:text-red-400 p-1 cursor-pointer"
                                                            aria-label="Αφαίρεση παίκτη"
                                                        >
                                                            <X size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Εικόνα ομάδων: δύο στήλες δίπλα-δίπλα, μικρότερα avatars στο κινητό */}
                                {roster.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-zinc-800 flex items-start gap-2 sm:gap-3">
                                        <TeamColumn label="Ομάδα Α" players={team1} size={isFlexibleTeamSize ? null : teamSize} />
                                        <div className="w-px self-stretch bg-zinc-700" />
                                        <TeamColumn label="Ομάδα Β" players={team2} size={isFlexibleTeamSize ? null : teamSize} />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* 4. Σκορ */}
                        {courtId && (
                            <div className={`${cardClass} p-3 sm:p-4`}>
                                <p className={sectionTitle}>Τελικό σκορ</p>
                                <div className="flex items-start gap-1 sm:gap-2">
                                    <ScoreStepper label="Ομάδα Α" value={team1Score} onChange={setTeam1Score} highlight={team1Wins} />
                                    <span className="text-slate-600 text-2xl font-bold mt-9 sm:mt-10">-</span>
                                    <ScoreStepper label="Ομάδα Β" value={team2Score} onChange={setTeam2Score} highlight={team2Wins} />
                                </div>
                            </div>
                        )}

                        {/* Μηνύματα + υποβολή */}
                        <div ref={feedbackRef} className="space-y-3">
                            {success && (
                                <p className="bg-brand-accent/10 border border-brand-accent/30 text-brand-accent p-3 rounded-lg text-sm flex items-center gap-2">
                                    <Trophy size={16} className="flex-shrink-0" /> {success}
                                </p>
                            )}
                            {error && (
                                <p className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm">
                                    {error}
                                </p>
                            )}

                            {/* Επιβεβαίωση: τα ratings αλλάζουν και δεν αναιρούνται εύκολα */}
                            {confirming ? (
                                <div className={`${cardClass} p-3 sm:p-4`}>
                                    <p className="text-slate-200 text-sm font-semibold mb-3">Έλεγξε πριν την καταχώρηση</p>

                                    {/* Κινητό: σκορ πάνω στο κέντρο και οι ομάδες από κάτω. Desktop: Ομάδα Α | σκορ | Ομάδα Β */}
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-sm">
                                        <span className="sm:order-2 text-white text-3xl font-bold text-center whitespace-nowrap">
                                            {team1Score} - {team2Score}
                                        </span>
                                        <div className={`sm:order-1 sm:flex-1 min-w-0 ${team1Wins ? 'text-brand-accent' : 'text-slate-200'}`}>
                                            <p className="font-semibold">Ομάδα Α</p>
                                            <p className="text-xs opacity-80 break-words">{team1.map((p) => p.name).join(', ')}</p>
                                        </div>
                                        <div className={`sm:order-3 sm:flex-1 min-w-0 sm:text-right ${team2Wins ? 'text-brand-accent' : 'text-slate-200'}`}>
                                            <p className="font-semibold">Ομάδα Β</p>
                                            <p className="text-xs opacity-80 break-words">{team2.map((p) => p.name).join(', ')}</p>
                                        </div>
                                    </div>

                                    <p className="text-slate-500 text-xs mt-3">Τα ratings των παικτών θα ενημερωθούν.</p>

                                    {/* Κινητό: κουμπιά το ένα κάτω από το άλλο (η επιβεβαίωση πάνω) */}
                                    <div className="flex flex-col-reverse sm:flex-row gap-2 mt-4">
                                        <button
                                            type="button"
                                            onClick={() => setConfirming(false)}
                                            disabled={submitting}
                                            className="flex items-center justify-center gap-1.5 px-4 py-3 sm:py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-slate-300 hover:bg-zinc-700 text-sm font-semibold cursor-pointer disabled:opacity-50"
                                        >
                                            <ArrowLeft size={14} /> Πίσω
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSubmit}
                                            disabled={submitting}
                                            className="sm:flex-1 bg-brand-accent hover:bg-brand-accent-hover text-black py-3 sm:py-2.5 rounded-lg font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {submitting ? 'Καταχώρηση...' : 'Επιβεβαίωση και καταχώρηση'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="submit"
                                    className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-3 rounded-lg font-semibold cursor-pointer transition-colors"
                                >
                                    Έλεγχος αποτελέσματος
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default RegisterMatchPage
