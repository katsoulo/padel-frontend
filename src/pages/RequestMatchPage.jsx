import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png";
import {MapPin, Calendar, CalendarArrowDown, Clock, Users, Swords, Handshake, UserPlus, X, Search, CheckCircle2, AlertCircle, ChevronLeft, ChevronDown, Sparkles, ArrowRight} from "lucide-react";

// Χρησιμοποίησε τη δική σου φωτογραφία γηπέδου εδώ
const HERO_IMAGE =
    "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg";

function RequestMatchPage() {
    const [courts, setCourts] = useState([]);
    const [courtId, setCourtId] = useState('');
    const [date, setDate] = useState('');
    const [hour, setHour] = useState('');
    const [minute, setMinute] = useState('00');
    const [playersNeeded, setPlayersNeeded] = useState('1');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [duration, setDuration] = useState('60');
    const [isFriendlyMatchRequest, setIsFriendlyMatchRequest] = useState(false);
    const [teammates, setTeammates] = useState([]); // [{id, fullName}]
    const [teammateGuestName, setTeammateGuestName] = useState('');
    const [teammateQuery, setTeammateQuery] = useState('');
    const [teammateResults, setTeammateResults] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [dismissedKey, setDismissedKey] = useState(null);
    const suggestionsRef = useRef(null);
    const navigate = useNavigate();


    useEffect(() => {
        apiClient.get('/courts/list').then((res) => setCourts(res.data));
    }, []);

    useEffect(() => {
        if (teammateQuery.trim().length < 2) {
            setTeammateResults([]);
            return;
        }
        const timeout = setTimeout(() => {
            apiClient
                .get('/users/search', { params: { query: teammateQuery } })
                .then((res) => setTeammateResults(res.data))
                .catch(() => setTeammateResults([]));
        }, 300);
        return () => clearTimeout(timeout);
    }, [teammateQuery]);

    // Μοναδικό "κλειδί" που αντιπροσωπεύει τον τρέχοντα συνδυασμό κριτηρίων του χρήστη.
    // Είναι null όσο δεν έχουν συμπληρωθεί τα βασικά πεδία (courtId, date, hour, playersNeeded).
    const suggestionKey = courtId && date && hour && playersNeeded
    ? `${courtId}-${date}-${hour}-${minute}-${playersNeeded}-${teammates.length}`
    : null;

    //Effect που κάνει το API call για προτάσεις παρόμοιων ανοιχτών ματς κάθε φορά που αλλάζει κάποιο από τα κριτήρια (γήπεδο, ημερομηνία, ώρα, παίκτες, συμπαίκτες).
    useEffect(() => {
        if (!courtId || !date || !hour || !playersNeeded) {
            setSuggestions([]);
            return;
        }
        const requestedTime = new Date(`${date}T${hour}:${minute}:00`).toISOString();
        // Αν επιλέχθηκε "team" (ολόκληρη αντίπαλη ομάδα για 5χ5) το μεταφράζουμε σε 8 παίκτες.
        const playersNeededValue = playersNeeded === 'team' ? 8 : parseInt(playersNeeded);
        // Προσθέτουμε και τους ήδη επιλεγμένους συμπαίκτες στον συνολικό αριθμό θέσεων που χρειαζόμαστε.
        const totalNeeded = playersNeededValue + teammates.length;

        //Debounce 500ms: περιμένουμε να "ηρεμήσει" ο χρήστης πριν κάνουμε request ώστε να μην πυροδοτείται νέο API call σε κάθε αλλαγή/click.
        const timeout = setTimeout(() => {
            apiClient
                .get('/matches/open/suggestions', {
                    params: { courtId, requestedTime, playersNeeded: totalNeeded },
                })
                .then((res) => setSuggestions(res.data))
                .catch(() => setSuggestions([]));
        }, 500);

        return () => clearTimeout(timeout);
    }, [courtId, date, hour, minute, playersNeeded, teammates]);

    //Effect που κάνει αυτόματο scroll στο banner προτάσεων μόλις εμφανιστεί ώστε να το δει σίγουρα ο χρήστης
    useEffect(() => {
        if (
            suggestions.length > 0 &&               //υπάρχουν προτάσεις να δείξουμε 
            suggestionKey !== dismissedKey &&       //ο χρήστης δεν το έχει ήδη κλείσει για αυτόν τον συνδυασμό
            suggestionsRef.current                  //το DOM element υπάρχει ήδη (έχει γίνει render)
        ) {
            suggestionsRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [suggestions]);      //τρέχει μόνο όταν αλλάζουν οι προτάσεις

    // Βρίσκουμε το επιλεγμένο γήπεδο για να ξέρουμε τι τύπος είναι
    const selectedCourt = courts.find((c) => String(c.id) === courtId);
    const isFlexibleCourtType =
        selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL';

    // Καθορίζουμε ποιες επιλογές playersNeeded επιτρέπονται
    const getPlayerOptions = () => {
        if (!selectedCourt) return ['1', '2', '3'];
        if (selectedCourt.type === 'TENNIS') return ['1'];
        if (selectedCourt.type === 'PADEL') {
            if (isFriendlyMatchRequest) return ['1', '2', '3'];
            const max = Math.max(3 - teammates.length, 1);
            return Array.from({ length: max }, (_, i) => String(i + 1));
        }
        // Ελεύθερος τύπος (5x5) μέχρι 4 ή ολόκληρη αντίπαλη ομάδα για φιλικό
        return ['1', '2', '3', '4', 'team'];
    };
    
    const playerOptions = getPlayerOptions();
    
    useEffect(() => {
        if (playersNeeded !== 'team' && !playerOptions.includes(playersNeeded)) {
            setPlayersNeeded(playerOptions[playerOptions.length - 1] ?? '1');
        }
    }, [teammates.length, selectedCourt, isFriendlyMatchRequest]);

    // Μόνο στο ανταγωνιστικό PADEL περιοριζόμαστε σε 1 (ο σταθερός σου συμπαίκτης).
    // Σε φιλικό επιτρέπουμε πολλαπλούς, μέχρι ένα λογικό όριο.
    const maxTeammates = (selectedCourt?.type === 'PADEL' && !isFriendlyMatchRequest) ? 1 : 10;

    // Μόνο ένας συμπαίκτης επιτρέπεται (δημιουργός + ένας ακόμα)
    const addTeammate = (user) => {
        if (teammates.some((t) => t.type === 'registered' && t.id === user.id)) return;
        if (teammates.length >= maxTeammates) return;
        setTeammates((prev) => [...prev, { type: 'registered', id: user.id, fullName: user.fullName }]);        
        setTeammateQuery('');
        setTeammateResults([]);
    };

    const addGuestTeammate = () => {
        if (!teammateGuestName.trim()) return;
        if (teammates.length >= maxTeammates) return;
        setTeammates((prev) => [...prev, { type: 'guest', name: teammateGuestName.trim() }]);
        setTeammateGuestName('');
    };

    const removeTeammate = (index) => {
        setTeammates((prev) => prev.filter((_, i) => i !== index));
    };

    const hours = Array.from({ length: 14 }, (_, i) => String(i + 9).padStart(2, '0'));
    const minutes = ['00', '15', '30', '45'];
    const durations = [
        { value: '60', label: '1 ώρα' },
        { value: '90', label: '1.5 ώρα' },
        { value: '120', label: '2 ώρες' },
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!courtId || !date || !hour) {
            setError('Συμπλήρωσε όλα τα πεδία για να συνεχίσεις.');
            return;
        }

        const requestedTime = new Date(`${date}T${hour}:${minute}:00`).toISOString();
        const playersNeededValue = playersNeeded === 'team' ? 8 : parseInt(playersNeeded);
        const playersNeededToSend = playersNeededValue + teammates.length;

        setIsSubmitting(true);
        try {
            const res = await apiClient.post('/matches/request-open', {
                courtId: parseInt(courtId),
                requestedTime,
                playersNeeded: playersNeededToSend,
                durationMinutes: parseInt(duration),
                isFriendlyMatchRequest,
                teammateIds: teammates.filter((t) => t.type === 'registered').map((t) => t.id),
                teammateGuestNames: teammates.filter((t) => t.type === 'guest').map((t) => t.name),
            });
            setSuccess('Το αίτημά σου δημιουργήθηκε! Οι άλλοι παίκτες θα το δουν στο "Ζήτησε Ματς".');
            setTimeout(() => {
                navigate(`/matches/open?highlight=${res.data.id}`);
            }, 1000);
        } catch (err) {
            setError(err.response?.data?.message || 'Κάτι πήγε στραβά κατά την αποστολή του αιτήματος.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-brand-bg">
            {/* Hero img */}
            <div className="relative h-45 sm:h-72 md:h-80 w-full overflow-hidden">
                <img
                    src={HERO_IMAGE}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                />
                {/* Σκουρο overlay για να ειναι πιο ομαλο στο φοντο της σελιδας */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className="relative h-full p-10 md:p-8">
                    <div className="absolute top-2 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to="/dashboard">
                            <img src={logo} alt="elev8" className="-ml-2 sm:ml-0 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <Link
                            to="/dashboard"
                            className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                        >
                            <ChevronLeft size = {14} />
                            Πίσω 
                        </Link>
                    </div>

                    <div className="h-full flex-col flex items-center justify-center text-center pt-12 sm:pt-0">
                        <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-white drop-shadow-md px-4">
                            Ζήτησε Ματς
                        </h1>
                        <p className="text-slate-300 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-4">
                            Βρες αντιπάλους ή συμπαίκτες για το επόμενό σου ματς
                        </p>
                    </div>
                </div>
            </div>

            <div className="p-6 sm:p-6 md:p-8 mt-1 sm:-mt-4 md:-mt-6 relative">
                <div className="mx-auto w-full max-w-xl">
                {success && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-emerald-950/60 p-3 text-sm text-emerald-300">
                        <CheckCircle2 size={18} className="shrink-0" />
                        {success}
                    </div>
                )}
                {error && (
                    <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-900/60 bg-red-950/60 p-3 text-sm text-red-300">
                        <AlertCircle size={18} className="shrink-0" />
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-2xl border border-zinc-800 ring-1 ring-brand-accent/15 bg-brand-surface p-4 shadow-md shadow-black/20 sm:space-y-6 sm:p-6 md:p-8"
                >
                    {/* Γήπεδο */}
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                            <MapPin size={16} className="text-brand-accent" />
                            Γήπεδο
                        </label>
                        <div className="relative">
                            <select
                                value={courtId}
                                onChange={(e) => {
                                    const id = e.target.value;
                                    setCourtId(id);
                                    const court = courts.find((c) => String(c.id) === id);
                                    const flexible = court && court.type !== 'TENNIS' && court.type !== 'PADEL';
                                    setIsFriendlyMatchRequest(!!flexible);
                                    setPlayersNeeded('1');
                                    setTeammates([]);
                                }}
                                className="w-full appearance-none cursor-pointer rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white outline-none transition-colors focus:border-brand-accent"
                                required
                            >
                                <option value="">Επίλεξε γήπεδο</option>
                                {courts.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.type})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                size={16}
                                className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400"
                            />
                        </div>
                    </div>

                    {/* Ημερομηνία & Ώρα */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                <Calendar size={16} className="text-brand-accent" />
                                Ημερομηνία
                            </label>
                            <div className="relative">
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="w-full appearance-none rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white outline-none transition-colors [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-full focus:border-brand-accent"
                                    required
                                />
                                <CalendarArrowDown
                                    size={16}
                                    className="pointer-events-none absolute inset-y-0 right-3 my-auto text-brand-accent"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                <Clock size={16} className="text-brand-accent" />
                                Ώρα
                            </label>
                            <div className="flex gap-2">
                                <div className="relative w-full">
                                    <select
                                        value={hour}
                                        onChange={(e) => setHour(e.target.value)}
                                        className="w-full appearance-none cursor-pointer rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white outline-none transition-colors focus:border-brand-accent"
                                        required
                                    >
                                        <option value="">--</option>
                                        {hours.map((h) => (
                                            <option key={h} value={h}>
                                                {h}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown    
                                        size={16}
                                        className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400"
                                    />
                                </div>
                                <div className="relative w-20">
                                    <select
                                        value={minute}
                                        onChange={(e) => setMinute(e.target.value)}
                                        className="w-20 appearance-none cursor-pointer rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white outline-none transition-colors focus:border-brand-accent"
                                    >
                                        {minutes.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown
                                        size={16}
                                        className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Τύπος ματς: εμφανίζεται μόνο για TENNIS/PADEL */}
                    {selectedCourt && !isFlexibleCourtType && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">Τύπος Ματς</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsFriendlyMatchRequest(false);
                                        setPlayersNeeded('1');
                                    }}
                                    className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2 py-3 sm:px-3 text-sm font-semibold transition-colors cursor-pointer ${
                                        !isFriendlyMatchRequest
                                            ? 'bg-brand-accent text-black'
                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    <Swords size={16} className="shrink-0" />
                                    Ανταγωνιστικό
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsFriendlyMatchRequest(true);
                                        setPlayersNeeded('1');
                                        setTeammates([]);
                                    }}
                                    className={`flex items-center justify-center gap-2 rounded-xl p-3 text-sm font-semibold transition-colors cursor-pointer ${
                                        isFriendlyMatchRequest
                                            ? 'bg-brand-accent text-black'
                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    <Handshake size={16} className="shrink-0"/>
                                    Φιλικό
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Συμπαίκτης, μόνο για PADEL ανταγωνιστικό */}
                    {selectedCourt && (isFriendlyMatchRequest || selectedCourt.type === 'PADEL') && (
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                <UserPlus size={16} className="text-brand-accent" />
                                Παίκτες <span className="text-slate-500">(προαιρετικό)</span>
                            </label>

                            {teammates.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {teammates.map((t, i) => (
                                        <span
                                            key={i}
                                            className="flex items-center gap-2 rounded-full bg-brand-accent py-1 pl-1 pr-3 text-sm font-semibold text-black"
                                        >
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/20 text-xs">
                                                {(t.type === 'registered' ? t.fullName : t.name)?.[0]?.toUpperCase()}
                                            </span>
                                            {t.type === 'registered' ? t.fullName : t.name}
                                            {t.type === 'guest' && <span className="text-black/60 text-[10px]">(guest)</span>}
                                            <button
                                                type="button"
                                                onClick={() => removeTeammate(i)}
                                                className="cursor-pointer text-black/70 hover:text-black"
                                            >
                                                <X size={14} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {teammates.length < maxTeammates && (
                                <div className="space-y-2">
                                    <div className="relative">
                                        <Search
                                            size={16}
                                            className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500"
                                        />
                                        <input
                                            type="text"
                                            value={teammateQuery}
                                            onChange={(e) => setTeammateQuery(e.target.value)}
                                            placeholder="Αναζήτησε εγγεγραμμένο συμπαίκτη..."
                                            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-3 pl-9 text-white outline-none transition-colors focus:border-brand-accent"
                                        />
                                        {teammateResults.length > 0 && (
                                            <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-800 shadow-lg">
                                                {teammateResults
                                                    .filter((u) => !teammates.some((t) => t.type === 'registered' && t.id === u.id))
                                                    .map((u) => (
                                                    <button
                                                        type="button"
                                                        key={u.id}
                                                        onClick={() => addTeammate(u)}
                                                        className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-slate-200 hover:bg-zinc-700"
                                                    >
                                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500 text-xs font-semibold text-white">
                                                            {u.fullName?.[0]?.toUpperCase()}
                                                        </span>
                                                        <span>
                                                            {u.fullName}{' '}
                                                            <span className="text-xs text-slate-500">({u.rating})</span>
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Guests μόνο σε φιλικό - στο ανταγωνιστικό πρέπει να έχεις λογαριασμό */}
                                    {isFriendlyMatchRequest && (
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={teammateGuestName}
                                                onChange={(e) => setTeammateGuestName(e.target.value)}
                                                placeholder="Ή φίλο χωρίς λογαριασμό..."
                                                className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white outline-none transition-colors focus:border-brand-accent"
                                            />
                                            <button
                                                type="button"
                                                onClick={addGuestTeammate}
                                                disabled={!teammateGuestName.trim()}
                                                className="shrink-0 rounded-xl bg-brand-accent px-3 sm:px-4 font-semibold text-black hover:bg-brand-accent-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                            >
                                                Προσθήκη
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Ελεύθερος τύπος γηπέδου σε φιλικό: μόνο ενημερωτικό */}
                    {isFlexibleCourtType && isFriendlyMatchRequest && (
                        <div className="rounded-xl border border-brand-accent/30 bg-brand-accent/10 p-3">
                            <div className="flex items-center gap-2 text-sm font-semibold text-brand-accent">
                                <Handshake size={16} />
                                Φιλικό ματς
                            </div>
                            <p className="mt-1 text-xs text-slate-400">
                                Μπορείς να ζητήσεις μέχρι 4 παίκτες ή να σου βρούμε αντίπαλη ομάδα.
                            </p>
                        </div>
                    )}

                    {/* Πόσοι παίκτες */}
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                            <Users size={16} className="text-brand-accent" />
                            Πόσους παίκτες χρειάζεσαι;
                        </label>
                        <div className="flex gap-2">
                            {playerOptions
                                .filter((n) => n !== 'team')
                                .map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setPlayersNeeded(n)}
                                        className={`flex-1 cursor-pointer rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                                            playersNeeded === n
                                                ? 'bg-brand-accent text-black'
                                                : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                        }`}
                                    >
                                        {n}
                                    </button>
                                ))}
                        </div>
                        {playerOptions.includes('team') && (
                            <button
                                type="button"
                                onClick={() => setPlayersNeeded('team')}
                                className={`mt-2 w-full cursor-pointer rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                                    playersNeeded === 'team'
                                        ? 'bg-brand-accent text-black'
                                        : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                }`}
                            >
                                Βρες μου αντίπαλη ομάδα
                            </button>
                        )}
                    </div>

                    {suggestions.length > 0 && suggestionKey !== dismissedKey && (
                        <div ref={suggestionsRef} className="relative">
                            <div className="absolute -inset-0.5 rounded-xl bg-brand-accent/40 blur-sm animate-pulse" />
                            <div className="relative rounded-xl border-2 border-brand-accent bg-brand-surface p-4">
                                <button
                                    type="button"
                                    onClick={() => setDismissedKey(suggestionKey)}
                                    className="absolute top-2 right-2 text-slate-400 hover:text-white cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                                <div className="flex items-start gap-2 pr-6">
                                    <Sparkles size={18} className="text-brand-accent shrink-0 mt-0.5" />
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-white">
                                            {suggestions.length === 1
                                                ? 'Βρέθηκε παρόμοιο ανοιχτό ματς!'
                                                : `Βρέθηκαν ${suggestions.length} παρόμοια ανοιχτά ματς!`}
                                        </p>
                                        <div className="mt-2 space-y-2">
                                            {suggestions.slice(0, 3).map((m) => {
                                                const totalSpots = m.playersNeeded + 1;
                                                const openSpots = totalSpots - (m.participants.length + 1);
                                                return (
                                                    <div
                                                        key={m.id}
                                                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg bg-black/20 p-2.5"
                                                    >
                                                        <div className="text-xs text-slate-300">
                                                            <span className="font-medium text-white">{m.court.name}</span>
                                                            {' · '}
                                                            {new Date(m.requestedTime).toLocaleString('el-GR', {
                                                                weekday: 'short', day: 'numeric', month: 'short',
                                                                hour: '2-digit', minute: '2-digit', hour12: false,
                                                            })}
                                                            {' · '}
                                                            {openSpots} {openSpots === 1 ? 'θέση' : 'θέσεις'} ελεύθερες
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate(`/matches/open?highlight=${m.id}`)}
                                                            className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-1 rounded-lg bg-brand-accent px-3 py-1.5 text-xs font-semibold text-black hover:bg-brand-accent-hover cursor-pointer"
                                                        >
                                                            Δες το ματς <ArrowRight size={12} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Διάρκεια */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">Διάρκεια</label>
                        <div className="grid grid-cols-3 gap-2">
                            {durations.map((d) => (
                                <button
                                    key={d.value}
                                    type="button"
                                    onClick={() => setDuration(d.value)}
                                    className={`cursor-pointer rounded-xl py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                                        duration === d.value
                                            ? 'bg-brand-accent text-black'
                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                    }`}
                                >
                                    {d.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-accent p-3 font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Swords size={18} />
                        {isSubmitting ? 'Αποστολή...' : 'Αποστολή Αιτήματος'}
                    </button>
                </form>
                </div>
            </div>
        </div>
    );
}

export default RequestMatchPage;