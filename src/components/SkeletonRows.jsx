//Σκελετός φόρτωσης: γκρι κάρτες που "πάλλονται" μέχρι να έρθουν τα δεδομένα
function SkeletonRows({ rows = 2 }) {
  return (
    <div className="flex flex-col gap-2 mt-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse flex items-center gap-4 rounded-xl border border-zinc-800 border-l-4 border-l-zinc-700 bg-zinc-900/70 p-3">
          <div className="h-5 w-28 sm:w-36 rounded bg-zinc-700/60" />
          <div className="h-4 flex-1 max-w-[220px] rounded bg-zinc-800" />
          <div className="ml-auto h-4 w-20 rounded bg-zinc-800" />
        </div>
      ))}
    </div>
  )
}

export default SkeletonRows