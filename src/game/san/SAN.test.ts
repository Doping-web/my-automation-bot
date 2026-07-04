import { describe, it, expect } from 'vitest';
import { GameState, createInitialBoard, Piece } from '../state/GameState';
import { generateSAN, squareToPos, parseSANMoves } from './SanGenerator';
import { parseSAN, parseSANDetailed } from './SanParser';
import { getValidMovesForPiece, getLegalMovesForPlayer, applyMoveClone } from '../engine/GameEngine';

function createTestState(): GameState {
  return {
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
    castleRights: { whiteKingSide: true, whiteQueenSide: true, blackKingSide: true, blackQueenSide: true },
    winner: null,
  };
}

describe('squareToPos', () => {
  it('e4 → [4, 4]', () => {
    expect(squareToPos('e4')).toEqual([4, 4]);
  });
  it('a1 → [7, 0]', () => {
    expect(squareToPos('a1')).toEqual([7, 0]);
  });
  it('h8 → [0, 7]', () => {
    expect(squareToPos('h8')).toEqual([0, 7]);
  });
  it('invalid returns null', () => {
    expect(squareToPos('z9')).toBeNull();
    expect(squareToPos('e')).toBeNull();
  });
});

describe('generateSAN - Pawn moves', () => {
  it('e2-e4 → "e4"', () => {
    const state = createTestState();
    const moves = getLegalMovesForPlayer(state, 'white');
    const e4Move = moves.find(m => m.piece.type === 'pawn' && m.to[0] === 4 && m.to[1] === 4);
    expect(e4Move).toBeDefined();
    if (e4Move) {
      const san = generateSAN(e4Move, state);
      expect(san).toBe('e4');
    }
  });

  it('e2-e3 → "e3"', () => {
    const state = createTestState();
    const moves = getLegalMovesForPlayer(state, 'white');
    const e3Move = moves.find(m => m.piece.type === 'pawn' && m.to[0] === 5 && m.to[1] === 4);
    expect(e3Move).toBeDefined();
    if (e3Move) {
      expect(generateSAN(e3Move, state)).toBe('e3');
    }
  });
});

describe('generateSAN - Knight moves', () => {
  it('g1-f3 → "Nf3"', () => {
    const state = createTestState();
    const moves = getLegalMovesForPlayer(state, 'white');
    const nf3 = moves.find(m => m.piece.type === 'knight' && m.to[0] === 5 && m.to[1] === 5);
    expect(nf3).toBeDefined();
    if (nf3) {
      expect(generateSAN(nf3, state)).toBe('Nf3');
    }
  });

  it('g1-h3 → "Nh3"', () => {
    const state = createTestState();
    const moves = getLegalMovesForPlayer(state, 'white');
    const nh3 = moves.find(m => m.piece.type === 'knight' && m.to[0] === 5 && m.to[1] === 7);
    expect(nh3).toBeDefined();
    if (nh3) {
      expect(generateSAN(nh3, state)).toBe('Nh3');
    }
  });
});

describe('generateSAN - Castling', () => {
  it('O-O kingside castling', () => {
    const state = createTestState();
    // Clear pieces between king and rook
    state.board[7]![5] = null; // f1
    state.board[7]![6] = null; // g1
    state.board[7]![4]!.hasMoved = false; // king e1
    state.board[7]![7]!.hasMoved = false; // rook h1

    const moves = getLegalMovesForPlayer(state, 'white');
    const castle = moves.find(m => m.isCastle && m.to[1] === 6);
    expect(castle).toBeDefined();
    if (castle) {
      expect(generateSAN(castle, state)).toBe('O-O');
    }
  });
});

describe('parseSAN - Basic moves', () => {
  it('parse "e4" from starting position', () => {
    const state = createTestState();
    const move = parseSAN('e4', state);
    expect(move).toBeDefined();
    expect(move?.from).toEqual([6, 4]);
    expect(move?.to).toEqual([4, 4]);
  });

  it('parse "Nf3"', () => {
    const state = createTestState();
    const move = parseSAN('Nf3', state);
    expect(move).toBeDefined();
    expect(move?.piece.type).toBe('knight');
    expect(move?.to).toEqual([5, 5]);
  });

  it('parse "O-O" castling', () => {
    const state = createTestState();
    state.board[7]![5] = null;
    state.board[7]![6] = null;
    state.board[7]![4]!.hasMoved = false;
    state.board[7]![7]!.hasMoved = false;

    const move = parseSAN('O-O', state);
    expect(move).toBeDefined();
    expect(move?.isCastle).toBe(true);
    expect(move?.to[1]).toBe(6);
  });

  it('invalid SAN returns null', () => {
    const state = createTestState();
    expect(parseSAN('Z99', state)).toBeNull();
  });
});

describe('Round-trip: SAN → Move → SAN', () => {
  it('e4 round-trip', () => {
    const state = createTestState();
    const move1 = parseSAN('e4', state);
    expect(move1).toBeDefined();
    if (!move1) return;

    const san = generateSAN(move1, state);
    expect(san).toBe('e4');

    const move2 = parseSAN(san, state);
    expect(move2?.from).toEqual(move1.from);
    expect(move2?.to).toEqual(move1.to);
  });

  it('Nf3 round-trip', () => {
    const state = createTestState();
    const move1 = parseSAN('Nf3', state);
    expect(move1).toBeDefined();
    if (!move1) return;

    const san = generateSAN(move1, state);
    const move2 = parseSAN(san, state);
    expect(move2?.to).toEqual(move1.to);
  });
});

describe('SAN with check/checkmate symbols', () => {
  it('parse "e4+" ignores check symbol', () => {
    const state = createTestState();
    const move = parseSAN('e4+', state);
    expect(move).toBeDefined();
    expect(move?.to).toEqual([4, 4]);
  });

  it('parse "e4#" ignores checkmate symbol', () => {
    const state = createTestState();
    const move = parseSAN('e4#', state);
    expect(move).toBeDefined();
  });
});

describe('parseSANDetailed - Pawn captures', () => {
  it('detect pawn capture "exd5"', () => {
    // Setup: white pawn e4, black pawn d5
    const state = createTestState();
    state.board[4]![4] = { type: 'pawn', color: 'white', hasMoved: true }; // e4
    state.board[3]![3] = { type: 'pawn', color: 'black', hasMoved: true }; // d5
    state.currentPlayer = 'white';

    const legal = getLegalMovesForPlayer(state, 'white');
    const capture = legal.find(m => m.piece.type === 'pawn' && m.captured);
    expect(capture).toBeDefined();

    if (capture) {
      const san = generateSAN(capture, state);
      expect(san).toContain('x');
      expect(san).toContain('d');
    }
  });
});

describe('SAN starting position - 20 moves', () => {
  it('all 20 legal moves have valid SAN', () => {
    const state = createTestState();
    const legal = getLegalMovesForPlayer(state, 'white');
    expect(legal).toHaveLength(20);

    for (const move of legal) {
      const san = generateSAN(move, state);
      expect(san.length).toBeGreaterThan(0);
      expect(san).toMatch(/^[a-h]|^[KQRBN]/);
    }
  });
});
