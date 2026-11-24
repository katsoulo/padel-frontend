import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient from "../api/client";
import {
    Pencil, Check, X as XIcon, Camera, Lock, Mail, Phone, ChevronDown,
    TrendingUp, Swords, Award, Percent, Trophy, User,
} from "lucide-react";
import Card from "../components/Card";
import PageBackground from "../components/PageBackground";
import PageHero from "../components/PageHero";

// Φωτογραφία για το hero της σελίδας
const HERO_IMAGE =
    "https://www.athlisou.gr/assets/uploads/Venue_Photos/ATH-01436/elev800009.jpg";

// Κοινά στυλ για inputs και κουμπιά, ώστε όλη η σελίδα να είναι ομοιόμορφη
const inputClass =
    "w-full rounded-xl border border-zinc-700/80 bg-zinc-900/80 px-3.5 py-2.5 text-base text-white placeholder-slate-500 outline-none transition-colors focus:border-brand-accent/70 focus:ring-1 focus:ring-brand-accent/30 sm:text-sm";
const primaryBtn =
    "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-accent px-4 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-50";
const secondaryBtn =
    "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:border-zinc-500 hover:text-white disabled:opacity-50";

const ROLE_LABELS = { PLAYER: 'Παίκτης', OWNER: 'Ιδιοκτήτης', ADMIN: 'Διαχειριστής' }

function Field({ label, children }) {
    return (
        <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">{label}</label>
            {children}
        </div>
    )
}

function InfoRow({ icon: Icon, children }) {
    return (
        <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-200">
            <Icon size={15} className="shrink-0 text-brand-accent" />
            {children}
        </div>
    )
}

function ProfilePage() {
    const { id } = useParams()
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
    const [activeTab, setActiveTab] = useState('COMPETITIVE')
    const MATCHES_PER_PAGE = 3
    const [visibleCount, setVisibleCount] = useState(MATCHES_PER_PAGE) //πόσα ματς φαίνονται αυτή τη στιγμή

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

    //Αλλαγή κωδικού (μέσα στην επεξεργασία)
    const [showPasswordForm, setShowPasswordForm] = useState(false)
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [passwordError, setPasswordError] = useState('')
    const [passwordSuccess, setPasswordSuccess] = useState('')
    const [changingPassword, setChangingPassword] = useState(false)

    useEffect(() => {
        setLoading(true)
        setVisibleCount(MATCHES_PER_PAGE)
        window.scrollTo(0, 0)
        Promise.all([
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
            .catch(() => setError('Δεν ήταν δυνατή η φόρτωση του προφίλ'))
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

    const resetPasswordForm = () => {
        setShowPasswordForm(false)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setPasswordError('')
        setPasswordSuccess('')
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
        resetPasswordForm()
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
            resetPasswordForm()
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
            setPasswordSuccess('Ο κωδικός ενημερώθηκε επιτυχώς')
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

    if (loading) return <p className="p-8 text-slate-400">Φόρτωση...</p>
    if (error) return <p className="p-8 text-red-400">{error}</p>
    if (!player) return <p className="p-8 text-slate-400">Ο παίκτης δεν βρέθηκε</p>

    //Χωρίζουμε τα ματς σε ανταγωνιστικά/φιλικά, και υπολογίζουμε νίκες/ήττες στα ανταγωνιστικά
    const competitiveMatches = matches.filter((p) => p.match.matchType === 'COMPETITIVE')
    const friendlyMatches = matches.filter((p) => p.match.matchType === 'FRIENDLY')
    const competitiveWins = competitiveMatches.filter((p) => p.team === p.match.winningTeam).length
    const competitiveLosses = competitiveMatches.length - competitiveWins
    const competitiveWinPct = competitiveMatches.length
        ? Math.round((competitiveWins / competitiveMatches.length) * 100)
        : 0
    const filteredMatches = activeTab === 'COMPETITIVE' ? competitiveMatches : friendlyMatches
    const visibleMatches = filteredMatches.slice(0, visibleCount)
    const remainingMatches = filteredMatches.length - visibleMatches.length
    // Εγγεγραμμένοι παίκτες: link στο προφίλ τους. Guests: απλό κείμενο (δεν έχουν προφίλ)
    const renderNames = (list) =>
        list.map((p, i) => (
            <span key={p.user?.id ?? `guest-${i}`}>
                {i > 0 && ', '}
                {p.user?.id ? (
                    <Link
                        to={`/players/${p.user.id}`}
                        className="transition-colors hover:text-brand-accent hover:underline"
                    >
                        {p.user.fullName}
                    </Link>
                ) : (
                    `${p.guestName} (guest)`
                )}
            </span>
        ))

    const tabs = [
        { key: 'COMPETITIVE', label: 'Ανταγωνιστικά', count: competitiveMatches.length },
        { key: 'FRIENDLY', label: 'Φιλικά', count: friendlyMatches.length },
    ]

    const statCards = stats ? [
        { label: 'Elo rating', value: player.rating, icon: TrendingUp, accent: true },
        { label: 'Ματς', value: stats.totalMatches, icon: Swords },
        { label: 'Νίκες - Ήττες', value: `${stats.wins} - ${stats.losses}`, icon: Award },
        { label: 'Win rate', value: `${stats.winRate}%`, icon: Percent },
    ] : []

    return (
        <div className="relative min-h-screen overflow-hidden">
            <PageBackground />

            <div className="relative z-10">
                <PageHero
                    title={isOwnProfile ? 'Το προφίλ μου' : 'Προφίλ παίκτη'}
                    subtitle={isOwnProfile ? 'Στατιστικά, ιστορικό και ρυθμίσεις λογαριασμού' : player.fullName}
                    icon={User}
                    compact
                    image={HERO_IMAGE}
                />

                <div className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-10">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start">

                        {/* ΑΡΙΣΤΕΡΑ: προφίλ */}
                        <Card flat hover={false} className="p-6">
                            {/* Avatar */}
                            <div className="flex flex-col items-center">
                                <div className="relative">
                                    {avatarPreview || player.avatarUrl ? (
                                        <img
                                            src={avatarPreview || getAvatarFullUrl(player.avatarUrl)}
                                            alt="Avatar"
                                            className="h-28 w-28 rounded-full object-cover ring-4 ring-brand-accent/30"
                                        />
                                    ) : (
                                        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-brand-accent/10 text-4xl font-bold text-brand-accent ring-4 ring-brand-accent/30">
                                            {getInitials(player.fullName)}
                                        </div>
                                    )}
                                    {isOwnProfile && (
                                        <label
                                            aria-label="Αλλαγή φωτογραφίας"
                                            className="absolute bottom-0 right-0 cursor-pointer rounded-full border-2 border-zinc-900 bg-brand-accent p-2 text-black shadow-md transition-colors hover:bg-brand-accent-hover"
                                        >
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
                                    <div className="mt-4 flex w-full flex-col items-center gap-2">
                                        <button
                                            onClick={handleAvatarUpload}
                                            disabled={uploadingAvatar}
                                            className={`${primaryBtn} w-full`}
                                        >
                                            {uploadingAvatar ? 'Ανέβασμα...' : 'Αποθήκευση φωτογραφίας'}
                                        </button>
                                        <button
                                            onClick={cancelAvatarSelection}
                                            disabled={uploadingAvatar}
                                            className="cursor-pointer text-xs text-slate-400 transition-colors hover:text-white"
                                        >
                                            Ακύρωση
                                        </button>
                                    </div>
                                )}
                                {isOwnProfile && avatarError && <p className="mt-2 text-sm text-red-400">{avatarError}</p>}
                            </div>

                            {isEditing ? (
                                <div className="mt-6 space-y-4">
                                    <Field label="Ονοματεπώνυμο">
                                        <input
                                            type="text"
                                            value={editFullName}
                                            onChange={(e) => setEditFullName(e.target.value)}
                                            autoComplete="name"
                                            className={inputClass}
                                        />
                                    </Field>
                                    <Field label="Τηλέφωνο">
                                        <input
                                            type="tel"
                                            value={editPhone}
                                            onChange={(e) => setEditPhone(e.target.value)}
                                            placeholder="π.χ. 6912345678"
                                            autoComplete="tel"
                                            className={inputClass}
                                        />
                                    </Field>

                                    {profileError && <p className="text-sm text-red-400">{profileError}</p>}

                                    <div className="flex gap-2">
                                        <button
                                            onClick={saveProfile}
                                            disabled={savingProfile}
                                            className={`${primaryBtn} flex-1`}
                                        >
                                            <Check size={16} />
                                            {savingProfile ? 'Αποθήκευση...' : 'Αποθήκευση'}
                                        </button>
                                        <button
                                            onClick={cancelEditing}
                                            disabled={savingProfile}
                                            className={secondaryBtn}
                                        >
                                            <XIcon size={16} />
                                            Ακύρωση
                                        </button>
                                    </div>

                                    {/* Αλλαγή κωδικού: μέσα στην επεξεργασία */}
                                    <div className="border-t border-white/10 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswordForm((prev) => !prev)}
                                            aria-expanded={showPasswordForm}
                                            className="flex w-full cursor-pointer items-center justify-between text-sm font-medium text-slate-300 transition-colors hover:text-white"
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Lock size={15} className="text-slate-500" />
                                                Αλλαγή κωδικού
                                            </span>
                                            <ChevronDown
                                                size={16}
                                                className={`text-slate-500 transition-transform ${showPasswordForm ? 'rotate-180' : ''}`}
                                            />
                                        </button>

                                        {showPasswordForm && (
                                            <form onSubmit={handlePasswordChange} className="mt-4 space-y-3">
                                                <Field label="Τρέχων κωδικός">
                                                    <input
                                                        type="password"
                                                        value={currentPassword}
                                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                                        autoComplete="current-password"
                                                        className={inputClass}
                                                    />
                                                </Field>
                                                <Field label="Νέος κωδικός">
                                                    <input
                                                        type="password"
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        autoComplete="new-password"
                                                        className={inputClass}
                                                    />
                                                </Field>
                                                <Field label="Επιβεβαίωση νέου κωδικού">
                                                    <input
                                                        type="password"
                                                        value={confirmPassword}
                                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                                        autoComplete="new-password"
                                                        className={inputClass}
                                                    />
                                                </Field>

                                                {passwordError && <p className="text-sm text-red-400">{passwordError}</p>}
                                                {passwordSuccess && <p className="text-sm text-brand-accent">{passwordSuccess}</p>}

                                                <button
                                                    type="submit"
                                                    disabled={changingPassword}
                                                    className={`${secondaryBtn} w-full`}
                                                >
                                                    {changingPassword ? 'Ενημέρωση...' : 'Ενημέρωση κωδικού'}
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="mt-5 text-center">
                                        <h2 className="text-xl font-semibold text-white">{player.fullName}</h2>
                                        <span className="mt-2 inline-block rounded-full border border-brand-accent/30 bg-brand-accent/10 px-3 py-0.5 text-xs font-medium text-brand-accent">
                                            {ROLE_LABELS[player.role] || player.role}
                                        </span>
                                    </div>

                                    <div className="mt-6 space-y-2">
                                        {isOwnProfile && (
                                            <>
                                                <InfoRow icon={Mail}>
                                                    <span className="truncate">{loggedInUser.email}</span>
                                                </InfoRow>
                                                <InfoRow icon={Phone}>
                                                    {loggedInUser.phone || <span className="italic text-slate-500">Δεν έχει οριστεί τηλέφωνο</span>}
                                                </InfoRow>
                                            </>
                                        )}

                                        {/* Ο owner βλέπει email & τηλέφωνο και σε προφίλ ΑΛΛΩΝ παικτών */}
                                        {!isOwnProfile && isOwnerViewer && (
                                            <>
                                                <InfoRow icon={Mail}>
                                                    <span className="truncate">{player.email}</span>
                                                </InfoRow>
                                                <InfoRow icon={Phone}>
                                                    {player.phone ? (
                                                        <a href={`tel:${player.phone}`} className="text-brand-accent hover:underline">
                                                            {player.phone}
                                                        </a>
                                                    ) : (
                                                        <span className="italic text-slate-500">Δεν έχει οριστεί τηλέφωνο</span>
                                                    )}
                                                </InfoRow>
                                            </>
                                        )}
                                    </div>

                                    {isOwnProfile && (
                                        <button
                                            type="button"
                                            onClick={startEditing}
                                            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-lime-300/40 bg-gradient-to-br from-brand-accent to-lime-500 px-6 py-3 font-bold text-black shadow-md shadow-brand-accent/40 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
                                        >
                                            <Pencil size={20} />
                                            Επεξεργασία προφίλ
                                        </button>
                                    )}
                                </>
                            )}
                        </Card>

                        {/* ΔΕΞΙΑ: στατιστικά + ιστορικό */}
                        <div className="min-w-0">
                            {stats && (
                                <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                                    {statCards.map(({ label, value, icon: Icon, accent }) => (
                                        <Card key={label} flat hover={false} className={`p-4 ${accent ? 'ring-1 ring-brand-accent/40' : ''}`}>
                                            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${
                                                accent ? 'bg-brand-accent/15 text-brand-accent' : 'bg-white/5 text-slate-300'
                                            }`}>
                                                <Icon size={18} />
                                            </div>
                                            <p className={`text-2xl font-bold tabular-nums ${accent ? 'text-brand-accent' : 'text-white'}`}>
                                                {value}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-400">{label}</p>
                                        </Card>
                                    ))}
                                </div>
                            )}

                            {/* Ιστορικό ματς */}
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="text-lg font-semibold text-white">Ιστορικό ματς</h2>

                                <div className="flex w-full rounded-xl border border-white/10 bg-black/30 p-1 sm:inline-flex sm:w-auto">
                                    {tabs.map((tab) => (
                                        <button
                                            key={tab.key}
                                            onClick={() => { setActiveTab(tab.key); setVisibleCount(MATCHES_PER_PAGE) }}
                                            className={`flex-1 cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors sm:flex-none ${
                                                activeTab === tab.key
                                                    ? 'bg-brand-accent text-black'
                                                    : 'text-slate-400 hover:text-white'
                                            }`}
                                        >
                                            {tab.label} ({tab.count})
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Σύνοψη νικών/ηττών στα ανταγωνιστικά */}
                            {activeTab === 'COMPETITIVE' && competitiveMatches.length > 0 && (
                                <div className="mb-4 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
                                    <div className="mb-2 flex items-center justify-between text-sm">
                                        <span className="flex items-center gap-2 text-slate-300">
                                            <Trophy size={14} className="text-slate-500" />
                                            <span>
                                                <span className="font-semibold text-brand-accent">{competitiveWins}</span> νίκες
                                                <span className="mx-2 text-slate-600">|</span>
                                                <span className="font-semibold text-red-400">{competitiveLosses}</span> ήττες
                                            </span>
                                        </span>
                                        <span className="tabular-nums text-slate-400">{competitiveWinPct}%</span>
                                    </div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-red-500/40">
                                        <div
                                            className="h-full rounded-full bg-brand-accent"
                                            style={{ width: `${competitiveWinPct}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            {filteredMatches.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">
                                    {activeTab === 'COMPETITIVE'
                                        ? 'Δεν υπάρχουν ανταγωνιστικά ματς ακόμα'
                                        : 'Δεν υπάρχουν φιλικά ματς ακόμα'}
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {visibleMatches.map((participation) => {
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
                                                flat hover={false}
                                                accent={won ? 'bg-brand-accent' : 'bg-red-500'}
                                                className="p-4 pl-5"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                                                            won ? 'bg-brand-accent/15 text-brand-accent' : 'bg-red-500/15 text-red-400'
                                                        }`}>
                                                            {won ? 'Νίκη' : 'Ήττα'}
                                                        </span>
                                                        {activeTab === 'COMPETITIVE' && (
                                                            <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">
                                                                {match.team1Score} - {match.team2Score}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <span className="text-xs tabular-nums text-slate-500">{formatDate(match.playedAt)}</span>
                                                </div>

                                                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/5 pt-3 text-sm sm:grid-cols-2 sm:gap-4">
                                                    {teammates.length > 0 && (
                                                        <div>
                                                            <p className="text-xs text-slate-500">Με</p>
                                                            <p className="text-slate-200">{renderNames(teammates)}</p>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="text-xs text-slate-500">Εναντίον</p>
                                                        <p className="text-slate-200">{renderNames(opponents)}</p>
                                                    </div>
                                                </div>
                                            </Card>
                                        )
                                    })}

                                    {remainingMatches > 0 && (
                                        <button
                                            onClick={() => setVisibleCount((prev) => prev + MATCHES_PER_PAGE)}
                                            className={`${secondaryBtn} w-full`}
                                        >
                                            <ChevronDown size={16} />
                                            Δες περισσότερα ({remainingMatches} ακόμα)
                                        </button>
                                    )}
                                </div>
                            )}

                            {matches.length === 0 && !error && (
                                <p className="mt-4 text-center text-sm text-slate-400">
                                    {isOwnProfile ? 'Δεν έχεις παίξει ακόμα κανένα ματς' : 'Ο παίκτης δεν έχει παίξει ακόμα κανένα ματς'}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProfilePage