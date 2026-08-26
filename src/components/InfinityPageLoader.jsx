// src/components/InfinityPageLoader.jsx

function InfinityPageLoader({ show }) {
  return (
    <div
      aria-hidden={!show}
      className={`fixed inset-0 z-[100] flex items-center justify-center
                  bg-black/50 backdrop-blur-sm transition-opacity duration-300
                  ${show ? "opacity-100" : "opacity-0 pointer-events-none"}`}
    >
      <svg width="200" height="100" viewBox="0 0 200 100" className="overflow-visible">
        {/* αχνό guide path του ∞ */}
        <path
          id="infinityPath"
          d="M20,50 C20,20 80,20 100,50
             C120,80 180,80 180,50
             C180,20 120,20 100,50
             C80,80 20,80 20,50 Z"
          fill="none"
          stroke="rgba(163,230,53,0.15)"
          strokeWidth="2"
        />

        {/* κινούμενο "ίχνος" γύρω γύρω */}
        <path
          d="M20,50 C20,20 80,20 100,50
             C120,80 180,80 180,50
             C180,20 120,20 100,50
             C80,80 20,80 20,50 Z"
          fill="none"
          stroke="rgba(163,230,53,0.65)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="50 410"
          className="animate-infinity-dash motion-reduce:animate-none"
        />

        {/* η φωτεινή κουκκίδα */}
        <circle
          r="5"
          className="fill-brand-accent motion-reduce:hidden"
          style={{ filter: "drop-shadow(0 0 10px rgba(163,230,53,0.85))" }}
        >
          <animateMotion dur="2.6s" repeatCount="indefinite" rotate="auto">
            <mpath href="#infinityPath" />
          </animateMotion>
        </circle>
      </svg>
    </div>
  );
}

export default InfinityPageLoader;