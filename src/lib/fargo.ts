// FargoRate-based race-to calculator.
//
// Ported faithfully from the official USAPL "Race To" calculator
// (https://usaplraceto.azurewebsites.net) so the app produces the same
// race-to numbers a League Manager would get from FargoRate.
//
// The model:
//   - Per-game win probability from the rating gap: 1 - 1/(1 + 2^(Δ/100)).
//     (A 100-point gap => 2:1 game-win ratio => 66.7%.)
//   - Average points per game blends a 14-point win with the loser's expected
//     ball points, which scale down against a stronger winner:
//     loserPts ≈ 7.4 - 0.0062 * winnerRating.
//   - Projected games in the set: gp = 0.018 * avgRating - 1.4.
//   - race-to = avgPointsPerGame * gp * dampFactor, then clamped & rounded.

export type MatchLength = "long" | "short";

/** Damp factor selected by the "Longer Race" / "Shorter Race" options. */
const DAMP: Record<MatchLength, number> = { long: 1.0, short: 0.75 };

/** FargoRate's valid single-player rating range. */
export const MIN_RATING = -90;
export const MAX_RATING = 930;

export interface RaceResult {
  /** Race-to point target for player one (home). */
  raceToOne: number;
  /** Race-to point target for player two (away). */
  raceToTwo: number;
  /** Player one's probability of winning any single game (0..1). */
  oneWinPct: number;
  /** Player two's probability of winning any single game (0..1). */
  twoWinPct: number;
}

/** Probability the *first* player wins a single game, from the rating delta. */
export function gameWinProbability(delta: number): number {
  return 1 - 1 / (1 + Math.pow(2, delta / 100));
}

export function isValidRating(r: number): boolean {
  return Number.isFinite(r) && r >= MIN_RATING && r <= MAX_RATING;
}

/**
 * Round half to even at the units place — matches the official calculator's
 * `rhte(1)` banker's rounding.
 */
function roundHalfToEven(n: number): number {
  const floor = Math.floor(n);
  const frac = n - floor;
  if (frac < 0.5) return floor;
  if (frac > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
}

/** Clamp the high/low races into the league's allowed band, as the tool does. */
function normalizeRace(
  p1RaceTo: number,
  p2RaceTo: number,
  isShort: boolean
): { p1RaceTo: number; p2RaceTo: number } {
  const highClamp = 99.0;
  const lowClamp = isShort ? 24.0 : 28.0;

  const p1IsHigh = p1RaceTo >= p2RaceTo;
  const highRace = Math.max(p1RaceTo, p2RaceTo);
  const lowRace = Math.min(p1RaceTo, p2RaceTo);

  const highRaceClamped0 = highRace > highClamp ? highClamp : highRace;
  let lowRaceClamped =
    highRace > highClamp
      ? lowRace - lowRace * ((highRace - highClamp) / highRace)
      : lowRace;

  let highRaceClamped = Math.min(
    lowRace < lowClamp
      ? highRaceClamped0 +
          highRaceClamped0 * ((lowClamp - lowRace) / lowRaceClamped)
      : highRaceClamped0,
    highClamp
  );

  lowRaceClamped = Math.max(
    lowRaceClamped < lowClamp ? lowClamp : lowRaceClamped,
    lowClamp
  );

  return {
    p1RaceTo: p1IsHigh ? highRaceClamped : lowRaceClamped,
    p2RaceTo: p1IsHigh ? lowRaceClamped : highRaceClamped,
  };
}

/**
 * Compute fair race-to targets for two players from their Fargo ratings.
 * `length` selects the longer (damp 1.0) or shorter (damp 0.75) race.
 */
export function calculateRace(
  length: MatchLength,
  ratingOne: number,
  ratingTwo: number
): RaceResult {
  const p1Rating = Math.trunc(ratingOne);
  const p2Rating = Math.trunc(ratingTwo);

  const gp = 0.018 * ((p1Rating + p2Rating) / 2) - 1.4;
  const delta = p1Rating - p2Rating;

  const oneWinPct = gameWinProbability(delta);
  const twoWinPct = 1 - oneWinPct;

  const p1AvgPts = oneWinPct * 14.0 + twoWinPct * (7.4 - 0.0062 * p2Rating);
  const p2AvgPts = twoWinPct * 14.0 + oneWinPct * (7.4 - 0.0062 * p1Rating);

  const damp = DAMP[length];
  const norm = normalizeRace(
    p1AvgPts * gp * damp,
    p2AvgPts * gp * damp,
    damp === 0.75
  );

  return {
    raceToOne: roundHalfToEven(norm.p1RaceTo),
    raceToTwo: roundHalfToEven(norm.p2RaceTo),
    oneWinPct,
    twoWinPct,
  };
}
