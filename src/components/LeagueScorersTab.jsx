import { Target } from "lucide-react";

//ΣΗΜΕΙΩΣΗ: αντίστοιχη υπόθεση για το shape του getTopScorers()

function ScorersTab({ scorers }) {
  if (scorers.length === 0) {
    return (
      <div className="bg-brand-surface border border-zinc-800 rounded-xl p-10 text-center">
        <Target size={28} className="text-brand-accent mx-auto mb-3" />
        <p className="text-slate-400 text-sm">Δεν υπάρχουν ακόμα σκόρερ.</p>
      </div>
    );
  }

  return (
    <div className="bg-brand-surface border border-zinc-800 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-slate-400 text-xs uppercase border-b border-zinc-800">
            <th className="text-left px-4 py-3">#</th>
            <th className="text-left px-4 py-3">Παίκτης</th>
            <th className="text-left px-4 py-3">Ομάδα</th>
            <th className="text-center px-4 py-3">Γκολ</th>
          </tr>
        </thead>
        <tbody>
          {scorers.map((s, idx) => (
            <tr key={idx} className="border-b border-zinc-800/60 last:border-0">
              <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
              <td className="px-4 py-3 text-white font-semibold">{s.playerName || "-"}</td>
              <td className="px-4 py-3 text-slate-300">{s.teamName || "-"}</td>
              <td className="px-4 py-3 text-center text-brand-accent font-bold">{s.totalGoals ?? s.goals ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ScorersTab;
