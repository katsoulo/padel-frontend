import { useState, useEffect, useRef } from "react";
import { Ban, Trash2, CalendarDays } from "lucide-react";
import apiClient from "../api/client";
import ModalShell from "./ModalShell";
import Field from "./Field";
import ErrorBox from "./ErrorBox";
import {
    BLOCK_PRESETS, EMPTY_END, HOURS, MINUTES, firstOpenSlot, formatBlockDate, formatBlockTime, greekToIso, isBlockActive, isoToGreek,
    joinDateTime, maskGreekDate, splitDateTime,
} from "../utils/courtBlocks";

const INPUT = "h-11 w-full px-3 rounded-[10px] bg-zinc-900/80 text-white text-sm placeholder:text-zinc-500 border border-zinc-700 focus:border-brand-accent focus:outline-none transition-colors [color-scheme:dark]"


//Πεδίο ημερομηνίας ΗΗ/ΜΜ/ΕΕΕΕ: γράφεις τα ψηφία και μπαίνουν μόνα τους οι κάθετοι, ή πατάς το εικονίδιο για ημερολόγιο.
//value/onChange δουλεύουν με 'YYYY-MM-DD' (ή '' όσο η ημερομηνία δεν είναι πλήρης/έγκυρη)
function DateField({ value, onChange, min }) {
    const [text, setText] = useState(() => isoToGreek(value))
    const pickerRef = useRef(null)

    //Όταν η τιμή αλλάξει απ' έξω (π.χ. από τις έτοιμες επιλογές), ενημερώνουμε το κείμενο
    useEffect(() => {
        if (value !== greekToIso(text)) setText(isoToGreek(value))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value])

    const handleType = (e) => {
        const masked = maskGreekDate(e.target.value)
        setText(masked)
        onChange(greekToIso(masked))
    }

    //Πλήρης ημερομηνία που δεν υπάρχει (π.χ. 31/02/2026) -> κόκκινο περίγραμμα
    const invalid = text.length === 10 && !greekToIso(text)

    const openPicker = () => {
        try { pickerRef.current?.showPicker() } catch { pickerRef.current?.focus() }
    }

    return (
        <div className="relative">
            <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
                value={text}
                onChange={handleType}
                aria-invalid={invalid}
                className={`${INPUT} pr-10 ${invalid ? '!border-red-500' : ''}`}
                required
            />
            <button
                type="button"
                onClick={openPicker}
                aria-label="Άνοιγμα ημερολογίου"
                className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-slate-400 transition-colors hover:text-brand-accent"
            >
                <CalendarDays size={16} />
            </button>
            {/* Κρυφό native πεδίο, μόνο για το ημερολόγιο */}
            <input
                ref={pickerRef}
                type="date"
                tabIndex={-1}
                aria-hidden="true"
                min={min}
                value={value}
                onChange={(e) => { onChange(e.target.value); setText(isoToGreek(e.target.value)) }}
                className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0 [color-scheme:dark]"
            />
        </div>
    )
}


//Ημερομηνία + ώρα (24ωρο) + λεπτά ως ξεχωριστά πεδία. value: { date, hour, minute }
function DateTimeFields({ value, onChange, min }) {
    const set = (patch) => onChange({ ...value, ...patch })
    const SELECT = `${INPUT} w-16 cursor-pointer px-2 text-center`

    return (
        <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
            <DateField value={value.date} min={min} onChange={(date) => set({ date })} />
            <select value={value.hour} onChange={(e) => set({ hour: e.target.value })} aria-label="Ώρα" className={SELECT}>
                {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            <span className="text-slate-500">:</span>
            <select value={value.minute} onChange={(e) => set({ minute: e.target.value })} aria-label="Λεπτά" className={SELECT}>
                {MINUTES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
        </div>
    )
}

//Modal για να ορίσει ο owner περίοδο μη διαθεσιμότητας ενός γηπέδου (εργασίες, συντήρηση κτλ) και να δει/άρει τις υπάρχουσες
//court: το γήπεδο με το court.blocks (τρέχουσες/μελλοντικές περίοδοι) - onChanged: ξαναφορτώνει τη λίστα γηπέδων του parent
function CourtBlockModal({ court, onClose, onChanged }) {
    const [from, setFrom] = useState(() => splitDateTime(firstOpenSlot()))
    const [to, setTo] = useState(EMPTY_END)
    const [reason, setReason] = useState('')
    const [saving, setSaving] = useState(false)
    const [removingId, setRemovingId] = useState(null)
    const [error, setError] = useState('')
    const [conflicts, setConflicts] = useState([])

    //Κλείσιμο με Escape
    useEffect(() => {
        const handleKey = (e) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', handleKey)
        return () => window.removeEventListener('keydown', handleKey)
    }, [onClose])

    const applyPreset = (preset) => {
        const [a, b] = preset.range()
        setFrom(splitDateTime(a))
        setTo(splitDateTime(b))
        setError('')
        setConflicts([])
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setConflicts([])

        const start = joinDateTime(from)
        const end = joinDateTime(to)

        if (!start || !end) {
            setError('Συμπλήρωσε από πότε και μέχρι πότε')
            return
        }
        if (end <= start) {
            setError('Η λήξη πρέπει να είναι μετά την έναρξη')
            return
        }

        setSaving(true)
        try {
            await apiClient.post(`/courts/${court.id}/blocks`, {
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                reason: reason.trim() || undefined,
            })
            setTo(EMPTY_END)
            setReason('')
            onChanged()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τον ορισμό μη διαθεσιμότητας')
            //Αν υπάρχουν κρατήσεις μέσα στο διάστημα, το backend τις στέλνει για να τις δείξουμε
            setConflicts(err.response?.data?.conflicts || [])
        } finally {
            setSaving(false)
        }
    }

    const handleRemove = async (blockId) => {
        setError('')
        setRemovingId(blockId)
        try {
            await apiClient.delete(`/courts/${court.id}/blocks/${blockId}`)
            onChanged()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την άρση')
        } finally {
            setRemovingId(null)
        }
    }

    const blocks = court.blocks ?? []

    return (
        <ModalShell title={`Μη διαθεσιμότητα · ${court.name}`} onClose={onClose}>
            <div className="max-h-[75vh] overflow-y-auto p-5">
                {/* Υπάρχουσες περίοδοι */}
                {blocks.length > 0 && (
                    <div className="mb-5">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Ενεργές & προγραμματισμένες</p>
                        <ul className="flex flex-col gap-2">
                            {blocks.map((b) => {
                                const active = isBlockActive(b)
                                return (
                                    <li
                                        key={b.id}
                                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                                            active ? 'border-red-500/40 bg-red-500/10' : 'border-amber-500/30 bg-amber-500/10'
                                        }`}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className={`text-xs font-semibold ${active ? 'text-red-300' : 'text-amber-300'}`}>
                                                {active ? 'Κλειστό τώρα' : 'Προγραμματισμένο'}
                                            </p>
                                            <p className="text-slate-200">
                                                {formatBlockDate(b.startTime)} → {formatBlockDate(b.endTime)}
                                            </p>
                                            {b.reason && <p className="mt-0.5 truncate text-xs text-slate-400">{b.reason}</p>}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleRemove(b.id)}
                                            disabled={removingId === b.id}
                                            aria-label="Άρση μη διαθεσιμότητας"
                                            title="Άρση (το γήπεδο ξανανοίγει)"
                                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 text-slate-400 transition-colors hover:border-red-500/60 hover:text-red-400 disabled:opacity-50"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                )}

                {/* Νέα περίοδος */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Νέα περίοδος</p>

                    <div className="flex flex-wrap gap-2">
                        {BLOCK_PRESETS.map((p) => (
                            <button
                                key={p.label}
                                type="button"
                                onClick={() => applyPreset(p)}
                                className="cursor-pointer rounded-full border border-zinc-700 px-3 py-1 text-xs text-slate-300 transition-colors hover:border-brand-accent hover:text-brand-accent"
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <Field label="Από">
                        <DateTimeFields value={from} onChange={setFrom} />
                    </Field>
                    <Field label="Μέχρι">
                        <DateTimeFields value={to} onChange={setTo} min={from.date} />
                    </Field>
                    <Field label="Λόγος (προαιρετικό)">
                        <input
                            type="text"
                            maxLength={200}
                            placeholder="π.χ. Εργασίες συντήρησης"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className={INPUT}
                        />
                    </Field>

                    {error && <ErrorBox text={error} />}

                    {/* Κρατήσεις που εμποδίζουν: ο owner πρέπει πρώτα να τις μετακινήσει ή να τις ακυρώσει */}
                    {conflicts.length > 0 && (
                        <ul className="flex flex-col gap-1 rounded-lg border border-zinc-700 bg-zinc-900/60 p-3 text-xs text-slate-300">
                            {conflicts.map((c) => (
                                <li key={c.id}>
                                    {formatBlockDate(c.startTime)} – {formatBlockTime(c.endTime)}
                                    {' · '}
                                    {c.player?.fullName || c.guestName || 'Κράτηση'}
                                </li>
                            ))}
                            <li className="pt-1 text-slate-500">Μετακίνησε ή ακύρωσέ τες από τις «Κρατήσεις μου» και δοκίμασε ξανά.</li>
                        </ul>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-gradient-to-br from-brand-accent to-lime-500 text-sm font-semibold text-black shadow-md shadow-brand-accent/20 transition-shadow hover:shadow-lg hover:shadow-brand-accent/40 disabled:opacity-60"
                    >
                        <Ban size={16} />
                        {saving ? 'Αποθήκευση...' : 'Κλείσιμο γηπέδου'}
                    </button>
                </form>
            </div>
        </ModalShell>
    )
}

export default CourtBlockModal