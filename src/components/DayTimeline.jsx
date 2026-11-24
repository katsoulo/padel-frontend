import { Link, useNavigate } from 'react-router-dom'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Plus } from 'lucide-react'
import { getBookingStatus, getPendingIssues } from '../utils/bookingStatus'
import { OPEN_HOUR, CLOSE_HOUR } from '../utils/clubHours'
import { formatTime, formatDuration, minsOf, endMins, withGaps, bookingTone } from '../utils/daySchedule'
import DayNavigator, { isSameDay, startOfDay } from './DayNavigator'
import TopGlowLine from './TopGlowLine'
import StatusDot from './StatusDot'
import SkeletonRows from './SkeletonRows'
import BookingHoverCard from './BookingHoverCard'
import DayTimelineVertical from './DayTimelineVertical'

const BLOCK = {
  ok: 'border-brand-accent bg-brand-accent text-[#1a3306]',
  amber: 'border-amber-400 bg-amber-400 text-[#4a2606]',
  red: 'border-red-400 bg-red-400 text-[#4a0f0f]',
  sky: 'border-sky-400 bg-sky-400 text-[#06283d]',
}

const pad = (h) => String(h).padStart(2, '0')
const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
const ceil15 = (m) => Math.ceil(m / 15) * 15
const DURATIONS = [60, 90, 120]   //οι διάρκειες που επιτρέπει η φόρμα νέας κράτησης

//Ο άξονας της ημέρας, μία σειρά ανά γήπεδο, ένα μπλοκ ανά κράτηση.
//date: η μέρα που εμφανίζεται, courts: όλα τα γήπεδα που θέλουμε να φαίνονται (και όσα δεν έχουν κρατήσεις)
//onMoveBooking / onCancelBooking / onRequestConfirmation: προαιρετικά, για τα κουμπιά της κάρτας στο hover
function DayTimeline({ bookings, loading = false, date, courts = [], onDateChange, onMoveBooking, onCancelBooking, onRequestConfirmation }) {
  const navigate = useNavigate()
  const [now, setNow] = useState(new Date())
  const [ghost, setGhost] = useState(null)   //{ court, min }: η ώρα κάτω από τον κέρσορα
  const [drag, setDrag] = useState(null)     //{ court, from, to, max }: σύρσιμο για διάρκεια
  const [hover, setHover] = useState(null)   //{ b, st, to, needsResult, rect }: κάρτα στο hover
  const hoverTimer = useRef(null)
  //Κινητό και tablet (<1024px): κάθετο χρονοδιάγραμμα. Από 1024px και πάνω μένει το οριζόντιο
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const on = () => setIsMobile(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const suppressClick = useRef(false)        //μετά από σύρσιμο με ποντίκι το click δεν πρέπει να ξαναπάει σε navigate

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  //Esc ακυρώνει το σύρσιμο. Scroll κλείνει την κάρτα (είναι fixed, δεν ακολουθεί το μπλοκ)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setDrag(null) }
    const onScroll = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-booking-card]')) return   //scroll μέσα στην ίδια την κάρτα
      setHover(null)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      clearTimeout(hoverTimer.current)
    }
  }, [])

  //Κινητό: πάτημα έξω από την κάρτα την κλείνει. Δεν υπάρχει διάφανο φόντο που να μπλοκάρει, ώστε να μπορείς να κρατήσεις
  //πατημένη άλλη κράτηση και η κάρτα να αλλάξει κατευθείαν. Το click που ακολουθεί το πάτημα-κλείσιμο αγνοείται
  //(αλλιώς ένα απλό πάτημα έξω θα άνοιγε και την κράτηση που βρίσκεται από κάτω)
  const dismissClick = useRef(false)
  useEffect(() => {
    if (!hover || !isMobile) return
    const onDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-booking-card]')) return
      setHover(null)
      dismissClick.current = true
      const release = () => setTimeout(() => { dismissClick.current = false }, 350)
      window.addEventListener('pointerup', release, { once: true })
      window.addEventListener('pointercancel', release, { once: true })
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [hover, isMobile])
  useEffect(() => {
    const onClick = (e) => {
      if (!dismissClick.current) return
      dismissClick.current = false
      e.preventDefault()
      e.stopPropagation()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  const byCourt = useMemo(() => {
    const map = new Map()
    courts.forEach((c) => map.set(c.name, { id: c.id, list: [] }))
    bookings.forEach((b) => {
      const key = b.court?.name || '-'
      if (!map.has(key)) map.set(key, { id: b.court?.id ?? b.courtId ?? null, list: [] })
      map.get(key).list.push(b)
    })
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'el', { numeric: true }))
  }, [bookings, courts])

  if (!loading && bookings.length === 0 && byCourt.length === 0 && !onDateChange) return null

  const day = date || now
  const isToday = isSameDay(day, now)
  const isPastDay = !isToday && startOfDay(day) < startOfDay(now)
  const dateKey = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`

  const starts = bookings.map((b) => minsOf(new Date(b.startTime)))
  const ends = bookings.map((b) => endMins(b))
  const startH = Math.min(OPEN_HOUR, ...starts.map((m) => Math.floor(m / 60)))
  const endH = Math.max(CLOSE_HOUR, ...ends.map((m) => Math.ceil(m / 60)))

  const hours = Array.from({ length: endH - startH }, (_, i) => startH + i)
  const n = hours.length
  const span = n * 60
  const pct = (m) => Math.min(100, Math.max(0, ((m - startH * 60) / span) * 100))
  const nowM = minsOf(now)
  const showNow = isToday && nowM > startH * 60 && nowM < endH * 60
  const pastWidth = isPastDay ? 100 : isToday && nowM > startH * 60 ? pct(nowM) : 0

  //Χρώμα μπλοκ: κόκκινο = απουσίες, κεχριμπαρί = λείπουν παίκτες, γαλάζιο = λείπει αποτέλεσμα, λαχανί = εντάξει
  const toneOf = (b, st) => {
    const tone = bookingTone(st)
    if (tone !== 'ok') return tone
    const needsResult = b.player && getPendingIssues(b, now).some((i) => i.type === 'NO_RESULT')
    return needsResult ? 'sky' : 'ok'
  }

  //Νέα κράτηση με προσυμπληρωμένα γήπεδο/ημερομηνία/ώρα (η σελίδα /bookings/new διαβάζει τα query params)
  //untilMin: μέχρι πού χωράει (επόμενη κράτηση), endMin: η λήξη που διάλεξε ο owner με σύρσιμο
  const goNew = (courtId, startMin, untilMin, endMin) => {
    if (isPastDay) return
    const start = isToday ? Math.max(startMin, ceil15(nowM)) : startMin
    if (untilMin && start >= untilMin) return
    const p = new URLSearchParams({ date: dateKey, start: hhmm(start) })
    if (courtId != null) p.set('courtId', courtId)
    if (untilMin) p.set('until', hhmm(untilMin))
    if (endMin && endMin > start) p.set('end', hhmm(endMin))
    navigate(`/bookings/new?${p}`)
  }

  //Ώρα κάτω από τον κέρσορα (στρογγυλεμένη στα 15') και μέχρι πού χωράει (αρχή της επόμενης κράτησης)
  //null αν εκεί δεν επιτρέπεται κράτηση (παρελθόν ή μέσα σε άλλη κράτηση)
  const slotAt = (e, list) => {
    if (isPastDay || e.target.closest('a')) return null
    const rect = e.currentTarget.getBoundingClientRect()
    const m = startH * 60 + ((e.clientX - rect.left) / rect.width) * span
    const snapped = Math.floor(m / 15) * 15
    if ((isToday && snapped < nowM) || snapped >= endH * 60) return null

    if (list.some((b) => m >= minsOf(new Date(b.startTime)) && m < endMins(b))) return null

    const until = list
      .map((b) => minsOf(new Date(b.startTime)))
      .filter((s) => s > snapped)
      .sort((a, b) => a - b)[0]
    return { min: snapped, until }
  }

  //Λεπτά κάτω από τον κέρσορα (χωρίς στρογγύλεμα), για το σύρσιμο
  const minAt = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return startH * 60 + ((e.clientX - rect.left) / rect.width) * span
  }

  //Κλικ (κινητό / αφής): ίδια συμπεριφορά με πριν. Με ποντίκι το χειρίζεται το pointerup
  const onRowClick = (e, courtId, list) => {
    if (suppressClick.current) { suppressClick.current = false; return }
    const s = slotAt(e, list)
    if (s) goNew(courtId, s.min, s.until)
  }

  //Σύρσιμο: μόνο με ποντίκι, ώστε στο κινητό να μένει ο οριζόντιος scroll
  const onRowDown = (e, court, list) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const s = slotAt(e, list)
    if (!s) return
    e.currentTarget.setPointerCapture(e.pointerId)   //συνεχίζουμε να παίρνουμε events και αν βγει ο κέρσορας από τη γραμμή
    const max = s.until ?? endH * 60
    setHover(null)
    setGhost(null)
    setDrag({ court, from: s.min, to: Math.min(s.min + 60, max), max, startX: e.clientX, dragged: false })
  }

  const onRowMove = (e, court, list) => {
    if (drag) {
      if (drag.court !== court) return
      //Η λήξη κουμπώνει στη πιο κοντινή επιτρεπτή διάρκεια (60/90/120') που χωράει πριν την επόμενη κράτηση
      const dragged = drag.dragged || Math.abs(e.clientX - drag.startX) > 5   //κάτω από 5px = απλό κλικ
      const raw = minAt(e) - drag.from
      const fits = DURATIONS.filter((d) => drag.from + d <= drag.max)
      if (!fits.length) return
      const best = fits.reduce((a, d) => (Math.abs(d - raw) < Math.abs(a - raw) ? d : a), fits[0])
      const to = drag.from + best
      if (to !== drag.to || dragged !== drag.dragged) setDrag((d) => (d ? { ...d, to, dragged } : d))
      return
    }
    if (e.pointerType !== 'mouse') return
    const s = slotAt(e, list)
    if (!s) return setGhost(null)
    const rect = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - rect.top   //ύψος του κέρσορα μέσα στη γραμμή
    setGhost({ court, min: s.min, y })
  }

  const onRowUp = (e, courtId) => {
    if (!drag) return
    const d = drag
    setDrag(null)
    suppressClick.current = true
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    //Χωρίς πραγματικό σύρσιμο = απλό κλικ: δεν στέλνουμε λήξη
    goNew(courtId, d.from, d.max === endH * 60 ? null : d.max, d.dragged ? d.to : null)
  }

  //Κάρτα στο hover: μόνο σε συσκευές με ποντίκι. Μικρή καθυστέρηση στο κλείσιμο ώστε να προλαβαίνει ο κέρσορας να πάει στην κάρτα
  const showCard = (e, data) => {
    if (drag || !window.matchMedia('(hover: hover)').matches) return
    clearTimeout(hoverTimer.current)
    setHover({ ...data, rect: e.currentTarget.getBoundingClientRect() })
  }
  const hideCard = () => {
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setHover(null), 150)
  }
  const keepCard = () => clearTimeout(hoverTimer.current)

  const bands = `repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0, rgba(255,255,255,0.035) calc(100% / ${n}), transparent calc(100% / ${n}), transparent calc(200% / ${n}))`
  const halfLines = `repeating-linear-gradient(90deg, transparent 0, transparent calc(50% / ${n} - 0.5px), rgba(255,255,255,0.07) calc(50% / ${n} - 0.5px), rgba(255,255,255,0.07) calc(50% / ${n} + 0.5px), transparent calc(50% / ${n} + 0.5px), transparent calc(100% / ${n}))`
  const stripes = 'repeating-linear-gradient(135deg, rgba(0,0,0,0.35) 0 6px, rgba(0,0,0,0.2) 6px 12px)'
  const freeStripes = 'repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 6px, transparent 6px 12px)'

  return (
    <div className="relative overflow-hidden bg-brand-surface border border-brand-accent/30 ring-1 ring-brand-accent/10 rounded-xl p-3 sm:p-5 shadow-[0_10px_30px_rgba(0,0,0,0.4),0_0_40px_rgba(163,230,53,0.10)] mb-6 animate-fade-in-up card-grain card-glow-timeline">
      <TopGlowLine />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-3 mb-4">
        <h2 className="flex items-center gap-2 text-white text-base lg:text-lg font-bold uppercase tracking-wide">
          <span aria-hidden="true" className="w-[5px] h-[34px] rounded-full bg-lime-400 shadow-[0_0_14px_rgba(163,230,53,.6)] flex-shrink-0" />
          <Clock size={24} strokeWidth={2} className="-ml-1 flex-shrink-0 text-white" />
          Χρονοδιάγραμμα
        </h2>

        {onDateChange && <DayNavigator date={day} onChange={onDateChange} bare />}

        <div className="hidden lg:block" />   {/* κενή στήλη ώστε η ημέρα να μένει στο κέντρο */}
      </div>

      {loading && byCourt.length === 0 ? (
        <SkeletonRows rows={2} />
        ) : byCourt.length === 0 ? (
          <p className="text-slate-400 text-sm py-4 text-center">Δεν υπάρχουν κρατήσεις για αυτή τη μέρα</p>
      ) : isMobile ? (
        <DayTimelineVertical
          byCourt={byCourt}
          startH={startH}
          endH={endH}
          now={now}
          nowM={nowM}
          isToday={isToday}
          isPastDay={isPastDay}
          dateKey={dateKey}
          toneOf={toneOf}
          goNew={goNew}
          blockClasses={BLOCK}
          onLongPress={setHover}
        />
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[780px] rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40 p-3 sm:p-4">
            <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[130px_1fr] gap-y-3">
              <div />

              <div className="relative">
                <div className="relative h-[24px]">
                  {showNow && (
                    <span
                      className="absolute top-0 -translate-x-1/2 z-[3] rounded-full bg-brand-accent px-2 text-xs font-semibold leading-5 text-black"
                      style={{ left: `${pct(nowM)}%` }}
                    >
                      {formatTime(now)}
                    </span>
                  )}
                </div>
                <div className="grid h-[26px] text-xs sm:text-sm text-slate-300 tabular-nums" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                  {hours.map((h) => (
                    <span key={h} className="relative border-l border-white/45 pl-1.5 leading-[26px]">
                      {pad(h)}
                      <span className="absolute bottom-0 left-1/2 h-2 w-px bg-white/35" />
                    </span>
                  ))}
                </div>
              </div>

              {byCourt.map(([court, { id: courtId, list }]) => (
                <Fragment key={court}>
                  <div className="flex flex-col justify-center pr-2 leading-tight">
                    <span className="text-[15px] font-bold text-white">{court}</span>
                    <span className={`text-xs ${list.length === 0 ? 'text-brand-accent/80' : 'text-slate-400'}`}>
                      {list.length === 0 ? 'Ελεύθερο' : `${list.length} ${list.length === 1 ? 'κράτηση' : 'κρατήσεις'}`}
                    </span>
                  </div>
                  <div
                    onClick={(e) => onRowClick(e, courtId, list)}
                    onPointerDown={(e) => onRowDown(e, court, list)}
                    onPointerMove={(e) => onRowMove(e, court, list)}
                    onPointerUp={(e) => onRowUp(e, courtId)}
                    onPointerCancel={() => setDrag(null)}
                    onMouseLeave={() => setGhost(null)}
                    className={`relative h-[84px] select-none rounded-xl border border-zinc-800 bg-zinc-900/70 shadow-md shadow-black/30 overflow-hidden ${isPastDay ? '' : 'cursor-pointer'}`}
                    style={{ backgroundImage: `${halfLines}, ${bands}` }}
                  >
                    {pastWidth > 0 && (
                      <div className="pointer-events-none absolute inset-y-0 left-0" style={{ width: `${pastWidth}%`, backgroundImage: stripes }} />
                    )}
                    {!isPastDay && (
                      <div
                        className="pointer-events-none absolute inset-y-0 right-0 bg-brand-accent/[0.05]"
                        style={{ left: `${pastWidth}%` }}
                      />
                    )}
                    {showNow && (
                      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-brand-accent z-[0]" style={{ left: `${pct(nowM)}%` }} />
                    )}

                    {/* Ένδειξη ώρας κάτω από τον κέρσορα (hover): λεπτή γραμμή + κάψουλα με την ώρα */}
                    {!drag && ghost?.court === court && (
                      <div
                        className="pointer-events-none absolute inset-y-0 z-[2] -translate-x-1/2"
                        style={{ left: `${pct(ghost.min)}%` }}
                      >
                        <div className="mx-auto h-full w-px bg-brand-accent/50" />
                        <div
                          className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-brand-accent/60 bg-zinc-900 px-2 py-0.5 text-xs font-semibold tabular-nums text-brand-accent"
                          style={{ top: Math.min(Math.max(ghost.y - 34, 2), 56) }}
                        >
                          <Plus size={12} />
                          {hhmm(ghost.min)}
                        </div>
                      </div>
                    )}

                    {/* Επιλογή διάρκειας με σύρσιμο: διακεκομμένο μπλοκ + λαβή στη λήξη */}
                    {drag?.dragged && drag.court === court && (
                      <div
                        className="pointer-events-none absolute top-[9px] bottom-[9px] z-[2] flex items-center justify-center rounded-[10px] border-2 border-dashed border-brand-accent bg-brand-accent/15 px-2"
                        style={{ left: `${pct(drag.from)}%`, width: `${pct(drag.to) - pct(drag.from)}%` }}
                      >
                        <span className="truncate text-sm font-semibold tabular-nums text-brand-accent">
                          {pct(drag.to) - pct(drag.from) > 9
                            ? `${hhmm(drag.from)} – ${hhmm(drag.to)} · ${formatDuration(drag.to - drag.from)}`
                            : hhmm(drag.to)}
                        </span>
                        <span className="absolute right-[-3px] top-1/2 h-6 w-1.5 -translate-y-1/2 rounded-full bg-brand-accent" />
                      </div>
                    )}

                    {withGaps(list, now).filter((i) => !i.nowLine).map((item) => {
                      //"Ελεύθερο": μόνο οπτικό μπλοκ, το hover και το κλικ τα χειρίζεται η σειρά
                      if (item.gap) {
                        const left = pct(minsOf(item.from))
                        const width = pct(minsOf(item.to)) - left
                        return (
                          <div
                            key={item.id}
                            className="pointer-events-none absolute top-[9px] bottom-[9px] z-[1] rounded-[10px] border border-dashed border-zinc-500/60 flex items-center justify-center px-2 text-sm text-slate-300"
                            style={{ left: `calc(${left}% + 3px)`, width: `calc(${width}% - 6px)`, backgroundImage: freeStripes }}
                          >
                            <span className="truncate">{width > 8 ? `Ελεύθερο · ${formatDuration(item.minutes)}` : null}</span>
                          </div>
                        )
                      }

                      const st = getBookingStatus(item)
                      const tone = toneOf(item, st)
                      const needsResult = tone === 'sky'   //γαλάζιο = λείπει αποτέλεσμα
                      const left = pct(minsOf(new Date(item.startTime)))
                      const width = pct(endMins(item)) - left
                      const who = item.player?.fullName || item.guestName || '-'
                      const isLive = new Date(item.startTime) <= now && new Date(item.endTime) >= now
                      const showCount = st.total !== null && width >= 10.5   // ίδιο όριο πλάτους με την ώρα, για να μην στριμώχνεται
                      const progress = isLive
                        ? Math.min(100, Math.max(0, ((now - new Date(item.startTime)) / (new Date(item.endTime) - new Date(item.startTime))) * 100))
                        : 0
                      const progressBg = isLive
                        ? `linear-gradient(90deg, rgba(0,0,0,0.22) ${progress}%, rgba(255,255,255,0.15) ${progress}% calc(${progress}% + 2px), transparent calc(${progress}% + 2px))`
                        : undefined
                      const to = needsResult
                        ? '/matches/register'
                        : item.matchRequest ? `/my-court-bookings?highlightMatch=${item.matchRequest.id}` : '/my-court-bookings'
                      return (
                      <Link
                          key={item.id}
                          to={to}
                          onMouseEnter={(e) => showCard(e, { b: item, st, to, needsResult, tone })}
                          onMouseLeave={hideCard}
                          title={undefined}
                          className={`absolute top-[9px] bottom-[9px] z-[1] rounded-[10px] border px-3 flex flex-col justify-center overflow-hidden shadow-md shadow-black/35 hover:brightness-110 transition ${BLOCK[tone]} ${new Date(item.endTime) < now ? 'saturate-[.60] brightness-70' : ''}`}
                          style={{ left: `calc(${left}% + 3px)`, width: `calc(${width}% - 6px)`, backgroundImage: progressBg }}
                        >
                          {isLive && (
                            <span className="absolute right-1.5 top-1.5 flex h-2 w-2" aria-hidden="true">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
                            </span>
                          )}
                          <span className="block text-[15px] font-semibold tabular-nums leading-tight whitespace-nowrap">
                            {width >= 10.5 ? `${formatTime(item.startTime)} – ${formatTime(item.endTime)}` : formatTime(item.startTime)}
                          </span>
                          <span className={`block truncate text-sm font-medium leading-tight mt-0.5 ${showCount ? 'pr-9' : ''}`}>{who}</span>
                          {/* Παίκτες κάτω δεξιά (π.χ. 2/4): μόνο σε ματς με match request και όταν χωράει στο μπλοκ */}
                          {showCount && (
                            <span className="absolute right-2 bottom-1.5 rounded-md bg-black/15 px-1.5 text-xs font-bold tabular-nums leading-5" title={`${st.filled} από ${st.total} παίκτες`}>
                              {st.filled}/{st.total}
                            </span>
                          )}
                        </Link>
                      )
                    })}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
      {!loading && bookings.length === 0 && !isPastDay && (
        <p className="mt-3 text-center text-sm text-slate-400">
          Καμία κράτηση {isToday ? 'σήμερα' : 'αυτή τη μέρα'} · {isMobile ? 'πάτα σε μια ώρα για νέα κράτηση' : 'πάτα ή σύρε πάνω σε μια ώρα για νέα κράτηση'}
        </p>
      )}

      {isMobile && bookings.length > 0 && (
        <p className="mt-2 text-center text-xs text-slate-500">Κράτα πατημένη μια κράτηση για λεπτομέρειες</p>
      )}

      {bookings.length > 0 && (
        <>
        {/* λεπτή λευκή διαχωριστική γραμμή που ξεθωριάζει στα άκρα */}
        <div aria-hidden="true" className="mt-4 h-px bg-gradient-to-r from-transparent via-brand-accent/50 via-60% to-amber-400/50" />
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5 gap-y-1">
          <StatusDot className="text-brand-accent max-sm:text-[11px] max-sm:gap-1">Δεν χρειάζεται ενέργεια</StatusDot>
          <StatusDot className="text-amber-400 max-sm:text-[11px] max-sm:gap-1">Λείπουν παίκτες</StatusDot>
          <StatusDot className="text-red-400 max-sm:text-[11px] max-sm:gap-1">Απουσίες</StatusDot>
          <StatusDot className="text-sky-400 max-sm:text-[11px] max-sm:gap-1">Χωρίς αποτέλεσμα</StatusDot>
        </div>
        </>
      )}

      {/* Κινητό: σκούρο φόντο πίσω από την κάρτα. pointer-events-none, ώστε ένα νέο παρατεταμένο πάτημα σε άλλη κράτηση να δουλεύει */}
      {hover && isMobile && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 bg-black/70" />}

      {hover && (() => {
        const editable = new Date(hover.b.endTime) >= now   //περασμένες κρατήσεις: χωρίς Μετακίνηση/Ακύρωση
        return (
          <BookingHoverCard
            data={hover}
            modal={isMobile}
            onClose={isMobile ? () => setHover(null) : undefined}
            onEnter={isMobile ? undefined : keepCard}
            onLeave={isMobile ? undefined : hideCard}
            onMove={editable && onMoveBooking ? (b) => { setHover(null); onMoveBooking(b) } : undefined}
            onCancel={editable && onCancelBooking ? (b) => { setHover(null); onCancelBooking(b) } : undefined}
            onRequestConfirmation={editable ? onRequestConfirmation : undefined}
          />
        )
      })()}
    </div>
  )
}

export default DayTimeline