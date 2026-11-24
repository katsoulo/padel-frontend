import { useEffect, useRef } from 'react'

const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

//Στοίβα ανοιχτών modal: μόνο το πάνω-πάνω αντιδρά σε Esc/Tab
const openDialogs = []

//Προσβασιμότητα modal: εστίαση μέσα όταν ανοίγει, το Tab μένει μέσα,
//Esc το κλείνει (αν δοθεί onEscape) και η εστίαση γυρνάει εκεί που ήταν
function useModalA11y(dialogRef, { active = true, onEscape } = {}) {
    const escapeRef = useRef(onEscape)
    useEffect(() => {
        escapeRef.current = onEscape
    })

    useEffect(() => {
        const dialog = dialogRef.current
        if (!active || !dialog) return

        const previouslyFocused = document.activeElement
        openDialogs.push(dialog)

        //Εστίαση στο ίδιο το modal (όχι σε κουμπί, ώστε ένα τυχαίο Enter να μην πατήσει κάτι)
        //Αν κάτι μέσα έχει ήδη εστίαση (π.χ. autoFocus σε input) το αφήνουμε
        if (!dialog.contains(document.activeElement)) dialog.focus()

        const onKeyDown = (e) => {
            if (openDialogs[openDialogs.length - 1] !== dialog) return

            if (e.key === 'Escape' && escapeRef.current) {
                e.preventDefault()
                escapeRef.current()
                return
            }
            if (e.key !== 'Tab') return

            const items = [...dialog.querySelectorAll(FOCUSABLE)]
            if (items.length === 0) {
                e.preventDefault()
                return
            }
            const first = items[0]
            const last = items[items.length - 1]
            const current = document.activeElement
            if (e.shiftKey && (current === first || current === dialog)) {
                e.preventDefault()
                last.focus()
            } else if (!e.shiftKey && current === last) {
                e.preventDefault()
                first.focus()
            }
        }
        document.addEventListener('keydown', onKeyDown)

        return () => {
            document.removeEventListener('keydown', onKeyDown)
            const i = openDialogs.indexOf(dialog)
            if (i !== -1) openDialogs.splice(i, 1)
            if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus?.()
        }
    }, [active, dialogRef])
}

export default useModalA11y