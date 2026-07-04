import { describe, it, expect } from 'vitest';
import { parseFEN } from '../fen';
import { perft, perftDivide } from '../engine/GameEngine';

// =============================================
// Perft tests — validate move generation correctness
// =============================================

describe('Perft - starting position', () => {
  const startFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  it('perft depth 0 should return 1', () => {
    const state = parseFEN(startFEN);
    expect(perft(state, 0)).toBe(1);
  });

  it('perft depth 1 should return 20', () => {
    const state = parseFEN(startFEN);
    expect(perft(state, 1)).toBe(20);
  });

  it('perft depth 2 should return 400', () => {
    const state = parseFEN(startFEN);
    expect(perft(state, 2)).toBe(400);
  });

  it('perft depth 3 should return 8902', () => {
    const state = parseFEN(startFEN);
    expect(perft(state, 3)).toBe(8902);
  });
});

describe('PerftDivide - starting position depth 3', () => {
  it('should show per-move node counts that sum to 8902', () => {
    const state = parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const divide = perftDivide(state, 3);

    // Total must match perft(state, 3)
    expect(divide.total).toBe(8902);

    // Should have 20 root moves
    const moveKeys = Object.keys(divide.moves);
    expect(moveKeys.length).toBe(20);

    // Print each move contribution
    console.log('PerftDivide depth 3 (start position):');
    for (const [san, count] of Object.entries(divide.moves).sort((a, b) => b[1] - a[1])) {
      console.log('  ' + san + ': ' + count);
    }
    console.log('  TOTAL: ' + divide.total);
  });
});

describe('Perft - Kiwipete position', () => {
  // Kiwipete: rich position with castling, en passant, promotions
  const kiwipete = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

  it('perft depth 1 = 48', () => {
    const state = parseFEN(kiwipete);
    expect(perft(state, 1)).toBe(48);
  });

  it('perft depth 2 = 2034', () => {
    const state = parseFEN(kiwipete);
    const result = perft(state, 2);
    expect(result).toBe(2034);
  });
});

describe('Perft - position with promotion', () => {
  // Position where pawn promotion is possible
  const promoFEN = '8/P6k/8/8/8/8/7K/8 w - - 0 1';

  it('perft depth 2 >= 4 (promotion to Q/R/B/N)', () => {
    const state = parseFEN(promoFEN);
    const divide = perftDivide(state, 2);
    expect(divide.total).toBeGreaterThanOrEqual(4);
  });
});
