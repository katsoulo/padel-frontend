const COURT_IMAGES = {
    "padel court 1": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiMeCenStJI4p9D_jaV7i3U5JfR06Dlfuxp0rR_th4jQ&s=10",
    "padel court 2": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcThtOFMf8dYnYJfJcZ0Uu70CMTju8qqOy-mX6gmVEjAJg&s=10",
    "tennis court 1": "https://www.fortylove.gr/images/text_images/10374770125733266cdde828.04565399.jpg",
}

//Επιστρεφει την εικονα του γηπεδου με βαση το ονομα, αλλιως fallback με βαση τον τυπο
export function getCourtImage(court) {
    const key = court.name?.trim().toLowerCase()
    if (key && COURT_IMAGES[key]) return COURT_IMAGES[key]

    const type = court.type?.toLowerCase() || ''
    if (type.includes('tennis')) return COURT_IMAGES["tennis court 1"]
    return COURT_IMAGES["padel court 1"]
}