//Μικρό κοινό σημείο ώστε το modal παρουσίας και το dashboard να συντονίζονται
//(πρώτα το αίτημα παρουσίας, μετά οι υπενθυμίσεις)
let open = false

export const isAttendanceModalOpen = () => open

export const setAttendanceModalOpen = (value) => {
    if (open === value) return
    open = value
    window.dispatchEvent(new Event('attendance-modal:changed'))
}