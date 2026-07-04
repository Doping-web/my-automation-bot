import { GameState, Move, Color } from '../state/GameState';

interface WorkerRequest {
  gameState: GameState;
  depth: number;
  color: Color;
}

interface WorkerResponse {
  move: Move | null;
  depth: number;
  score?: number;
  error?: string;
}

/**
 * Manager untuk Web Worker yang menjalankan AI search di background thread.
 * Prevents UI freeze during minimax search.
 */
export class AIWorkerManager {
  private worker: Worker | null = null;
  private pendingPromise: Promise<Move | null> | null = null;
  private resolvePending: ((move: Move | null) => void) | null = null;
  private rejectPending: ((err: Error) => void) | null = null;
  private searchTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.worker = null;
  }

  /**
   * Start AI search dalam background thread.
   * Returns promise yang resolve dengan best move atau null.
   * Rejects jika timeout atau error.
   */
  async searchForBestMove(
    gameState: GameState,
    color: Color,
    depth: number,
    timeoutMs: number = 30000,
  ): Promise<Move | null> {
    // Prevent concurrent searches
    if (this.pendingPromise) {
      throw new Error('AI search already in progress');
    }

    return new Promise((resolve, reject) => {
      this.resolvePending = resolve;
      this.rejectPending = reject;

      // Initialize worker if not exists
      if (!this.worker) {
        try {
          this.initializeWorker();
        } catch (err) {
          reject(err);
          return;
        }
      }

      // Setup timeout
      this.searchTimeout = setTimeout(() => {
        this.cleanup();
        reject(new Error(`AI search timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      // Send search request to worker
      const request: WorkerRequest = { gameState, depth, color };
      try {
        this.worker!.postMessage(request);
      } catch (err) {
        this.cleanup();
        reject(new Error(`Failed to send worker message: ${err}`));
      }
    });
  }

  /**
   * Initialize web worker.
   * Dynamically imports AIWorker via Vite's worker syntax.
   */
  private initializeWorker(): void {
    try {
      // Use Vite's worker syntax: ?worker
      // @ts-ignore - Vite worker import
      const WorkerModule = new Worker(new URL('./AIWorker.ts', import.meta.url), {
        type: 'module',
      });

      this.worker = WorkerModule;

      // Setup message handler
      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        this.handleWorkerMessage(event.data);
      };

      // Setup error handler
      this.worker.onerror = (error: ErrorEvent) => {
        console.error('[AIWorker] Error:', error.message);
        if (this.rejectPending) {
          this.rejectPending(new Error(`Worker error: ${error.message}`));
        }
        this.cleanup();
      };
    } catch (err) {
      throw new Error(`Failed to initialize worker: ${err}`);
    }
  }

  /**
   * Handle response from worker
   */
  private handleWorkerMessage(response: WorkerResponse): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = null;
    }

    if (response.error) {
      if (this.rejectPending) {
        this.rejectPending(new Error(response.error));
      }
    } else {
      if (this.resolvePending) {
        this.resolvePending(response.move);
      }
    }

    this.cleanup();
  }

  /**
   * Cleanup: reset promise state, clear timeout
   */
  private cleanup(): void {
    this.pendingPromise = null;
    this.resolvePending = null;
    this.rejectPending = null;

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = null;
    }
  }

  /**
   * Terminate worker and free resources
   */
  terminate(): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = null;
    }

    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    this.cleanup();
  }

  /**
   * Check if worker is idle (not running search)
   */
  isIdle(): boolean {
    return this.pendingPromise === null && this.resolvePending === null;
  }
}

/**
 * Global singleton manager
 */
let globalWorkerManager: AIWorkerManager | null = null;

/**
 * Get or create global AI worker manager
 */
export function getAIWorkerManager(): AIWorkerManager {
  if (!globalWorkerManager) {
    globalWorkerManager = new AIWorkerManager();
  }
  return globalWorkerManager;
}

/**
 * Cleanup global worker manager (call on app shutdown)
 */
export function cleanupAIWorkerManager(): void {
  if (globalWorkerManager) {
    globalWorkerManager.terminate();
    globalWorkerManager = null;
  }
}
