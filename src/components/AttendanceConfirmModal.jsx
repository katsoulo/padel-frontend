import { useEffect, useState } from "react";
import apiClient from "../api/client";

//Ελεγχει περιοδικα αν υπαρχει εκκρεμες αιτημα επιβεβαιωσης παρουσιας
//και δειχνει popup οπου κι αν ειναι mounted (dashboard, notifications, κλπ)
function AttendanceConfirmModal() {
    const [pending, setPending] = useState(null) // { notificationId, booking }

    const checkPending = () => {
    apiClient
        .get('/notifications/summary', { skipLoading: true })
        .then((res) => {
            //τα popups περιέχουν ήδη μόνο αδιάβαστες, οπότε ψάχνουμε μόνο το αίτημα παρουσίας
            const req = res.data.popups.find(
                (n) => n.type === 'ATTENDANCE_CONFIRM_REQUEST' && n.booking
            )
            if (req) setPending({ notificationId: req.id, booking: req.booking })
        })
        .catch(() => {})
}

    useEffect(() => {
        checkPending()
        const interval = setInterval(checkPending, 120000) // ξαναέλεγχος κάθε 2 λεπτα

        //Ακούμε το custom event 'auth-changed' που εκπέμπεται από το LoginPage
        //αμέσως μετά από επιτυχές login, ώστε να ελέγξουμε για εκκρεμές αίτημα
        //επιβεβαίωσης παρουσίας άμεσα, χωρίς να περιμένουμε το επόμενο interval (έως 2 λεπτά)
        window.addEventListener('auth-changed', checkPending)
        
        return () => {
             clearInterval(interval)
             window.removeEventListener('auth-changed', checkPending)
        }
    }, [])

    const formatDateTime = (iso) =>
        new Date(iso).toLocaleString('el-GR', {
            weekday: 'long', day: '2-digit', month: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })

    const respond = async (status) => {
        if (!pending) return
        try {
            await apiClient.patch(`/bookings/${pending.booking.id}/confirm`, { status })
            await apiClient.patch(`/notifications/${pending.notificationId}/read`).catch(() => {})
        } catch (err) {
            // αγνοούμε, θα ξαναφανεί στο επόμενο check αν κάτι πήγε στραβά
        } finally {
            setPending(null)
        }
    }

    if (!pending) return null

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
            <div className="bg-brand-surface rounded-xl p-6 max-w-sm w-full border border-white/10">
                <h3 className="text-white font-semibold mb-2">Θα παρευρεθείς;</h3>
                <p className="text-slate-400 text-sm mb-4">
                    Ο ιδιοκτήτης ζητάει επιβεβαίωση για την κράτησή σου στο{' '}
                    {pending.booking.court?.name} στις {formatDateTime(pending.booking.startTime)}.
                </p>
                <div className="flex gap-3">
                    <button onClick={() => respond('CONFIRMED')} className="flex-1 bg-brand-accent text-black rounded-lg py-2 font-semibold cursor-pointer">
                        Ναι, θα έρθω
                    </button>
                    <button onClick={() => respond('DECLINED')} className="flex-1 bg-zinc-800 text-slate-300 rounded-lg py-2 font-semibold cursor-pointer">
                        Δεν θα έρθω
                    </button>
                </div>
            </div>
        </div>
    )
}

export default AttendanceConfirmModal