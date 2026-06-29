import { GAME_TYPES, setResults } from "../lib/scoring";
import type { SideResult as SR } from "../lib/scoring";
import type { MatchSet } from "../lib/types";
import { Ball, Stat } from "./ui";

export function SetComplete({
  set,
  onNextSet,
  onReopen,
  onEndMatch,
}: {
  set: MatchSet;
  onNextSet: () => void;
  onReopen: () => void;
  onEndMatch: () => void;
}) {
  const res = setResults(set);
  if (!res) return null;
  const cfg = GAME_TYPES[set.gameType];
  const winnerRes = res.winner === "home" ? res.home : res.away;
  const loserRes = res.winner === "home" ? res.away : res.home;

  return (
    <div className="screen complete">
      <div className="trophy" aria-hidden>
        🏆
      </div>
      <p className="complete-kicker">{cfg.label} · Set Complete</p>
      <h2 className="complete-winner">
        <Ball side={winnerRes.side} label={winnerRes.player.name} size={34} />
        {winnerRes.player.name} wins
      </h2>

      <div className="final-score card">
        <ScoreSide res={res.home} />
        <div className="final-mid">
          <span className="final-dash">–</span>
          <span className="final-sub">final</span>
        </div>
        <ScoreSide res={res.away} alignRight />
      </div>

      <div className="breakdown">
        <PlayerBreakdown res={winnerRes} loser={loserRes} />
        <PlayerBreakdown res={loserRes} loser={winnerRes} />
      </div>

      <div className="complete-actions">
        <button className="cta" onClick={onNextSet}>
          Next Set →
        </button>
        <div className="complete-actions-row">
          <button className="ghost-btn" onClick={onReopen}>
            ↶ Reopen set
          </button>
          <button className="ghost-btn" onClick={onEndMatch}>
            Match summary
          </button>
        </div>
      </div>
    </div>
  );
}

function ScoreSide({ res, alignRight }: { res: SR; alignRight?: boolean }) {
  return (
    <div className={`final-side side-${res.side}${alignRight ? " right" : ""}`}>
      <span className="final-name">{res.player.name}</span>
      <span className={`final-num side-${res.side}`}>{res.points}</span>
      <span className="final-meta">
        {res.gamesWon} {res.gamesWon === 1 ? "rack" : "racks"} · race {res.player.raceTo}
      </span>
    </div>
  );
}

function PlayerBreakdown({ res, loser }: { res: SR; loser: SR }) {
  return (
    <div className={`bd-card card side-${res.side}`}>
      <div className="bd-head">
        <Ball side={res.side} label={res.player.name} size={30} />
        <div className="bd-id">
          <span className="bd-name">{res.player.name}</span>
          <span className={`bd-result ${res.isWinner ? "won" : "lost"}`}>
            {res.isWinner ? "Set winner" : "Set loss"}
          </span>
        </div>
      </div>
      <div className="bd-stats">
        {res.isWinner ? (
          <>
            <Stat label="Win bonus" value="100" />
            <Stat
              label={`MoV (held ${loser.player.name.split(" ")[0]} ${marginOf(loser)} under)`}
              value={`+${res.marginPoints}`}
            />
            <Stat label="Team points" value={res.teamPoints} accent />
            <Stat label="MVP points" value={res.mvpPoints} accent />
          </>
        ) : (
          <>
            <Stat label="Points scored" value={res.points} />
            <Stat label="Team points" value={res.teamPoints} accent />
            <Stat label="MVP points" value={res.mvpPoints} accent />
          </>
        )}
      </div>
    </div>
  );
}

/** How far below race-to the loser was held (the margin used for MoV). */
function marginOf(loser: SR): number {
  return Math.max(0, loser.player.raceTo - loser.points);
}
