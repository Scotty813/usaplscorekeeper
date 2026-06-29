import { describe, expect, it } from "vitest";
import { calculateRace, gameWinProbability } from "./fargo";

describe("gameWinProbability", () => {
  it("is 50% for equal ratings", () => {
    expect(gameWinProbability(0)).toBeCloseTo(0.5, 10);
  });
  it("is ~66.7% for a 100-point edge and ~80% for 200", () => {
    expect(gameWinProbability(100)).toBeCloseTo(2 / 3, 5);
    expect(gameWinProbability(200)).toBeCloseTo(0.8, 5);
  });
});

describe("calculateRace", () => {
  it("gives equal races to evenly matched players", () => {
    const r = calculateRace("long", 500, 500);
    expect(r.raceToOne).toBe(r.raceToTwo);
    expect(r.oneWinPct).toBeCloseTo(0.5, 6);
  });

  it("matches hand-computed values for an even 500/500 match", () => {
    // avgPts = 9.15, gp = 7.6 -> 69.54 (long) / 52.16 (short)
    expect(calculateRace("long", 500, 500).raceToOne).toBe(70);
    expect(calculateRace("short", 500, 500).raceToOne).toBe(52);
  });

  it("gives the stronger player a longer race", () => {
    const r = calculateRace("long", 600, 400);
    expect(r.raceToOne).toBeGreaterThan(r.raceToTwo);
    expect(r.raceToOne).toBe(93);
    expect(r.raceToTwo).toBe(44);
  });

  it("is symmetric when the players are swapped", () => {
    const a = calculateRace("long", 620, 410);
    const b = calculateRace("long", 410, 620);
    expect(a.raceToOne).toBe(b.raceToTwo);
    expect(a.raceToTwo).toBe(b.raceToOne);
  });

  it("never drops the low race below the clamp floor", () => {
    // A huge gap would push the underdog's raw race very low; it is clamped.
    const r = calculateRace("long", 800, 200);
    expect(Math.min(r.raceToOne, r.raceToTwo)).toBeGreaterThanOrEqual(28);
    expect(Math.max(r.raceToOne, r.raceToTwo)).toBeLessThanOrEqual(99);
  });
});
