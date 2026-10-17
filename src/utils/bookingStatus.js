//Υπολογίζει την κατάσταση μιας κράτησης (παίκτες, επιβεβαιώσεις).
//Χρησιμοποιείται από το TodaySchedule και το PendingActions
export const getBookingStatus = (b) => {
  const mr = b.matchRequest
  const confirmations = b.confirmations || []

  const pendingConf = confirmations.filter((c) => c.status === 'PENDING').length

  //Όλες οι απουσίες (για πληροφορία) και μόνο όσες ο owner δεν έχει δει ακόμα (για εκκρεμότητες)
  const declinedList = confirmations.filter((c) => c.status === 'DECLINED')
  const declinedConf = declinedList.length
  const newDeclined = declinedList.filter((c) => !c.ownerAcknowledgedAt)

  //Παίκτες: μόνο όταν η κράτηση έχει αίτημα ματς
  const filled = mr ? (mr.participants?.length || 0) + 1 : null
  const total = mr ? mr.playersNeeded + 1 : null
  const missingPlayers = mr && mr.status === 'OPEN' ? Math.max(total - filled, 0) : 0

  return {
    filled,
    total,
    missingPlayers,
    pendingConf,
    declinedConf,
    newDeclinedCount: newDeclined.length,
    newDeclinedIds: newDeclined.map((c) => c.id),
    needsAction: missingPlayers > 0 || pendingConf > 0 || newDeclined.length > 0,
  }
}

//Το αποτέλεσμα είναι η εγγραφή Match της κράτησης (Booking.match)
export const hasMatchResult = (b) => !!b.match

//Λίστα εκκρεμοτήτων μιας κράτησης.
//Ματς που τελείωσαν: μόνο αν λείπει αποτέλεσμα (όπως στη σελίδα Καταγραφή Ματς).
//Ματς που δεν έχουν τελειώσει: ανοιχτές θέσεις, αναμονή επιβεβαίωσης, απουσίες που δεν έχει δει ο owner.
export const getPendingIssues = (b, now = new Date()) => {
  const issues = []
  const st = getBookingStatus(b)

  if (new Date(b.endTime) < now) {
    if (!hasMatchResult(b)) issues.push({ type: 'NO_RESULT' })
    return issues
  }

  if (st.missingPlayers > 0) issues.push({ type: 'OPEN_SPOTS', count: st.missingPlayers, filled: st.filled, total: st.total })
  if (st.pendingConf > 0) issues.push({ type: 'UNCONFIRMED', count: st.pendingConf })
  if (st.newDeclinedCount > 0) issues.push({ type: 'DECLINED', count: st.newDeclinedCount, ids: st.newDeclinedIds })
  return issues
}