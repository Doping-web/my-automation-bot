import { PgnGame, PgnMetadata, PgnMove, ParsedPgn } from './PgnTypes';
import { parseSAN } from '../san/SanParser';
import { applyMoveClone } from '../engine/GameEngine';
import { GameState, Move } from '../state/GameState';

// =====================================================
// PGN Parser: Text → PgnGame[]
// =====================================================

/**
 * Parse a PGN text file into structured games.
 * Handles metadata tags, moves in SAN notation, comments, annotations, and variations.
 *
 * @param pgnText - Raw PGN text (one or multiple games)
 * @returns ParsedPgn with array of games
 */
export function parsePgn(pgnText: string): ParsedPgn {
  const games: PgnGame[] = [];
  const lines = pgnText.split('\n');

  let i = 0;
  while (i < lines.length) {
    const game = parseOneGame(lines, i);
    if (game) {
      games.push(game.game);
      i = game.nextLineIndex;
    } else {
      i++;
    }
  }

  return { games, rawText: pgnText };
}

/**
 * Parse a single game from lines, starting at index i.
 * Returns the game and the next line index to continue from.
 */
function parseOneGame(
  lines: string[],
  startIndex: number,
): { game: PgnGame; nextLineIndex: number } | null {
  let i = startIndex;
  const metadata: PgnMetadata = {};

  // Parse tags until we find a non-tag line
  while (i < lines.length) {
    const line = lines[i]!.trim();
    if (line.startsWith('[')) {
      // Line may contain multiple tags: [Event "Test"][Result "1-0"]
      const tags = parseAllTags(line);
      for (const [key, value] of tags) {
        if (key && value) {
          metadata[key] = value;
        }
      }
      i++;
    } else if (line === '') {
      i++;
    } else {
      break; // Start of move list
    }
  }

  // If no metadata tags found, this might not be a game
  if (Object.keys(metadata).length === 0) {
    return null;
  }

  // Parse move list
  const moveText = lines.slice(i).join(' ');
  const moves = parseMoveList(moveText);

  // Extract result from metadata
  let result: '1-0' | '0-1' | '1/2-1/2' | '*' = '*';
  const resultStr = metadata.Result;
  if (resultStr && ['1-0', '0-1', '1/2-1/2', '*'].includes(resultStr)) {
    result = resultStr as '1-0' | '0-1' | '1/2-1/2' | '*';
  }

  const game: PgnGame = {
    metadata,
    moves,
    result,
  };

  return { game, nextLineIndex: lines.length };
}

/**
 * Parse all PGN tags from a line: [Key1 "Value1"][Key2 "Value2"]...
 * Returns array of [key, value] pairs.
 */
function parseAllTags(line: string): Array<[string, string]> {
  const tags: Array<[string, string]> = [];
  const regex = /\[(\w+)\s+"([^"]*)"\]/g;
  let match;
  while ((match = regex.exec(line)) !== null) {
    tags.push([match[1]!, match[2]!]);
  }
  return tags;
}

/**
 * Parse move list from text containing moves, comments, annotations, results.
 * Example: "1. e4 {opening} e5 2. Nf3 Nc6 3. Bb5 *"
 *
 * Returns array of PgnMove objects in order.
 */
function parseMoveList(moveText: string): PgnMove[] {
  const moves: PgnMove[] = [];
  let currentMoveNumber = 1;
  let isWhiteMove = true;

  // Tokenize: split by whitespace but preserve {...} and (...) as single tokens
  const tokens = tokenize(moveText);

  for (const token of tokens) {
    // Skip empty tokens, result markers, and comments
    if (!token || token === '' || ['1-0', '0-1', '1/2-1/2', '*'].includes(token)) {
      continue;
    }

    // Skip if it's a comment block
    if (token.startsWith('{') && token.endsWith('}')) {
      continue;
    }

    // Skip if it's a variation
    if (token.startsWith('(') && token.endsWith(')')) {
      continue;
    }

    // Parse move number (e.g., "1.", "2.", "123.")
    const moveNumMatch = token.match(/^(\d+)\.?$/);
    if (moveNumMatch) {
      currentMoveNumber = parseInt(moveNumMatch[1]!, 10);
      isWhiteMove = true;
      continue;
    }

    // Parse SAN move: extract move, check/mate symbol, and annotation
    // Examples: e4, Nf3, O-O, e8=Q+, Qh4#, e4!, Nf3?
    const sanMatch = token.match(/^([a-zA-Z0-9\-=OoKQRBN]+)([+#])?([!?]{1,2})?$/);
    if (sanMatch) {
      const san = sanMatch[1]! + (sanMatch[2] || ''); // Combine base move + check/mate
      const annotation = sanMatch[3]; // ! or ? or !! or ??

      const pgnMove: PgnMove = {
        san,
        ...(isWhiteMove ? { moveNumber: currentMoveNumber } : {}),
        ...(annotation ? { annotation } : {}),
      };

      moves.push(pgnMove);
      isWhiteMove = !isWhiteMove;

      // Increment move number after black moves
      if (isWhiteMove) {
        currentMoveNumber++;
      }
    }
  }

  return moves;
}

/**
 * Tokenize PGN text, preserving {...} and (...) as single tokens.
 * Splits on whitespace but keeps bracketed/parenthesized content intact.
 */
function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let currentToken = '';
  let inBraces = false;
  let inParens = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;

    if (char === '{') {
      inBraces = true;
      currentToken += char;
    } else if (char === '}') {
      inBraces = false;
      currentToken += char;
      if (currentToken.trim()) {
        tokens.push(currentToken.trim());
        currentToken = '';
      }
    } else if (char === '(' && !inBraces) {
      inParens = true;
      currentToken += char;
    } else if (char === ')' && !inBraces) {
      inParens = false;
      currentToken += char;
      if (currentToken.trim()) {
        tokens.push(currentToken.trim());
        currentToken = '';
      }
    } else if ((char === ' ' || char === '\n' || char === '\t') && !inBraces && !inParens) {
      if (currentToken.trim()) {
        tokens.push(currentToken.trim());
      }
      currentToken = '';
    } else {
      currentToken += char;
    }
  }

  if (currentToken.trim()) {
    tokens.push(currentToken.trim());
  }

  return tokens;
}

/**
 * Convert PgnMove array back to SAN notation string (simple format).
 * Example: "1. e4 e5 2. Nf3 Nc6"
 *
 * Useful for verification and debugging.
 */
export function pgmMovesToSanString(moves: PgnMove[]): string {
  const parts: string[] = [];
  let currentMoveNum = 1;

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i]!;
    const isWhiteMove = i % 2 === 0;

    if (isWhiteMove) {
      parts.push(`${currentMoveNum}.`);
    }

    parts.push(move.san);
    if (move.annotation) {
      parts.push(move.annotation);
    }

    if (!isWhiteMove) {
      currentMoveNum++;
    }
  }

  return parts.join(' ');
}

/**
 * Convert PgnMove array (SAN notation) to Move objects.
 * Requires GameState to resolve SAN → Move.
 *
 * @param pgnMoves - Array of PGN moves in SAN notation
 * @param initialState - Initial game state (to start parsing)
 * @returns Array of Move objects, or partial array if any move cannot be parsed
 */
export function pgmMovesToMoves(pgnMoves: PgnMove[], initialState: GameState): Move[] {
  const moves: Move[] = [];
  let currentState = initialState;

  for (const pgnMove of pgnMoves) {
    const move = parseSAN(pgnMove.san, currentState);
    if (!move) {
      // Cannot parse this move - stop here
      break;
    }

    moves.push(move);
    const newState = applyMoveClone(currentState, move);
    if (!newState) break; // Invalid move
    currentState = newState;
  }

  return moves;
}
