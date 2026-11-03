function TopGlowLine() {
    return (
        <>
            {/* λεπτή λαχανί γραμμή πάνω στο περιγραμμα */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand-accent to-transparent" />
            {/* απαλή αντανάκλαση της ίδιας γραμμής */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-[3px] bg-gradient-to-r from-transparent via-brand-accent/60 to-transparent blur-[3px]" />
        </>
    )
}

export default TopGlowLine