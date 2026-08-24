import { useState, useEffect } from "react";
import { Plus, Trash2, Users, Pencil } from "lucide-react";
import apiClient from "../api/client";
import ModalShell from "./ModalShell";
import Field from "./Field";
import ErrorBox from "./ErrorBox";
import SubmitButton from "./SubmitButton";
import CaptainSearchInput from "./CaptainSearchInput";
import TeamStatsModal from "./TeamStatsModal";

function TeamsTab({ leagueId, league, teams, setTeams, setError }) {
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null); // null = create, object = edit
  const [selectedTeamId, setSelectedTeamId] = useState(null); // team για το stats modal

  const handleWithdraw = async (teamId) => {
    if (!window.confirm("Απόσυρση αυτής της ομάδας από το πρωτάθλημα;")) return;
    try {
      await apiClient.delete(`/leagues/${leagueId}/teams/${teamId}`);
      setTeams((prev) => prev.filter((t) => t.id !== teamId));
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά την απόσυρση ομάδας.");
    }
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          onClick={() => { setEditingTeam(null); setShowTeamModal(true); }}
          className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent-hover text-black font-semibold text-sm px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
        >
          <Plus size={18} />
          Νέα Ομάδα
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="bg-brand-surface border border-zinc-800 rounded-xl p-10 text-center">
          <Users size={28} className="text-brand-accent mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Δεν έχουν προστεθεί ομάδες ακόμα.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((team) => (
            <div
              key={team.id}
              onClick={() => setSelectedTeamId(team.id)}
              className="bg-brand-surface border border-zinc-800 ring-1 ring-brand-accent/10 rounded-xl p-4 shadow-md shadow-black/20 hover:border-brand-accent/60 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 flex flex-col cursor-pointer"
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-white font-bold truncate transition-colors text-left">
                  {team.name}
                </span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingTeam(team); setShowTeamModal(true); }}
                    className="text-slate-500 hover:text-brand-accent cursor-pointer p-1"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleWithdraw(team.id); }}
                    className="text-slate-500 hover:text-red-400 cursor-pointer p-1"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              {team.status && team.status !== "ACTIVE" && (
                <span className="text-amber-400 text-xs font-semibold uppercase w-fit bg-amber-400/10 rounded-full px-2 py-0.5">
                  {team.status}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {showTeamModal && (
        <TeamModal
          leagueId={leagueId}
          team={editingTeam}
          onClose={() => setShowTeamModal(false)}
          onSaved={(team) => {
            setShowTeamModal(false);
            setTeams((prev) => {
              const exists = prev.some((t) => t.id === team.id);
              return exists ? prev.map((t) => (t.id === team.id ? team : t)) : [...prev, team];
            });
          }}
        />
      )}

      {selectedTeamId && (
        <TeamStatsModal
          leagueId={leagueId}
          league={league}
          team={teams.find((t) => t.id === selectedTeamId)}
          onClose={() => setSelectedTeamId(null)}
        />
      )}
    </div>
  );
}

function TeamModal({ leagueId, team, onClose, onSaved }) {
  const [name, setName] = useState(team?.name || "");
  const [captain1, setCaptain1] = useState(null); // { id, fullName } | null
  const [captain2, setCaptain2] = useState(null);
  const [loadingCaptains, setLoadingCaptains] = useState(!!(team?.captain1Id || team?.captain2Id));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  //Αν επεξεργαζόμαστε ομάδα με ήδη ορισμένους καπετάνιους, φέρνουμε τα ονόματά τους για εμφάνιση
  useEffect(() => {
    const ids = [team?.captain1Id, team?.captain2Id].filter(Boolean);
    if (ids.length === 0) {
      setLoadingCaptains(false);
      return;
    }
    Promise.all(ids.map((id) => apiClient.get(`/users/${id}`).then((r) => r.data).catch(() => null))).then((users) => {
      if (team?.captain1Id) setCaptain1(users.find((u) => u?.id === team.captain1Id) || null);
      if (team?.captain2Id) setCaptain2(users.find((u) => u?.id === team.captain2Id) || null);
      setLoadingCaptains(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Το όνομα ομάδας είναι υποχρεωτικό.");
      return;
    }
    setSubmitting(true);
    setError("");
    const payload = {
      name: name.trim(),
      captain1Id: captain1?.id || null,
      captain2Id: captain2?.id || null,
    };
    try {
      let res;
      if (team) {
        res = await apiClient.patch(`/leagues/${leagueId}/teams/${team.id}`, payload);
      } else {
        res = await apiClient.post(`/leagues/${leagueId}/teams`, payload);
      }
      onSaved(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά την αποθήκευση ομάδας.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title={team ? "Επεξεργασία Ομάδας" : "Νέα Ομάδα"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-4">
        {error && <ErrorBox text={error} />}

        <Field label="Όνομα Ομάδας">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="π.χ. Los Padelistas"
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
          />
        </Field>

        {loadingCaptains ? (
          <p className="text-slate-400 text-xs">Φόρτωση καπετάνιων...</p>
        ) : (
          <>
            <CaptainSearchInput label="Καπετάνιος 1 — προαιρετικό" value={captain1} onChange={setCaptain1} />
            <CaptainSearchInput label="Καπετάνιος 2 — προαιρετικό" value={captain2} onChange={setCaptain2} />
          </>
        )}

        <SubmitButton submitting={submitting} label={team ? "Αποθήκευση" : "Προσθήκη Ομάδας"} />
      </form>
    </ModalShell>
  );
}

export default TeamsTab;
