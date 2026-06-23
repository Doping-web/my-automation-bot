import { GameState, Piece, PieceType, Color, CastleRights, Player } from '../state/GameState';

/**
 * Parse FEN string ke GameState.
 *
 * FEN format:
 *   "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
 *
 * Fields:
 *   1. Board placement (rank 8 to rank 1)
 *   2. Side to move (w/b)
 *   3. Castling rights (KQkq, - for none)
 *   4. En passant target (e.g. e3, - for none)
 *   5. Halfmove clock
 *   6. Fullmove number
 */
export function parseFEN(fen: string): GameState {
  const parts = fen.trim().split(/\s+/);

  if (parts.length < 6) {
    throw new Error(`Invalid FEN: expected 6 fields, got ${parts.length}`);
  }

  const boardStr = parts[0]!;
  const sideToMove = parts[1]!;
  const castlingStr = parts[2]!;
  const enPassantStr = parts[3]!;
  const halfMoveStr = parts[4]!;
  const fullMoveStr = parts[5]!;

  // 1. Parse board
  const board: (Piece | null)[][] = parseBoardPlacement(boardStr);

  // 2. Side to move
  const currentPlayer: Color = sideToMove === 'w' ? 'white' : 'black';

  // 3. Castling rights
  const castleRights: CastleRights = parseCastlingRights(castlingStr);

  // 4. En passant target
  const enPassantTarget: [number, number] | null = parseEnPassant(enPassantStr);

  // 5. Halfmove clock
  const halfMoveClock = parseInt(halfMoveStr, 10) || 0;

  // 6. Fullmove number (simpan di gameId untuk referensi)
  const fullMoveNumber = parseInt(fullMoveStr, 10) || 1;

  // Buat players dari piece yang ada di board
  const players = inferPlayers(board, currentPlayer);

  const gameState: GameState = {
    gameId: `fen-${fen.replace(/\s+/g, '_')}`,
    board,
    players,
    currentPlayer,
    status: 'ongoing',
    moveHistory: [],
    halfMoveClock,
    enPassantTarget,
    castleRights,
    winner: null,
    fullMoveNumber: fullMoveNumber,
  };

  return gameState;
}

function parseBoardPlacement(boardStr: string): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));

  const ranks = boardStr.split('/');
  if (ranks.length !== 8) {
    throw new Error(`Invalid FEN board: expected 8 ranks, got ${ranks.length}`);
  }

  for (let rankIdx = 0; rankIdx < 8; rankIdx++) {
    const rank = ranks[rankIdx]!;
    let col = 0;

    for (const char of rank) {
      if (col >= 8) {
        throw new Error(`Invalid FEN: rank ${8 - rankIdx} has more than 8 squares`);
      }

      if (char >= '1' && char <= '8') {
        col += parseInt(char, 10);
      } else {
        const piece = charToPiece(char);
        board[rankIdx]![col] = piece;
        col++;
      }
    }

    if (col !== 8) {
      throw new Error(`Invalid FEN: rank ${8 - rankIdx} has ${col} squares, expected 8`);
    }
  }

  return board;
}

function charToPiece(char: string): Piece {
  const color: Color = char === char.toUpperCase() ? 'white' : 'black';

  const typeMap: Record<string, PieceType> = {
    k: 'king',
    q: 'queen',
    r: 'rook',
    b: 'bishop',
    n: 'knight',
    p: 'pawn',
  };

  const type = typeMap[char.toLowerCase()];
  if (!type) {
    throw new Error(`Invalid FEN piece character: "${char}"`);
  }

  return { type, color, hasMoved: false };
}

function parseCastlingRights(str: string): CastleRights {
  if (str === '-') {
    return { whiteKingSide: false, whiteQueenSide: false, blackKingSide: false, blackQueenSide: false };
  }

  return {
    whiteKingSide: str.includes('K'),
    whiteQueenSide: str.includes('Q'),
    blackKingSide: str.includes('k'),
    blackQueenSide: str.includes('q'),
  };
}

function parseEnPassant(str: string): [number, number] | null {
  if (str === '-') return null;

  if (str.length !== 2) {
    throw new Error(`Invalid en passant target: "${str}"`);
  }

  const col = str.charCodeAt(0) - 'a'.charCodeAt(0); // a=0, b=1, ...
  const row = 8 - parseInt(str[1]!, 10); // rank 1 = row 7, rank 8 = row 0

  if (col < 0 || col > 7 || row < 0 || row > 7) {
    throw new Error(`Invalid en passant target: "${str}"`);
  }

  return [row, col];
}

function inferPlayers(board: (Piece | null)[][], currentPlayer: Color): [Player, Player] {
  // Cari king untuk masing-masing warna
  const whiteKing = findKing(board, 'white');
  const blackKing = findKing(board, 'black');

  const white: Player = {
    id: 'white',
    color: 'white',
    name: 'White',
  };

  const black: Player = {
    id: 'black',
    color: 'black',
    name: 'Black',
  };

  return [white, black];
}

function findKing(board: (Piece | null)[][], color: Color): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row]![col];
      if (piece && piece.type === 'king' && piece.color === color) {
        return true;
      }
    }
  }
  throw new Error(`King not found for color: ${color}`);
}
