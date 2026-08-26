import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from '../api/client';

function MyCourtPage() {
    const [courts, setCourts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    //Πεδια της φόρμαας δημιουργίας νέου γηπέδου
    const [name, setName] = useState('')
    const [type, setType] = useState('PADEL')
    const [pricePerHour, setPricePerHour] = useState('')

    //Ποιο γηπεδο επεξεργαζομαστε αυτη τη στιγμη(id), null αν κανενα
    const [editingId, setEditingId] = useState(null)
    const [editName, setEditName] = useState('')
    const [editType, setEditType] = useState('')
    const [editPrice, setEditPrice] = useState('')

    const loadCourts = () => {
        setLoading(true)
        apiClient
            .get('/courts/my-courts')
            .then((res) => setCourts(res.data))
            .catch(() => setError('Δεν ήταν δυνατη η φορτωση των γηπέδων σου'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadCourts()
    }, [])

    const handleCreate = async (e) => {
        e.preventDefault()
        setError('')

        if (!name || !type || !pricePerHour) {
            setError('Συμπλήρωσε ολα τα πέδια')
            return
        }

        try {
            await apiClient.post('/courts/register', {
                name,
                type,
                pricePerHour: parseFloat(pricePerHour),
            })

            //Καθριζουμε τη φόρμα και επανφόρτωση λίστας
            setName('')
            setType('PADEL')
            setPricePerHour('')
            loadCourts() 
        } catch(err) {
            setError(err.response?.data?.message || 'Σφαλμα κατα την δημιουργία γηπέδου')
        }
    }

    //Ανοίγει τη φορμα επεξεργασίας βαζει μέσα τα τρεχοντα στοιχεια του γηπεδου
    const startEditing = (court) => {
        setEditingId(court.id)
        setEditName(court.name)
        setEditType(court.type)
        setEditPrice(String(court.pricePerHour))
    }

    const cancelEditing = () => {
        setEditingId(null)
    }

    const handleUpdate = async (courtId) => {
        setError('')
        try {
            await apiClient.patch(`/courts/${courtId}`,  {
                name: editName,
                type: editType,
                pricePerHour: parseFloat(editPrice),
            })
            setEditingId(null)
            loadCourts()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατα την ενημέρωση')
        }
    }

    const handleDelete = async (courtId) => {
        if (!window.confirm('Σιγουρα θέλεις να διαγράψεις αυτό το γήπεδο;')) return
        setError('')
        try {
            await apiClient.delete(`/courts/${courtId}`)
            loadCourts()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφαλμα κατά την διαγραφή')
        }
    }

    if (loading) return <p className ="text-slate-400 p-8"> Φόρτωση...</p>

    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">Tα γηπεδά μου</h1>
                <Link to = "/dashboard" className = "text-brand-accent">Πίσω στο Dashboard</Link>
            </div>
            {error && <p className = "text-red-400 mb-4">{error}</p>}

            {/*Φορμα δημιουργια γηπέδου*/}        
            <form onSubmit = {handleCreate} className = "relative z-10 bg-brand-surface p-6 rounded-lg mb-8">
                <h2 className = "text-white font-semibold mb-4">Νεο Γήπεδο</h2>
                <div className = "grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">       
                    <input  
                        type = "text"
                        placeholder = "Oνομα γηπέδου"
                        value = {name}
                        onChange = {(e) => setName(e.target.value)}
                        className = "p-2 rounded bg-zinc-800 text-white outline-none"
                        required
                    />
                    <select
                        value = {type}
                        onChange = {(e) => setType(e.target.value)}
                        className = "p-2 rounded bg-zinc-800 text-white outline-none"
                    >
                        <option value = "PADEL">PADEL</option>
                        <option value = "TENNIS">TENNIS</option>
                        <option value = "5X5">5x5</option>
                    </select>
                    <input
                        type = "number"
                        step = "0.5"
                        min = "0"
                        placeholder = "Tιμή/ώρα (€)"
                        value = {pricePerHour}
                        onChange = {(e) => setPricePerHour(e.target.value)}
                        className = "p-2 rounded bg-zinc-800 text-white outline-none"
                        required
                    />
                </div>
                <button 
                    type = "submit"
                    className = "bg-brand-accent hover:bg-brand-accent text-black px-4 py-2 rounded font-semibold"
                >
                    Δημιουργία Γηπέδου
                </button>
            </form>

            {/*Λιστα με ποια γηπεδα υπαρχουν*/}
            <div className = "space-y-3 relative z-10">
                {courts.map((court) => (
                    <div key = {court.id} className = "bg-brand-surface p-4 rounded-lg">
                        {editingId === court.id ? (
                            //Λειτουργια επεξεργασίας
                            <div className = "grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                                <input
                                    type = "text"
                                    value = {editName}
                                    onChange = {(e) => setEditName(e.target.value)}
                                    className = "p-2 rounded bg-zinc-800 text-white outline-none"
                                />
                                <select
                                    value = {editType}
                                    onChange = {(e) => setEditType(e.target.value)}
                                    className = "p-2 rounded bg-zinc-800 text-white outline-none"
                                >
                                    <option value = "PADEL">PADEL</option>
                                    <option value = "TENNIS">TENNIS</option>
                                    <option value = "5X5">5x5</option>
                                </select>
                                <input
                                    type = "number"
                                    step = "0.5"
                                    min = "0"
                                    value = {editPrice}
                                    onChange = {(e) => setEditPrice(e.target.value)}
                                    className = "p-2 rounded bg-zinc-800 text-white outline-none"
                                />
                            </div>
                        ) : (
                            //Κανονική πρβολη
                            <div className = "flex justify-between items-center">
                                <div>
                                    <h3 className = "text-white font-semibold">{court.name}</h3>
                                    <p className = "text-brand-accent text-sm">{court.type}</p>
                                    <p className = "text-slate-400 ext-sm">{court.pricePerHour}€ / ώρα</p>
                                </div>
                            </div>
                        )}

                        <div className = "flex gap-2 mt-2">
                            {editingId === court.id ? (
                                <>
                                    <button 
                                        onClick = {() => handleUpdate(court.id)}
                                        className = "bg-brand-accent hover:bg-zinc-600 text-black px-3 py-1.5 rounded text-sm"
                                    >
                                        Αποθήκευση
                                    </button>
                                    <button
                                        onClick = {cancelEditing}
                                        className = "bg-zinc-700 hover:bg-zinc-600 text-white px-3 py-1.5 rounded text-sm"
                                    >
                                        Ακύρωση
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        onClick = {() => startEditing(court)}
                                        className = "bg-zinc-700 hover:bg-zinc-600 text-white px-3 py-1.5 rounded text-sm"
                                    >
                                        Επεξεργασία
                                    </button>
                                    <button
                                        onClick = {() => handleDelete(court.id)}
                                        className = "bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm"
                                    >
                                        Διαγραφή
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {courts.length === 0 && !error && (
                <p className = "text-slate-400">Δεν έχεις δημιουργήσει ακόμα κανένα γήπεδο</p>
            )}
        </div>
    )
}

export default MyCourtPage