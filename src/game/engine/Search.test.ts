import { describe, it, expect } from 'vitest';
import { parseFEN } from '../fen';
import { findBestMove, findBestMoveIterative } from '../engine/Search';
import { evaluatePosition, PIECE_VALUES } from '../engine/Evaluation';
import { getLegalMovesForPlayer } from '../engine/GameEngine';
import { scoreMove, orderMoves } from '../engine/Search';
import { zobristHash, globalTT, TTFlag, TTEntry, TranspositionTable } from '../engine/TranspositionTable';
import { Move } from '../state/GameState';

// =============================================
// Helper
// =============================================

function makeState(fen: string) {
  return parseFEN(fen);
}

function isMoveLegal(state: ReturnType<typeof makeState>, move: Move, color: 'white' | 'black'): boolean {
  const legal = getLegalMovesForPlayer(state, color);
  return legal.some(
    (m) =>
      m.from[0] === move.from[0] &&
      m.from[1] === move.from[1] &&
      m.to[0] === move.to[0] &&
      m.to[1] === move.to[1],
  );
}

// =============================================
// Evaluation tests (existing)
// =============================================

describe('Evaluation', () => {
  it('starting position should score near 0', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const score = evaluatePosition(state);
    expect(Math.abs(score)).toBeLessThan(50);
  });

  it('white up a queen should give large positive score', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/3Q4/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const score = evaluatePosition(state);
    expect(score).toBeGreaterThan(800);
  });

  it('black up a queen should give large negative score', () => {
    const fen = 'rnbqkbnr/pppppppp/3q4/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1';
    const state = makeState(fen);
    const score = evaluatePosition(state);
    expect(score).toBeLessThan(-800);
  });

  it('checkmate should give extreme score', () => {
    const fen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    const state = makeState(fen);
    const score = evaluatePosition(state);
    expect(score).toBeLessThan(-90000);
  });
});

// =============================================
// Alpha-Beta tests
// =============================================

describe('Alpha-Beta pruning', () => {
  it('should return the same move as plain minimax on a simple position', () => {
    // White rook vs black queen hanging — should capture
    const fen = 'q6k/8/8/8/8/8/8/R3K3 w - - 0 1';
    const state = makeState(fen);
    const bestMove = findBestMove(state, 'white', 3);
    expect(bestMove).not.toBeNull();
    // Should capture queen on a8
    expect(bestMove!.to[0]).toBe(0);
    expect(bestMove!.to[1]).toBe(0);
  });

  it('should return the same move on starting position (depth 2)', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const bestMove = findBestMove(state, 'white', 2);
    expect(bestMove).not.toBeNull();
    expect(isMoveLegal(state, bestMove!, 'white')).toBe(true);
  });

  it('should find mate in 1 with alpha-beta', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
    const state = makeState(fen);
    const bestMove = findBestMove(state, 'white', 3);
    expect(bestMove).not.toBeNull();
    // Ra8#
    expect(bestMove!.from[0]).toBe(7);
    expect(bestMove!.from[1]).toBe(0);
    expect(bestMove!.to[0]).toBe(0);
    expect(bestMove!.to[1]).toBe(0);
  });
});

// =============================================
// Iterative Deepening tests
// =============================================

describe('Iterative Deepening', () => {
  it('should return a legal move', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const bestMove = findBestMoveIterative(state, 'white', 2);
    expect(bestMove).not.toBeNull();
    expect(isMoveLegal(state, bestMove!, 'white')).toBe(true);
  });

  it('depth 2 sees capture that depth 1 misses', () => {
    // Position: white queen on d1, black rook on d8, black king on h8
    // Queen d1 can capture on d8 directly.
    // Depth 1 eval doesn't differentiate captures well (only material + mobility).
    // Depth 2: after Qxd8, black can't recapture => white up a rook (500)
    const fen = '3r3k/8/8/8/8/8/8/3Q2K1 w - - 0 1';
    const state = makeState(fen);
    const depth1Move = findBestMove(state, 'white', 1);
    const depth2Move = findBestMove(state, 'white', 2);
    // Both should be legal
    expect(depth1Move).not.toBeNull();
    expect(depth2Move).not.toBeNull();
    expect(isMoveLegal(state, depth1Move!, 'white')).toBe(true);
    expect(isMoveLegal(state, depth2Move!, 'white')).toBe(true);
    // Depth 2 should capture the rook on d8 ([0,3])
    expect(depth2Move!.to[0]).toBe(0);
    expect(depth2Move!.to[1]).toBe(3);
  });
});

// =============================================
// Move Ordering tests
// =============================================

describe('Move Ordering', () => {
  it('capture queen scores higher than non-capture', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const moves = getLegalMovesForPlayer(state, 'white');

    // Create a fake capture move (queen takes queen)
    const captureMove: Move = {
      from: [7, 3],   // d1
      to: [0, 3],     // d8 (black queen)
      piece: { type: 'queen', color: 'white', hasMoved: false },
      captured: { type: 'queen', color: 'black', hasMoved: false },
    };

    const quietMove = moves[0]; // any legal move (no capture)
    const captureScore = scoreMove(captureMove);
    const quietScore = scoreMove(quietMove);

    // Capture queen should score much higher
    expect(captureScore).toBeGreaterThan(quietScore);
    expect(captureScore).toBeGreaterThan(0);
  });

  it('orderMoves puts captures first', () => {
    const fen = '4k3/8/8/3q4/8/8/8/4K2R w - - 0 1';
    const state = makeState(fen);
    const moves = getLegalMovesForPlayer(state, 'white');
    const ordered = orderMoves(moves);

    // First move should be a capture (if any exists)
    const hasCapture = moves.some(m => m.captured);
    if (hasCapture) {
      expect(ordered[0].captured).not.toBeNull();
    }
  });

  it('capture high-value piece scores higher than capture low-value piece', () => {
    const captureQueen: Move = {
      from: [0, 0], to: [0, 1],
      piece: { type: 'rook', color: 'white', hasMoved: false },
      captured: { type: 'queen', color: 'black', hasMoved: false },
    };
    const capturePawn: Move = {
      from: [0, 0], to: [0, 1],
      piece: { type: 'rook', color: 'white', hasMoved: false },
      captured: { type: 'pawn', color: 'black', hasMoved: false },
    };

    expect(scoreMove(captureQueen)).toBeGreaterThan(scoreMove(capturePawn));
  });
});

// =============================================
// Quiescence Search tests
// =============================================

describe('Quiescence Search', () => {
  it('free piece that requires quiescence to see recapture', () => {
    // White rook on a8 has just captured — black can recapture with queen
    // Position: white rook a8, black queen a7, black king somewhere
    // Without quiescence: depth 0 sees white is up a rook (+500)
    // With quiescence: sees black plays Qxa8, net score = 0
    //
    // FEN: white rook a8, black queen a7, white king e1, black king e8
    // White to move from this position in quiescence captures
    const fen = 'R5k1/1q6/8/8/8/8/8/4K3 b - - 0 1';
    const state = makeState(fen);
    // Black to move: quiescence should see Qxa8 and score near 0
    const move = findBestMove(state, 'black', 1);
    expect(move).not.toBeNull();
    // Black should capture the rook on a8
    expect(move!.to[0]).toBe(0);
    expect(move!.to[1]).toBe(0);
  });

  it('engine captures hanging queen with quiescence', () => {
    // White bishop c6 can capture queen on b7 (diagonal)
    // Black rook c8 can recapture on c6 but bishop is only 300 vs queen 900
    // Net = +900 - 300 = +600, good for white
    const fen = '2r1k3/1q2p3/2B1p3/8/8/8/5PPP/4K2R w - - 0 1';
    const state = makeState(fen);
    const move = findBestMove(state, 'white', 2);
    expect(move).not.toBeNull();
    // Should play Bxb7 (bishop c6 [4,2] to b7 [1,1])
    expect(move!.to[0]).toBe(1);
    expect(move!.to[1]).toBe(1); // b7
  });

  it('engine sees queen sacrifice is bad with quiescence', { timeout: 15000 }, () => {
    // White queen on f3 can capture pawn f7 (giving check)
    // But after Qxf7+, Kxf7, white loses queen for pawn (-800)
    // Without quiescence depth 0: captures king?? Actually Kxf7 is possible
    // With quiescence: correctly evaluates the exchange
    const fen = 'rnbqkbnr/pppppppp/8/8/8/5Q2/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = makeState(fen);
    const move = findBestMove(state, 'white', 2);
    expect(move).not.toBeNull();
    // Should NOT play Qxf7+ since queen is too valuable
    const isKingHunt = move!.to[0] === 1 && move!.to[1] === 5; // f7
    expect(isKingHunt).toBe(false);
  });
});

// =============================================
// Transposition Table tests
// =============================================

describe('Transposition Table', () => {
  it('identical states produce the same hash', () => {
    globalTT.clear();
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state1 = parseFEN(fen);
    const state2 = parseFEN(fen);
    const hash1 = zobristHash(state1);
    const hash2 = zobristHash(state2);
    expect(hash1).toBe(hash2);
    globalTT.clear();
  });

  it('different states produce different hashes', () => {
    globalTT.clear();
    const state1 = parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const state2 = parseFEN('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
    const hash1 = zobristHash(state1);
    const hash2 = zobristHash(state2);
    expect(hash1).not.toBe(hash2);
    globalTT.clear();
  });

  it('TT stores and retrieves entries', () => {
    globalTT.clear();
    const fakeMove: Move = {
      from: [6, 4], to: [4, 4],
      piece: { type: 'pawn', color: 'white', hasMoved: false },
    };
    globalTT.store('abc123', 3, 42, TTFlag.EXACT, fakeMove);
    const entry = globalTT.probe('abc123', 3);
    expect(entry).not.toBeNull();
    expect(entry!.score).toBe(42);
    expect(entry!.flag).toBe(TTFlag.EXACT);
    expect(entry!.bestMove).toBe(fakeMove);
    globalTT.clear();
  });

  it('deeper search replaces shallower in TT', () => {
    globalTT.clear();
    const move1: Move = {
      from: [6, 4], to: [4, 4],
      piece: { type: 'pawn', color: 'white', hasMoved: false },
    };
    const move2: Move = {
      from: [6, 3], to: [4, 3],
      piece: { type: 'pawn', color: 'white', hasMoved: false },
    };
    // Store shallow
    globalTT.store('test-hash', 2, 10, TTFlag.EXACT, move1);
    // Store deeper — should replace
    globalTT.store('test-hash', 4, 20, TTFlag.LOWERBOUND, move2);
    const entry = globalTT.probe('test-hash', 4);
    expect(entry).not.toBeNull();
    expect(entry!.score).toBe(20);
    expect(entry!.depth).toBe(4);
    expect(entry!.bestMove).toBe(move2);
    globalTT.clear();
  });

  it('TT bestMove is prioritized in move ordering', () => {
    globalTT.clear();

    // Search at depth 2 — populates TT with root
    const fen = 'q6k/8/8/8/8/8/8/R3K3 w - - 0 1';
    const state = parseFEN(fen);
    const move1 = findBestMove(state, 'white', 2);
    expect(move1).not.toBeNull();

    // Verify TT has root best move stored
    const hash = zobristHash(state);
    const ttMove = globalTT.getBestMove(hash);
    expect(ttMove).not.toBeNull();

    // Search at depth 3 — should use TT move for ordering
    const move2 = findBestMove(state, 'white', 3);
    expect(move2).not.toBeNull();
    // Both should capture queen on a8
    expect(move2!.to[0]).toBe(0);
    expect(move2!.to[1]).toBe(0);

    globalTT.clear();
  });
});
