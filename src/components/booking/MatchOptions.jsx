import { useState } from 'react'
import { Search, X, AlertCircle } from 'lucide-react'
import Avatar, { getInitials } from '../Avatar'

const seg = (active) => `flex-1 px-2 sm:px-3 py-2.5 rounded-lg text-[13px] sm:text-sm whitespace-nowrap font-semibold cursor-pointer transition-colors ${
    active ? 'bg-brand-accent text-black' : 'bg-zinc-700/60 text-slate-300 hover:bg-zinc-600/80'
}`
const input = 'w-full p-2.5 rounded-lg bg-zinc-700/60 text-white text-sm border border-zinc-600 focus:border-brand-accent focus:outline-none'

//Επιλογές ματς: ολόκληρο γήπεδο ή ανοιχτό ματς (με συμπαίκτες, αριθμό παικτών και τύπο ματς)
function MatchOptions({
    players, selectedPlayer, openMatch, onOpenMatchChange,
    teammates, onTeammatesChange,
    playersNeeded, onPlayersNeededChange, isFlexibleCourtType, isTennis, openMatchDisabled,
    isFriendlyMatch, onFriendlyChange, error,
}) {
    const [search, setSearch] = useState('')
    const [guestName, setGuestName] = useState('')

    //Όρια παικτών (padel/tennis: σταθερά 4 συνολικά). Στο ανταγωνιστικό: μόνο εγγεγραμμένοι και ένα ζευγάρι (δημιουργός + 1 συμπαίκτης).
    //Στο φιλικό: επιτρέπονται και guests (δεν μετράνε στο rating)
    const MAX_PLAYERS = 4
    const maxTeammates = isFlexibleCourtType ? Infinity : (isFriendlyMatch ? MAX_PLAYERS - 2 : 1)
    const canAddTeammate = teammates.length < maxTeammates
    const maxNeeded = isFlexibleCourtType ? Infinity : MAX_PLAYERS - 1 - teammates.length

    //Στο ανταγωνιστικό (padel/tennis) παίζουν ζευγάρια: padel μόνο 2 ή 3 θέσεις, tennis και 1 (single). Με 2 χρειάζεται συμπαίκτης
    const competitive = !isFlexibleCourtType && !isFriendlyMatch
    const neededOptions = competitive && !isTennis ? ['2', '3'] : ['1', '2', '3']
    const needsTeammate = competitive && playersNeeded === '2' && teammates.length === 0

    const q = search.trim().toLowerCase()
    const results = q && canAddTeammate
        ? players.filter((p) =>
            p.id !== selectedPlayer?.id &&
            !teammates.some((t) => t.type === 'registered' && t.id === p.id) &&
            (p.fullName?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q))
          ).slice(0, 6)
        : []

    const addRegistered = (p) => {
        onTeammatesChange([...teammates, { type: 'registered', id: p.id, fullName: p.fullName, avatarUrl: p.avatarUrl }])
        setSearch('')
    }
    const addGuest = () => {
        if (!isFriendlyMatch || !canAddTeammate || !guestName.trim()) return
        onTeammatesChange([...teammates, { type: 'guest', name: guestName.trim() }])
        setGuestName('')
    }
    const remove = (i) => onTeammatesChange(teammates.filter((_, idx) => idx !== i))

    return (
        <div>
            <div className="flex gap-2 mb-4">
                <button type="button" onClick={() => { onOpenMatchChange(false); setGuestName('') }} className={seg(!openMatch)}>
                    Ολόκληρο γήπεδο
                </button>
                <button
                    type="button"
                    disabled={openMatchDisabled}
                    onClick={() => onOpenMatchChange(true)}
                    className={`${seg(openMatch)} disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                    <span className="sm:hidden">Ανοιχτό ματς</span>
                    <span className="hidden sm:inline">Χρειάζονται κι άλλοι παίκτες</span>
                </button>
            </div>
            {openMatchDisabled && (
                <p className="text-slate-400 text-xs -mt-2 mb-4">Για ανοιχτό ματς χρειάζεται εγγεγραμμένος πελάτης.</p>
            )}

            {openMatch && (
                <div className="space-y-4 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-4 md:space-y-0">
                    {!isFlexibleCourtType && (
                    <div className="md:row-span-2">
                        <p className="text-slate-300 text-xs mb-1.5"><span className="sm:hidden">Συμπαίκτης (προαιρετικό)</span><span className="hidden sm:inline">Συμπαίκτες που ήδη παίζουν (προαιρετικό)</span>{!isFlexibleCourtType && <span className="text-slate-400"> · {teammates.length}/{maxTeammates}</span>}</p>

                        {teammates.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-2">
                                {teammates.map((t, i) => (
                                    <span key={i} className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full bg-zinc-700/60 border border-brand-accent/30">
                                        {t.type === 'registered' ? (
                                            <>
                                                <Avatar name={t.fullName} avatarUrl={t.avatarUrl} size="w-6 h-6" textSize="text-[10px]" />
                                                <span className="text-white text-xs">{t.fullName}</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-[10px] text-slate-300">
                                                    {getInitials(t.name)}
                                                </span>
                                                <span className="text-white text-xs">{t.name}</span>
                                                <span className="text-slate-400 text-[10px]">(χωρίς λογαριασμό)</span>
                                            </>
                                        )}
                                        <button type="button" aria-label="Αφαίρεση συμπαίκτη" onClick={() => remove(i)} className="text-slate-300 hover:text-white cursor-pointer">
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="relative mb-2">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (results[0]) addRegistered(results[0]) } }}
                                placeholder={canAddTeammate ? 'Αναζήτηση συμπαίκτη…' : 'Συμπληρώθηκαν οι συμπαίκτες'}
                                disabled={!canAddTeammate}
                                className={`${input} pl-9 disabled:opacity-50`}
                            />
                            {results.length > 0 && (
                                <div className="mt-2 rounded-lg border border-zinc-600 divide-y divide-zinc-800 overflow-hidden">
                                    {results.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => addRegistered(p)}
                                            className="w-full flex items-center gap-3 px-3 py-2.5 bg-zinc-700/60 hover:bg-zinc-600/80 cursor-pointer text-left transition-colors"
                                        >
                                            <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
                                            <div className="min-w-0">
                                                <p className="text-white text-sm truncate">{p.fullName}</p>
                                                <p className="text-slate-400 text-xs truncate">{p.email}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {isFriendlyMatch ? (
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addGuest() } }}
                                placeholder="Ή όνομα φίλου χωρίς λογαριασμό"
                                className={`${input} flex-1`}
                            />
                            <button
                                type="button"
                                onClick={addGuest}
                                disabled={!guestName.trim() || !canAddTeammate}
                                className="px-4 rounded-lg bg-brand-accent text-black text-sm font-semibold hover:bg-brand-accent-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            >
                                Προσθήκη
                            </button>
                        </div>
                        ) : (
                            <p className="text-slate-400 text-xs">Στο ανταγωνιστικό μπαίνουν μόνο εγγεγραμμένοι παίκτες (μέχρι 1 συμπαίκτης).</p>
                        )}
                    </div>
                    )}

                    <div>
                        <p className="text-slate-300 text-xs mb-1.5">{isFlexibleCourtType ? 'Πόσοι παίκτες χρειάζονται;' : <><span className="sm:hidden">Πόσοι ακόμα παίκτες χρειάζονται;</span><span className="hidden sm:inline">Πόσοι ακόμα παίκτες χρειάζονται (πέρα από τους παραπάνω);</span></>}</p>
                        <div className="flex gap-2">
                            {neededOptions.map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    disabled={Number(n) > maxNeeded || (competitive && isTennis && n === '1' && teammates.length > 0)}
                                    onClick={() => onPlayersNeededChange(n)}
                                    className={`${seg(playersNeeded === n)} disabled:opacity-40 disabled:cursor-not-allowed`}
                                >
                                    {n}
                                </button>
                            ))}
                            {isFlexibleCourtType && (
                                <button type="button" onClick={() => onPlayersNeededChange('team')} className={seg(playersNeeded === 'team')}>
                                    Αντίπαλη ομάδα
                                </button>
                            )}
                        </div>
                        {needsTeammate && (
                            <p className="mt-2 flex items-start gap-2 text-xs text-amber-400">
                                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                {isTennis
                                    ? 'Με 2 παίκτες χρειάζεται συμπαίκτη. Πρόσθεσε συμπαίκτη ή ζήτησε 1 (single) ή 3 (διπλό).'
                                    : 'Με 2 παίκτες χρειάζεται συμπαίκτη. Πρόσθεσε συμπαίκτη ή ζήτησε 3.'}
                            </p>
                        )}
                        {error && !needsTeammate && <p className="text-red-400 text-xs mt-2">{error}</p>}
                    </div>

                    <div>
                        <p className="text-slate-300 text-xs mb-1.5">Τύπος ματς</p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => onFriendlyChange(false)} className={seg(!isFriendlyMatch)}>Ανταγωνιστικό</button>
                            <button type="button" onClick={() => onFriendlyChange(true)} className={seg(isFriendlyMatch)}>Φιλικό</button>
                        </div>
                    </div>

                    <p className="text-slate-300 text-xs md:col-span-2">Το ματς θα εμφανιστεί στις «Ανοιχτές θέσεις» για να μπουν κι άλλοι παίκτες.</p>
                </div>
            )}
        </div>
    )
}

export default MatchOptions