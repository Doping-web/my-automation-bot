import { GameState, Move, Color, PieceType } from '../state/GameState';
import { getValidMovesForPiece, getLegalMovesForPlayer, isSquareAttacked, findKingPosition } from '../engine/GameEngine';

type Position = [number, number];

const PIECE_SYMBOLS: Record<PieceType, string> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: '',
};

const COL_LETTERS = 'abcdefgh';

/**
 * Konversi [row, col] ke square notation (e.g., [4, 4] → "e4")
 * Row 0 = rank 8, Row 7 = rank 1
 */
function posToSquare(pos: Position): string {
  const [row, col] = pos;
  return (COL_LETTERS[col] ?? '?') + (8 - row);
}

/**
 * Konversi square notation ke [row, col] (reverse of posToSquare)
 */
export function squareToPos(square: string): Position | null {
  if (!square || square.length !== 2) return null;
  const col = COL_LETTERS.indexOf(square[0] ?? '');
  const rowNum = parseInt(square[1] ?? '', 10);
  const row = 8 - rowNum;
  if (col < 0 || col > 7 || row < 0 || row > 7 || isNaN(row)) return null;
  return [row, col];
}

/**
 * Cari semua piece tipe tertentu milik playerColor yang bisa move ke target square
 * (untuk disambiguate, e.g., Nbd2 vs Ngd2)
 */
function findMovingPieces(
  state: GameState,
  toPos: Position,
  pieceType: PieceType,
  playerColor: Color,
): Position[] {
  const movingPieces: Position[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]?.[col];
      if (!piece || piece.color !== playerColor || piece.type !== pieceType) continue;

      const moves = getValidMovesForPiece([row, col], state);
      for (const move of moves) {
        if (move.to[0] === toPos[0] && move.to[1] === toPos[1]) {
          movingPieces.push([row, col]);
          break;
        }
      }
    }
  }

  return movingPieces;
}

/**
 * Disambiguate notation untuk non-pawns yang bisa move ke same square
 * Contoh: knight b1 dan g1 sama-sama bisa ke d2 → Nbd2 vs Ngd2
 * Prioritas: file (column) > rank (row)
 */
function getDisambiguator(fromPos: Position, movingPieces: Position[]): string {
  if (movingPieces.length <= 1) return '';

  const [fromRow, fromCol] = fromPos;
  const sameFileCount = movingPieces.filter(([, col]) => col === fromCol).length;

  // Jika hanya satu piece di file yang sama, gunakan file
  if (sameFileCount === 1) {
    return (COL_LETTERS[fromCol] ?? '?');
  }

  // Jika banyak di file yang sama, gunakan rank (atau both)
  return (COL_LETTERS[fromCol] ?? '?') + (8 - fromRow);
}

/**
 * Generate SAN notation dari Move dalam konteks GameState tertentu
 * Handles: regular moves, captures, castling, promotion, check/checkmate
 */
export function generateSAN(move: Move, state: GameState): string {
  const { piece, from, to, captured, promotion, isCastle, isEnPassant } = move;

  // Castling: O-O (kingside) atau O-O-O (queenside)
  if (isCastle) {
    const san = to[1] === 6 ? 'O-O' : 'O-O-O';
    return san + getSuffixForState(state, move);
  }

  // Pawn moves
  if (piece.type === 'pawn') {
    let san = '';

    // Pawn capture: fxe5 (file + x + dest)
    if (captured) {
      san = COL_LETTERS[from[1]] + 'x' + posToSquare(to);
    } else {
      // Pawn push: e4
      san = posToSquare(to);
    }

    // Promotion: e8=Q, e8=Q+ (promo symbol + check)
    if (promotion) {
      san += '=' + PIECE_SYMBOLS[promotion];
    }

    return san + getSuffixForState(state, move);
  }

  // Non-pawn pieces
  let san = PIECE_SYMBOLS[piece.type];

  // Disambiguator: Nbd2 (dari b-file), N1d2 (dari 1st rank), Nb1d2 (keduanya)
  const movingPieces = findMovingPieces(state, to, piece.type, piece.color);
  if (movingPieces.length > 1) {
    san += getDisambiguator(from, movingPieces);
  }

  // Capture: Nxe5
  if (captured) {
    san += 'x';
  }

  // Destination: Nf3 atau Nxe5
  san += posToSquare(to);

  return san + getSuffixForState(state, move);
}

/**
 * Determine check (+) atau checkmate (#) suffix setelah move
 */
function getSuffixForState(state: GameState, move: Move): string {
  // Simulate move to see resulting position
  const newState: GameState = {
    ...state,
    board: state.board.map(row => [...row]),
    castleRights: { ...state.castleRights },
  };

  // Apply move (simplified, tidak handle semua edge cases)
  const [fromRow, fromCol] = move.from;
  const [toRow, toCol] = move.to;

  newState.board[toRow]![toCol] = newState.board[fromRow]?.[fromCol] ?? null;
  newState.board[fromRow]![fromCol] = null;

  const enemyColor = move.piece.color === 'white' ? 'black' : 'white';
  const kingPos = findKingPosition(newState, enemyColor);

  if (!kingPos) return '';

  const isCheck = isSquareAttacked(newState, kingPos, move.piece.color);
  if (!isCheck) return '';

  // Check jika ada legal moves, checkmate jika tidak
  const legalMoves = getLegalMovesForPlayer(newState, enemyColor);
  return legalMoves.length === 0 ? '#' : '+';
}

/**
 * Generate full move notation: SAN + variation (untuk move history)
 * E.g., "e4", "Nf3", "exd5", "O-O", "e8=Q#"
 */
export function generateFullNotation(move: Move, state: GameState): string {
  return generateSAN(move, state);
}

/**
 * Parse serangkaian SAN moves dari FEN position
 * Berguna untuk validasi dan round-trip testing
 */
export function parseSANMoves(sanMoves: string[], initialState: GameState): Move[] {
  const moves: Move[] = [];
  let state = initialState;

  for (const san of sanMoves) {
    const legal = getLegalMovesForPlayer(state, state.currentPlayer);
    const move = findMoveFromSAN(san, legal);

    if (!move) {
      throw new Error(`Invalid SAN: ${san}`);
    }

    moves.push(move);
    state = applyMoveCloneSimple(state, move);
  }

  return moves;
}

/**
 * Find Move object dari SAN notation dalam list legal moves
 * Simple: match SAN notation terhadap setiap move di list
 */
function findMoveFromSAN(san: string, legalMoves: Move[]): Move | undefined {
  return legalMoves.find(move => generateSAN(move, {} as GameState) === san);
}

/**
 * Simple move application untuk testing (tidak lengkap)
 */
function applyMoveCloneSimple(state: GameState, move: Move): GameState {
  return {
    ...state,
    board: state.board.map(row => [...row]),
    castleRights: { ...state.castleRights },
    currentPlayer: state.currentPlayer === 'white' ? 'black' : 'white',
  };
}
