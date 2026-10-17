import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChevronLeft, Plus, Trophy, X, Users, CalendarDays, Trash2, ChevronRight } from "lucide-react";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png";
import PageBackground from "../components/PageBackground";

//Hero band - ίδιο στυλ με το Dashboard
const HERO_IMAGE =
  "https://static.wixstatic.com/media/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg";

//Επιλογες αθλήματος για δημιουργια πρωταθλήματος
//ΣΗΜΕΙΩΣΗ: επιβεβαίωσε ότι τα values ταιριάζουν ακριβώς με το enum sportType στο backend/Prisma schema
const SPORT_TYPES = [
  { value: "PADEL", label: "Padel" },
  { value: "TENNIS", label: "Τένις" },
  { value: "5X5", label: "5x5 Ποδόσφαιρο" },
];

const sportLabel = (value) => SPORT_TYPES.find((s) => s.value === value)?.label || value;

//ΠΡΟΣΩΡΙΝΟ: δεν υπάρχει ακόμα imageUrl πεδίο στο backend/schema, οπότε κάνουμε hardcoded match
//by name+sportType για συγκεκριμένα leagues. Όταν προστεθεί το backend πεδίο, αυτό φεύγει
//και το image θα έρχεται απευθείας από το league.imageUrl.
const LEAGUE_IMAGE_OVERRIDES = [
  {
    name: "Elev8 Beginner",
    sportType: "PADEL",
    imageUrl:
      "https://scontent.fath3-4.fna.fbcdn.net/v/t39.30808-6/469221446_18009928133660147_7777180187501964614_n.jpg?stp=dst-jpg_tt6&cstp=mx1169x1169&ctp=p526x296&_nc_cat=100&ccb=1-7&_nc_sid=127cfc&_nc_ohc=dpyro_NnBZkQ7kNvwHSpJc4&_nc_oc=Adq-BgPxpRuvnyAOf-q6qdMgwyY7TAzkkcE25k_GWKHVmfVoUgooBvr00S1DUU4q40l77lPC5XuXAYjtfP8MTr3U&_nc_zt=23&_nc_ht=scontent.fath3-4.fna&_nc_gid=vBVadP3vJ8sVJo2NFwq-iw&_nc_ss=7b2a8&oh=00_AQGK7g0Dxk8gQqsSduFGzdVzSFiXLAEYv775Kf-Ane1-ug&oe=6A91F9BE",
  },
];

const getLeagueImage = (league) =>
  LEAGUE_IMAGE_OVERRIDES.find((o) => o.name === league.name && o.sportType === league.sportType)?.imageUrl || null;

function MyLeaguesPage() {
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState("");
  const [sportType, setSportType] = useState(SPORT_TYPES[0].value);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  //Φερνει τα πρωταθληματα του συνδεδεμενου owner
  const fetchLeagues = () => {
    setLoading(true);
    apiClient
      .get("/leagues/my-leagues")
      .then((res) => setLeagues(res.data))
      .catch(() => setError("Δεν ήταν δυνατή η ανάκτηση των πρωταθλημάτων."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLeagues();
  }, []);

  //Δημιουργια νεου πρωταθληματος
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Το όνομα είναι υποχρεωτικό.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await apiClient.post("/leagues/register", { name: name.trim(), sportType });
      setShowCreateModal(false);
      setName("");
      setSportType(SPORT_TYPES[0].value);
      fetchLeagues();
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά τη δημιουργία πρωταθλήματος.");
    } finally {
      setSubmitting(false);
    }
  };

  //Διαγραφη πρωταθληματος (με επιβεβαιωση)
  const handleDelete = async (leagueId) => {
    if (!window.confirm("Σίγουρα θέλεις να διαγράψεις αυτό το πρωτάθλημα; Η ενέργεια δεν αναιρείται.")) return;
    try {
      await apiClient.delete(`/leagues/${leagueId}`);
      setLeagues((prev) => prev.filter((l) => l.id !== leagueId));
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά τη διαγραφή πρωταθλήματος.");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden ">
      <PageBackground />
      {/* Hero band, ίδιο στυλ με το dashboard */}
      <div className="relative h-50 sm:h-72 md:h-80 w-full overflow-hidden">
        <img src={HERO_IMAGE} alt="" className="absolute inset-0 w-full h-full object-cover" />
        {/* Σκουρο overlay για να ειναι πιο ομαλο στο φοντο της σελιδας */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-brand-bg" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/30" />

        <div className="relative h-full p-10 md:p-8">
          <div className="absolute top-0.5 sm:top-6 md:top-8 left-0 sm:left-6 md:left-0 right-1 sm:right-6 md:right-8 flex justify-between items-start">
            <Link to="/dashboard">
              <img
                src={logo}
                alt="elev8"
                className="-ml-4 sm:ml-0 h-20 sm:h-20 md:h-35 w-auto drop-shadow-lg cursor-pointer hover:opacity-70 transition-opacity"
              />
            </Link>
            <Link
              to="/dashboard"
              className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
            >
              <ChevronLeft size={14} />
              Πίσω
            </Link>
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <h1 className="text-2xl sm:text-3xl font-bold text-white text-center">Τα Πρωταθλήματά μου</h1>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-8 max-w-5xl mx-auto -mt-1 sm:-mt-6 relative">
        <div className="flex justify-end mb-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent-hover text-black font-semibold text-sm px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
          >
            <Plus size={18} />
            Νέο Πρωτάθλημα
          </button>
        </div>

        {error && !showCreateModal && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {/* Λιστα πρωταθληματων */}
        {loading ? (
          <p className="text-slate-400 text-sm">Φόρτωση...</p>
        ) : leagues.length === 0 ? (
          <div className="bg-brand-surface border border-zinc-800 rounded-xl p-10 text-center">
            <Trophy size={32} className="text-brand-accent mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Δεν έχεις δημιουργήσει ακόμα κάποιο πρωτάθλημα.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {leagues.map((league) => (
              <LeagueCard key={league.id} league={league} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      {/* Modal δημιουργιας πρωταθληματος */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/20 rounded-xl shadow-lg shadow-black/40 cursor-default overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <p className="font-semibold text-white">Νέο Πρωτάθλημα</p>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="px-5 py-4 flex flex-col gap-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-1.5">
                  Όνομα Πρωταθλήματος
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="π.χ. Elev8 Padel League 2026"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide mb-1.5">
                  Άθλημα
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SPORT_TYPES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setSportType(s.value)}
                      className={`text-sm font-semibold rounded-lg py-2 border transition-colors cursor-pointer ${
                        sportType === s.value
                          ? "bg-brand-accent text-black border-brand-accent"
                          : "bg-zinc-900 text-slate-300 border-zinc-700 hover:border-brand-accent/60"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-black font-semibold text-sm py-2.5 rounded-lg cursor-pointer transition-colors mt-1"
              >
                {submitting ? "Δημιουργία..." : "Δημιουργία Πρωταθλήματος"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function LeagueCard({ league, onDelete }) {
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = getLeagueImage(league);
  const showImage = imageUrl && !imgFailed;

  const goToManage = () => navigate(`/leagues/${league.id}/manage`);

  return (
    <div
      onClick={goToManage}
      className="bg-brand-surface border border-zinc-800 hover:border-brand-accent/60 ring-1 ring-brand-accent/20 rounded-xl shadow-md shadow-black/20 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 flex flex-col overflow-hidden cursor-pointer"
    >
      {showImage ? (
        <div className="relative bg-black aspect-[4/5]">
          <img
            src={imageUrl}
            alt={league.name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(league.id); }}
            className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-slate-300 hover:text-red-400 cursor-pointer p-1.5 rounded-lg backdrop-blur-sm transition-colors"
            title="Διαγραφή πρωταθλήματος"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ) : (
        <div className="flex items-start justify-between p-5 pb-0">
          <div className="w-11 h-11 rounded-lg bg-brand-accent/10 text-brand-accent flex items-center justify-center flex-shrink-0">
            <Trophy size={20} />
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(league.id); }}
            className="text-slate-500 hover:text-red-400 cursor-pointer p-1"
            title="Διαγραφή πρωταθλήματος"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}

      <div className="p-5 flex flex-col flex-1">
        <p className="text-white font-bold text-lg truncate">{league.name}</p>
        <span className="inline-block w-fit text-brand-accent text-xs font-semibold uppercase tracking-wide bg-brand-accent/10 rounded-full px-2.5 py-1 mt-1 mb-4">
          {sportLabel(league.sportType)}
        </span>

        <Link
          to={`/leagues/${league.id}/manage`}
          onClick={(e) => e.stopPropagation()}
          className="mt-auto flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-accent hover:text-brand-accent-hover border border-brand-accent/30 hover:border-brand-accent/60 rounded-lg py-2 transition-colors"
        >
          Διαχείριση
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}

export default MyLeaguesPage;
