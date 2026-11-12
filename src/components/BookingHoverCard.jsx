import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import { Phone, ExternalLink, CalendarClock, X, ClipboardList, BellRing, Check } from 'lucide-react'
import { formatTime, formatDuration } from '../utils/daySchedule'
import StatusDot from './StatusDot'
import TopGlowLine from './TopGlowLine'

const W = 340     //πλάτος κάρτας
const GAP = 6     //κενό ανάμεσα στο μπλοκ και την κάρτα
const MARGIN = 12 //ελάχιστη απόσταση από τις άκρες της οθόνης

//Λωρίδα αριστερά με το ίδιο χρώμα του μπλοκ (ok = λαχανί, amber, red, sky)
const STRIPE = {
  ok: 'bg-brand-accent',
  amber: 'bg-amber-400',
  red: 'bg-red-400',
  sky: 'bg-sky-400',
}

const secondaryBtn =
  'flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-2 py-2 text-[13px] font-semibold text-slate-200 hover:border-brand-accent/60 hover:text-brand-accent transition-colors cursor-pointer'

//Κάρτα στο hover πάνω από μπλοκ κράτησης του Χρονοδιαγράμματος.
//Είναι position:fixed μέσα σε portal (document.body), γιατί η κάρτα του Χρονοδιαγράμματος την κόβει με overflow/transform.
//data: { b, st, to, needsResult, tone, rect }   onMove / onCancel: προαιρετικά, τα κουμπιά φαίνονται μόνο αν δοθούν
//onRequestConfirmation(b): επιστρέφει promise, αν αποτύχει (throw) δεν δείχνουμε "Στάλθηκε"
//modal: στο κινητό η κάρτα ανοίγει στο κέντρο της οθόνης (το φόντο σκουραίνει από το DayTimeline) και έχει κουμπί Χ (onClose)
function BookingHoverCard({ data, onEnter, onLeave, onMove, onCancel, onRequestConfirmation, modal = false, onClose }) {
  const { b, st, to, needsResult, tone = 'ok', rect } = data
  const who = b.player?.fullName || b.guestName || '-'
  const type = b.matchRequest ? (b.matchRequest.isFriendlyMatchRequest ? 'Φιλικό' : 'Ανταγωνιστικό') : null
  //Χωρίς matchRequest και χωρίς θέσεις παικτών = κράτηση ολόκληρου γηπέδου
  const wholeCourt = !b.matchRequest && st.total === null
  const phone = b.player?.phone || b.guestPhone || null
  const minutes = Math.round((new Date(b.endTime) - new Date(b.startTime)) / 60000)

  //Θέση: κεντραρισμένη στο μπλοκ, κρατιέται μέσα στην οθόνη. Μετράμε το πραγματικό ύψος της κάρτας
  //και την ανοίγουμε από κάτω, αλλιώς από πάνω, αλλιώς εκεί που χωράει περισσότερο
  const ref = useRef(null)
  const [sendState, setSendState] = useState('idle')   //idle | sending | sent
  //Σε συσκευή αφής (χωρίς hover) το τηλέφωνο γίνεται σύνδεσμος κλήσης
  const [canCall] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches)
  const [pos, setPos] = useState({ left: -9999, top: -9999 })   //κρυμμένη μέχρι να μετρηθεί (πριν το paint)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || modal) return
    const w = el.offsetWidth, h = el.offsetHeight
    const vw = document.documentElement.clientWidth   //χωρίς τη μπάρα scroll
    const vh = window.innerHeight

    const center = rect.left + rect.width / 2
    const left = Math.min(Math.max(MARGIN, center - w / 2), vw - w - MARGIN)

    const spaceBelow = vh - rect.bottom - GAP - MARGIN
    const spaceAbove = rect.top - GAP - MARGIN
    let top
    if (h <= spaceBelow) top = rect.bottom + GAP
    else if (h <= spaceAbove) top = rect.top - GAP - h
    else {
      const raw = spaceBelow >= spaceAbove ? rect.bottom + GAP : rect.top - GAP - h
      top = Math.min(Math.max(MARGIN, raw), vh - h - MARGIN)
    }
    setPos({ left, top })
  }, [rect, modal])

  const hasIssues = st.missingPlayers > 0 || st.pendingConf > 0 || st.declinedConf > 0 || needsResult
  //Ζητάμε επιβεβαίωση μόνο όταν υπάρχει κάποιος με λογαριασμό να την πάρει (όχι σε καθαρά τηλεφωνικές κρατήσεις)
  const hasRegistered = !!b.player || !!b.matchRequest?.participants?.some((p) => p.user)
  const canRequest = !!onRequestConfirmation && hasRegistered
  const alreadyAsked = st.pendingConf > 0

  const handleRequest = async () => {
    setSendState('sending')
    try {
      await onRequestConfirmation(b)
      setSendState('sent')
    } catch {
      setSendState('idle')
    }
  }

  const secondaryCount = 1 + (onMove ? 1 : 0)

  return createPortal(
    <div
      ref={ref}
      data-booking-card
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className="fixed z-50 rounded-xl border border-t-0 border-zinc-800 bg-brand-surface ring-1 ring-brand-accent/20 shadow-2xl shadow-black/80"
      style={modal
        ? { left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'calc(100vw - 32px)', maxWidth: 360 }
        : { left: pos.left, top: pos.top, width: W, maxWidth: 'calc(100vw - 24px)' }}
    >
      {/* Διακοσμητικά: λάμψη πάνω + χρωματιστή λωρίδα αριστερά, κομμένα στις στρογγυλεμένες γωνίες */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
        <TopGlowLine />
        <span className={`absolute inset-y-0 left-0 w-1 ${STRIPE[tone]}`} />
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Κλείσιμο"
          className="absolute -right-2.5 -top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-600 bg-zinc-900 text-slate-200 shadow-lg shadow-black/60 active:bg-zinc-800"
        >
          <X size={18} />
        </button>
      )}

      <div className={`p-4 pl-5 ${modal ? 'pt-7' : ''}`} style={modal ? { maxHeight: 'calc(100dvh - 48px)', overflowY: 'auto' } : undefined}>
        {/* Όνομα + ώρα */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold leading-tight text-white">{who}</p>
            {type && (
              <span className="mt-1 inline-block rounded-full border border-brand-accent/25 bg-brand-accent/10 px-2 py-0.5 text-xs font-semibold text-brand-accent">
                {type}
              </span>
            )}
            {wholeCourt && (
              <span className="mt-1 inline-block rounded-full border border-zinc-600 bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
                Ολόκληρο γήπεδο
              </span>
            )}
          </div>
          <div className="flex-shrink-0 text-right">
            <p className="text-base font-bold tabular-nums text-white">
              {formatTime(b.startTime)} – {formatTime(b.endTime)}
            </p>
            <p className="text-xs text-slate-400">{formatDuration(minutes)}</p>
          </div>
        </div>

        {/* Παίκτες: τελίτσες γεμάτες/άδειες */}
        {st.total !== null && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex gap-1">
              {Array.from({ length: st.total }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${i < st.filled ? 'bg-brand-accent' : 'border border-dashed border-zinc-500'}`}
                />
              ))}
            </div>
            <span className="text-sm text-slate-300">{st.filled}/{st.total} παίκτες</span>
          </div>
        )}

        {/* Καταστάσεις */}
        {hasIssues && (
          <div className="mt-3 flex flex-col gap-1.5 rounded-lg bg-black/30 px-3 py-2 text-sm">
            {st.missingPlayers > 0 && <StatusDot className="text-amber-400">Λείπουν {st.missingPlayers} παίκτες</StatusDot>}
            {st.pendingConf > 0 && <StatusDot className="text-amber-400">{st.pendingConf} σε αναμονή επιβεβαίωσης</StatusDot>}
            {st.declinedConf > 0 && <StatusDot className="text-red-400">{st.declinedConf} δεν θα έρθουν</StatusDot>}
            {needsResult && <StatusDot className="text-sky-400">Δεν έχει καταγραφεί αποτέλεσμα</StatusDot>}
          </div>
        )}

        {/* Τηλέφωνο: απλό κείμενο (σε υπολογιστή δεν έχει νόημα κλήση) */}
        {phone && (canCall ? (
          <a
            href={`tel:${phone.replace(/[^\d+]/g, '')}`}
            className="mt-3 flex items-center gap-2 rounded-lg border border-brand-accent/40 bg-brand-accent/10 px-3 py-2.5 text-sm font-semibold tabular-nums text-brand-accent active:bg-brand-accent/20"
          >
            <Phone size={16} />
            {phone}
            <span className="ml-auto text-xs font-medium text-brand-accent/80">Κλήση</span>
          </a>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-sm tabular-nums text-slate-300">
            <Phone size={14} className="text-slate-400" />
            {phone}
          </p>
        ))}

        {/* Ενέργειες: Ζήτησε επιβεβαίωση μεγάλο, από κάτω ίσα κουμπιά */}
        <div className="mt-4 flex flex-col gap-2">
          {canRequest && (
            <button
              type="button"
              onClick={handleRequest}
              disabled={sendState !== 'idle'}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand-accent px-3 py-2.5 text-sm font-bold text-black shadow-md shadow-brand-accent/20 hover:brightness-110 transition cursor-pointer disabled:cursor-default disabled:opacity-70"
            >
              {sendState === 'sent' ? <Check size={16} /> : <BellRing size={16} />}
              {sendState === 'sending' ? 'Αποστολή...' : sendState === 'sent' ? 'Στάλθηκε' : alreadyAsked ? 'Ξαναζήτησε επιβεβαίωση' : 'Ζήτησε επιβεβαίωση'}
            </button>
          )}

          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${secondaryCount}, minmax(0, 1fr))` }}>
            <Link to={to} className={secondaryBtn}>
              {needsResult ? <ClipboardList size={14} /> : <ExternalLink size={14} />}
              {needsResult ? 'Αποτέλεσμα' : 'Άνοιγμα'}
            </Link>
            {onMove && (
              <button type="button" onClick={() => onMove(b)} className={secondaryBtn}>
                <CalendarClock size={14} />
                Μετακίνηση
              </button>
            )}
          </div>
        </div>

        {/* Ακύρωση: διακριτικό κείμενο χωρισμένο από τα υπόλοιπα, όχι ένα ακόμα κουμπί στη σειρά */}
        {onCancel && (
          <div className="mt-3 border-t border-zinc-600 pt-2 text-center">
            <button
              type="button"
              onClick={() => onCancel(b)}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium text-red-400/80 hover:bg-red-400/10 hover:text-red-300 transition-colors cursor-pointer"
            >
              <X size={13} />
              Ακύρωση κράτησης
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

export default BookingHoverCard