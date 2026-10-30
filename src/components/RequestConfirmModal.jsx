import { useEffect } from "react";
import { MapPin, Clock, Swords, Handshake, X, Plus, Send } from "lucide-react";
import Avatar from "./Avatar";
import PadelCourtSeats from "./PadelCourtSeats";


//Για ΖΗΤΗΣΕ ΜΑΤΣ
//---------------------

function RequestConfirmModal({
    open,
    onClose,
    onConfirm,
    submitting,
    court,
    dateLabel,
    timeLabel,
    durationLabel,
    isFriendly,
    isCompetitivePadel,
    user,
    teammates,
    neededCount,
    playersNeeded,
    costLabel,
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && !submitting && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, submitting, onClose]);

    if (!open || !court) return null;

    const isPadel = court.type === "PADEL";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
            onClick={() => !submitting && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Επιβεβαίωση αιτήματος"
                onClick={(e) => e.stopPropagation()}
                className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-[#111113] p-4 shadow-2xl shadow-black/60 sm:p-5"
            >
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-0.5 bg-gradient-to-r from-transparent via-brand-accent/60 to-transparent" />

                <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    aria-label="Κλείσιμο"
                    className="absolute right-3 top-3 cursor-pointer text-slate-400 hover:text-white disabled:opacity-40"
                >
                    <X size={18} />
                </button>

                <h3 className="pr-8 text-base font-semibold text-white">Έλεγξε το αίτημά σου</h3>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                            isFriendly
                                ? "bg-brand-accent/15 text-brand-accent ring-brand-accent/50"
                                : "bg-amber-400/15 text-amber-300 ring-amber-400/50"
                        }`}
                    >
                        {isFriendly ? <Handshake size={13} /> : <Swords size={13} />}
                        {isFriendly ? "Φιλικό" : "Ανταγωνιστικό"}
                    </span>
                    <span className="text-xs text-slate-400">{isFriendly ? "Χωρίς επίδραση στο rating" : "Μετράει στο rating"}</span>
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-slate-200">
                    <div className="flex items-center gap-2.5">
                        <MapPin size={15} className="shrink-0 text-brand-accent" />
                        {court.name}
                    </div>
                    <div className="flex items-center gap-2.5">
                        <Clock size={15} className="shrink-0 text-brand-accent" />
                        {dateLabel}, {timeLabel} · {durationLabel}
                    </div>
                </div>

                <div className="mt-4">
                    {isPadel ? (
                        <PadelCourtSeats
                            user={user}
                            teammates={teammates}
                            neededCount={neededCount}
                            isCompetitive={isCompetitivePadel}
                        />
                    ) : (
                        <div className="flex flex-wrap items-start gap-3 rounded-xl border border-zinc-800 bg-black/25 p-3">
                            <div className="flex flex-col items-center gap-1">
                                <Avatar name={user.fullName} avatarUrl={user.avatarUrl} size="w-10 h-10" textSize="text-xs" />
                                <span className="text-[11px] text-slate-300">Εσύ</span>
                            </div>
                            {teammates.map((t, i) => {
                                const name = t.type === "registered" ? t.fullName : t.name;
                                return (
                                    <div key={i} className="flex flex-col items-center gap-1">
                                        <Avatar name={name} avatarUrl={null} size="w-10 h-10" textSize="text-xs" />
                                        <span className="max-w-[56px] truncate text-[11px] text-slate-300">{name?.split(" ")[0]}</span>
                                    </div>
                                );
                            })}
                            {Array.from({ length: neededCount }).map((_, i) => (
                                <div key={i} className="flex flex-col items-center gap-1">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-brand-accent/60 text-brand-accent">
                                        <Plus size={14} />
                                    </div>
                                    <span className="text-[11px] text-slate-500">Ελεύθερη</span>
                                </div>
                            ))}
                            {playersNeeded === "team" && <p className="w-full text-xs text-brand-accent">+ αντίπαλη ομάδα</p>}
                        </div>
                    )}
                    {isPadel && isFriendly && (
                        <p className="mt-2 text-center text-xs text-slate-400">
                            Ελεύθερη σύνθεση ομάδων, μπορείτε να αλλάξετε συμπαίκτες.
                        </p>
                    )}
                </div>

                <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-400">
                        {playersNeeded === "team"
                            ? "Ψάχνεις αντίπαλη ομάδα"
                            : `Ψάχνεις ${neededCount} ${neededCount === 1 ? "παίκτη" : "παίκτες"}`}
                    </span>
                    {costLabel && <span className="font-semibold text-brand-accent">{costLabel}</span>}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="cursor-pointer rounded-xl bg-zinc-800 py-3 text-sm font-semibold text-slate-300 transition-colors hover:bg-zinc-700 disabled:opacity-50"
                    >
                        Επεξεργασία
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={submitting}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand-accent to-lime-500 py-3 text-sm font-semibold text-black shadow-lg shadow-brand-accent/25 transition-all hover:shadow-brand-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Send size={15} />
                        {submitting ? "Αποστολή..." : "Επιβεβαίωση"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default RequestConfirmModal;