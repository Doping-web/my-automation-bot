export type Color = 'white' | 'black';

export type PieceType =
  | 'king'
  | 'queen'
  | 'rook'
  | 'bishop'
  | 'knight'
  | 'pawn';

export interface Piece {
  type: PieceType;
  color: Color;
  hasMoved: boolean;
}

export interface CastleRights {
  whiteKingSide: boolean;
  whiteQueenSide: boolean;
  blackKingSide: boolean;
  blackQueenSide: boolean;
}

export interface Move {
  from: [number, number]; // [row, col]
  to: [number, number];
  piece: Piece;
  captured?: Piece | null;
  promotion?: PieceType;
  isCastle?: boolean;
  isEnPassant?: boolean;
  san?: string; // optional: notation
  timestamp?: number;
}

export type GameStatus = 'ongoing' | 'check' | 'checkmate' | 'stalemate' | 'draw';

export interface Player {
  id: string;
  color: Color;
  name?: string;
}

export interface GameState {
  gameId: string;
  board: (Piece | null)[][]; // 8x8
  players: [Player, Player];
  currentPlayer: Color;
  status: GameStatus;
  moveHistory: Move[];
  halfMoveClock: number;
  enPassantTarget: [number, number] | null;
  castleRights: CastleRights;
  winner: Color | 'draw' | null;
  fullMoveNumber?: number;
}

// --- Board Setup Helper ---

export function createInitialBoard(): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));

  const backRank: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  // Row 0 = rank 8 (black), Row 7 = rank 1 (white)
  for (let col = 0; col < 8; col++) {
    board[0]![col] = { type: backRank[col]!, color: 'black', hasMoved: false };
    board[1]![col] = { type: 'pawn', color: 'black', hasMoved: false };
    board[6]![col] = { type: 'pawn', color: 'white', hasMoved: false };
    board[7]![col] = { type: backRank[col]!, color: 'white', hasMoved: false };
  }

  return board;
}
