import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { getBookingStatus } from '../utils/bookingStatus'
import { formatTime, formatDuration, minsOf, endMins, withGaps } from '../utils/daySchedule'

const HOUR_PX = 52      //ύψος μίας ώρας. 14 ώρες = ~730px, μέσα σε scroll container
const GUTTER_PX = 46    //πλάτος στήλης με τις ώρες
const LONG_PRESS_MS = 450   //πόσο κρατάμε πατημένο μια κράτηση για να ανοίξει η κάρτα
const MOVE_TOLERANCE = 8    //αν το δάχτυλο κουνηθεί πάνω από τόσα px, είναι scroll και όχι πάτημα
const pad = (h) => String(h).padStart(2, '0')

const stripes = 'repeating-linear-gradient(135deg, rgba(0,0,0,0.35) 0 6px, rgba(0,0,0,0.2) 6px 12px)'
const freeStripes = 'repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 6px, transparent 6px 12px)'
const hourLines = `repeating-linear-gradient(180deg, rgba(255,255,255,0.14) 0 1px, transparent 1px ${HOUR_PX}px)`
const halfLines = `repeating-linear-gradient(180deg, transparent 0 ${HOUR_PX / 2}px, rgba(255,255,255,0.06) ${HOUR_PX / 2}px ${HOUR_PX / 2 + 1}px, transparent ${HOUR_PX / 2 + 1}px ${HOUR_PX}px)`

//Κάθετο χρονοδιάγραμμα για κινητά: οι ώρες πάνε προς τα κάτω, μία στήλη ανά γήπεδο.
//Ανοίγει κεντραρισμένο στην τωρινή ώρα (σήμερα) ή στην πρώτη κράτηση (άλλες μέρες).
//Tap σε κενό σημείο = νέα κράτηση, tap σε κράτηση = όπως στο οριζόντιο.
function DayTimelineVertical({ byCourt, startH, endH, now, nowM, isToday, isPastDay, dateKey, toneOf, goNew, blockClasses, onLongPress }) {
  const scrollRef = useRef(null)
  const press = useRef({ timer: null, fired: false, x: 0, y: 0 })

  const cancelPress = () => {
    clearTimeout(press.current.timer)
    press.current.timer = null
  }
  useEffect(() => () => clearTimeout(press.current.timer), [])

  //Παρατεταμένο πάτημα σε κράτηση: ανοίγει η κάρτα (ίδια με το hover του desktop)
  const startPress = (e, data) => {
    const el = e.currentTarget
    cancelPress()
    press.current.fired = false
    press.current.x = e.clientX
    press.current.y = e.clientY
    press.current.timer = setTimeout(() => {
      press.current.timer = null
      press.current.fired = true
      navigator.vibrate?.(15)
      onLongPress?.({ ...data, rect: el.getBoundingClientRect() })
    }, LONG_PRESS_MS)
  }
  const movePress = (e) => {
    if (!press.current.timer) return
    if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > MOVE_TOLERANCE) cancelPress()
  }

  const n = endH - startH
  const span = n * 60
  const height = n * HOUR_PX
  const hours = Array.from({ length: n }, (_, i) => startH + i)
  const topOf = (m) => Math.min(height, Math.max(0, ((m - startH * 60) / 60) * HOUR_PX))

  const showNow = isToday && nowM > startH * 60 && nowM < endH * 60
  const pastPx = isPastDay ? height : isToday ? topOf(nowM) : 0
  const compact = byCourt.length > 2   //με 3+ γήπεδα οι στήλες στενεύουν: στο κινητό (<640px) μόνο η ώρα έναρξης, από tablet και πάνω ολόκληρο το διάστημα
  const cols = `${GUTTER_PX}px repeat(${byCourt.length}, minmax(0, 1fr))`

  //Αρχική θέση scroll: μία ώρα πριν από τώρα, ή λίγο πριν την πρώτη κράτηση της μέρας
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const starts = byCourt.flatMap(([, { list }]) => list.map((b) => minsOf(new Date(b.startTime))))
    const target = isToday ? nowM - 60 : starts.length ? Math.min(...starts) - 30 : startH * 60
    el.scrollTop = topOf(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey])

  const onColClick = (e, courtId, list) => {
    if (isPastDay || e.target.closest('a')) return
    const rect = e.currentTarget.getBoundingClientRect()
    const m = startH * 60 + ((e.clientY - rect.top) / rect.height) * span
    const snapped = Math.floor(m / 15) * 15
    if ((isToday && snapped < nowM) || snapped >= endH * 60) return
    if (list.some((b) => m >= minsOf(new Date(b.startTime)) && m < endMins(b))) return
    const until = list
      .map((b) => minsOf(new Date(b.startTime)))
      .filter((s) => s > snapped)
      .sort((a, b) => a - b)[0]
    goNew(courtId, snapped, until)
  }

  return (
    <div
      ref={scrollRef}
      className="max-h-[70vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.22)_transparent] rounded-xl border border-zinc-800 bg-black/30 shadow-inner shadow-black/40"
    >
      {/* Επικεφαλίδα με τα γήπεδα: μένει κολλημένη πάνω όσο σκρολάρεις */}
      <div
        className="sticky top-0 z-20 grid border-b border-zinc-800 bg-zinc-950/95 backdrop-blur"
        style={{ gridTemplateColumns: cols }}
      >
        <div />
        {byCourt.map(([court, { list }]) => (
          <div key={court} className="min-w-0 px-1 py-2 text-center leading-tight">
            <span className="block truncate text-sm font-bold text-white">{court.replace(/^padel\s+/i, '')}</span>
            <span className={`block truncate text-[11px] ${list.length === 0 ? 'text-brand-accent/80' : 'text-slate-400'}`}>
              {list.length === 0 ? 'Ελεύθερο' : `${list.length} ${list.length === 1 ? 'κράτηση' : 'κρατήσεις'}`}
            </span>
          </div>
        ))}
      </div>

      <div className="relative grid" style={{ gridTemplateColumns: cols, height }}>
        {/* Στήλη ωρών */}
        <div className="relative">
          {hours.map((h, i) => (
            <span
              key={h}
              className={`absolute right-1.5 text-[11px] tabular-nums text-slate-400 ${i === 0 ? 'translate-y-0.5' : '-translate-y-1/2'}`}
              style={{ top: i * HOUR_PX }}
            >
              {pad(h)}:00
            </span>
          ))}
          {showNow && (
            <span
              className="absolute right-0.5 z-[3] -translate-y-1/2 rounded-full bg-brand-accent px-1.5 text-[11px] font-semibold leading-4 tabular-nums text-black"
              style={{ top: topOf(nowM) }}
            >
              {formatTime(now)}
            </span>
          )}
        </div>

        {/* Μία στήλη ανά γήπεδο */}
        {byCourt.map(([court, { id: courtId, list }]) => (
          <div
            key={court}
            onClick={(e) => onColClick(e, courtId, list)}
            className={`relative border-l border-zinc-800 bg-zinc-900/70 ${isPastDay ? '' : 'cursor-pointer'}`}
            style={{ backgroundImage: `${halfLines}, ${hourLines}` }}
          >
            {pastPx > 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: pastPx, backgroundImage: stripes }} />
            )}
            {!isPastDay && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-brand-accent/[0.05]"
                style={{ top: pastPx }}
              />
            )}
            {showNow && (
              <div className="pointer-events-none absolute inset-x-0 z-[0] h-0.5 bg-brand-accent" style={{ top: topOf(nowM) }} />
            )}

            {withGaps(list, now).filter((i) => !i.nowLine).map((item) => {
              //"Ελεύθερο": μόνο οπτικό μπλοκ, το tap το χειρίζεται η στήλη
              if (item.gap) {
                if (item.minutes < 60) return null   //κάτω από 60' δεν χωράει κράτηση (οι διάρκειες είναι 60/90/120)
                const top = topOf(minsOf(item.from))
                const h = topOf(minsOf(item.to)) - top
                return (
                  <div
                    key={item.id}
                    className="pointer-events-none absolute inset-x-[3px] z-[1] flex items-center justify-center rounded-[10px] border border-dashed border-zinc-500/60 px-1 text-xs text-slate-300"
                    style={{ top: top + 2, height: Math.max(0, h - 4), backgroundImage: freeStripes }}
                  >
                    {h >= 44 && <span className="truncate">Ελεύθερο{!compact && h >= 60 ? ` · ${formatDuration(item.minutes)}` : ''}</span>}
                  </div>
                )
              }

              const st = getBookingStatus(item)
              const tone = toneOf(item, st)
              const top = topOf(minsOf(new Date(item.startTime)))
              const h = topOf(endMins(item)) - top
              const who = item.player?.fullName || item.guestName || '-'
              const isLive = new Date(item.startTime) <= now && new Date(item.endTime) >= now
              const progress = isLive
                ? Math.min(100, Math.max(0, ((now - new Date(item.startTime)) / (new Date(item.endTime) - new Date(item.startTime))) * 100))
                : 0
              const progressBg = isLive
                ? `linear-gradient(180deg, rgba(0,0,0,0.22) ${progress}%, rgba(255,255,255,0.15) ${progress}% calc(${progress}% + 2px), transparent calc(${progress}% + 2px))`
                : undefined
              const to = tone === 'sky'
                ? '/matches/register'
                : item.matchRequest ? `/my-court-bookings?highlightMatch=${item.matchRequest.id}` : '/my-court-bookings'
              return (
                <Link
                  key={item.id}
                  to={to}
                  className={`absolute inset-x-[3px] z-[1] flex select-none flex-col justify-start overflow-hidden rounded-[10px] border px-2 py-1 shadow-md shadow-black/35 transition ${blockClasses[tone]} ${new Date(item.endTime) < now ? 'saturate-[.60] brightness-70' : ''}`}
                  style={{ top: top + 2, height: Math.max(0, h - 4), WebkitTouchCallout: 'none', backgroundImage: progressBg }}
                  draggable={false}
                  onPointerDown={(e) => startPress(e, { b: item, st, to, needsResult: tone === 'sky', tone })}
                  onPointerMove={movePress}
                  onPointerUp={cancelPress}
                  onPointerCancel={cancelPress}
                  onPointerLeave={cancelPress}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => { if (press.current.fired) { e.preventDefault(); press.current.fired = false } }}
                >
                  {isLive && (
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
                    </span>
                  )}
                  <span className="block truncate text-[13px] font-semibold tabular-nums leading-tight whitespace-nowrap">
                    {formatTime(item.startTime)}
                    <span className={compact ? 'hidden sm:inline' : ''}>{` – ${formatTime(item.endTime)}`}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-medium leading-tight">{who}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default DayTimelineVertical