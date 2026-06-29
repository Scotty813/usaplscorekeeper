import { useState } from "react";
import {
  GAME_TYPES,
  WIN_POINTS,
  evaluateSet,
  gamePoints,
  loserPoints,
  matchStandings,
} from "../lib/scoring";
import type { Achievement, Game, Match, MatchSet, Side } from "../lib/types";
import { Ball, RaceProgress } from "./ui";

export function LiveScorer({
  set,
  match,
  onRecord,
  onUndo,
}: {
  set: MatchSet;
  match: Match;
  onRecord: (game: Omit<Game, "id">) => void;
  onUndo: () => void;
}) {
  const status = evaluateSet(set);
  const cfg = GAME_TYPES[set.gameType];
  const standing = matchStandings(match);
  const rackNumber = set.games.length + 1;

  return (
    <div className="screen scorer">
      {standing.completedSets > 0 && (
        <div className="match-strip">
          <span className="ms-team">
            {match.homeTeam} <b className="side-home">{standing.homePoints}</b>
          </span>
          <span className="ms-sets">
            sets {standing.homeSetsWon}–{standing.awaySetsWon}
          </span>
          <span className="ms-team right">
            <b className="side-away">{standing.awayPoints}</b> {match.awayTeam}
          </span>
        </div>
      )}

      <div className="scoreboard">
        <PlayerPanel
          side="home"
          set={set}
          total={status.totals.home}
          onHill={status.homeOnHill}
        />
        <div className="scoreboard-mid">
          <span className="vs">VS</span>
          <span className="game-pill">{cfg.label}</span>
          <span className="rack-counter">Rack {rackNumber}</span>
        </div>
        <PlayerPanel
          side="away"
          set={set}
          total={status.totals.away}
          onHill={status.awayOnHill}
        />
      </div>

      {status.hillHill && (
        <div className="hill-banner">
          🔥 Hill–Hill · the next rack wins the set
        </div>
      )}

      <Recorder set={set} rackNumber={rackNumber} onRecord={onRecord} />

      <GameHistory set={set} onUndo={onUndo} />
    </div>
  );
}

function PlayerPanel({
  side,
  set,
  total,
  onHill,
}: {
  side: Side;
  set: MatchSet;
  total: number;
  onHill: boolean;
}) {
  const player = side === "home" ? set.home : set.away;
  const wins = set.games.filter((g) => g.winner === side).length;
  return (
    <div className={`panel side-${side}${onHill ? " on-hill" : ""}`}>
      <div className="panel-head">
        <Ball side={side} label={player.name} size={40} />
        <div className="panel-id">
          <span className="panel-name">{player.name}</span>
          {player.rating != null && (
            <span className="panel-rating">Fargo {player.rating}</span>
          )}
        </div>
      </div>

      <div className="panel-score">
        <span className="panel-total">{total}</span>
        <span className="panel-target">/ {player.raceTo}</span>
      </div>

      <RaceProgress side={side} value={total} target={player.raceTo} />

      <div className="panel-foot">
        <span className="panel-wins">
          {wins} {wins === 1 ? "rack" : "racks"}
        </span>
        {onHill ? (
          <span className="hill-pill">SET POINT</span>
        ) : (
          <span className="panel-gap">{player.raceTo - total} to go</span>
        )}
      </div>
    </div>
  );
}

function Recorder({
  set,
  rackNumber,
  onRecord,
}: {
  set: MatchSet;
  rackNumber: number;
  onRecord: (game: Omit<Game, "id">) => void;
}) {
  const cfg = GAME_TYPES[set.gameType];
  const [winner, setWinner] = useState<Side | null>(null);
  const [loserBalls, setLoserBalls] = useState(0);
  const [achievement, setAchievement] = useState<Achievement | null>(null);

  const loserSide: Side | null =
    winner === null ? null : winner === "home" ? "away" : "home";
  const loserName =
    loserSide === "home"
      ? set.home.name
      : loserSide === "away"
        ? set.away.name
        : "";

  function reset() {
    setWinner(null);
    setLoserBalls(0);
    setAchievement(null);
  }

  function confirm() {
    if (winner === null) return;
    const finalAchievement: Achievement | null =
      loserBalls === 0 && achievement === null ? "WZ" : achievement;
    onRecord({ winner, loserBalls, achievement: finalAchievement });
    reset();
  }

  const ballChips = Array.from({ length: cfg.maxLoserBalls + 1 }, (_, i) => i);
  const earnedLoserPts = loserPoints(set.gameType, loserBalls);

  return (
    <div className="recorder card">
      <div className="recorder-head">
        <h2 className="section-title">Score Rack {rackNumber}</h2>
        <span className="recorder-hint">Winner gets {WIN_POINTS} pts</span>
      </div>

      <span className="field-label center">Who won the rack?</span>
      <div className="winner-pick">
        <button
          className={`winner-btn side-home${winner === "home" ? " active" : ""}`}
          onClick={() => setWinner("home")}
        >
          <Ball side="home" label={set.home.name} size={28} />
          <span>{set.home.name}</span>
        </button>
        <button
          className={`winner-btn side-away${winner === "away" ? " active" : ""}`}
          onClick={() => setWinner("away")}
        >
          <Ball side="away" label={set.away.name} size={28} />
          <span>{set.away.name}</span>
        </button>
      </div>

      <div className={`reveal${winner ? " open" : ""}`}>
        <span className="field-label center">
          Balls {loserName || "the loser"} pocketed
          {cfg.pointsPerBall > 1 ? ` (×${cfg.pointsPerBall} pts)` : ""}
        </span>
        <div className="ball-chips">
          {ballChips.map((n) => (
            <button
              key={n}
              className={`ball-chip${loserBalls === n ? " active" : ""}`}
              onClick={() => setLoserBalls(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="ach-row">
          <span className="field-label">Bonus tag</span>
          <div className="ach-chips">
            {(["BR", "TR"] as const).map((a) => (
              <button
                key={a}
                className={`ach-chip${achievement === a ? " active" : ""}`}
                onClick={() =>
                  setAchievement((cur) => (cur === a ? null : a))
                }
                title={a === "BR" ? "Break & Run" : "Table Run"}
              >
                {a === "BR" ? "Break & Run" : "Table Run"}
              </button>
            ))}
          </div>
        </div>

        <div className="record-preview">
          {winner && (
            <span>
              Rack score:{" "}
              <b className="side-home">
                {gamePoints(set.gameType, {
                  id: "",
                  winner,
                  loserBalls,
                  achievement: null,
                }).home}
              </b>
              {" – "}
              <b className="side-away">
                {gamePoints(set.gameType, {
                  id: "",
                  winner,
                  loserBalls,
                  achievement: null,
                }).away}
              </b>
              {loserBalls === 0 && <span className="wz-tag">Win-Zip</span>}
              {earnedLoserPts > 0 && (
                <span className="muted"> · loser +{earnedLoserPts}</span>
              )}
            </span>
          )}
        </div>
      </div>

      <button className="cta" disabled={winner === null} onClick={confirm}>
        Record Rack
      </button>
    </div>
  );
}

function GameHistory({
  set,
  onUndo,
}: {
  set: MatchSet;
  onUndo: () => void;
}) {
  if (set.games.length === 0) {
    return (
      <p className="history-empty">No racks scored yet — score the first one above.</p>
    );
  }
  return (
    <div className="history">
      <div className="history-head">
        <span className="section-title">Racks</span>
        <button className="ghost-btn small" onClick={onUndo}>
          ↶ Undo last
        </button>
      </div>
      <div className="history-list">
        {set.games.map((g, i) => {
          const p = gamePoints(set.gameType, g);
          return (
            <div key={g.id} className="history-row">
              <span className="hr-num">{i + 1}</span>
              <span
                className={`hr-score ${g.winner === "home" ? "win-home" : "win-away"}`}
              >
                <b className="side-home">{p.home}</b>
                <span className="hr-dash">–</span>
                <b className="side-away">{p.away}</b>
              </span>
              {g.achievement && (
                <span className={`hr-tag tag-${g.achievement}`}>
                  {g.achievement}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
