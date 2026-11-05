import { useId } from "react"

const L = "163,230,53" // lime του brand (rgb)

// Για χρήστες με prefers-reduced-motion η μπάλα μένει ακίνητη
const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/* ---------- Variant: ball (μόνο dashboard παίκτη) ---------- */
function BallTrail() {
    const pathId = useId().replace(/:/g, "")
    const animate = !prefersReducedMotion()
    const d =
        "M-10 30 C 40 30 70 215 120 215 C 150 215 170 120 215 120 C 250 120 265 215 300 215 C 325 215 340 160 360 160 C 380 160 390 215 410 215"

    return (
        <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" fill="none" className="h-full w-full">
            <path
                id={pathId}
                d={d}
                stroke={`rgba(${L},0.40)`}
                strokeWidth="2"
                strokeDasharray="6 10"
                vectorEffect="non-scaling-stroke"
            />
            <g stroke={`rgba(${L},0.35)`} strokeWidth="1.5">
                <ellipse cx="120" cy="217" rx="16" ry="4" vectorEffect="non-scaling-stroke" />
                <ellipse cx="300" cy="217" rx="14" ry="3.5" vectorEffect="non-scaling-stroke" />
                <ellipse cx="360" cy="217" rx="9" ry="2.5" opacity="0.6" vectorEffect="non-scaling-stroke" />
            </g>
            <g>
                <circle r="5" fill={`rgba(${L},0.25)`} style={{ filter: "blur(4px)" }} />
                <circle r="1.8" fill="#c9f06a" />
                {animate && (
                    <animateMotion dur="9s" repeatCount="indefinite">
                        <mpath href={`#${pathId}`} />
                    </animateMotion>
                )}
            </g>
        </svg>
    )
}

/* ---------- Variant: eight (όλες οι υπόλοιπες σελίδες) ---------- */
function EightWatermark() {
    return (
        <>
            {/* Φως: μεγαλύτερο, πιο αχνό, με μακρύτερο fade */}
            <div
                className="absolute -right-[20%] top-[5%] h-[100%] w-[80%]"
                style={{
                    background: `radial-gradient(closest-side, rgba(${L},0.10), rgba(${L},0.04) 50%, transparent 100%)`,
                }}
            />
            {/* Το «8» με fade στα δεξιά ώστε να μη κόβεται σκληρά */}
            <svg
                viewBox="0 0 400 250"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 h-full w-full"
                style={{
                    maskImage: "linear-gradient(to right, black 55%, transparent 100%)",
                    WebkitMaskImage: "linear-gradient(to right, black 55%, transparent 100%)",
                }}
            >
                <text
                    x="270"
                    y="320"
                    textAnchor="middle"
                    fontFamily="'Arial Black', Impact, 'Helvetica Neue', sans-serif"
                    fontWeight="900"
                    fontSize="440"
                    fill="none"
                    stroke={`rgba(${L},0.22)`}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                >
                    8
                </text>
            </svg>
        </>
    )
}

const ART = { ball: BallTrail, eight: EightWatermark }

// Αχνό κέντρο ώστε τα cards να διαβάζονται
const CENTER_FADE =
    "radial-gradient(ellipse 55% 60% at 50% 55%, rgba(0,0,0,0.3) 25%, black 100%)"

function PageBackground({ variant = "eight" }) {
    const Art = ART[variant] ?? EightWatermark

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">

            {/* 1. Φως κάτω από το hero (το top ταιριάζει με το ύψος του PageHero) */}
            <div
                className="absolute inset-x-0 top-56 h-[520px] sm:top-72 md:top-80"
                style={{
                    background:
                        "radial-gradient(ellipse 60% 100% at 50% 0%, rgba(163,230,53,0.11), rgba(163,230,53,0.04) 45%, transparent 100%)",
                    maskImage: "linear-gradient(to bottom, transparent 0, black 48px)",
                    WebkitMaskImage: "linear-gradient(to bottom, transparent 0, black 48px)",
                }}
            />

            {/* 2. Η τέχνη του background: σταθερή στο μέγεθος της οθόνης */}
            <div
                className="fixed inset-0"
                style={{
                    filter: "drop-shadow(0 0 5px rgba(163,230,53,0.30))",
                    maskImage: CENTER_FADE,
                    WebkitMaskImage: CENTER_FADE,
                }}
            >
                <Art />
            </div>

            {/* 3. Vignette: σκούρο στις άκρες της οθόνης, σταθερό στο scroll */}
            <div
                className="fixed inset-0"
                style={{
                    background:
                        "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)",
                }}
            />
        </div>
    )
}

export default PageBackground