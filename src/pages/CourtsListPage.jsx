import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import AvailabilityModal from "./AvailabilityModal";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";

const HERO_IMAGE = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsN4YNzux0jy6_HR7mwLS5XVyHjzyzuOr-AvgrzMlbpXpLbWECgSqdDPM&s=10";

const COURT_IMAGES = {
    "padel court 1": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiMeCenStJI4p9D_jaV7i3U5JfR06Dlfuxp0rR_th4jQ&s=10",
    "padel court 2": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThtOFMf8dYnYJfJcZ0Uu70CMTju8qqOy-mX6gmVEjAJg&s=10",
    "tennis court 1": "https://www.fortylove.gr/images/text_images/10374770125733266cdde828.04565399.jpg",
}

//Επιστρεφει την εικονα του γηπεδου με βαση το ονομα, αλλιως fallback με βαση τον τυπο
function getCourtImage(court) {
    const key = court.name?.trim().toLowerCase()
    if (key && COURT_IMAGES[key]) return COURT_IMAGES[key]

    const type = court.type?.toLowerCase() || ''
    if (type.includes('tennis')) return COURT_IMAGES["tennis court 1"]
    return COURT_IMAGES["padel court 1"]
}


function CourtsListPage() {
    const [courts, setCourts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, seError] = useState('')
    const [selectedCourtId, setSelectedCourtId] = useState(null)
    const navigate = useNavigate()

    useEffect (() =>{
        apiClient
            .get('/courts/list')
            .then((res) => setCourts(res.data))
            .catch(() => seError('Δεν είναι δυνατη η φόρτωση των γηπέδων'))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className = "relative min-h-screen overflow-hidden">
            <PageBackground />
            {/*Hero Image*/}
            <PageHero
                title="Γήπεδα"
                subtitle="Δες τα διαθέσιμα γήπεδα και κάνε κράτηση"
                image={HERO_IMAGE}
                backTo="/dashboard"
            />

            <div className = "relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pb-16">

                {error && <p className = "text-red-400 mb-4">{error}</p>}

                <div className = "grid grid-cols-1 md:grid-cols-3 gap-5 mt-4 sm:mt-8">
                    {courts.map((court) => (
                        <div key = {court.id} className = "group bg-brand-surface border border-zinc-800 hover:border-brand-accent/60 ring-1 ring-brand-accent/20 rounded-lg overflow-hidden shadow-md shadow-black/20 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40">
                            <img
                                src = {getCourtImage(court)}
                                alt = {court.name}
                                className = "w-full h-40 object-cover" />
                            <div className = "p-5">
                                <h2 className = "text-white text-lg font-semibold mb-1">{court.name}</h2>
                                <p className = "text-brand-accent text-sm mb-2">{court.type}</p>
                                <p className = "text-slate-400 text-sm mb-4">{court.pricePerHour}€ / ώρα</p>
                                <Link
                                    to = {`/courts/${court.id}/book`}
                                    className = "block text-center bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold"
                                >
                                    Κράτηση
                                </Link>
                                <button
                                    onClick={() => setSelectedCourtId(court.id)}
                                    className = "w-full block text-center mt-2 bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded font-semibold cursor-pointer"
                                >
                                    Δες διαθεσιμότητα
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {courts.length === 0 && !error && (
                    <p className = "text-slate-400">Δεν υπάρχουν διαθέσιμα γήπεδα αυτή τη στιγμή.</p>
                )}
            </div>

            {selectedCourtId && (
                <AvailabilityModal
                    courtId={selectedCourtId}
                    onClose={() => setSelectedCourtId(null)}
                />
            )}
        </div>
    )

}

export default CourtsListPage