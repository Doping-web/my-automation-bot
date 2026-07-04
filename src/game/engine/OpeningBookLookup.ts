import { GameState, Move, Color } from '../state/GameState';
import { findBestMove } from './Search';
import { lookupOpening, getOpeningName } from './OpeningBook';
import { generateSAN } from '../san/SanGenerator';
import { parseSAN } from '../san/SanParser';
import { getLegalMovesForPlayer } from './GameEngine';

/**
 * Result of opening book lookup + fallback search
 */
export interface OpeningLookupResult {
  move: Move | null;
  source: 'book' | 'search'; // Where move came from
  openingName?: string;
  bookMoves?: string[]; // Available moves in opening book
}

/**
 * Try lookup in opening book first, fallback to search if not found.
 * Non-blocking: returns immediately from book, or after search if needed.
 *
 * @param state - Current game position
 * @param color - Side to move
 * @param searchDepth - Fallback search depth
 * @returns OpeningLookupResult with move + metadata
 */
export function getOpeningMove(
  state: GameState,
  color: Color,
  searchDepth: number = 2,
): OpeningLookupResult {
  // Generate FEN for current position
  const fen = stateTOFen(state);

  // Check opening book
  const bookMoves = lookupOpening(fen);
  const openingName = getOpeningName(fen);

  if (bookMoves && bookMoves.length > 0) {
    // Found in opening book: pick first move (or random for variety)
    const sanMove = bookMoves[0]!;
    const move = parseSAN(sanMove, state);

    if (move) {
      return {
        move,
        source: 'book',
        ...(openingName && { openingName }),
        bookMoves,
      };
    }
  }

  // Not in book or parsing failed: fallback to search
  const move = findBestMove(state, color, searchDepth);
  return {
    move,
    source: 'search',
    ...(openingName && { openingName }),
  };
}

/**
 * Convert GameState to simplified FEN (for book lookup).
 * Note: This is a simplified FEN - doesn't track all metadata.
 * Real implementation would use proper FEN generation.
 *
 * @param state - GameState
 * @returns FEN string
 */
function stateTOFen(state: GameState): string {
  // Simplified: just encode piece positions + turn
  // Real implementation in production would use proper FEN generation
  const board = state.board;
  let fen = '';

  // Board layout (8x8)
  for (let row = 0; row < 8; row++) {
    let emptyCount = 0;
    for (let col = 0; col < 8; col++) {
      const piece = board[row]?.[col];
      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          fen += emptyCount;
          emptyCount = 0;
        }
        const symbol =
          piece.color === 'white'
            ? piece.type.charAt(0).toUpperCase()
            : piece.type.charAt(0).toLowerCase();
        fen += symbol;
      }
    }
    if (emptyCount > 0) {
      fen += emptyCount;
    }
    if (row < 7) fen += '/';
  }

  // Turn indicator
  fen += ` ${state.currentPlayer === 'white' ? 'w' : 'b'} `;

  // Castling rights
  let castleRights = '';
  if (state.castleRights.whiteKingSide) castleRights += 'K';
  if (state.castleRights.whiteQueenSide) castleRights += 'Q';
  if (state.castleRights.blackKingSide) castleRights += 'k';
  if (state.castleRights.blackQueenSide) castleRights += 'q';
  fen += castleRights || '-';

  // En passant + halfmove + fullmove (simplified, using defaults)
  fen += ' - 0 1';

  return fen;
}

/**
 * Check if we should use opening book lookup.
 * Heuristic: use book in early game (first ~15 moves).
 *
 * @param state - GameState
 * @returns true if should use opening book
 */
export function shouldUseOpeningBook(state: GameState): boolean {
  // Simple heuristic: use book if move count < 30 (roughly first 15 moves)
  return state.moveHistory.length < 30;
}
