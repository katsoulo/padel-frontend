import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../api/client";
import { Pencil, Check, X as XIcon, Camera, Lock, User, Mail, Phone } from "lucide-react";

function ProfilePage() {
    const {id} = useParams()
    const loggedInUser = JSON.parse(localStorage.getItem('user'))
    //Αν δεν υπαρχει :id στο  URL(/profile) δειχνουμε τον ιδιο τον χρηστη
    const targetId = id || loggedInUser.id
    const isOwnProfile = String(targetId) === String(loggedInUser.id)
    // Μόνο ο owner βλέπει email/τηλέφωνο σε προφίλ ΑΛΛΩΝ παικτών (privacy για απλούς παίκτες)
    const isOwnerViewer = loggedInUser.role === 'OWNER'

    const [player, setPlayer] = useState(null)
    const [stats, setStats] = useState(null)
    const [matches, setMatches] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate =useNavigate()
    const [activeTab, setActiveTab] = useState('COMPETITIVE')

    //Επεξεργασία ονοματεπώνυμου/τηλεφώνου (μόνο για το δικό μου προφίλ)
    const [isEditing, setIsEditing] = useState(false)
    const [editFullName, setEditFullName] = useState('')
    const [editPhone, setEditPhone] = useState('')
    const [savingProfile, setSavingProfile] = useState(false)
    const [profileError, setProfileError] = useState('')

    //Avatar upload
    const [avatarFile, setAvatarFile] = useState(null)
    const [avatarPreview, setAvatarPreview] = useState(null)
    const [uploadingAvatar, setUploadingAvatar] = useState(false)
    const [avatarError, setAvatarError] = useState('')

    //Αλλαγή κωδικού
    const [showPasswordForm, setShowPasswordForm] = useState(false)
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [passwordError, setPasswordError] = useState('')
    const [passwordSuccess, setPasswordSuccess] = useState('')
    const [changingPassword, setChangingPassword] = useState(false)

    useEffect (() => {
        setLoading(true)
        Promise.all ([
            apiClient.get(`/users/${targetId}`),
            apiClient.get(`/users/${targetId}/stats`),
            apiClient.get(`/users/${targetId}/matches`),
        ])
            .then(([userRes, statsRes, matchesRes]) => {
                setPlayer(userRes.data)
                setStats(statsRes.data)
                const sorted = [...matchesRes.data].sort(
                    (a, b) => new Date(b.match.playedAt) - new Date(a.match.playedAt)
                )
                setMatches(sorted)
                setEditFullName(userRes.data.fullName)
                setEditPhone(loggedInUser.phone || '')
            })
            .catch(() => setError(' Δεν ηταν δυνατη η φόρτωση του προφίλ'))
            .finally(() => setLoading(false))
    }, [targetId])

    const formatDate = (iso) => {
        return new Date(iso).toLocaleString('el-GR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: false,
        })
    }

    //Πλήρες URL της avatar εικόνας (αποθηκεύεται relative path στη βάση)
    const getAvatarFullUrl = (avatarUrl) => {
        if (!avatarUrl) return null
        return `${apiClient.defaults.baseURL}${avatarUrl}`
    }

    const getInitials = (name) => {
        if (!name) return '?'
        return name.split(' ').filter(Boolean).map((w) => w[0].toUpperCase()).slice(0, 2).join('')
    }

    //--- Επεξεργασία ονόματος/τηλεφώνου ---
    const startEditing = () => {
        setEditFullName(player.fullName)
        setEditPhone(loggedInUser.phone || '')
        setProfileError('')
        setIsEditing(true)
    }

    const cancelEditing = () => {
        setIsEditing(false)
        setProfileError('')
    }

    const saveProfile = async () => {
        setProfileError('')
        if (!editFullName.trim()) {
            setProfileError('Το όνομα δεν μπορεί να είναι κενό')
            return
        }

        setSavingProfile(true)
        try {
            const res = await apiClient.patch('/users/me', {
                fullName: editFullName.trim(),
                phone: editPhone.trim(),
            })

            setPlayer((prev) => ({ ...prev, fullName: res.data.fullName }))

            //Ενημέρωση localStorage ώστε να ενημερωθεί άμεσα παντού στο app
            const updatedLocalUser = { ...loggedInUser, fullName: res.data.fullName, phone: res.data.phone }
            localStorage.setItem('user', JSON.stringify(updatedLocalUser))

            setIsEditing(false)
        } catch (err) {
            setProfileError(err.response?.data?.message || 'Σφάλμα κατά την ενημέρωση προφίλ')
        } finally {
            setSavingProfile(false)
        }
    }

    //--- Avatar upload ---
    const handleAvatarSelect = (e) => {
        const file = e.target.files[0]
        if (!file) return
        setAvatarFile(file)
        setAvatarPreview(URL.createObjectURL(file))
        setAvatarError('')
    }

    const cancelAvatarSelection = () => {
        setAvatarFile(null)
        setAvatarPreview(null)
        setAvatarError('')
    }

    const handleAvatarUpload = async () => {
        if (!avatarFile) return
        setAvatarError('')
        setUploadingAvatar(true)
        try {
            const formData = new FormData()
            formData.append('avatar', avatarFile)

            const res = await apiClient.post('/users/me/avatar', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })

            setPlayer((prev) => ({ ...prev, avatarUrl: res.data.avatarUrl }))
            const updatedLocalUser = { ...loggedInUser, avatarUrl: res.data.avatarUrl }
            localStorage.setItem('user', JSON.stringify(updatedLocalUser))

            setAvatarFile(null)
            setAvatarPreview(null)
        } catch (err) {
            setAvatarError(err.response?.data?.message || 'Σφάλμα κατά το ανέβασμα εικόνας')
        } finally {
            setUploadingAvatar(false)
        }
    }

    //--- Αλλαγή κωδικού ---
    const handlePasswordChange = async (e) => {
        e.preventDefault()
        setPasswordError('')
        setPasswordSuccess('')

        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError('Συμπλήρωσε όλα τα πεδία')
            return
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('Οι νέοι κωδικοί δεν ταιριάζουν')
            return
        }
        if (newPassword.length < 8) {
            setPasswordError('Ο νέος κωδικός πρέπει να έχει τουλάχιστον 8 χαρακτήρες')
            return
        }

        setChangingPassword(true)
        try {
            await apiClient.patch('/auth/change-password', {
                currentPassword, newPassword, confirmPassword,
            })
            setPasswordSuccess('Ο κωδικός ενημερώθηκε επιτυχώς!')
            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setTimeout(() => { setShowPasswordForm(false); setPasswordSuccess('') }, 1500)
        } catch (err) {
            setPasswordError(err.response?.data?.message || 'Σφάλμα κατά την αλλαγή κωδικού')
        } finally {
            setChangingPassword(false)
        }
    }

    if (loading) return <p className = "text-slate-400 p-8">Φόρτωση...</p>
    if (error) return <p className = "text-red-400 p-8">{error}</p>
    if (!player) return <p className = "text-slate-400 p-8">O παίκτης δεν βρέθηκε</p>

    //Χωρίζουμε τα ματς σε ανταγωνιστικά/φιλικά, και υπολογίζουμε νίκες/ήττες στα ανταγωνιστικά
    const competitiveMatches = matches.filter((p) => p.match.matchType === 'COMPETITIVE') 
    const friendlyMatches = matches.filter((p) => p.match.matchType === 'FRIENDLY')
    const competitiveWins = competitiveMatches.filter((p) => p.team === p.match.winningTeam).length //νικες στα competitive
    const competitiveLosses = competitiveMatches.length - competitiveWins //υπολογισμο ηττων
    const filteredMatches = activeTab === 'COMPETITIVE' ? competitiveMatches : friendlyMatches
    const nameOf = (p) => p.user?.fullName || `${p.guestName} (guest)` // επιστρεφει ειτε το ονομα του χρηστη, ειτε το guestName

    
    return (
        <div className = "min-h-screen bg-brand-bg p-8">
            <div className = "flex justify-between items-center mb-8">
                <h1 className = "text-2xl font-bold text-white">
                    {isOwnProfile ? 'Το προφίλ μου' : 'Προφίλ Παίκτη'}
                </h1>
                <button onClick = {() => navigate(-1)} className = "text-brand-accent cursor-pointer">
                    Πίσω    
                </button>                 
            </div>

            {/*Βασικά στοιχεία*/}
            <div className = "relative z-10 bg-brand-surface p-6 rounded-lg mb-6">

                {/*Avatar - μόνο στο δικό μου προφίλ επιτρέπεται upload */}
                {/* Η φωτογραφία φαίνεται σε ΟΛΟΥΣ (και σε προφίλ άλλων παικτών).
                    Το κουμπί upload (camera icon) εμφανίζεται ΜΟΝΟ στο δικό μου προφίλ */}
                    
                    <div className = "flex items-center gap-4 mb-4">
                        <div className = "relative">
                            {avatarPreview || player.avatarUrl ? (
                                <img
                                    src = {avatarPreview || getAvatarFullUrl(player.avatarUrl)}
                                    alt = "Avatar"
                                    className = "w-20 h-20 rounded-full object-cover"
                                />
                            ) : (
                                <div className = "w-20 h-20 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center text-2xl font-bold">
                                    {getInitials(player.fullName)}
                                </div>
                            )}
                            {isOwnProfile && (
                                <label className = "absolute -bottom-1 -right-1 bg-brand-accent text-black rounded-full p-1.5 cursor-pointer hover:bg-brand-accent-hover">
                                    <Camera size = {14} />
                                    <input
                                        type = "file"
                                        accept = "image/jpeg,image/png,image/webp"
                                        onChange = {handleAvatarSelect}
                                        className = "hidden"
                                    />
                                </label>
                            )}
                        </div>

                        {isOwnProfile && avatarFile && (
                            <div className = "flex flex-col gap-1">
                                <button
                                    onClick = {handleAvatarUpload}
                                    disabled = {uploadingAvatar}
                                    className = "text-sm bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 text-black font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
                                >
                                    {uploadingAvatar ? 'Ανέβασμα...' : 'Αποθήκευση φωτογραφίας'}
                                </button>
                                <button
                                    onClick = {cancelAvatarSelection}
                                    disabled = {uploadingAvatar}
                                    className = "text-xs text-slate-400 hover:text-white cursor-pointer"
                                >
                                    Ακύρωση
                                </button>
                            </div>
                        )}
                    </div>
                {isOwnProfile && avatarError && <p className = "text-red-400 text-sm mb-3">{avatarError}</p>}

                {isEditing ? (
                    <div className = "space-y-3">
                        <div>
                            <label className = "text-slate-400 text-xs block mb-1">Ονοματεπώνυμο</label>
                            <input
                                type = "text"
                                value = {editFullName}
                                onChange = {(e) => setEditFullName(e.target.value)}
                                className = "w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                            />
                        </div>
                        <div>
                            <label className = "text-slate-400 text-xs block mb-1">Τηλέφωνο</label>
                            <input
                                type = "tel"
                                value = {editPhone}
                                onChange = {(e) => setEditPhone(e.target.value)}
                                placeholder = "π.χ. 6912345678"
                                className = "w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                            />
                        </div>

                        {profileError && (
                            <p className = "text-red-400 text-sm">{profileError}</p>
                        )}

                        <div className = "flex gap-2">
                            <button
                                onClick = {saveProfile}
                                disabled = {savingProfile}
                                className = "flex items-center gap-1.5 bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 text-black font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
                            >
                                <Check size = {16} />
                                {savingProfile ? 'Αποθήκευση...' : 'Αποθήκευση'}
                            </button>
                            <button
                                onClick = {cancelEditing}
                                disabled = {savingProfile}
                                className = "flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-slate-300 px-4 py-2 rounded-lg cursor-pointer transition-colors"
                            >
                                <XIcon size = {16} />
                                Ακύρωση
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className = "flex justify-between items-start">
                        <div>
                            <h2 className = "text-white text-xl font-semibold flex items-center gap-1.5">
                                <User size = {18} className = "text-brand-accent -ml-0.5" />
                                {player.fullName}
                            </h2>
                            {isOwnProfile && ( 
                                <p className = "text-slate-400 text-sm flex items-center gap-1.5 mt-1.5">
                                    <Mail size = {14} />
                                    {loggedInUser.email}
                                </p>
                            )}
                            {isOwnProfile && (
                                <p className = "text-slate-400 text-sm flex items-center gap-1.5 mt-1.5">
                                    <Phone size = {14} />
                                    {loggedInUser.phone || <span className = "text-slate-500 italic">Δεν έχει οριστεί τηλέφωνο</span>}
                                </p>
                            )}
                            {/* Ο owner βλέπει email & τηλέφωνο και σε προφίλ ΑΛΛΩΝ παικτών, ώστε να μπορεί
                                να επικοινωνήσει μαζί τους απευθείας. Οι απλοί παίκτες δεν τα βλέπουν
                                (privacy) όταν κοιτάζουν το προφίλ κάποιου άλλου */}
                            {!isOwnProfile && isOwnerViewer && (
                                <>
                                    <p className = "text-slate-300 text-sm flex items-center gap-1.5 mt-1.5">
                                        <Mail size = {14}  className = "text-brand-accent" />
                                        {player.email}
                                    </p>
                                    {player.phone ? (
                                        //Κλικαρισιμο τηλεφωνο σε πηγανει κατευθειαν να κανεις κληση (σε κινητο)
                                        <a href = {`tel:${player.phone}`} className = "text-brand-accent hover:underline text-sm flex items-center gap-1.5 mt-1.5 w-fit">
                                            <Phone size = {14} />
                                            {player.phone}
                                        </a>
                                    ) : (
                                        <p className = "text-slate-400 text-sm flex items-center gap-1.5 mt-1.5">
                                            <Phone size = {14} />
                                            {player.phone || <span className = "text-slate-500 italic">Δεν έχει οριστεί τηλέφωνο</span>}
                                        </p>
                                    )}
                                </>
                            )}
                            <p className = "text-brand-accent text-sm mt-1">Ρόλος: {player.role}</p>
                        </div>
                        {isOwnProfile && (
                            <button
                                onClick = {startEditing}
                                className = "flex items-center gap-1.5 text-slate-400 hover:text-brand-accent text-sm cursor-pointer transition-colors"
                            >
                                <Pencil size = {14} />
                                Επεξεργασία
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/*Αλλαγή κωδικού - μόνο στο δικό μου προφίλ*/}
            {isOwnProfile && (
                <div className = "relative z-10 bg-brand-surface p-6 rounded-lg mb-6">
                    <button
                        onClick = {() => setShowPasswordForm((prev) => !prev)}
                        className = "flex items-center gap-2 text-slate-300 hover:text-brand-accent text-sm font-semibold cursor-pointer"
                    >
                        <Lock size = {16} />
                        Αλλαγή Κωδικού
                    </button>

                    {showPasswordForm && (
                        <form onSubmit = {handlePasswordChange} className = "mt-4 space-y-3 max-w-sm">
                            <div>
                                <label className = "text-slate-400 text-xs block mb-1">Τρέχων κωδικός</label>
                                <input
                                    type = "password"
                                    value = {currentPassword}
                                    onChange = {(e) => setCurrentPassword(e.target.value)}
                                    className = "w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                                />
                            </div>
                            <div>
                                <label className = "text-slate-400 text-xs block mb-1">Νέος κωδικός</label>
                                <input
                                    type = "password"
                                    value = {newPassword}
                                    onChange = {(e) => setNewPassword(e.target.value)}
                                    className = "w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                                />
                            </div>
                            <div>
                                <label className = "text-slate-400 text-xs block mb-1">Επιβεβαίωση νέου κωδικού</label>
                                <input
                                    type = "password"
                                    value = {confirmPassword}
                                    onChange = {(e) => setConfirmPassword(e.target.value)}
                                    className = "w-full p-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white outline-none focus:border-brand-accent/60 transition-colors"
                                />
                            </div>

                            {passwordError && <p className = "text-red-400 text-sm">{passwordError}</p>}
                            {passwordSuccess && <p className = "text-brand-accent text-sm">{passwordSuccess}</p>}

                            <button
                                type = "submit"
                                disabled = {changingPassword}
                                className = "bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-50 text-black font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
                            >
                                {changingPassword ? 'Ενημέρωση...' : 'Αλλαγή Κωδικού'}
                            </button>
                        </form>
                    )}
                </div>
            )}

            {/*Στατιστικα*/}
            {stats && (
                <div className = "relative z-10 grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Elo Rating</p>
                        <p className = "text-brand-accent text-2xl font-bold">{player.rating}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Mατς</p>
                        <p className = "text-white text-2xl font-bold">{stats.totalMatches}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Νίκες/Ήττες</p>
                        <p className = "text-white text-2xl font-bold">{stats.wins} - {stats.losses}</p>
                    </div>
                    <div className = "bg-brand-surface p-4 rounded-lg text-center">
                        <p className = "text-slate-400 text-xs mb-1">Win Rate</p>
                        <p className = "text-white text-2xl font-bold">{stats.winRate}%</p>
                    </div>
                </div>
            )}

            {/*Ιστορικό ματς*/}
            <h2 className = "text-white text-lg font-semibold mb-3">Ιστορικό Ματς</h2>

            <div className = "relative z-10 grid grid-cols-2 gap-2 mb-3 max-w-xs">
                <button
                    onClick = {() => setActiveTab('COMPETITIVE')}
                    className = {`p-2 rounded font-semibold text-sm cursor-pointer ${
                        activeTab === 'COMPETITIVE'
                            ? 'bg-brand-accent text-black'
                            : 'bg-brand-surface text-slate-300 hover:bg-zinc-700'
                    }`}
                >
                    Ανταγωνιστικά ({competitiveMatches.length})
                </button>
                <button
                    onClick = {() => setActiveTab('FRIENDLY')}
                    className = {`p-2 rounded font-semibold text-sm cursor-pointer ${
                        activeTab === 'FRIENDLY'
                            ? 'bg-brand-accent text-black'
                            : 'bg-brand-surface text-slate-300 hover:bg-zinc-700'
                    }`}
                >
                    Φιλικά ({friendlyMatches.length})
                </button>
            </div>

            {activeTab === 'COMPETITIVE' && competitiveMatches.length > 0 && (
                <p className = "text-slate-400 text-sm mb-4">
                    Νίκες: <span className = "text-brand-accent font-semibold">{competitiveWins}</span>
                    {' '}— Ήττες: <span className = "text-red-400 font-semibold">{competitiveLosses}</span>
                </p>
            )}

            {filteredMatches.length === 0 ? (
                <p className = "text-slate-400">
                    {activeTab === 'COMPETITIVE'
                        ? 'Δεν υπάρχουν ανταγωνιστικά ματς ακόμα'
                        : 'Δεν υπάρχουν φιλικά ματς ακόμα'}
                </p>
            ) : (
                <div className = "relative z-10 space-y-3">
                    {filteredMatches.map((participation) => {
                        const {match} = participation
                        const myTeam = participation.team
                        const won = myTeam === match.winningTeam
                        const teammates = match.participants.filter(
                            (p) => p.team === myTeam && p.user?.id !== player.id
                        )
                        const opponents = match.participants.filter((p) => p.team !== myTeam)

                        if (activeTab === 'FRIENDLY') {
                            return (
                                <div key = {participation.id} className = "bg-brand-surface p-4 rounded-lg">
                                    <div className = "flex justify-between items-center mb-1">
                                        <span className = {`font-semibold ${won ? 'text-brand-accent' : 'text-red-400'}`}>
                                            {won ? 'Νίκη' : 'Ήττα'}
                                        </span>
                                        <span className = "text-slate-500 text-xs">{formatDate(match.playedAt)}</span>
                                    </div>
                                    {teammates.length > 0 && (
                                        <p className = "text-slate-400 text-xs mt-1">
                                            Με: {teammates.map(nameOf).join(', ')}
                                        </p>
                                    )}
                                    <p className = "text-slate-400 text-xs">
                                        Εναντίον: {opponents.map(nameOf).join(', ')}
                                    </p>
                                </div>
                            )
                        }

                        return (
                            <div key = {participation.id} className = "bg-brand-surface p-4 rounded-lg">
                                <div className = "flex justify-between items-center mb-2">
                                    <span className = {`font-semibold ${won ? 'text-brand-accent' : 'text-red-400'}`}>
                                        {won ? 'Νίκη' : 'Ήττα'}
                                    </span>
                                    <span className = "text-slate-500 text-xs">{formatDate(match.playedAt)}</span>
                                </div>
                                <p className = "text-white text-sm">
                                    {match.team1Score} - {match.team2Score}
                                </p>
                                {teammates.length > 0 && (
                                    <p className = "text-slate-400 text-xs mt-1">
                                        Με: {teammates.map(nameOf).join(', ')}
                                    </p>
                                )}
                                <p className = "text-slate-400 text-xs">
                                    Εναντίον: {opponents.map(nameOf).join(', ')}
                                </p>
                            </div>
                        )
                    })}
                </div>
            )}
            {matches.length === 0 && !error && (
                <p className = "text-slate-400">
                    {isOwnProfile ? 'Δεν έχεις παίξει ακόμα κανένα ματσς' : 'Δεν εχεις παίξει ακόμα κανένα ματς'}
                </p>
            )}
        </div>
    )
}

export default ProfilePage
