import { GameState, Move } from '../state/GameState';
import { applyMoveClone } from './GameEngine';
import { evaluatePosition } from './Evaluation';
import { findBestMove } from './Search';
import { zobristHash } from './TranspositionTable';
import { PgnMove } from '../pgn/PgnTypes';
import { parseSAN } from '../san/SanParser';
import { getAIWorkerManager } from './AIWorkerManager';

// =====================================================
// Analysis Mode: Load PGN → Navigate → Evaluate
// =====================================================

/**
 * Converts PGN moves (SAN notation) into applied GameStates.
 * Returns array of states: [initial, after move 1, after move 2, ...].
 *
 * This allows fast navigation by index without reapplying moves.
 */
export function buildGameStateSequence(
  initialState: GameState,
  pgnMoves: PgnMove[],
): GameState[] {
  const sequence: GameState[] = [initialState];
  let currentState = initialState;

  for (const pgnMove of pgnMoves) {
    // Convert SAN to Move using parseSAN
    const move = parseSAN(pgnMove.san, currentState);
    if (!move) {
      // Invalid move, stop building sequence
      break;
    }

    // Apply move to get next state
    const newState = applyMoveClone(currentState, move);
    if (!newState) {
      // Move application failed
      break;
    }

    sequence.push(newState);
    currentState = newState;
  }

  return sequence;
}

/**
 * Game evaluation result for a position.
 */
export interface PositionEval {
  score: number; // centipawns (-inf to +inf, 0 = equal)
  bestMove?: Move | null;
  topLines?: string[]; // Best lines in SAN notation
  depth: number; // Search depth used
  timestamp: number; // When evaluated
}

/**
 * Evaluate a position and return score + best move.
 * Cached by zobrist hash to avoid re-evaluation.
 */
export function evaluatePositionCached(
  state: GameState,
  cache: Map<string, PositionEval>,
  searchDepth: number = 2,
): PositionEval {
  const hash = zobristHash(state).toString();

  // Check cache
  if (cache.has(hash)) {
    return cache.get(hash)!;
  }

  // Compute evaluation
  const score = evaluatePosition(state);
  const bestMove = findBestMove(state, state.currentPlayer, searchDepth);

  const eval_: PositionEval = {
    score,
    bestMove,
    depth: searchDepth,
    timestamp: Date.now(),
  };

  cache.set(hash, eval_);
  return eval_;
}

/**
 * Asynchronously evaluate a position using Web Worker.
 * Non-blocking: runs in background thread.
 * Cached by zobrist hash.
 *
 * @param state - Position to evaluate
 * @param cache - Evaluation cache
 * @param searchDepth - Search depth (default 3 for async)
 * @returns Promise<PositionEval>
 */
export async function evaluatePositionAsync(
  state: GameState,
  cache: Map<string, PositionEval>,
  searchDepth: number = 3,
): Promise<PositionEval> {
  const hash = zobristHash(state).toString();

  // Check cache first
  if (cache.has(hash)) {
    return cache.get(hash)!;
  }

  try {
    const manager = getAIWorkerManager();
    const bestMove = await manager.searchForBestMove(state, state.currentPlayer, searchDepth);
    const score = evaluatePosition(state); // Sync eval, fast

    const eval_: PositionEval = {
      score,
      bestMove,
      depth: searchDepth,
      timestamp: Date.now(),
    };

    cache.set(hash, eval_);
    return eval_;
  } catch (err) {
    // Fallback to sync eval if worker fails
    console.warn('[AnalysisMode] Async eval failed, using sync fallback:', err);
    return evaluatePositionCached(state, cache, searchDepth - 1);
  }
}

/**
 * Navigate move history by index.
 * Returns the GameState at that move index.
 *
 * @param sequence - Precomputed state sequence
 * @param moveIndex - 0-based index (0 = initial, 1 = after move 1, etc.)
 */
export function getStateAtMoveIndex(sequence: GameState[], moveIndex: number): GameState {
  const clamped = Math.max(0, Math.min(moveIndex, sequence.length - 1));
  return sequence[clamped]!;
}

/**
 * Format evaluation score for display.
 * Positive = white advantage, negative = black advantage.
 * Returns string like "+3.5" or "-0.8".
 */
export function formatEvalScore(centipawns: number): string {
  const pawns = centipawns / 100;
  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}

/**
 * Convert evaluation score to a normalized percentage (-1 to +1 range) for UI bar.
 * -100 = black completely winning, 0 = equal, +100 = white completely winning.
 */
export function evalScoreToBarPercentage(centipawns: number): number {
  // Clamp to ±300 (roughly equal to decisive advantage)
  const clamped = Math.max(-300, Math.min(300, centipawns));
  return clamped / 300;
}
