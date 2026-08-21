import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import apiClient from '../api/client';
import { ChevronLeft } from "lucide-react";
import logo from "../assets/elev8-logo.png";

const COURT_IMAGES = {
    "padel court 1": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiMeCenStJI4p9D_jaV7i3U5JfR06Dlfuxp0rR_th4jQ&s=10",
    "padel court 2": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThtOFMf8dYnYJfJcZ0Uu70CMTju8qqOy-mX6gmVEjAJg&s=10",
    "tennis court 1": "https://www.fortylove.gr/images/text_images/10374770125733266cdde828.04565399.jpg",
}

//Επιστρεφει την εικονα του γηπεδου με βαση το ονομα, αλλιως fallback με βαση τον τυπο
function getCourtImage(court) {
    const key = court?.name?.trim().toLowerCase()
    if (key && COURT_IMAGES[key]) return COURT_IMAGES[key]

    const type = court?.type?.toLowerCase() || ''
    if (type.includes('tennis')) return COURT_IMAGES["tennis court 1"]
    return COURT_IMAGES["padel court 1"]
}

function AvailabilityPage() {
    const {id} = useParams()
    const navigate = useNavigate()
    const [court, setCourt] = useState(null)
    const [date, setDate] = useState('')
    const [bookedSlots, setBookedSlots] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    
    //Φορρτωνουμε τα στοιχεία του γηπέδου
    useEffect(() => {
        apiClient
            .get('/courts/list')
            .then((res) => {
                const found = res.data.find((c) => String(c.id) === id)
                setCourt(found || null)
            })
            .catch(() =>  setError('Δεν ήταν δυνατη η φορτωση στοιχείων γηπέδου'))    
        }, [id])

        
        //Καθε φορά που αλλάζει η ημερομηνία ζηταμε διαθεσιμοτητα απο backend
        useEffect(() => {
            if (!date) {
                setBookedSlots([])
                return
            }
            setLoading(true)
            setError('')
            apiClient
                .get(`/courts/${id}/availability`, { params: { date } })
                .then((res) => setBookedSlots(res.data.bookedSlots))
                .catch(() => setError('Δεν ήταν δυνατη η φόρτωση διαθεσιμότητας'))
                .finally(() => setLoading(false))
        }, [date, id])
        
        //Δειχνει μονο την ωρα,οχι ημερομηνια(την δινει ο χρηστης αρα την γμωριζουμε)
        const formatTime = (iso) => {
            return new Date(iso).toLocaleString('el-GR', {
                hour: '2-digit', minute: '2-digit', hour12: false, 
            })
        }

        return (
            <div className = "min-h-screen bg-brand-bg">
                {/*Hero Image*/}
                <div className = "relative h-56 sm:h-72 md:h-80 w-full overflow-hidden mb-4">
                    <img
                        src = {getCourtImage(court)}
                        alt = ""
                        className = "absolute inset-0 w-full h-full object-cover" />
                    <div className = "absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                    <div className = "absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

                    <div className = "relative h-full p-6 md:p-8">
                        <div className = "absolute top-1 sm:top-6 md:top-8 -left-4 sm:left-6 md:left-8 right-1 sm:right-6 md:right-8 flex justify-between items-start">
                            <Link to = "/dashboard">
                                <img src = {logo} alt = "elev8" className = "h-25 sm:h-30 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                            </Link>
                            <Link
                                to = "/courts"
                                className = "flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
                            >
                                <ChevronLeft size = {14} />
                                Πίσω στα Γήπεδα
                            </Link>
                        </div>

                        <div className = "h-full flex-col flex items-center justify-center text-center pt-16 sm:pt-0">
                            <h1 className = "text-lg sm:text-3xl md:text-3xl font-bold text-white drop-shadow-md px-4">
                                {court ? court.name : 'Φόρτωση...'}
                            </h1>
                            {court && (
                                <p className = "text-slate-300 text-xs sm:text-base mt-2 drop-shadow-md px-4">
                                    {court.type} · {court.pricePerHour}€/ώρα
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className = "w-full max-w-md mx-auto px-4 pb-16 flex flex-col items-center">
                    <div className = "w-full">
                        <div className = "bg-brand-surface p-6 rounded-lg border border-zinc-800 ring-1 ring-brand-accent/20 shadow-md shadow-black/20">
                            <label className = "text-slate-200 text-base block mb-2 ">Επιλέξτε ημερομηνία</label>
                            <input 
                                type = "date"
                                value = {date}
                                onChange = {(e) => setDate(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className = "w-full p-2 rounded bg-zinc-800 text-white outline-none [color-scheme:dark]"
                            />
                            {error && <p className = "text-red-400 mb-4"> {error}</p>}
                            {loading && <p className = "text-slate-400"> Φόρτωση διαθεσιμότητας..</p>}

                            {!loading && date && (
                                <>
                                    {bookedSlots.length === 0 ? (
                                        <p className = "text-brand-accent">
                                            To γήπεδο είναι τελείως ελεύθερο αύτη την ημέρα! 
                                        </p>
                                    ) : (
                                        <>
                                            <p className = "text-slate-400 text-sm mb-2"> Κλεισμένες ώρες:</p>
                                            <div className = "space-y-2 mb-4">
                                                {bookedSlots.map((slot, i) => (
                                                    <div key = {i} className = "bg-red-900/40 text-red-300 p-2 rounded text-sm">
                                                        {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                                    </div>
                                                ))}
                                            </div>
                                            <p className = "text-slate-300 text-sm">
                                                Οποιαδήποτε ώρα δεν αναφέρεται παραπάνω είναι διαθέσιμη.
                                            </p>
                                        </>
                                    )}

                                    <Link to ={`/courts/${id}/book`} className = "block text-center mt-4 bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold">
                                        Κράτησε τώρα
                                    </Link>
                                </>
                            )} 
                        </div>
                    </div>
                </div>
            </div>
        ) 
}

export default AvailabilityPage