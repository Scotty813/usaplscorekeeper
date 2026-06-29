import { GAME_TYPES, matchStandings, setResults } from "../lib/scoring";
import type { Match } from "../lib/types";

export function MatchSummary({
  match,
  onNewSet,
  onNewMatch,
}: {
  match: Match;
  onNewSet: () => void;
  onNewMatch: () => void;
}) {
  const standing = matchStandings(match);
  const completed = match.sets.filter((s) => s.completedAt !== null);
  const homeAhead = standing.homePoints >= standing.awayPoints;
  const leader = homeAhead ? match.homeTeam : match.awayTeam;

  return (
    <div className="screen summary">
      <p className="complete-kicker">Match Summary</p>

      <div className="summary-score card">
        <div className="ss-side side-home">
          <span className="ss-team">{match.homeTeam}</span>
          <span className="ss-points side-home">{standing.homePoints}</span>
          <span className="ss-sets">{standing.homeSetsWon} sets</span>
        </div>
        <div className="ss-mid">
          <span className="ss-dash">–</span>
          {completed.length > 0 && (
            <span className="ss-leader">{leader} leads</span>
          )}
        </div>
        <div className="ss-side side-away right">
          <span className="ss-team">{match.awayTeam}</span>
          <span className="ss-points side-away">{standing.awayPoints}</span>
          <span className="ss-sets">{standing.awaySetsWon} sets</span>
        </div>
      </div>

      <div className="set-list">
        {completed.length === 0 && (
          <p className="history-empty">No completed sets yet.</p>
        )}
        {completed.map((set, i) => {
          const res = setResults(set)!;
          const cfg = GAME_TYPES[set.gameType];
          return (
            <div key={set.id} className="set-row card">
              <span className="sr-index">Set {i + 1}</span>
              <div className="sr-main">
                <div className="sr-line">
                  <span
                    className={`sr-player${res.winner === "home" ? " win" : ""}`}
                  >
                    {set.home.name}
                  </span>
                  <span className="sr-score side-home">{res.home.points}</span>
                </div>
                <div className="sr-line">
                  <span
                    className={`sr-player${res.winner === "away" ? " win" : ""}`}
                  >
                    {set.away.name}
                  </span>
                  <span className="sr-score side-away">{res.away.points}</span>
                </div>
              </div>
              <div className="sr-meta">
                <span className="sr-game">{cfg.short}</span>
                <span className="sr-team-pts">
                  +{res.home.teamPoints}/{res.away.teamPoints}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="complete-actions">
        <button className="cta" onClick={onNewSet}>
          + Add Another Set
        </button>
        <button className="ghost-btn danger" onClick={onNewMatch}>
          Start a New Match
        </button>
      </div>
    </div>
  );
}
