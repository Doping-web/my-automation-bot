import { PgnGame, PgnMetadata, PgnMove } from './PgnTypes';
import { Move } from '../state/GameState';

// =====================================================
// PGN Writer: PgnGame → PGN Text
// =====================================================

/**
 * Convert a PgnGame to standard PGN text format.
 *
 * @param game - PgnGame with metadata and moves
 * @returns Formatted PGN string (can be written to .pgn file)
 */
export function pgmGameToPgn(game: PgnGame): string {
  const lines: string[] = [];

  // Write Seven Tag Roster (required)
  const sevenTags: Array<keyof PgnMetadata> = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];

  for (const tag of sevenTags) {
    const value = game.metadata[tag];
    if (value) {
      lines.push(`[${tag} "${value}"]`);
    } else {
      // Write placeholder for missing required tags
      lines.push(`[${tag} "?"]`);
    }
  }

  // Write supplemental tags
  for (const [key, value] of Object.entries(game.metadata)) {
    if (!sevenTags.includes(key as keyof PgnMetadata) && value) {
      lines.push(`[${key} "${value}"]`);
    }
  }

  // Blank line before moves
  lines.push('');

  // Write move list
  const moveText = formatMoveList(game.moves);
  lines.push(moveText);

  // Append result marker
  lines.push(game.result);

  return lines.join('\n');
}

/**
 * Convert array of PgnMove objects to formatted move list string.
 *
 * Example output: "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"
 */
export function formatMoveList(moves: PgnMove[]): string {
  const parts: string[] = [];
  let currentMoveNum = 1;

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i]!;
    const isWhiteMove = i % 2 === 0;

    // Add move number before white moves
    if (isWhiteMove) {
      parts.push(`${currentMoveNum}.`);
    }

    // Add SAN notation
    parts.push(move.san);

    // Add annotation if present
    if (move.annotation) {
      parts.push(move.annotation);
    }

    // Add comment if present
    if (move.comment) {
      parts.push(`{${move.comment}}`);
    }

    // Increment after black moves
    if (!isWhiteMove) {
      currentMoveNum++;
    }
  }

  return parts.join(' ');
}

/**
 * Convert multiple PgnGames to PGN text (for multi-game files).
 * Games separated by blank lines.
 */
export function pgmGamesToPgn(games: PgnGame[]): string {
  return games.map(pgmGameToPgn).join('\n\n');
}

/**
 * Create a minimal PgnGame from metadata and move list.
 * Fills in missing required fields with defaults.
 */
export function createPgnGame(
  moves: PgnMove[],
  metadata?: Partial<PgnMetadata>,
): PgnGame {
  const defaults: PgnMetadata = {
    Event: 'Untitled Game',
    Site: '?',
    Date: new Date().toISOString().split('T')[0]!.replace(/-/g, '.'),
    Round: '?',
    White: 'White',
    Black: 'Black',
    Result: '*',
  };

  return {
    metadata: { ...defaults, ...metadata },
    moves,
    result: (metadata?.Result as '1-0' | '0-1' | '1/2-1/2' | '*') || '*',
  };
}
