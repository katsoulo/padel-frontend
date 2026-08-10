import { Link, useNavigate } from "react-router-dom";

function DashboardPage() {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user'))

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
    }

    return (
        <div className="min-h-screen bg-brand-bg p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-white">
          Καλώς ήρθες, {user.fullName} <span className = "text-brand-accent">({user.role})</span>
        </h1>
        <button onClick={handleLogout} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 cursor-pointer">
          Αποσύνδεση
        </button>
      </div>
      <p className="text-slate-400">
        {user.role === 'PLAYER' && (
             <Link to="/courts" className="inline-block bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                 Δες Γήπεδα
            </Link>
        )}
        {user.role === 'PLAYER' && (
          <Link to = "/matches/request" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Ζήτησε Μάτς
          </Link>
        )}
        {user.role === 'PLAYER' && (
          <Link to = "/matches/open" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Ανοιχτές θέσεις
          </Link>
        )}
        {user.role === 'PLAYER' && (
          <Link to = "/my-bookings" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                Οι κρατήσεις μου
          </Link>
        )}
        {(user.role === 'OWNER' || user.role === 'PLAYER') && (
          <Link to = "/notifications" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Ειδοποιήσεις
          </Link>
        )}
        {user.role === 'OWNER' && (
          <Link to = "/my-court-bookings" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Κρατήσεις στα Γήπεδά μου
          </Link>
        )}
        {user.role === 'OWNER' && (
          <Link to = "/matches/register" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Καταγραφή Ματς
          </Link>
        )}
        {user.role === 'OWNER' && (
          <Link to ="/my-courts" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
            Tα γήπεδά μου
          </Link>
        )}
        <Link to = "/profile" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
          Το Προφίλ μου
        </Link>
        <Link to = "/leaderboard" className = "inline-block ml-3 bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
          Κατάταξη
        </Link>
      </p>
    </div>
  )
}

export default DashboardPage
