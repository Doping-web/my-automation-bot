import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  evaluatePositionAsync,
  evaluatePositionCached,
  buildGameStateSequence,
  PositionEval,
  formatEvalScore,
  evalScoreToBarPercentage,
  getStateAtMoveIndex,
} from './AnalysisMode';
import { GameState, createInitialBoard } from '../state/GameState';
import { getAIWorkerManager } from './AIWorkerManager';
import { PgnMove } from '../pgn/PgnTypes';

// Mock AIWorkerManager
vi.mock('./AIWorkerManager', () => ({
  getAIWorkerManager: vi.fn(),
}));

describe('AnalysisMode', () => {
  let initialState: GameState;

  beforeEach(() => {
    initialState = {
      gameId: 'test',
      board: createInitialBoard(),
      players: [
        { id: 'p1', color: 'white' },
        { id: 'p2', color: 'black' },
      ],
      currentPlayer: 'white',
      status: 'ongoing',
      moveHistory: [],
      halfMoveClock: 0,
      enPassantTarget: null,
      castleRights: {
        whiteKingSide: true,
        whiteQueenSide: true,
        blackKingSide: true,
        blackQueenSide: true,
      },
      winner: null,
    };
  });

  describe('evaluatePositionAsync', () => {
    it('should evaluate position and cache result', async () => {
      const cache = new Map<string, PositionEval>();
      const mockWorker = {
        searchForBestMove: vi.fn().mockResolvedValue({ san: 'e4', from: [6, 4], to: [4, 4] }),
      };
      vi.mocked(getAIWorkerManager).mockReturnValue(mockWorker as any);

      const result = await evaluatePositionAsync(initialState, cache, 2);

      expect(result).toBeDefined();
      expect(result.score).toBeDefined();
      expect(result.bestMove).toBeDefined();
      expect(result.depth).toBe(2);
      expect(result.timestamp).toBeDefined();
      expect(cache.size).toBe(1);
    });

    it('should return cached result on second call', async () => {
      const cache = new Map<string, PositionEval>();
      const mockWorker = {
        searchForBestMove: vi.fn().mockResolvedValue({ san: 'e4', from: [6, 4], to: [4, 4] }),
      };
      vi.mocked(getAIWorkerManager).mockReturnValue(mockWorker as any);

      // First call
      const result1 = await evaluatePositionAsync(initialState, cache, 2);
      const callCount1 = mockWorker.searchForBestMove.mock.calls.length;

      // Second call (should use cache)
      const result2 = await evaluatePositionAsync(initialState, cache, 2);
      const callCount2 = mockWorker.searchForBestMove.mock.calls.length;

      expect(result1).toEqual(result2);
      expect(callCount2).toBe(callCount1); // No additional worker calls
    });

    it('should fallback to sync eval on worker error', async () => {
      const cache = new Map<string, PositionEval>();
      const mockWorker = {
        searchForBestMove: vi.fn().mockRejectedValue(new Error('Worker timeout')),
      };
      vi.mocked(getAIWorkerManager).mockReturnValue(mockWorker as any);

      const result = await evaluatePositionAsync(initialState, cache, 3);

      expect(result).toBeDefined();
      expect(result.score).toBeDefined();
      // Fallback should use depth-1 (2)
      expect(result.depth).toBeLessThanOrEqual(2);
    });

    it('should handle concurrent evaluations with cache', async () => {
      const cache = new Map<string, PositionEval>();
      const mockWorker = {
        searchForBestMove: vi.fn().mockResolvedValue({ san: 'e4', from: [6, 4], to: [4, 4] }),
      };
      vi.mocked(getAIWorkerManager).mockReturnValue(mockWorker as any);

      // Fire both requests concurrently
      const [result1, result2] = await Promise.all([
        evaluatePositionAsync(initialState, cache, 2),
        evaluatePositionAsync(initialState, cache, 2),
      ]);

      // Both should have same eval data (timestamps may differ slightly due to race)
      expect(result1.score).toBe(result2.score);
      expect(result1.depth).toBe(result2.depth);
      expect(cache.size).toBe(1);
    });
  });

  describe('evaluatePositionCached', () => {
    it('should evaluate synchronously and cache', () => {
      const cache = new Map<string, PositionEval>();

      const result = evaluatePositionCached(initialState, cache, 2);

      expect(result).toBeDefined();
      expect(result.score).toBeDefined();
      expect(result.depth).toBe(2);
      expect(cache.size).toBe(1);
    });

    it('should return cached value on second call', () => {
      const cache = new Map<string, PositionEval>();

      const result1 = evaluatePositionCached(initialState, cache, 2);
      const result2 = evaluatePositionCached(initialState, cache, 2);

      expect(result1).toEqual(result2);
      expect(cache.size).toBe(1);
    });
  });

  describe('buildGameStateSequence', () => {
    it('should build state sequence from PGN moves', () => {
      const pgnMoves: PgnMove[] = [{ san: 'e4' }, { san: 'e5' }, { san: 'Nf3' }];

      const sequence = buildGameStateSequence(initialState, pgnMoves);

      expect(sequence).toHaveLength(4); // initial + 3 moves
      expect(sequence[0]).toEqual(initialState);
      expect(sequence[1]!.currentPlayer).toBe('black');
      expect(sequence[2]!.currentPlayer).toBe('white');
    });

    it('should stop at invalid move', () => {
      const pgnMoves: PgnMove[] = [{ san: 'e4' }, { san: 'INVALID' }];

      const sequence = buildGameStateSequence(initialState, pgnMoves);

      expect(sequence).toHaveLength(2); // initial + 1 valid move
    });
  });

  describe('formatEvalScore', () => {
    it('should format positive score', () => {
      expect(formatEvalScore(350)).toBe('+3.5');
    });

    it('should format negative score', () => {
      expect(formatEvalScore(-120)).toBe('-1.2');
    });

    it('should format zero', () => {
      expect(formatEvalScore(0)).toBe('0.0');
    });
  });

  describe('evalScoreToBarPercentage', () => {
    it('should return 1.0 for +300 (white winning)', () => {
      expect(evalScoreToBarPercentage(300)).toBe(1.0);
    });

    it('should return -1.0 for -300 (black winning)', () => {
      expect(evalScoreToBarPercentage(-300)).toBe(-1.0);
    });

    it('should return 0 for equal position', () => {
      expect(evalScoreToBarPercentage(0)).toBe(0);
    });

    it('should clamp values > 300', () => {
      const result = evalScoreToBarPercentage(999);
      expect(result).toBe(1.0);
    });
  });

  describe('getStateAtMoveIndex', () => {
    it('should return correct state at index', () => {
      const states = [initialState, initialState, initialState];

      const result = getStateAtMoveIndex(states, 1);

      expect(result).toEqual(initialState);
    });

    it('should clamp negative index to 0', () => {
      const states = [initialState, initialState];

      const result = getStateAtMoveIndex(states, -5);

      expect(result).toEqual(states[0]);
    });

    it('should clamp out-of-range index to last', () => {
      const states = [initialState, initialState];

      const result = getStateAtMoveIndex(states, 999);

      expect(result).toEqual(states[1]);
    });
  });
});
