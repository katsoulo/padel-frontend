function PageBackground() {
    return (
        //Το wrapper φαίνεται παντού. Τα στοιχεία που θες μόνο σε desktop έχουν δικό τους hidden lg:block
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">

            {/* Λαχανί λάμψεις αριστερά και δεξιά - μόνο desktop */}
            <div className="hidden lg:block absolute -left-40 top-1/3 w-[500px] h-[500px] rounded-full bg-brand-accent/[0.06] blur-3xl" />
            <div className="hidden lg:block absolute -right-24 -bottom-24 w-[600px] h-[600px] rounded-full bg-brand-accent/[0.06] blur-3xl" />

            {/* Λάμψη κάτω από το hero - στο κινητό όπως πριν, σε desktop πιο ήπια */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[200px] w-[360px] h-[200px] lg:w-[900px] lg:h-[200px] rounded-full bg-brand-accent/[0.03] lg:bg-brand-accent/[0.04] blur-3xl" />
            {/* Watermark "8" - μόνο desktop */}
            <span className="hidden lg:block absolute -right-10 bottom-6 select-none font-['Oswald'] font-bold leading-none text-brand-accent/[0.04] text-[420px]">
                8
            </span>
        </div>
    )
}

export default PageBackground