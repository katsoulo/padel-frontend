import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import logo from "../assets/elev8-logo.png";
import HeaderActions from "./HeaderActions";
import TopGlowLine from "./TopGlowLine";

// Προεπιλεγμένη φωτογραφία, αν η σελίδα δεν δώσει δική της
const DEFAULT_HERO_IMAGE =
    "https://static.wixstatic.com/media/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_8327bcba9aa2455d9e1c04b3db4f07c3~mv2.jpg";

// Κοινό hero για όλες τις σελίδες (εκτός από το Dashboard).
// Props:
// - title:    ο τίτλος της σελίδας (υποχρεωτικό)
// - subtitle: προαιρετικός υπότιτλος κάτω από τον τίτλο
// - icon:     προαιρετικό εικονίδιο lucide δίπλα στον τίτλο (φαίνεται μόνο από sm και πάνω)
// - image:    προαιρετική φωτογραφία (αλλιώς η προεπιλεγμένη)
// - onBack:   προαιρετική συνάρτηση για το "Πίσω" (π.χ. η handleBack του OpenMatchesPage)
// - backTo:   προαιρετικό path για το "Πίσω" (π.χ. "/dashboard"). Αν δεν δοθεί ούτε onBack ούτε backTo, κάνει navigate(-1)
// - compact: αν είναι true, το hero στο κινητό είναι πιο χαμηλό (το λογότυπο και το "Πίσω" μένουν ίδια, ο τίτλος πηγαίνει κάτω-κάτω)
// - glow: αν είναι true, στο κινητό το hero παίρνει και την απαλή λαχανί γραμμή (TopGlowLine) στο κάτω περίγραμμα, όπως στο desktop
// - compactTitle: αν είναι true, στο κινητό ο τίτλος γίνεται μικρότερος και μένει σε μία γραμμή (για μεγάλους τίτλους, ώστε το εικονίδιο να μένει δίπλα στο κείμενο)
function PageHero({ title, subtitle, icon: Icon, image = DEFAULT_HERO_IMAGE, onBack, backTo, compactTitle = false, compact = false, glow = false }) {
    const navigate = useNavigate()

    const handleBack = () => {
        if (onBack) return onBack()
        if (backTo) return navigate(backTo)
        navigate(-1)
    }

    return (
        <>
            {/* ΚΙΝΗΤΟ: όπως ήταν μέχρι τώρα */}
            <div className={`md:hidden relative w-full overflow-hidden ${compact ? 'h-44 sm:h-60' : 'h-56 sm:h-72'}`}>
                <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />
                <div className="absolute inset-x-0 -bottom-px h-1 bg-brand-bg" />
                {glow && <TopGlowLine position="bottom" />}

                <div className={`relative h-full ${compact ? 'p-4' : 'p-6'}`}>
                    <div className="absolute top-3 sm:top-6 left-3 sm:left-6 right-3 sm:right-6 flex justify-between items-start">
                        <button
                            type="button"
                            onClick={handleBack}
                            aria-label="Πίσω"
                            className="w-9 h-9 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border border-brand-accent/60 text-brand-accent hover:bg-brand-accent hover:text-black transition-colors cursor-pointer"
                        >
                            <ChevronLeft size={24} />
                        </button>

                        <Link to="/dashboard" className="-mr-4 -mt-2">
                            <img src={logo} alt="elev8" className="h-20 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                        </Link>
                    </div>

                    <div className={`h-full flex-col flex items-center text-center ${compact ? 'justify-end pb-6' : 'justify-center mt-4'}`}>
                        <h1 className={`flex items-center justify-center gap-2 font-bold text-white drop-shadow-md px-4 leading-tight sm:text-3xl ${
                            compactTitle ? 'text-lg whitespace-nowrap sm:whitespace-normal' : 'text-xl'
                        }`}>
                            {Icon && <Icon className="text-brand-accent shrink-0 w-6 h-6" />}
                            <span>{title}</span>
                        </h1>
                        {subtitle && (
                            <p className="text-slate-300 text-xs sm:text-sm mt-1 drop-shadow-md px-4">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* ΥΠΟΛΟΓΙΣΤΗΣ (md και πάνω): hero band όπως στο Dashboard */}
            <div
                className="hidden md:block relative z-30 bg-cover bg-center"
                style={{ backgroundImage: `linear-gradient(180deg, rgba(0, 5, 16, 0.55) 0%, rgba(18,18,18,0.85) 70%, rgb(18,18,18) 100%), url(${image})` }}
            >
                <div className="w-full px-8 py-16 lg:py-24 flex items-center gap-3">

                    {/* Αριστερή στήλη: λογότυπο */}
                    <div className="flex-1 relative flex justify-start">
                        <Link to="/dashboard" className="absolute left-0 top-1/2 -translate-y-[65%]">   {/* ΑΛΛΑΓΗ 1 */}
                            <img
                                src={logo}
                                alt="elev8"
                                className="-ml-2 lg:-ml-6 md:h-25 lg:h-36 xl:h-40 w-auto object-contain drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity"
                            />
                        </Link>
                    </div>

                    {/* Κεντρική στήλη: τίτλος */}
                    <div className="flex-1 flex flex-col items-center justify-center text-center md:min-h-[68px] lg:min-h-[76px]">   {/* ΑΛΛΑΓΗ 2 */}
                        <h1 className="flex items-center justify-center gap-3 font-bold text-white drop-shadow-md leading-tight md:text-3xl lg:text-4xl">
                            {Icon && <Icon className="text-brand-accent shrink-0 w-8 h-8 lg:w-10 lg:h-10" />}
                            <span>{title}</span>
                        </h1>
                        {subtitle && (
                            <p className="text-slate-300 md:text-base mt-1 drop-shadow-md">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {/* Δεξιά στήλη: ειδοποιήσεις + avatar */}
                    <div className="relative z-10 flex-1 flex justify-end items-center -translate-y-[60%]">   {/* z-10: τα μενού (προφίλ/ειδοποιήσεις) να είναι πάνω από τη γραμμή glow */}
                        <HeaderActions />
                    </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[2px] bg-brand-bg" />
                <TopGlowLine position="bottom" />
            </div>
        </>
    )
}

export default PageHero