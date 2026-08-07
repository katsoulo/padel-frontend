import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

function CourtsListPage() {
    const [courts, setCourts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, seError] = useState('')

    useEffect (() =>{
        apiClient
            .get('/courts/list')
            .then((res) => setCourts(res.data))
            .catch(() => seError('Δεν είναι δυνατη η φόρτωση των γηπέδων'))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>

    return (
        <div className="min-h-screen bg-brand-bg p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-white">Γήπεδα</h1>
        <Link to="/dashboard" className="text-brand-accent">← Πίσω στο Dashboard</Link>
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {courts.map((court) => (
          <div key={court.id} className="bg-brand-surface p-5 rounded-lg">
            <h2 className="text-white text-lg font-semibold mb-1">{court.name}</h2>
            <p className="text-brand-accent text-sm mb-2">{court.type}</p>
            <p className="text-slate-400 text-sm mb-4">{court.pricePerHour}€ / ώρα</p>
            <Link
              to={`/courts/${court.id}/book`}
              className="block text-center bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold"
            >
              Κράτηση
            </Link>
            <Link 
              to={`/courts/${court.id}/availability`}
              className = "block text-center mt-2 bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded font-semibold"
              >
                Δες διαθεσιμότητα
            </Link>
          </div>
        ))}
      </div>

      {courts.length === 0 && !error && (
        <p className="text-slate-400">Δεν υπάρχουν διαθέσιμα γήπεδα αυτή τη στιγμή.</p>
      )}
    </div>
  )
}

export default CourtsListPage