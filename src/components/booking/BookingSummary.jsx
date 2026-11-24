import { useEffect } from 'react'
import { CalendarDays, CalendarCheck, Clock, MapPin, User, Users, AlertCircle, X } from 'lucide-react'
import TopGlowLine from '../TopGlowLine'

function Line({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3">
            <Icon size={16} className={`mt-0.5 shrink-0 ${value ? 'text-brand-accent' : 'text-zinc-500'}`} />
            <div className="min-w-0">
                <p className="text-[11px] text-slate-400 leading-tight">{label}</p>
                <p className={`text-sm ${value ? 'text-white' : 'text-zinc-500'}`}>{value || '—'}</p>
            </div>
        </div>
    )
}

//Κάτω μπάρα με ζωντανή σύνοψη + κουμπί "Προεπισκόπηση κράτησης", που ανοίγει modal επιβεβαίωσης με την πλήρη σύνοψη.
//Στο desktop η δεξιά στήλη κρατά μόνο τα children (π.χ. τα ανοιχτά ματς της μέρας).
//onPreview: ελέγχει τη φόρμα και ανοίγει το modal - previewOpen / onClosePreview: κατάσταση του modal
//Το κουμπί "Επιβεβαίωση" του modal είναι submit της φόρμας (το modal μένει μέσα στη φόρμα)
function BookingSummary({
    courtName, dateLabel, timeLabel, durationLabel, customer, matchLabel, price, missing, submitting,
    onPreview, previewOpen, onClosePreview, serverError, children,
}) {
    useEffect(() => {
        if (!previewOpen) return
        const onKey = (e) => { if (e.key === 'Escape' && !submitting) onClosePreview() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [previewOpen, submitting, onClosePreview])

    const when = timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel
    const barInfo = [courtName, customer, matchLabel].filter(Boolean).join(' · ')

    return (
        <>
            <aside className="hidden lg:block">
                <div className="sticky top-6 space-y-4">
                    {children}
                </div>
            </aside>

            <div className="fixed bottom-0 inset-x-0 z-30 bg-brand-bg sm:bg-brand-bg/95 sm:backdrop-blur border-t border-white/10 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <TopGlowLine />
                <div className="max-w-[1480px] mx-auto px-4 sm:px-6 pt-3 flex items-center gap-4">
                    <div className="hidden sm:block min-w-0 flex-1">
                        <p className="text-sm text-white truncate">
                            {missing.length > 0 && !timeLabel ? `Λείπει: ${missing.join(', ')}` : when}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                            {missing.length > 0 && timeLabel ? `Λείπει: ${missing.join(', ')}` : (barInfo || '—')}
                        </p>
                    </div>
                    {price != null && (
                        <span className="hidden sm:block text-2xl font-bold text-brand-accent leading-none">{price}€</span>
                    )}
                    <button
                        type="button"
                        onClick={onPreview}
                        className="w-full sm:w-auto sm:shrink-0 flex items-center justify-center gap-2 bg-brand-accent hover:bg-brand-accent-hover text-black font-bold px-5 sm:px-8 py-3 rounded-xl cursor-pointer transition-colors shadow-[0_0_24px_rgba(163,230,53,.25)]"
                    >
                        <CalendarCheck size={20} strokeWidth={2.25} />
                        <span className="hidden sm:inline">Προεπισκόπηση κράτησης</span>
                        <span className="sm:hidden">Προεπισκόπηση</span>
                    </button>
                </div>
            </div>

            {previewOpen && (
                <div
                    onClick={() => { if (!submitting) onClosePreview() }}
                    className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 cursor-pointer"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Έλεγχος κράτησης"
                        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-brand-surface border border-t-0 border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-lg shadow-black/40 cursor-default"
                    >
                        <TopGlowLine />
                        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-600">
                            <p className="font-semibold text-white">Έλεγχος κράτησης</p>
                            <button type="button" aria-label="Κλείσιμο" onClick={onClosePreview} disabled={submitting} className="text-slate-400 hover:text-white cursor-pointer disabled:opacity-40">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            <div className="rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 p-4 space-y-3.5">
                                <Line icon={MapPin} label="Γήπεδο" value={courtName} />
                                <Line icon={CalendarDays} label="Ημερομηνία" value={dateLabel} />
                                <Line icon={Clock} label="Ώρα" value={timeLabel ? `${timeLabel}${durationLabel ? ` (${durationLabel})` : ''}` : ''} />
                                <Line icon={User} label="Πελάτης" value={customer} />
                                {matchLabel && <Line icon={Users} label="Ματς" value={matchLabel} />}
                            </div>

                            <div className="flex items-end justify-between px-1">
                                <span className="text-sm text-slate-300">Κόστος</span>
                                <span className={`text-3xl font-bold leading-none ${price != null ? 'text-brand-accent' : 'text-zinc-600'}`}>
                                    {price != null ? `${price}€` : '—'}
                                </span>
                            </div>

                            {serverError && (
                                <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-300">
                                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                    {serverError}
                                </p>
                            )}

                            <div className="flex gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={onClosePreview}
                                    disabled={submitting}
                                    className="px-5 py-3.5 rounded-xl bg-zinc-700/60 hover:bg-zinc-600/80 text-slate-200 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-40"
                                >
                                    Επεξεργασία
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 flex items-center justify-center gap-2 bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-black text-base font-bold py-3.5 rounded-xl cursor-pointer transition-colors shadow-[0_0_24px_rgba(163,230,53,.25)]"
                                >
                                    <CalendarCheck size={20} strokeWidth={2.25} />
                                    {submitting ? 'Καταχώρηση…' : 'Επιβεβαίωση κράτησης'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default BookingSummary