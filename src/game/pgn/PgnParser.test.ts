import { describe, it, expect } from 'vitest';
import { parsePgn, pgmMovesToSanString, pgmMovesToMoves } from './PgnParser';
import { pgmGameToPgn, createPgnGame, formatMoveList } from './PgnWriter';
import { PgnMove } from './PgnTypes';
import { GameState, createInitialBoard } from '../state/GameState';

// =====================================================
// PGN Parser Tests
// =====================================================

describe('PgnParser', () => {
  describe('parsePgn - Basic Games', () => {
    it('should parse simple 2-move game', () => {
      const pgn = `[Event "Test"]
[Site "?"]
[Date "2026.07.04"]
[Round "?"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 1-0
`;
      const parsed = parsePgn(pgn);
      expect(parsed.games).toHaveLength(1);
      expect(parsed.games[0]!.metadata.Event).toBe('Test');
      expect(parsed.games[0]!.metadata.White).toBe('Alice');
      expect(parsed.games[0]!.moves).toHaveLength(3); // e4, e5, Nf3 (1-0 is result, not move)
    });

    it('should parse game with no metadata tags', () => {
      const pgn = `1. e4 e5 2. Nf3 Nc6`;
      const parsed = parsePgn(pgn);
      // Should have 0 games because no metadata = no game structure recognized
      expect(parsed.games).toHaveLength(0);
    });

    it('should parse game with minimal metadata', () => {
      const pgn = `[Event "?"]
[Result "*"]

1. e4 e5`;
      const parsed = parsePgn(pgn);
      expect(parsed.games).toHaveLength(1);
      expect(parsed.games[0]!.moves).toHaveLength(2);
    });
  });

  describe('parsePgn - Metadata', () => {
    it('should parse Seven Tag Roster', () => {
      const pgn = `[Event "World Championship"]
[Site "London"]
[Date "2026.07.04"]
[Round "1"]
[White "Magnus"]
[Black "Fabiano"]
[Result "1/2-1/2"]

1. e4 e5`;
      const parsed = parsePgn(pgn);
      const meta = parsed.games[0]!.metadata;
      expect(meta.Event).toBe('World Championship');
      expect(meta.Site).toBe('London');
      expect(meta.Date).toBe('2026.07.04');
      expect(meta.Round).toBe('1');
      expect(meta.White).toBe('Magnus');
      expect(meta.Black).toBe('Fabiano');
      expect(meta.Result).toBe('1/2-1/2');
    });

    it('should parse supplemental tags', () => {
      const pgn = `[Event "Test"]
[ECO "C20"]
[WhiteElo "2800"]
[BlackElo "2750"]
[TimeControl "600+5"]
[Annotator "Engine"]
[Result "*"]

1. e4`;
      const parsed = parsePgn(pgn);
      const meta = parsed.games[0]!.metadata;
      expect(meta.ECO).toBe('C20');
      expect(meta.WhiteElo).toBe('2800');
      expect(meta.BlackElo).toBe('2750');
      expect(meta.TimeControl).toBe('600+5');
      expect(meta.Annotator).toBe('Engine');
    });

    it('should parse tags with spaces and special chars', () => {
      const pgn = `[Event "World Ch. 2026 - Rapid"]
[Site "St. Petersburg, Russia"]
[Result "*"]

1. e4`;
      const parsed = parsePgn(pgn);
      const meta = parsed.games[0]!.metadata;
      expect(meta.Event).toBe('World Ch. 2026 - Rapid');
      expect(meta.Site).toBe('St. Petersburg, Russia');
    });
  });

  describe('parsePgn - Move List', () => {
    it('should parse standard moves (pawn, knight, bishop, rook, queen, king)', () => {
      const pgn = `[Event "Test"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 Na5 9. Bc2 c5 10. d4 Qc7`;
      const parsed = parsePgn(pgn);
      const moves = parsed.games[0]!.moves;
      expect(moves).toHaveLength(20);
      expect(moves[0]!.san).toBe('e4');
      expect(moves[1]!.san).toBe('e5');
      expect(moves[2]!.san).toBe('Nf3');
      expect(moves[3]!.san).toBe('Nc6');
      expect(moves[8]!.san).toBe('O-O'); // Castling (move 5)
      expect(moves[19]!.san).toBe('Qc7'); // Last move (move 10, black)
    });

    it('should parse moves with captures (x notation)', () => {
      const pgn = `[Event "Test"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6`;
      const parsed = parsePgn(pgn);
      const moves = parsed.games[0]!.moves;
      expect(moves).toHaveLength(7); // e4 e5 Nf3 Nc6 Bb5 a6 Bxc6
      expect(moves[6]!.san).toBe('Bxc6'); // 7th move (index 6)
    });

    it('should parse moves with promotion', () => {
      const pgn = `[Event "Test"]
[Result "*"]

1. e4 e5 2. a4 a5 3. a8=Q 3. h8=Q`;
      const parsed = parsePgn(pgn);
      const moves = parsed.games[0]!.moves;
      // Note: move parsing may handle promotion syntax variations
      expect(moves.some(m => m.san.includes('=Q'))).toBe(true);
    });

    it('should parse moves with check and checkmate', () => {
      const pgn = `[Event "Test"]
[Result "1-0"]

1. f3 e6 2. g4 Qh4#`;
      const parsed = parsePgn(pgn);
      const moves = parsed.games[0]!.moves;
      // Qh4# contains checkmate symbol
      expect(moves[3]!.san).toBe('Qh4#');
    });
  });

  describe('parsePgn - Annotations', () => {
    it('should parse move annotations (! ? !! ??)', () => {
      const pgn = `[Event "Test"]
[Result "*"]

1. e4! e5? 2. Nf3!! Nc6??`;
      const parsed = parsePgn(pgn);
      const moves = parsed.games[0]!.moves;
      expect(moves[0]!.annotation).toBe('!');
      expect(moves[1]!.annotation).toBe('?');
      expect(moves[2]!.annotation).toBe('!!');
      expect(moves[3]!.annotation).toBe('??');
    });
  });

  describe('parsePgn - Results', () => {
    it('should parse all result types', () => {
      const pgn1 = `[Event "Test"][Result "1-0"]\n1. e4`;
      expect(parsePgn(pgn1).games[0]!.result).toBe('1-0');

      const pgn2 = `[Event "Test"][Result "0-1"]\n1. e4`;
      expect(parsePgn(pgn2).games[0]!.result).toBe('0-1');

      const pgn3 = `[Event "Test"][Result "1/2-1/2"]\n1. e4`;
      expect(parsePgn(pgn3).games[0]!.result).toBe('1/2-1/2');

      const pgn4 = `[Event "Test"][Result "*"]\n1. e4`;
      expect(parsePgn(pgn4).games[0]!.result).toBe('*');
    });
  });

  describe('pgmMovesToSanString', () => {
    it('should format moves back to SAN string', () => {
      const moves: PgnMove[] = [
        { moveNumber: 1, san: 'e4' },
        { moveNumber: 1, san: 'e5' },
        { moveNumber: 2, san: 'Nf3' },
        { moveNumber: 2, san: 'Nc6' },
      ];
      const result = pgmMovesToSanString(moves);
      expect(result).toBe('1. e4 e5 2. Nf3 Nc6');
    });

    it('should include annotations in formatted string', () => {
      const moves: PgnMove[] = [
        { moveNumber: 1, san: 'e4', annotation: '!' },
        { moveNumber: 1, san: 'e5', annotation: '?' },
      ];
      const result = pgmMovesToSanString(moves);
      expect(result).toContain('e4 !');
      expect(result).toContain('e5 ?');
    });
  });
});

describe('PgnWriter', () => {
  describe('formatMoveList', () => {
    it('should format moves with move numbers', () => {
      const moves: PgnMove[] = [
        { san: 'e4' },
        { san: 'e5' },
        { san: 'Nf3' },
        { san: 'Nc6' },
      ];
      const result = formatMoveList(moves);
      expect(result).toBe('1. e4 e5 2. Nf3 Nc6');
    });

    it('should include annotations', () => {
      const moves: PgnMove[] = [
        { san: 'e4', annotation: '!' },
        { san: 'e5' },
      ];
      const result = formatMoveList(moves);
      expect(result).toContain('e4 !');
    });
  });

  describe('pgmGameToPgn', () => {
    it('should generate valid PGN text', () => {
      const game = createPgnGame(
        [
          { san: 'e4' },
          { san: 'e5' },
          { san: 'Nf3' },
          { san: 'Nc6' },
        ],
        { Event: 'Test Game', White: 'Alice', Black: 'Bob', Result: '1-0' },
      );

      const pgn = pgmGameToPgn(game);
      expect(pgn).toContain('[Event "Test Game"]');
      expect(pgn).toContain('[White "Alice"]');
      expect(pgn).toContain('[Black "Bob"]');
      expect(pgn).toContain('[Result "1-0"]');
      expect(pgn).toContain('1. e4 e5 2. Nf3 Nc6');
    });
  });

  describe('pgmMovesToMoves', () => {
    it('should convert PGN moves to Move objects', () => {
      const pgnMoves: PgnMove[] = [
        { san: 'e4' },
        { san: 'e5' },
        { san: 'Nf3' },
        { san: 'Nc6' },
      ];

      const initialState: GameState = {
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

      const moves = pgmMovesToMoves(pgnMoves, initialState);

      expect(moves).toHaveLength(4);
      expect(moves[0]!.san).toBe('e4');
      expect(moves[1]!.san).toBe('e5');
      expect(moves[2]!.san).toBe('Nf3');
      expect(moves[3]!.san).toBe('Nc6');
    });

    it('should stop at invalid move', () => {
      const pgnMoves: PgnMove[] = [
        { san: 'e4' },
        { san: 'e5' },
        { san: 'Nf3' },
        { san: 'Nc6' },
        { san: 'INVALID_MOVE' }, // This move doesn't parse
      ];

      const initialState: GameState = {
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

      const moves = pgmMovesToMoves(pgnMoves, initialState);

      // Should parse first 4 valid moves, stop at invalid 5th
      expect(moves).toHaveLength(4);
    });
  });

  describe('Round-trip: Parse → Format → Parse', () => {
    it('should preserve game after round-trip', () => {
      const originalPgn = `[Event "Test"]
[Site "?"]
[Date "2026.07.04"]
[Round "?"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0
`;

      const parsed1 = parsePgn(originalPgn);
      const formatted = pgmGameToPgn(parsed1.games[0]!);
      const parsed2 = parsePgn(formatted);

      expect(parsed2.games[0]!.metadata.Event).toBe(parsed1.games[0]!.metadata.Event);
      expect(parsed2.games[0]!.moves).toHaveLength(parsed1.games[0]!.moves.length);
      expect(parsed2.games[0]!.result).toBe(parsed1.games[0]!.result);
    });
  });
});
