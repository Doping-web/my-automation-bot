import { describe, it, expect } from 'vitest';
import { parseFEN, serializeFEN } from '../fen';
import {
  getLegalMovesForPlayer,
  getValidMovesForPiece,
  findKingPosition,
  isSquareAttacked,
} from '../engine/GameEngine';
import { GameState, Player, createInitialBoard, Move } from '../state/GameState';
import { coord, posToSquare, squareToPos } from '../coord';

// =============================================
// Helper
// =============================================

function makeState(fen: string): GameState {
  return parseFEN(fen);
}

function makeEmptyState(): GameState {
  const board: ReturnType<typeof createInitialBoard> = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));
  return {
    gameId: 'test',
    board,
    players: [
      { id: 'w', color: 'white', name: 'White' },
      { id: 'b', color: 'black', name: 'Black' },
    ],
    currentPlayer: 'white',
    status: 'ongoing',
    moveHistory: [],
    halfMoveClock: 0,
    enPassantTarget: null,
    castleRights: { whiteKingSide: false, whiteQueenSide: false, blackKingSide: false, blackQueenSide: false },
    winner: null,
  };
}

type Position = [number, number];

// =============================================
// FEN Parser tests
// =============================================

describe('FenParser', () => {
  it('should parse starting position', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = parseFEN(fen);

    expect(state.currentPlayer).toBe('white');
    expect(state.castleRights).toBeDefined();
    expect(state.castleRights!.whiteKingSide).toBe(true);
    expect(state.castleRights!.whiteQueenSide).toBe(true);
    expect(state.castleRights!.blackKingSide).toBe(true);
    expect(state.castleRights!.blackQueenSide).toBe(true);
    expect(state.enPassantTarget).toBeNull();
    expect(state.halfMoveClock).toBe(0);
  });

  it('should parse black to move', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const state = parseFEN(fen);

    expect(state.currentPlayer).toBe('black');
    expect(state.enPassantTarget).toEqual([5, 4]); // e3 = [5, 4]
  });

  it('should parse castling rights partial', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w Kq - 0 1';
    const state = parseFEN(fen);

    expect(state.castleRights!.whiteKingSide).toBe(true);
    expect(state.castleRights!.whiteQueenSide).toBe(false);
    expect(state.castleRights!.blackKingSide).toBe(false);
    expect(state.castleRights!.blackQueenSide).toBe(true);
  });

  it('should parse no castling', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1';
    const state = parseFEN(fen);

    expect(state.castleRights!.whiteKingSide).toBe(false);
    expect(state.castleRights!.whiteQueenSide).toBe(false);
    expect(state.castleRights!.blackKingSide).toBe(false);
    expect(state.castleRights!.blackQueenSide).toBe(false);
  });

  it('should throw on invalid FEN (too few fields)', () => {
    expect(() => parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w')).toThrow();
  });

  it('should throw on invalid piece character', () => {
    expect(() => parseFEN('xnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toThrow();
  });
});

// =============================================
// FEN Serializer tests
// =============================================

describe('FenSerializer', () => {
  it('should serialize starting position back to FEN', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = parseFEN(fen);
    const serialized = serializeFEN(state);
    expect(serialized).toBe(fen);
  });

  it('should serialize position with en passant', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const state = parseFEN(fen);
    const serialized = serializeFEN(state);
    expect(serialized).toBe(fen);
  });

  it('should round-trip serialize to parse to serialize', () => {
    const original = 'rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2';
    const state1 = parseFEN(original);
    const serialized1 = serializeFEN(state1);
    const state2 = parseFEN(serialized1);
    const serialized2 = serializeFEN(state2);

    expect(serialized1).toBe(original);
    expect(serialized2).toBe(original);
  });
});

// =============================================
// Legal moves - starting position
// =============================================

describe('Legal moves - starting position', () => {
  const startingFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  it('should have exactly 20 legal moves for white', () => {
    const state = parseFEN(startingFEN);
    const legal = getLegalMovesForPlayer(state, 'white');
    expect(legal.length).toBe(20);
  });

  it('should have exactly 20 legal moves for black', () => {
    const state = parseFEN(startingFEN);
    const legal = getLegalMovesForPlayer(state, 'black');
    expect(legal.length).toBe(20);
  });

  it('white pawn e2 should have e3 and e4', () => {
    const state = parseFEN(startingFEN);
    const legal = getLegalMovesForPlayer(state, 'white');
    const e2Moves = legal.filter(
      (m) => m.piece.type === 'pawn' && m.from[0] === coord.e2[0] && m.from[1] === coord.e2[1],
    );
    const targets = e2Moves.map((m) => posToSquare(m.to)).sort();
    expect(targets).toEqual(['e3', 'e4']);
  });

  it('white knight g1 should have f3 and h3', () => {
    const state = parseFEN(startingFEN);
    const legal = getLegalMovesForPlayer(state, 'white');
    const g1Moves = legal.filter(
      (m) => m.piece.type === 'knight' && m.from[0] === coord.g1[0] && m.from[1] === coord.g1[1],
    );
    const targets = g1Moves.map((m) => posToSquare(m.to)).sort();
    expect(targets).toEqual(['f3', 'h3']);
  });

  it('bishop c1 should have 0 moves (blocked by own pieces)', () => {
    const state = parseFEN(startingFEN);
    const pseudo = getValidMovesForPiece(coord.c1, state);
    const legal = getLegalMovesForPlayer(state, 'white');
    const c1Legal = legal.filter((m) => m.from[0] === coord.c1[0] && m.from[1] === coord.c1[1]);

    expect(pseudo.length).toBe(0);
    expect(c1Legal.length).toBe(0);
  });
});

// =============================================
// Self-check rejection
// =============================================

describe('Self-check rejection', () => {
  it('should not allow moving pinned piece that exposes king', () => {
    // White king d1 [7,3], white bishop d2 [6,3], black rook d8 [0,3]
    // Bishop terpinned: kalau jalan, king kena rook
    const state = makeEmptyState();
    state.board[0]![3] = { type: 'rook', color: 'black', hasMoved: false };   // d8
    state.board[6]![3] = { type: 'bishop', color: 'white', hasMoved: false };  // d2
    state.board[7]![3] = { type: 'king', color: 'white', hasMoved: false };    // d1

    const legal = getLegalMovesForPlayer(state, 'white');
    // Bishop di d2 tidak boleh bergerak (terpinned oleh rook d8 ke king d1)
    const dBishopMoves = legal.filter(
      (m) => m.piece.type === 'bishop' && m.from[0] === 6 && m.from[1] === 3,
    );
    expect(dBishopMoves.length).toBe(0);
  });

  it('should not allow king to move into check', () => {
    // White king e1, black rook e8 - king tidak boleh ke e2
    const state = makeEmptyState();
    state.board[0]![4] = { type: 'rook', color: 'black', hasMoved: false };  // e8
    state.board[7]![4] = { type: 'king', color: 'white', hasMoved: false };  // e1

    const legal = getLegalMovesForPlayer(state, 'white');
    const kingMoves = legal.filter((m) => m.piece.type === 'king');
    // King e1 bisa ke: d1[7,3], d2[6,3], f1[7,5], f2[6,5] (e2 dilarang karena diserang rook e8)
    const targets = kingMoves.map((m) => `${m.to[0]},${m.to[1]}`).sort();
    expect(targets).not.toContain('6,4'); // e2 = [6,4] dilarang
  });
});

// =============================================
// Checkmate detection
// =============================================

describe('Checkmate - Fool\'s Mate', () => {
  it('should detect checkmate (Fool\'s Mate position)', () => {
    // Fool's Mate: 1. f3 e5 2. g4 Qh4#
    const foolsMateFEN =
      'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    const state = parseFEN(foolsMateFEN);

    // White to move - king is in check by Qh4, no legal moves
    const legal = getLegalMovesForPlayer(state, 'white');

    // Verify king is in check
    const kingPos = findKingPosition(state, 'white');
    expect(kingPos).not.toBeNull();
    if (kingPos) {
      expect(isSquareAttacked(state, kingPos, 'black')).toBe(true);
    }

    // No legal moves = checkmate
    expect(legal.length).toBe(0);
  });
});

// =============================================
// Helper function tests
// =============================================

describe('Helper functions', () => {
  it('findKingPosition should find white king', () => {
    const state = parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const pos = findKingPosition(state, 'white');
    expect(pos).toEqual(coord.e1);
  });

  it('findKingPosition should find black king', () => {
    const state = parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const pos = findKingPosition(state, 'black');
    expect(pos).toEqual(coord.e8);
  });

  it('findKingPosition should return null if king missing', () => {
    const state = makeEmptyState();
    const pos = findKingPosition(state, 'white');
    expect(pos).toBeNull();
  });

  it('isSquareAttacked - rook attacks along rank and file', () => {
    const state = makeEmptyState();
    state.board[4]![0] = { type: 'rook', color: 'white', hasMoved: false }; // a4

    expect(isSquareAttacked(state, [4, 7], 'white')).toBe(true);  // h4 (same rank)
    expect(isSquareAttacked(state, [0, 0], 'white')).toBe(true);  // a8 (same file)
    expect(isSquareAttacked(state, [5, 1], 'white')).toBe(false); // b3 (not same rank/file)
  });

  it('isSquareAttacked - bishop attacks diagonal', () => {
    const state = makeEmptyState();
    state.board[4]![4] = { type: 'bishop', color: 'white', hasMoved: false }; // e4

    expect(isSquareAttacked(state, [2, 6], 'white')).toBe(true);  // g6 (diagonal)
    expect(isSquareAttacked(state, [4, 7], 'white')).toBe(false); // h4 (not diagonal)
  });
});

// =============================================
// FEN round-trip
// =============================================

describe('FEN round-trip', () => {
  it('should preserve legal move count after round-trip', () => {
    const originalFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state1 = parseFEN(originalFEN);
    const moves1 = getLegalMovesForPlayer(state1, 'white').length;

    const serialized = serializeFEN(state1);
    const state2 = parseFEN(serialized);
    const moves2 = getLegalMovesForPlayer(state2, 'white').length;

    expect(moves1).toBe(20);
    expect(moves2).toBe(20);
  });

  it('should handle complex middle-game FEN', () => {
    const fen = 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6';
    const state = parseFEN(fen);
    const serialized = serializeFEN(state);
    expect(serialized).toBe(fen);

    const legal = getLegalMovesForPlayer(state, 'white');
    expect(legal.length).toBeGreaterThan(20);
  });
});
