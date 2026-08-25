import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { ChevronLeft, PhoneCall, Search, X, Check } from "lucide-react";
import logo from "../assets/elev8-logo.png";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

function CreateBookingPage() {
    const navigate = useNavigate()
    const [courts, setCourts] = useState([])
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const [courtId, setCourtId] = useState('')
    const [date, setDate] = useState('')
    const [startTime, setStartTime] = useState('')
    const [duration, setDuration] = useState('60')

    // Τρόπος καταχώρησης πελάτη: registered user ή ελεύθερο όνομα (τηλεφωνική κράτηση χωρίς λογαριασμό)
    const [customerMode, setCustomerMode] = useState('registered') // 'registered' | 'guest'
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

        const startDateTime = new Date(`${date}T${startTime}`)
        const endDateTime = new Date(startDateTime.getTime() + Number(duration) * 60000)

        //δεν επιτρέπεται ώρα στο παρελθόν
        if (startDateTime.getTime() < Date.now()) {
            return setError('Δεν μπορείς να επιλέξεις ώρα που έχει ήδη περάσει')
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
            })
            setSuccess(true)
            setTimeout(() => navigate('/my-court-bookings'), 1200)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη δημιουργία κράτησης')
        } finally {
            setSubmitting(false)
        }
    }

    const today = new Date().toISOString().split('T')[0] // "YYYY-MM-DD"

    const hours = Array.from({ length: 14 }, (_, i) => String(i + 9).padStart(2, '0')) //απο 09.00 εως 22.00
    const minutes = ['00', '15', '30', '45']

    const [selectedHour, setSelectedHour] = useState('')
    const [selectedMinute, setSelectedMinute] = useState('')

    // συγχρονισμός με το startTime κάθε φορά που αλλάζει ώρα/λεπτά
    useEffect(() => {
        if (selectedHour && selectedMinute) {
            setStartTime(`${selectedHour}:${selectedMinute}`)
        }
    }, [selectedHour, selectedMinute])

    if (loading) return <p className="text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className="min-h-screen bg-brand-bg">
            {/* Hero band */}
            <div className="relative h-50 sm:h-72 md:h-80 w-full overflow-hidden">
                <img src={HERO_IMAGE} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-10 md:p-8">
                    <div className="absolute -top-1 sm:top-6 md:top-8 -left-1 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-4 -mt-1 sm:ml-0 sm:mt-0 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <Link
                            to="/dashboard"
                            className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                        >
                            <ChevronLeft size={14} />
                            Πίσω
                        </Link>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-12 sm:pt-10">
                        <h1 className="flex items-center justify-center gap-2 sm:gap-3 text-xl sm:text-3xl md:text-4xl font-bold text-slate-200 drop-shadow-md px-4 leading-tight">
                            <PhoneCall className="hidden sm:block text-brand-accent shrink-0 w-8 h-8 md:w-10 md:h-10" />
                            <span>Νέα Κράτηση</span>
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-4">
                            Καταχώρησε τηλεφωνική ή επιτόπια κράτηση
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">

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
                        <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">Γήπεδο</label>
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
                        <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide">Ημερομηνία & Ώρα</label>

                        <div>
                            <label className="block text-slate-500 text-xs mb-1.5">Ημερομηνία</label>
                            <input
                                type="date"
                                value={date}
                                min={today}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full p-3 rounded-lg bg-zinc-800 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none [color-scheme:dark]"
                            />
                        </div>

                        <div>
                            <label className="block text-slate-500 text-xs mb-1.5">Ώρα (24ωρη μορφή)</label>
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
                            <label className="block text-slate-500 text-xs mb-1.5">Διάρκεια</label>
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
                        </div>
                    </div>

                    {/* Πελάτης */}
                    <div className="bg-brand-surface rounded-xl p-4 border border-white/5 ring-1 ring-brand-accent/10">
                        <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-3">Πελάτης</label>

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
                                onClick={() => { setCustomerMode('guest'); setSelectedPlayer(null); setPlayerSearch('') }}
                                className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                                    customerMode === 'guest' ? 'bg-brand-accent text-black' : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                Τηλεφωνική (χωρίς λογαριασμό)
                            </button>
                        </div>

                        {customerMode === 'registered' ? (
                            <div>
                                {selectedPlayer ? (
                                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-800 border border-brand-accent/30">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center text-sm font-bold flex-shrink-0">
                                                {getInitials(selectedPlayer.fullName)}
                                            </div>
                                            <div>
                                                <p className="text-white text-sm font-medium">{selectedPlayer.fullName}</p>
                                                <p className="text-slate-500 text-xs">{selectedPlayer.email}</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedPlayer(null)}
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
                                                        <div className="w-8 h-8 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center text-xs font-bold flex-shrink-0">
                                                            {getInitials(p.fullName)}
                                                        </div>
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