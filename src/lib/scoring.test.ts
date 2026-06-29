import { describe, expect, it } from "vitest";
import {
  evaluateSet,
  gamePoints,
  loserPoints,
  setResults,
  setTotals,
} from "./scoring";
import type { Game, GameType, MatchSet, Player, Side } from "./types";

let counter = 0;
function game(winner: Side, loserBalls = 0): Game {
  return { id: `g${counter++}`, winner, loserBalls, achievement: null };
}

function makeSet(
  gameType: GameType,
  home: Player,
  away: Player,
  games: Game[]
): MatchSet {
  return { id: "s", gameType, home, away, games, completedAt: null };
}

const player = (name: string, raceTo: number): Player => ({
  name,
  rating: null,
  raceTo,
});

describe("loserPoints", () => {
  it("awards 1 point per ball in 8-ball, capped at 7", () => {
    expect(loserPoints("8ball", 4)).toBe(4);
    expect(loserPoints("8ball", 99)).toBe(7);
  });

  it("awards 2 points per ball in FastRack 8-ball, capped at 8", () => {
    expect(loserPoints("fastrack8", 3)).toBe(6);
    expect(loserPoints("fastrack8", 99)).toBe(8);
  });

  it("caps 9-ball at 8 balls and 10-ball at 9 balls", () => {
    expect(loserPoints("9ball", 99)).toBe(8);
    expect(loserPoints("10ball", 99)).toBe(9);
  });
});

describe("gamePoints", () => {
  it("gives the winner 14 and the loser their ball points", () => {
    // Handbook example: Mary wins, John pocketed 4 of 7 -> 14-4.
    expect(gamePoints("8ball", game("home", 4))).toEqual({ home: 14, away: 4 });
    expect(gamePoints("9ball", game("away", 3))).toEqual({ home: 3, away: 14 });
  });
});

describe("setTotals", () => {
  it("accumulates points across games", () => {
    const set = makeSet("9ball", player("A", 50), player("B", 50), [
      game("home", 2), // 14 - 2
      game("away", 5), // +5 - +14
      game("home", 0), // +14 - +0
    ]);
    expect(setTotals(set)).toEqual({ home: 33, away: 16 });
  });
});

describe("evaluateSet — set completion", () => {
  it("declares the winner when a player reaches race-to by winning", () => {
    // Home needs 14 -> wins one game -> reaches exactly 14.
    const set = makeSet("9ball", player("A", 14), player("B", 50), [
      game("home", 0),
    ]);
    const status = evaluateSet(set);
    expect(status.winner).toBe("home");
  });

  it("lets a player win the SET on points even while losing the last game", () => {
    // Away is on the hill needing 6; home is far away (race 50).
    // Final game: home wins but away pockets 8 balls (9-ball) -> away hits 6+.
    const set = makeSet("9ball", player("A", 50), player("B", 6), [
      game("home", 8), // home 14, away 8 -> away crossed its race-to of 6
    ]);
    const status = evaluateSet(set);
    // Home did NOT reach 50; away reached 6 on ball points -> away wins set.
    expect(status.winner).toBe("away");
  });

  it("when both reach in the same game, the game winner wins (hill-hill)", () => {
    // Both on the hill. Final game home wins; away also crosses on points.
    const set = makeSet("9ball", player("A", 10), player("B", 6), [
      game("home", 8), // home 14 (>=10), away 8 (>=6) -> both reached
    ]);
    const status = evaluateSet(set);
    expect(status.winner).toBe("home");
  });

  it("is undecided while both players are short of race-to", () => {
    const set = makeSet("9ball", player("A", 50), player("B", 50), [
      game("home", 2),
    ]);
    expect(evaluateSet(set).winner).toBeNull();
  });
});

describe("on the hill", () => {
  it("flags a player within 14 points of race-to", () => {
    const set = makeSet("8ball", player("A", 54), player("B", 48), [
      game("home", 0), // home 14
      game("home", 0), // home 28
      game("home", 0), // home 42 -> within 14 of 54 (gap 12)
    ]);
    const status = evaluateSet(set);
    expect(status.homeOnHill).toBe(true);
    expect(status.awayOnHill).toBe(false);
  });
});

describe("setResults — team & MVP points", () => {
  it("computes team points = 100 + margin*2 for the winner", () => {
    // Home (race 20) wins; away (race 44) held to some total.
    // home wins two games 0 balls each -> 28 >= 20. away total small.
    const set = makeSet("9ball", player("John", 20), player("Pam", 44), [
      game("home", 3), // home 14, away 3
      game("home", 5), // home 28, away 8
    ]);
    const res = setResults(set)!;
    expect(res.winner).toBe("home");
    // Margin: Pam held 44 - 8 = 36 under race-to -> 72 MoV points.
    expect(res.home.marginPoints).toBe(72);
    expect(res.home.teamPoints).toBe(100 + 72);
    expect(res.home.mvpPoints).toBe(100 + 100 + 72);
    // Loser gets actual points scored.
    expect(res.away.teamPoints).toBe(8);
    expect(res.away.mvpPoints).toBe(100 + 8);
  });
});
