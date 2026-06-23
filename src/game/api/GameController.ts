import { GameState, Player, Move, Color, createInitialBoard } from '../state/GameState';
import { GameEngine } from '../engine/GameEngine';

let engine: GameEngine | null = null;

function defaultCastleRights() {
  return {
    whiteKingSide: true,
    whiteQueenSide: true,
    blackKingSide: true,
    blackQueenSide: true,
  };
}

export function createNewGame(players: [Player, Player]): GameEngine {
  const board = createInitialBoard();

  const initialState: GameState = {
    gameId: `game-${Date.now()}`,
    board,
    players,
    currentPlayer: 'white',
    status: 'ongoing',
    moveHistory: [],
    halfMoveClock: 0,
    enPassantTarget: null,
    castleRights: defaultCastleRights(),
    winner: null,
  };

  engine = new GameEngine(initialState);
  return engine;
}

export function applyMoveFromRequest(move: Move): GameState {
  if (!engine) throw new Error('No active game. Call createNewGame() first.');
  return engine.applyMove(move);
}

export function serializeState(): GameState | null {
  if (!engine) return null;
  return engine.getState();
}
