import { GameState, Move, Color, PieceType } from '../state/GameState';
import { getValidMovesForPiece, getLegalMovesForPlayer } from '../engine/GameEngine';
import { generateSAN, squareToPos } from './SanGenerator';

type Position = [number, number];

/**
 * Parse SAN notation string dan return Move object dari legal moves
 * Contoh: "e4" → Move dari e2 ke e4
 *         "Nf3" → Move dari g1 ke f3 (knight)
 *         "O-O" → kingside castling
 *         "exd5" → pawn captures d5
 */
export function parseSAN(san: string, state: GameState): Move | null {
  // Normalize: remove check/checkmate symbols
  const cleanSAN = san.replace(/[+#]$/, '');

  // Castling
  if (cleanSAN === 'O-O' || cleanSAN === 'O-O-O') {
    return parseCastling(cleanSAN, state);
  }

  // Get legal moves untuk current player
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);

  // Try match setiap legal move
  for (const move of legalMoves) {
    if (generateSAN(move, state).replace(/[+#]$/, '') === cleanSAN) {
      return move;
    }
  }

  return null;
}

/**
 * Parse castling notation: O-O (kingside) atau O-O-O (queenside)
 */
function parseCastling(notation: string, state: GameState): Move | null {
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);

  const isKingside = notation === 'O-O';

  for (const move of legalMoves) {
    if (move.isCastle) {
      const isKingsideCastle = move.to[1] === 6;
      if (isKingsideCastle === isKingside) {
        return move;
      }
    }
  }

  return null;
}

/**
 * Parse pawn move: e4, e8=Q, exd5, e8=Q+
 * Format: [source_file]x[dest_square][=promotion][suffix]
 */
function parsePawnMove(san: string, state: GameState): Move | null {
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);
  const pawnMoves = legalMoves.filter(m => m.piece.type === 'pawn');

  // Remove check/checkmate
  let cleaned = san.replace(/[+#]$/, '');

  // Extract promotion if present (=Q, =N, etc.)
  let promotion: PieceType | null = null;
  const promoteMatch = cleaned.match(/=([QRBN])/);
  if (promoteMatch?.[1]) {
    promotion = promoteSymbolToType(promoteMatch[1]);
    cleaned = cleaned.replace(/=./, '');
  }

  // Pawn push: e4 (2 chars)
  if (cleaned.length === 2 && !cleaned.includes('x')) {
    const destPos = squareToPos(cleaned);
    if (!destPos) return null;

    for (const move of pawnMoves) {
      if (
        !move.captured &&
        move.to[0] === destPos[0] &&
        move.to[1] === destPos[1] &&
        (!promotion || move.promotion === promotion)
      ) {
        return move;
      }
    }
  }

  // Pawn capture: exd5 (4 chars: src_file + x + dest_square)
  if (cleaned.length === 4 && (cleaned[1] ?? '') === 'x') {
    const sourceFile = (cleaned.charCodeAt(0) ?? 0) - ('a'.charCodeAt(0) ?? 97);
    const destPos = squareToPos(cleaned.substring(2));
    if (sourceFile < 0 || sourceFile > 7 || !destPos) return null;

    for (const move of pawnMoves) {
      if (
        move.captured &&
        move.from[1] === sourceFile &&
        move.to[0] === destPos[0] &&
        move.to[1] === destPos[1] &&
        (!promotion || move.promotion === promotion)
      ) {
        return move;
      }
    }
  }

  return null;
}

/**
 * Parse piece move: Nf3, Bxc4, Ra4, Qh5, Kf2, etc.
 * Format: [piece_symbol][disambiguator][x][dest_square][promotion]
 * disambiguator: file (Nbd2), rank (N1d2), or both (Nb1d2)
 */
function parsePieceMove(san: string, state: GameState): Move | null {
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);

  // Remove check/checkmate
  let cleaned = san.replace(/[+#]$/, '');

  const pieceSymbol = cleaned[0] ?? '';
  const pieceType = symbolToType(pieceSymbol);
  if (!pieceType) return null;

  // Filter moves untuk piece type ini
  const pieceMoves = legalMoves.filter(m => m.piece.type === pieceType);

  // Parse rest: [disambiguator][x][dest_square]
  let rest = cleaned.substring(1);
  let disambiguator = '';
  let captureIdx = -1;

  // Look for 'x' dalam string
  captureIdx = rest.indexOf('x');

  if (captureIdx >= 0) {
    disambiguator = rest.substring(0, captureIdx);
    rest = rest.substring(captureIdx + 1); // skip 'x'
  } else {
    // Destination square adalah last 2 chars
    disambiguator = rest.substring(0, rest.length - 2);
    rest = rest.substring(rest.length - 2);
  }

  const destPos = squareToPos(rest);
  if (!destPos) return null;

  // Filter: destination must match
  let matches = pieceMoves.filter(
    m => m.to[0] === destPos[0] && m.to[1] === destPos[1],
  );

  // Apply disambiguator if present
  if (disambiguator.length > 0) {
    matches = applyDisambiguator(matches, disambiguator);
  }

  // If multiple matches, return first (shouldn't happen in legal moves)
  return matches.length > 0 ? matches[0] ?? null : null;
}

/**
 * Filter moves berdasarkan disambiguator (file, rank, atau both)
 */
function applyDisambiguator(moves: Move[], disambiguator: string): Move[] {
  const COL_LETTERS = 'abcdefgh';

  // Disambiguator file: Nbd2 (dari b-file)
  if (disambiguator.length === 1 && COL_LETTERS.includes(disambiguator)) {
    const col = COL_LETTERS.indexOf(disambiguator);
    return moves.filter(m => m.from[1] === col);
  }

  // Disambiguator rank: N1d2 (dari rank 1 = row 7)
  if (disambiguator.length === 1) {
    const rank = parseInt(disambiguator, 10);
    if (rank >= 1 && rank <= 8) {
      const row = 8 - rank;
      return moves.filter(m => m.from[0] === row);
    }
  }

  // Both: Nb1d2
  if (disambiguator.length === 2) {
    const col = COL_LETTERS.indexOf(disambiguator[0] ?? '');
    const rank = parseInt(disambiguator[1] ?? '', 10);
    if (col >= 0 && col <= 7 && rank >= 1 && rank <= 8) {
      const row = 8 - rank;
      return moves.filter(m => m.from[0] === row && m.from[1] === col);
    }
  }

  return moves;
}

/**
 * Convert piece symbol (K, Q, R, B, N) ke PieceType
 */
function symbolToType(symbol: string): PieceType | null {
  const map: Record<string, PieceType> = {
    K: 'king',
    Q: 'queen',
    R: 'rook',
    B: 'bishop',
    N: 'knight',
  };
  return map[symbol] ?? null;
}

/**
 * Convert promotion symbol (Q, R, B, N) ke PieceType
 */
function promoteSymbolToType(symbol: string): PieceType {
  const map: Record<string, PieceType> = {
    Q: 'queen',
    R: 'rook',
    B: 'bishop',
    N: 'knight',
  };
  return map[symbol] ?? 'queen';
}

/**
 * Detect jenis move dan delegate ke parser spesifik
 */
export function parseSANDetailed(san: string, state: GameState): Move | null {
  // Normalize
  const cleaned = san.replace(/[+#]$/, '');

  if (cleaned === 'O-O' || cleaned === 'O-O-O') {
    return parseCastling(cleaned, state);
  }

  const firstChar = cleaned[0] ?? '';
  const COL_LETTERS = 'abcdefgh';

  // Pawn move: starts dengan file letter (a-h) or number (8) or capture (exd5)
  if (COL_LETTERS.includes(firstChar) || cleaned.includes('x')) {
    return parsePawnMove(cleaned, state);
  }

  // Piece move: starts dengan K, Q, R, B, N
  if ('KQRBN'.includes(firstChar)) {
    return parsePieceMove(cleaned, state);
  }

  return null;
}
