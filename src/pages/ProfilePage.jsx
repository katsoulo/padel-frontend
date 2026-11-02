import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../api/client";
import { Pencil, Check, X as XIcon, Camera, Lock, User, Mail, Phone, ChevronLeft, TrendingUp, Swords, Award, Percent } from "lucide-react";
import Card from "../components/Card";
import PageBackground from "../components/PageBackground";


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
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />

            <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-white">
                        {isOwnProfile ? 'Το προφίλ μου' : 'Προφίλ Παίκτη'}
                    </h1>
                    <button
                        onClick={() => navigate(-1)}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-brand-surface px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-brand-accent/60 hover:text-brand-accent"
                    >
                        <ChevronLeft size={16} />
                        Πίσω
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
                    {/* ΑΡΙΣΤΕΡΑ: προφίλ + κωδικός */}
                    <div className="space-y-6">
                        <Card hover={false} className="p-6">
                            {/* Avatar */}
                            <div className="flex flex-col items-center">
                                <div className="relative">
                                    {avatarPreview || player.avatarUrl ? (
                                        <img
                                            src={avatarPreview || getAvatarFullUrl(player.avatarUrl)}
                                            alt="Avatar"
                                            className="h-24 w-24 rounded-full object-cover ring-2 ring-brand-accent/40"
                                        />
                                    ) : (
                                        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-accent/10 text-3xl font-bold text-brand-accent ring-2 ring-brand-accent/40">
                                            {getInitials(player.fullName)}
                                        </div>
                                    )}
                                    {isOwnProfile && (
                                        <label className="absolute -bottom-1 -right-1 cursor-pointer rounded-full bg-brand-accent p-2 text-black shadow-md transition-colors hover:bg-brand-accent-hover">
                                            <Camera size={14} />
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={handleAvatarSelect}
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>

                                {isOwnProfile && avatarFile && (
                                    <div className="mt-3 flex flex-col items-center gap-1">
                                        <button
                                            onClick={handleAvatarUpload}
                                            disabled={uploadingAvatar}
                                            className="cursor-pointer rounded-lg bg-brand-accent px-3 py-1.5 text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:opacity-50"
                                        >
                                            {uploadingAvatar ? 'Ανέβασμα...' : 'Αποθήκευση φωτογραφίας'}
                                        </button>
                                        <button
                                            onClick={cancelAvatarSelection}
                                            disabled={uploadingAvatar}
                                            className="cursor-pointer text-xs text-slate-400 hover:text-white"
                                        >
                                            Ακύρωση
                                        </button>
                                    </div>
                                )}
                                {isOwnProfile && avatarError && <p className="mt-2 text-sm text-red-400">{avatarError}</p>}
                            </div>

                            {isEditing ? (
                                <div className="mt-5 space-y-3">
                                    <div>
                                        <label className="mb-1 block text-xs text-slate-400">Ονοματεπώνυμο</label>
                                        <input
                                            type="text"
                                            value={editFullName}
                                            onChange={(e) => setEditFullName(e.target.value)}
                                            className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 text-white outline-none transition-colors focus:border-brand-accent/60"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-slate-400">Τηλέφωνο</label>
                                        <input
                                            type="tel"
                                            value={editPhone}
                                            onChange={(e) => setEditPhone(e.target.value)}
                                            placeholder="π.χ. 6912345678"
                                            className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 text-white outline-none transition-colors focus:border-brand-accent/60"
                                        />
                                    </div>

                                    {profileError && <p className="text-sm text-red-400">{profileError}</p>}

                                    <div className="flex gap-2">
                                        <button
                                            onClick={saveProfile}
                                            disabled={savingProfile}
                                            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-brand-accent to-lime-500 px-4 py-2 text-sm font-semibold text-black transition-opacity disabled:opacity-50"
                                        >
                                            <Check size={16} />
                                            {savingProfile ? 'Αποθήκευση...' : 'Αποθήκευση'}
                                        </button>
                                        <button
                                            onClick={cancelEditing}
                                            disabled={savingProfile}
                                            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-800 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-zinc-700"
                                        >
                                            <XIcon size={16} />
                                            Ακύρωση
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="mt-4 text-center">
                                        <h2 className="flex items-center justify-center gap-1.5 text-xl font-semibold text-white">
                                            <User size={18} className="text-brand-accent" />
                                            {player.fullName}
                                        </h2>
                                        <span className="mt-2 inline-block rounded-full bg-brand-accent/15 px-3 py-0.5 text-xs font-semibold text-brand-accent">
                                            Ρόλος: {player.role}
                                        </span>
                                    </div>

                                    <div className="mt-5 space-y-2">
                                        {isOwnProfile && (
                                            <>
                                                <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300">
                                                    <Mail size={15} className="shrink-0 text-brand-accent" />
                                                    <span className="truncate">{loggedInUser.email}</span>
                                                </div>
                                                <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300">
                                                    <Phone size={15} className="shrink-0 text-brand-accent" />
                                                    {loggedInUser.phone || <span className="italic text-slate-500">Δεν έχει οριστεί τηλέφωνο</span>}
                                                </div>
                                            </>
                                        )}

                                        {/* Ο owner βλέπει email & τηλέφωνο και σε προφίλ ΑΛΛΩΝ παικτών */}
                                        {!isOwnProfile && isOwnerViewer && (
                                            <>
                                                <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300">
                                                    <Mail size={15} className="shrink-0 text-brand-accent" />
                                                    <span className="truncate">{player.email}</span>
                                                </div>
                                                {player.phone ? (
                                                    <a
                                                        href={`tel:${player.phone}`}
                                                        className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-brand-accent hover:underline"
                                                    >
                                                        <Phone size={15} className="shrink-0" />
                                                        {player.phone}
                                                    </a>
                                                ) : (
                                                    <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300">
                                                        <Phone size={15} className="shrink-0 text-brand-accent" />
                                                        <span className="italic text-slate-500">Δεν έχει οριστεί τηλέφωνο</span>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    {isOwnProfile && (
                                        <button
                                            onClick={startEditing}
                                            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 py-2 text-sm text-slate-300 transition-colors hover:border-brand-accent/60 hover:text-brand-accent"
                                        >
                                            <Pencil size={14} />
                                            Επεξεργασία
                                        </button>
                                    )}
                                </>
                            )}
                        </Card>

                        {/* Αλλαγή κωδικού - μόνο στο δικό μου προφίλ */}
                        {isOwnProfile && (
                            <Card hover={false} className="p-5">
                                <button
                                    onClick={() => setShowPasswordForm((prev) => !prev)}
                                    className="flex w-full cursor-pointer items-center gap-3 text-sm font-semibold text-slate-300 transition-colors hover:text-brand-accent"
                                >
                                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
                                        <Lock size={16} />
                                    </span>
                                    Αλλαγή Κωδικού
                                </button>

                                {showPasswordForm && (
                                    <form onSubmit={handlePasswordChange} className="mt-4 space-y-3">
                                        <div>
                                            <label className="mb-1 block text-xs text-slate-400">Τρέχων κωδικός</label>
                                            <input
                                                type="password"
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 text-white outline-none transition-colors focus:border-brand-accent/60"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs text-slate-400">Νέος κωδικός</label>
                                            <input
                                                type="password"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 text-white outline-none transition-colors focus:border-brand-accent/60"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs text-slate-400">Επιβεβαίωση νέου κωδικού</label>
                                            <input
                                                type="password"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 text-white outline-none transition-colors focus:border-brand-accent/60"
                                            />
                                        </div>

                                        {passwordError && <p className="text-sm text-red-400">{passwordError}</p>}
                                        {passwordSuccess && <p className="text-sm text-brand-accent">{passwordSuccess}</p>}

                                        <button
                                            type="submit"
                                            disabled={changingPassword}
                                            className="w-full cursor-pointer rounded-lg bg-gradient-to-br from-brand-accent to-lime-500 px-4 py-2 text-sm font-semibold text-black transition-opacity disabled:opacity-50"
                                        >
                                            {changingPassword ? 'Ενημέρωση...' : 'Αλλαγή Κωδικού'}
                                        </button>
                                    </form>
                                )}
                            </Card>
                        )}
                    </div>

                    {/* ΔΕΞΙΑ: στατιστικά + ιστορικό */}
                    <div className="min-w-0">
                        {stats && (
                            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                                {[
                                    { label: 'Elo Rating', value: player.rating, icon: TrendingUp, accent: true },
                                    { label: 'Ματς', value: stats.totalMatches, icon: Swords },
                                    { label: 'Νίκες - Ήττες', value: `${stats.wins} - ${stats.losses}`, icon: Award },
                                    { label: 'Win Rate', value: `${stats.winRate}%`, icon: Percent },
                                ].map(({ label, value, icon: Icon, accent }) => (
                                    <Card key={label} hover={false} className="p-4 text-center">
                                        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
                                            <Icon size={18} />
                                        </div>
                                        <p className={`text-2xl font-bold ${accent ? 'text-brand-accent' : 'text-white'}`}>{value}</p>
                                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
                                    </Card>
                                ))}
                            </div>
                        )}

                        {/* Ιστορικό ματς */}
                        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Ιστορικό Ματς</h2>

                        <div className="mb-3 grid max-w-sm grid-cols-2 gap-2">
                            <button
                                onClick={() => setActiveTab('COMPETITIVE')}
                                className={`cursor-pointer rounded-lg p-2 text-sm font-semibold transition-colors ${
                                    activeTab === 'COMPETITIVE'
                                        ? 'bg-gradient-to-br from-brand-accent to-lime-500 text-black'
                                        : 'border border-zinc-800 bg-brand-surface text-slate-300 hover:border-brand-accent/40'
                                }`}
                            >
                                Ανταγωνιστικά ({competitiveMatches.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('FRIENDLY')}
                                className={`cursor-pointer rounded-lg p-2 text-sm font-semibold transition-colors ${
                                    activeTab === 'FRIENDLY'
                                        ? 'bg-gradient-to-br from-brand-accent to-lime-500 text-black'
                                        : 'border border-zinc-800 bg-brand-surface text-slate-300 hover:border-brand-accent/40'
                                }`}
                            >
                                Φιλικά ({friendlyMatches.length})
                            </button>
                        </div>

                        {activeTab === 'COMPETITIVE' && competitiveMatches.length > 0 && (
                            <p className="mb-4 text-sm text-slate-400">
                                Νίκες: <span className="font-semibold text-brand-accent">{competitiveWins}</span>
                                {' '}— Ήττες: <span className="font-semibold text-red-400">{competitiveLosses}</span>
                            </p>
                        )}

                        {filteredMatches.length === 0 ? (
                            <p className="text-slate-400">
                                {activeTab === 'COMPETITIVE'
                                    ? 'Δεν υπάρχουν ανταγωνιστικά ματς ακόμα'
                                    : 'Δεν υπάρχουν φιλικά ματς ακόμα'}
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {filteredMatches.map((participation) => {
                                    const { match } = participation
                                    const myTeam = participation.team
                                    const won = myTeam === match.winningTeam
                                    const teammates = match.participants.filter(
                                        (p) => p.team === myTeam && p.user?.id !== player.id
                                    )
                                    const opponents = match.participants.filter((p) => p.team !== myTeam)

                                    return (
                                        <Card
                                            key={participation.id}
                                            hover={false}
                                            accent={won ? 'bg-brand-accent' : 'bg-red-500'}
                                            className="p-4 pl-5"
                                        >
                                            <div className="mb-1 flex items-center justify-between">
                                                <span className={`font-semibold ${won ? 'text-brand-accent' : 'text-red-400'}`}>
                                                    {won ? 'Νίκη' : 'Ήττα'}
                                                </span>
                                                <span className="text-xs text-slate-500">{formatDate(match.playedAt)}</span>
                                            </div>
                                            {activeTab === 'COMPETITIVE' && (
                                                <p className="text-lg font-bold text-white">
                                                    {match.team1Score} - {match.team2Score}
                                                </p>
                                            )}
                                            {teammates.length > 0 && (
                                                <p className="mt-1 text-xs text-slate-400">
                                                    Με: {teammates.map(nameOf).join(', ')}
                                                </p>
                                            )}
                                            <p className="text-xs text-slate-400">
                                                Εναντίον: {opponents.map(nameOf).join(', ')}
                                            </p>
                                        </Card>
                                    )
                                })}
                            </div>
                        )}

                        {matches.length === 0 && !error && (
                            <p className="text-slate-400">
                                {isOwnProfile ? 'Δεν έχεις παίξει ακόμα κανένα ματσς' : 'Δεν εχεις παίξει ακόμα κανένα ματς'}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProfilePage
