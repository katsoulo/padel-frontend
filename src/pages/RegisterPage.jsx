import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";

function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] =  useState('')
  const [role, setRole] =  useState('PLAYER')
  const [error, setError] =  useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await apiClient.post('/auth/register', {fullName, email, password, role})
      //Μετα απο επιτυχη εγγραφη μας παει στο llogin για συνδεση
      navigate('/login')
    } catch (err) {
      setError (err.response?.data?.message || 'Σφαλμα εγγραφης')
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center">
      <form onSubmit={handleSubmit} className="bg-brand-surface p-8 rounded-lg w-80">
        <h1 className="text-2xl font-bold text-white mb-6">Εγγραφή</h1>
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        <input
          type="text"
          placeholder="Ονοματεπώνυμο"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full p-2 mb-3 rounded bg-zinc-800 text-white outline-none"
          required
        />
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
          placeholder="Κωδικός (τουλάχιστον 8 χαρακτήρες)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 mb-3 rounded bg-zinc-800 text-white outline-none"
          required
          minLength={8}
        />

        <div className="mb-4">
          <label className="text-slate-300 text-sm block mb-2">Ρόλος</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full p-2 rounded bg-zinc-800 text-white outline-none"
          >
            <option value="PLAYER">Παίκτης</option>
            <option value="OWNER">Ιδιοκτήτης γηπέδου</option>
          </select>
        </div>

        <button type="submit" className="w-full bg-brand-accent hover:bg-brand-accent-hover text-black p-2 rounded font-semibold cursor-pointer">
          Εγγραφή
        </button>
        <p className="text-slate-400 text-sm mt-4 text-center">
          Έχεις ήδη λογαριασμό; <Link to="/login" className="text-brand-accent">Σύνδεση</Link>
        </p>
      </form>
    </div>
  )
}

export default RegisterPage