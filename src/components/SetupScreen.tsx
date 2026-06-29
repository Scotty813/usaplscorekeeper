import { useEffect, useState } from "react";
import {
  calculateRace,
  isValidRating,
  type MatchLength,
} from "../lib/fargo";
import { GAME_TYPES, GAME_TYPE_ORDER, matchStandings } from "../lib/scoring";
import type { GameType, Match, Player } from "../lib/types";

export interface SetupConfig {
  gameType: GameType;
  homeTeam: string;
  awayTeam: string;
  home: Player;
  away: Player;
}

function toPlayer(name: string, rating: string, raceTo: string): Player {
  return {
    name: name.trim(),
    rating: rating.trim() === "" ? null : Number(rating),
    raceTo: Number(raceTo),
  };
}

/** 8-ball plays faster, so it conventionally uses shorter races. */
function defaultLength(gt: GameType): MatchLength {
  return gt === "8ball" || gt === "fastrack8" ? "short" : "long";
}

export function SetupScreen({
  match,
  onStart,
}: {
  match: Match;
  onStart: (config: SetupConfig) => void;
}) {
  const firstSet = match.sets.length === 0;
  const standing = matchStandings(match);

  const [gameType, setGameType] = useState<GameType>(
    match.sets[match.sets.length - 1]?.gameType ?? "8ball"
  );
  const [length, setLength] = useState<MatchLength>(() =>
    defaultLength(match.sets[match.sets.length - 1]?.gameType ?? "8ball")
  );
  const [homeTeam, setHomeTeam] = useState(match.homeTeam);
  const [awayTeam, setAwayTeam] = useState(match.awayTeam);

  const [hName, setHName] = useState("");
  const [hRating, setHRating] = useState("");
  const [hRace, setHRace] = useState("");
  const [hRaceTouched, setHRaceTouched] = useState(false);
  const [aName, setAName] = useState("");
  const [aRating, setARating] = useState("");
  const [aRace, setARace] = useState("");
  const [aRaceTouched, setARaceTouched] = useState(false);

  const r1 = Number(hRating);
  const r2 = Number(aRating);
  const ratingsValid =
    hRating !== "" && aRating !== "" && isValidRating(r1) && isValidRating(r2);
  const calc = ratingsValid ? calculateRace(length, r1, r2) : null;

  // Auto-fill each race-to from the Fargo calc unless the user overrode it.
  useEffect(() => {
    if (!ratingsValid) return;
    const c = calculateRace(length, r1, r2);
    if (!hRaceTouched) setHRace(String(c.raceToOne));
    if (!aRaceTouched) setARace(String(c.raceToTwo));
  }, [ratingsValid, r1, r2, length, hRaceTouched, aRaceTouched]);

  const valid =
    hName.trim() !== "" &&
    aName.trim() !== "" &&
    Number(hRace) > 0 &&
    Number(aRace) > 0;

  function submit() {
    if (!valid) return;
    onStart({
      gameType,
      homeTeam: homeTeam.trim() || "Home",
      awayTeam: awayTeam.trim() || "Away",
      home: toPlayer(hName, hRating, hRace),
      away: toPlayer(aName, aRating, aRace),
    });
  }

  return (
    <div className="screen setup">
      {!firstSet && (
        <div className="match-banner card">
          <div className="match-banner-side">
            <span className="mb-name">{match.homeTeam}</span>
            <span className="mb-points side-home">{standing.homePoints}</span>
          </div>
          <div className="match-banner-mid">
            <span className="mb-sets">
              {standing.homeSetsWon}–{standing.awaySetsWon}
            </span>
            <span className="mb-label">sets · set {match.sets.length + 1}</span>
          </div>
          <div className="match-banner-side right">
            <span className="mb-name">{match.awayTeam}</span>
            <span className="mb-points side-away">{standing.awayPoints}</span>
          </div>
        </div>
      )}

      <section className="card">
        <h2 className="section-title">Game</h2>
        <div className="seg seg-grid">
          {GAME_TYPE_ORDER.map((gt) => (
            <button
              key={gt}
              className={`seg-btn${gameType === gt ? " active" : ""}`}
              onClick={() => setGameType(gt)}
            >
              {GAME_TYPES[gt].label}
            </button>
          ))}
        </div>
      </section>

      {firstSet && (
        <section className="card">
          <h2 className="section-title">Teams</h2>
          <div className="field-row">
            <label className="field">
              <span className="field-label side-home">Home team</span>
              <input
                value={homeTeam}
                onChange={(e) => setHomeTeam(e.target.value)}
                placeholder="Home"
              />
            </label>
            <label className="field">
              <span className="field-label side-away">Away team</span>
              <input
                value={awayTeam}
                onChange={(e) => setAwayTeam(e.target.value)}
                placeholder="Away"
              />
            </label>
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="section-title">Players &amp; races</h2>
          <div className="seg seg-inline">
            <button
              className={`seg-btn tiny${length === "long" ? " active" : ""}`}
              onClick={() => setLength("long")}
            >
              Longer
            </button>
            <button
              className={`seg-btn tiny${length === "short" ? " active" : ""}`}
              onClick={() => setLength("short")}
            >
              Shorter
            </button>
          </div>
        </div>
        <p className="hint">
          Enter each player&apos;s FargoRate rating and the race-to numbers fill
          in automatically. No rating? Just type the race from your scoresheet.
        </p>

        <PlayerForm
          side="home"
          teamLabel={firstSet ? homeTeam || "Home" : match.homeTeam}
          name={hName}
          rating={hRating}
          race={hRace}
          autoFilled={ratingsValid && !hRaceTouched}
          winPct={calc?.oneWinPct}
          onName={setHName}
          onRating={(v) => setHRating(v)}
          onRace={(v) => {
            setHRaceTouched(true);
            setHRace(v);
          }}
          onUseFargo={
            ratingsValid && hRaceTouched
              ? () => setHRaceTouched(false)
              : undefined
          }
        />
        <PlayerForm
          side="away"
          teamLabel={firstSet ? awayTeam || "Away" : match.awayTeam}
          name={aName}
          rating={aRating}
          race={aRace}
          autoFilled={ratingsValid && !aRaceTouched}
          winPct={calc?.twoWinPct}
          onName={setAName}
          onRating={(v) => setARating(v)}
          onRace={(v) => {
            setARaceTouched(true);
            setARace(v);
          }}
          onUseFargo={
            ratingsValid && aRaceTouched
              ? () => setARaceTouched(false)
              : undefined
          }
        />
      </section>

      <button className="cta" disabled={!valid} onClick={submit}>
        Start Set →
      </button>
    </div>
  );
}

function PlayerForm({
  side,
  teamLabel,
  name,
  rating,
  race,
  autoFilled,
  winPct,
  onName,
  onRating,
  onRace,
  onUseFargo,
}: {
  side: "home" | "away";
  teamLabel: string;
  name: string;
  rating: string;
  race: string;
  autoFilled: boolean;
  winPct?: number;
  onName: (v: string) => void;
  onRating: (v: string) => void;
  onRace: (v: string) => void;
  onUseFargo?: () => void;
}) {
  return (
    <div className={`player-form side-${side}`}>
      <div className="player-form-head">
        <span className={`pip side-${side}`} />
        <span className="player-form-team">{teamLabel}</span>
        {winPct != null && (
          <span className="winpct">{Math.round(winPct * 100)}% / game</span>
        )}
      </div>
      <label className="field">
        <span className="field-label">Player name</span>
        <input
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder="Full name"
          autoComplete="off"
        />
      </label>
      <div className="field-row">
        <label className="field">
          <span className="field-label">Fargo rating</span>
          <input
            value={rating}
            onChange={(e) => onRating(e.target.value.replace(/[^0-9]/g, ""))}
            inputMode="numeric"
            placeholder="e.g. 450"
          />
        </label>
        <label className="field">
          <span className="field-label race-label">
            Race to
            {autoFilled && <span className="auto-badge">AUTO</span>}
            {onUseFargo && (
              <button type="button" className="use-fargo" onClick={onUseFargo}>
                use Fargo
              </button>
            )}
          </span>
          <input
            value={race}
            onChange={(e) => onRace(e.target.value.replace(/[^0-9]/g, ""))}
            inputMode="numeric"
            placeholder="e.g. 45"
            className={autoFilled ? "is-auto" : ""}
          />
        </label>
      </div>
    </div>
  );
}
