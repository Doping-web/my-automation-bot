/**
 * Web Worker: Runs AI search in background thread
 * Receives: { gameState, depth, color }
 * Returns: { move, depth, score }
 */

import { GameState, Move, Color } from '../state/GameState';
import { findBestMoveIterative } from './Search';

// Message format from main thread
interface WorkerRequest {
  gameState: GameState;
  depth: number;
  color: Color;
}

// Message format to main thread
interface WorkerResponse {
  move: Move | null;
  depth: number;
  score?: number;
  error?: string;
}

/**
 * Listen for search requests from main thread
 */
self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const { gameState, depth, color } = event.data;

    // Validate input
    if (!gameState || !depth || !color) {
      throw new Error('Invalid worker request: missing gameState, depth, or color');
    }

    // Run AI search
    const move = findBestMoveIterative(gameState, color, depth);

    // Send result back to main thread
    const response: WorkerResponse = {
      move,
      depth,
    };

    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      move: null,
      depth: 0,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
