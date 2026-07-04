import { GameState, Color, PieceType } from '../state/GameState';
import { getLegalMovesForPlayer, isSquareAttacked, findKingPosition } from './GameEngine';

// =============================================
// Piece values (centipawns)
// =============================================

export const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 100,
  knight: 300,
  bishop: 300,
  rook: 500,
  queen: 900,
  king: 100000,
};

// =============================================
// Evaluation
// =============================================

/**
 * Evaluate a chess position from white's perspective.
 * Positive = white advantage, negative = black advantage.
 *
 * Score = (materialWhite - materialBlack)
 *       + (legalMovesWhite - legalMovesBlack) * mobilityWeight
 *
 * Checkmate and stalemate are handled with extreme scores.
 */
export function evaluatePosition(state: GameState): number {
  // Check terminal states
  const currentMoves = getLegalMovesForPlayer(state, state.currentPlayer);

  if (currentMoves.length === 0) {
    // Current player has no legal moves: checkmate or stalemate
    if (isInCheck(state, state.currentPlayer)) {
      // Checkmate — current player loses
      return state.currentPlayer === 'white' ? -99999 : 99999;
    }
    // Stalemate = draw
    return 0;
  }

  // Material count
  let materialScore = 0;
  const board = state.board;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row]![col];
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type];
      if (piece.color === 'white') {
        materialScore += value;
      } else {
        materialScore -= value;
      }
    }
  }

  // Mobility bonus (small weight to avoid over-valuing moves over material)
  const mobilityWeight = 1;
  const whiteMoves = getLegalMovesForPlayer(state, 'white').length;
  const blackMoves = getLegalMovesForPlayer(state, 'black').length;
  const mobilityScore = (whiteMoves - blackMoves) * mobilityWeight;

  return materialScore + mobilityScore;
}

/**
 * Check whether the given color's king is in check.
 */
function isInCheck(state: GameState, color: Color): boolean {
  const kingPos = findKingPosition(state, color);
  if (!kingPos) return false;
  const enemyColor: Color = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(state, kingPos, enemyColor);
}
