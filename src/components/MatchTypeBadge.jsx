import { useState } from "react";
import { Info } from "lucide-react";
import {
    useFloating, useClick, useDismiss, useInteractions,
    offset, flip, shift, arrow, autoUpdate, FloatingPortal, FloatingArrow,
} from "@floating-ui/react";
import { useRef } from "react";

// Κείμενα του popover
const INFO = {
    friendly: {
        title: "Φιλικό ματς",
        text: "Παίζεις χαλαρά, για την παρέα και τη διασκέδαση. Το αποτέλεσμα δεν επηρεάζει το rating σου.",
    },
    competitive: {
        title: "Ανταγωνιστικό ματς",
        text: "Το αποτέλεσμα μετράει στο rating σου. Όσο ανεβαίνεις στην κατάταξη, τόσο ψηλότερα βρίσκεσαι στο leaderboard.",
        // extra: "Οι κορυφαίοι της κατάταξης κερδίζουν δώρα!",
    },
}

function MatchTypeBadge({ isFriendly, className = "text-xs", short = false }) {
    const [open, setOpen] = useState(false)
    const arrowRef = useRef(null)
    const info = isFriendly ? INFO.friendly : INFO.competitive

    // refs: στοιχείο που ανοίγει (badge) και στοιχείο που εμφανίζεται (κουτί)
    // middleware: offset = απόσταση, flip = ανοίγει προς τα πάνω αν δεν χωράει,
    // shift = μένει μέσα στην οθόνη, arrow = υπολογίζει τη θέση του βελακιού
    const { refs, floatingStyles, context } = useFloating({
        open,
        onOpenChange: setOpen,
        placement: "bottom",
        middleware: [offset(10), flip(), shift({ padding: 12 }), arrow({ element: arrowRef })],
        whileElementsMounted: autoUpdate, // ακολουθεί το badge σε scroll/resize
    })

    // click = ανοίγει/κλείνει με κλικ, dismiss = κλείνει με κλικ εκτός ή Esc
    const click = useClick(context)
    const dismiss = useDismiss(context)
    const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss])

    return (
        <>
            <button
                ref={refs.setReference}
                type="button"
                {...getReferenceProps({ onClick: (e) => { e.preventDefault(); e.stopPropagation() } })}
                className={`${className} font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1 cursor-pointer ${
                    isFriendly ? 'bg-zinc-700 text-slate-300' : 'bg-brand-accent/20 text-brand-accent'
                }`}
            >
                {isFriendly ? 'Φιλικό' : (short ? 'Ανταγ.' : 'Ανταγωνιστικό')}
                <Info size={12} />
            </button>

            {open && (
                // FloatingPortal: το κουτί βγαίνει εκτός της κάρτας (λύνει και το θέμα με τα transforms)
                <FloatingPortal>
                    <div
                        ref={refs.setFloating}
                        style={{ ...floatingStyles, width: 240, maxWidth: "calc(100vw - 24px)" }}
                        {...getFloatingProps({ onClick: (e) => { e.preventDefault(); e.stopPropagation() } })}
                        className="z-50 bg-brand-surface border border-zinc-700 ring-1 ring-brand-accent/20 rounded-lg shadow-lg shadow-black/40 px-4 py-3 text-center"
                    >
                        {/* Βελάκι που δείχνει το badge */}
                        <FloatingArrow
                            ref={arrowRef}
                            context={context}
                            className="fill-brand-surface"
                            stroke="#3f3f46"
                            strokeWidth={1}
                        />
                        <p className="text-white text-sm font-semibold mb-1">{info.title}</p>
                        <p className="text-slate-300 text-xs leading-relaxed">{info.text}</p>
                        {info.extra && (
                            <p className="text-brand-accent text-xs font-semibold mt-2">{info.extra}</p>
                        )}
                    </div>
                </FloatingPortal>
            )}
        </>
    )
}

export default MatchTypeBadge