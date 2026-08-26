import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChevronLeft, Users, Swords, ListOrdered, Target, Trophy } from "lucide-react";
import apiClient from "../api/client";
import logo from "../assets/elev8-logo.png";
import TeamsTab from "../components/LeagueTeamsTab";
import MatchesTab from "../components/LeagueMatchesTab";
import StandingsTab from "../components/LeagueStandingsTab";
import ScorersTab from "../components/LeagueScorersTab";

const HERO_IMAGE =
  "https://static.wixstatic.com/media/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg/v1/fill/w_1897,h_867,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/821c26_95631a6c5cc14619b569d54f2e342317~mv2.jpg";

const ALL_TABS = [
  { key: "teams", label: "Ομάδες", icon: Users },
  { key: "matches", label: "Αγώνες", icon: Swords },
  { key: "standings", label: "Βαθμολογία", icon: ListOrdered },
  { key: "scorers", label: "Σκόρερ", icon: Target, only5x5: true },
];

function LeagueManagePage() {
  const { id } = useParams();
  const leagueId = id;

  const [league, setLeague] = useState(null);
  const [activeTab, setActiveTab] = useState("teams");
  const [error, setError] = useState("");

  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [scorers, setScorers] = useState([]);
  const [loadingTab, setLoadingTab] = useState(true);

  //Φερνει τα βασικα στοιχεια του πρωταθληματος (δημοσιο endpoint)
  useEffect(() => {
    apiClient
      .get(`/leagues/${leagueId}`)
      .then((res) => setLeague(res.data))
      .catch(() => setError("Δεν βρέθηκε το πρωτάθλημα."));
  }, [leagueId]);

  //Φορτωνει τα δεδομενα του ενεργου tab
  useEffect(() => {
    setLoadingTab(true);
    setError("");
    let request;
    if (activeTab === "teams") request = apiClient.get(`/leagues/${leagueId}/teams`).then((r) => setTeams(r.data));
    if (activeTab === "matches") request = apiClient.get(`/leagues/${leagueId}/matches`).then((r) => setMatches(r.data));
    if (activeTab === "standings") request = apiClient.get(`/leagues/${leagueId}/standings`).then((r) => setStandings(r.data));
    if (activeTab === "scorers") request = apiClient.get(`/leagues/${leagueId}/top-scorers`).then((r) => setScorers(r.data));

    request
      .catch(() => setError("Σφάλμα κατά την ανάκτηση δεδομένων."))
      .finally(() => setLoadingTab(false));
  }, [activeTab, leagueId]);

  //Χρησιμη λιστα ομαδων ενεργων (για dropdowns σε matches, ακομα κι αν το tab teams δεν εχει φορτωθει)
  useEffect(() => {
    apiClient.get(`/leagues/${leagueId}/teams`).then((r) => setTeams(r.data)).catch(() => {});
  }, [leagueId]);

  const teamName = (teamId) => teams.find((t) => t.id === teamId)?.name || `Ομάδα #${teamId}`;

  //Το tab Σκόρερ εμφανίζεται μόνο σε πρωταθλήματα τύπου 5x5 (στο Padel/Τένις δεν καταγράφονται σκόρερ)
  const visibleTabs = ALL_TABS.filter((t) => !t.only5x5 || league?.sportType === "5X5");

  //Αν το ενεργό tab είναι scorers αλλά το πρωτάθλημα δεν είναι 5x5 (π.χ. μόλις φορτώθηκε), γύρνα σε teams
  useEffect(() => {
    if (league && activeTab === "scorers" && league.sportType !== "5X5") {
      setActiveTab("teams");
    }
  }, [league, activeTab]);

  return (
    <div className="min-h-screen bg-brand-bg">
      
        {/* Hero band, ίδιο στυλ με το dashboard/my-leagues */}
        <div className="relative h-50 sm:h-72 md:h-80 w-full overflow-hidden">
          <img src={HERO_IMAGE} alt="" className="absolute inset-0 w-full h-full object-cover" />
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
                to="/my-leagues"
                className="flex items-center gap-1 text-xs sm:text-sm text-white/70 hover:text-brand-accent transition-colors bg-black/20 backdrop-blur-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full whitespace-nowrap"
              >
                <ChevronLeft size={14} />
                Πίσω
              </Link>
            </div>

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <h1 className="text-3xl sm:text-4xl font-bold text-white">{league?.name || "..."}</h1>
                {league?.sportType && (
                  <span className="text-brand-accent text-base sm:sm font-semibold uppercase tracking-wide">{league.sportType}</span>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Content container με padding ώστε να μην κολλάνε τα στοιχεία στις άκρες */}
      <div className="relative z-10 px-4 sm:px-6 md:px-8">
        {/* Tabs */}
        <div className="flex gap-5 justify-center border-b border-zinc-800 mt-6 mb-5 overflow-x-auto">
          {visibleTabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold whitespace-nowrap border-b-2 cursor-pointer transition-colors ${
                activeTab === t.key
                  ? "border-brand-accent text-brand-accent"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              <t.icon size={20} />
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {loadingTab ? (
          <p className="text-slate-400 text-sm">Φόρτωση...</p>
        ) : (
          <>
            {activeTab === "teams" && (
              <TeamsTab leagueId={leagueId} league={league} teams={teams} setTeams={setTeams} setError={setError} />
            )}

            {activeTab === "matches" && (
              <MatchesTab
                leagueId={leagueId}
                league={league}
                teams={teams}
                matches={matches}
                setMatches={setMatches}
                teamName={teamName}
                setError={setError}
              />
            )}

            {activeTab === "standings" && (
              <StandingsTab leagueId={leagueId} league={league} teams={teams} standings={standings} />
            )}

            {activeTab === "scorers" && <ScorersTab scorers={scorers} />}
          </>
        )}
      </div>
    </div>
  );
}

export default LeagueManagePage;
