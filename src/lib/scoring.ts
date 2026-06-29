// Pure USAPL scoring logic. No React, no DOM — fully unit-testable.
//
// Rules implemented from the official USAPL Handbook (CueSports International):
//   - Winner of every game earns a flat 14 points.
//   - Loser earns points for balls pocketed (game-type dependent).
//   - A set is a race to a personalized "race-to" number.
//   - "On the hill": when both players are within 14 points of their race-to at
//     the start of a game, that game's winner wins the set.
//   - Team points: winner = 100 + (margin of victory * 2); loser = points scored.
//   - MVP points: winner = 100 (play) + 100 (win) + MoV; loser = 100 + points.

import type { Game, GameType, Match, MatchSet, Player, Side } from "./types";

/** Points a winner always receives for taking a rack. */
export const WIN_POINTS = 14;

export interface GameTypeConfig {
  label: string;
  short: string;
  /** Max object balls the loser can pocket toward points. */
  maxLoserBalls: number;
  /** Points awarded per ball the loser pockets. */
  pointsPerBall: number;
  /** The game-winning ball number (for flavor / display). */
  winningBall: number;
}

export const GAME_TYPES: Record<GameType, GameTypeConfig> = {
  "8ball": {
    label: "8-Ball",
    short: "8",
    maxLoserBalls: 7,
    pointsPerBall: 1,
    winningBall: 8,
  },
  fastrack8: {
    label: "FastRack 8-Ball",
    short: "FR8",
    maxLoserBalls: 4,
    pointsPerBall: 2,
    winningBall: 8,
  },
  "9ball": {
    label: "9-Ball",
    short: "9",
    maxLoserBalls: 8,
    pointsPerBall: 1,
    winningBall: 9,
  },
  "10ball": {
    label: "10-Ball",
    short: "10",
    maxLoserBalls: 9,
    pointsPerBall: 1,
    winningBall: 10,
  },
};

export const GAME_TYPE_ORDER: GameType[] = ["8ball", "9ball", "10ball", "fastrack8"];

/** Points the loser earns for the balls they pocketed in a single game. */
export function loserPoints(gameType: GameType, loserBalls: number): number {
  const cfg = GAME_TYPES[gameType];
  const balls = clamp(loserBalls, 0, cfg.maxLoserBalls);
  return balls * cfg.pointsPerBall;
}

/** Points each side earned in one game. */
export function gamePoints(
  gameType: GameType,
  game: Game
): { home: number; away: number } {
  const lp = loserPoints(gameType, game.loserBalls);
  return game.winner === "home"
    ? { home: WIN_POINTS, away: lp }
    : { home: lp, away: WIN_POINTS };
}

/** Running point totals for a set, given its games so far. */
export function setTotals(set: MatchSet): { home: number; away: number } {
  return set.games.reduce(
    (acc, g) => {
      const p = gamePoints(set.gameType, g);
      acc.home += p.home;
      acc.away += p.away;
      return acc;
    },
    { home: 0, away: 0 }
  );
}

/** Count of games each side has won. */
export function gameWins(set: MatchSet): { home: number; away: number } {
  return set.games.reduce(
    (acc, g) => {
      acc[g.winner] += 1;
      return acc;
    },
    { home: 0, away: 0 }
  );
}

/**
 * A player is "on the hill" when winning the next game would reach their
 * race-to number (i.e. they are within WIN_POINTS of the target).
 */
export function isOnHill(total: number, player: Player): boolean {
  return total < player.raceTo && player.raceTo - total <= WIN_POINTS;
}

export interface SetStatus {
  totals: { home: number; away: number };
  /** Set winner once decided, else null. */
  winner: Side | null;
  homeOnHill: boolean;
  awayOnHill: boolean;
  /** True when the next game decides the set (both within reach). */
  hillHill: boolean;
}

/**
 * Evaluate the current state of a set. The decisive rule: after a game, if the
 * game's winner has reached their race-to they take the set; otherwise if the
 * loser reached their race-to on accumulated ball points, the loser takes it.
 * When both reach in the same game, the game winner wins (on-the-hill rule).
 */
export function evaluateSet(set: MatchSet): SetStatus {
  const totals = setTotals(set);
  const homeOnHill = isOnHill(totals.home, set.home);
  const awayOnHill = isOnHill(totals.away, set.away);

  let winner: Side | null = null;
  const lastGame = set.games[set.games.length - 1];
  if (lastGame) {
    const homeReached = totals.home >= set.home.raceTo;
    const awayReached = totals.away >= set.away.raceTo;
    if (homeReached || awayReached) {
      if (homeReached && awayReached) {
        // Both crossed in the same game — the game's winner takes the set.
        winner = lastGame.winner;
      } else {
        winner = homeReached ? "home" : "away";
      }
    }
  }

  return {
    totals,
    winner,
    homeOnHill,
    awayOnHill,
    hillHill: homeOnHill && awayOnHill,
  };
}

export interface SideResult {
  side: Side;
  player: Player;
  points: number;
  isWinner: boolean;
  /** Games won by this side. */
  gamesWon: number;
  /** Margin of victory points (winner only): max(0, opp gap below race-to) * 2. */
  marginPoints: number;
  /** Total points this side contributes to the TEAM total. */
  teamPoints: number;
  /** Individual MVP points for this side. */
  mvpPoints: number;
}

/** Final, per-side results once a set is complete. */
export function setResults(set: MatchSet): {
  winner: Side;
  home: SideResult;
  away: SideResult;
} | null {
  const status = evaluateSet(set);
  if (!status.winner) return null;

  const winner = status.winner;
  const wins = gameWins(set);

  const build = (side: Side): SideResult => {
    const isWinner = side === winner;
    const player = side === "home" ? set.home : set.away;
    const opponent = side === "home" ? set.away : set.home;
    const points = side === "home" ? status.totals.home : status.totals.away;
    const oppPoints = side === "home" ? status.totals.away : status.totals.home;

    // Margin of victory: how far the loser was held under their race-to.
    const margin = Math.max(0, opponent.raceTo - oppPoints);
    const marginPoints = isWinner ? margin * 2 : 0;

    const teamPoints = isWinner ? 100 + marginPoints : points;
    const mvpPoints = isWinner ? 100 + 100 + marginPoints : 100 + points;

    return {
      side,
      player,
      points,
      isWinner,
      gamesWon: wins[side],
      marginPoints,
      teamPoints,
      mvpPoints,
    };
  };

  return { winner, home: build("home"), away: build("away") };
}

export interface MatchStanding {
  homePoints: number;
  awayPoints: number;
  homeSetsWon: number;
  awaySetsWon: number;
  /** Sets that have been completed and counted. */
  completedSets: number;
}

/** Cumulative team points and sets-won across all completed sets of a match. */
export function matchStandings(match: Match): MatchStanding {
  return match.sets.reduce<MatchStanding>(
    (acc, set) => {
      const res = setResults(set);
      if (!res || set.completedAt === null) return acc;
      acc.homePoints += res.home.teamPoints;
      acc.awayPoints += res.away.teamPoints;
      if (res.winner === "home") acc.homeSetsWon += 1;
      else acc.awaySetsWon += 1;
      acc.completedSets += 1;
      return acc;
    },
    {
      homePoints: 0,
      awayPoints: 0,
      homeSetsWon: 0,
      awaySetsWon: 0,
      completedSets: 0,
    }
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
