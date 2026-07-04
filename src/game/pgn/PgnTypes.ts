import { Move } from '../state/GameState';

// =====================================================
// PGN Game Metadata & Structure
// =====================================================

/**
 * Standard PGN tags (Seven Tag Roster + common extras).
 * See: https://www.chessclub.com/user/help/PGN-spec.html
 */
export interface PgnMetadata {
  // Seven Tag Roster (required)
  Event?: string; // Tournament or event name
  Site?: string; // Location
  Date?: string; // YYYY.MM.DD or YYYY.MM.?? or YYYY.??.??
  Round?: string; // Round number (or ? if unknown)
  White?: string; // White player name
  Black?: string; // Black player name
  Result?: '1-0' | '0-1' | '1/2-1/2' | '*'; // Game result

  // Common supplemental
  ECO?: string; // Eco code (e.g., "C20")
  TimeControl?: string; // e.g., "600+5" (blitz)
  WhiteElo?: string; // White rating
  BlackElo?: string; // Black rating
  Annotator?: string; // Commentator

  // Custom tags (any key-value pair)
  [key: string]: string | undefined;
}

/**
 * Represents a complete PGN game: metadata + moves.
 */
export interface PgnGame {
  metadata: PgnMetadata;
  moves: PgnMove[]; // Sequence of moves in PGN notation
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  comments?: string[]; // Optional game-level comments
}

/**
 * A single move in PGN format.
 * Includes the SAN notation, move number, and optional annotations.
 */
export interface PgnMove {
  moveNumber?: number; // 1, 2, 3, ... (white move number)
  san: string; // e.g., "e4", "Nf3", "O-O", "e8=Q+"
  annotation?: string; // !, ?, !!, ??, !?, ?! (quality)
  comment?: string; // {comment text}
  variation?: PgnMove[]; // Variation: (1. d4 ...) inside main line
}

/**
 * Parsed PGN file: list of games.
 */
export interface ParsedPgn {
  games: PgnGame[];
  rawText?: string; // Original PGN text (optional, for round-trip)
}
