import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Swords, Users, MapPin, ChevronRight, ArrowRight, X } from "lucide-react";
import { createPortal } from "react-dom";

//Φωτογραφίες από τις εγκαταστάσεις (άλλαξέ τες όπως θες)
const IMG_COURT_NIGHT = "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg"
const IMG_TERRACE = "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg"
const IMG_FACILITY = "https://static.wixstatic.com/media/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg/v1/fill/w_800,h_450,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_b823c527a7ed4aa19b6a4cc1a4b8f690~mv2.jpg"


//Σειρά: από το πιο εύκολο (δεν χρειάζεσαι τίποτα) στο πιο "έτοιμο" (πλήρης ομάδα)
const buildOptions = (openCount) => [
  {
    to: '/matches/open',
    icon: Swords,
    title: 'Μπες σε Ματς',
    subtitle: 'Μπες σε ματς που έχει ήδη γήπεδο και κενή θέση',
    cta: 'Δες τα ματς',
    image: IMG_COURT_NIGHT,
    position: 'object-center',
    badge: openCount > 0 ? (openCount === 1 ? '1 ανοιχτό' : `${openCount} ανοιχτά`) : null,
    featured: true,
  },
  {
    to: '/matches/request',
    icon: Users,
    title: 'Ζήτα Παίκτες',
    subtitle: 'Κλείνεις γήπεδο και βρίσκεις όσους λείπουν',
    cta: 'Φτιάξε αίτημα',
    image: IMG_TERRACE,
    position: 'object-center',
  },
  {
    to: '/courts',
    icon: MapPin,
    title: 'Κράτηση Γηπέδου',
    subtitle: 'Είστε όλοι; Κλείστε γήπεδο κατευθείαν',
    cta: 'Κλείσε γήπεδο',
    image: IMG_FACILITY,
    position: 'object-right',
  },
]

function PlayModal({ onClose, openCount = 0 }) {
  const [visible, setVisible] = useState(false)
  const [settled, setSettled] = useState(false)   //μετά το animation εισόδου αφαιρούμε τα delays, για να μην "καθυστερεί" το hover
  const [dragY, setDragY] = useState(0)           //πόσο έχει τραβηχτεί το sheet προς τα κάτω (px)
  const [dragging, setDragging] = useState(false)
  const startYRef = useRef(0)
  const startTimeRef = useRef(0)
  const options = buildOptions(openCount)

  //Κρατάμε το onClose σε ref, ώστε το effect να μην ξανατρέχει σε κάθε render του Dashboard
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  //Ενεργοποιεί το animation μετά το πρώτο render + κλείδωμα scroll + Esc
  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true))
    const settleTimer = setTimeout(() => setSettled(true), 800)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current() }
    document.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(settleTimer)
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  //Swipe προς τα κάτω για κλείσιμο (κινητό)
  const handleDragStart = (e) => {
    startYRef.current = e.touches[0].clientY
    startTimeRef.current = Date.now()
    setDragging(true)
  }

  const handleDragMove = (e) => {
    const delta = e.touches[0].clientY - startYRef.current
    setDragY(Math.max(0, delta))   //μόνο προς τα κάτω
  }

  const handleDragEnd = () => {
    setDragging(false)
    const elapsed = Math.max(Date.now() - startTimeRef.current, 1)
    const velocity = dragY / elapsed   //px ανά ms

    if (dragY > 120 || velocity > 0.6) {
      //Αρκετά τραβηγμένο ή γρήγορο flick: το στέλνουμε εκτός οθόνης και μετά κλείνουμε
      setDragY(window.innerHeight)
      setTimeout(() => onCloseRef.current(), 250)
    } else {
      setDragY(0)   //επιστρέφει στη θέση του
    }
  }

  return createPortal(
    <div
      onClick={onClose}
      style={dragY > 0 ? { opacity: Math.max(1 - dragY / 500, 0.3) } : undefined}
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm ${dragging ? '' : 'transition-opacity duration-300'} ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Παίξε Τώρα"
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`relative overflow-y-auto overflow-x-hidden max-h-[92dvh] w-full sm:max-w-4xl bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/15 shadow-2xl shadow-black/60 rounded-t-3xl sm:rounded-2xl px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8 ${
          dragging ? 'transition-none' : 'transition-all duration-300'
        } ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-full sm:translate-y-4 opacity-0'
        }`}
      >
        {/* Απαλή λάμψη στο πάνω μέρος */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 rounded-full bg-brand-accent/15 blur-3xl" />

        {/* Περιοχή σύρσιμου (χειρολαβή + τίτλος): στο κινητό τραβάς από εδώ για να κλείσεις */}
        <div
          onTouchStart={handleDragStart}
          onTouchMove={handleDragMove}
          onTouchEnd={handleDragEnd}
          onTouchCancel={handleDragEnd}
          className="relative max-sm:touch-none"
        >
          {/* Χειρολαβή (μόνο κινητό) */}
          <div className="sm:hidden mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-600" />

          <div className="relative text-center mb-5 sm:mb-8">
            <h2 className="text-white text-lg sm:text-2xl font-bold">Πώς θέλεις να παίξεις;</h2>
            <span className="block mx-auto mt-2 h-px w-16 bg-brand-accent" />
            <p className="text-slate-400 text-xs sm:text-sm mt-2">Διάλεξε και ξεκινάμε</p>
            <button
              onClick={onClose}
              aria-label="Κλείσιμο"
              className="hidden sm:flex absolute right-0 top-0 w-9 h-9 items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="relative flex flex-col gap-3 sm:grid sm:grid-cols-3 sm:gap-4">
          {options.map(({ to, icon: Icon, title, subtitle, cta, image, position, badge, featured }, i) => (
            <Link
              key={to}
              to={to}
              onClick={onClose}
              style={{ transitionDelay: settled ? '0ms' : visible ? `${120 + i * 90}ms` : '0ms' }}
              className={`group relative flex overflow-hidden rounded-xl border min-h-[96px] sm:min-h-[300px] transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] ${
                visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
              } ${
                featured
                  ? 'border-brand-accent/50 hover:border-brand-accent shadow-lg shadow-brand-accent/10 hover:shadow-brand-accent/25'
                  : 'border-zinc-800 hover:border-brand-accent/60 hover:shadow-lg hover:shadow-black/50'
              }`}
            >
              {/* Φωτογραφία φόντου */}
              <img
                src={image}
                alt=""
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 w-full h-full object-cover ${position} transition-transform duration-700 group-hover:scale-110`}
              />

              {/* Σκούρο gradient για να διαβάζεται το κείμενο: αριστερά→δεξιά στο κινητό, κάτω→πάνω στο desktop */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/80 to-black/55 sm:bg-gradient-to-t sm:from-black sm:via-black/60 sm:to-black/10" />

              {/* Lime λάμψη στο hover */}
              <div className="absolute inset-0 bg-brand-accent/0 group-hover:bg-brand-accent/10 transition-colors duration-300" />

              <div className="relative z-10 flex-1 flex sm:flex-col sm:justify-between items-center sm:items-stretch gap-4 p-4 sm:p-5">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/50 backdrop-blur-sm border border-brand-accent/40 text-brand-accent group-hover:bg-brand-accent group-hover:text-black flex items-center justify-center flex-shrink-0 transition-colors sm:self-start">
                  <Icon size={22} />
                </div>

                <div className="flex-1 sm:flex-none min-w-0 pr-1 sm:pr-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white font-bold text-base sm:text-lg">{title}</span>
                    {badge && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide bg-brand-accent/20 text-brand-accent rounded-full px-2 py-0.5 backdrop-blur-sm">
                        <span className="relative flex w-1.5 h-1.5">
                          <span className="absolute inline-flex w-full h-full rounded-full bg-brand-accent opacity-75 animate-ping" />
                          <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-brand-accent" />
                        </span>
                        {badge}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-300 text-xs sm:text-sm leading-snug mt-1">{subtitle}</p>

                  {/* Desktop: κουμπί-CTA κάτω από το κείμενο */}
                  <span className="hidden sm:inline-flex items-center gap-1.5 mt-4 text-brand-accent text-sm font-semibold">
                    {cta}
                    <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1.5" />
                  </span>
                </div>

                {/* Κινητό: βελάκι δεξιά, σε σκούρο κυκλάκι ώστε να φαίνεται πάνω στη φωτογραφία */}
                <span className="sm:hidden flex-shrink-0 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm border border-brand-accent/40 flex items-center justify-center group-active:bg-brand-accent group-active:text-black text-brand-accent transition-colors">
                  <ChevronRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}

export default PlayModal