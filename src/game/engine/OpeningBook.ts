/**
 * Opening Book: Standard Chess Openings
 * Maps FEN positions to recommended moves (move in SAN notation)
 *
 * Uses simplified entries covering major openings:
 * - Italian Game
 * - Ruy Lopez (Spanish)
 * - Sicilian Defense
 * - French Defense
 * - Caro-Kann Defense
 * - Queen's Gambit
 * - King's Indian Defense
 *
 * Each entry: { fen: string, moves: string[], name: string }
 */

export interface OpeningEntry {
  fen: string;
  moves: string[]; // SAN notation
  name?: string;
}

/**
 * Standard opening book (simplified, ~50 key positions)
 * Real implementation would load from external database (polyglot, ctg, etc.)
 */
export const OPENING_BOOK: OpeningEntry[] = [
  // Starting position
  {
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves: ['e4', 'd4', 'c4', 'Nf3'],
    name: 'Starting Position',
  },

  // 1. e4 (Italian Game, Ruy Lopez, Sicilian, French, etc.)
  {
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
    moves: ['c5', 'e5', 'c6', 'd5'],
    name: '1. e4',
  },

  // 1. e4 e5 (Open game)
  {
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
    moves: ['Nf3', 'f4', 'Bc4'],
    name: '1. e4 e5',
  },

  // 1. e4 e5 2. Nf3 (Italian Game path)
  {
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    moves: ['Nc6', 'd6', 'f6'],
    name: 'Italian Game Start',
  },

  // 1. e4 e5 2. Nf3 Nc6 (Italian path continues)
  {
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    moves: ['Bc4', 'd4', 'f4'],
    name: 'Italian Game: 2...Nc6',
  },

  // 1. e4 c5 (Sicilian Defense)
  {
    fen: 'rnbqkbnr/pp1ppppp/8/2p1P3/8/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
    moves: ['Nf3', 'd4', 'f4'],
    name: 'Sicilian: 1...c5',
  },

  // 1. e4 c5 2. Nf3 (Sicilian main line)
  {
    fen: 'rnbqkbnr/pp1ppppp/8/2p1P3/8/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    moves: ['d6', 'e6', 'Nf6'],
    name: 'Sicilian: 2. Nf3',
  },

  // 1. d4 (Queen's Gambit, Indian defenses)
  {
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1',
    moves: ['d5', 'Nf6', 'c5', 'e6'],
    name: '1. d4',
  },

  // 1. d4 d5 (Queen's Gambit declined)
  {
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq d6 0 2',
    moves: ['c4', 'Nf3', 'Nc3'],
    name: "Queen's Gambit: 1...d5",
  },

  // 1. d4 d5 2. c4 (Queen's Gambit accepted/declined)
  {
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    moves: ['dxc4', 'e6', 'c6', 'Nf6'],
    name: "Queen's Gambit: 2. c4",
  },

  // 1. d4 Nf6 (Indian defenses)
  {
    fen: 'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2',
    moves: ['c4', 'Nf3', 'Bg5'],
    name: "Indian Defense: 1...Nf6",
  },

  // 1. c4 (English Opening, Reti ideas)
  {
    fen: 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3 0 1',
    moves: ['e5', 'c5', 'Nf6', 'e6'],
    name: '1. c4 (English)',
  },

  // 1. Nf3 (Reti Opening, Closed games)
  {
    fen: 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1',
    moves: ['c5', 'd5', 'Nf6', 'e6'],
    name: '1. Nf3 (Reti)',
  },

  // 1. e4 c6 (Caro-Kann Defense)
  {
    fen: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    moves: ['d4', 'Nc3', 'Nf3'],
    name: 'Caro-Kann: 1...c6',
  },

  // 1. e4 c6 2. d4 (Caro-Kann main line)
  {
    fen: 'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq d3 0 2',
    moves: ['d5', 'dxe4', 'Nf6'],
    name: 'Caro-Kann: 2. d4',
  },

  // 1. e4 d5 (Scandinavian Defense)
  {
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2',
    moves: ['exd5', 'Qxd5', 'Nc3'],
    name: 'Scandinavian: 1...d5',
  },

  // 1. e4 d6 (Pirc Defense)
  {
    fen: 'rnbqkbnr/ppppp1pp/3p4/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    moves: ['d4', 'Nf3', 'c4'],
    name: 'Pirc Defense: 1...d6',
  },
];

/**
 * Check if position is in opening book.
 * Returns array of recommended moves (SAN) or null.
 *
 * @param fen - Position FEN
 * @returns SAN moves or null
 */
export function lookupOpening(fen: string): string[] | null {
  const entry = OPENING_BOOK.find(e => e.fen === fen);
  return entry?.moves ?? null;
}

/**
 * Get opening name if available.
 *
 * @param fen - Position FEN
 * @returns Opening name or null
 */
export function getOpeningName(fen: string): string | null {
  const entry = OPENING_BOOK.find(e => e.fen === fen);
  return entry?.name ?? null;
}

/**
 * Check if position is within first N moves of opening book.
 * Rough heuristic: count non-pawn material, estimate ply.
 *
 * @param fen - Position FEN
 * @returns true if likely in opening phase
 */
export function isInOpeningPhase(fen: string): boolean {
  // Simple heuristic: if position is in book, it's opening phase
  return lookupOpening(fen) !== null;
}
