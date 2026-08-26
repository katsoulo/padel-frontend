import { useState } from "react";
import { Plus, Trash2, Swords, X, Pencil } from "lucide-react";
import apiClient from "../api/client";
import ModalShell from "./ModalShell";
import Field from "./Field";
import ErrorBox from "./ErrorBox";
import SubmitButton from "./SubmitButton";
import TeamStatsModal from "./TeamStatsModal";

function MatchesTab({ leagueId, league, teams, matches, setMatches, teamName, setError }) {
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [resultMatch, setResultMatch] = useState(null); // match object όταν καταχωρούμε αποτέλεσμα
  const [editMatch, setEditMatch] = useState(null); // match object όταν αλλάζουμε ημερομηνία/ώρα
  const [selectedTeamId, setSelectedTeamId] = useState(null); // team για το stats modal

  const handleDelete = async (matchId) => {
    if (!window.confirm("Διαγραφή αυτού του αγώνα;")) return;
    try {
      await apiClient.delete(`/leagues/${leagueId}/matches/${matchId}`);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά τη διαγραφή αγώνα.");
    }
  };

  //Προσεχείς (SCHEDULED) πρώτα οι πιο κοντινοί· Ιστορικό (PLAYED) πρώτα οι πιο πρόσφατοι
  const upcomingMatches = matches
    .filter((m) => m.status !== "PLAYED")
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const pastMatches = matches
    .filter((m) => m.status === "PLAYED")
    .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt));

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowMatchModal(true)}
          className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent-hover text-black font-semibold text-sm px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
        >
          <Plus size={18} />
          Νέος Αγώνας
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="bg-brand-surface border border-zinc-800 rounded-xl p-10 text-center">
          <Swords size={28} className="text-brand-accent mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Δεν έχουν προγραμματιστεί αγώνες ακόμα.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <MatchSection
            title="Προσεχείς Αγώνες"
            matches={upcomingMatches}
            emptyText="Δεν υπάρχουν προγραμματισμένοι αγώνες."
            teamName={teamName}
            onTeamClick={setSelectedTeamId}
            onRegisterResult={setResultMatch}
            onEdit={setEditMatch}
            onDelete={handleDelete}
          />
          <MatchSection
            title="Ιστορικό"
            matches={pastMatches}
            emptyText="Δεν έχουν παιχτεί αγώνες ακόμα."
            teamName={teamName}
            onTeamClick={setSelectedTeamId}
            onRegisterResult={setResultMatch}
            onDelete={handleDelete}
          />
        </div>
      )}

      {showMatchModal && (
        <MatchModal
          leagueId={leagueId}
          teams={teams}
          onClose={() => setShowMatchModal(false)}
          onSaved={(match) => {
            setShowMatchModal(false);
            setMatches((prev) => [...prev, match]);
          }}
        />
      )}

      {resultMatch && (
        <ResultModal
          leagueId={leagueId}
          league={league}
          match={resultMatch}
          teamName={teamName}
          onClose={() => setResultMatch(null)}
          onSaved={(updated) => {
            setResultMatch(null);
            setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
          }}
        />
      )}

      {editMatch && (
        <EditMatchModal
          leagueId={leagueId}
          match={editMatch}
          onClose={() => setEditMatch(null)}
          onSaved={(updated) => {
            setEditMatch(null);
            setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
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

//Ενα section (Προσεχείς/Ιστορικό) με τη λίστα των αγώνων του
//onEdit είναι optional - δίνεται μόνο στο section "Προσεχείς" (δεν αλλάζουμε ημερομηνία σε παιγμένο αγώνα)
function MatchSection({ title, matches, emptyText, teamName, onTeamClick, onRegisterResult, onEdit, onDelete }) {
  return (
    <div>
      <h2 className="text-slate-400 text-xs font-semibold uppercase tracking-wide mb-3">{title}</h2>

      {matches.length === 0 ? (
        <p className="text-slate-500 text-sm">{emptyText}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {matches.map((m) => (
            <div key={m.id} className="bg-brand-surface border border-zinc-800 rounded-xl p-4 shadow-md shadow-black/20">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-white font-semibold text-sm sm:text-base break-words">
                    <button
                      onClick={() => onTeamClick(m.team1Id)}
                      className="hover:text-brand-accent cursor-pointer transition-colors"
                    >
                      {teamName(m.team1Id)}
                    </button>
                    <span className="text-slate-500 mx-2">vs</span>
                    <button
                      onClick={() => onTeamClick(m.team2Id)}
                      className="hover:text-brand-accent cursor-pointer transition-colors"
                    >
                      {teamName(m.team2Id)}
                    </button>
                  </p>
                  <p className="text-slate-400 text-xs mt-1">{new Date(m.scheduledAt).toLocaleString("el-GR")}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  {m.status === "PLAYED" ? (
                    <span className="text-brand-accent font-bold text-lg">
                      {m.team1Score} - {m.team2Score}
                    </span>
                  ) : (
                    <button
                      onClick={() => onRegisterResult(m)}
                      className="flex-1 sm:flex-none text-xs font-semibold text-brand-accent border border-brand-accent/40 hover:border-brand-accent/70 rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      Καταχώρηση Αποτελέσματος
                    </button>
                  )}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => onDelete(m.id)} className="text-slate-500 hover:text-red-400 cursor-pointer p-1">
                      <Trash2 size={16} />
                    </button>
                    {onEdit && (
                      <button
                        onClick={() => onEdit(m)}
                        className="text-slate-500 hover:text-brand-accent cursor-pointer p-1"
                        title="Αλλαγή ημερομηνίας/ώρας"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

//Ωράριο αγώνων: 09:00 - 22:00, ανά τέταρτο, πάντα σε 24ωρη μορφή
const TIME_SLOTS = [];
for (let h = 9; h <= 22; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
  if (h < 22) {
    TIME_SLOTS.push(`${String(h).padStart(2, "0")}:15`);
    TIME_SLOTS.push(`${String(h).padStart(2, "0")}:30`);
    TIME_SLOTS.push(`${String(h).padStart(2, "0")}:45`);
  }
}

const todayStr = () => new Date().toISOString().split("T")[0];

function MatchModal({ leagueId, teams, onClose, onSaved }) {
  const [team1Id, setTeam1Id] = useState(teams[0]?.id || "");
  const [team2Id, setTeam2Id] = useState(teams[1]?.id || "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState(TIME_SLOTS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!team1Id || !team2Id || !date || !time) {
      setError("Συμπλήρωσε ομάδες, ημερομηνία και ώρα.");
      return;
    }
    if (team1Id === team2Id) {
      setError("Οι δύο ομάδες πρέπει να είναι διαφορετικές.");
      return;
    }
    if (date < todayStr()) {
      setError("Δεν μπορείς να επιλέξεις προηγούμενη ημερομηνία.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await apiClient.post(`/leagues/${leagueId}/matches`, {
        team1Id: Number(team1Id),
        team2Id: Number(team2Id),
        scheduledAt: new Date(`${date}T${time}`).toISOString(),
      });
      onSaved(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά τη δημιουργία αγώνα.");
    } finally {
      setSubmitting(false);
    }
  };

  if (teams.length < 2) {
    return (
      <ModalShell title="Νέος Αγώνας" onClose={onClose}>
        <div className="px-5 py-6 text-center text-slate-400 text-sm">
          Χρειάζονται τουλάχιστον 2 ομάδες στο πρωτάθλημα για να προγραμματίσεις αγώνα.
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title="Νέος Αγώνας" onClose={onClose}>
      <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-4">
        {error && <ErrorBox text={error} />}

        <Field label="Ομάδα 1">
          <select
            value={team1Id}
            onChange={(e) => setTeam1Id(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Ομάδα 2">
          <select
            value={team2Id}
            onChange={(e) => setTeam2Id(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Ημερομηνία">
            <input
              type="date"
              value={date}
              min={todayStr()}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:sepia [&::-webkit-calendar-picker-indicator]:saturate-[8] [&::-webkit-calendar-picker-indicator]:hue-rotate-[45deg] [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            />
          </Field>

          <Field label="Ώρα">
            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
            >
              {TIME_SLOTS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>

        <SubmitButton submitting={submitting} label="Προγραμματισμός Αγώνα" />
      </form>
    </ModalShell>
  );
}

//Αλλαγή ημερομηνίας/ώρας υπάρχοντος αγώνα (π.χ. αλλαγές τελευταίας στιγμής)
function EditMatchModal({ leagueId, match, onClose, onSaved }) {
  const existing = new Date(match.scheduledAt);
  const pad = (n) => String(n).padStart(2, "0");

  const [date, setDate] = useState(
    `${existing.getFullYear()}-${pad(existing.getMonth() + 1)}-${pad(existing.getDate())}`
  );
  const [time, setTime] = useState(`${pad(existing.getHours())}:${pad(existing.getMinutes())}`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !time) {
      setError("Συμπλήρωσε ημερομηνία και ώρα.");
      return;
    }
    if (date < todayStr()) {
      setError("Δεν μπορείς να επιλέξεις προηγούμενη ημερομηνία.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await apiClient.patch(`/leagues/${leagueId}/matches/${match.id}`, {
        scheduledAt: new Date(`${date}T${time}`).toISOString(),
      });
      onSaved(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά την αλλαγή ημερομηνίας/ώρας.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="Αλλαγή Ημερομηνίας/Ώρας" onClose={onClose}>
      <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-4">
        {error && <ErrorBox text={error} />}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Ημερομηνία">
            <input
              type="date"
              value={date}
              min={todayStr()}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:sepia [&::-webkit-calendar-picker-indicator]:saturate-[8] [&::-webkit-calendar-picker-indicator]:hue-rotate-[45deg] [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            />
          </Field>

          <Field label="Ώρα">
            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
            >
              {TIME_SLOTS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>

        <SubmitButton submitting={submitting} label="Αποθήκευση Αλλαγής" />
      </form>
    </ModalShell>
  );
}

function ResultModal({ leagueId, league, match, teamName, onClose, onSaved }) {
  const [team1Score, setTeam1Score] = useState("");
  const [team2Score, setTeam2Score] = useState("");
  const [goals, setGoals] = useState([]); // {playerName, teamId, goals}
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const addGoalRow = () => {
    setGoals((prev) => [...prev, { playerName: "", teamId: match.team1Id, goals: 1 }]);
  };
  const updateGoalRow = (idx, field, value) => {
    setGoals((prev) => prev.map((g, i) => (i === idx ? { ...g, [field]: value } : g)));
  };
  const removeGoalRow = (idx) => {
    setGoals((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (team1Score === "" || team2Score === "") {
      setError("Συμπλήρωσε το σκορ και για τις δύο ομάδες.");
      return;
    }
    if (league?.sportType !== "5X5" && Number(team1Score) === Number(team2Score)) {
      setError(`Δεν επιτρέπονται ισοπαλίες σε πρωτάθλημα τύπου "${league?.sportType}".`);
      return;
    }
    const cleanedGoals = goals
      .filter((g) => g.playerName.trim())
      .map((g) => ({ playerName: g.playerName.trim(), teamId: Number(g.teamId), goals: Number(g.goals) || 1 }));

    setSubmitting(true);
    setError("");
    try {
      const res = await apiClient.patch(`/leagues/${leagueId}/matches/${match.id}/result`, {
        team1Score: Number(team1Score),
        team2Score: Number(team2Score),
        goals: cleanedGoals,
      });
      onSaved(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || "Σφάλμα κατά την καταχώρηση αποτελέσματος.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="Καταχώρηση Αποτελέσματος" onClose={onClose}>
      <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
        {error && <ErrorBox text={error} />}

        <div className="grid grid-cols-2 gap-3">
          <Field label={teamName(match.team1Id)}>
            <input
              type="number"
              min="0"
              value={team1Score}
              onChange={(e) => setTeam1Score(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
            />
          </Field>
          <Field label={teamName(match.team2Id)}>
            <input
              type="number"
              min="0"
              value={team2Score}
              onChange={(e) => setTeam2Score(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-3 py-2.5 text-white text-sm outline-none transition-colors"
            />
          </Field>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide">
              Σκόρερ (προαιρετικό)
            </label>
            <button
              type="button"
              onClick={addGoalRow}
              className="text-xs font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer flex items-center gap-1"
            >
              <Plus size={14} /> Προσθήκη
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {goals.map((g, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={g.playerName}
                  onChange={(e) => updateGoalRow(idx, "playerName", e.target.value)}
                  placeholder="Όνομα παίκτη"
                  className="flex-1 bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-2.5 py-2 text-white text-xs outline-none transition-colors"
                />
                <select
                  value={g.teamId}
                  onChange={(e) => updateGoalRow(idx, "teamId", e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-2 py-2 text-white text-xs outline-none transition-colors"
                >
                  <option value={match.team1Id}>{teamName(match.team1Id)}</option>
                  <option value={match.team2Id}>{teamName(match.team2Id)}</option>
                </select>
                <input
                  type="number"
                  min="1"
                  value={g.goals}
                  onChange={(e) => updateGoalRow(idx, "goals", e.target.value)}
                  className="w-14 bg-zinc-900 border border-zinc-700 focus:border-brand-accent rounded-lg px-2 py-2 text-white text-xs outline-none transition-colors"
                />
                <button type="button" onClick={() => removeGoalRow(idx)} className="text-slate-500 hover:text-red-400 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <SubmitButton submitting={submitting} label="Καταχώρηση Αποτελέσματος" />
      </form>
    </ModalShell>
  );
}

export default MatchesTab;