//Κοινά για τις εκκρεμότητες του owner (DayOverview, BookingRow)
import { getPendingIssues } from './bookingStatus'

export const LOOKBACK_HOURS = 48   //ματς χωρίς αποτέλεσμα: κοιτάμε μόνο τις τελευταίες 48 ώρες

//Εκκρεμότητες μιας κράτησης για τον owner. Κρατήσεις που τελείωσαν πριν από LOOKBACK_HOURS δεν μετράνε.
//Κρατήσεις χωρίς λογαριασμό (τηλεφωνικές/επιτόπιες) δεν έχουν elo, άρα δεν χρειάζονται καταγραφή αποτελέσματος
export const getOwnerIssues = (b, now = new Date()) => {
  if (new Date(b.endTime).getTime() < now.getTime() - LOOKBACK_HOURS * 3600 * 1000) return []
  return getPendingIssues(b, now).filter((i) => !(i.type === 'NO_RESULT' && !b.player))
}

//Σήμερα / Αύριο / Χθες / ημερομηνία + ώρα
export const formatWhen = (iso) => {
  const d = new Date(iso)
  const now = new Date()
  const time = d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })
  const dayDiff = Math.round((new Date(d.toDateString()) - new Date(now.toDateString())) / 86400000)
  if (dayDiff === 0) return `Σήμερα, ${time}`
  if (dayDiff === 1) return `Αύριο, ${time}`
  if (dayDiff === -1) return `Χθες, ${time}`
  return `${d.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit' })}, ${time}`
}
