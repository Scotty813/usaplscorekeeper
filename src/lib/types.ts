// Domain model for USAPL (USA Pool League / CueSports International) scorekeeping.

/** The cue-sport disciplines supported by the USAPL scoring format. */
export type GameType = "8ball" | "fastrack8" | "9ball" | "10ball";

/** Which of the two competitors a result refers to. */
export type Side = "home" | "away";

/**
 * Optional per-game achievement tags. These do NOT change the 14 points a
 * winner earns — they exist for individual standings / awards per the handbook.
 */
export type Achievement = "BR" | "TR" | "WZ";

export interface Player {
  name: string;
  /** FargoRate skill rating (informational; used for display only). */
  rating: number | null;
  /** Personalized "race-to" point target generated from Fargo ratings. */
  raceTo: number;
}

/** A single completed game (rack) within a set. */
export interface Game {
  id: string;
  /** Side that won the rack (always earns 14 points). */
  winner: Side;
  /**
   * Number of object balls the LOSER pocketed that count toward points.
   * Multiplied by the game type's points-per-ball value.
   */
  loserBalls: number;
  /** Optional achievement tag earned by the winner this rack. */
  achievement: Achievement | null;
}

/** A full head-to-head set between two players. */
export interface MatchSet {
  id: string;
  gameType: GameType;
  home: Player;
  away: Player;
  games: Game[];
  /** Populated once the set is decided. */
  completedAt: number | null;
}

/** A team match is an ordered collection of sets sharing Home/Away sides. */
export interface Match {
  id: string;
  createdAt: number;
  homeTeam: string;
  awayTeam: string;
  sets: MatchSet[];
}
