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
          Καλώς ήρθες, {user.fullName} <span className = "text-brand-access">({user.role})</span>
        </h1>
        <button onClick={handleLogout} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
          Αποσύνδεση
        </button>
      </div>
      <p className="text-slate-400">
        {user.role === 'PLAYER' && (
             <Link to="/courts" className="inline-block bg-brand-accent hover:bg-brand-accent-hover text-black px-4 py-2 rounded font-semibold">
                 Δες Γήπεδα
            </Link>
        )}
      </p>
    </div>
  )
}

export default DashboardPage
