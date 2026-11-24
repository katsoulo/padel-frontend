import { Plus, UserPlus, ArrowRight, AlertCircle, Clock, Search, X } from "lucide-react";
import ModalShell from "./ModalShell";
import Avatar from "./Avatar";
import MatchTypeBadge from "./MatchTypeBadge";

//ΓΙΑ ΝΑ ΒΑΛΕΙΣ ΣΥΜΠΑΙΚΤΗ ΣΤΟ ΖΗΤΗΣΕ ΜΑΤΣ, ΑΝΟΙΧΤΕΣ ΘΕΣΕΙΣ
//-------------------------------------------


//Μετατρέπει participant (registered ή guest) σε αντικείμενο για εμφάνιση
const toPlayerLike = (p) => {
    if (!p) return null;
    if (p.user) return p.user;
    if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null, rating: undefined };
    return null;
};

//Μια σειρά από avatar + κενές θέσεις. Οι πρώτες κενές θέσεις που θα πάρει η παρέα σου φωτίζονται
function PlayerRow({ players, emptyCount, partyLabels = [] }) {
    return (
        <div className="flex flex-wrap items-start justify-center gap-3">
            {players.map((p, i) => (
                <div key={`p-${i}`} className="flex flex-col items-center gap-1">
                    <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-12 h-12" textSize="text-sm" />
                    <span className="max-w-[64px] truncate text-xs text-slate-300">{p.fullName?.split(' ')[0] || '-'}</span>
                    {p.rating !== undefined && <span className="-mt-1 text-[11px] text-slate-500">({p.rating})</span>}
                </div>
            ))}
            {Array.from({ length: emptyCount }).map((_, i) => {
                const label = partyLabels[i];
                return (
                    <div key={`e-${i}`} className="flex flex-col items-center gap-1">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed ${
                            label ? 'border-brand-accent bg-brand-accent/10 text-brand-accent' : 'border-zinc-600 text-zinc-500'
                        }`}>
                            <Plus size={16} />
                        </div>
                        <span className={`max-w-[64px] truncate text-xs ${label ? 'font-semibold text-brand-accent' : 'text-slate-500'}`}>
                            {label || 'Ελεύθερη'}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function MatchPreviewModal({
    match: m, fit, teammates, joining, error, team = 2, hideOpenPage = false,
    teammateQuery, onTeammateQueryChange, teammateResults, onAddTeammate, onRemoveTeammate,
    guestName, onGuestNameChange, onAddGuest,
    onJoin, onOpenPage, onClose,
    joiner = null,   // όταν ο owner βάζει πελάτη στο ματς: { id, fullName } (αντί για τον συνδεδεμένο χρήστη)
}) {
    const self = joiner ?? JSON.parse(localStorage.getItem('user'));
    const joinerFirst = joiner?.fullName?.split(' ')[0] || 'τον πελάτη';
    const partyLabels = [joiner ? (joiner.fullName?.split(' ')[0] || '-') : 'Εσύ', ...teammates.map((t) => (t.type === 'registered' ? t.fullName : t.name)?.split(' ')[0] || '-')];
    const highlight = fit.canJoin ? partyLabels : [];

    //Όσοι είναι ήδη στο ματς (και ο ίδιος ο χρήστης) δεν προτείνονται ως συμπαίκτες
    const excludedIds = new Set([
        self?.id, m.creator?.id,
        ...m.participants.map((p) => p.user?.id),
        ...teammates.filter((t) => t.type === 'registered').map((t) => t.id),
    ].filter(Boolean));
    const results = teammateResults.filter((u) => !excludedIds.has(u.id));

    let slots;
    if (fit.isTeamMatch) {
        const team1 = [m.creator, ...m.participants.filter((p) => p.team === 1).map(toPlayerLike)].filter(Boolean);
        const team2 = m.participants.filter((p) => p.team !== 1).map(toPlayerLike).filter(Boolean);
        slots = (
            <div className="flex items-start justify-center gap-5 sm:gap-8">
                <div className="flex flex-col items-center gap-3">
                    <span className="text-sm font-semibold text-slate-400">Ομάδα Α</span>
                    <PlayerRow players={team1} emptyCount={Math.max(fit.teamSize - team1.length, 0)} partyLabels={team === 1 ? highlight : []} />
                </div>
                <div className="flex flex-col items-center self-stretch">
                    <div className="w-px flex-1 bg-gradient-to-b from-transparent via-zinc-400 to-transparent" />
                    <span className="my-2 rounded-full px-2 py-1 text-[10px] font-bold text-slate-400 ring-1 ring-zinc-700">VS</span>
                    <div className="w-px flex-1 bg-gradient-to-b from-transparent via-zinc-400 to-transparent" />
                </div>
                <div className="flex flex-col items-center gap-3">
                    <span className="text-sm font-semibold text-slate-400">Ομάδα Β</span>
                    <PlayerRow players={team2} emptyCount={Math.max(fit.teamSize - team2.length, 0)} partyLabels={team === 2 ? highlight : []} />
                </div>
            </div>
        );
    } else {
        const players = [m.creator, ...m.participants.map(toPlayerLike)].filter(Boolean);
        slots = <PlayerRow players={players} emptyCount={Math.max(m.playersNeeded + 1 - players.length, 0)} partyLabels={highlight} />;
    }

    const startDate = new Date(m.requestedTime);
    const endTime = m.durationMinutes
        ? new Date(startDate.getTime() + m.durationMinutes * 60000)
            .toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
        : null;

    const joinLabel = joiner
        ? (teammates.length > 0 ? `Βάλε τον ${joinerFirst} μαζί με τους συμπαίκτες` : `Βάλε τον ${joinerFirst} στο ματς`)
        : (teammates.length > 0 ? 'Μπες μαζί με τον συμπαίκτη σου' : 'Μπες στο ματς');
    const showTeammateBox = fit.maxTeammates > 0 || teammates.length > 0;
    const canAddMore = teammates.length < fit.maxTeammates;

    return (
        <ModalShell
            onClose={onClose}
            title={<span className="text-white">{m.court.name}</span>}
        >
            <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
                <div className="space-y-4 rounded-xl border border-zinc-800 bg-black/20 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
                        <span className="flex items-center gap-1.5 uppercase font-semibold text-slate-200">
                            <Clock size={15} className="text-brand-accent" />
                            {startDate.toLocaleString('el-GR', {
                                weekday: 'long', day: 'numeric', month: 'short',
                                hour: '2-digit', minute: '2-digit', hour12: false,
                            })}
                            {endTime && ` - ${endTime}`}
                        </span>
                        <MatchTypeBadge isFriendly={m.isFriendlyMatchRequest} className="text-xs" />
                    </div>

                    {slots}
                </div>

                {/* Συμπαίκτες */}
                {showTeammateBox && (
                    <div className="rounded-xl border border-zinc-800 bg-black/20 p-3">
                        <p className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-300">
                            <UserPlus size={15} className="text-brand-accent" />
                            {joiner ? `Έρχεται με συμπαίκτη ο ${joinerFirst};` : 'Έρχεσαι με συμπαίκτη;'} <span className="text-slate-500">(προαιρετικό)</span>
                        </p>
                        <p className="mb-3 text-xs text-slate-400">
                            {m.isFriendlyMatchRequest
                                ? `Φιλικό: μπορείς να φέρεις και φίλους χωρίς λογαριασμό. Χωράνε μέχρι ${fit.maxTeammates}.`
                                : `Ανταγωνιστικό: μόνο εγγεγραμμένοι παίκτες. Χωράνε μέχρι ${fit.maxTeammates}.`}
                        </p>

                        {teammates.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-2">
                                {teammates.map((t, i) => (
                                    <span
                                        key={i}
                                        className="flex items-center gap-2 rounded-full bg-brand-accent py-1 pl-1 pr-3 text-sm font-semibold text-black"
                                    >
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/20 text-xs">
                                            {(t.type === 'registered' ? t.fullName : t.name)?.[0]?.toUpperCase()}
                                        </span>
                                        {t.type === 'registered' ? t.fullName : t.name}
                                        {t.type === 'guest' && <span className="text-[10px] text-black/60">(guest)</span>}
                                        <button
                                            type="button"
                                            onClick={() => onRemoveTeammate(i)}
                                            aria-label="Αφαίρεση συμπαίκτη"
                                            className="cursor-pointer text-black/70 hover:text-black"
                                        >
                                            <X size={14} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}

                        {canAddMore ? (
                            <div className="space-y-2">
                                <div className="relative">
                                    <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" />
                                    <input
                                        type="text"
                                        value={teammateQuery}
                                        onChange={(e) => onTeammateQueryChange(e.target.value)}
                                        placeholder="Αναζήτησε εγγεγραμμένο συμπαίκτη..."
                                        className="w-full rounded-xl border border-zinc-700 bg-black/30 p-2.5 pl-9 text-sm text-white outline-none transition-colors focus:border-brand-accent"
                                    />
                                </div>

                                {results.length > 0 && (
                                    <div className="max-h-36 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-800">
                                        {results.map((u) => (
                                            <button
                                                type="button"
                                                key={u.id}
                                                onClick={() => onAddTeammate(u)}
                                                className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm text-slate-200 hover:bg-zinc-700"
                                            >
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500 text-xs font-semibold text-white">
                                                    {u.fullName?.[0]?.toUpperCase()}
                                                </span>
                                                <span>
                                                    {u.fullName} <span className="text-xs text-slate-500">({u.rating})</span>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {fit.allowGuests && (
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={guestName}
                                            onChange={(e) => onGuestNameChange(e.target.value)}
                                            placeholder="Ή φίλο χωρίς λογαριασμό..."
                                            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-black/30 p-2.5 text-sm text-white outline-none transition-colors focus:border-brand-accent"
                                        />
                                        <button
                                            type="button"
                                            onClick={onAddGuest}
                                            disabled={!guestName.trim()}
                                            className="shrink-0 cursor-pointer rounded-xl bg-brand-accent px-3 text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Προσθήκη
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500">Δεν χωράνε άλλοι παίκτες σε αυτό το ματς.</p>
                        )}
                    </div>
                )}

                {teammates.length > 0 && !fit.canJoin && (
                    <p className="flex items-start gap-1.5 text-xs text-amber-400">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                        {fit.guestBlocked
                            ? 'Στο ανταγωνιστικό μπαίνουν μόνο εγγεγραμμένοι παίκτες. Αφαίρεσε τον φίλο χωρίς λογαριασμό.'
                            : (joiner ? 'Δεν χωράνε όλοι σε αυτό το ματς. Αφαίρεσε συμπαίκτη.' : 'Δεν χωράτε και οι δύο σε αυτό το ματς. Αφαίρεσε συμπαίκτη.')}
                    </p>
                )}

                {error && (
                    <p className="flex items-start gap-1.5 text-xs text-red-300">
                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                        {error}
                    </p>
                )}

                <div className="flex flex-col gap-2">
                    {fit.canJoin && (
                        <button
                            type="button"
                            disabled={joining}
                            onClick={onJoin}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand-accent to-lime-500 p-3 text-sm font-semibold text-black shadow-lg shadow-brand-accent/10 transition-all hover:shadow-base hover:shadow-brand-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <UserPlus size={16} />
                            {joining ? (joiner ? 'Προσθήκη...' : 'Μπαίνετε...') : joinLabel}
                        </button>
                    )}
                    {!hideOpenPage && (
                        <button
                            type="button"
                            onClick={onOpenPage}
                            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-zinc-800 p-2.5 text-xs font-semibold text-slate-300 transition-colors hover:bg-zinc-700"
                        >
                            Άνοιγμα στα Ανοιχτά Ματς <ArrowRight size={12} />
                        </button>
                    )}
                </div>
            </div>
        </ModalShell>
    );
}

export default MatchPreviewModal;