import { GameState, Piece } from '../state/GameState';

/**
 * Serialize GameState ke FEN string.
 *
 * FEN format:
 *   "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
 */
export function serializeFEN(state: GameState): string {
  const parts: string[] = [];

  // 1. Board placement
  parts.push(serializeBoard(state.board));

  // 2. Side to move
  parts.push(state.currentPlayer === 'white' ? 'w' : 'b');

  // 3. Castling rights
  parts.push(serializeCastling(state.castleRights));

  // 4. En passant target
  parts.push(serializeEnPassant(state.enPassantTarget));

  // 5. Halfmove clock
  parts.push(String(state.halfMoveClock));

  // 6. Fullmove number
  parts.push(String(state.fullMoveNumber ?? 1));

  return parts.join(' ');
}

function serializeBoard(board: (Piece | null)[][]): string {
  const ranks: string[] = [];

  for (let row = 0; row < 8; row++) {
    let rank = '';
    let emptyCount = 0;

    for (let col = 0; col < 8; col++) {
      const piece = board[row]![col];

      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rank += String(emptyCount);
          emptyCount = 0;
        }
        rank += pieceToChar(piece);
      }
    }

    if (emptyCount > 0) {
      rank += String(emptyCount);
    }

    ranks.push(rank);
  }

  return ranks.join('/');
}

function pieceToChar(piece: Piece): string {
  const charMap: Record<string, string> = {
    king: 'k',
    queen: 'q',
    rook: 'r',
    bishop: 'b',
    knight: 'n',
    pawn: 'p',
  };

  const char = charMap[piece.type] ?? '?';
  return piece.color === 'white' ? char.toUpperCase() : char;
}

function serializeCastling(castle: { whiteKingSide: boolean; whiteQueenSide: boolean; blackKingSide: boolean; blackQueenSide: boolean }): string {
  let result = '';

  if (castle.whiteKingSide) result += 'K';
  if (castle.whiteQueenSide) result += 'Q';
  if (castle.blackKingSide) result += 'k';
  if (castle.blackQueenSide) result += 'q';

  return result || '-';
}

function serializeEnPassant(target: [number, number] | null): string {
  if (!target) return '-';

  const [row, col] = target;
  const file = String.fromCharCode('a'.charCodeAt(0) + col);
  const rank = String(8 - row);

  return file + rank;
}
