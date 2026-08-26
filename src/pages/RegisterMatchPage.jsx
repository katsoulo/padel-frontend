import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, X, UserPlus, Trophy, ChevronLeft } from "lucide-react";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png";

const HERO_IMAGE = "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg";

function RegisterMatchPage() {
    const navigate = useNavigate()
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [courtId, setCourtId] = useState('')
    const [matchType, setMatchType] = useState('COMPETITIVE')
    const [team1PlayerIds, setTeam1PlayerIds] = useState([])
    const [team2PlayerIds, setTeam2PlayerIds] = useState([])
    const [team1Guests, setTeam1Guests] = useState([])
    const [team2Guests, setTeam2Guests] = useState([])
    const [guestNameInput1, setGuestNameInput1] = useState('')
    const [guestNameInput2, setGuestNameInput2] = useState('')
    const [team1Score, setTeam1Score] = useState('')
    const [team2Score, setTeam2Score] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [recentBookings, setRecentBookings] = useState([])
    const [selectedBookingId, setSelectedBookingId] = useState(null)

    //Φορτώνουμε γηπεδα και παικτες μια φορα στο ανοιγμα της σελίδας
    useEffect (() =>{
        apiClient.get('/courts/list').then((res) => setCourts(res.data))
        apiClient.get('/users').then((res) => 
            setPlayers(res.data.filter((u) => u.role === 'PLAYER')))
        apiClient.get('/bookings/recent-for-owner').then((res) => setRecentBookings(res.data)).catch(() => {})
    }, [])

    const [restrictedPlayers, setRestrictedPlayers] = useState(null) // null = όλοι, αλλιώς array

    const pickRecentBooking = (booking) => {
        if (selectedBookingId === booking.id) {
            setSelectedBookingId(null)
            setCourtId('')
            setTeam1PlayerIds([])
            setTeam2PlayerIds([])
            setTeam1Guests([])
            setTeam2Guests([])
            setRestrictedPlayers(null)
            return
        }

        setSelectedBookingId(booking.id)          
        setCourtId(String(booking.courtId))
        setTeam1Guests([])
        setTeam2Guests([])

        if (booking.matchRequest) {
            const team1Users = [
                booking.matchRequest.creator,
                ...booking.matchRequest.participants.filter((p) => p.team === 1).map((p) => p.user),
            ].filter(Boolean)
            const team2Users = booking.matchRequest.participants
                .filter((p) => p.team !== 1)
                .map((p) => p.user)
                .filter(Boolean)

            setTeam1PlayerIds(team1Users.map((p) => p.id))
            setTeam2PlayerIds(team2Users.map((p) => p.id))
            setRestrictedPlayers([...team1Users, ...team2Users])
        } else if (booking.player) {
            // Registered player - κανονική ροή όπως πριν
            const actualPlayers = [booking.player]
            setTeam1PlayerIds([])
            setTeam2PlayerIds([])
            setRestrictedPlayers(actualPlayers)
        } else {
            // Guest booking (τηλεφωνική, χωρίς λογαριασμό) - δεν υπάρχει registered player
            setTeam1PlayerIds([])
            setTeam2PlayerIds([])
            setRestrictedPlayers([]) // κανείς registered player δεν είναι "κλειδωμένος"
            if (booking.guestName) {
                setTeam1Guests([booking.guestName]) // προσυμπλήρωση του guest name στην Ομάδα 1
            }
            setMatchType('FRIENDLY') // guests επιτρέπονται μόνο σε φιλικά ματς
        }
    }

    const selectedCourt = courts.find((c) => String(c.id) ===courtId)

    const isFlexibleTeamSize = selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'
    const teamSize = selectedCourt?.type === 'TENNIS' ? 1 : selectedCourt?.type === 'PADEL' ? 2 : null

    const team1Count = team1PlayerIds.length + team1Guests.length
    const team2Count = team2PlayerIds.length + team2Guests.length

    const guestsAllowed = matchType === 'FRIENDLY'

    const toggleTeam1Player = (playerId) => {
        setTeam2PlayerIds((prev) => prev.filter((id) => id !== playerId))
        setTeam1PlayerIds((prev) =>
            prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId])
    }

    const toggleTeam2Player = (playerId) => {
        setTeam1PlayerIds((prev) => prev.filter((id) => id !== playerId))
        setTeam2PlayerIds((prev) =>
            prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
        )
    }

    const addGuestToTeam1 = () => {
        const name = guestNameInput1.trim()
        if (!name) return
        setTeam1Guests((prev) => [...prev, name])
        setGuestNameInput1('')
    }

    const addGuestToTeam2 = () => {
        const name = guestNameInput2.trim()
        if (!name) return
        setTeam2Guests((prev) => [...prev, name])
        setGuestNameInput2('')
    }

    const removeGuestFromTeam1 = (index) => {
        setTeam1Guests((prev) => prev.filter((_, i) => i !== index))
    }

    const removeGuestFromTeam2 = (index) => {
        setTeam2Guests((prev) => prev.filter((_, i) => i !== index))
    }

    const handleMatchTypeChange = (newType) => {
        setMatchType(newType)
        if (newType === 'COMPETITIVE') {
            setTeam1Guests([])
            setTeam2Guests([])
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (!courtId) {
             setError('Επίλεξε γήπεδο')
            return
        }
        if (matchType === 'COMPETITIVE' && (team1Guests.length > 0 || team2Guests.length > 0)) {
            setError('Στα ανταγωνιστικά ματς δεν επιτρέπονται guest παίκτες')
            return
        }
        if (isFlexibleTeamSize) {
            if (team1Count < 1 || team2Count < 1) {
                setError('Κάθε ομάδα χρειάζεται τουλάχιστον 1 παίκτη')
                return
            }
            if (team1Count !== team2Count) {
                setError('Οι ομάδες πρέπει να έχουν ίσο αριθμό παικτών')
                return
            }
        } else {
            if (team1Count !== teamSize || team2Count !== teamSize) {
                setError(`Επίλεξε ακριβώς ${teamSize} παίκτη${teamSize > 1 ? 'ές' : ''} ανά ομάδα`)
                return
            }
        }

        if (team1Score === '' || team2Score === '') {
            setError('Συμλήρωσε το σκορ και των δυο ομάδων')
            return
        }

        const team1Players = [
            ...team1PlayerIds.map((id) => ({ userId: id })),
            ...team1Guests.map((name) => ({ guestName: name })),
        ]
        const team2Players = [
            ...team2PlayerIds.map((id) => ({ userId: id })),
            ...team2Guests.map((name) => ({ guestName: name })),
        ]

        try {
            await apiClient.post('/matches/register', {
                courtId: parseInt(courtId),
                matchType,
                bookingId: selectedBookingId,
                team1Players,
                team2Players,
                team1Score: parseInt(team1Score),
                team2Score: parseInt(team2Score),
            })

            if (selectedBookingId) {
                setRecentBookings((prev) => prev.filter((b) => b.id !== selectedBookingId))
            }

            setSuccess(
                matchType === 'COMPETITIVE'
                ? 'To ματς καταγράφηκε επιτυχώς!Τα ratings ενημερώθηκαν!'
                : 'Το φιλικό ματς καταγράφηκε επιτυχώς!'
            )
    
            setCourtId('')
            setTeam1PlayerIds([])
            setTeam2PlayerIds([])
            setTeam1Guests([])
            setTeam2Guests([])
            setGuestNameInput1('')
            setGuestNameInput2('')
            setTeam1Score('')
            setTeam2Score('')
            setRestrictedPlayers(null)
            setSelectedBookingId(null)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφαλμα κατά την καταγραφή του ματς')
        }
    }

    return (
        <div className="min-h-screen bg-brand-bg">
            {/* Hero band, ίδιο στυλ με το dashboard */}
            <div className="relative h-50 sm:h-72 md:h-80 w-full overflow-hidden">
                <img
                    src={HERO_IMAGE}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                />
                {/* Σκουρο overlay για να ειναι πιο ομαλο στο φοντο της σελιδας */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-10 md:p-8">
                    <div className="absolute top-0.5 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-4 sm:ml-0 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <Link
                            to="/dashboard"
                            className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                        >
                            <ChevronLeft size = {14} />
                            Πίσω 
                        </Link>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-12 sm:pt-10">
                        <h1 className=" flex items-center justify-center gap-2 sm:gap-3 text-xl sm:text-3xl md:text-4xl font-bold text-white drop-shadow-md px-4 leading-tight">
                            <ClipboardList className = "hidden sm:block text-brand-accent shrink-0 w-8 h-8 md:w-10 md:h-10" />
                            Καταγραφή Αποτελέσματος Ματς
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-2">
                            Κατάγραψε το σκορ ενός ολοκληρωμένου ματς
                        </p>
                    </div>
                </div>
            </div>

            <div className="relative z-10 p-4 sm:p-8 pt-6 flex flex-col items-center">
                <div className="w-full max-w-lg">

                    {recentBookings.length > 0 && (
                        <div className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl p-4 shadow-md shadow-black/20 mb-4">
                        <p className="text-brand-accent text-xs font-semibold uppercase tracking-wide mb-2">
                            Πρόσφατα ματς (τελευταίες 48 ώρες)
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {recentBookings.map((b) => (
                                <button
                                    key={b.id}
                                    onClick={() => pickRecentBooking(b)}
                                    className={`text-sm px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                        selectedBookingId === b.id
                                            ? 'bg-brand-accent text-black font-semibold'
                                            : 'bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700'
                                    }`}
                                >
                                    {b.court.name} — {new Date(b.startTime).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {success && (
                    <p className="bg-brand-accent/10 border border-brand-accent/30 text-brand-accent p-3 rounded-lg mb-4 text-sm flex items-center gap-2">
                        <Trophy size={16} /> {success}
                    </p>
                )}
                {error && (
                    <p className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-4 text-sm">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl p-6 shadow-md shadow-black/20">
                    <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">Τύπος Ματς</label>
                    <div className="grid grid-cols-2 gap-2 mb-4">
                        <button
                            type="button"
                            onClick={() => handleMatchTypeChange('COMPETITIVE')}
                            className={`p-2 rounded-lg font-semibold text-sm transition-colors ${
                                matchType === 'COMPETITIVE'
                                    ? 'bg-brand-accent text-black'
                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700 cursor-pointer border border-zinc-700'
                            }`}
                        >
                            Ανταγωνιστικό
                        </button>
                        <button
                            type="button"
                            onClick={() => handleMatchTypeChange('FRIENDLY')}
                            className={`p-2 rounded-lg font-semibold text-sm transition-colors ${
                                matchType === 'FRIENDLY'
                                    ? 'bg-brand-accent text-black'
                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700 cursor-pointer border border-zinc-700'
                            }`}
                        >
                            Φιλικό
                        </button>
                    </div>
                    <p className="text-slate-500 text-xs mb-4">
                        {matchType === 'COMPETITIVE'
                            ? 'Ενημερώνει το elo rating. Όλοι οι παίκτες πρέπει να είναι εγγεγραμμένοι χρήστες.'
                            : 'Δεν επηρεάζει το elo rating. Μπορείς να προσθέσεις και παίκτες χωρίς λογαριασμό (guests).'}
                    </p>

                    <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">Γήπεδο</label>
                    <select
                        value={courtId}
                        onChange={(e) => {
                            setCourtId(e.target.value)
                            setTeam1PlayerIds([])
                            setTeam2PlayerIds([])
                            setTeam1Guests([])
                            setTeam2Guests([])
                        }}
                        className="w-full p-2.5 mb-4 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none cursor-pointer focus:border-brand-accent/60 transition-colors"
                        required
                    >
                        <option value="">Eπιλέξτε Γήπεδο</option>
                        {courts.map((c) => (
                            <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                        ))}
                    </select>

                    {selectedCourt && (
                        <p className="text-slate-400 text-xs mb-4">
                            {isFlexibleTeamSize
                                ? 'Ελεύθερος αριθμός παικτών ανά ομάδα (πρέπει να είναι ίσος)'
                                : `Απαιτούνται ${teamSize} παίκτης/ές ανά ομάδα`}
                        </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">
                                Ομαδα 1 ({team1Count}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className="bg-zinc-800/60 border border-zinc-700 rounded-lg p-2 h-40 overflow-y-auto space-y-1 mb-2">
                                {(restrictedPlayers || players).filter(Boolean).map((p) => (
                                    <label key={p.id} className="flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={team1PlayerIds.includes(p.id)}
                                            onChange={() => toggleTeam1Player(p.id)}
                                            className="accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>

                            {guestsAllowed && (
                                <div className="space-y-1">
                                    {team1Guests.map((name, i) => (
                                        <div key={i} className="flex items-center justify-between bg-zinc-800 border border-zinc-700 text-slate-300 text-sm px-2 py-1 rounded-lg">
                                            <span>{name} (guest)</span>
                                            <button
                                                type="button"
                                                onClick={() => removeGuestFromTeam1(i)}
                                                className="text-red-400 hover:text-red-300 ml-2 cursor-pointer"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="flex gap-1">
                                        <input
                                            type="text"
                                            placeholder="Όνομα guest"
                                            value={guestNameInput1}
                                            onChange={(e) => setGuestNameInput1(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    addGuestToTeam1()
                                                }
                                            }}
                                            className="flex-1 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm outline-none focus:border-brand-accent/60 transition-colors"
                                        />
                                        <button
                                            type="button"
                                            onClick={addGuestToTeam1}
                                            className="bg-brand-accent/10 hover:bg-brand-accent hover:text-black text-brand-accent text-sm px-3 rounded-lg cursor-pointer transition-colors flex items-center justify-center"
                                        >
                                            <UserPlus size={14} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div>
                            <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">
                                Ομαδα 2 ({team2Count}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className="bg-zinc-800/60 border border-zinc-700 rounded-lg p-2 h-40 overflow-y-auto space-y-1 mb-2">
                                {(restrictedPlayers || players).filter(Boolean).map((p) => (
                                    <label key={p.id} className="flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={team2PlayerIds.includes(p.id)}
                                            onChange={() => toggleTeam2Player(p.id)}
                                            className="accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>

                            {guestsAllowed && (
                                <div className="space-y-1">
                                    {team2Guests.map((name, i) => (
                                        <div key={i} className="flex items-center justify-between bg-zinc-800 border border-zinc-700 text-slate-300 text-sm px-2 py-1 rounded-lg">
                                            <span>{name} (guest)</span>
                                            <button
                                                type="button"
                                                onClick={() => removeGuestFromTeam2(i)}
                                                className="text-red-400 hover:text-red-300 ml-2 cursor-pointer"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="flex gap-1">
                                        <input
                                            type="text"
                                            placeholder="Όνομα guest"
                                            value={guestNameInput2}
                                            onChange={(e) => setGuestNameInput2(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    addGuestToTeam2()
                                                }
                                            }}
                                            className="flex-1 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm outline-none focus:border-brand-accent/60 transition-colors"
                                        />
                                        <button
                                            type="button"
                                            onClick={addGuestToTeam2}
                                            className="bg-brand-accent/10 hover:bg-brand-accent hover:text-black text-brand-accent text-sm px-3 rounded-lg cursor-pointer transition-colors flex items-center justify-center"
                                        >
                                            <UserPlus size={14} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">Σκορ Ομάδας 1</label>
                            <input
                                type="number"
                                min="0"
                                value={team1Score}
                                onChange={(e) => setTeam1Score(e.target.value)}
                                className="w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-brand-accent text-xs font-semibold uppercase tracking-wide block mb-2">Σκορ Ομάδας 2</label>
                            <input
                                type="number"
                                min="0"
                                value={team2Score}
                                onChange={(e) => setTeam2Score(e.target.value)}
                                className="w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2.5 rounded-lg font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40"
                    >
                        Καταγραφή Ματς
                    </button>
                </form>
            </div>
        </div>
        </div>
    )
}

export default RegisterMatchPage