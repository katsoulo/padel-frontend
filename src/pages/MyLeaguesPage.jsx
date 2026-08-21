import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trophy, X, Users, CalendarDays, Trash2, ChevronRight } from "lucide-react";
import apiClient from "../api/client";

//Επιλογες αθλήματος για δημιουργια πρωταθλήματος
//ΣΗΜΕΙΩΣΗ: επιβεβαίωσε ότι τα values ταιριάζουν ακριβώς με το enum sportType στο backend/Prisma schema
const SPORT_TYPES = [
  { value: "PADEL", label: "Padel" },
  { value: "TENNIS", label: "Tennis" },
  { value: "5X5", label: "Football" },
];

const sportLabel = (value) => SPORT_TYPES.find((s) => s.value === value)?.label || value;

function MyLeaguesPage() {
  const navigate = useNavigate();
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
    <div className="min-h-screen bg-brand-bg">
      <div className="p-6 sm:p-8 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <ArrowLeft size={22} />
            </button>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Τα Πρωταθλήματά μου</h1>
          </div>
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
              <div
                key={league.id}
                className="bg-brand-surface border border-zinc-800 hover:border-brand-accent/60 ring-1 ring-brand-accent/10 rounded-xl p-5 shadow-md shadow-black/20 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 flex flex-col"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 rounded-lg bg-brand-accent/10 text-brand-accent flex items-center justify-center flex-shrink-0">
                    <Trophy size={20} />
                  </div>
                  <button
                    onClick={() => handleDelete(league.id)}
                    className="text-slate-500 hover:text-red-400 cursor-pointer p-1"
                    title="Διαγραφή πρωταθλήματος"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <p className="text-white font-bold text-lg truncate">{league.name}</p>
                <span className="inline-block w-fit text-brand-accent text-xs font-semibold uppercase tracking-wide bg-brand-accent/10 rounded-full px-2.5 py-1 mt-1 mb-4">
                  {sportLabel(league.sportType)}
                </span>

                <Link
                  to={`/leagues/${league.id}/manage`}
                  className="mt-auto flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-accent hover:text-brand-accent-hover border border-brand-accent/30 hover:border-brand-accent/60 rounded-lg py-2 transition-colors"
                >
                  Διαχείριση
                  <ChevronRight size={16} />
                </Link>
              </div>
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

export default MyLeaguesPage;
