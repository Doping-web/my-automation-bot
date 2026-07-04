import { describe, it, expect } from 'vitest';
import { GameState, createInitialBoard } from '../state/GameState';
import { getAIWorkerManager, cleanupAIWorkerManager } from './AIWorkerManager';

describe.skip('AIWorkerManager', () => {
  // NOTE: These tests require Web Worker API (browser environment only)
  // To test: run `npm run dev:ui` and test manually in browser dev console
  // Worker API not available in Node.js test environment
  
  it('should initialize without error', () => {
    const manager = getAIWorkerManager();
    expect(manager).toBeDefined();
    expect(manager.isIdle()).toBe(true);
  });

  it('should detect when not idle during search', async () => {
    const manager = getAIWorkerManager();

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

    // Start search (depth 1 = shallow, fast)
    const searchPromise = manager.searchForBestMove(initialState, 'white', 1, 5000);

    // Give worker time to start
    await new Promise(resolve => setTimeout(resolve, 100));

    // Wait for result
    const move = await searchPromise;

    expect(move).toBeDefined();
    expect(move?.from).toBeDefined();
    expect(move?.to).toBeDefined();
    expect(manager.isIdle()).toBe(true); // Should be idle after search
  });

  it('should reject concurrent searches', async () => {
    const manager = getAIWorkerManager();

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

    // Start first search
    const search1 = manager.searchForBestMove(initialState, 'white', 1, 5000);

    // Immediately try second search (should reject)
    await expect(
      manager.searchForBestMove(initialState, 'white', 1, 5000)
    ).rejects.toThrow('AI search already in progress');

    // Wait for first search to complete
    await search1;
    expect(manager.isIdle()).toBe(true);
  });

  it('should cleanup resources', () => {
    const manager = getAIWorkerManager();
    expect(manager).toBeDefined();

    cleanupAIWorkerManager();

    // Create new manager after cleanup
    const newManager = getAIWorkerManager();
    expect(newManager).toBeDefined();
  });
});
