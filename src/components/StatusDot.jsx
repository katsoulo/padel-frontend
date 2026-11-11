//Ήρεμο "badge" κατάστασης: μικρή τελεία + κείμενο, χωρίς περίγραμμα
//Το χρώμα περνάει από το className (π.χ. text-emerald-400). Προεπιλογή: ουδέτερο γκρι
function StatusDot({ className = 'text-zinc-400', children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${className}`}>
      <span className="h-2 w-2 rounded-full bg-current flex-shrink-0" />
      {children}
    </span>
  )
}

export default StatusDot