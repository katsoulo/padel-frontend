//Τύποι γηπέδων: value = αυτό που στέλνει/παίρνει το backend, label = αυτό που βλέπει ο χρήστης
export const COURT_TYPES = [
    { value: 'PADEL', label: 'Padel' },
    { value: 'TENNIS', label: 'Tennis' },
    { value: '5X5', label: '5x5' },
]

//Χρώμα του badge ανά τύπο γηπέδου (PADEL πράσινο, TENNIS κίτρινο, ό,τι άλλο μπλε)
export function getTypeStyle(type) {
    if (type === 'PADEL') return 'bg-brand-accent/15 text-brand-accent'
    if (type === 'TENNIS') return 'bg-yellow-400/15 text-yellow-300'
    return 'bg-sky-400/15 text-sky-300'
}

//Πόσοι παίκτες παίζουν ανά τύπο γηπέδου
export function getCapacity(type) {
    if (type === 'PADEL') return '4 παίκτες'
    if (type === 'TENNIS') return '2–4 παίκτες'
    if (type === '5X5') return '10+ παίκτες'
    return null
}