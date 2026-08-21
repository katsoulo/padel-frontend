import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import { ChevronLeft } from "lucide-react";
import logo from "../assets/elev8-logo.png";
import AvailabilityModal from "./AvailabilityModal";

const HERO_IMAGE = "https://scontent.fath3-3.fna.fbcdn.net/v/t39.30808-6/472775349_633876762401224_7612740653958062313_n.jpg?stp=dst-jpg_tt6&cstp=mx1053x1226&ctp=s1053x1226&_nc_cat=105&ccb=1-7&_nc_sid=cc71e4&_nc_ohc=YzWER4l0IwAQ7kNvwGE0974&_nc_oc=AdoSxGrVjayZe3DtVmrNRMPQJPHwmx5aEaKz2PP475IJbjZxW3ZmkdZTGlWbPle2X8BJtqRbbBipouTRCzPQoBgK&_nc_zt=23&_nc_ht=scontent.fath3-3.fna&_nc_gid=nXu553nWrpu5FSRW104PLg&_nc_ss=7b2a8&oh=00_AQGhdH7KPicbgpkAS7NJj0D_0ZRB-6PCgiknA36YPtcQxA&oe=6A8CCBC8";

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
        <div className = "min-h-screen bg-brand-bg">
            {/*Hero Image*/}
            <div className = "relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
                <img
                    src = {HERO_IMAGE}
                    alt = ""
                    className = "absolute inset-0 w-full h-full object-cover" />
                <div className = "absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className = "absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                <div className = "relative h-full p-6 md:p-8">
                    <div className = "absolute top-1 sm:top-6 md:top-8 left-0 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                        <Link to = "/dashboard">
                            <img src = {logo} alt = "elev8" className = "-ml-2 sm:ml-0 h-20 sm:h-16 md:h-32 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                        <Link
                            to = "/dashboard"
                            className = "flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                        >
                            <ChevronLeft size = {14} />
                            Πίσω
                        </Link>
                    </div>

                    <div className = "h-full flex-col flex items-center justify-center text-center pt-16 sm:pt-0">
                        <h1 className = "text-xl sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                            Γήπεδα
                        </h1>
                        <p className = "text-slate-300 text-xs sm:text-base mt-2 drop-shadow-md px-4">
                            Δες τα διαθέσιμα γήπεδα και ελα να παιξεις με την παρέα σου!
                        </p>
                    </div>
                </div>
            </div>

            <div className = "max-w-5xl mx-auto px-4 sm:px-6 pb-16">

                {error && <p className = "text-red-400 mb-4">{error}</p>}

                <div className = "grid grid-cols-1 md:grid-cols-3 gap-4">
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