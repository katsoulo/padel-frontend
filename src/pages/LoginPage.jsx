import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import apiClient from '../api/client'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const response = await apiClient.post('/auth/login', { email, password })
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Αποτυχία σύνδεσης. Παρακαλώ δοκιμάστε ξανά.')
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center">
      <form onSubmit={handleSubmit} className="bg-brand-surface p-8 rounded-lg w-80">
        <h1 className="text-2xl font-bold text-white mb-6">Σύνδεση</h1>
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2 mb-3 rounded bg-zinc-800 text-white outline-none"
          required
        />
        <input
          type="password"
          placeholder="Κωδικός"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 mb-4 rounded bg-zinc-800 text-white outline-none"
          required
        />
        <button type="submit" className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold cursor-pointer">
          Σύνδεση
        </button>
        <p className="text-slate-400 text-sm mt-4 text-center">
          Δεν έχεις λογαριασμό; <Link to="/register" className="text-brand-accent">Εγγραφή</Link>
        </p>
      </form>
    </div>
  )
}

export default LoginPage