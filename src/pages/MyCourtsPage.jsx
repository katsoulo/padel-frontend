import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Check, X, Users, MapPin, LayoutGrid, Ban } from "lucide-react";
import apiClient from "../api/client";
import PageHero from "../components/PageHero";
import PageBackground from "../components/PageBackground";
import Card from "../components/Card";
import Field from "../components/Field";
import CourtBlockModal from "../components/CourtBlockModal";
import ErrorBox from "../components/ErrorBox";
import { getCourtImage } from "../utils/courtImages";
import { COURT_TYPES, getTypeStyle, getCapacity } from "../utils/courtTypes";
import { pickBadgeBlock, formatBlockDate } from "../utils/courtBlocks";

//Κοινό στυλ για τα πεδία της σελίδας (ίδιο με τα πεδία φίλτρων στις Κρατήσεις μου)
const INPUT = "h-11 w-full px-3 rounded-[10px] bg-zinc-900/80 text-white text-sm placeholder:text-zinc-500 border border-zinc-700 focus:border-brand-accent focus:outline-none transition-colors [color-scheme:dark]"
const HIDE_SPINNER = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"

//Επιλογή τύπου γηπέδου με κουμπιά αντί για dropdown
function TypePicker({ value, onChange }) {
    return (
        <div role="radiogroup" className="flex h-11 gap-1 rounded-[10px] border border-zinc-700 bg-zinc-900/80 p-1">
            {COURT_TYPES.map((t) => {
                const active = value === t.value
                return (
                    <button
                        key={t.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(t.value)}
                        className={`flex-1 cursor-pointer rounded-[7px] text-sm font-semibold transition-colors ${
                            active ? 'bg-brand-accent text-black' : 'text-slate-300 hover:bg-white/5'
                        }`}
                    >
                        {t.label}
                    </button>
                )
            })}
        </div>
    )
}

//Πεδίο τιμής με κατάληξη "€ / ώρα"
function PriceInput({ value, onChange, placeholder = "0" }) {
    return (
        <div className="relative">
            <input
                type="number"
                step="0.5"
                min="0"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`${INPUT} pr-20 ${HIDE_SPINNER}`}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-500">€ / ώρα</span>
        </div>
    )
}

//Κάρτα που φαίνεται όσο φορτώνουν τα γήπεδα
function CourtSkeleton() {
    return (
        <div className="animate-pulse overflow-hidden rounded-xl border border-zinc-800 bg-brand-surface">
            <div className="h-44 bg-zinc-800 sm:h-56" />
            <div className="space-y-3 p-4">
                <div className="h-4 w-2/3 rounded bg-zinc-800" />
                <div className="h-3 w-1/3 rounded bg-zinc-800" />
                <div className="h-9 rounded-lg bg-zinc-800" />
            </div>
        </div>
    )
}

function MyCourtPage() {
    const [courts, setCourts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    //Πεδία της φόρμας δημιουργίας νέου γηπέδου
    const [name, setName] = useState('')
    const [type, setType] = useState('PADEL')
    const [pricePerHour, setPricePerHour] = useState('')
    const [creating, setCreating] = useState(false)

    //Ποιο γήπεδο επεξεργαζόμαστε αυτή τη στιγμή (id), null αν κανένα
    const [editingId, setEditingId] = useState(null)
    const [editName, setEditName] = useState('')
    const [editType, setEditType] = useState('')
    const [editPrice, setEditPrice] = useState('')
    const [saving, setSaving] = useState(false)

    //Ποιο γήπεδο περιμένει επιβεβαίωση διαγραφής (id), null αν κανένα
    const [confirmDeleteId, setConfirmDeleteId] = useState(null)

    //Γήπεδο για το οποίο είναι ανοιχτό το modal μη διαθεσιμότητας (id), null αν κανένα
    const [blockingCourtId, setBlockingCourtId] = useState(null)

    //Φίλτρο τύπου πάνω από τη λίστα: 'ALL' ή τιμή τύπου (PADEL, TENNIS, 5X5)
    const [typeFilter, setTypeFilter] = useState('ALL')

    //Φορτώνει τη λίστα. Το loading (skeleton) φαίνεται μόνο στην πρώτη φόρτωση, όχι μετά από κάθε αλλαγή
    const loadCourts = () => {
        apiClient
            .get('/courts/my-courts')
            .then((res) => setCourts(res.data))
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση των γηπέδων σου'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadCourts()
    }, [])

    const handleCreate = async (e) => {
        e.preventDefault()
        setError('')

        if (!name.trim() || !type || !pricePerHour) {
            setError('Συμπλήρωσε όλα τα πεδία')
            return
        }

        setCreating(true)
        try {
            await apiClient.post('/courts/register', {
                name: name.trim(),
                type,
                pricePerHour: parseFloat(pricePerHour),
            })

            //Καθαρίζουμε τη φόρμα και ξαναφορτώνουμε τη λίστα
            setName('')
            setType('PADEL')
            setPricePerHour('')
            loadCourts()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά τη δημιουργία γηπέδου')
        } finally {
            setCreating(false)
        }
    }

    //Ανοίγει τη φόρμα επεξεργασίας με τα τρέχοντα στοιχεία του γηπέδου
    const startEditing = (court) => {
        setConfirmDeleteId(null)
        setEditingId(court.id)
        setEditName(court.name)
        setEditType(court.type)
        setEditPrice(String(court.pricePerHour))
    }

    const cancelEditing = () => setEditingId(null)

    const handleUpdate = async (courtId) => {
        setError('')
        if (!editName.trim() || !editPrice) {
            setError('Συμπλήρωσε όνομα και τιμή')
            return
        }

        setSaving(true)
        try {
            await apiClient.patch(`/courts/${courtId}`, {
                name: editName.trim(),
                type: editType,
                pricePerHour: parseFloat(editPrice),
            })
            setEditingId(null)
            loadCourts()
        } catch (err) {
            setError(err.response?.data?.message || 'Σφάλμα κατά την ενημέρωση')
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (courtId) => {
        setError('')
        try {
            await apiClient.delete(`/courts/${courtId}`)
            setConfirmDeleteId(null)
            loadCourts()
        } catch (err) {
            setConfirmDeleteId(null)
            setError(err.response?.data?.message || 'Σφάλμα κατά τη διαγραφή')
        }
    }

    //Το γήπεδο του modal παίρνεται πάντα από το state, ώστε μετά από κάθε αλλαγή να δείχνει τα φρέσκα blocks
    const blockingCourt = courts.find((c) => c.id === blockingCourtId) || null

    //Σειρά εμφάνισης: πρώτα ανά τύπο (όπως στα chips: Padel, Tennis, 5x5) και μετά αλφαβητικά
    const typeRank = (t) => { const i = COURT_TYPES.findIndex((x) => x.value === t); return i === -1 ? 99 : i }
    const sortedCourts = [...courts].sort(
        (a, b) => typeRank(a.type) - typeRank(b.type) || a.name.localeCompare(b.name, 'el', { numeric: true })
    )

    //Πόσα γήπεδα έχει ο owner συνολικά και ανά τύπο (για τα chips πάνω από τη λίστα)
    const countsByType = courts.reduce((acc, c) => ({ ...acc, [c.type]: (acc[c.type] || 0) + 1 }), {})

    //Αν δεν υπάρχει πια γήπεδο του επιλεγμένου τύπου (π.χ. διαγράφηκε το τελευταίο), γυρνάμε στο "όλα"
    const activeFilter = countsByType[typeFilter] ? typeFilter : 'ALL'
    const visibleCourts = activeFilter === 'ALL' ? sortedCourts : sortedCourts.filter((c) => c.type === activeFilter)
    
    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />
            <PageHero
                title="Τα γήπεδά μου"
                subtitle="Πρόσθεσε και διαχειρίσου τα γήπεδα του club σου"
                icon={LayoutGrid}
                compact
                backTo="/dashboard"
            />

            <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 sm:px-6 mt-2 sm:mt-6">
                {error && (
                    <div className="mb-4">
                        <ErrorBox text={error} />
                    </div>
                )}

                {/* Φόρμα δημιουργίας γηπέδου */}
                <div className="rounded-3xl bg-black/30 border border-white/5 backdrop-blur-sm p-4 sm:p-6 shadow-inner shadow-black/40">
                    <form onSubmit={handleCreate}>
                        <h2 className="mb-4 flex items-center gap-2 font-semibold text-white">
                            <Plus size={18} className="text-brand-accent" />
                            Νέο γήπεδο
                        </h2>
                        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1.4fr_1.2fr_1fr_auto]">
                            <Field label="Όνομα">
                                <input
                                    type="text"
                                    placeholder="π.χ. PADEL Court 3"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className={INPUT}
                                    required
                                />
                            </Field>
                            <Field label="Τύπος">
                                <TypePicker value={type} onChange={setType} />
                            </Field>
                            <Field label="Τιμή">
                                <PriceInput value={pricePerHour} onChange={setPricePerHour} />
                            </Field>
                            <button
                                type="submit"
                                disabled={creating}
                                className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-gradient-to-br from-brand-accent to-lime-500 px-5 text-sm font-semibold text-black shadow-md shadow-brand-accent/20 transition-shadow hover:shadow-lg hover:shadow-brand-accent/40 disabled:opacity-60"
                            >
                                <Plus size={16} />
                                {creating ? 'Δημιουργία...' : 'Προσθήκη γηπέδου'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Πλαίσιο γύρω από τη λίστα γηπέδων, ίδιο με το πλαίσιο των κρατήσεων */}
                <div className="mt-6 rounded-3xl bg-black/30 border border-white/5 backdrop-blur-sm p-4 sm:p-6 shadow-inner shadow-black/40">
                {/* Επικεφαλίδα λίστας + σύνοψη */}
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                    <h2 className="mr-1 text-lg font-semibold text-white">Τα γήπεδά σου</h2>
                    {!loading && courts.length > 0 && (
                        <>
                            <button
                                type="button"
                                onClick={() => setTypeFilter('ALL')}
                                aria-pressed={activeFilter === 'ALL'}
                                className={`cursor-pointer rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 transition ${
                                    activeFilter === 'ALL' ? 'ring-1 ring-white/40' : 'opacity-70 hover:opacity-100'
                                }`}
                            >
                                {courts.length} {courts.length === 1 ? 'γήπεδο' : 'γήπεδα'}
                            </button>
                            {COURT_TYPES.filter((t) => countsByType[t.value]).map((t) => {
                                const active = activeFilter === t.value
                                return (
                                    <button
                                        key={t.value}
                                        type="button"
                                        onClick={() => setTypeFilter(active ? 'ALL' : t.value)}
                                        aria-pressed={active}
                                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${getTypeStyle(t.value)} ${
                                            active ? 'ring-1 ring-current' : activeFilter !== 'ALL' ? 'opacity-60 hover:opacity-100' : 'hover:brightness-125'
                                        }`}
                                    >
                                        {t.label} · {countsByType[t.value]}
                                    </button>
                                )
                            })}
                        </>
                    )}
                </div>

                {/* Λίστα γηπέδων */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                    {loading && Array.from({ length: 4 }).map((_, i) => <CourtSkeleton key={i} />)}

                    {!loading && visibleCourts.map((court) => {
                        const isEditing = editingId === court.id
                        const isConfirming = confirmDeleteId === court.id
                        const capacity = getCapacity(court.type)
                        const badge = pickBadgeBlock(court.blocks)

                        return (
                            <Card
                                key={court.id}
                                hover={false}
                                topGlow={false}
                                className={`flex flex-col transition-colors duration-200 hover:border-brand-accent/60 ${isEditing ? 'border-brand-accent/60' : ''}`}
                            >
                                {/* Φωτογραφία με τιμή και τύπο */}
                                <div className="relative h-44 overflow-hidden sm:h-56">
                                    <img src={getCourtImage(court)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white">
                                        {court.pricePerHour}€ / ώρα
                                    </span>
                                    <span className={`absolute bottom-3 left-3 rounded px-2 py-0.5 text-[11px] font-semibold ${getTypeStyle(court.type)}`}>
                                        {court.type}
                                    </span>
                                    {badge && (
                                        <span
                                            className={`absolute bottom-3 right-3 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${
                                                badge.active ? 'bg-red-600/90 text-white' : 'bg-amber-500/90 text-black'
                                            }`}
                                        >
                                            <Ban size={15} />
                                            {badge.active
                                                ? `Κλειστό μέχρι ${formatBlockDate(badge.block.endTime)}`
                                                : `Κλείνει ${formatBlockDate(badge.block.startTime)}`}
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-1 flex-col gap-4 p-4">
                                    {isEditing ? (
                                        //Λειτουργία επεξεργασίας
                                        <div className="flex flex-col gap-3">
                                            <Field label="Όνομα">
                                                <input
                                                    type="text"
                                                    value={editName}
                                                    onChange={(e) => setEditName(e.target.value)}
                                                    className={INPUT}
                                                />
                                            </Field>
                                            <Field label="Τύπος">
                                                <TypePicker value={editType} onChange={setEditType} />
                                            </Field>
                                            <Field label="Τιμή">
                                                <PriceInput value={editPrice} onChange={setEditPrice} />
                                            </Field>
                                        </div>
                                    ) : (
                                        //Κανονική προβολή
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-semibold text-white">{court.name}</h3>
                                            {capacity && (
                                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                                                    <Users size={13} />
                                                    {capacity}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {/* Ενέργειες */}
                                    <div className="mt-auto flex items-center gap-2">
                                        {isEditing ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdate(court.id)}
                                                    disabled={saving}
                                                    className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand-accent text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:opacity-60"
                                                >
                                                    <Check size={15} />
                                                    {saving ? 'Αποθήκευση...' : 'Αποθήκευση'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={cancelEditing}
                                                    className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-sm text-slate-200 transition-colors hover:border-zinc-500 hover:text-white"
                                                >
                                                    <X size={15} />
                                                    Ακύρωση
                                                </button>
                                            </>
                                        ) : isConfirming ? (
                                            <>
                                                <span className="mr-auto text-sm text-slate-300">Να διαγραφεί;</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(court.id)}
                                                    className="flex h-9 cursor-pointer items-center justify-center rounded-lg bg-red-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-red-500"
                                                >
                                                    Ναι, διαγραφή
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(null)}
                                                    className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 px-3 text-sm text-slate-200 transition-colors hover:border-zinc-500 hover:text-white"
                                                >
                                                    Όχι
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => startEditing(court)}
                                                    className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-700 text-sm text-slate-200 transition-colors hover:border-brand-accent hover:text-brand-accent"
                                                >
                                                    <Pencil size={14} />
                                                    Επεξεργασία
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setBlockingCourtId(court.id)}
                                                    aria-label={`Μη διαθεσιμότητα ${court.name}`}
                                                    title="Μη διαθέσιμο (εργασίες, συντήρηση)"
                                                    className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                                                        badge
                                                            ? 'border-amber-500/60 text-amber-400 hover:border-amber-400'
                                                            : 'border-zinc-700 text-slate-400 hover:border-amber-500/60 hover:text-amber-400'
                                                    }`}
                                                >
                                                    <Ban size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(court.id)}
                                                    aria-label={`Διαγραφή ${court.name}`}
                                                    title="Διαγραφή"
                                                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 text-slate-400 transition-colors hover:border-red-500/60 hover:text-red-400"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        )
                    })}
                </div>

                {!loading && courts.length === 0 && !error && (
                    <div className="flex flex-col items-center py-16 text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-zinc-600">
                            <MapPin size={24} className="text-zinc-500" />
                        </div>
                        <p className="text-slate-300">Δεν έχεις δημιουργήσει ακόμα κανένα γήπεδο.</p>
                        <p className="mt-1 text-sm text-slate-500">Συμπλήρωσε τη φόρμα παραπάνω για να προσθέσεις το πρώτο.</p>
                    </div>
                )}
                </div>
            </div>
            {blockingCourt && (
                <CourtBlockModal
                    court={blockingCourt}
                    onClose={() => setBlockingCourtId(null)}
                    onChanged={loadCourts}
                />
            )}
        </div>
    )
}

export default MyCourtPage