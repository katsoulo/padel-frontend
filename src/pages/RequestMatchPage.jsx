import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import apiClient from "../api/client";
import {MapPin, Calendar, CalendarArrowDown, Clock, Users, Swords, Handshake, UserPlus, X, Search, CheckCircle2, AlertCircle, ChevronDown, Sparkles, ArrowRight, Plus, Check, Info} from "lucide-react";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import Card from "../components/Card";
import Avatar from "../components/Avatar";
import { getCourtImage } from "../utils/courtImages";
import MatchPreviewModal from "../components/MatchPreviewModal";
import PadelCourtSeats from "../components/PadelCourtSeats";
import RequestConfirmModal from "../components/RequestConfirmModal";

const HERO_IMAGE =
    "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg";

function RequestMatchPage() {
    const [courts, setCourts] = useState([]);
    const [courtId, setCourtId] = useState('');
    const [date, setDate] = useState('');
    const [hour, setHour] = useState('');
    const [minute, setMinute] = useState('00');
    const [playersNeeded, setPlayersNeeded] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [duration, setDuration] = useState('60');
    const [isFriendlyMatchRequest, setIsFriendlyMatchRequest] = useState(null);
    const [teammates, setTeammates] = useState([]); // [{id, fullName}]
    const [teammateGuestName, setTeammateGuestName] = useState('');
    const [teammateQuery, setTeammateQuery] = useState('');
    const [teammateResults, setTeammateResults] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [dismissedKey, setDismissedKey] = useState(null);
    const suggestionsRef = useRef(null);
    const [showPlayersInfo, setShowPlayersInfo] = useState(false);
    const errorRef = useRef(null);
    const [joiningId, setJoiningId] = useState(null);
    const [previewMatch, setPreviewMatch] = useState(null);
    const [joinError, setJoinError] = useState('');
    const [joinParty, setJoinParty] = useState([]);
    const [joinGuestName, setJoinGuestName] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);
    const [mobileStep, setMobileStep] = useState(1);
    const stepsRef = useRef(null);
    
    const navigate = useNavigate();
    const prefill = useLocation().state?.prefill;

    useEffect(() => {
        if (!prefill || courts.length === 0) return;
        const court = courts.find((c) => String(c.id) === String(prefill.courtId));
        if (!court) return;

        const flexible = court.type !== 'TENNIS' && court.type !== 'PADEL';
        const friendly = flexible ? true : (prefill.isFriendly ?? null);

        setCourtId(String(court.id));
        setIsFriendlyMatchRequest(friendly);
        if (prefill.duration) setDuration(String(prefill.duration));

        // Ίδια όρια με τη φόρμα: Τένις 0, ανταγωνιστικό Padel 1 (μόνο εγγεγραμμένοι), φιλικό Padel 2
        const max = court.type === 'TENNIS' ? 0 : court.type === 'PADEL' ? (friendly ? 2 : 1) : 10;
        const mates = (prefill.teammates ?? [])
            .filter((t) => friendly || t.type === 'registered')
            .slice(0, max);
        setTeammates(mates);
    }, [prefill, courts]);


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
    const suggestionKey = courtId && date && hour && isFriendlyMatchRequest !== null
        ? `${courtId}-${date}-${hour}-${minute}-${teammates.length}-${isFriendlyMatchRequest}`
        : null;

    useEffect(() => {
        if (!courtId || !date || !hour || isFriendlyMatchRequest === null) {
            setSuggestions([]);
            return;
        }
        const requestedTime = new Date(`${date}T${hour}:${minute}:00`).toISOString();

        const timeout = setTimeout(() => {
            apiClient
                .get('/matches/open/suggestions', {
                    params: {
                        courtId,
                        requestedTime,
                        teammateCount: teammates.length,
                        isFriendly: isFriendlyMatchRequest,
                    },
                })
                .then((res) => setSuggestions(res.data))
                .catch(() => setSuggestions([]));
        }, 500);

        return () => clearTimeout(timeout);
    }, [courtId, date, hour, minute, teammates, isFriendlyMatchRequest]);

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


    //Scroll στο μήνυμα σφάλματος, ώστε να το δει ο χρήστης και όταν είναι στο κουμπί κάτω
    useEffect(() => {
        if (error && errorRef.current) {
            errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
    }, [error]);

    // Βρίσκουμε το επιλεγμένο γήπεδο για να ξέρουμε τι τύπος είναι
    const selectedCourt = courts.find((c) => String(c.id) === courtId);
    const isFlexibleCourtType =
        selectedCourt && selectedCourt.type !== 'TENNIS' && selectedCourt.type !== 'PADEL';

    // Καθορίζουμε ποιες επιλογές playersNeeded επιτρέπονται
    const getPlayerOptions = () => {
        if (!selectedCourt) return ['1', '2', '3'];
        if (selectedCourt.type === 'TENNIS') return ['1'];
        if (selectedCourt.type === 'PADEL') {
            const left = 3 - teammates.length
            // Ανταγωνιστικό: 2 ή 3 παίκτες. Με συμπαίκτη μένει μόνο το 2 (αλλιώς θα ξεπερνούσαμε τους 4)
            if (isFriendlyMatchRequest === false) return teammates.length === 0 ? ['2', '3'] : ['2']
            // Φιλικό: όσους θες, αλλά ποτέ πάνω από τις θέσεις που μένουν
            return Array.from({ length: Math.max(left, 1) }, (_, i) => String(i + 1))
        }
        // Ελεύθερος τύπος (5x5) μέχρι 4 ή ολόκληρη αντίπαλη ομάδα για φιλικό
        return ['1', '2', '3', '4', 'team']
    };
    
    const playerOptions = getPlayerOptions();
    
    useEffect(() => {
        if (playersNeeded && playersNeeded !== 'team' && !playerOptions.includes(playersNeeded)) {
            setPlayersNeeded(playerOptions[playerOptions.length - 1] ?? '');
        }
    }, [teammates.length, selectedCourt, isFriendlyMatchRequest]);

    // Μόνο στο ανταγωνιστικό PADEL περιοριζόμαστε σε 1 (ο σταθερός σου συμπαίκτης).
    // Σε φιλικό επιτρέπουμε πολλαπλούς, μέχρι ένα λογικό όριο.
    const maxTeammates =
        selectedCourt?.type === 'TENNIS' ? 0
        : selectedCourt?.type === 'PADEL' ? (isFriendlyMatchRequest ? 2 : 1)
        : 10;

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

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!courtId || !date || !hour) {
            setError('Συμπλήρωσε όλα τα πεδία για να συνεχίσεις.');
            return;
        }
        if (isFriendlyMatchRequest === null) { setError('Διάλεξε τύπο ματς.'); return; }
        if (!playersNeeded) { setError('Διάλεξε πόσους παίκτες χρειάζεσαι.'); return; }

        if (isCompetitivePadel && playersNeeded === '2' && teammates.length === 0) {
            setError('Στο ανταγωνιστικό πρέπει να είναι όλοι εγγεγραμμένοι παίκτες. Διάλεξε συμπαίκτη ή ζήτησε 3 παίκτες για ανοιχτό αίτημα.');
            return;
        }

        setShowConfirm(true);
    };

    const sendRequest = async () => {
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
            setShowConfirm(false);
            setSuccess('Το αίτημά σου δημιουργήθηκε! Οι άλλοι παίκτες θα το δουν στο "Ζήτησε Ματς".');
            setTimeout(() => {
                navigate(`/matches/open?highlight=${res.data.id}`);
            }, 1000);
        } catch (err) {
            setShowConfirm(false);
            setError(err.response?.data?.message || 'Κάτι πήγε στραβά κατά την αποστολή του αιτήματος.');
        } finally {
            setIsSubmitting(false);
        }
    };


    const getMatchFit = (m, party = teammates) => {
        const teamSize = m.court?.type === 'TENNIS' ? 1 : m.court?.type === 'PADEL' ? 2 : null;
        const partySize = 1 + party.length;
        const isTeamMatch = !m.isFriendlyMatchRequest && teamSize !== null;
        const openSpots = m.playersNeeded + 1 - (m.participants.length + 1);
        const teamFree = isTeamMatch
            ? teamSize - m.participants.filter((p) => p.team !== 1).length
            : openSpots;
        const capacity = Math.min(teamFree, openSpots);
        const guestBlocked = !m.isFriendlyMatchRequest && party.some((t) => t.type === 'guest');
        return {
            teamSize, partySize, isTeamMatch, openSpots, guestBlocked,
            allowGuests: !!m.isFriendlyMatchRequest,
            maxTeammates: Math.max(capacity - 1, 0),
            canJoin: capacity >= partySize && !guestBlocked,
        };
    };

    const openPreview = (m) => {
        setJoinError('');
        setJoinParty(teammates);          // ξεκινά με όσους έχεις ήδη στη φόρμα
        setJoinGuestName('');
        setTeammateQuery('');
        setTeammateResults([]);
        setPreviewMatch(m);
    };

    const closePreview = () => {
        setPreviewMatch(null);
        setTeammateQuery('');
        setTeammateResults([]);
    };

    const addJoinTeammate = (user, limit) => {
        if (joinParty.length >= limit) return;
        if (joinParty.some((t) => t.type === 'registered' && t.id === user.id)) return;
        setJoinParty((prev) => [...prev, { type: 'registered', id: user.id, fullName: user.fullName }]);
        setTeammateQuery('');
        setTeammateResults([]);
    };

    const addJoinGuest = (limit) => {
        if (!joinGuestName.trim() || joinParty.length >= limit) return;
        setJoinParty((prev) => [...prev, { type: 'guest', name: joinGuestName.trim() }]);
        setJoinGuestName('');
    };

    const removeJoinTeammate = (index) => {
        setJoinParty((prev) => prev.filter((_, i) => i !== index));
    };

    const handleJoinWithTeammates = async (m) => {
        setJoinError('');
        setJoiningId(m.id);
        const { isTeamMatch } = getMatchFit(m, joinParty);
        try {
            await apiClient.post(`/matches/open/${m.id}/join`, {
                ...(isTeamMatch ? { team: 2 } : {}),
                teammateIds: joinParty.filter((t) => t.type === 'registered').map((t) => t.id),
                teammateGuestNames: joinParty.filter((t) => t.type === 'guest').map((t) => t.name),
            });
            navigate('/my-bookings');
        } catch (err) {
            setJoinError(err.response?.data?.message || 'Σφάλμα κατά τη συμμετοχή');
        } finally {
            setJoiningId(null);
        }
    };

    const durationLabel = durations.find((d) => d.value === duration)?.label
    const summaryDate = date
        ? new Date(`${date}T00:00:00`).toLocaleDateString('el-GR', { weekday: 'short', day: 'numeric', month: 'short' })
        : null
    
    const summaryTime = hour ? `${hour}:${minute}` : null
    
    const summaryPlayers = !playersNeeded
        ? 'δεν έχεις επιλέξει'
        : playersNeeded === 'team'
            ? 'Αντίπαλη ομάδα'
            : `${playersNeeded} ${playersNeeded === '1' ? 'παίκτης' : 'παίκτες'}`

    const summaryEnd = hour
        ? new Date(new Date(`2000-01-01T${hour}:${minute}:00`).getTime() + parseInt(duration) * 60000)
            .toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
        : null
    
    const user = JSON.parse(localStorage.getItem('user'))
    const neededCount = parseInt(playersNeeded) || 0

    const toInputDate = (d) => {
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${d.getFullYear()}-${m}-${day}`
    }

    const quickDates = Array.from({ length: 3 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() + i)
        let label
        if (i === 0) label = 'Σήμερα'
        else if (i === 1) label = 'Αύριο'
        else {
            const weekday = d.toLocaleDateString('el-GR', { weekday: 'short' })
            const dd = String(d.getDate()).padStart(2, '0')
            const mm = String(d.getMonth() + 1).padStart(2, '0')
            label = `${weekday} ${dd}/${mm}`
        }
        return { value: toInputDate(d), label }
    })

    const step1Done = !!(courtId && date && hour)
    const step2Done = !!(selectedCourt && isFriendlyMatchRequest !== null && playersNeeded)

    const goToStep = (n) => {
        if (n === 2 && !step1Done) {
            setError('Διάλεξε γήπεδο, ημερομηνία και ώρα για να συνεχίσεις.')
            return
        }
        setError('')
        setMobileStep(n)
        stepsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    const dateObj = date ? new Date(`${date}T00:00:00`) : null
    const sWeekday = dateObj?.toLocaleDateString('el-GR', { weekday: 'short' })
    const sDay = dateObj?.getDate()
    const sMonth = dateObj?.toLocaleDateString('el-GR', { month: 'short' })

    const missing = [
        !courtId && 'γήπεδο',
        !date && 'ημερομηνία',
        !hour && 'ώρα',
        selectedCourt && isFriendlyMatchRequest === null && 'τύπο ματς',
        selectedCourt && isFriendlyMatchRequest !== null && !playersNeeded && 'παίκτες',
    ].filter(Boolean)

    const splitBy = selectedCourt?.type === 'PADEL' ? 4 : selectedCourt?.type === 'TENNIS' ? 2 : null
    const totalCost = selectedCourt?.pricePerHour != null
        ? selectedCourt.pricePerHour * (parseInt(duration) / 60)
        : null
    const costPerPlayer = totalCost !== null && splitBy ? totalCost / splitBy : null
    const formatEuro = (n) => `${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}€`
    
    const canSubmit = missing.length === 0
        
    const isCompetitivePadel = selectedCourt?.type === 'PADEL' && isFriendlyMatchRequest===false

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Ζήτησε Ματς"
                subtitle="Βρες αντιπάλους ή συμπαίκτες για το επόμενό σου ματς"
                image={HERO_IMAGE}
                compact
                backTo="/dashboard"
            />

            <div className="px-2 pb-12 pt-0 sm:p-6 md:p-8 -mt-2 sm:-mt-4 md:-mt-6 relative">
                <div className="mx-auto w-full max-w-5xl">
                    
                    {/*Τελιτσες Πλοηγησης*/}
                    <div ref={stepsRef} className="mt-3 flex scroll-mt-2 flex-col items-center lg:hidden">
                        <div className="flex items-center">
                            {[1, 2].map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => goToStep(n)}
                                    aria-label={`Βήμα ${n}`}
                                    aria-current={mobileStep === n ? 'step' : undefined}
                                    className="cursor-pointer p-1.5"
                                >
                                    <span className={`block h-2 rounded-full transition-all duration-300 ${
                                        mobileStep === n ? 'w-8 bg-brand-accent' : 'w-2 bg-zinc-600'
                                    }`} />
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-slate-300">
                            Βήμα {mobileStep} από 2 · {mobileStep === 1 ? 'Πότε και πού' : 'Ποιοι παίζουν'}
                        </p>
                    </div>

                    {success && (
                        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-800/60 bg-emerald-950/60 p-3 text-sm text-emerald-300">
                            <CheckCircle2 size={18} className="shrink-0" />
                            {success}
                        </div>
                    )}
                    {error && (
                        <div ref={errorRef} className="mb-4 mt-3 flex items-center gap-2 rounded-xl border border-red-900/60 bg-red-950/60 p-3 text-sm text-red-300">
                            <AlertCircle size={18} className="shrink-0" />
                            {error}
                        </div>
                    )}


                    <Card
                        as="form"
                        hover={false}
                        onSubmit={handleSubmit}
                        className="overflow-visible p-2 mt-4 sm:p-5 md:p-6"
                    >
                        {/* Λεπτή πράσινη γραμμή στην κορυφή */}
                        <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-0.5 bg-gradient-to-r from-transparent via-brand-accent/60 to-transparent" />

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">

                            {/* ΑΡΙΣΤΕΡΑ: Πότε και πού */}
                            <div className={`${mobileStep === 1 ? 'flex' : 'hidden'} flex-col gap-5 rounded-xl border border-zinc-800 bg-black/25 p-3 sm:gap-6 sm:p-5 lg:flex`}>
                                <div className="flex items-center gap-3">
                                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ring-1 transition-colors ${
                                        step1Done ? 'bg-brand-accent text-black ring-brand-accent' : 'bg-brand-accent/15 text-brand-accent ring-brand-accent/40'
                                    }`}>
                                        {step1Done ? <Check size={14} strokeWidth={3} /> : 1}
                                    </span>
                                    <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Πότε και πού</h3>
                                </div>

                                {/* Γήπεδο */}
                                <div>
                                    <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                        <MapPin size={16} className="text-slate-400" />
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
                                                setIsFriendlyMatchRequest(flexible ? true : null);
                                                setPlayersNeeded('');
                                                setTeammates([]);
                                            }}
                                            className={`w-full appearance-none cursor-pointer rounded-xl border bg-black/40 [color-scheme:dark] [&>option]:bg-zinc-800 [&>option]:text-white p-3 text-white outline-none transition-colors focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 ${courtId ? 'border-brand-accent/50' : 'border-zinc-700'}`}
                                            required
                                        >
                                            <option value="">Επίλεξε γήπεδο</option>
                                            {courts.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name} ({c.type})
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown size={16} className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400" />
                                    </div>
                                </div>


                                {/* Ημερομηνία & Ώρα */}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                            <Calendar size={16} className="text-slate-400" />
                                            Ημερομηνία
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="date"
                                                value={date}
                                                onChange={(e) => setDate(e.target.value)}
                                                min={new Date().toISOString().split('T')[0]}
                                                className={`w-full appearance-none rounded-xl border bg-black/40 p-3 text-white outline-none transition-colors [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-full focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 ${date ? 'border-brand-accent/50' : 'border-zinc-700'}`}
                                                required
                                            />
                                            <CalendarArrowDown size={16} className="pointer-events-none absolute inset-y-0 right-3 my-auto text-brand-accent" />
                                        </div>
                                        {/* Γρήγορες ημερομηνίες */}
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {quickDates.map((q) => (
                                                <button
                                                    key={q.value}
                                                    type="button"
                                                    onClick={() => setDate(date === q.value ? '' : q.value)}
                                                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                                                        date === q.value
                                                            ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
                                                            : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                    }`}
                                                >
                                                    {q.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                            <Clock size={16} className="text-slate-400" />
                                            Ώρα
                                        </label>
                                        <div className="flex gap-2">
                                            <div className="relative w-full">
                                                <select
                                                    value={hour}
                                                    onChange={(e) => setHour(e.target.value)}
                                                    className={`w-full appearance-none cursor-pointer rounded-xl border bg-black/40 [color-scheme:dark] [&>option]:bg-zinc-800 [&>option]:text-white p-3 text-white outline-none transition-colors focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 ${hour ? 'border-brand-accent/50' : 'border-zinc-700'}`}
                                                    required
                                                >
                                                    <option value="">--</option>
                                                    {hours.map((h) => (
                                                        <option key={h} value={h}>{h}</option>
                                                    ))}
                                                </select>
                                                <ChevronDown size={16} className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400" />
                                            </div>
                                            <div className="relative w-20">
                                                <select
                                                    value={minute}
                                                    onChange={(e) => setMinute(e.target.value)}
                                                    className="w-20 appearance-none cursor-pointer rounded-xl border border-zinc-700 bg-black/40 [color-scheme:dark] [&>option]:bg-zinc-800 [&>option]:text-white p-3 text-white outline-none transition-colors focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
                                                >
                                                    {minutes.map((m) => (
                                                        <option key={m} value={m}>{m}</option>
                                                    ))}
                                                </select>
                                                <ChevronDown size={16} className="pointer-events-none absolute inset-y-0 right-3 my-auto text-slate-400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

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
                                                        ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
                                                        : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                }`}
                                            >
                                                {d.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {/* Φωτογραφία γηπέδου: γεμίζει τον χώρο που περισσεύει */}
                                <div className={`relative min-h-[180px] flex-1 overflow-hidden rounded-xl border border-zinc-800 ${selectedCourt ? '' : 'hidden lg:block'}`}>
                                    {selectedCourt ? (
                                        <>
                                            <img
                                                key={selectedCourt.id}
                                                src={getCourtImage(selectedCourt)}
                                                alt={selectedCourt.name}
                                                className="absolute inset-0 h-full w-full object-cover"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-10">
                                                <p className="text-base font-semibold text-white">{selectedCourt.name}</p>
                                                <p className="text-xs text-brand-accent">{selectedCourt.type}</p>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 border-dashed bg-black/20 text-center">
                                            <MapPin size={22} className="text-zinc-600" />
                                            <p className="text-sm text-slate-600">Διάλεξε γήπεδο για να δεις φωτογραφία</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* ΔΕΞΙΑ: Ποιοι παίζουν */}
                            <div className={`${mobileStep === 2 ? 'block' : 'hidden'} space-y-5 rounded-xl border border-zinc-800 bg-black/25 p-3 sm:space-y-6 sm:p-5 lg:block`}>
                                <div className="flex items-center gap-3">
                                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ring-1 transition-colors ${
                                        step2Done ? 'bg-brand-accent text-black ring-brand-accent' : 'bg-brand-accent/15 text-brand-accent ring-brand-accent/40'
                                    }`}>
                                        {step2Done ? <Check size={14} strokeWidth={3} /> : 2}
                                    </span>
                                    <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Ποιοι παίζουν</h3>
                                </div>

                                {/* Τύπος ματς: μόνο για TENNIS/PADEL */}
                                {selectedCourt && !isFlexibleCourtType && (
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-300">Τύπος Ματς</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsFriendlyMatchRequest(false);
                                                    setPlayersNeeded('');
                                                    setTeammates([]);
                                                }}
                                                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-3 text-center transition-colors ${
                                                    isFriendlyMatchRequest === false
                                                        ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
                                                        : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                }`}
                                            >
                                                <span className="flex items-center gap-1.5 text-sm font-semibold">
                                                    <Swords size={16} className="shrink-0" />
                                                    Ανταγωνιστικό
                                                </span>
                                                <span className={`text-[11px] font-normal ${isFriendlyMatchRequest === false ? 'text-brand-accent/70' : 'text-slate-500'}`}>
                                                    Μετράει στο rating
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsFriendlyMatchRequest(true);
                                                    setPlayersNeeded('');
                                                    setTeammates([]);
                                                }}
                                                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-3 text-center transition-colors ${
                                                    isFriendlyMatchRequest
                                                        ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
                                                        : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                                }`}
                                            >
                                                <span className="flex items-center gap-1.5 text-sm font-semibold">
                                                    <Handshake size={16} className="shrink-0" />
                                                    Φιλικό
                                                </span>
                                                <span className={`text-[11px] font-normal ${isFriendlyMatchRequest ? 'text-brand-accent/70' : 'text-slate-500'}`}>
                                                    Χωρίς επίδραση στο rating
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                )}


                                {/* Ελεύθερος τύπος γηπέδου σε φιλικό */}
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
                                <div className={selectedCourt && isFriendlyMatchRequest !== null ? '' : 'hidden'}>
                                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                        <Users size={16} className="text-slate-400" />
                                        {isCompetitivePadel ? 'Θέσεις που ψάχνεις' : 'Πόσους παίκτες χρειάζεσαι;'}
                                        {isCompetitivePadel && (
                                            <button
                                                type="button"
                                                onClick={() => setShowPlayersInfo((v) => !v)}
                                                aria-label="Πώς λειτουργεί"
                                                className={`cursor-pointer transition-colors ${showPlayersInfo ? 'text-brand-accent' : 'text-slate-200 hover:text-brand-accent'}`}
                                            >
                                                <Info size={18} />
                                            </button>
                                        )}
                                    </div>

                                    {isCompetitivePadel && showPlayersInfo && (
                                        <div className="mb-3 space-y-1.5 rounded-xl border border-brand-accent/30 bg-brand-accent/10 p-3 text-xs leading-relaxed text-slate-300">
                                            <p>Στο ανταγωνιστικό παίζουν μόνο εγγεγραμμένοι παίκτες, ώστε το ματς να μετράει στο rating. Έχεις δύο επιλογές:</p>
                                            <p><span className="font-semibold text-brand-accent">3 παίκτες:</span> ψάχνεις όλους τους υπόλοιπους από ανοιχτό αίτημα.</p>
                                            <p><span className="font-semibold text-brand-accent">2 παίκτες:</span> έρχεσαι με συμπαίκτη και ψάχνεις δύο αντιπάλους.</p>
                                        </div>
                                    )}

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
                                                            ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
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
                                                    ? 'bg-brand-accent/15 text-brand-accent ring-1 ring-brand-accent'
                                                    : 'bg-zinc-800 text-slate-300 hover:bg-zinc-700'
                                            }`}
                                        >
                                            Βρες μου αντίπαλη ομάδα
                                        </button>
                                    )}

                                    {/* Ζωντανή υπόδειξη, μόνο στο ανταγωνιστικό padel */}
                                    {isCompetitivePadel && (
                                        playersNeeded === '2' && teammates.length === 0 ? (
                                            <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-400">
                                                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                                Με 2 παίκτες χρειάζεσαι συμπαίκτη. Πρόσθεσέ τον παρακάτω ή ζήτησε 3.
                                            </p>
                                        ) : (
                                            <p className="mt-2 text-xs text-slate-500">
                                                {playersNeeded === '3'
                                                    ? 'Εσύ + 3 εγγεγραμμένοι παίκτες από ανοιχτό αίτημα.'
                                                    : 'Εσύ + ο συμπαίκτης σου + 2 εγγεγραμμένοι αντίπαλοι.'}
                                            </p>
                                        )
                                    )}
                                </div>

                                {/* Συμπαίκτες */}
                                {selectedCourt && isFriendlyMatchRequest !== null && playersNeeded && maxTeammates > 0 && (isFriendlyMatchRequest || selectedCourt.type === 'PADEL') && (
                                    <div>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                                            <UserPlus size={16} className="text-slate-400" />
                                            {isFriendlyMatchRequest ? 'Παίκτες που φέρνεις μαζί σου' : 'Ο συμπαίκτης σου'}{' '}
                                            <span className="text-slate-500">(προαιρετικό)</span>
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
                                                    <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" />
                                                    <input
                                                        type="text"
                                                        value={teammateQuery}
                                                        onChange={(e) => setTeammateQuery(e.target.value)}
                                                        placeholder="Αναζήτησε εγγεγραμμένο συμπαίκτη..."
                                                        className="w-full rounded-xl border border-zinc-700 bg-black/40 p-3 pl-9 text-white outline-none transition-colors focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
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

                                                {isFriendlyMatchRequest && (
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            value={teammateGuestName}
                                                            onChange={(e) => setTeammateGuestName(e.target.value)}
                                                            placeholder="Ή φίλο χωρίς λογαριασμό..."
                                                            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-black/40 p-3 text-white outline-none transition-colors focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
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

                                {/* Σύνοψη - εισιτήριο */}
                                <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-[#111113]">
                                    {/* Πράσινη γραμμή στην κορυφή, όπως στην κάρτα */}
                                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-0.5 bg-gradient-to-r from-transparent via-brand-accent/40 to-transparent" />

                                    <div className="p-3 sm:p-4">
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-200">Σύνοψη αιτήματος</p>
                                        <div className="flex items-stretch gap-4">
                                            <div className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-lg py-2 text-center ring-1 ${
                                                dateObj ? 'bg-brand-accent/10 ring-brand-accent/30' : 'bg-black/20 ring-zinc-800'
                                            }`}>
                                                {dateObj ? (
                                                    <>
                                                        <span className="text-[10px] font-semibold uppercase text-brand-accent">{sWeekday}</span>
                                                        <span className="text-2xl font-bold leading-none text-white">{sDay}</span>
                                                        <span className="text-[10px] uppercase text-slate-400">{sMonth}</span>
                                                    </>
                                                ) : (
                                                    <Calendar size={20} className="text-zinc-600" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-2 text-sm">
                                                <div className="flex items-center gap-2.5">
                                                    <MapPin size={15} className="shrink-0 text-brand-accent" />
                                                    <span className={selectedCourt ? 'text-white' : 'text-slate-600'}>
                                                        {selectedCourt ? selectedCourt.name : 'Δεν έχεις επιλέξει γήπεδο'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2.5">
                                                    <Clock size={15} className="shrink-0 text-brand-accent" />
                                                    <span className={summaryTime ? 'text-white' : 'text-slate-600'}>
                                                        {summaryTime ? `${summaryTime} - ${summaryEnd} · ${durationLabel}` : 'Δεν έχεις επιλέξει ώρα'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2.5">
                                                    <Users size={15} className="shrink-0 text-brand-accent" />
                                                    <span className={playersNeeded ? 'text-white' : 'text-slate-600'}>
                                                        {playersNeeded ? `Χρειάζεσαι: ${summaryPlayers}` : 'Δεν έχεις επιλέξει θέσεις'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Διακεκομμένη γραμμή με εγκοπές */}
                                    <div className="relative border-t border-dashed border-zinc-500">
                                        <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border bg-brand-accent bg-[#0f0f11]" />
                                        <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border bg-brand-accent bg-[#0f0f11]" />
                                    </div>

                                    <div className="flex items-start justify-between gap-3 p-3 sm:p-4">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-nowrap items-start gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible sm:gap-2.5">
                                                <div className="flex shrink-0 flex-col items-center gap-1">
                                                    <Avatar name={user.fullName} avatarUrl={user.avatarUrl} size="w-9 h-9 sm:w-10 sm:h-10" textSize="text-xs" />
                                                    <span className="text-[11px] text-slate-300">Εσύ</span>
                                                </div>

                                                {teammates.map((t, i) => {
                                                    const name = t.type === 'registered' ? t.fullName : t.name
                                                    return (
                                                        <div key={i} className="flex shrink-0 flex-col items-center gap-1">
                                                            <Avatar name={name} avatarUrl={null} size="w-9 h-9 sm:w-10 sm:h-10" textSize="text-xs" />
                                                            <span className="max-w-[48px] truncate text-[11px] text-slate-300">{name?.split(' ')[0]}</span>
                                                        </div>
                                                    )
                                                })}

                                                {Array.from({ length: neededCount }).map((_, i) => (
                                                    <div key={`need-${i}`} className="flex shrink-0 flex-col items-center gap-1">
                                                        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed border-brand-accent/60 text-brand-accent sm:h-10 sm:w-10">
                                                            <Plus size={14} />
                                                        </div>
                                                        <span className="text-[10px] text-slate-500 sm:text-[11px]">Ελεύθερη</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {playersNeeded === 'team' && (
                                                <p className="mt-2 text-xs text-brand-accent">+ αντίπαλη ομάδα</p>
                                            )}
                                        </div>

                                        <div className="shrink-0 text-right">
                                            {costPerPlayer !== null ? (
                                                <>
                                                    <p className="text-base font-semibold text-white">{formatEuro(costPerPlayer)}</p>
                                                    <p className="text-[10px] text-slate-500">ανά παίκτη</p>
                                                </>
                                            ) : totalCost !== null ? (
                                                <>
                                                    <p className="text-base font-semibold text-white">{formatEuro(totalCost)}</p>
                                                    <p className="text-[10px] text-slate-500">σύνολο γηπέδου</p>
                                                </>
                                            ) : (
                                                <p className="text-xs text-slate-600">Κόστος: -</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Κάτω, σε όλο το πλάτος */}
                        <div className="mt-4 space-y-4 sm:mt-5">
                            {suggestions.length > 0 && suggestionKey !== dismissedKey && (
                                <div ref={suggestionsRef} className={`relative ${mobileStep === 1 ? 'hidden lg:block' : ''}`}>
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
                                                <p className="mt-1 text-xs text-slate-400">
                                                    {teammates.length > 0
                                                        ? `Θα μπεις μαζί με: ${teammates.map((t) => (t.type === 'registered' ? t.fullName : t.name)).join(', ')}.`
                                                        : 'Μπορείς να μπεις και με συμπαίκτη: άνοιξε ένα ματς και πρόσθεσέ τον εκεί.'}
                                                </p>
                                                <div className="mt-2 space-y-2">
                                                    {suggestions.slice(0, 3).map((m) => {
                                                        const fit = getMatchFit(m);
                                                        return (
                                                            <div
                                                                key={m.id}
                                                                className="flex flex-col gap-2 rounded-lg bg-black/20 p-2.5 sm:flex-row sm:items-center sm:justify-between"
                                                            >
                                                                <div className="text-xs text-slate-300">
                                                                    <span className="font-medium text-white">{m.court.name}</span>
                                                                    {' · '}
                                                                    {new Date(m.requestedTime).toLocaleString('el-GR', {
                                                                        weekday: 'short', day: 'numeric', month: 'short',
                                                                        hour: '2-digit', minute: '2-digit', hour12: false,
                                                                    })}
                                                                    {' · '}
                                                                    {fit.openSpots} {fit.openSpots === 1 ? 'θέση' : 'θέσεις'} ελεύθερες
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openPreview(m)}
                                                                    className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-brand-accent px-3 py-1.5 text-xs font-semibold text-black hover:bg-brand-accent-hover sm:w-auto"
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
    
                            {mobileStep === 1 && (
                                <button
                                    type="button"
                                    onClick={() => goToStep(2)}
                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand-accent to-lime-500 p-3 font-semibold text-black shadow-lg shadow-brand-accent/25 lg:hidden"
                                >
                                    Συνέχεια <ArrowRight size={18} />
                                </button>
                            )}
                            {mobileStep === 2 && (
                                <button
                                    type="button"
                                    onClick={() => goToStep(1)}
                                    className="w-full cursor-pointer text-center text-sm text-slate-400 hover:text-white lg:hidden"
                                >
                                    Πίσω στο «Πότε και πού»
                                </button>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={`${mobileStep === 1 ? 'hidden lg:flex' : 'flex'} w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand-accent to-lime-500 p-3 font-semibold text-black shadow-lg shadow-brand-accent/25 transition-all hover:shadow-xl hover:shadow-brand-accent/40 disabled:cursor-not-allowed disabled:opacity-60 ${canSubmit ? '' : 'opacity-50 saturate-50'}`}
                            >
                                <Swords size={18} />
                                {isSubmitting ? 'Αποστολή...' : 'Προεπισκόπηση Αιτήματος'}
                            </button>

                            {!canSubmit && (
                                <p className={`${mobileStep === 1 ? 'hidden lg:block' : ''} text-center text-xs text-slate-500`}>Λείπει: {missing.join(', ')}</p>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
            
            <RequestConfirmModal
                open={showConfirm}
                onClose={() => setShowConfirm(false)}
                onConfirm={sendRequest}
                submitting={isSubmitting}
                court={selectedCourt}
                dateLabel={dateObj ? `${sWeekday} ${sDay} ${sMonth}` : ''}
                timeLabel={summaryTime ? `${summaryTime} - ${summaryEnd}` : ''}
                durationLabel={durationLabel}
                isFriendly={!!isFriendlyMatchRequest}
                isCompetitivePadel={isCompetitivePadel}
                user={user}
                teammates={teammates}
                neededCount={neededCount}
                playersNeeded={playersNeeded}
                costLabel={
                    costPerPlayer !== null ? `${formatEuro(costPerPlayer)} ανά παίκτη`
                    : totalCost !== null ? `${formatEuro(totalCost)} σύνολο γηπέδου`
                    : null
                }
            />

            {previewMatch && (() => {
                const fit = getMatchFit(previewMatch, joinParty);
                return (
                    <MatchPreviewModal
                        match={previewMatch}
                        fit={fit}
                        teammates={joinParty}
                        joining={joiningId === previewMatch.id}
                        error={joinError}
                        teammateQuery={teammateQuery}
                        onTeammateQueryChange={setTeammateQuery}
                        teammateResults={teammateResults}
                        onAddTeammate={(u) => addJoinTeammate(u, fit.maxTeammates)}
                        onRemoveTeammate={removeJoinTeammate}
                        guestName={joinGuestName}
                        onGuestNameChange={setJoinGuestName}
                        onAddGuest={() => addJoinGuest(fit.maxTeammates)}
                        onJoin={() => handleJoinWithTeammates(previewMatch)}
                        onOpenPage={() => navigate(`/matches/open?highlight=${previewMatch.id}`)}
                        onClose={closePreview}
                    />
                );
            })()}
        </div>
    );
}

export default RequestMatchPage;