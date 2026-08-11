import { useLocation, useNavigate, Link } from "react-router-dom";

function BookingDetailPage() {
    const location = useLocation()
    const navigate = useNavigate()
    const item = location.state?.item
    
    const formatDateTime = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Aν ο χρηστης μπηκε κατευθειαν στο URL(χωρις να ερθει απο κλικ στη λιστα) δεν εχουμε δεδομενα τον στελνουμ πισω
    if (!item) {
        return (
            <div className = "min-h-screen bg-brannd-bg p-8 flex flex-col items-center">
                <p className = "text-slate-400 mb-4">Δεν βρέθηκαν στοιχεια για αυτή την κρατηση</p>
                <Link to = "/my-bookings" className = "text-brand-accent"> Πίσω στις Κρατήσεις μου</Link>
            </div>
        )
    }

    const raw = item.raw

    //To matchRequest υπαρχει ειτε γιατι το item ειναι ενα matchRequest (joined)
    //ειτε γιατι το booking μας εχει συνδεδεμενο matchRequest(δικο μας αιτημα)
    const matchRequest = item.isJoined ? raw : raw.matchRequest

    return (
        <div className = "min-h-screen bg-brand-bg p-8 flex flex-col items-center">
            <div className = "w-full max-w-lg">
                <button onClick = {() => navigate(-1)} className = "text-brand-accent block mb-6 cursor-pointer">
                    Πίσω
                </button>

                {/* Βασικα στοιχεια γηπεδου/ωρας */}
                <div className = "bg-brand-surface p-6 rounde-lg mb-4">
                    <h1 className = "text-white text-xl font-bold mb-1">{item.courtName}</h1>
                    <p className = "text-slate-400 text-sm">
                        {formatDateTime(item.startTime)}
                        {item.endTime && ` - ${formatDateTime(item.endTime)}`}
                    </p>
                    {item.isJoined && (
                        <p className = "text-slate-500 text-sm mt-1">
                            Δημιουργός:{' '}
                            <Link to ={`/players/${matchRequest.creator.id}`} className="text-brand-accent hover:underline">
                                {matchRequest.creator.fullName}
                            </Link>
                        </p>
                    )}
                </div>

                {/* Αν υπαρχει ανοιχτο αιτημα(matchRequest) δειχνουμε συμμετεχοντες και θεσεις */}
                {matchRequest && (
                    <div className = "bg-brand-surface p-6 rounded-lg">
                        <h2 className = "text-white font-semibold mb-3">Συμμετέχοντες</h2>

                        {(() => {
                            //Συνολικες θεσεις= δημιουργος και οσοι ακομα ζητηθηκαν
                            const totalSpots = matchRequest.playersNeeded + 1
                            const filledSpots = matchRequest.participants.length
                            return (
                                <>
                                    <div className = "flex justify-between items-center mb-2">
                                        <span className = "text-brand-accent font-semibold text-sm">
                                            {matchRequest.status === 'FULL' ? 'Oι θέσεις γέμισαν!' : `Χρειάζονται ακόμα ${totalSpots - filledSpots} παίκτες`}
                                        </span>
                                        <span className = "text-slate-500 text-sm">{filledSpots}/ {totalSpots} γεμάτες</span>
                                    </div>
                                    
                                    {/* Μπαρα προοδου ποσες θεσεις έχουν γεμίσει */}
                                    <div className = "w-full bg-zinc-800 rounded-full h-2 mb-4">
                                        <div 
                                            className = "bg-brand-accent h-2 rounded-full"
                                            style = {{ width: `${(filledSpots / totalSpots) * 100}%`}}
                                        />
                                    </div>
                                </>
                            ) 
                        })()}
                        
                        {/* Λίστα συμμετεχόντων, clickable προς το προφίλ του καθενός */}
                        <div className = "space-y-2">
                            {matchRequest.participants.map((p) => (
                                <Link   
                                    key = {p.id}
                                    to = {`/players/${p.user.id}`}
                                    className = "flex justify-between items-center bg-zinc-800 hover:bg-zinc-700 p-2 rounded text-sm"
                                >
                                    <span className = "text-white">{p.user.fullName}</span>
                                    <span className = "text-brand-accent">{p.user.rating}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Αν δεν υπάρχει matchRequest είναι απλη κανονικη κρατηση γηπεδου */}
                {!matchRequest && (
                    <div className = "bg-brand-surface p-6 rounded-lg">
                        <p className = "text-slate-400 text-sm">
                            Kανονική κράτηση γηπέδου - δεν συνδέεται με ανοιχτό αίτημα για ματς.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default BookingDetailPage