import { GameState, Color, Move, PieceType } from '../state/GameState';
import { getLegalMovesForPlayer, applyMoveClone } from './GameEngine';
import { evaluatePosition, PIECE_VALUES } from './Evaluation';
import { zobristHash, globalTT, TTFlag, TTFlagType } from './TranspositionTable';

// =============================================
// Move ordering — prioritize captures
// =============================================

/**
 * Score a move for ordering purposes.
 * Captures get high scores (especially capturing high-value pieces with low-value attackers).
 * Non-captures get score 0.
 */
export function scoreMove(move: Move): number {
  const captured = move.captured;
  if (!captured) return 0;
  // MVV-LVA: Most Valuable Victim - Least Valuable Attacker
  const victimValue = PIECE_VALUES[captured.type];
  const attackerValue = PIECE_VALUES[move.piece.type];
  return victimValue * 10 - attackerValue;
}

/**
 * Sort legal moves in descending order of score (best moves first).
 */
export function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => scoreMove(b) - scoreMove(a));
}

// =============================================
// Alpha-Beta Search with Transposition Table
// =============================================

/**
 * Find the best move for the given color using alpha-beta pruning.
 *
 * @param state  — current game state
 * @param color  — color to move
 * @param depth  — search depth (plies)
 * @returns best move or null if no legal moves
 */
export function findBestMove(
  state: GameState,
  color: Color,
  depth: number,
): Move | null {
  const legalMoves = getLegalMovesForPlayer(state, color);
  if (legalMoves.length === 0) return null;

  let bestMove: Move | null = null;
  let bestScore: number;
  let alpha = -Infinity;
  let beta = Infinity;

  const alphaOrig = alpha;

  // TT move ordering: put best move from previous search first
  const hash = zobristHash(state);
  const ttBestMove = globalTT.getBestMove(hash);
  const orderedMoves = orderMovesWithTT(legalMoves, ttBestMove);

  if (color === 'white') {
    bestScore = -Infinity;
    for (const move of orderedMoves) {
      const newState = applyMoveClone(state, move);
      const score = alphaBeta(newState, depth - 1, alpha, beta, false);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (bestScore > alpha) alpha = bestScore;
    }
  } else {
    bestScore = Infinity;
    for (const move of orderedMoves) {
      const newState = applyMoveClone(state, move);
      const score = alphaBeta(newState, depth - 1, alpha, beta, true);
      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (bestScore < beta) beta = bestScore;
    }
  }

  // Store root result in TT for future iterative deepening
  const flag: TTFlagType =
    bestScore <= alphaOrig
      ? TTFlag.UPPERBOUND
      : bestScore >= beta
        ? TTFlag.LOWERBOUND
        : TTFlag.EXACT;
  globalTT.store(hash, depth, bestScore, flag, bestMove);

  return bestMove;
}

/**
 * Order moves with TT best move first, then MVV-LVA ordering.
 */
function orderMovesWithTT(moves: Move[], ttBestMove: Move | null): Move[] {
  if (!ttBestMove) return orderMoves(moves);

  // Find index of TT best move
  const ttIndex = moves.findIndex(
    (m) =>
      m.from[0] === ttBestMove.from[0] &&
      m.from[1] === ttBestMove.from[1] &&
      m.to[0] === ttBestMove.to[0] &&
      m.to[1] === ttBestMove.to[1],
  );

  if (ttIndex === -1) return orderMoves(moves);

  // Put TT best move first, then sort the rest
  const result = moves.slice();
  const [ttMove] = result.splice(ttIndex, 1);
  if (ttMove) {
    result.unshift(ttMove);
  }
  return result;
}

/**
 * Alpha-beta recursive search with transposition table.
 *
 * @param state  — current game state
 * @param depth  — remaining depth
 * @param alpha  — best score maximizer can guarantee
 * @param beta   — best score minimizer can guarantee
 * @param isMaximizing — true if white to move (maximize)
 * @returns evaluation score
 */
function alphaBeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
): number {
  const alphaOrig = alpha;
  const hash = zobristHash(state);

  // TT probe
  const ttEntry = globalTT.probe(hash, depth);
  if (ttEntry && ttEntry.depth >= depth) {
    if (ttEntry.flag === TTFlag.EXACT) return ttEntry.score;
    if (ttEntry.flag === TTFlag.LOWERBOUND && ttEntry.score > alpha) alpha = ttEntry.score;
    if (ttEntry.flag === TTFlag.UPPERBOUND && ttEntry.score < beta) beta = ttEntry.score;
    if (alpha >= beta) return ttEntry.score;
  }

  // Terminal: depth 0 → quiescence
  if (depth === 0) {
    return quiescenceSearch(state, alpha, beta, isMaximizing);
  }

  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);

  // No legal moves: checkmate or stalemate
  if (legalMoves.length === 0) {
    return evaluatePosition(state);
  }

  // TT move ordering
  const ttBestMove = ttEntry?.bestMove ?? null;
  const orderedMoves = orderMovesWithTT(legalMoves, ttBestMove);

  if (isMaximizing) {
    let maxScore = -Infinity;
    for (const move of orderedMoves) {
      const newState = applyMoveClone(state, move);
      const score = alphaBeta(newState, depth - 1, alpha, beta, false);
      if (score > maxScore) maxScore = score;
      if (maxScore > alpha) alpha = maxScore;
      if (beta <= alpha) break; // beta cutoff
    }

    // Store in TT
    const flag: TTFlagType =
      maxScore <= alphaOrig
        ? TTFlag.UPPERBOUND
        : maxScore >= beta
          ? TTFlag.LOWERBOUND
          : TTFlag.EXACT;
    globalTT.store(hash, depth, maxScore, flag, orderedMoves[0] ?? null);

    return maxScore;
  } else {
    let minScore = Infinity;
    for (const move of orderedMoves) {
      const newState = applyMoveClone(state, move);
      const score = alphaBeta(newState, depth - 1, alpha, beta, true);
      if (score < minScore) minScore = score;
      if (minScore < beta) beta = minScore;
      if (beta <= alpha) break; // alpha cutoff
    }

    // Store in TT
    const flag: TTFlagType =
      minScore <= alphaOrig
        ? TTFlag.UPPERBOUND
        : minScore >= beta
          ? TTFlag.LOWERBOUND
          : TTFlag.EXACT;
    globalTT.store(hash, depth, minScore, flag, orderedMoves[0] ?? null);

    return minScore;
  }
}

// =============================================
// Quiescence Search
// =============================================

/**
 * Quiescence search — extends search at depth 0 by exploring captures only.
 * Prevents the horizon effect where the engine stops mid-capture-sequence.
 *
 * @param state        — current game state
 * @param alpha        — alpha bound
 * @param beta         — beta bound
 * @param isMaximizing — true if maximizing player
 * @returns best quiet/capture score
 */
function quiescenceSearch(
  state: GameState,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
): number {
  // Stand-pat evaluation (no captures considered)
  const standPat = evaluatePosition(state);

  // Stand-pat cutoff checks
  if (isMaximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  // Generate only capture moves
  const legalMoves = getLegalMovesForPlayer(state, state.currentPlayer);
  const captureMoves = orderMoves(legalMoves.filter((m) => m.captured));

  // No captures — position is quiet, return stand-pat
  if (captureMoves.length === 0) {
    return standPat;
  }

  if (isMaximizing) {
    let bestScore = alpha;
    for (const move of captureMoves) {
      const newState = applyMoveClone(state, move);
      const score = quiescenceSearch(newState, alpha, beta, false);
      if (score > bestScore) bestScore = score;
      if (bestScore > alpha) alpha = bestScore;
      if (beta <= alpha) break; // beta cutoff
    }
    return bestScore;
  } else {
    let bestScore = beta;
    for (const move of captureMoves) {
      const newState = applyMoveClone(state, move);
      const score = quiescenceSearch(newState, alpha, beta, true);
      if (score < bestScore) bestScore = score;
      if (bestScore < beta) beta = bestScore;
      if (beta <= alpha) break; // alpha cutoff
    }
    return bestScore;
  }
}

// =============================================
// Iterative Deepening
// =============================================

/**
 * Find the best move using iterative deepening.
 * Searches from depth 1 up to maxDepth, returning the best move from the deepest level.
 *
 * @param state    — current game state
 * @param color    — color to move
 * @param maxDepth — maximum search depth
 * @returns best move found at deepest level, or null if no legal moves
 */
export function findBestMoveIterative(
  state: GameState,
  color: Color,
  maxDepth: number,
): Move | null {
  let bestMove: Move | null = null;

  for (let depth = 1; depth <= maxDepth; depth++) {
    const move = findBestMove(state, color, depth);
    if (move) {
      bestMove = move;
    }
  }

  return bestMove;
}
