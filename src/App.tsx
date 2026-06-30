import { useEffect, useMemo, useState } from "react";
import { Header } from "./components/Header";
import { LiveScorer } from "./components/LiveScorer";
import { MatchSummary } from "./components/MatchSummary";
import { SetComplete } from "./components/SetComplete";
import { SetupScreen, type SetupConfig } from "./components/SetupScreen";
import { evaluateSet } from "./lib/scoring";
import { loadMatch, saveMatch, uid } from "./lib/storage";
import type { Game, Match, MatchSet } from "./lib/types";

type View = "setup" | "scoring" | "complete" | "summary";

function newMatch(): Match {
  return {
    id: uid(),
    createdAt: Date.now(),
    homeTeam: "Home",
    awayTeam: "Away",
    sets: [],
  };
}

/** The last set if it is still in progress, else null. */
function activeSetOf(match: Match): MatchSet | null {
  const last = match.sets[match.sets.length - 1];
  return last && last.completedAt === null ? last : null;
}

export default function App() {
  const [match, setMatch] = useState<Match>(() => loadMatch() ?? newMatch());
  const [view, setView] = useState<View>(() => {
    const initial = loadMatch();
    if (initial && activeSetOf(initial)) return "scoring";
    return "setup";
  });

  useEffect(() => {
    saveMatch(match);
  }, [match]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const activeSet = useMemo(() => activeSetOf(match), [match]);
  const lastSet = match.sets[match.sets.length - 1] ?? null;

  function handleStart(config: SetupConfig) {
    const set: MatchSet = {
      id: uid(),
      gameType: config.gameType,
      home: config.home,
      away: config.away,
      games: [],
      completedAt: null,
    };
    setMatch((m) => ({
      ...m,
      homeTeam: m.sets.length === 0 ? config.homeTeam : m.homeTeam,
      awayTeam: m.sets.length === 0 ? config.awayTeam : m.awayTeam,
      sets: [...m.sets, set],
    }));
    setView("scoring");
  }

  function handleRecord(partial: Omit<Game, "id">) {
    if (!activeSet) return;
    const game: Game = { ...partial, id: uid() };
    const updated: MatchSet = {
      ...activeSet,
      games: [...activeSet.games, game],
    };
    const status = evaluateSet(updated);
    if (status.winner) updated.completedAt = Date.now();

    setMatch((m) => {
      const sets = [...m.sets];
      sets[sets.length - 1] = updated;
      return { ...m, sets };
    });
    setView(status.winner ? "complete" : "scoring");
  }

  function popLastGame() {
    setMatch((m) => {
      const sets = [...m.sets];
      const idx = sets.length - 1;
      const set = sets[idx];
      if (!set || set.games.length === 0) return m;
      sets[idx] = {
        ...set,
        games: set.games.slice(0, -1),
        completedAt: null,
      };
      return { ...m, sets };
    });
  }

  function handleUndo() {
    popLastGame();
    setView("scoring");
  }

  function handleReopen() {
    // Remove the deciding rack so the scorekeeper can re-enter it.
    popLastGame();
    setView("scoring");
  }

  function handleNextSet() {
    setView("setup");
  }

  function handleEndMatch() {
    setView("summary");
  }

  function handleNewMatch() {
    if (
      match.sets.length > 0 &&
      !window.confirm("Start a new match? The current match will be cleared.")
    ) {
      return;
    }
    const fresh = newMatch();
    setMatch(fresh);
    setView("setup");
  }

  const subtitle =
    view === "scoring" && activeSet
      ? `${activeSet.home.name} vs ${activeSet.away.name}`
      : view === "summary"
        ? `${match.homeTeam} vs ${match.awayTeam}`
        : undefined;

  return (
    <div className="app">
      <Header
        subtitle={subtitle}
        onReset={match.sets.length > 0 ? handleNewMatch : undefined}
      />
      <main className="app-main">
        {view === "setup" && (
          <SetupScreen match={match} onStart={handleStart} />
        )}

        {view === "scoring" && activeSet && (
          <LiveScorer
            set={activeSet}
            match={match}
            onRecord={handleRecord}
            onUndo={handleUndo}
          />
        )}
        {view === "scoring" && !activeSet && (
          <SetupScreen match={match} onStart={handleStart} />
        )}

        {view === "complete" && lastSet && (
          <SetComplete
            set={lastSet}
            onNextSet={handleNextSet}
            onReopen={handleReopen}
            onEndMatch={handleEndMatch}
          />
        )}

        {view === "summary" && (
          <MatchSummary
            match={match}
            onNewSet={handleNextSet}
            onNewMatch={handleNewMatch}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>
          Scoring per the USAPL Handbook (CueSports International). Race-to
          numbers are powered by FargoRate.
        </span>
      </footer>
    </div>
  );
}
