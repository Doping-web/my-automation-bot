import { GameState, Color, PieceType, Piece, Move } from '../state/GameState';

// =============================================
// Zobrist Hashing
// =============================================

type ZobristKey = string; // BigInt toString for simplicity

// Random keys for piece-square combinations
// 12 piece types (6 types x 2 colors) x 64 squares = 768 keys
// Plus: side to move, castling rights (4 bits), en passant file (8 + 1 none)
const PIECE_KEYS: Record<string, number[]> = {};
const PIECE_TYPES: PieceType[] = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const COLORS: Color[] = ['white', 'black'];

// Generate deterministic pseudo-random keys
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return s >>> 0;
  };
}

let random: () => number;

function initZobristKeys(): void {
  random = seededRandom(123456789);

  // Piece-square keys
  for (const color of COLORS) {
    for (const type of PIECE_TYPES) {
      const key = color + type;
      PIECE_KEYS[key] = [];
      for (let i = 0; i < 64; i++) {
        PIECE_KEYS[key]!.push(random());
      }
    }
  }
}

// Side to move key
let SIDE_KEY: number;
// Castling rights keys (4 bits: whiteKingSide, whiteQueenSide, blackKingSide, blackQueenSide)
const CASTLE_KEYS: number[] = [];
// En passant file keys (8 files + 1 for none)
const EP_KEYS: number[] = [];

function initMetaKeys(): void {
  SIDE_KEY = random();
  for (let i = 0; i < 4; i++) {
    CASTLE_KEYS.push(random());
  }
  for (let i = 0; i < 9; i++) {
    EP_KEYS.push(random());
  }
}

// Initialize on module load
initZobristKeys();
initMetaKeys();

/**
 * Compute Zobrist hash for a game state.
 * XOR-based incremental hashing.
 */
export function zobristHash(state: GameState): ZobristKey {
  let hash = 0;

  // Piece positions
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]![col];
      if (piece) {
        const squareIndex = row * 8 + col;
        const key = piece.color + piece.type;
        hash ^= PIECE_KEYS[key]![squareIndex]!;
      }
    }
  }

  // Side to move
  if (state.currentPlayer === 'black') {
    hash ^= SIDE_KEY;
  }

  // Castling rights
  const cr = state.castleRights;
  if (cr.whiteKingSide) hash ^= CASTLE_KEYS[0]!;
  if (cr.whiteQueenSide) hash ^= CASTLE_KEYS[1]!;
  if (cr.blackKingSide) hash ^= CASTLE_KEYS[2]!;
  if (cr.blackQueenSide) hash ^= CASTLE_KEYS[3]!;

  // En passant file
  if (state.enPassantTarget) {
    const epCol = state.enPassantTarget[1];
    hash ^= EP_KEYS[epCol]!;
  } else {
    hash ^= EP_KEYS[8]!; // index 8 = no en passant
  }

  return hash.toString(16); // hex string for use as Map key
}

// =============================================
// Transposition Table
// =============================================

export const TTFlag = {
  EXACT: 'exact',
  LOWERBOUND: 'lowerbound',
  UPPERBOUND: 'upperbound',
} as const;

export type TTFlagType = (typeof TTFlag)[keyof typeof TTFlag];

export interface TTEntry {
  hash: ZobristKey;
  depth: number;
  score: number;
  flag: TTFlagType;
  bestMove: Move | null;
}

/**
 * Transposition Table with depth-preferred replacement policy.
 * Always replaces if new depth >= stored depth.
 */
export class TranspositionTable {
  private table: Map<ZobristKey, TTEntry> = new Map();
  private maxSize: number;
  private hits = 0;
  private misses = 0;

  constructor(maxSize = 1000000) {
    this.maxSize = maxSize;
  }

  /**
   * Probe the table for a position.
   * Returns entry if found and deep enough, null otherwise.
   */
  probe(hash: ZobristKey, depth: number): TTEntry | null {
    const entry = this.table.get(hash);
    if (entry && entry.depth >= depth) {
      this.hits++;
      return entry;
    }
    if (entry) {
      this.hits++; // partial hit — return bestMove even if not deep enough
      return entry;
    }
    this.misses++;
    return null;
  }

  /**
   * Store a position evaluation in the table.
   * Depth-preferred: always replaces if new depth >= stored depth.
   */
  store(
    hash: ZobristKey,
    depth: number,
    score: number,
    flag: TTFlagType,
    bestMove: Move | null,
  ): void {
    // Evict if table too large (simple: clear half)
    if (this.table.size >= this.maxSize) {
      this.evict();
    }

    const existing = this.table.get(hash);
    if (!existing || depth >= existing.depth) {
      this.table.set(hash, { hash, depth, score, flag, bestMove });
    }
  }

  /**
   * Evict half of entries (remove oldest/first half).
   */
  private evict(): void {
    const keys = Array.from(this.table.keys());
    const half = Math.floor(keys.length / 2);
    for (let i = 0; i < half; i++) {
      this.table.delete(keys[i]!);
    }
  }

  /**
   * Get best move from TT without depth check (for move ordering).
   */
  getBestMove(hash: ZobristKey): Move | null {
    const entry = this.table.get(hash);
    return entry?.bestMove ?? null;
  }

  /**
   * Clear the table.
   */
  clear(): void {
    this.table.clear();
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Get table statistics.
   */
  stats(): { size: number; hits: number; misses: number } {
    return {
      size: this.table.size,
      hits: this.hits,
      misses: this.misses,
    };
  }

  get size(): number {
    return this.table.size;
  }
}

// Global singleton TT instance
export const globalTT = new TranspositionTable();
