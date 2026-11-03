// Κοινό footer για τις σελίδες: αριστερά, διακριτικό, ίδιο με της σελίδας σύνδεσης
function PageFooter({ className = '' }) {
    return (
        <p className={`text-xs text-slate-500 ${className}`}>
            © elev8 Padel Club — Αθήνα · Πάτρα · Ρέθυμνο
        </p>
    )
}

export default PageFooter