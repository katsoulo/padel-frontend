import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import Avatar from "./Avatar";
import TopGlowLine from "./TopGlowLine";

// Θέσεις σε ποσοστά: αριστερή ομάδα (πάνω, κάτω), μετά δεξιά (πάνω, κάτω)
const SEAT_POSITIONS = [
    "left-[17%] top-[30%]",
    "left-[17%] top-[74%]",
    "left-[83%] top-[30%]",
    "left-[83%] top-[74%]",
];

const AVATAR = "w-10 h-10 sm:w-16 sm:h-16";
const CIRCLE = "h-10 w-10 sm:h-16 sm:w-16";

// seat: { type: "player", player } | { type: "empty" } | { type: "anonymous" }
function SeatContent({ seat, isYou }) {
    if (seat.type === "player") {
        const { player } = seat;
        const avatar = (
            <div className={`rounded-full ${isYou ? "ring-2 ring-brand-accent ring-offset-2 ring-offset-[#1e3a8a]" : ""}`}>
                <Avatar name={player.fullName} avatarUrl={player.avatarUrl} size={AVATAR} textSize="text-lg" />
            </div>
        );
        return (
            <>
                {player.id ? <Link to={`/players/${player.id}`}>{avatar}</Link> : avatar}
                <span className="max-w-[80px] truncate text-xs font-medium text-white drop-shadow sm:max-w-[110px] sm:text-sm">
                    {isYou ? "Εσύ" : player.fullName?.split(" ")[0] || "-"}
                </span>
                {!isYou && player.rating !== undefined && (
                    <span className="-mt-1 text-[11px] text-white/70 sm:text-xs">({player.rating})</span>
                )}
            </>
        );
    }

    if (seat.type === "anonymous") {
        return (
            <>
                <div className={`flex ${CIRCLE} items-center justify-center rounded-full bg-violet-500 text-lg font-semibold text-white`}>
                    ?
                </div>
                <span className="text-xs text-white/80 sm:text-sm">GuestPlayer</span>
            </>
        );
    }

    if (seat.type === "empty") {
        return (
            <>
                <div className={`flex ${CIRCLE} items-center justify-center rounded-full border-2 border-dashed border-brand-accent bg-black/30 text-brand-accent`}>
                    <Plus size={20} />
                </div>
                <span className="text-xs text-white/80 sm:text-sm">Ελεύθερη</span>
            </>
        );
    }

    return <div className={`${CIRCLE} rounded-full border-2 border-dashed border-white/20`} />;
}

function MatchCourt({ leftSeats = [], rightSeats = [], leftLabel, rightLabel, youId, caption, header, footer }) {
    const seats = SEAT_POSITIONS.map((pos, i) => ({
        pos,
        seat: (i < 2 ? leftSeats[i] : rightSeats[i - 2]) ?? { type: "idle" },
    }));

    return (
        <div className="relative mb-4 overflow-hidden rounded-lg border border-t-0 border-zinc-800 bg-brand-surface shadow-md shadow-black/20 ring-1 ring-brand-accent/20">
            <TopGlowLine />
            {header && <div className="border-b border-zinc-600 px-4 py-3 sm:px-6">{header}</div>}

            {/* Περιθώριο γύρω από το γήπεδο: γεμίζει όλο το πλάτος της κάρτας */}
            <div
                className="relative flex justify-center px-3 py-4 sm:px-6 sm:py-9"
                style={{ background: "radial-gradient(ellipse 55% 70% at 50% 50%, rgba(30,58,138,0.35), transparent 70%)" }}
            >
                {/* Γήπεδο: στενό, κεντραρισμένο, με το φωτεινό περίγραμμα */}
                <div className="relative aspect-[3/2] w-full max-w-4xl overflow-hidden rounded-md border-2 border-slate-200/90 bg-[#1e3a8a] sm:h-[380px] shadow-[0_18px_40px_-10px_rgba(0,0,0,0.7),0_0_60px_rgba(59,100,220,0.25)]">
                    <svg
                        viewBox="0 0 340 200"
                        preserveAspectRatio="none"
                        className="absolute inset-0 h-full w-full"
                        role="img"
                        aria-label="Γήπεδο padel με τις θέσεις των παικτών"
                    >
                        <line x1="100" y1="0" x2="100" y2="200" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" vectorEffect="non-scaling-stroke" />
                        <line x1="240" y1="0" x2="240" y2="200" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" vectorEffect="non-scaling-stroke" />
                        <line x1="100" y1="100" x2="240" y2="100" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" vectorEffect="non-scaling-stroke" />
                        {/* Φιλέ */}
                        <line x1="170" y1="0" x2="170" y2="200" stroke="#a3e635" strokeWidth="3" strokeDasharray="8 6" vectorEffect="non-scaling-stroke" />
                    </svg>
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                "radial-gradient(ellipse 70% 80% at 50% 40%, rgba(255,255,255,0.10), transparent 60%), linear-gradient(to bottom, transparent 55%, rgba(0,0,0,0.28))",
                        }}
                    />

                    {leftLabel && <span className="absolute left-3 top-2 text-[11px] font-semibold text-white/70 sm:text-xs">{leftLabel}</span>}
                    {rightLabel && <span className="absolute right-3 top-2 text-[11px] font-semibold text-white/70 sm:text-xs">{rightLabel}</span>}

                    {seats.map(({ pos, seat }, i) => (
                        <div key={i} className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 ${pos}`}>
                            <SeatContent
                                seat={seat}
                                isYou={!!youId && seat.type === "player" && seat.player.id === youId}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {caption && (
                <p className="px-4 py-2 text-center text-xs text-slate-400 sm:text-sm">{caption}</p>
            )}

            {footer && <div className="border-t border-zinc-600">{footer}</div>}
        </div>
    );
}

export default MatchCourt;