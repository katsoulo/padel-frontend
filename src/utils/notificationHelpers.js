import {
    UserPlus, Users, UserMinus, CalendarX2, CalendarCheck2, CalendarClock, Trophy, Bell
} from "lucide-react";

// Κοινά helpers για τις ειδοποιήσεις (σελίδα Ειδοποιήσεις + dropdown της καμπάνας)

// ---- Ομαδοποίηση τύπων ειδοποίησης σε λιγότερα, λογικά groups ----
// Κάθε τύπος κρατάει icon/label δικό του (για το ουδέτερο badge στην κάρτα)
// αλλά ανήκει σε ένα από τα παρακάτω GROUPS, που είναι αυτό που εμφανίζεται στα tabs.
// prominent: true = όσο είναι αδιάβαστη εμφανίζεται ως πλήρης κάρτα, οι υπόλοιπες αδιάβαστες είναι συμπαγείς γραμμές
export const NOTIFICATION_TYPES = {
    JOIN_REQUEST: {
        label: 'Αιτήματα Παικτών', icon: UserPlus,
        needsAttention: true, group: 'ACTION', prominent: true, tone: 'amber',
    },
    ATTENDANCE_CONFIRM_REQUEST: {
        label: 'Επιβεβαίωση Παρουσίας', icon: CalendarClock,
        needsAttention: true, group: 'ACTION', prominent: true,
    },
    BOOKING_CONFIRMED: {
        label: 'Νέες κρατήσεις', icon: CalendarCheck2, group: 'BOOKINGS',
    },
    BOOKING_CANCELLED: {
        label: 'Ακυρώσεις', icon: CalendarX2, group: 'BOOKINGS', prominent: true, tone: 'red',
    },
    BOOKING_RESCHEDULED: {
        label: 'Αλλαγές ώρας', icon: CalendarClock, group: 'BOOKINGS', prominent: true, tone: 'amber',
    },
    BOOKING_REMINDER: {
        label: 'Υπενθυμίσεις', icon: CalendarClock, group: 'BOOKINGS',
    },
    PLAYER_JOINED: {
        label: 'Συμμετοχές', icon: Users, group: 'PLAYERS',
    },
    PLAYER_LEFT: {
        label: 'Αποχωρήσεις', icon: UserMinus, group: 'PLAYERS',
    },
    ATTENDANCE_CONFIRMED: {
        label: 'Επιβεβαιώσεις Παρουσίας', icon: CalendarCheck2, group: 'PLAYERS',
    },
    ATTENDANCE_DECLINED: {
        label: 'Δηλώσεις Απουσίας', icon: CalendarX2,
        needsAttention: true, group: 'PLAYERS', prominent: true, tone: 'red',
    },
    LEAGUE_MATCH_SCHEDULED: {
        label: 'Πρωτάθλημα', icon: Trophy, group: 'LEAGUE',
    },
    GENERAL: {
        label: 'Γενικά', icon: Bell, group: 'GENERAL',
    },
}
// Χρώμα των chips στις ομάδες: κόκκινο = πρόβλημα (ακύρωση/απουσία), κεχριμπαρί = θέλει προσοχή
export const CHIP_TONES = {
    red: 'bg-red-500/10 text-red-400',
    amber: 'bg-amber-400/10 text-amber-400',
    default: 'bg-white/5 text-slate-300',
}
export const DEFAULT_TYPE = NOTIFICATION_TYPES.GENERAL
export const getTypeMeta = (type) => NOTIFICATION_TYPES[type] || DEFAULT_TYPE

// Πόσες θέσεις λείπουν ακόμα σε ένα ανοιχτό ματς
export const getOpenSpots = (matchRequest) =>
    Math.max((matchRequest?.playersNeeded ?? 0) - (matchRequest?.participants?.length ?? 0), 0)

// Μια ειδοποίηση είναι "εκκρεμότητα" όταν ο χρήστης πρέπει ακόμα να κάνει κάτι:
// - ATTENDANCE_CONFIRM_REQUEST: ο παίκτης δεν έχει απαντήσει και το ματς είναι μελλοντικό
// - JOIN_REQUEST: ο owner έχει ακόμα ελεύθερες θέσεις σε ματς που δεν έχει γίνει/ακυρωθεί
export const isActionable = (n) => {
    const b = n.booking
    if (!b || b.status !== 'CONFIRMED' || new Date(b.startTime) <= new Date()) return false
    if (n.type === 'ATTENDANCE_CONFIRM_REQUEST') return !n.isRead
    if (n.type === 'JOIN_REQUEST') return getOpenSpots(b.matchRequest) > 0
    return false
}

// ---- Ημερομηνίες ----
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const dayDiffFromToday = (date) => Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
export const pad2 = (v) => String(v).padStart(2, '0')

// "Σήμερα" / "Αύριο" / "Χθες" / "19/11" (με έτος μόνο αν δεν είναι φέτος)
export const formatDayLabel = (date) => {
    const diff = dayDiffFromToday(date)
    if (diff === 0) return 'Σήμερα'
    if (diff === 1) return 'Αύριο'
    if (diff === -1) return 'Χθες'
    const base = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`
    return date.getFullYear() === new Date().getFullYear() ? base : `${base}/${date.getFullYear()}`
}

export const formatTime = (date) =>
    date.toLocaleString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

// Καθαρίζει το μήνυμα του backend: "(19/11/2026, 19:30:00)" -> "(Σήμερα, 19:30)"
export const cleanMessage = (message) => {
    if (!message) return ''
    return message
        .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, d, m, y) => formatDayLabel(new Date(Number(y), Number(m) - 1, Number(d))))
        .replace(/(\d{1,2}:\d{2}):\d{2}/g, '$1')
}

// Σύντομη ώρα για τις συμπαγείς κάρτες: σήμερα μόνο ώρα, αλλιώς "15/11 13:41"
export const formatShort = (iso) => {
    const date = new Date(iso)
    return dayDiffFromToday(date) === 0 ? formatTime(date) : `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)} ${formatTime(date)}`
}

// Ενότητες ημερομηνίας: Σήμερα / Χθες / Αυτή την εβδομάδα / Νωρίτερα
export const getDateSectionLabel = (iso) => {
    const diff = -dayDiffFromToday(new Date(iso))
    if (diff <= 0) return 'Σήμερα'
    if (diff === 1) return 'Χθες'
    if (diff <= 7) return 'Αυτή την εβδομάδα'
    return 'Νωρίτερα'
}

// Ομαδοποίηση: όλες οι ειδοποιήσεις της ίδιας κράτησης -> μία κάρτα (ό,τι αφορά το ματς είναι μέσα της).
// Η λίστα πρέπει να είναι ήδη ταξινομημένη (πιο πρόσφατα πρώτα): η ομάδα μπαίνει εκεί που είναι η τελευταία της ενημέρωση.
// Ακόμα και με 1 ειδοποίηση, η κράτηση έχει τη δική της κάρτα. Απλή κάρτα μένει μόνο ό,τι δεν αφορά κράτηση.
export const buildItems = (list) => {
    const items = []
    const groupsByBooking = new Map()
    for (const n of list) {
        if (!n.booking) {
            items.push({ kind: 'single', n, at: n.createdAt })
            continue
        }
        const key = `booking-${n.booking.id}`
        let group = groupsByBooking.get(key)
        if (!group) {
            group = { kind: 'group', key, booking: n.booking, notifications: [], at: n.createdAt }
            groupsByBooking.set(key, group)
            items.push(group)
        }
        group.notifications.push(n)
    }
    return items
}

// Όνομα παίκτη από το μήνυμα παρουσίας: "Lex δήλωσε πως ΔΕΝ θα έρθει..." / "Lex επιβεβαίωσε πως θα έρθει..."
export const attendanceName = (message) => {
    const m = /^(.+?)\s+(?:δήλωσε|επιβεβαίωσε)\b/.exec(message || '')
    return m ? m[1].trim() : 'Παίκτης'
}

// Χρώματα γραμμών μέσα στην ανοιχτή κάρτα κράτησης
export const ROW_TONES = {
    red: { text: 'text-red-300', icon: 'text-red-400' },
    amber: { text: 'text-amber-300', icon: 'text-amber-400' },
    default: { text: 'text-slate-300', icon: 'text-slate-500' },
}

// Παρουσίες ανά παίκτη μέσα σε μια κράτηση. Η λίστα πρέπει να είναι νεότερα πρώτα: η πιο πρόσφατη απάντηση κερδίζει
export const getAttendanceSummary = (notifications) => {
    const attendance = new Map()
    notifications.forEach((x) => {
        if (x.type !== 'ATTENDANCE_CONFIRMED' && x.type !== 'ATTENDANCE_DECLINED') return
        const name = attendanceName(x.message)
        if (!attendance.has(name)) attendance.set(name, x.type === 'ATTENDANCE_DECLINED' ? 'DECLINED' : 'CONFIRMED')
    })
    return {
        declinedNames: [...attendance].filter(([, st]) => st === 'DECLINED').map(([name]) => name),
        confirmedNames: [...attendance].filter(([, st]) => st === 'CONFIRMED').map(([name]) => name),
    }
}