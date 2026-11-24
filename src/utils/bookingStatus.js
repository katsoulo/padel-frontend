//Σταθερη συνολικη χωρητικοτητα αθλήματος (ίδια λογική με τη σελίδα Οι Κρατήσεις μου και το backend)
const FIXED_CAPACITY = { TENNIS: 2, PADEL: 4 }
//Πόσες θέσεις έχει η ομάδα του δημιουργού (σε μη φιλικά ματς Tennis/Padel οι ομάδες είναι σταθερές)
const OWN_TEAM_SIZE = { TENNIS: 1, PADEL: 2 }

//Ανώνυμοι guests: θέσεις που έχει κρατήσει ο δημιουργός χωρίς όνομα ("GuestPlayer"). Μετράνε ως γεμάτες.
//Ίδιος υπολογισμός με τη σελίδα Οι Κρατήσεις μου: fixedCapacity - παίκτες - ελεύθερες θέσεις
const getAnonymousGuests = (b, mr) => {
  const type = b.court?.type
  const capacity = FIXED_CAPACITY[type]
  if (capacity == null) return 0
  const hasFixedTeams = !mr.isFriendlyMatchRequest && OWN_TEAM_SIZE[type] != null
  if (hasFixedTeams) return 0
  const players = (b.player ? 1 : 0) + (mr.participants?.length || 0)
  const spotsLeft = Math.max(mr.playersNeeded + 1 - players, 0)
  return Math.max(capacity - players - spotsLeft, 0)
}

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
  //Οι ανώνυμοι guests προστίθενται και στις γεμάτες και στο σύνολο, ώστε να μη χαλάνε το πόσοι λείπουν
  const anonymous = mr ? getAnonymousGuests(b, mr) : 0
  const total = mr ? mr.playersNeeded + 1 + anonymous : null
  const filled = mr ? Math.min((mr.participants?.length || 0) + 1 + anonymous, total) : null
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

//Μόνο τα ανταγωνιστικά ματς (επηρεάζουν το elo) καταγράφουν αποτέλεσμα.
//Τα φιλικά, οι ακυρωμένες κρατήσεις και οι κρατήσεις χωρίς εγγεγραμμένο παίκτη δεν περνάνε.
export const isCompetitiveBooking = (b) => {
  if (b.status === 'CANCELLED') return false
  if (b.matchRequest) return !b.matchRequest.isFriendlyMatchRequest
  return Boolean(b.player)   //κράτηση ολόκληρου γηπέδου από εγγεγραμμένο παίκτη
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
    if (isCompetitiveBooking(b) && !hasMatchResult(b)) issues.push({ type: 'NO_RESULT' })
    return issues
  }

  if (st.missingPlayers > 0) issues.push({ type: 'OPEN_SPOTS', count: st.missingPlayers, filled: st.filled, total: st.total })
  if (st.pendingConf > 0) issues.push({ type: 'UNCONFIRMED', count: st.pendingConf })
  if (st.newDeclinedCount > 0) issues.push({ type: 'DECLINED', count: st.newDeclinedCount, ids: st.newDeclinedIds })
  return issues
}

//Μετατρέπει έναν participant (εγγεγραμμένος ή guest με όνομα) σε αντικείμενο παίκτη για εμφάνιση
const toPlayerLike = (p) => {
  if (!p) return null
  if (p.user) return p.user
  if (p.guestName) return { id: null, fullName: p.guestName, avatarUrl: null }
  return null
}

//Θέσεις παικτών μιας κράτησης για τα avatar (ίδια λογική με τη σελίδα Οι Κρατήσεις μου):
//{ teams: [[seat, ...], [seat, ...]] } για ανταγωνιστικά με σταθερές ομάδες, αλλιώς { seats: [seat, ...] }
//seat = { kind: 'player' | 'anon' | 'empty', player?, confirmation? }
export const getBookingSeats = (b) => {
  const mr = b.matchRequest
  const confirmations = b.confirmations || []
  const confOf = (pl) => (pl?.id ? confirmations.find((c) => c.userId === pl.id) || null : null)
  const seatOf = (pl) => ({ kind: 'player', player: pl, confirmation: confOf(pl) })
  const emptySeats = (n) => Array.from({ length: Math.max(n, 0) }, () => ({ kind: 'empty' }))

  //Χωρίς αίτημα ματς: κράτηση ολόκληρου γηπέδου, δείχνουμε μόνο αυτόν που κράτησε
  if (!mr) {
    const who = b.player || (b.guestName ? { id: null, fullName: b.guestName, avatarUrl: null } : null)
    return { seats: who ? [seatOf(who)] : [] }
  }

  const type = b.court?.type
  const participants = mr.participants || []
  const totalSpots = mr.playersNeeded + 1
  const open = mr.status === 'OPEN'
  const ownTeamSize = !mr.isFriendlyMatchRequest ? OWN_TEAM_SIZE[type] : null

  if (ownTeamSize != null) {
    const t1 = [b.player, ...participants.filter((x) => x.team === 1).map(toPlayerLike)].filter(Boolean)
    const t2 = participants.filter((x) => x.team !== 1).map(toPlayerLike).filter(Boolean)
    return {
      teams: [
        [...t1.map(seatOf), ...emptySeats(ownTeamSize - t1.length)],
        [...t2.map(seatOf), ...emptySeats(totalSpots - ownTeamSize - t2.length)],
      ],
    }
  }

  const all = [b.player, ...participants.map(toPlayerLike)].filter(Boolean)
  const anonymous = getAnonymousGuests(b, mr)
  const spotsLeft = Math.max(totalSpots - all.length, 0)
  return {
    seats: [
      ...all.map(seatOf),
      ...Array.from({ length: anonymous }, () => ({ kind: 'anon' })),
      ...emptySeats(open ? spotsLeft : 0),
    ],
  }
}

//Εύρος επιπέδου (rating) των εγγεγραμμένων παικτών μιας κράτησης: { min, max } ή null αν κανείς δεν έχει rating
//Οι guests δεν έχουν rating, άρα δεν μετράνε
export const getLevelRange = (b) => {
  const people = [b.player, ...(b.matchRequest?.participants || []).map(toPlayerLike)].filter(Boolean)
  const ratings = people.map((p) => p.rating).filter((r) => typeof r === 'number')
  if (!ratings.length) return null
  return { min: Math.round(Math.min(...ratings)), max: Math.round(Math.max(...ratings)) }
}