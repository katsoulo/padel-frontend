import { Plus } from "lucide-react";
import Avatar from "./Avatar";

//ΓΙΑ ΖΗΤΗΣΕ ΜΑΤΣ
//
// Θέσεις πάνω στο γήπεδο (ποσοστά του πλάτους/ύψους).
// Σειρά πλήρωσης: αριστερή ομάδα (πάνω, κάτω) και μετά δεξιά (πάνω, κάτω).
const SEAT_POSITIONS = [
    "left-[17%] top-[33%] sm:top-[27%]",
    "left-[17%] top-[80%] sm:top-[73%]",
    "left-[83%] top-[33%] sm:top-[27%]",
    "left-[83%] top-[80%] sm:top-[73%]",
];

function PadelCourtSeats({ user, teammates = [], neededCount = 0, isCompetitive = false }) {
    // Οι πρώτες θέσεις είναι γεμάτες (εσύ + συμπαίκτες), μετά οι ελεύθερες που ψάχνεις,
    // και ό,τι περισσεύει μένει αχνό (δεν το έχεις ζητήσει ακόμα).
    const filled = [
        { kind: "you", name: user?.fullName, avatarUrl: user?.avatarUrl },
        ...teammates.map((t) => ({
            kind: "mate",
            name: t.type === "registered" ? t.fullName : t.name,
            avatarUrl: null,
        })),
    ];

    // Στο φιλικό, ό,τι περισσεύει από τις 4 θέσεις είναι ανώνυμοι παίκτες (όπως στις Ανοιχτές θέσεις).
    // Στο ανταγωνιστικό δεν υπάρχουν ανώνυμοι, γιατί παίζουν μόνο εγγεγραμμένοι.
    const anonCount = isCompetitive ? 0 : Math.max(4 - filled.length - neededCount, 0);

    const order = [
        ...filled,
        ...Array.from({ length: anonCount }, () => ({ kind: "anon" })),
        ...Array.from({ length: neededCount }, () => ({ kind: "open" })),
    ];

    const seats = SEAT_POSITIONS.map((pos, i) => ({ pos, ...(order[i] ?? { kind: "idle" }) }));

    return (
        <div className="relative aspect-[340/225] w-full overflow-hidden rounded-lg border-2 border-slate-200/90 bg-[#1e3a8a] sm:aspect-[340/200]">
            <svg
                viewBox="0 0 340 200"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
                role="img"
                aria-label="Γήπεδο padel με τις θέσεις των παικτών"
            >
                <line x1="100" y1="0" x2="100" y2="200" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" />
                <line x1="240" y1="0" x2="240" y2="200" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" />
                <line x1="100" y1="100" x2="240" y2="100" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" />
                {/* Φιλέ */}
                <line x1="170" y1="0" x2="170" y2="200" stroke="#a3e635" strokeWidth="3" strokeDasharray="6 5" />
            </svg>

            {/* Ετικέτες ομάδων: ομαδες στο ανταγωνιστικό, εέυθερη συνθεση στο φιλικο */}
            {isCompetitive && (
                <>
                    <span className="absolute left-2 top-1 text-[10px] font-semibold text-white/70">Η ομάδα σου</span>
                    <span className="absolute right-2 top-1 text-[10px] font-semibold text-white/70">Αντίπαλοι</span>
                </>
            )}
            

            {seats.map((s, i) => (
                <div
                    key={i}
                    className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 ${s.pos}`}
                >
                    {s.kind === "you" || s.kind === "mate" ? (
                        <>
                            <div className={`rounded-full ${s.kind === "you" ? "ring-2 ring-brand-accent ring-offset-2 ring-offset-[#1e3a8a]" : ""}`}>
                                <Avatar
                                    name={s.name}
                                    avatarUrl={s.avatarUrl}
                                    size="w-10 h-10 sm:w-11 sm:h-11"
                                    textSize="text-xs"
                                />
                            </div>
                            <span className="max-w-[64px] truncate text-[11px] font-medium text-white drop-shadow">
                                {s.kind === "you" ? "Εσύ" : s.name?.split(" ")[0]}
                            </span>
                        </>
                   ) : s.kind === "anon" ? (
                        <>
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500 text-base font-semibold text-white sm:h-11 sm:w-11">
                                ?
                            </div>
                            <span className="text-[11px] text-white/80">GuestPlayer</span>
                        </>
                    ) : s.kind === "open" ? (
                        <>
                            <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-full border-2 border-dashed border-brand-accent bg-black/30 text-brand-accent sm:h-11 sm:w-11">
                                <Plus size={16} />
                            </div>
                            <span className="text-[11px] text-white/80">Ελεύθερη</span>
                        </>
                    ) : (
                        <div className="h-10 w-10 rounded-full border-2 border-dashed border-white/20 sm:h-11 sm:w-11" />
                    )}
                </div>
            ))}
        </div>
    );
}

export default PadelCourtSeats;