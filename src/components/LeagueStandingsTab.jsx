import { useState } from "react";
import { ListOrdered } from "lucide-react";
import TeamStatsModal from "./TeamStatsModal";

//ΣΗΜΕΙΩΣΗ: δεν είχα το ακριβές shape του getStandings() — χρησιμοποιώ τα πιο συνηθισμένα πεδία
//με ασφαλή fallback ('-') ώστε να μη σπάει αν κάποιο πεδίο λείπει/λέγεται διαφορετικά.

function StandingsTab({ leagueId, league, teams, standings }) {
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const is5x5 = league?.sportType === "5X5";

  if (standings.length === 0) {
    return (
      <div className="bg-brand-surface border border-zinc-800 rounded-xl p-10 text-center">
        <ListOrdered size={28} className="text-brand-accent mx-auto mb-3" />
        <p className="text-slate-400 text-sm">Δεν υπάρχει ακόμα βαθμολογία.</p>
      </div>
    );
  }

  return (
    <div className="bg-brand-surface border border-zinc-800 rounded-xl ring-1 ring-brand-accent/10 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-slate-400 text-xs uppercase border-b border-zinc-800">
            <th className="text-left px-4 py-3">#</th>
            <th className="text-left px-4 py-3">Ομάδα</th>
            <th className="text-center px-3 py-3">Αγ.</th>
            <th className="text-center px-3 py-3">Ν</th>
            {is5x5 && <th className="text-center px-3 py-3">Ι</th>}
            <th className="text-center px-3 py-3">Η</th>
            {is5x5 && <th className="text-center px-3 py-3">Γκολ</th>}
            {is5x5 && <th className="text-center px-3 py-3">Δφ</th>}
            <th className="text-center px-4 py-3">Βαθμοί</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, idx) => (
            <tr key={s.teamId || s.id || idx} className="border-b border-zinc-800/60 last:border-0">
              <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
              <td className="px-4 py-3">
                <button
                  onClick={() => setSelectedTeamId(s.teamId)}
                  className="text-white font-semibold hover:text-brand-accent cursor-pointer transition-colors"
                >
                  {s.teamName || s.name || "-"}
                </button>
              </td>
              <td className="px-3 py-3 text-center text-slate-300">{s.played ?? "-"}</td>
              <td className="px-3 py-3 text-center text-slate-300">{s.wins ?? "-"}</td>
              {is5x5 && <td className="px-3 py-3 text-center text-slate-300">{s.draws ?? "-"}</td>}
              <td className="px-3 py-3 text-center text-slate-300">{s.losses ?? "-"}</td>
              {is5x5 && (
                <td className="px-3 py-3 text-center text-slate-300">
                  {s.goalsFor ?? "-"}-{s.goalsAgainst ?? "-"}
                </td>
              )}
              {is5x5 && <td className="px-3 py-3 text-center text-slate-300">{s.goalDifference ?? "-"}</td>}
              <td className="px-4 py-3 text-center text-brand-accent font-bold">{s.points ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>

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

export default StandingsTab;
