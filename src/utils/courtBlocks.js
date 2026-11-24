//Βοηθητικά για τις περιόδους μη διαθεσιμότητας γηπέδου (εργασίες, συντήρηση κτλ)

const pad = (n) => String(n).padStart(2, '0')

//Ωράριο λειτουργίας: οι επιλογές ώρας είναι 09:00 έως 22:00 (η τελευταία κράτηση ξεκινά στις 22:00)
const FIRST_HOUR = 9
const LAST_HOUR = 22
export const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => pad(FIRST_HOUR + i))
export const MINUTES = ['00', '15', '30', '45']

//Προεπιλεγμένη "λήξη" (όταν δεν έχει επιλεγεί ημερομηνία): 22:45, ώστε να καλύπτει και την τελευταία κράτηση των 22:00
export const EMPTY_END = { date: '', hour: String(LAST_HOUR), minute: '45' }

//Φέρνει μια ώρα μέσα στο ωράριο: πριν τις 09:00 -> 09:00 της ίδιας μέρας, μετά τις 22:59 -> 09:00 της επόμενης
const clampToClubHours = (d) => {
    const out = new Date(d)
    if (out.getHours() < FIRST_HOUR) out.setHours(FIRST_HOUR, 0, 0, 0)
    else if (out.getHours() > LAST_HOUR) {
        out.setDate(out.getDate() + 1)
        out.setHours(FIRST_HOUR, 0, 0, 0)
    }
    return out
}

//Η ώρα της "λήξης" μιας μέρας για μπλοκάρισμα όλης της μέρας (22:45, μετά την τελευταία ώρα έναρξης)
const endOfClubDay = (d) => {
    const out = new Date(d)
    out.setHours(LAST_HOUR, 45, 0, 0)
    return out
}

//Date -> { date: 'YYYY-MM-DD', hour: 'HH', minute: 'MM' } (τοπική ώρα, λεπτά στρογγυλεμένα προς τα κάτω ανά τέταρτο)
export const splitDateTime = (d) => ({
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hour: pad(d.getHours()),
    minute: pad(Math.floor(d.getMinutes() / 15) * 15),
})

//{ date, hour, minute } -> Date (τοπική ώρα), ή null αν λείπει η ημερομηνία
export const joinDateTime = ({ date, hour, minute }) => (date ? new Date(`${date}T${hour}:${minute}:00`) : null)

//---------- Ημερομηνία ΗΗ/ΜΜ/ΕΕΕΕ ----------

//'2026-11-25' -> '25/11/2026' (κενό string αν δεν υπάρχει τιμή)
export const isoToGreek = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
    return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

//'25/11/2026' -> '2026-11-25'. Επιστρέφει '' αν δεν είναι πλήρης ή υπαρκτή ημερομηνία (π.χ. 31/02/2026)
export const greekToIso = (text) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text || '')
    if (!m) return ''
    const [, dd, mm, yyyy] = m
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd))
    const real = d.getFullYear() === Number(yyyy) && d.getMonth() === Number(mm) - 1 && d.getDate() === Number(dd)
    return real ? `${yyyy}-${mm}-${dd}` : ''
}

//Ό,τι πληκτρολογεί ο χρήστης -> μάσκα ΗΗ/ΜΜ/ΕΕΕΕ (κρατάει μόνο ψηφία, μέχρι 8, βάζει μόνο του τις κάθετους)
export const maskGreekDate = (raw) => {
    const digits = String(raw).replace(/\D/g, '').slice(0, 8)
    if (digits.length <= 2) return digits
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

//Επόμενη γεμάτη ώρα (π.χ. 14:20 -> 15:00)
export const nextFullHour = (now = new Date()) => {
    const d = new Date(now)
    d.setMinutes(0, 0, 0)
    d.setHours(d.getHours() + 1)
    return d
}

//Η πρώτη επόμενη γεμάτη ώρα μέσα στο ωράριο (προεπιλογή για το "Από")
export const firstOpenSlot = () => clampToClubHours(nextFullHour())

//Έτοιμες επιλογές για γρήγορο ορισμό διαστήματος: { label, range: () => [from, to] }
//Το "όλη μέρα" είναι 09:00 έως 22:45, ώστε να μπλοκάρεται και η τελευταία κράτηση των 22:00
export const BLOCK_PRESETS = [
    {
        label: 'Μέχρι τέλος ημέρας',
        range: () => {
            const from = firstOpenSlot()   //αν είναι ήδη μετά τις 22:59, πάει στην επόμενη μέρα
            return [from, endOfClubDay(from)]
        },
    },
    {
        label: 'Αύριο όλη μέρα',
        range: () => {
            const from = new Date()
            from.setDate(from.getDate() + 1)
            from.setHours(FIRST_HOUR, 0, 0, 0)
            return [from, endOfClubDay(from)]
        },
    },
    {
        label: 'Μία εβδομάδα',
        range: () => {
            const from = firstOpenSlot()
            const to = new Date(from)
            to.setDate(to.getDate() + 6)   //7 μέρες συνολικά, μαζί με την πρώτη
            return [from, endOfClubDay(to)]
        },
    },
]

//Ημερομηνία + ώρα για εμφάνιση σε 24ωρο, π.χ. "Τρί 25 Νοε, 09:00" (το hourCycle αποφεύγει το π.μ./μ.μ. και το "24:00")
export const formatBlockDate = (value) =>
    new Date(value).toLocaleString('el-GR', {
        weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })

//Μόνο η ώρα σε 24ωρο, π.χ. "09:00"
export const formatBlockTime = (value) =>
    new Date(value).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

//Είναι το block ενεργό αυτή τη στιγμή;
export const isBlockActive = (block, now = Date.now()) =>
    new Date(block.startTime).getTime() <= now && new Date(block.endTime).getTime() > now

//Το πιο σημαντικό block για το badge της κάρτας: το ενεργό αν υπάρχει, αλλιώς το επόμενο
export const pickBadgeBlock = (blocks = [], now = Date.now()) => {
    const active = blocks.find((b) => isBlockActive(b, now))
    if (active) return { block: active, active: true }
    const upcoming = blocks.find((b) => new Date(b.startTime).getTime() > now)
    return upcoming ? { block: upcoming, active: false } : null
}