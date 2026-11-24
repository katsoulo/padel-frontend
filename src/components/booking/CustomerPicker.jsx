import { useState } from 'react'
import { Search, X, UserPlus } from 'lucide-react'
import Avatar from '../Avatar'

const phoneOf = (p) => p.phone ?? p.phoneNumber ?? ''

const norm = (s) => (s ?? '').toString().toLowerCase()

//Επιλογή πελάτη: εγγεγραμμένος παίκτης (με πρόσφατους + αναζήτηση) ή πελάτης χωρίς λογαριασμό
function CustomerPicker({
    mode, onModeChange, players, recents, selectedPlayer, onSelect, onClear, onUseAsGuest,
    guestName, onGuestName, guestPhone, onGuestPhone, error,
}) {
    const [query, setQuery] = useState('')
    const q = norm(query).trim()
    const results = q
        ? players.filter((p) => norm(p.fullName).includes(q) || norm(p.email).includes(q) || norm(phoneOf(p)).includes(q)).slice(0, 6)
        : []

    const choose = (p) => { onSelect(p); setQuery('') }

    const tab = (active) => `flex-1 px-2 sm:px-3 py-2.5 rounded-lg text-[13px] sm:text-sm whitespace-nowrap font-semibold cursor-pointer transition-colors ${
        active ? 'bg-brand-accent text-black' : 'bg-zinc-700/60 text-slate-300 hover:bg-zinc-600/80'
    }`
    const input = 'w-full p-2.5 rounded-lg bg-zinc-700/60 text-white text-sm border focus:border-brand-accent focus:outline-none'

    const row = (p) => (
        <button
            key={p.id}
            type="button"
            onClick={() => choose(p)}
            className="w-full flex items-center gap-3 px-3 py-2.5 bg-zinc-700/60 hover:bg-zinc-600/80 cursor-pointer text-left transition-colors"
        >
            <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-8 h-8" textSize="text-xs" />
            <div className="min-w-0">
                <p className="text-white text-sm truncate">{p.fullName}</p>
                <p className="text-slate-400 text-xs truncate">{[phoneOf(p), p.email].filter(Boolean).join(' · ')}</p>
            </div>
        </button>
    )

    return (
        <div>
            <div className="flex gap-2 mb-4" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'registered'} onClick={() => onModeChange('registered')} className={tab(mode === 'registered')}>
                    Εγγεγραμμένος<span className="hidden sm:inline"> παίκτης</span>
                </button>
                <button type="button" role="tab" aria-selected={mode === 'guest'} onClick={() => onModeChange('guest')} className={tab(mode === 'guest')}>
                    Χωρίς λογαριασμό
                </button>
            </div>

            {mode === 'registered' ? (
                selectedPlayer ? (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-700/60 border border-brand-accent/30">
                        <div className="flex items-center gap-3 min-w-0">
                            <Avatar name={selectedPlayer.fullName} avatarUrl={selectedPlayer.avatarUrl} size="w-9 h-9" />
                            <div className="min-w-0">
                                <p className="text-white text-sm font-medium truncate">{selectedPlayer.fullName}</p>
                                <p className="text-slate-400 text-xs truncate">{[phoneOf(selectedPlayer), selectedPlayer.email].filter(Boolean).join(' · ')}</p>
                            </div>
                        </div>
                        <button type="button" aria-label="Αλλαγή παίκτη" onClick={onClear} className="text-slate-300 hover:text-white cursor-pointer p-1">
                            <X size={16} />
                        </button>
                    </div>
                ) : (
                    <div>
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); if (results[0]) choose(results[0]) }
                                }}
                                placeholder="Όνομα, email ή τηλέφωνο…"
                                className={`${input} pl-9 ${error ? 'border-red-500/60' : 'border-zinc-600'}`}
                            />
                        </div>

                        {results.length > 0 && (
                            <div className="mt-2 rounded-lg border border-zinc-600 divide-y divide-zinc-800 overflow-hidden">
                                {results.map(row)}
                            </div>
                        )}

                        {q && results.length === 0 && (
                            <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-zinc-600 px-3 py-2.5">
                                <p className="text-slate-300 text-sm">Δεν βρέθηκε παίκτης.</p>
                                <button
                                    type="button"
                                    onClick={() => { onUseAsGuest(query.trim()); setQuery('') }}
                                    className="flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline cursor-pointer shrink-0"
                                >
                                    <UserPlus size={15} /> Κράτηση ως «{query.trim()}»
                                </button>
                            </div>
                        )}

                        {!q && recents.length > 0 && (
                            <div className="mt-3">
                                <p className="text-xs text-slate-400 mb-1.5">Πρόσφατοι</p>
                                <div className="flex flex-wrap gap-2">
                                    {recents.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => choose(p)}
                                            className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-zinc-700/60 hover:bg-zinc-600/80 cursor-pointer transition-colors"
                                        >
                                            <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="w-6 h-6" textSize="text-[10px]" />
                                            <span className="text-white text-xs">{p.fullName}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )
            ) : (
                <div className="space-y-3">
                    <input
                        type="text"
                        value={guestName}
                        onChange={(e) => onGuestName(e.target.value)}
                        placeholder="Ονοματεπώνυμο πελάτη"
                        className={`${input} ${error ? 'border-red-500/60' : 'border-zinc-600'}`}
                    />
                    <input
                        type="tel"
                        value={guestPhone}
                        onChange={(e) => onGuestPhone(e.target.value)}
                        placeholder="Τηλέφωνο (προαιρετικό)"
                        className={`${input} border-zinc-600`}
                    />
                </div>
            )}

            {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
        </div>
    )
}

export default CustomerPicker