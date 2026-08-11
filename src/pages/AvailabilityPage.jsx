import { useState, useEffect, use } from "react";
import { useParams, Link } from "react-router-dom";
import apiClient from '../api/client';

function AvailabilityPage() {
    const {id} = useParams()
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
            <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
                <div className = "w-full max-w-md">
                    <Link to = "/courts" className = "text-brand-accent block mb-6">Πίσω στα Γήπεδα</Link>

                    <div className = "bg-brand-surface p-6 rounded-lg mb-6">
                        <h1 className = "text-white text-xl font-bold mb-1">
                            {court ? court.name: 'Φόρτωση...' }
                        </h1>
                        {court && (
                            <p className = "text-slate-400 text-sm">{court.type} - {court.pricePerHour}€/ώρα</p>
                        )}
                    </div>

                    <div className = "bg-brand-surface p-6 rounded-lg ">
                        <label className = "text-slate-300 text-sm block mb-2 ">Επιλέξτε ημερομηνία</label>
                        <input 
                            type = "date"
                            value = {date}
                            onChange = {(e) => setDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                            className = "w-full p-2 rounded bg-zinc-800 text-white outline-none"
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
        ) 
}

export default AvailabilityPage