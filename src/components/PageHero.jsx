import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import logo from "../assets/elev8-logo.png";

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
// - compactTitle: αν είναι true, στο κινητό ο τίτλος γίνεται μικρότερος και μένει σε μία γραμμή (για μεγάλους τίτλους, ώστε το εικονίδιο να μένει δίπλα στο κείμενο)
function PageHero({ title, subtitle, icon: Icon, image = DEFAULT_HERO_IMAGE, onBack, backTo, compactTitle = false }) {
    const navigate = useNavigate()

    const handleBack = () => {
        if (onBack) return onBack()
        if (backTo) return navigate(backTo)
        navigate(-1)
    }

    return (
        <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden">
            <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />
            {/* Σκούρα gradients ώστε το hero να ενώνεται ομαλά με το φόντο της σελίδας */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

            <div className="relative h-full p-6 md:p-8">
                <div className="absolute top-3 sm:top-6 md:top-8 left-3 sm:left-6 md:left-8 right-3 sm:right-6 md:right-8 flex justify-between items-start">
                    {/* Πίσω: στρογγυλό κουμπί με βελάκι, πάνω αριστερά */}
                    <button
                        type="button"
                        onClick={handleBack}
                        aria-label="Πίσω"
                        className="w-9 h-9 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border border-brand-accent/60 text-brand-accent hover:bg-brand-accent hover:text-black transition-colors cursor-pointer"
                    >
                        <ChevronLeft size={24} />
                    </button>

                    {/* Λογότυπο: πάνω δεξιά, πατιέται και πάει στο dashboard */}
                    <Link to="/dashboard" className="-mr-4 -mt-2">
                        <img src={logo} alt="elev8" className="h-20 sm:h-20 md:h-28 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity" />
                    </Link>
                </div>

                {/* Τίτλος (και προαιρετικά εικονίδιο + υπότιτλος) στο κέντρο */}
                <div className="h-full flex-col flex items-center justify-center text-center mt-4 sm:mt-4 md:mt-6">
                    <h1 className={`flex items-center justify-center gap-2 sm:gap-3 font-bold text-white drop-shadow-md px-4 leading-tight sm:text-3xl md:text-4xl ${
                        compactTitle ? 'text-lg whitespace-nowrap sm:whitespace-normal' : 'text-xl'
                    }`}>
                        {Icon && <Icon className="text-brand-accent shrink-0 w-6 h-6 md:w-10 md:h-10" />}
                        <span>{title}</span>
                    </h1>
                    {subtitle && (
                        <p className="text-slate-300 text-xs sm:text-sm md:text-base mt-1 drop-shadow-md px-4">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default PageHero