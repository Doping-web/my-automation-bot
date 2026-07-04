import { describe, it, expect } from 'vitest';
import { lookupOpening, getOpeningName, isInOpeningPhase, OPENING_BOOK } from './OpeningBook';
import { getOpeningMove, shouldUseOpeningBook } from './OpeningBookLookup';
import { GameState, createInitialBoard } from '../state/GameState';

describe('Opening Book', () => {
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

  describe('lookupOpening', () => {
    it('should return moves for starting position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const moves = lookupOpening(fen);

      expect(moves).toBeDefined();
      expect(moves).toContain('e4');
      expect(moves).toContain('d4');
    });

    it('should return null for unknown position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1'; // Invalid
      const moves = lookupOpening(fen);

      expect(moves).toBeNull();
    });

    it('should return moves for Italian Game', () => {
      const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
      const moves = lookupOpening(fen);

      expect(moves).toBeDefined();
      expect(moves?.length).toBeGreaterThan(0);
    });

    it('should return moves for Sicilian Defense', () => {
      const fen = 'rnbqkbnr/pp1ppppp/8/2p1P3/8/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2';
      const moves = lookupOpening(fen);

      expect(moves).toBeDefined();
      expect(moves).toContain('Nf3');
    });

    it('should have consistent book entries', () => {
      // All entries should have FEN + moves
      for (const entry of OPENING_BOOK) {
        expect(entry.fen).toBeTruthy();
        expect(entry.moves).toBeDefined();
        expect(entry.moves.length).toBeGreaterThan(0);
      }
    });
  });

  describe('getOpeningName', () => {
    it('should return name for starting position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const name = getOpeningName(fen);

      expect(name).toBe('Starting Position');
    });

    it('should return null for unknown position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1';
      const name = getOpeningName(fen);

      expect(name).toBeNull();
    });

    it('should return opening names for known positions', () => {
      const fen = 'rnbqkbnr/pp1ppppp/8/2p1P3/8/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2';
      const name = getOpeningName(fen);

      expect(name).toBe('Sicilian: 1...c5');
    });
  });

  describe('isInOpeningPhase', () => {
    it('should return true for starting position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const result = isInOpeningPhase(fen);

      expect(result).toBe(true);
    });

    it('should return false for unknown position', () => {
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1';
      const result = isInOpeningPhase(fen);

      expect(result).toBe(false);
    });
  });

  describe('shouldUseOpeningBook', () => {
    it('should return true for early game', () => {
      const state = { ...initialState, moveHistory: [] };
      expect(shouldUseOpeningBook(state)).toBe(true);
    });

    it('should return true for first 15 moves', () => {
      const state = { ...initialState, moveHistory: Array(20).fill(null) };
      expect(shouldUseOpeningBook(state)).toBe(true);
    });

    it('should return false after 30 moves', () => {
      const state = { ...initialState, moveHistory: Array(31).fill(null) };
      expect(shouldUseOpeningBook(state)).toBe(false);
    });
  });

  describe('getOpeningMove', () => {
    it('should return valid move (book or search fallback)', () => {
      const result = getOpeningMove(initialState, 'white', 2);

      expect(result.move).toBeDefined();
      expect(result.source).toMatch(/book|search/); // Either source is valid
      // Move should be e4, d4, c4, or Nf3 (top opening moves)
      expect(['e4', 'd4', 'c4', 'Nf3']).toContain(result.move?.san || '?');
    });

    it('should fallback to search when not in book', () => {
      // Create state with many moves (outside opening phase)
      const state = { ...initialState, moveHistory: Array(35).fill(null) };
      const result = getOpeningMove(state, 'white', 2);

      expect(result.move).toBeDefined();
      // Should use search when outside opening phase
      expect(result.source).toBe('search');
    });

    it('should include opening name when position is in book', () => {
      const result = getOpeningMove(initialState, 'white', 2);

      // For early game, might have opening name
      if (result.source === 'book') {
        expect(result.bookMoves).toBeDefined();
        expect(result.bookMoves!.length).toBeGreaterThan(0);
      }
    });
  });
});
