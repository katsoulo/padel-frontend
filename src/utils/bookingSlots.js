//Βοηθητικά για τη σελίδα Νέα Κράτηση (ημερομηνίες, slots ωρών, έλεγχος διαθεσιμότητας)
import { OPEN_HOUR, CLOSE_HOUR } from './clubHours'

export const OPEN_MIN = OPEN_HOUR * 60
export const CLOSE_MIN = CLOSE_HOUR * 60   //η τελευταία ώρα έναρξης είναι πριν από αυτή
export const LAST_END_MIN = 24 * 60        //η κράτηση πρέπει να τελειώνει το αργότερο στις 24:00 (π.χ. 22:30 + 90' ή 22:00 + 120')
export const TIMELINE_END = 24 * 60        //μέχρι πού φτάνει το μίνι χρονοδιάγραμμα
export const DURATIONS = [60, 90, 120]

//Ομάδες ωρών για το grid
export const PERIODS = [
    { label: 'Πρωί', from: 9 * 60, to: 12 * 60 },
    { label: 'Απόγευμα', from: 12 * 60, to: 17 * 60 },
    { label: 'Βράδυ', from: 17 * 60, to: 23 * 60 },
]

const pad = (n) => String(n).padStart(2, '0')

//Τοπική ημερομηνία YYYY-MM-DD (το toISOString δίνει UTC και γυρνάει στη χθεσινή μέρα μετά τα μεσάνυχτα)
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayStr = () => toDateStr(new Date())

export const parseDateStr = (s) => {
    const [y, m, d] = s.split('-').map(Number)
    return new Date(y, m - 1, d)
}

export const addDays = (s, n) => {
    const d = parseDateStr(s)
    d.setDate(d.getDate() + n)
    return toDateStr(d)
}

export const formatDateLong = (s) =>
    parseDateStr(s).toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' })

//Λεπτά ημέρας -> "17:30" (το 1440 γίνεται "00:00")
export const minsToLabel = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`

//Ημερομηνία + λεπτά ημέρας -> Date (τοπική ώρα)
export const dateTimeOf = (dateStr, mins) => new Date(`${dateStr}T${minsToLabel(mins)}`)

//Όλες οι ώρες έναρξης της ημέρας, ανά step λεπτά
export const buildSlotTimes = (step) => {
    const out = []
    for (let m = OPEN_MIN; m < CLOSE_MIN; m += step) out.push(m)
    return out
}

//Είναι ελεύθερο το διάστημα [startMs, startMs + duration) με βάση τα κλεισμένα slots;
export const isRangeFree = (booked, startMs, durationMin) => {
    const endMs = startMs + durationMin * 60000
    return !booked.some((b) => startMs < new Date(b.endTime).getTime() && endMs > new Date(b.startTime).getTime())
}

//'past' | 'closed' | 'taken' | 'free'
//bookedLists: λίστα με τα κλεισμένα slots κάθε γηπέδου που μας ενδιαφέρει - ελεύθερο αν έστω ένα γήπεδο είναι ελεύθερο
export const slotStatus = ({ date, mins, duration, bookedLists, now }) => {
    const startMs = dateTimeOf(date, mins).getTime()
    if (startMs < now) return 'past'
    if (mins + duration > LAST_END_MIN) return 'closed'
    if (bookedLists.length === 0) return 'free'
    return bookedLists.some((list) => isRangeFree(list, startMs, duration)) ? 'free' : 'taken'
}

//Απάντηση του GET /courts/:id/availability -> μία λίστα "μη διαθέσιμων" διαστημάτων.
//Οι περίοδοι μη διαθεσιμότητας (εργασίες κτλ) μπαίνουν μαζί με τις κρατήσεις, με blocked: true για να ξεχωρίζουν στην εμφάνιση
export const unavailableSlots = (data) => [
    ...(data?.bookedSlots ?? []),
    ...(data?.blockedSlots ?? []).map((b) => ({ ...b, blocked: true })),
]

//Κλεισμένο slot -> {from, to} σε λεπτά της επιλεγμένης ημέρας (κομμένο στο ωράριο του χρονοδιαγράμματος)
export const bookedRange = (slot, dateStr) => {
    const dayStart = dateTimeOf(dateStr, 0).getTime()
    const from = (new Date(slot.startTime).getTime() - dayStart) / 60000
    const to = (new Date(slot.endTime).getTime() - dayStart) / 60000
    return { from: Math.max(from, OPEN_MIN), to: Math.min(to, TIMELINE_END) }
}

export const STATUS_MESSAGES = {
    past: 'Η ώρα έχει ήδη περάσει',
    closed: 'Η κράτηση ξεπερνά τα μεσάνυχτα',
    taken: 'Το γήπεδο δεν είναι διαθέσιμο για αυτό το χρονικό διάστημα',
}

//Όνομα τύπου γηπέδου για εμφάνιση (PADEL -> Padel)
export const courtTypeLabel = (type) => {
    if (type === 'PADEL') return 'Padel'
    if (type === 'TENNIS') return 'Τένις'
    return String(type ?? '').toLowerCase()
}

//---------- Ανοιχτά ματς (MatchRequest) ----------

//Πόσες θέσεις μένουν σε ένα ανοιχτό ματς (ίδιος υπολογισμός με το backend: playersNeeded - συμμετέχοντες)
export const openSpotsOf = (m) => Math.max((m.playersNeeded ?? 0) - (m.participants?.length ?? 0), 0)

//Ώρα έναρξης-λήξης ενός ανοιχτού ματς, π.χ. "18:00–19:30"
export const matchTimeLabel = (m) => {
    const start = new Date(m.requestedTime)
    const from = start.getHours() * 60 + start.getMinutes()
    return `${minsToLabel(from)}–${minsToLabel(from + (m.durationMinutes ?? 60))}`
}

//Σε ποια ομάδα μπαίνει ο παίκτης που προσθέτει ο owner. Το backend ελέγχει χωρητικότητα ανά ομάδα στο Padel/Τένις,
//οπότε προτιμάμε την ομάδα Β (default) και πάμε στην Α μόνο αν η Β είναι γεμάτη.
export const pickTeamFor = (m) => {
    const size = m.court?.type === 'PADEL' ? 2 : m.court?.type === 'TENNIS' ? 1 : null
    if (size === null) return 2
    const team2 = (m.participants ?? []).filter((p) => p.team !== 1).length
    return team2 < size ? 2 : 1
}

//Χωράει μια παρέα (πελάτης + συμπαίκτες) σε ανοιχτό ματς; Ίδιοι κανόνες με το backend (checkPartyFit):
//ομάδες μόνο σε ανταγωνιστικό padel/tennis, guests μόνο σε φιλικό. Προτιμάμε την ομάδα Β, αλλιώς την Α.
export const getOwnerMatchFit = (m, party = []) => {
    const teamSize = m.court?.type === 'TENNIS' ? 1 : m.court?.type === 'PADEL' ? 2 : null
    const participants = m.participants ?? []
    const partySize = 1 + party.length
    const isTeamMatch = !m.isFriendlyMatchRequest && teamSize !== null
    const openSpots = m.playersNeeded + 1 - (participants.length + 1)
    const team1Free = isTeamMatch ? teamSize - (1 + participants.filter((p) => p.team === 1).length) : openSpots
    const team2Free = isTeamMatch ? teamSize - participants.filter((p) => p.team !== 1).length : openSpots
    const team = team2Free >= partySize ? 2 : team1Free >= partySize ? 1 : (team2Free >= team1Free ? 2 : 1)
    const teamFree = team === 1 ? team1Free : team2Free
    const capacity = Math.min(Math.max(team1Free, team2Free), openSpots)
    const guestBlocked = !m.isFriendlyMatchRequest && party.some((x) => x.type === 'guest')
    return {
        teamSize, partySize, isTeamMatch, openSpots, guestBlocked, team,
        allowGuests: !!m.isFriendlyMatchRequest,
        maxTeammates: Math.max(capacity - 1, 0),
        canJoin: Math.min(teamFree, openSpots) >= partySize && !guestBlocked,
    }
}