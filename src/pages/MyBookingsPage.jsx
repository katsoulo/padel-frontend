import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import {
    Trash2, ChevronRight, Clock, Users, LogOut, X, CalendarX2, CalendarPlus,
    MapPin, Share2, RefreshCw, TrendingUp, TrendingDown, Hourglass, Plus, Check,
} from "lucide-react";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import TopGlowLine from "../components/TopGlowLine";
import Avatar from "../components/Avatar";
import MatchTypeBadge from "../components/MatchTypeBadge";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";


const BOOK_COURT_PATH = "/courts"; // η σελίδα που κλείνεις γήπεδο
const CLUB_MAP_URL = "https://www.google.com/maps/search/?api=1&query=elev8+Padel+Club"; 

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

// Πόσες ημερολογιακές μέρες μακριά είναι η ημερομηνία (0 = σήμερα, 1 = αύριο)
const dayDiff = (iso) => Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86400000)

const fmtTime = (iso) =>
    new Date(iso).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

const upcomingGroupLabel = (iso) => {
    const d = dayDiff(iso)
    if (d <= 0) return 'Σήμερα'
    if (d === 1) return 'Αύριο'
    if (d <= 7) return 'Αυτή την εβδομάδα'
    return 'Αργότερα'
}

const monthGroupLabel = (iso) =>
    new Date(iso).toLocaleDateString('el-GR', { month: 'long', year: 'numeric' })

// Ομαδοποιεί μια ήδη ταξινομημένη λίστα σε διαδοχικές ομάδες
const groupItems = (items, labelFn) => {
    const groups = []
    items.forEach((item) => {
        const label = labelFn(item.startTime)
        const last = groups[groups.length - 1]
        if (last && last.label === label) last.items.push(item)
        else groups.push({ label, items: [item] })
    })
    return groups
}

const getEnd = (item) =>
    item.endTime ? new Date(item.endTime) : new Date(new Date(item.startTime).getTime() + 90 * 60000)

const getCountdown = (item) => {
    const now = new Date()
    const start = new Date(item.startTime)
    const end = getEnd(item)
    if (now >= end) return null
    if (now >= start) return { label: 'Σε εξέλιξη', tone: 'accent' }

    const mins = Math.round((start - now) / 60000)
    if (mins < 60) return { label: `Ξεκινά σε ${mins} ${mins === 1 ? 'λεπτό' : 'λεπτά'}`, tone: 'warn' }

    const days = dayDiff(item.startTime)
    if (days === 0) {
        const hours = Math.floor(mins / 60)
        return { label: `Σε ${hours} ${hours === 1 ? 'ώρα' : 'ώρες'}`, tone: mins < 180 ? 'warn' : 'neutral' }
    }
    if (days === 1) return { label: 'Αύριο', tone: 'neutral' }
    return { label: `Σε ${days} μέρες`, tone: 'neutral' }
}

const TONE = {
    warn: 'bg-yellow-400/15 text-yellow-400',
    accent: 'bg-brand-accent/15 text-brand-accent',
    neutral: 'bg-white/5 text-slate-300',
}

// Παίκτες και ελεύθερες θέσεις. Επιστρέφει null όταν το API δεν στέλνει τα στοιχεία
const getPlayers = (item) => {
    const m = item.raw
    if (m.playersNeeded == null || !Array.isArray(m.participants)) return null
    const people = [
        m.creator,
        ...m.participants.map((p) => p.user ?? (p.guestName ? { fullName: p.guestName, avatarUrl: null } : null)),
    ].filter(Boolean)
    const total = m.playersNeeded + 1
    return { people, total, left: Math.max(total - people.length, 0) }
}

// Προσθήκη στο ημερολόγιο (.ics)
const toIcsDate = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

const downloadIcs = (item) => {
    const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//elev8//booking//EL', 'BEGIN:VEVENT',
        `UID:${item.key}@elev8`,
        `DTSTAMP:${toIcsDate(new Date())}`,
        `DTSTART:${toIcsDate(new Date(item.startTime))}`,
        `DTEND:${toIcsDate(getEnd(item))}`,
        `SUMMARY:Padel - ${item.courtName ?? 'elev8'}`,
        'LOCATION:elev8 Padel Club',
        'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n')
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'elev8-match.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const iconBtn =
    "h-9 w-9 sm:w-auto sm:px-3 sm:gap-2 shrink-0 rounded-lg border border-white/10 bg-zinc-800 text-slate-300 text-sm font-medium hover:text-brand-accent hover:border-brand-accent flex items-center justify-center transition-colors cursor-pointer"

const shareBtn =
    "h-9 px-3 rounded-lg border border-brand-accent bg-brand-accent hover:bg-brand-accent-hover text-black flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"

const dangerBtn =
    "h-9 px-2.5 sm:px-3 shrink-0 rounded-lg border border-white/10 bg-zinc-800 text-slate-300 text-sm font-medium whitespace-nowrap hover:text-red-300 hover:border-red-400/40 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
    
function PlayersRow({ players, isFull, className, big = false }) {
    const avatarSize = big ? 'w-[58px] h-[58px]' : 'w-9 h-9'
    const overlap = big ? '-ml-2' : '-ml-2'

    return (
        <div className={`${big ? 'flex w-full flex-col items-center gap-3' : `items-center gap-3 ${className}`}`}>
            <div className={`flex items-center shrink-0 ${big ? 'w-full justify-center' : ''}`}>
                {players.people.map((p, i) => (
                    <div key={i} className={`${overlap} first:ml-0 rounded-full ring-2 ring-brand-surface`}>
                        <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size={avatarSize} textSize={big ? 'text-base' : 'text-xs'} />
                    </div>
                ))}
                {Array.from({ length: players.left }).map((_, i) => (
                    <div key={`f-${i}`} className={`${overlap} ${avatarSize} rounded-full border-[1.5px] border-dashed border-brand-accent text-brand-accent bg-brand-surface flex items-center justify-center`}>
                        <Plus size={big ? 20 : 14} />
                    </div>
                ))}
            </div>
            {isFull ? (
                <span className={`flex items-center gap-1 text-xs sm:text-base font-medium sm:font-semibold text-emerald-400 ${big ? 'lg:text-sm' : ''}`}>
                    <Check size={big ? 18 : 16} /> Γεμάτο · {players.total}/{players.total}
                </span>
            ) : (
                <span className={`text-xs sm:text-base font-medium sm:font-semibold ${big ? 'lg:text-sm' : ''} ${players.left === 1 ? 'text-yellow-400' : 'text-brand-accent'}`}>
                    Χρειάζονται {players.left} ακόμα
                </span>
            )}
        </div>
    )
}


/* ---------- Κάρτα κράτησης ---------- */

function BookingCard({ item, past, onOpen, onCancel, onLeave, onDelete, onReplay }) {
    const [copied, setCopied] = useState(false)

    const start = new Date(item.startTime)
    const weekday = start.toLocaleDateString('el-GR', { weekday: 'short' }).replace('.', '')
    const month = start.toLocaleDateString('el-GR', { month: 'short' }).replace('.', '')
    const minutes = item.endTime
        ? Math.round((new Date(item.endTime) - start) / 60000)
        : item.raw.durationMinutes

    const countdown = past ? null : getCountdown(item)
    const players = getPlayers(item)
    const isFull = players && players.left === 0
    const rating = item.ratingChange
    const canShare = !past && item.matchRequestId && players && players.left > 0

    const bar = past ? 'bg-slate-500'
        : countdown?.tone === 'warn' ? 'bg-yellow-400'
        : isFull ? 'bg-emerald-400'
        : 'bg-brand-accent'

    const handleShare = async (e) => {
        e.stopPropagation()
        const url = `${window.location.origin}/matches/open?highlight=${item.matchRequestId}`
        try {
            if (navigator.share) {
                await navigator.share({ title: 'Έλα να παίξουμε!', text: 'Μπες στο ματς μας στο elev8', url })
            } else {
                await navigator.clipboard.writeText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            }
        } catch {
            // ο χρήστης έκλεισε το παράθυρο κοινοποίησης
        }
    }

    return (
        <div
            onClick={onOpen}
            className="group relative bg-brand-surface rounded-xl border border-t-0 border-white/5 overflow-hidden cursor-pointer transition-all ring-1 ring-brand-accent/20 hover:border-brand-accent/30 hover:bg-zinc-800/80 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40"
        >
            <TopGlowLine />
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${bar}`} />

            <div className="p-4 pl-5 sm:p-5 sm:pl-6 lg:py-6">
                <ChevronRight size={20} className="absolute right-2 top-1/3 sm:top-1/2 -translate-y-1/2 text-brand-accent animate-nudge-x motion-reduce:animate-none" />
                <div className="flex gap-3 sm:gap-4">
                    {/* Ημερολογιο και Ωρα */}                    
                    <div className={`w-16 sm:w-24 shrink-0 self-stretch rounded-lg overflow-hidden flex flex-col text-center ring-1 ${
                        past ? 'ring-white/10' : 'ring-brand-accent/60'
                    }`}>
                        <div className={`flex-1 flex flex-col items-center justify-center py-1 ${past ? 'bg-white/5' : 'bg-brand-accent'}`}>
                            <span className={`block text-xs sm:text-base font-bold uppercase tracking-wide leading-tight ${past ? 'text-slate-400' : 'text-black/70'}`}>{weekday}</span>
                            <span className={`block text-3xl sm:text-4xl font-semibold leading-none my-0.5 ${past ? 'text-white' : 'text-black'}`}>{start.getDate()}</span>
                            <span className={`block text-xs sm:text-base font-bold uppercase tracking-wide leading-tight ${past ? 'text-slate-400' : 'text-black/70'}`}>{month}</span>
                        </div>
                    </div>

                    <div className="min-w-0 flex-1 lg:flex-none lg:max-w-[50%]">
                        {/* Τίτλος + αντίστροφη μέτρηση / rating */}
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                                <h2 className="text-white text-lg sm:text-xl font-semibold leading-tight">{item.courtName}</h2>
                                {item.isJoined && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium bg-brand-accent/10 text-brand-accent px-2.5 py-0.5 rounded-full border border-brand-accent/20">
                                        <Users size={12} />
                                        Συμμετέχεις
                                    </span>
                                )}
                            </div>

                            {countdown && (
                                <span className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md lg:absolute lg:right-5 lg:top-4 ${TONE[countdown.tone]}`}>
                                    {countdown.tone === 'warn' && <Hourglass size={12} />}
                                    {countdown.label}
                                </span>
                            )}
                            {past && typeof rating === 'number' && rating !== 0 && (
                                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${
                                    rating > 0 ? 'bg-emerald-400/15 text-emerald-400' : 'bg-red-400/15 text-red-400'
                                }`}>
                                    {rating > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                    {rating > 0 ? `+${rating}` : rating} rating
                                </span>
                            )}
                        </div>

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-1 mt-1.5 mb-2">
                            {item.isFriendly !== undefined && (
                                <MatchTypeBadge isFriendly={item.isFriendly} className="text-xs" />
                            )}
                            {item.raw.court?.type && (
                                <span className="hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-700 text-slate-300">
                                    {item.raw.court.type}
                                </span>
                            )}
                        </div>

                        {/* Ώρα */}
                        <div className="flex items-center gap-2 text-slate-300 text-base sm:text-lg">
                            <Clock size={18} className={past ? 'text-slate-400' : 'text-brand-accent'} />
                            <span>
                                <span className="text-white font-semibold">{fmtTime(item.startTime)}</span>
                                {item.endTime && <> – {fmtTime(item.endTime)}</>}
                            </span>
                            {past && <span className="text-slate-500 text-sm font-normal">· Ολοκληρώθηκε</span>}
                        </div>

                        {item.isJoined && item.creatorName && (
                            <p className="text-slate-400 text-sm mt-1">Δημιουργός: {item.creatorName}</p>
                        )}

                        {/* Παίκτες και θέσεις (desktop) */}
                        {players && !past && <PlayersRow players={players} isFull={isFull} className="hidden sm:flex lg:hidden mt-3" />}
                    </div>
                    
                    {/* Παίκτες και θέσεις (μεγάλη οθόνη): στο κενό ανάμεσα στις πληροφορίες και το > */}
                    {players && !past && (
                        <div className="hidden lg:flex flex-1 min-w-0 self-stretch items-center justify-center">
                            <PlayersRow players={players} isFull={isFull} big className="flex flex-col items-center text-center" />
                        </div>
                    )}
                </div>

                {/* Παίκτες και θέσεις (κινητό) */}
                {players && !past && <PlayersRow players={players} isFull={isFull} className="flex sm:hidden flex-wrap justify-center text-center mt-3" />}
                
                {/* Ενέργειες */}
                <div className="mt-3 pt-3 border-t border-white/20 flex items-center gap-1.5">
                    {!past && (
                        <>
                            <button
                                type="button"
                                title="Προσθήκη στο ημερολόγιο"
                                aria-label="Προσθήκη στο ημερολόγιο"
                                onClick={(e) => { e.stopPropagation(); downloadIcs(item) }}
                                className={iconBtn}
                            >
                                <CalendarPlus size={17} />
                                <span className="hidden sm:inline">Ημερολόγιο</span>
                            </button>
                            <a
                                href={CLUB_MAP_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Οδηγίες"
                                aria-label="Οδηγίες"
                                onClick={(e) => e.stopPropagation()}
                                className={iconBtn}
                            >
                                <MapPin size={17} />
                                <span className="hidden sm:inline">Οδηγίες</span>
                            </a>
                            {canShare && (
                                <button
                                    type="button"
                                    aria-label="Κάλεσε φίλο"
                                    onClick={handleShare}
                                    className={shareBtn}
                                >
                                    {copied
                                        ? <Check size={17} className="shrink-0" />
                                        : <Share2 size={16} className="shrink-0" />}
                                    <span className="sm:hidden">{copied ? 'Αντιγράφηκε' : 'Share'}</span>
                                    <span className="hidden sm:inline">{copied ? 'Αντιγράφηκε' : 'Κάλεσε φίλο'}</span>
                                </button>
                            )}
                        </>
                    )}

                    {past && item.courtId && (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onReplay() }}
                            className="flex items-center gap-1.5 bg-brand-accent hover:bg-brand-accent-hover text-black px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                        >
                            <RefreshCw size={14} />
                            Ξαναπαίξε
                        </button>
                    )}

                    <div className="ml-auto flex items-center gap-3 shrink-0">
                        {!past && !item.isJoined && (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onCancel() }}
                                className={dangerBtn}
                            >
                                <X size={14} /> Ακύρωση
                            </button>
                        )}
                        {!past && item.isJoined && (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onLeave() }}
                                className={dangerBtn}
                            >
                                <LogOut size={14} /> Αποχώρηση
                            </button>
                        )}
                        {past && !item.isJoined && (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onDelete() }}
                                className={dangerBtn}
                                title="Διαγραφή"
                            >
                                <Trash2 size={14} /> Διαγραφή
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

/* ---------- Σελίδα ---------- */

function MyBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [joinedMatches, setJoinedMatches] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))
    const [showPast, setShowPast] = useState(false)
    const navigate = useNavigate()

    const loadBookings = () => {
        setLoading(true)
        Promise.all([
            apiClient.get('/bookings/list'),
            apiClient.get('/matches/my-joined'),
        ])
            .then(([bookingsRes, joinedRes]) => {
                const mine = bookingsRes.data.filter((b) => b.playerId === user.id)
                setBookings(mine)
                setJoinedMatches(joinedRes.data)
            })
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση των κρατήσεων'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadBookings()
    }, [])

    const handleCancel = async (bookingId) => {
        if (!window.confirm('Σίγουρα θέλεις να ακυρώσεις αυτή την κράτηση;')) return
        try {
            await apiClient.patch(`/bookings/${bookingId}/cancel-my-booking`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την ακύρωση')
        }
    }

    const handleLeave = async (matchRequestId) => {
        if (!window.confirm('Σίγουρα θέλεις να αποχωρήσεις από αυτό το ματς;')) return
        try {
            await apiClient.post(`/matches/open/${matchRequestId}/leave`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την αποχώρηση')
        }
    }

    const handleDelete = async (bookingId) => {
        if (!window.confirm('Σίγουρα θέλεις να διαγράψεις οριστικά αυτή την κράτηση από το ιστορικό;')) return
        try {
            await apiClient.delete(`/bookings/${bookingId}/my-booking`)
            loadBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        }
    }

    // Οι παίκτες που θα έρθουν ξανά μαζί σου
    const getReplayTeammates = (item) => {
        const m = item.raw
        if (!Array.isArray(m.participants)) return []

        const toTeammate = (p) =>
            p.user ? { type: 'registered', id: p.user.id, fullName: p.user.fullName }
            : p.guestName ? { type: 'guest', name: p.guestName }
            : null

        // Όλοι οι παίκτες του ματς, με την ομάδα τους (ο δημιουργός είναι πάντα στην ομάδα 1)
        const everyone = [
            ...(m.creator ? [{ user: m.creator, team: 1 }] : []),
            ...m.participants.map((p) => ({ ...p, team: p.team === 1 ? 1 : 2 })),
        ]

        const isTeamMatch = !m.isFriendlyMatchRequest && ['PADEL', 'TENNIS'].includes(m.court?.type)
        const me = everyone.find((p) => p.user?.id === user.id)
        const myTeam = me?.team ?? 1

        return everyone
            .filter((p) => p.user?.id !== user.id)                 // όχι ο εαυτός σου
            .filter((p) => !isTeamMatch || p.team === myTeam)      // στο ανταγωνιστικό μόνο η ομάδα σου
            .map(toTeammate)
            .filter(Boolean)
    }

    const handleReplay = (item) => {
        const minutes = item.endTime
            ? Math.round((new Date(item.endTime) - new Date(item.startTime)) / 60000)
            : item.raw.durationMinutes
        navigate('/matches/request', {
            state: {
                prefill: {
                    courtId: item.courtId,
                    isFriendly: item.isFriendly,
                    duration: [60, 90, 120].includes(minutes) ? minutes : undefined,
                    teammates: getReplayTeammates(item),
                },
            },
        })
    }

    if (loading) return <p className="text-slate-400 p-8">Φόρτωση...</p>

    // Ενοποιούμε τα δύο είδη σε μία λίστα, ταξινομημένη με το πιο κοντινό πρώτο
    const combined = [
       ...bookings.map((b) => {
            const mr = b.matchRequest // το αίτημα ματς της κράτησης (null σε απλές κρατήσεις)
            return {
                key: `booking-${b.id}`,
                courtName: b.court?.name,
                courtId: b.court?.id ?? b.courtId,
                startTime: b.startTime,
                endTime: b.endTime,
                status: b.status,
                bookingId: b.id,
                isJoined: false,
                matchRequestId: mr?.id,
                isFriendly: mr?.isFriendlyMatchRequest,
                ratingChange: b.ratingChange,
                raw: {
                    ...b,
                    creator: b.player, // ο παίκτης της κράτησης είναι ο δημιουργός
                    participants: mr?.participants?.filter((p) => p.userId !== mr.creatorId),
                    playersNeeded: mr?.playersNeeded,
                    durationMinutes: mr?.durationMinutes,
                },
            }
        }),
        ...joinedMatches.map((m) => ({
            key: `joined-${m.id}`,
            courtName: m.court?.name,
            courtId: m.court?.id,
            startTime: m.requestedTime,
            endTime: m.booking?.endTime ?? null,
            status: m.status === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED',
            creatorName: m.creator?.fullName,
            isJoined: true,
            matchRequestId: m.id,
            isFriendly: m.isFriendlyMatchRequest,
            ratingChange: m.ratingChange, // ΠΡΟΣΑΡΜΟΣΕ στο όνομα του πεδίου του backend
            raw: m,
        })),
    ]
        .filter((item) => item.status !== 'CANCELLED')
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))

    const now = new Date()
    const isPastItem = (item) => new Date(item.endTime || item.startTime) < now

    const upcomingItems = combined.filter((item) => !isPastItem(item))
    const pastItems = combined.filter(isPastItem).reverse() // τα πιο πρόσφατα πρώτα

    const groups = showPast
        ? groupItems(pastItems, monthGroupLabel)
        : groupItems(upcomingItems, upcomingGroupLabel)

    const tabClass = (active) =>
        `px-4 sm:px-5 py-2 rounded-md text-sm sm:text-base font-semibold transition-colors cursor-pointer ${
            active ? 'bg-brand-accent text-black' : 'text-slate-400 hover:text-white'
        }`

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Οι Κρατήσεις μου"
                subtitle="Διαχειρίσου τις κρατήσεις και τα ματς στα οποία συμμετέχεις"
                image={HERO_IMAGE}
                compact
                backTo="/dashboard"
            />

            <div className="max-w-3xl lg:max-w-5xl mx-auto px-4 sm:px-6 pb-16 mt-2">

                {/* Frame πίσω από τα tabs */}
                <div className="inline-flex mb-3 lg:mb-1 rounded-2xl bg-black/30 border border-white/5 backdrop-blur-sm p-2 shadow-inner shadow-black/40">
                    {/* Καρτέλες με μετρητές */}
                    <div className="relative z-10 inline-flex p-1 rounded-lg bg-brand-surface border border-white/5 shadow-md shadow-black/20 ring-1 ring-brand-accent/10">
                        <button onClick={() => setShowPast(false)} className={tabClass(!showPast)}>
                            Επερχόμενες ({upcomingItems.length})
                        </button>

                        <button onClick={() => setShowPast(true)} className={tabClass(showPast)}>
                            Ιστορικό ({pastItems.length})
                        </button>
                    </div>
                </div>

                {/* Μεγάλο frame πίσω από τις κρατήσεις */}
                <div className="mt-2 lg:mt-0 rounded-2xl bg-black/30 border border-white/5 backdrop-blur-sm p-3 sm:p-4 shadow-inner shadow-black/40">

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 sm:text-base">
                        {error}
                    </div>
                )}

                <div className="space-y-1">
                    {groups.map((group) => (
                        <section key={group.label}>
                            <h3 className="relative z-10 text-xs font-medium uppercase tracking-wider text-slate-400 mt-5 mb-2 px-0.5">
                                {group.label}
                            </h3>
                            <div className="space-y-3">
                                {group.items.map((item) => (
                                    <BookingCard
                                        key={item.key}
                                        item={item}
                                        past={showPast}
                                        onOpen={() => navigate('/booking-detail', { state: { item } })}
                                        onCancel={() => handleCancel(item.bookingId)}
                                        onLeave={() => handleLeave(item.matchRequestId)}
                                        onDelete={() => handleDelete(item.bookingId)}
                                        onReplay={() => handleReplay(item)}
                                    />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>

                {groups.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center text-center py-14 px-4 mt-2 bg-brand-surface/50 rounded-xl border border-dashed border-white/10">
                        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                            <CalendarX2 size={24} className="text-slate-500" />
                        </div>
                        <p className="text-slate-300 text-base sm:text-lg font-medium">
                            {showPast ? 'Δεν υπάρχει ιστορικό κρατήσεων' : 'Δεν έχεις καμία κράτηση ακόμα'}
                        </p>
                        {!showPast && (
                            <>
                                <p className="text-slate-500 text-sm sm:text-base mt-1 mb-5">
                                    Κλείσε γήπεδο ή μπες σε ένα ματς για να το δεις εδώ
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <Link
                                        to={BOOK_COURT_PATH}
                                        className="flex items-center gap-1.5 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                                    >
                                        <CalendarPlus size={15} /> Κλείσε γήπεδο
                                    </Link>
                                    <Link
                                        to="/matches/open"
                                        className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-white/10 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                                    >
                                        <Users size={15} /> Βρες ματς
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                )}
                </div>
            </div>
        </div>
    )
}

export default MyBookingsPage