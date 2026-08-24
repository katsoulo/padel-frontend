import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, ChevronRight } from "lucide-react";
import apiClient from "../api/client";
import ModalShell from "./ModalShell";

//Modal με Ν-Η της ομάδας + καπετάνιοι/παίκτες (+ σκόρερ αν είναι 5x5)
//Αυτοτελές: φέρνει μόνο του standings/captains/scorers, ώστε να καλείται από οπουδήποτε (Teams tab, Standings tab)
function TeamStatsModal({ leagueId, league, team, onClose }) {
  const navigate = useNavigate();
  const is5x5 = league?.sportType === "5X5";

  const [standingsRow, setStandingsRow] = useState(null);
  const [captains, setCaptains] = useState([]);
  const [scorers, setScorers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const captainIds = [team?.captain1Id, team?.captain2Id].filter(Boolean);

    const fetchStandings = apiClient
      .get(`/leagues/${leagueId}/standings`)
      .then((r) => r.data.find((s) => s.teamId === team?.id) || null)
      .catch(() => null);

    const fetchCaptains = captainIds.length
      ? Promise.all(captainIds.map((id) => apiClient.get(`/users/${id}`).then((r) => r.data).catch(() => null)))
      : Promise.resolve([]);

    const fetchScorers = is5x5
      ? apiClient.get(`/leagues/${leagueId}/top-scorers`).then((r) => r.data).catch(() => [])
      : Promise.resolve([]);

    Promise.all([fetchStandings, fetchCaptains, fetchScorers]).then(([row, captainUsers, allScorers]) => {
      setStandingsRow(row);
      setCaptains(captainUsers.filter(Boolean));
      setScorers(allScorers.filter((sc) => sc.teamName === team?.name));
      setLoading(false);
    });
  }, [leagueId, is5x5, team]);

  //Στα 5x5 δείχνουμε αποκλειστικά "Καπετάνιοι"· σε Padel/Τένις δείχνουμε "Παίκτες"
  const captainsLabel = is5x5 ? "Καπετάνιοι" : "Παίκτες";

  return (
    <ModalShell title={team?.name || "Ομάδα"} onClose={onClose}>
      <div className="px-5 py-4 flex flex-col gap-4">
        {/* Ν-Η στατιστικά */}
        <div className="flex gap-3">
          <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg py-2.5 text-center">
            <p className="text-slate-400 text-[10px] uppercase font-semibold">Νίκες</p>
            <p className="text-white font-bold text-lg">{standingsRow?.wins ?? "-"}</p>
          </div>
          <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg py-2.5 text-center">
            <p className="text-slate-400 text-[10px] uppercase font-semibold">Ήττες</p>
            <p className="text-white font-bold text-lg">{standingsRow?.losses ?? "-"}</p>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-400 text-sm">Φόρτωση...</p>
        ) : (
          <>
            {/* Καπετάνιοι (5x5) / Παίκτες (Padel, Τένις) */}
            <div>
              <p className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">
                <Users size={13} /> {captainsLabel}
              </p>
              {captains.length === 0 ? (
                <p className="text-slate-500 text-sm">Δεν έχουν οριστεί {captainsLabel.toLowerCase()}.</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {captains.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { onClose(); navigate(`/players/${c.id}`); }}
                      className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-brand-accent/60 rounded-lg px-3 py-2 text-white text-sm cursor-pointer transition-colors text-left"
                    >
                      {c.fullName}
                      <ChevronRight size={15} className="text-slate-500" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Σκόρερ - μόνο σε 5x5 */}
            {is5x5 && (
              <div>
                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide mb-2">Σκόρερ Ομάδας</p>
                {scorers.length === 0 ? (
                  <p className="text-slate-500 text-sm">Δεν υπάρχουν ακόμα γκολ.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {scorers.map((sc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="text-white">{sc.playerName}</span>
                        <span className="text-brand-accent font-bold">{sc.totalGoals ?? sc.goals}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
}

export default TeamStatsModal;
