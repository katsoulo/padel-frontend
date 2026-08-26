import apiClient from "../api/client";

//Σταθερα χρωματα avatar με βαση το ονομα ωστε καθε παικτης να εχει παντα το ιδιο χρωμα
const avatarColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500']

const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').filter(Boolean).map((w) => w[0].toUpperCase()).slice(0, 2).join('')
}

const getAvatarColor = (name) => {
    if (!name) return 'bg-zinc-600'
    const sum = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
    return avatarColors[sum % avatarColors.length]
}

//Πλήρες URL της avatar εικόνας (στη βάση αποθηκεύεται μόνο το relative path)
const getAvatarFullUrl = (avatarUrl) => {
    if (!avatarUrl) return null
    return `${apiClient.defaults.baseURL}${avatarUrl}`
}

//Κοινό Avatar component: δείχνει φωτογραφία αν υπάρχει avatarUrl, αλλιώς αρχικά+χρώμα
//size: tailwind classes για διαστάσεις, π.χ. "w-10 h-10" (default: w-10 h-10)
//textSize: tailwind class για το μέγεθος γραμματοσειράς των αρχικών (default: text-sm)
function Avatar({ name, avatarUrl, size = 'w-10 h-10', textSize = 'text-sm' }) {
    const fullUrl = getAvatarFullUrl(avatarUrl)

    if (fullUrl) {
        return (
            <img
                src={fullUrl}
                alt={name || 'Avatar'}
                className={`${size} rounded-full object-cover flex-shrink-0`}
            />
        )
    }

    return (
        <div className={`${size} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 ${textSize} ${getAvatarColor(name)}`}>
            {getInitials(name)}
        </div>
    )
}

export default Avatar
export { getInitials, getAvatarColor, getAvatarFullUrl }
