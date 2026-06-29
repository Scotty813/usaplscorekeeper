# Rack & Tally — USAPL Scorekeeper

A clean, mobile-first scorekeeper for **USA Pool League (USAPL / CueSports
International)** matches. Score 8-ball, 9-ball, 10-ball, and FastRack 8-ball
sets at the table with big tap targets, automatic point math, and live
team/MVP totals.

![Made for phones and tablets](https://img.shields.io/badge/mobile-first-2f9e6a)

## Why this exists

USAPL scoring is simple by design — you only count balls made — but doing the
running math live (14 points a rack, ball points for the loser, race-to
targets, "on the hill", margin-of-victory bonuses) is tedious by hand. This app
does all of it for you and keeps a tidy match summary.

## How USAPL scoring works (implemented here)

- **Format.** Each player plays an opponent in a *set* of consecutive racks. A
  team *match* is a series of sets (3–5 depending on team size).
- **Race-to.** Every player has a personalized race-to number generated from
  their FargoRate rating (your League Manager provides it). You enter it on the
  setup screen.
- **Per rack.** The winner always earns **14 points**. The loser earns points
  for balls pocketed:
  | Game | Loser points per ball | Max |
  | --- | --- | --- |
  | 8-Ball | 1 | 7 |
  | FastRack 8-Ball | 2 | 8 |
  | 9-Ball | 1 (legal balls) | 8 |
  | 10-Ball | 1 (legal balls) | 9 |
- **Winning the set.** Racks are played until a player reaches their race-to
  number (the rack in progress is always finished). When both players are within
  14 points at the start of a rack they are **on the hill** — that rack decides
  the set.
- **Team points.** Set winner = `100 + (margin of victory × 2)`, where the
  margin is how far the loser was held under their race-to. Set loser = the
  points they actually scored.
- **MVP points.** Winner = `100 (play) + 100 (win) + margin × 2`. Loser =
  `100 (play) + points scored`.

> Scoring follows the official USAPL Handbook. This app is an independent,
> unofficial tool and is not affiliated with CueSports International or
> FargoRate.

## Run it

```bash
npm install
npm run dev      # open http://localhost:5173
```

Build a static bundle for hosting anywhere (Netlify, Vercel, GitHub Pages, a
tablet kiosk, etc.):

```bash
npm run build
npm run preview
```

Run the scoring engine tests:

```bash
npm test
```

## How to keep score

1. **Set up** — pick the game, name both teams and players, enter each
   player's race-to number.
2. **Score each rack** — tap who won, tap how many balls the loser made, hit
   **Record Rack**. Optional Break & Run / Table Run tags are there for awards.
3. The scoreboard updates totals, progress bars, and flags **Set Point** /
   **Hill–Hill** automatically. Made a mistake? **Undo last** fixes it.
4. When a player reaches their race-to, you get a **set summary** with team and
   MVP points. Add another set to continue the team match, or view the running
   **match summary** at any time.

Your in-progress match is saved in the browser, so a refresh (or a dropped
phone) won't lose the score.

## Project structure

```
src/
  lib/
    types.ts      # domain model
    scoring.ts    # pure USAPL scoring engine (unit-tested)
    scoring.test.ts
    storage.ts    # localStorage persistence
  components/     # Setup, LiveScorer, SetComplete, MatchSummary, UI atoms
  App.tsx         # screen state machine
```

The scoring rules live entirely in `src/lib/scoring.ts` and have no UI
dependencies, so they're easy to verify and reuse.
