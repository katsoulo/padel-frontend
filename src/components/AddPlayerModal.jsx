import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Search, Check, UserPlus, X } from "lucide-react";
import ModalShell from "./ModalShell";
import Avatar from "./Avatar";

// Κανονικοποίηση για αναζήτηση: πεζά + χωρίς τόνους (ώστε το "γιωργος" να βρίσκει "Γιώργος")
const norm = (v) => (v ?? "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")

// Modal επιλογής παίκτη για μια ελεύθερη θέση.
// Props:
// - subtitle:  μικρή περιγραφή κάτω από τον τίτλο (π.χ. "PADEL Court 2 · 17:15 · Ομάδα Α")
// - suggested: παίκτες με κοντινό Elo (εμφανίζονται πρώτοι)
// - others:    οι υπόλοιποι παίκτες
// - selectedId / onSelect(id): ο επιλεγμένος παίκτης (string)
// - onAdd({ teammateIds, teammateGuestNames }): πατήθηκε το "Πρόσθεσε" (μαζί με τους προαιρετικούς συμπαίκτες)
// - maxTeammates: πόσους συμπαίκτες χωράει ακόμα η θέση/ομάδα (0 = δεν δείχνουμε το πλαίσιο συμπαικτών)
// - allowGuests:  φιλικό ματς: επιτρέπονται και παίκτες χωρίς λογαριασμό (guests)
// - onClose:   κλείσιμο
// - error:     μήνυμα λάθους από το backend (αν υπάρχει)
function AddPlayerModal({ subtitle, suggested = [], others = [], selectedId, onSelect, onAdd, onClose, error, maxTeammates = 0, allowGuests = false }) {
    const [query, setQuery] = useState("")
    const [teammates, setTeammates] = useState([])      // [{ type: 'registered', id, fullName } | { type: 'guest', name }]
    const [teammateQuery, setTeammateQuery] = useState("")
    const [guestName, setGuestName] = useState("")

    // Esc κλείνει το modal
    useEffect(() => {
        const onKey = (e) => { if (e.key === "Escape") onClose() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])

    const matchesText = (text) => (p) => {
        const q = norm(text.trim())
        const qDigits = text.replace(/\D/g, "")
        if (!q) return true
        return norm(p.fullName).includes(q) ||
            norm(p.email).includes(q) ||
            (qDigits.length >= 3 && (p.phone ?? "").replace(/\D/g, "").includes(qDigits))
    }
    const matches = matchesText(query)

    const groups = [
        { id: "suggested", label: "Κοντινό Elo", list: suggested.filter(matches) },
        { id: "others", label: "Άλλοι παίκτες", list: others.filter(matches) },
    ].filter((g) => g.list.length > 0)

    const allPlayers = [...suggested, ...others]
    const selected = allPlayers.find((p) => String(p.id) === String(selectedId))

    // Αν ο παίκτης που διάλεξες ως κύριο ήταν ήδη συμπαίκτης, βγαίνει από τους συμπαίκτες
    useEffect(() => {
        setTeammates((prev) => prev.filter((t) => t.type === "guest" || String(t.id) !== String(selectedId)))
    }, [selectedId])

    const showTeammateBox = Boolean(selected) && (maxTeammates > 0 || teammates.length > 0)
    const canAddMore = teammates.length < maxTeammates
    const teammateResults = norm(teammateQuery.trim()).length >= 2
        ? allPlayers
            .filter((p) => String(p.id) !== String(selectedId) && !teammates.some((t) => t.type === "registered" && t.id === p.id))
            .filter(matchesText(teammateQuery))
            .slice(0, 6)
        : []
    const addTeammate = (p) => {
        if (!canAddMore) return
        setTeammates((prev) => [...prev, { type: "registered", id: p.id, fullName: p.fullName }])
        setTeammateQuery("")
    }
    const addGuest = () => {
        if (!guestName.trim() || !canAddMore) return
        setTeammates((prev) => [...prev, { type: "guest", name: guestName.trim() }])
        setGuestName("")
    }
    const handleAdd = () => onAdd({
        teammateIds: teammates.filter((t) => t.type === "registered").map((t) => t.id),
        teammateGuestNames: teammates.filter((t) => t.type === "guest").map((t) => t.name),
    })

    return createPortal(
        // Portal στο body: οι κάρτες έχουν transform/overflow και θα "έκλειναν" το fixed modal
        <ModalShell title="Πρόσθεσε παίκτη" onClose={onClose}>
            <div className="p-4 sm:p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
                {subtitle && <p className="text-slate-400 text-xs sm:text-sm">{subtitle}</p>}

                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Όνομα, τηλέφωνο ή email..."
                        className="w-full h-11 pl-9 pr-3 rounded-[10px] bg-zinc-900 text-white text-sm border border-zinc-700 focus:border-brand-accent focus:outline-none placeholder:text-slate-500"
                    />
                </div>

                <div className="max-h-[34vh] sm:max-h-[40vh] overflow-y-auto space-y-4 pr-2 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.22)_transparent]">
                    {groups.length === 0 && (
                        <p className="py-8 text-center text-slate-400 text-sm">Δεν βρέθηκαν παίκτες.</p>
                    )}
                    {groups.map((g) => (
                        <div key={g.id}>
                            <p className="mb-1.5 text-slate-500 text-xs font-semibold uppercase tracking-wide">{g.label}</p>
                            <div className="space-y-1.5">
                                {g.list.map((p) => {
                                    const isSelected = String(p.id) === String(selectedId)
                                    return (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => onSelect(String(p.id))}
                                            className={`w-full flex items-center gap-3 p-2 rounded-[10px] border text-left transition-colors cursor-pointer ${
                                                isSelected
                                                    ? "border-brand-accent bg-brand-accent/10"
                                                    : "border-zinc-800 hover:bg-zinc-800"
                                            }`}
                                        >
                                            <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-10 h-10" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-white text-sm font-semibold truncate">{p.fullName}</span>
                                                {(p.phone || p.email) && (
                                                    <span className="block text-slate-500 text-xs truncate">{p.phone || p.email}</span>
                                                )}
                                            </span>
                                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-300 shrink-0">{p.rating}</span>
                                            {isSelected && <Check size={18} className="text-brand-accent shrink-0" />}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {showTeammateBox && (
                    <div className="rounded-xl border border-zinc-800 bg-black/20 p-3">
                        <p className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-300">
                            <UserPlus size={15} className="text-brand-accent" />
                            Έρχεται με συμπαίκτη ο {selected.fullName.split(" ")[0]}; <span className="text-slate-500">(προαιρετικό)</span>
                        </p>
                        <p className="mb-3 text-xs text-slate-400">
                            {allowGuests
                                ? `Φιλικό: μπορείς να βάλεις και φίλους χωρίς λογαριασμό. Χωράνε μέχρι ${maxTeammates}.`
                                : `Μόνο εγγεγραμμένοι παίκτες. Χωράνε μέχρι ${maxTeammates}.`}
                        </p>

                        {teammates.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-2">
                                {teammates.map((t, i) => (
                                    <span key={i} className="flex items-center gap-2 rounded-full bg-brand-accent py-1 pl-1 pr-3 text-sm font-semibold text-black">
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/20 text-xs">
                                            {(t.type === "registered" ? t.fullName : t.name)?.[0]?.toUpperCase()}
                                        </span>
                                        {t.type === "registered" ? t.fullName : t.name}
                                        {t.type === "guest" && <span className="text-[10px] text-black/60">(guest)</span>}
                                        <button
                                            type="button"
                                            onClick={() => setTeammates((prev) => prev.filter((_, idx) => idx !== i))}
                                            aria-label="Αφαίρεση συμπαίκτη"
                                            className="cursor-pointer text-black/70 hover:text-black"
                                        >
                                            <X size={14} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}

                        {canAddMore ? (
                            <div className="space-y-2">
                                <div className="relative">
                                    <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" />
                                    <input
                                        type="text"
                                        value={teammateQuery}
                                        onChange={(e) => setTeammateQuery(e.target.value)}
                                        placeholder="Αναζήτησε εγγεγραμμένο συμπαίκτη..."
                                        className="w-full rounded-xl border border-zinc-700 bg-black/30 p-2.5 pl-9 text-sm text-white outline-none transition-colors focus:border-brand-accent placeholder:text-slate-500"
                                    />
                                </div>

                                {teammateResults.length > 0 && (
                                    <div className="max-h-36 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-800">
                                        {teammateResults.map((u) => (
                                            <button
                                                type="button"
                                                key={u.id}
                                                onClick={() => addTeammate(u)}
                                                className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm text-slate-200 hover:bg-zinc-700"
                                            >
                                                <Avatar name={u.fullName} avatarUrl={u.avatarUrl} size="w-7 h-7" />
                                                <span>{u.fullName} <span className="text-xs text-slate-500">({u.rating})</span></span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {allowGuests && (
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={guestName}
                                            onChange={(e) => setGuestName(e.target.value)}
                                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addGuest() } }}
                                            placeholder="Ή φίλο χωρίς λογαριασμό..."
                                            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-black/30 p-2.5 text-sm text-white outline-none transition-colors focus:border-brand-accent placeholder:text-slate-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={addGuest}
                                            disabled={!guestName.trim()}
                                            className="shrink-0 cursor-pointer rounded-xl bg-brand-accent px-3 text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Προσθήκη
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500">Δεν χωράνε άλλοι παίκτες σε αυτή τη θέση.</p>
                        )}
                    </div>
                )}

                {error && <p className="text-red-400 text-sm">{error}</p>}

                <div className="flex gap-2 pt-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-11 px-4 rounded-[10px] border border-zinc-700 text-slate-300 text-sm font-semibold hover:bg-zinc-800 cursor-pointer"
                    >
                        Άκυρο
                    </button>
                    <button
                        type="button"
                        onClick={handleAdd}
                        disabled={!selected}
                        className="h-11 flex-1 rounded-[10px] bg-brand-accent hover:bg-brand-accent-hover text-black text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer truncate px-3"
                    >
                        {selected
                            ? (teammates.length > 0
                                ? `Πρόσθεσε τον ${selected.fullName.split(" ")[0]} + ${teammates.length}`
                                : `Πρόσθεσε τον ${selected.fullName.split(" ")[0]}`)
                            : "Πρόσθεσε"}
                    </button>
                </div>
            </div>
        </ModalShell>,
        document.body
    )
}

export default AddPlayerModal