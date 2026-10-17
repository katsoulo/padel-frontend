function PageBackground() {
    return (
        <div className="hidden lg:block absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">

            {/* Λαχανί λάμψεις αριστερά και δεξιά */}
            <div className="absolute -left-40 top-1/3 w-[500px] h-[500px] rounded-full bg-brand-accent/[0.06] blur-3xl" />
            <div className="absolute -right-24 -bottom-24 w-[600px] h-[600px] rounded-full bg-brand-accent/[0.06] blur-3xl" />

            {/* Λάμψη κάτω από το hero */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[200px] w-[900px] h-[260px] rounded-full bg-brand-accent/[0.05] blur-3xl" />

            {/* Watermark "8" */}
            <span className="absolute -right-10 bottom-6 select-none font-['Oswald'] font-bold leading-none text-brand-accent/[0.04] text-[420px]">
                8
            </span>
        </div>
    )
}

export default PageBackground