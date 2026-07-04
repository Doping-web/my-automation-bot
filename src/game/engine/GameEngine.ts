import { GameState, Move, Color, Piece, PieceType } from '../state/GameState';
import { posToSquare } from '../coord';

// =============================================
// Helper umum
// =============================================

function isInsideBoard(pos: [number, number]): boolean {
  const [row, col] = pos;
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function getPieceAt(state: GameState, pos: [number, number]): Piece | null {
  const [row, col] = pos;
  if (!isInsideBoard(pos)) return null;
  return state.board[row]?.[col] ?? null;
}

function isEnemyPiece(piece: Piece, target: Piece | null): boolean {
  if (!target) return false;
  return target.color !== piece.color;
}

function isOwnPiece(piece: Piece, target: Piece | null): boolean {
  if (!target) return false;
  return target.color === piece.color;
}

/**
 * Helper: generate sliding moves dalam satu arah.
 * Dipakai oleh rook, bishop, queen.
 * Berhenti kalau keluar papan, ketemu piece sendiri, atau setelah capture piece lawan.
 */
function slideMoves(
  position: Position,
  state: GameState,
  piece: Piece,
  directions: Position[],
): Move[] {
  const moves: Move[] = [];
  const [row, col] = position;

  for (const [dRow, dCol] of directions) {
    let step = 1;
    while (true) {
      const target: Position = [row + dRow * step, col + dCol * step];

      if (!isInsideBoard(target)) break;

      const targetPiece = getPieceAt(state, target);

      if (!targetPiece) {
        moves.push(buildMove(state, position, target, piece));
      } else if (isEnemyPiece(piece, targetPiece)) {
        moves.push(buildMove(state, position, target, piece, targetPiece));
        break;
      } else {
        break; // own piece blocked
      }

      step++;
    }
  }

  return moves;
}

// =============================================
// Move generator per piece
// =============================================

type Position = [number, number];

/**
 * Generate semua valid moves untuk piece di posisi tertentu.
 */
export function getValidMovesForPiece(
  position: Position,
  state: GameState,
): Move[] {
  const piece = getPieceAt(state, position);
  if (!piece) return [];

  switch (piece.type) {
    case 'pawn':
      return getPawnMoves(position, state, piece);
    case 'rook':
      return getRookMoves(position, state, piece);
    case 'knight':
      return getKnightMoves(position, state, piece);
    case 'bishop':
      return getBishopMoves(position, state, piece);
    case 'queen':
      return getQueenMoves(position, state, piece);
    case 'king':
      return getKingMoves(position, state, piece);
    default:
      return [];
  }
}

// --- Pawn ---

function getPawnMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const moves: Move[] = [];
  const [row, col] = position;

  // Arah: white ke atas (-1), black ke bawah (+1)
  const dir = piece.color === 'white' ? -1 : 1;
  const startRow = piece.color === 'white' ? 6 : 1;
  const promotionRow = piece.color === 'white' ? 0 : 7;

  // 1 langkah ke depan
  const oneStep: Position = [row + dir, col];
  if (isInsideBoard(oneStep) && !getPieceAt(state, oneStep)) {
    if (oneStep[0] === promotionRow) {
      // Promotion
      for (const promoType of ['queen', 'rook', 'bishop', 'knight'] as PieceType[]) {
        moves.push(buildMove(state, position, oneStep, piece, undefined, promoType));
      }
    } else {
      moves.push(buildMove(state, position, oneStep, piece));
    }

    // 2 langkah dari rank awal (hanya jika 1 langkah juga kosong)
    const twoStep: Position = [row + dir * 2, col];
    if (row === startRow && isInsideBoard(twoStep) && !getPieceAt(state, twoStep)) {
      moves.push(buildMove(state, position, twoStep, piece));
    }
  }

  // Capture diagonal kiri
  const captureLeft: Position = [row + dir, col - 1];
  if (isInsideBoard(captureLeft)) {
    const target = getPieceAt(state, captureLeft);
    if (isEnemyPiece(piece, target)) {
      if (captureLeft[0] === promotionRow) {
        for (const promoType of ['queen', 'rook', 'bishop', 'knight'] as PieceType[]) {
          moves.push(buildMove(state, position, captureLeft, piece, target ?? undefined, promoType));
        }
      } else {
        moves.push(buildMove(state, position, captureLeft, piece, target ?? undefined));
      }
    }
    // En passant
    if (state.enPassantTarget && captureLeft[0] === state.enPassantTarget[0] && captureLeft[1] === state.enPassantTarget[1]) {
      const capturedPawnRow = row;
      const capturedPawn = state.board[capturedPawnRow]?.[col - 1];
      const epMove = buildMove(state, position, captureLeft, piece, capturedPawn ?? undefined);
      epMove.isEnPassant = true;
      moves.push(epMove);
    }
  }

  // Capture diagonal kanan
  const captureRight: Position = [row + dir, col + 1];
  if (isInsideBoard(captureRight)) {
    const target = getPieceAt(state, captureRight);
    if (isEnemyPiece(piece, target)) {
      if (captureRight[0] === promotionRow) {
        for (const promoType of ['queen', 'rook', 'bishop', 'knight'] as PieceType[]) {
          moves.push(buildMove(state, position, captureRight, piece, target ?? undefined, promoType));
        }
      } else {
        moves.push(buildMove(state, position, captureRight, piece, target ?? undefined));
      }
    }
    // En passant
    if (state.enPassantTarget && captureRight[0] === state.enPassantTarget[0] && captureRight[1] === state.enPassantTarget[1]) {
      const capturedPawnRow = row;
      const capturedPawn = state.board[capturedPawnRow]?.[col + 1];
      const epMove = buildMove(state, position, captureRight, piece, capturedPawn ?? undefined);
      epMove.isEnPassant = true;
      moves.push(epMove);
    }
  }

  return moves;
}

// --- Rook ---

function getRookMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const directions: Position[] = [
    [-1, 0], [1, 0], [0, -1], [0, 1], // atas, bawah, kiri, kanan
  ];
  return slideMoves(position, state, piece, directions);
}

// --- Knight ---

function getKnightMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const moves: Move[] = [];
  const [row, col] = position;

  // 8 kemungkinan L-shape: (±2, ±1) dan (±1, ±2)
  const offsets: Position[] = [
    [-2, -1], [-2, 1],
    [-1, -2], [-1, 2],
    [1, -2],  [1, 2],
    [2, -1],  [2, 1],
  ];

  for (const [dRow, dCol] of offsets) {
    const target: Position = [row + dRow, col + dCol];

    if (!isInsideBoard(target)) continue;

    const targetPiece = getPieceAt(state, target);

    if (!targetPiece) {
      // Square kosong — boleh mendarat
      moves.push(buildMove(state, position, target, piece));
    } else if (isEnemyPiece(piece, targetPiece)) {
      // Piece lawan — capture
      moves.push(buildMove(state, position, target, piece, targetPiece));
    }
    // Piece sendiri — skip (tidak boleh mendarat)
  }

  return moves;
}

// --- Bishop ---

function getBishopMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const directions: Position[] = [
    [-1, -1], [-1, 1], [1, -1], [1, 1], // 4 diagonal
  ];
  return slideMoves(position, state, piece, directions);
}

// --- Queen ---

function getQueenMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const directions: Position[] = [
    [-1, 0], [1, 0], [0, -1], [0, 1],   // orthogonal (rook-like)
    [-1, -1], [-1, 1], [1, -1], [1, 1],  // diagonal (bishop-like)
  ];
  return slideMoves(position, state, piece, directions);
}

// --- King ---

function getKingMoves(
  position: Position,
  state: GameState,
  piece: Piece,
): Move[] {
  const moves: Move[] = [];
  const [row, col] = position;

  // 8 arah: semua kombinasi ±1 dari row dan col
  const offsets: Position[] = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1],
  ];

  for (const [dRow, dCol] of offsets) {
    const target: Position = [row + dRow, col + dCol];

    if (!isInsideBoard(target)) continue;

    const targetPiece = getPieceAt(state, target);

    if (!targetPiece) {
      moves.push(buildMove(state, position, target, piece));
    } else if (isEnemyPiece(piece, targetPiece)) {
      moves.push(buildMove(state, position, target, piece, targetPiece));
    }
    // own piece — skip
  }

  // Castling
  if (!piece.hasMoved) {
    const enemyColor: Color = piece.color === 'white' ? 'black' : 'white';

    // Kingside castling (rook di kolom 7)
    if (
      piece.color === 'white'
        ? state.castleRights.whiteKingSide
        : state.castleRights.blackKingSide
    ) {
      const rook = state.board[row]![7];
      if (rook && rook.type === 'rook' && !rook.hasMoved) {
        // Cek f1,g1 (atau f8,g8) kosong
        if (!state.board[row]![5] && !state.board[row]![6]) {
          // King tidak boleh lewat square yang diserang (pakai pseudo-move check untuk avoid rekursi)
          if (
            !isSquareAttackedNoCastle(state, [row, 4], enemyColor) &&
            !isSquareAttackedNoCastle(state, [row, 5], enemyColor) &&
            !isSquareAttackedNoCastle(state, [row, 6], enemyColor)
          ) {
            const castleMove = buildMove(state, position, [row, 6], piece);
            castleMove.isCastle = true;
            moves.push(castleMove);
          }
        }
      }
    }

    // Queenside castling (rook di kolom 0)
    if (
      piece.color === 'white'
        ? state.castleRights.whiteQueenSide
        : state.castleRights.blackQueenSide
    ) {
      const rook = state.board[row]![0];
      if (rook && rook.type === 'rook' && !rook.hasMoved) {
        // Cek b1,c1,d1 (atau b8,c8,d8) kosong
        if (!state.board[row]![1] && !state.board[row]![2] && !state.board[row]![3]) {
          // King tidak boleh lewat square yang diserang
          if (
            !isSquareAttackedNoCastle(state, [row, 4], enemyColor) &&
            !isSquareAttackedNoCastle(state, [row, 3], enemyColor) &&
            !isSquareAttackedNoCastle(state, [row, 2], enemyColor)
          ) {
            const castleMove = buildMove(state, position, [row, 2], piece);
            castleMove.isCastle = true;
            moves.push(castleMove);
          }
        }
      }
    }
  }

  return moves;
}

// =============================================
// Legal move validation
// =============================================

/**
 * Cari posisi king milik color tertentu di board.
 */
export function findKingPosition(state: GameState, color: Color): Position | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]![col];
      if (piece && piece.type === 'king' && piece.color === color) {
        return [row, col];
      }
    }
  }
  return null;
}

/**
 * Cek apakah square [row, col] diserang oleh piece milik byColor.
 * Caranya: generate semua pseudo-moves milik byColor, lalu cek
 * apakah ada move yang berakhir di target square.
 */
export function isSquareAttacked(
  state: GameState,
  target: Position,
  byColor: Color,
): boolean {
  const [targetRow, targetCol] = target;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]![col];
      if (!piece || piece.color !== byColor) continue;

      const pseudoMoves = getValidMovesForPiece([row, col], state);
      for (const move of pseudoMoves) {
        const [toRow, toCol] = move.to;
        if (toRow === targetRow && toCol === targetCol) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * isSquareAttacked tanpa mempertimbangkan castling.
 * Digunakan oleh getKingMoves untuk menghindari infinite recursion
 * saat mengecek apakah square diserang untuk castling validity.
 */
function isSquareAttackedNoCastle(
  state: GameState,
  target: Position,
  byColor: Color,
): boolean {
  const [targetRow, targetCol] = target;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]![col];
      if (!piece || piece.color !== byColor) continue;

      if (piece.type === 'king') {
        // King: only check 8 adjacent squares (no castling attack)
        const [tRow, tCol] = target;
        const dr = Math.abs(row - tRow);
        const dc = Math.abs(col - tCol);
        if (dr <= 1 && dc <= 1 && (dr + dc) > 0) {
          return true;
        }
        continue;
      }

      const pseudoMoves = getValidMovesForPiece([row, col], state);
      for (const move of pseudoMoves) {
        const [toRow, toCol] = move.to;
        if (toRow === targetRow && toCol === targetCol) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Simulasi apply move pada copy state, return state baru.
 * Tidak mutasi state asli.
 */
export function applyMoveClone(state: GameState, move: Move): GameState {
  const newState = structuredClone(state);
  const { board } = newState;
  const [fromRow, fromCol] = move.from;
  const [toRow, toCol] = move.to;

  const piece = board[fromRow]?.[fromCol];
  if (!piece) return newState;

  // En passant capture
  if (move.isEnPassant) {
    const capturedRow = piece.color === 'white' ? toRow - 1 : toRow + 1;
    board[capturedRow]![toCol] = null;
  }

  // Castling
  if (move.isCastle) {
    const row = fromRow;
    if (toCol === 6) {
      board[row]![5] = board[row]![7] ?? null;
      board[row]![7] = null;
      if (board[row]![5]) board[row]![5]!.hasMoved = true;
    } else if (toCol === 2) {
      board[row]![3] = board[row]![0] ?? null;
      board[row]![0] = null;
      if (board[row]![3]) board[row]![3]!.hasMoved = true;
    }
  }

  // Pindahkan piece
  board[toRow]![toCol] = piece;
  board[fromRow]![fromCol] = null;
  piece.hasMoved = true;

  // Pawn promotion
  if (move.promotion) {
    board[toRow]![toCol] = { type: move.promotion, color: piece.color, hasMoved: true };
  }

  // Update en passant target
  if (piece.type === 'pawn' && Math.abs(toRow - fromRow) === 2) {
    newState.enPassantTarget = [(fromRow + toRow) / 2, fromCol];
  } else {
    newState.enPassantTarget = null;
  }

  // Update castle rights
  if (piece.type === 'king') {
    if (piece.color === 'white') {
      newState.castleRights.whiteKingSide = false;
      newState.castleRights.whiteQueenSide = false;
    } else {
      newState.castleRights.blackKingSide = false;
      newState.castleRights.blackQueenSide = false;
    }
  }
  if (piece.type === 'rook') {
    if (fromRow === 0 && fromCol === 0) newState.castleRights.whiteQueenSide = false;
    if (fromRow === 0 && fromCol === 7) newState.castleRights.whiteKingSide = false;
    if (fromRow === 7 && fromCol === 0) newState.castleRights.blackQueenSide = false;
    if (fromRow === 7 && fromCol === 7) newState.castleRights.blackKingSide = false;
  }

  // Update half-move clock
  if (piece.type === 'pawn' || move.captured) {
    newState.halfMoveClock = 0;
  } else {
    newState.halfMoveClock++;
  }

  // Toggle current player
  newState.currentPlayer = state.currentPlayer === 'white' ? 'black' : 'white';

  return newState;
}

/**
 * Generate semua legal moves untuk playerColor.
 * Legal = pseudo-move yang tidak membuat king sendiri jadi diserang (check).
 */
export function getLegalMovesForPlayer(
  state: GameState,
  playerColor: Color,
): Move[] {
  const legalMoves: Move[] = [];
  const enemyColor: Color = playerColor === 'white' ? 'black' : 'white';

  // Cari posisi king sendiri
  const kingPos = findKingPosition(state, playerColor);
  if (!kingPos) return []; // tidak ada king = tidak ada legal moves

  // Loop semua piece milik player
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]![col];
      if (!piece || piece.color !== playerColor) continue;

      // Dapatkan pseudo-moves untuk piece ini
      const pseudoMoves = getValidMovesForPiece([row, col], state);

      // Filter: hanya simpan move yang tidak membuat king jadi diserang
      for (const move of pseudoMoves) {
        const newState = applyMoveClone(state, move);
        const newKingPos = findKingPosition(newState, playerColor);
        if (!newKingPos) continue; // king hilang = tidak legal

        if (!isSquareAttacked(newState, newKingPos, enemyColor)) {
          legalMoves.push(move);
        }
      }
    }
  }

  return legalMoves;
}

// =============================================
// Move builder
// =============================================

function buildMove(
  state: GameState,
  from: Position,
  to: Position,
  piece: Piece,
  captured?: Piece,
  promotion?: PieceType,
): Move {
  const move: Move = {
    from,
    to,
    piece: { ...piece },
    captured: captured ?? null,
    timestamp: Date.now(),
  };

  if (promotion) {
    move.promotion = promotion;
  }

  // Generate SAN-like notation sederhana
  move.san = buildSAN(move, state);

  return move;
}

function buildSAN(move: Move, _state: GameState): string {
  const pieceSymbols: Record<PieceType, string> = {
    king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '',
  };
  const colLetters = 'abcdefgh';
  const [toRow, toCol] = move.to;
  const toColIdx = toCol ?? 0;
  const toRowIdx = toRow ?? 0;

  let san = pieceSymbols[move.piece.type];

  if (move.piece.type === 'pawn' && move.captured) {
    san += colLetters[(move.from[1] ?? 0)];
  }

  if (move.captured) {
    san += 'x';
  }

  san += (colLetters[toColIdx] ?? '?') + (8 - toRowIdx); // tujuan, misal e4

  const promo = move.promotion;
  if (promo) {
    san += '=' + (pieceSymbols[promo] ?? '?');
  }

  return san;
}

// =============================================
// GameEngine class
// =============================================

export class GameEngine {
  private state: GameState;

  constructor(initialState: GameState) {
    this.state = structuredClone(initialState);
  }

  applyMove(move: Move): GameState {
    const { board, currentPlayer } = this.state;
    const [fromRow, fromCol] = move.from;
    const [toRow, toCol] = move.to;

    const piece = board[fromRow]?.[fromCol];
    if (!piece) {
      throw new Error(`No piece at (${fromRow}, ${fromCol})`);
    }

    // En passant capture
    if (move.isEnPassant) {
      const capturedRow = piece.color === 'white' ? toRow - 1 : toRow + 1;
      board[capturedRow]![toCol] = null;
    }

    // Castling
    if (move.isCastle) {
      const row = fromRow;
      if (toCol === 6) {
        board[row]![5] = board[row]![7] ?? null;
        board[row]![7] = null;
        if (board[row]![5]) board[row]![5]!.hasMoved = true;
      } else if (toCol === 2) {
        board[row]![3] = board[row]![0] ?? null;
        board[row]![0] = null;
        if (board[row]![3]) board[row]![3]!.hasMoved = true;
      }
    }

    // Pindahkan piece
    board[toRow]![toCol] = piece;
    board[fromRow]![fromCol] = null;
    piece.hasMoved = true;

    // Pawn promotion
    if (move.promotion) {
      board[toRow]![toCol] = { type: move.promotion, color: piece.color, hasMoved: true };
    }

    // Update en passant target
    if (piece.type === 'pawn' && Math.abs(toRow - fromRow) === 2) {
      this.state.enPassantTarget = [(fromRow + toRow) / 2, fromCol];
    } else {
      this.state.enPassantTarget = null;
    }

    // Update castle rights
    if (piece.type === 'king') {
      if (piece.color === 'white') {
        this.state.castleRights.whiteKingSide = false;
        this.state.castleRights.whiteQueenSide = false;
      } else {
        this.state.castleRights.blackKingSide = false;
        this.state.castleRights.blackQueenSide = false;
      }
    }
    if (piece.type === 'rook') {
      if (fromRow === 0 && fromCol === 0) this.state.castleRights.whiteQueenSide = false;
      if (fromRow === 0 && fromCol === 7) this.state.castleRights.whiteKingSide = false;
      if (fromRow === 7 && fromCol === 0) this.state.castleRights.blackQueenSide = false;
      if (fromRow === 7 && fromCol === 7) this.state.castleRights.blackKingSide = false;
    }

    // Update half-move clock
    if (piece.type === 'pawn' || move.captured) {
      this.state.halfMoveClock = 0;
    } else {
      this.state.halfMoveClock++;
    }

    // Update move history
    this.state.moveHistory.push(move);

    // Toggle current player
    this.state.currentPlayer = currentPlayer === 'white' ? 'black' : 'white';

    return this.getState();
  }

  /**
   * Generate semua valid moves untuk color tertentu.
   */
  getValidMoves(color?: Color): Move[] {
    const targetColor = color ?? this.state.currentPlayer;
    const moves: Move[] = [];
    const { board } = this.state;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row]![col];
        if (!piece || piece.color !== targetColor) continue;
        const pieceMoves = getValidMovesForPiece([row, col], this.state);
        moves.push(...pieceMoves);
      }
    }

    return moves;
  }

  /**
   * Generate valid moves untuk piece di posisi tertentu (public wrapper).
   */
  getValidMovesAt(position: Position): Move[] {
    return getValidMovesForPiece(position, this.state);
  }

  /**
   * Generate semua legal moves untuk playerColor (dengan cek check).
   */
  getLegalMoves(playerColor?: Color): Move[] {
    const color = playerColor ?? this.state.currentPlayer;
    return getLegalMovesForPlayer(this.state, color);
  }

  getState(): GameState {
    return structuredClone(this.state);
  }

  static isInBounds(row: number, col: number): boolean {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }
}

// =============================================
// Perft — move path enumeration
// =============================================

/**
 * Perft: enumerate all leaf nodes at given depth using legal move generator.
 * Standard chess debugging function to validate move generation correctness.
 *
 * @param state  — initial game state
 * @param depth  — search depth (0 returns 1)
 * @returns total number of leaf nodes
 */
export function perft(state: GameState, depth: number): number {
  if (depth === 0) return 1;

  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);
  if (depth === 1) return legalMoves.length;

  let nodes = 0;
  for (const move of legalMoves) {
    const newState = applyMoveClone(state, move);
    nodes += perft(newState, depth - 1);
  }
  return nodes;
}

/**
 * PerftDivide: per-move node count for debugging.
 * Returns a map of move SAN → child node count, plus total.
 *
 * @param state  — initial game state
 * @param depth  — search depth (typically depth-1 is applied to show root moves)
 * @returns { moves: Record<string, number>, total: number }
 */
export function perftDivide(
  state: GameState,
  depth: number,
): { moves: Record<string, number>; total: number } {
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);
  const result: Record<string, number> = {};
  let total = 0;

  for (const move of legalMoves) {
    const newState = applyMoveClone(state, move);
    const childNodes = perft(newState, depth - 1);
    const san = move.san ?? `${posToSquare(move.from)}-${posToSquare(move.to)}`;
    result[san] = childNodes;
    total += childNodes;
  }

  return { moves: result, total };
}

// =============================================
// Game Status Detection (Checkmate, Stalemate)
// =============================================

/**
 * Check if a color's king is under attack (in check).
 *
 * @param state — current game state
 * @param color — color to check
 * @returns true if the king is under attack
 */
export function isInCheck(state: GameState, color: Color): boolean {
  const kingPos = findKingPosition(state, color);
  if (!kingPos) return false;
  const enemyColor = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(state, kingPos, enemyColor);
}

/**
 * Check if a color is in checkmate.
 * Checkmate: in check + no legal moves
 *
 * @param state — current game state
 * @param color — color to check
 * @returns true if color is checkmated
 */
export function isCheckmate(state: GameState, color: Color): boolean {
  const inCheck = isInCheck(state, color);
  const legalMoves = getLegalMovesForPlayer(state, color);
  return inCheck && legalMoves.length === 0;
}

/**
 * Check if a color is in stalemate.
 * Stalemate: NOT in check + no legal moves
 *
 * @param state — current game state
 * @param color — color to check
 * @returns true if color is stalemated
 */
export function isStalemate(state: GameState, color: Color): boolean {
  const inCheck = isInCheck(state, color);
  const legalMoves = getLegalMovesForPlayer(state, color);
  return !inCheck && legalMoves.length === 0;
}
