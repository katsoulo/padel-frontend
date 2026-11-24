import { useEffect, useState } from "react";
import { MapPin, Users} from "lucide-react";
import apiClient from "../api/client";
import BookingModal from "../components/BookingModal";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import Card from "../components/Card";
import { getCourtImage } from "../utils/courtImages";

const HERO_IMAGE = "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";

//Χρώμα του badge ανά τύπο γηπέδου (PADEL πράσινο, TENNIS κίτρινο, ό,τι άλλο μπλε)
function getTypeStyle(type) {
    if (type === 'PADEL') return 'bg-brand-accent/15 text-brand-accent'
    if (type === 'TENNIS') return 'bg-yellow-400/15 text-yellow-300'
    return 'bg-sky-400/15 text-sky-300'
}
//Πόσοι παίκτες παίζουν ανά τύπο γηπέδου
function getCapacity(type) {
    if (type === 'PADEL') return '4 παίκτες'
    if (type === 'TENNIS') return '2–4 παίκτες'
    if (type === '5X5') return '10+ παίκτες'
    return null
}

//Κάρτα που φαίνεται όσο φορτώνουν τα γήπεδα
function CourtSkeleton() {
    return (
        <div className="flex animate-pulse overflow-hidden rounded-xl border border-zinc-800 bg-brand-surface md:flex-col">
            <div className="w-28 shrink-0 bg-zinc-800 sm:w-36 md:h-44 md:w-full lg:h-80" />
            <div className="flex-1 space-y-3 p-3 md:p-4">
                <div className="h-4 w-2/3 rounded bg-zinc-800" />
                <div className="h-3 w-1/3 rounded bg-zinc-800" />
                <div className="h-9 rounded-lg bg-zinc-800" />
            </div>
        </div>
    )
}

function CourtsListPage() {
    const [courts, setCourts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedCourt, setSelectedCourt] = useState(null)

    useEffect(() => {
        apiClient
            .get('/courts/list')
            .then((res) => setCourts(res.data))
            .catch(() => setError('Δεν είναι δυνατή η φόρτωση των γηπέδων'))
            .finally(() => setLoading(false))
    }, [])

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            {/*Hero Image*/}
            <PageHero
                title="Γήπεδα"
                subtitle="Δες τα διαθέσιμα γήπεδα και κάνε κράτηση"
                image={HERO_IMAGE}
                compact
                backTo="/dashboard"
            />

            <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
                {error && <p className="mb-4 text-red-400">{error}</p>}

                <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-8 md:grid-cols-3 md:gap-6 lg:mt-12 lg:grid-cols-4">
                    {loading && Array.from({ length: 4 }).map((_, i) => <CourtSkeleton key={i} />)}

                    {!loading && courts.map((court) => {
                        const typeStyle = getTypeStyle(court.type)
                        return (
                            <Card
                                key={court.id}
                                hover={false}
                                className="group flex overflow-hidden transition-colors duration-200 hover:border-brand-accent/60 hover:shadow-lg hover:shadow-black/40 md:flex-col"
                            >
                                {/* Φωτογραφία: αριστερά στο κινητό, από πάνω στον υπολογιστή */}
                                <div className="relative w-28 shrink-0 overflow-hidden sm:w-36 md:h-44 md:w-full lg:h-80">
                                    <img
                                        src={getCourtImage(court)}
                                        alt={court.name}
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />

                                    <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/80 via-black/10 to-transparent md:block" />

                                    {/* Μόνο σε υπολογιστή: πέπλο, τιμή, όνομα και τύπος πάνω στη φωτογραφία */}
                                    <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/80 via-black/10 to-transparent md:block" />
                                    <span className="absolute right-3 top-3 hidden rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white md:block">
                                        {court.pricePerHour}€ / ώρα
                                    </span>
                                    <div className="absolute inset-x-0 bottom-0 hidden p-4 md:block">
                                        <h2 className="text-lg font-semibold text-white">{court.name}</h2>
                                        <span className={`mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${typeStyle}`}>
                                            {court.type}
                                        </span>
                                        {getCapacity(court.type) && (
                                            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                                                <Users size={13} />
                                                {getCapacity(court.type)}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 md:p-4">
                                    {/* Μόνο στο κινητό: όνομα, τύπος και τιμή δίπλα στη φωτογραφία */}
                                    <div className="flex items-start justify-between gap-2 md:hidden">
                                        <div className="min-w-0">
                                            <h2 className="truncate text-base font-semibold text-white">{court.name}</h2>
                                            <span className={`mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${typeStyle}`}>
                                                {court.type}
                                            </span>
                                        </div>
                                        <span className="shrink-0 text-xs text-slate-400">{court.pricePerHour}€/ώρα</span>
                                    </div>

                                    <div className="mt-auto">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCourt(court)}
                                            className="flex w-full cursor-pointer items-center justify-center rounded-lg bg-gradient-to-br from-brand-accent to-lime-500 px-3 py-2 text-sm font-semibold text-black shadow-md shadow-brand-accent/20 transition-shadow hover:shadow-lg hover:shadow-brand-accent/40 md:py-2.5"
                                        >
                                            Κράτηση
                                        </button>
                                    </div>
                                </div>
                            </Card>
                        )
                    })}
                </div>

                {!loading && courts.length === 0 && !error && (
                    <div className="flex flex-col items-center py-16 text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-zinc-600">
                            <MapPin size={24} className="text-zinc-500" />
                        </div>
                        <p className="text-slate-400">Δεν υπάρχουν διαθέσιμα γήπεδα αυτή τη στιγμή.</p>
                    </div>
                )}
            </div>

            {selectedCourt && (
                <BookingModal
                    court={selectedCourt}
                    onClose={() => setSelectedCourt(null)}
                />
            )}
        </div>
    )
}

export default CourtsListPage