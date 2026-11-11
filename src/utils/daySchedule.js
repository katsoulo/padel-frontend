//Κοινά βοηθητικά για το Πρόγραμμα σήμερα (TodaySchedule) και το Χρονοδιάγραμμα (DayTimeline)

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false })

export const MIN_GAP_MINUTES = 15   //εμφανίζουμε "Ελεύθερο" μόνο για κενά από 15' και πάνω

//Λεπτά της ημέρας (π.χ. 14:30 -> 870)
export const minsOf = (d) => d.getHours() * 60 + d.getMinutes()

//Λήξη σε λεπτά της ημέρας (αν περνάει τα μεσάνυχτα, μετράμε μέχρι 24:00)
export const endMins = (b) => {
  const s = new Date(b.startTime), e = new Date(b.endTime)
  return e.toDateString() !== s.toDateString() ? 1440 : minsOf(e)
}

export const formatDuration = (m) => {
  const h = Math.floor(m / 60), r = m % 60
  if (!h) return `${r}′`
  const hours = `${h} ${h === 1 ? 'ώρα' : 'ώρες'}`
  return r ? `${hours} ${r}′` : hours
}

//Βάζει "κενά" ανάμεσα στις κρατήσεις του ίδιου γηπέδου (μόνο όσα δεν έχουν περάσει)
//και μία γραμμή "τώρα" πριν την πρώτη κράτηση που δεν έχει ξεκινήσει ακόμα
export const withGaps = (list, now) => {
  const sorted = [...list].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const out = []
  let nowPlaced = false

  //Η μέρα των κρατήσεων (η λίστα είναι ήδη φιλτραρισμένη στη μέρα που εμφανίζεται)
  const dayRef = sorted[0] ? new Date(sorted[0].startTime) : now
  const isToday = dayRef.toDateString() === now.toDateString()
  const isPastDay = !isToday && dayRef < now

  //Από πότε επιτρέπεται "Ελεύθερο": σήμερα από το επόμενο τέταρτο, μελλοντική μέρα χωρίς όριο
  const earliest = isToday ? new Date(Math.ceil(now.getTime() / 900000) * 900000) : null

  sorted.forEach((b, i) => {
    if (!nowPlaced && isToday && new Date(b.startTime) > now) {
      out.push({ nowLine: true, id: 'now-line' })
      nowPlaced = true
    }
    out.push(b)
    const next = sorted[i + 1]
    if (!next || isPastDay) return

    let from = new Date(b.endTime)
    const to = new Date(next.startTime)
    if (earliest && from < earliest) from = earliest   //κόβουμε ό,τι έχει περάσει

    const minutes = Math.round((to - from) / 60000)
    if (minutes >= MIN_GAP_MINUTES) {
      out.push({ gap: true, id: `gap-${b.id}`, from, to, minutes })
    }
  })
  return out
}

//Τόνος κράτησης: red = απουσίες, amber = λείπουν παίκτες, ok = δεν χρειάζεται ενέργεια
//(γεμάτο ματς ή κράτηση ολόκληρου γηπέδου)
export const bookingTone = (st) => {
  if (st.declinedConf > 0) return 'red'
  if (st.missingPlayers > 0) return 'amber'
  return 'ok'
}