function TopGlowLine({ position = 'top' }) {
    const pos = position === 'bottom' ? 'bottom-0' : 'top-0'   // πάνω (προεπιλογή) ή κάτω στο περίγραμμα
    return (
        <>
            {/* λεπτή λαχανί γραμμή πάνω στο περιγραμμα */}
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-6 ${pos} h-px bg-gradient-to-r from-transparent via-brand-accent to-transparent`} />
            {/* απαλή αντανάκλαση της ίδιας γραμμής */}
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-6 ${pos} h-[3px] bg-gradient-to-r from-transparent via-brand-accent/60 to-transparent blur-[3px]`} />
        </>
    )
}

export default TopGlowLine