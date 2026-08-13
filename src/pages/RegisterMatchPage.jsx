import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";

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
        //Αν ξανακλικάρουμε το ίδιο κουμπί, το αποεπιλέγουμε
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
            //Ομαδα 1 = δημιουργος + οσοι εχουν team:1, Ομαδα 2 = οσοι εχουν team:2 - απευθειας απο τη βαση, χωρις εικασιες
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
        } else {
            const actualPlayers = [booking.player]
            setTeam1PlayerIds([])
            setTeam2PlayerIds([])
            setRestrictedPlayers(actualPlayers)
        }
    }

    //Βρισκουμε το επιλεγμενο γήπεδο για να ξέρουμε τον τυπο(PADEL/TENNIS)
    const selectedCourt = courts.find((c) => String(c.id) ===courtId)

    const isFlexibleTeamSize = selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL'
    const teamSize = selectedCourt?.type === 'TENNIS' ? 1 : selectedCourt?.type === 'PADEL' ? 2 : null

    //Συνολικος αριθμος παικτων ανα ομαδα (εγγεγραμμενοι + guests)
    const team1Count = team1PlayerIds.length + team1Guests.length
    const team2Count = team2PlayerIds.length + team2Guests.length

    //Guests επιτρεπονται μονο σε φιλικα ματς
    const guestsAllowed = matchType === 'FRIENDLY'

    //Προσθέτει/αφαιρει τον παικτη απο μια ομάδα οταν κλικαρουμε το checkbox tou
    //Αν υπαρχει ηδη στην αλλη ομάδα τον αφαιρουμε απο εκει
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

    //Προσθηκη guest παικτη (μονο ονομα, χωρις λογαριασμο) σε μια ομαδα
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

    //Οταν αλλαζει σε COMPETITIVE, καθαριζουμε τους guests (δεν επιτρεπονται)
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

        //Ελεγχος πριν στείλουμε τίποτα στο backend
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

            //Αφαιρουμε την κρατηση απο τη λιστα "Πρόσφατα ματς" αφου καταγραφηκε ηδη
            if (selectedBookingId) {
                setRecentBookings((prev) => prev.filter((b) => b.id !== selectedBookingId))
            }

            setSuccess(
                matchType === 'COMPETITIVE'
                ? 'To ματς καταγράφηκε επιτυχώς!Τα ratings ενημερώθηκαν!'
                : 'Το φιλικό ματς καταγράφηκε επιτυχώς!'
            )
    
            //Καθαριζουμε τη φορμα για το επομενο ματς, χωρις να αλλαζουμε σελιδα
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
        <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
            <div className = "w-full max-w-lg">
                <Link to = "/dashboard" className = "text-brand-accent block mb-6">Πίσω στο dashboard</Link>

                <h1 className = "text-white text-xl font-bold mb-6">Καταγραφή Αποτελέσματος Ματς</h1>
                {recentBookings.length > 0 && (
                  <div className="bg-brand-surface p-4 rounded-lg mb-4">
                        <p className="text-slate-400 text-sm mb-2">Πρόσφατα ματς (τελευταίες 48 ώρες):</p>
                            <div className="flex flex-wrap gap-2">
                                {recentBookings.map((b) => (
                                    <button
                                        key = {b.id}
                                        onClick = {() => pickRecentBooking(b)}
                                        className = {`text-sm px-3 py-1.5 rounded cursor-pointer ${
                                            selectedBookingId === b.id
                                                ? 'bg-brand-accent text-black font-semibold'
                                                : 'bg-zinc-800 hover:bg-zinc-700 text-white'
                                        }`}
                                    >
                                        {b.court.name} — {new Date(b.startTime).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}
                                    </button>
                                ))}
                            </div>
                        </div>
                )}
                {success && <p className = "bg-green-900 text-green-300 p-3 rounded mb-4">{success}</p>}
                {error && <p className = "text-red-400 mb-4">{error}</p>}

                <form onSubmit = {handleSubmit} className = "bg-brand-surface p-6 rounded-lg">
                    <label className = "text-slate-300 text-sm block mb-2">Τύπος Ματς</label>
                    <div className = "grid grid-cols-2 gap-2 mb-4">
                        <button
                            type = "button"
                            onClick = {() => handleMatchTypeChange('COMPETITIVE')}
                            className = {`p-2 rounded font-semibold text-sm ${
                                matchType === 'COMPETITIVE'
                                    ? 'bg-brand-accent text-black'
                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700 cursor-pointer'
                            }`}
                        >
                            Ανταγωνιστικό
                        </button>
                        <button
                            type = "button"
                            onClick = {() => handleMatchTypeChange('FRIENDLY')}
                            className = {`p-2 rounded font-semibold text-sm ${
                                matchType === 'FRIENDLY'
                                    ? 'bg-brand-accent text-black'
                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700 cursor-pointer'
                            }`}
                        >
                            Φιλικό
                        </button>
                    </div>
                    <p className = "text-slate-500 text-xs mb-4">
                        {matchType === 'COMPETITIVE'
                            ? 'Ενημερώνει το elo rating. Όλοι οι παίκτες πρέπει να είναι εγγεγραμμένοι χρήστες.'
                            : 'Δεν επηρεάζει το elo rating. Μπορείς να προσθέσεις και παίκτες χωρίς λογαριασμό (guests).'}
                    </p>

                    <label className = "text-slate-300 text-sm block mb-2">Γήπεδο</label>
                    <select
                        value = {courtId}
                        onChange = {(e) => {
                            setCourtId(e.target.value)
                            //Καθαριζει τις επιλογες ων παικτων οταν αλλαζει το γηπεδο
                            setTeam1PlayerIds([])
                            setTeam2PlayerIds([])
                            setTeam1Guests([])
                            setTeam2Guests([])
                        }}
                        className = "w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none cursor-pointer"
                        required
                    >
                        <option value = "">Eπιλέξτε Γήπεδο</option>
                        {courts.map((c) => (
                            <option key = {c.id} value = {c.id} > {c.name} ({c.type})</option>
                        ))}
                    </select>

                    {selectedCourt && (
                        <p className="text-slate-400 text-xs mb-4">
                            {isFlexibleTeamSize
                                ? 'Ελεύθερος αριθμός παικτών ανά ομάδα (πρέπει να είναι ίσος)'
                                : `Απαιτούνται ${teamSize} παίκτης/ές ανά ομάδα`}
                        </p>
                    )}

                    <div className = "grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">
                                Ομαδα 1 ({team1Count}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className = "bg-zinc-800 rounded p-2 h-40 overflow-y-auto space-y-1 mb-2">
                                {(restrictedPlayers || players).map ((p) => (
                                    <label key = {p.id} className = "flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type = "checkbox"
                                            checked = {team1PlayerIds.includes(p.id)}
                                            onChange = {() => toggleTeam1Player(p.id)}
                                            className = "accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>

                            {guestsAllowed && (
                                <div className = "space-y-1">
                                    {team1Guests.map((name, i) => (
                                        <div key = {i} className = "flex items-center justify-between bg-zinc-800 text-slate-300 text-sm px-2 py-1 rounded">
                                            <span>{name} (guest)</span>
                                            <button
                                                type = "button"
                                                onClick = {() => removeGuestFromTeam1(i)}
                                                className = "text-red-400 hover:text-red-300 ml-2"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                    <div className = "flex gap-1">
                                        <input
                                            type = "text"
                                            placeholder = "Όνομα guest"
                                            value = {guestNameInput1}
                                            onChange = {(e) => setGuestNameInput1(e.target.value)}
                                            onKeyDown = {(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    addGuestToTeam1()
                                                }
                                            }}
                                            className = "flex-1 p-1.5 rounded bg-zinc-800 text-white text-sm outline-none"
                                        />
                                        <button
                                            type = "button"
                                            onClick = {addGuestToTeam1}
                                            className = "bg-zinc-700 hover:bg-zinc-600 text-white text-sm px-3 rounded"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">
                                Ομαδα 2 ({team2Count}{!isFlexibleTeamSize && `/${teamSize}`})
                            </label>
                            <div className = "bg-zinc-800 rounded p-2 h-40 overflow-y-auto space-y-1 mb-2">
                                {(restrictedPlayers || players).map ((p) => (
                                    <label key = {p.id} className = "flex items-center gap-2 text-white text-sm p-1 rounded hover:bg-zinc-700 cursor-pointer">
                                        <input
                                            type = "checkbox"
                                            checked = {team2PlayerIds.includes(p.id)}
                                            onChange = {() => toggleTeam2Player(p.id)}
                                            className = "accent-lime-400"
                                        />
                                        {p.fullName} ({p.rating})    
                                    </label>
                                ))}
                            </div>

                            {guestsAllowed && (
                                <div className = "space-y-1">
                                    {team2Guests.map((name, i) => (
                                        <div key = {i} className = "flex items-center justify-between bg-zinc-800 text-slate-300 text-sm px-2 py-1 rounded">
                                            <span>{name} (guest)</span>
                                            <button
                                                type = "button"
                                                onClick = {() => removeGuestFromTeam2(i)}
                                                className = "text-red-400 hover:text-red-300 ml-2"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                    <div className = "flex gap-1">
                                        <input
                                            type = "text"
                                            placeholder = "Όνομα guest"
                                            value = {guestNameInput2}
                                            onChange = {(e) => setGuestNameInput2(e.target.value)}
                                            onKeyDown = {(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    addGuestToTeam2()
                                                }
                                            }}
                                            className = "flex-1 p-1.5 rounded bg-zinc-800 text-white text-sm outline-none"
                                        />
                                        <button
                                            type = "button"
                                            onClick = {addGuestToTeam2}
                                            className = "bg-zinc-700 hover:bg-zinc-600 text-white text-sm px-3 rounded"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className = "grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">Σκορ Ομάδας 1</label>
                            <input 
                                type = "number"
                                min = "0"
                                value = {team1Score}
                                onChange = {(e) => setTeam1Score(e.target.value)}
                                className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                                required
                            />
                        </div>
                        <div>
                            <label className = "text-slate-300 text-sm block mb-2">Σκορ Ομάδας 2</label>
                            <input 
                                type = "number"
                                min = "0"
                                 value = {team2Score}
                                onChange = {(e) => setTeam2Score(e.target.value)}
                                className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
                                required
                            />
                        </div>
                    </div>
            
                    <button
                         type = "submit"
                        className = "w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold cursor-pointer"
                    >
                        Καταγραφή Ματς
                    </button>
                </form>
            </div>
        </div>
    )
}

export default RegisterMatchPage