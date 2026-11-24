import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png";



function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('PLAYER')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    if (password !== confirmPassword) {
      setError('Οι κωδικοί δεν ταιριάζουν')
      return
    }

    try {
      await apiClient.post('/auth/register', { fullName, email, phone, password, role })
      // Μετα απο επιτυχη εγγραφη μας παει στο login για συνδεση
      navigate('/login')
    } catch (err) {
      setError(err.response?.data?.message || 'Σφαλμα εγγραφης')
    }
  }

    return (
    <div className="relative min-h-screen flex flex-col md:flex-row bg-brand-bg overflow-hidden">
      
      {/* διαγώνιες γραμμές γηπέδου — τώρα σε όλη τη σελίδα */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(115deg, #f4f4f1 0 1px, transparent 1px 64px)',
        }}
      />

      {/* ---------- BRAND PANEL ---------- */}
      <div
        className="relative flex-none md:basis-[46%] overflow-hidden flex flex-col justify-between
                   p-8 md:p-11 min-h-[280px] md:min-h-screen bg-brand-surface
                   [clip-path:polygon(0_0,100%_0,100%_88%,0_100%)]
                   md:[clip-path:polygon(0_0,100%_0,84%_100%,0%_100%)]"
      >
        {/* watermark "8" */}
        <span
          className="hidden sm:block absolute top-20 -right-6 md:top-auto md:-right-10 md:-bottom-32 select-none pointer-events-none
                     font-['Oswald'] font-bold leading-none text-brand-accent/35
                     text-[130px] md:text-[650px]"
        >
          8
        </span>

        {/* top: logo */}
        <div className="relative z-10 flex items-center gap-2.5">
          <img src={logo} alt="elev8 Padel Club" className="h-30 w-auto -ml-10" />
          <span className="ml-auto text-[11px] font-semibold tracking-[10px] uppercase text-zinc-400">
            Elevate your game
          </span>
        </div>

        {/* middle: headline + smash animation */}
        <div className="relative z-10">
          <h1 className="font-['Oswald'] font-bold uppercase tracking-wide text-white leading-[1.02]
                         text-[34px] md:text-[52px] mb-4">
            Μπες στο<br />
            <span className="text-brand-accent">παιχνιδι.</span>
          </h1>
          <p className="text-[15px] text-zinc-400 max-w-[380px] leading-relaxed">
            Κλείσε γήπεδο, βρες παρέα και μπες σε ματς με ενα κλικ. <br />Μπες στη κοινότητα του <span className="text-brand-accent/80 font-semibold">elev8</span> τώρα!
          </p>

          {/* smash graphic — κρύβεται σε πολύ μικρές οθόνες */}
          <div className="hidden sm:block relative h-[130px] mt-9">
            <span className="absolute top-0 left-1.5 w-4 h-4 rounded-full bg-brand-accent
                             shadow-[0_0_24px_2px_rgba(163,230,53,0.55)] animate-bob motion-reduce:animate-none" />
            <svg className="absolute top-0 left-0" width="60" height="140" viewBox="0 0 60 140">
              <path
                d="M14 8 C 10 40, 20 70, 14 100"
                fill="none"
                stroke="rgba(163,230,53,0.4)"
                strokeWidth="2"
                strokeDasharray="4 7"
                strokeLinecap="round"
                className="animate-dash motion-reduce:animate-none"
              />
            </svg>
            <div className="absolute bottom-3 left-0 w-[180px] h-2.5 rounded-sm origin-left -rotate-[18deg] bg-gradient-to-r from-brand-accent to-transparent" />
          </div>
        </div>

        <div className="relative z-10 text-[12px] text-zinc-400 hidden md:block">
          © elev8 Padel Club — Αθήνα - Πάτρα - Ρέθυμνο
        </div>
      </div>

      {/* ---------- FORM PANEL ---------- */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-10 md:-ml-[6%] md:-mt-0 -mt-8">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[400px] bg-brand-surface border border-white/10 rounded-2xl
                     px-8 py-9 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)]"
        >
          <h1 className="font-['Oswald'] font-semibold uppercase tracking-wide text-2xl text-white mb-1">
            Εγγραφη
          </h1>
          <p className="text-[13px] text-zinc-400 mb-6">
            Δημιούργησε τον λογαριασμό σου
          </p>

          {error && (
            <p className="text-red-400 text-sm mb-4 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Field label="Ονοματεπώνυμο">
            <input
              type="text"
              placeholder="π.χ. Γιώργος Παπαδόπουλος"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="field-input"
              required
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input"
              required
            />
          </Field>

          <Field label="Τηλέφωνο">
            <input
              type="tel"
              placeholder="69XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              pattern="[0-9+\s]{10,}"
              className="field-input"
              required
            />
          </Field>

          <Field label="Κωδικός" hint="Τουλάχιστον 8 χαρακτήρες">
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input"
              required
              minLength={8}
            />
          </Field>

          <Field 
            label="Επιβεβαίωση κωδικού"
            hint={confirmPassword && password !== confirmPassword ? 'Οι κωδικοί δεν ταιριάζουν' : undefined}
          >
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`field-input ${
                confirmPassword && password !== confirmPassword ? '!border-red-400/60' : ''
              }`}
              required
              minLength={8}
            />
          </Field>

          <div className="mb-5">
            <label className="block text-[11px] font-semibold tracking-[1.5px] uppercase text-zinc-400 mb-2">
              Ρόλος
            </label>
            <div className="flex gap-2">
              <RoleOption
                id="role-player"
                label="Παίκτης"
                checked={role === 'PLAYER'}
                onChange={() => setRole('PLAYER')}
              />
              <RoleOption
                id="role-owner"
                label="Ιδιοκτήτης"
                checked={role === 'OWNER'}
                onChange={() => setRole('OWNER')}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-brand-accent hover:bg-brand-accent-hover active:scale-[0.98] transition
                       text-black font-bold uppercase tracking-wide text-sm rounded-lg py-3 cursor-pointer"
          >
            Εγγραφή →
          </button>

          <p className="text-center text-[13px] text-zinc-400 mt-5">
            Έχεις ήδη λογαριασμό;{' '}
            <Link to="/login" className="text-brand-accent font-semibold hover:underline">
              Σύνδεση
            </Link>
          </p>
        </form>
      </div>
      {/* Copyright μόνο για mobile — στο τελος ολης της σελιδας */}
      <div className="relative z-10 text-center text-[12px] text-zinc-400 py-5 md:hidden">
        © elev8 Padel Club — Αθήνα · Πάτρα · Ρέθυμνο
      </div>
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <div className="mb-4">
      <label className="block text-[11px] font-semibold tracking-[1.5px] uppercase text-zinc-400 mb-2">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-zinc-500 mt-1.5">{hint}</p>}
    </div>
  )
}

function RoleOption({ id, label, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className={`flex-1 text-center text-[12.5px] font-semibold rounded-lg border py-2.5 px-2 cursor-pointer transition
        ${checked
          ? 'bg-brand-accent/15 border-brand-accent text-brand-accent'
          : 'bg-[#202226] border-[#2b2c30] text-zinc-400'}`}
    >
      <input
        type="radio"
        id={id}
        name="role"
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {label}
    </label>
  )
}

export default RegisterPage