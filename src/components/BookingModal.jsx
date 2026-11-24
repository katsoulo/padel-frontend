import { useState, useEffect } from "react";
import { X, CalendarDays, Timer, Clock, CheckCircle2 } from "lucide-react";
import apiClient from "../api/client";
import { getCourtImage } from "../utils/courtImages";
import { unavailableSlots } from "../utils/bookingSlots";

// Ωράριο του club (πρώτη ώρα έναρξης και ώρα κλεισίματος)
const OPENING_HOUR = 8
const CLOSING_HOUR = 23

const START_HOURS = Array.from(
    { length: CLOSING_HOUR - OPENING_HOUR },
    (_, i) => String(OPENING_HOUR + i).padStart(2, '0')
)
const MINUTES = ['00', '15', '30', '45']

const DURATIONS = [
    { value: '60', label: '1 ώρα' },
    { value: '90', label: '1.5 ώρα' },
    { value: '120', label: '2 ώρες' },
]

//Σημερινή ημερομηνία στην τοπική ζώνη ώρας
function getTodayString() {
    const d = new Date()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${d.getFullYear()}-${month}-${day}`
}

//Δείχνει μόνο την ώρα (π.χ. 18:30)
function formatTime(dateOrIso) {
    return new Date(dateOrIso).toLocaleTimeString('el-GR', {
        hour: '2-digit', minute: '2-digit', hour12: false,
    })
}

function BookingModal({ court, onClose }) {
    const [date, setDate] = useState('')
    const [hour, setHour] = useState('')
    const [minute, setMinute] = useState('00')
    const [duration, setDuration] = useState('60')
    const [bookedSlots, setBookedSlots] = useState([])
    const [loadingSlots, setLoadingSlots] = useState(false)
    const [refreshKey, setRefreshKey] = useState(0)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    //Φόρτωση κλεισμένων ωρών όταν αλλάζει η ημερομηνία
    useEffect(() => {
        if (!date) {
            setBookedSlots([])
            return
        }
        let cancelled = false
        setLoadingSlots(true)
        apiClient
            .get(`/courts/${court.id}/availability`, { params: { date } })
            .then((res) => { if (!cancelled) setBookedSlots(unavailableSlots(res.data)) })
            .catch(() => { if (!cancelled) setError('Δεν ήταν δυνατή η φόρτωση διαθεσιμότητας') })
            .finally(() => { if (!cancelled) setLoadingSlots(false) })
        return () => { cancelled = true }
    }, [date, court.id, refreshKey])

    //Κλείσιμο με Escape και κλείδωμα του scroll της σελίδας πίσω από το modal
    useEffect(() => {
        const handleKey = (e) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', handleKey)
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', handleKey)
            document.body.style.overflow = prevOverflow
        }
    }, [onClose])

    const durationMin = parseInt(duration)

    //Για μια ώρα έναρξης (hh:mm) επιστρέφει το διάστημα και αν είναι διαθέσιμο
    const getSlot = (hh, mm) => {
        const start = new Date(`${date}T${hh}:${mm}:00`)
        const end = new Date(start.getTime() + durationMin * 60000)

        const beyondClosing = parseInt(hh) * 60 + parseInt(mm) + durationMin > CLOSING_HOUR * 60
        const past = start < new Date()
        //Επικάλυψη: η νέα κράτηση ξεκινά πριν τελειώσει μια υπάρχουσα ΚΑΙ τελειώνει μετά την αρχή της
        const taken = bookedSlots.some(
            (b) => start < new Date(b.endTime) && end > new Date(b.startTime)
        )
        return { start, end, disabled: beyondClosing || past || taken }
    }

    const pickerReady = Boolean(date) && !loadingSlots

    //Μια ώρα είναι απενεργοποιημένη όταν κανένα από τα 4 λεπτά της δεν είναι διαθέσιμο
    const isHourDisabled = (h) => pickerReady && MINUTES.every((m) => getSlot(h, m).disabled)
    const isMinuteDisabled = (m) => pickerReady && hour !== '' && getSlot(hour, m).disabled

    const selectedSlot = pickerReady && hour ? getSlot(hour, minute) : null
    const canSubmit = selectedSlot && !selectedSlot.disabled

    const total = ((Number(court.pricePerHour) * durationMin) / 60).toFixed(2)

    const handleDateChange = (e) => {
        setDate(e.target.value)
        setHour('')
        setMinute('00')
        setError('')
    }

    const handleDurationChange = (value) => {
        setDuration(value)
        setHour('')
        setMinute('00')
        setError('')
    }

    //Όταν αλλάζει η ώρα, αν τα τρέχοντα λεπτά δεν είναι διαθέσιμα πηγαίνουμε στα πρώτα διαθέσιμα
    const handleHourChange = (e) => {
        const newHour = e.target.value
        setHour(newHour)
        setError('')
        if (newHour && getSlot(newHour, minute).disabled) {
            const firstFree = MINUTES.find((m) => !getSlot(newHour, m).disabled)
            if (firstFree) setMinute(firstFree)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting || success) return

        if (!date || !hour) {
            setError('Συμπλήρωσε ημερομηνία και ώρα')
            return
        }
        const slot = getSlot(hour, minute)
        if (slot.disabled) {
            setError('Η ώρα που διάλεξες δεν είναι διαθέσιμη')
            return
        }

        setError('')
        setSubmitting(true)
        try {
            await apiClient.post('/bookings/register', {
                courtId: court.id,
                startTime: slot.start.toISOString(),
                endTime: slot.end.toISOString(),
            })
            setSuccess(true)
            setTimeout(onClose, 1500)
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την κράτηση')
            //Ξαναφορτώνουμε τη διαθεσιμότητα, μπορεί να πρόλαβε κάποιος άλλος την ώρα
            setHour('')
            setRefreshKey((k) => k + 1)
        } finally {
            setSubmitting(false)
        }
    }

    const labelClass = "mb-2 flex items-center gap-2 text-sm text-slate-300"
    const inputClass =
        "w-full cursor-pointer rounded bg-zinc-800 p-2 text-white outline-none transition-shadow focus:ring-2 focus:ring-brand-accent/50 disabled:cursor-not-allowed disabled:opacity-50"

    return (
        // Backdrop: bottom sheet στο κινητό, κεντραρισμένο modal σε μεγαλύτερες οθόνες
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-zinc-800 bg-brand-surface shadow-xl shadow-black/40 ring-1 ring-brand-accent/20"
            >
                {/* Mini hero */}
                <div className="relative h-32 w-full overflow-hidden sm:h-40">
                    <img
                        src={getCourtImage(court)}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-brand-surface" />

                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute right-3 top-3 z-10 cursor-pointer rounded-full bg-black/30 p-1.5 text-white/80 transition-colors hover:bg-black/50 hover:text-white"
                        aria-label="Κλείσιμο"
                    >
                        <X size={18} />
                    </button>

                    <div className="relative flex h-full flex-col items-center justify-center px-4 text-center">
                        <h2 className="text-lg font-bold text-white drop-shadow-md sm:text-xl">{court.name}</h2>
                        <p className="mt-1 text-xs text-slate-300 drop-shadow-md sm:text-sm">
                            {court.type} · {court.pricePerHour}€/ώρα
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    {success && (
                        <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-700/50 bg-green-900/40 p-3 text-green-300">
                            <CheckCircle2 size={18} className="shrink-0" />
                            <p className="text-sm">Η κράτηση έγινε επιτυχώς!</p>
                        </div>
                    )}
                    {error && (
                        <div className="mb-4 rounded-lg border border-red-700/40 bg-red-900/30 p-3 text-sm text-red-300">
                            {error}
                        </div>
                    )}

                    <label className={labelClass}>
                        <CalendarDays size={16} className="text-brand-accent" />
                        Ημερομηνία
                    </label>
                    <div className="relative mb-4">
                        <input
                            type="date"
                            value={date}
                            onChange={handleDateChange}
                            min={getTodayString()}
                            className={`${inputClass} [color-scheme:dark]`}
                            required
                        />
                        {/* Στο κινητό το κενό date input δεν δείχνει τίποτα, οπότε βάζουμε εμείς placeholder */}
                        {!date && (
                            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 sm:hidden">
                                ηη/μμ/εεεε
                            </span>
                        )}
                    </div>

                    <label className={labelClass}>
                        <Timer size={16} className="text-brand-accent" />
                        Διάρκεια
                    </label>
                    <div className="mb-4 grid grid-cols-3 gap-2">
                        {DURATIONS.map((d) => {
                            const isSelected = d.value === duration
                            return (
                                <button
                                    key={d.value}
                                    type="button"
                                    onClick={() => handleDurationChange(d.value)}
                                    className={`cursor-pointer rounded py-2 text-sm font-medium transition-colors ${
                                        isSelected
                                            ? 'bg-brand-accent text-black'
                                            : 'border border-zinc-700 text-slate-200 hover:border-brand-accent/60 hover:text-white'
                                    }`}
                                >
                                    {d.label}
                                </button>
                            )
                        })}
                    </div>

                    <label className={labelClass}>
                        <Clock size={16} className="text-brand-accent" />
                        Ώρα έναρξης
                    </label>
                    <div className="mb-3 flex gap-2">
                        <select
                            value={hour}
                            onChange={handleHourChange}
                            disabled={!pickerReady}
                            className={`${inputClass} w-1/2`}
                            required
                        >
                            <option value="">{date ? (loadingSlots ? 'Φόρτωση...' : 'Ώρα') : 'Ώρα'}</option>
                            {START_HOURS.map((h) => (
                                <option key={h} value={h} disabled={isHourDisabled(h)}>{h}</option>
                            ))}
                        </select>
                        <select
                            value={minute}
                            onChange={(e) => setMinute(e.target.value)}
                            disabled={!pickerReady || !hour}
                            className={`${inputClass} w-1/2`}
                        >
                            {MINUTES.map((m) => (
                                <option key={m} value={m} disabled={isMinuteDisabled(m)}>{m}</option>
                            ))}
                        </select>
                    </div>

                    {/* Κλεισμένες ώρες της ημέρας, ώστε να φαίνεται γιατί κάποιες επιλογές είναι απενεργοποιημένες */}
                    {pickerReady && (
                        bookedSlots.length === 0 ? (
                            <p className="mb-4 text-sm text-brand-accent">Το γήπεδο είναι ελεύθερο όλη μέρα!</p>
                        ) : (
                            <div className="mb-4">
                                <p className="mb-1 text-xs text-slate-400">Κλεισμένες ώρες:</p>
                                <div className="flex flex-wrap gap-2">
                                    {bookedSlots.map((slot, i) => (
                                        <span
                                            key={i}
                                            title={slot.blocked ? (slot.reason || 'Μη διαθέσιμο') : undefined}
                                            className={`rounded px-2 py-1 text-xs ${slot.blocked ? 'bg-amber-900/40 text-amber-300' : 'bg-red-900/40 text-red-300'}`}
                                        >
                                            {slot.blocked && 'Εκτός λειτουργίας · '}
                                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )
                    )}

                    {canSubmit && (
                        <div className="mb-4 flex items-center justify-between rounded-lg bg-zinc-800/60 px-3 py-2 text-sm">
                            <span className="text-slate-400">
                                {formatTime(selectedSlot.start)} - {formatTime(selectedSlot.end)}
                            </span>
                            <span className="font-semibold text-white">{total}€</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={!canSubmit || submitting || success}
                        className="w-full cursor-pointer rounded bg-brand-accent p-3 font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? 'Γίνεται κράτηση...' : 'Επιβεβαίωση Κράτησης'}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default BookingModal