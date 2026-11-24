import { useEffect, useRef, useState } from "react";
import apiClient from "../api/client";
import useModalA11y from "../utils/useModalA11y";
import { setAttendanceModalOpen } from "../utils/attendanceModalState";


//Ελεγχει περιοδικα αν υπαρχει εκκρεμες αιτημα επιβεβαιωσης παρουσιας
//και δειχνει popup οπου κι αν ειναι mounted (dashboard, notifications, κλπ)
function AttendanceConfirmModal() {
    const [pending, setPending] = useState(null) // { notificationId, booking }
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const submittingRef = useRef(false)   //ref ώστε το διπλό πάτημα να μπλοκάρεται άμεσα

    const checkPending = () => {
        //Χωρίς token (login/register ή μετά από logout) δεν ρωτάμε τον server και κλείνουμε ό,τι ήταν ανοιχτό
        if (!localStorage.getItem('token')) {
            setPending(null)
            return
        }
        //Όσο στέλνεται απάντηση δεν πειράζουμε το modal
        if (submittingRef.current) return

        apiClient
            .get('/notifications/summary', { skipLoading: true })
            .then((res) => {
                const req = res.data.popups.find(
                    (n) => n.type === 'ATTENDANCE_CONFIRM_REQUEST' && n.booking
                )
                //Αν δεν υπάρχει πια εκκρεμές αίτημα (π.χ. απάντησε αλλού ή το έκλεισε ο owner), κλείνει το modal
                setPending((prev) => {
                    if (!req) return null
                    if (prev?.notificationId === req.id) return prev
                    return { notificationId: req.id, booking: req.booking }
                })
            })
            .catch(() => {})
    }

    useEffect(() => {
        checkPending()
        const interval = setInterval(checkPending, 120000) // ξαναέλεγχος κάθε 2 λεπτα

        //Το LoginPage εκπέμπει 'auth-changed' μετά από επιτυχές login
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
        if (!pending || submittingRef.current) return
        submittingRef.current = true
        setSubmitting(true)
        setError('')

        let done = false
        try {
            await apiClient.patch(`/bookings/${pending.booking.id}/confirm`, { status })
            done = true
        } catch (err) {
            if (err.response?.status === 404) {
                //Το αίτημα δεν υπάρχει πια (π.χ. διαγράφηκε η κράτηση): το κλείνουμε για να μην κολλήσει το modal
                apiClient.patch(`/notifications/${pending.notificationId}/read`).catch(() => {})
                done = true
            } else {
                setError(err.response?.data?.message || 'Κάτι πήγε στραβά. Δοκίμασε ξανά.')
            }
        } finally {
            submittingRef.current = false
            setSubmitting(false)
        }

        if (done) {
            setPending(null)
            window.dispatchEvent(new Event('notifications:changed'))   //το καμπανάκι ξαναφορτώνει το badge
            checkPending()   //αν υπάρχει και άλλο εκκρεμές αίτημα, εμφανίζεται αμέσως
        }
    }

    const dialogRef = useRef(null)
    useModalA11y(dialogRef, { active: !!pending })   //χωρίς onEscape: ο παίκτης πρέπει να απαντήσει

    //Ενημερώνει το dashboard ότι το modal παρουσίας είναι ανοιχτό (οι υπενθυμίσεις περιμένουν)
    useEffect(() => {
        setAttendanceModalOpen(!!pending)
    }, [pending])
    useEffect(() => () => setAttendanceModalOpen(false), [])

    if (!pending) return null

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="attendance-title"
                aria-describedby="attendance-desc"
                tabIndex={-1}
                className="bg-brand-surface rounded-xl p-6 max-w-sm w-full border border-white/10 outline-none"
            >
                <h3 id="attendance-title" className="text-white font-semibold mb-2">Θα παρευρεθείς;</h3>
                <p id="attendance-desc" className="text-slate-400 text-sm mb-4">
                    Ο ιδιοκτήτης ζητάει επιβεβαίωση για την κράτησή σου στο{' '}
                    {pending.booking.court?.name} στις {formatDateTime(pending.booking.startTime)}.
                </p>

                    {error && <p role="alert" className="text-red-400 text-sm mb-3">{error}</p>}

                <div className="flex gap-3">
                    <button
                        onClick={() => respond('CONFIRMED')}
                        disabled={submitting}
                        className="flex-1 bg-brand-accent text-black rounded-lg py-2 font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {submitting ? 'Αποστολή...' : 'Ναι, θα έρθω'}
                    </button>
                    <button
                        onClick={() => respond('DECLINED')}
                        disabled={submitting}
                        className="flex-1 bg-zinc-800 text-slate-300 rounded-lg py-2 font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        Δεν θα έρθω
                    </button>
                </div>
            </div>
        </div>
    )
}

export default AttendanceConfirmModal