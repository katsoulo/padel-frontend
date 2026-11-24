import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import { Trophy, Crown, TrendingUp } from "lucide-react";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import Avatar from "../components/Avatar";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg";

//Στυλ ποντίουμ για τις 3 πρώτες θέσεις (στατικά classes για το Tailwind)
const PODIUM = {
    1: { ring: 'ring-yellow-400', text: 'text-yellow-400', border: 'border-yellow-400/40', glow: 'from-yellow-400/15', badge: 'bg-yellow-400 text-black' },
    2: { ring: 'ring-slate-300', text: 'text-slate-300', border: 'border-slate-300/30', glow: 'from-slate-300/10', badge: 'bg-slate-300 text-black' },
    3: { ring: 'ring-amber-600', text: 'text-amber-500', border: 'border-amber-600/30', glow: 'from-amber-600/10', badge: 'bg-amber-600 text-black' },
}

//Κάρτα ποντίουμ (1η, 2η, 3η θέση): ο πρώτος είναι ψηλότερος και με στέμμα
function PodiumCard({ player, place, isMe }) {
    const s = PODIUM[place]
    const first = place === 1
    return (
        <Link
            to={`/players/${player.id}`}
            className={`relative flex min-w-0 flex-col items-center rounded-2xl border bg-gradient-to-b ${s.glow} to-brand-surface ${s.border} px-2 sm:px-4 text-center shadow-lg shadow-black/30 transition-transform hover:-translate-y-1 ${
                first ? 'pt-8 pb-6 sm:pt-10 sm:pb-8' : 'pt-6 pb-4 sm:pt-8 sm:pb-6'
            }`}
        >
            {first && <Crown size={26} fill="currentColor" aria-hidden="true" className="absolute -top-3 text-yellow-400 drop-shadow" />}
            <div className={`rounded-full ring-2 ${s.ring} ring-offset-2 ring-offset-brand-surface`}>
                <Avatar
                    name={player.fullName}
                    avatarUrl={player.avatarUrl}
                    size={first ? 'w-16 h-16 sm:w-24 sm:h-24' : 'w-14 h-14 sm:w-20 sm:h-20'}
                    textSize={first ? 'text-xl sm:text-3xl' : 'text-lg sm:text-2xl'}
                />
            </div>
            <span className={`relative z-10 -mt-3 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${s.badge}`}>
                {place}
            </span>
            <p className={`mt-2 w-full truncate text-sm font-semibold sm:text-base ${isMe ? 'text-brand-accent' : 'text-white'}`}>
                {player.fullName}
            </p>
            {isMe && <span className="mt-0.5 rounded-md bg-brand-accent/15 px-1.5 py-0.5 text-[11px] font-semibold text-brand-accent">Εσύ</span>}
            <p className={`mt-1 text-lg font-bold tabular-nums sm:text-2xl ${s.text}`}>{player.rating}</p>
        </Link>
    )
}

function LeaderboardPage() {
    const [players, setPlayers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const user = JSON.parse(localStorage.getItem('user'))

    useEffect(() => {
        apiClient
            .get('/users/leaderboard')
            .then((res) => setPlayers(res.data))
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση της κατάταξης'))
            .finally(() => setLoading(false))
    }, [])

    //Ποντιουμ μόνο όταν υπάρχουν τουλάχιστον 3 παίκτες, αλλιώς απλή λίστα
    const showPodium = players.length >= 3
    const podium = showPodium ? players.slice(0, 3) : []
    const rest = showPodium ? players.slice(3) : players
    const restOffset = showPodium ? 3 : 0

    //Η θέση του συνδεδεμένου παίκτη (ο ιδιοκτήτης δεν είναι στη λίστα)
    const meIndex = user ? players.findIndex((p) => p.id === user.id) : -1
    const me = meIndex >= 0 ? players[meIndex] : null
    const above = meIndex > 0 ? players[meIndex - 1] : null

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Κατάταξη Παικτών"
                subtitle="Δες που βρίσκεσαι ανάμεσα στους υπόλοιπους παίκτες"
                icon={Trophy}
                compact
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className="mx-auto mt-4 max-w-3xl px-4 pb-16 sm:px-6">
                {error && (
                    <div className="mb-4 rounded-lg border border-red-400 bg-red-500/10 px-4 py-3 text-sm sm:text-base">{error}</div>
                )}

                {/* Πάνελ πίσω από τις κάρτες (ίδιο με τις κρατήσεις του owner), ώστε οι παίκτες να μην "αιωρούνται" πάνω στο background */}
                <div className="rounded-3xl border border-white/5 bg-black/30 p-3 shadow-inner shadow-black/40 backdrop-blur-sm sm:p-6">
                {loading && (
                    <div className="space-y-3" aria-busy="true">
                        <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className={`animate-pulse rounded-2xl border border-white/5 bg-brand-surface ${i === 1 ? 'h-48 sm:h-56' : 'h-40 sm:h-48'}`} />
                            ))}
                        </div>
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="flex animate-pulse items-center gap-4 rounded-xl border border-white/5 bg-brand-surface p-4">
                                <div className="h-5 w-6 rounded bg-white/10" />
                                <div className="h-10 w-10 rounded-full bg-white/10" />
                                <div className="h-4 flex-1 rounded bg-white/10" />
                                <div className="h-4 w-12 rounded bg-white/10" />
                            </div>
                        ))}
                    </div>
                )}

                {!loading && me && (
                    <div className="mb-5 flex items-center gap-3 rounded-xl border border-brand-accent/30 bg-brand-accent/5 p-3 sm:gap-4 sm:p-4">
                        <Avatar name={me.fullName} avatarUrl={me.avatarUrl} size="w-11 h-11" textSize="text-sm" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-brand-accent">Η θέση σου</p>
                            <p className="flex items-center gap-1.5 truncate text-sm text-slate-300">
                                {above ? (
                                    <>
                                        <TrendingUp size={14} className="shrink-0 text-brand-accent" aria-hidden="true" />
                                        {above.rating - me.rating === 0
                                            ? `Ισοβαθμείς με τον ${meIndex}ο`
                                            : `${above.rating - me.rating} βαθμοί από τη θέση #${meIndex}`}
                                    </>
                                ) : (
                                    'Είσαι στην κορυφή της κατάταξης'
                                )}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-bold leading-none text-white">#{meIndex + 1}</p>
                            <p className="mt-1 text-sm font-semibold tabular-nums text-brand-accent">{me.rating}</p>
                        </div>
                    </div>
                )}

                {!loading && showPodium && (
                    <div className="mb-5 grid grid-cols-3 items-end gap-2 sm:gap-4">
                        {[1, 0, 2].map((i) => (
                            <PodiumCard key={podium[i].id} player={podium[i]} place={i + 1} isMe={user && podium[i].id === user.id} />
                        ))}
                    </div>
                )}

                {!loading && rest.length > 0 && (
                    <ol className="space-y-2">
                        {rest.map((player, i) => {
                            const rank = i + 1 + restOffset
                            const isMe = user && player.id === user.id
                            return (
                                <li key={player.id}>
                                    <Link
                                        to={`/players/${player.id}`}
                                        className={`group flex items-center gap-3 rounded-xl border p-3 shadow-md shadow-black/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40 sm:gap-4 sm:p-4 ${
                                            isMe
                                                ? 'border-brand-accent/40 bg-brand-accent/5 ring-1 ring-brand-accent/30'
                                                : 'border-white/5 bg-brand-surface hover:border-brand-accent/30'
                                        }`}
                                    >
                                        <span className="w-8 shrink-0 text-center text-base font-bold tabular-nums text-slate-500 sm:text-lg">{rank}</span>
                                        <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size="w-10 h-10 sm:w-11 sm:h-11" textSize="text-sm" />
                                        <span className={`min-w-0 flex-1 truncate text-base font-semibold sm:text-lg ${isMe ? 'text-brand-accent' : 'text-white'}`}>
                                            {player.fullName}
                                            {isMe && <span className="ml-2 rounded-md bg-brand-accent/15 px-1.5 py-0.5 align-middle text-xs font-semibold text-brand-accent">Εσύ</span>}
                                        </span>
                                        <span className="shrink-0 text-base font-bold tabular-nums text-brand-accent sm:text-lg">{player.rating}</span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ol>
                )}

                {!loading && players.length === 0 && !error && (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-brand-surface/50 px-4 py-16 text-center">
                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/5">
                            <Trophy size={24} className="text-slate-500" />
                        </div>
                        <p className="text-base font-medium text-slate-300 sm:text-lg">Δεν υπάρχουν παίκτες ακόμα στην κατάταξη</p>
                    </div>
                )}
                </div>
            </div>
        </div>
    )
}

export default LeaderboardPage