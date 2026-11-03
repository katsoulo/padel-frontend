export const GLOW =
  'bg-brand-surface bg-[radial-gradient(circle_260px_at_top_left,rgba(163,230,53,0.10),transparent),radial-gradient(circle_220px_at_bottom_left,rgba(163,230,53,0.06),transparent)]'

// Νέο στυλ: flat επιφάνεια με διακριτικό highlight πάνω
const FLAT =
  'bg-brand-surface bg-gradient-to-b from-white/[0.07] via-white/[0.02] to-transparent ' +
  'shadow-[0_10px_30px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.10)]'

const HOVER =
  'hover:border-brand-accent/60 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40'

  
function Card({
  as: Tag = 'div',
  hover = true,
  flat = false,           // true = χωρίς glow/αναπήδηση (π.χ. OpenMatches)
  highlighted = false,
  emphasis = false,
  accent = null,          // π.χ. 'bg-brand-accent' ή 'bg-yellow-500' για λωρίδα αριστερά
  topGlow = true,        // απαλή λαχανί λάμψη στο πάνω περιγραμμα
  className = '',
  children,
  ...props
}) {
  const pulse = flat ? 'animate-highlight' : 'animate-pulse'
  const border = highlighted
  ? `border-brand-accent ${pulse}`
  : flat
    ? 'border-white/25 border-t-white/20'          
    : 'border-zinc-800'

const ring = highlighted
  ? (flat ? '' : 'ring-1 ring-brand-accent/50')
  : flat
    ? ''                          // στο flat δεν βάζουμε ring, το border φτάνει
    : emphasis
      ? 'ring-1 ring-brand-accent/60'
      : 'ring-1 ring-brand-accent/10'

  const surface = flat ? FLAT : GLOW
  const hoverClass = hover ? HOVER : ''
  const shadow = flat ? '' : 'shadow-md shadow-black/20'

  return (
    <Tag
      className={`${surface} relative overflow-hidden ${topGlow && !flat ? 'border-t-0' : ''} border ${border} ${ring} rounded-xl ${shadow} ${flat ? 'duration-500' : ''} ${hoverClass} ${className}`}
      {...props}
    >
      {topGlow && !flat && (
        <>
          {/* λεπτή λαχανί γραμμή πάνω στο περιγραμμα */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand-accent/70 to-transparent" />
          {/* θολή αντανάκλαση της ίδιας γραμμής, για να "λάμπει" το περιγραμμα */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-[3px] bg-gradient-to-r from-transparent via-brand-accent/25 to-transparent blur-[3px]" />
        </>
      )}
      {accent && <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${accent}`} />}
      {children}
    </Tag>
  )
}

export default Card