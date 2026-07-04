import React, { useState, useEffect, useCallback } from 'react';
import Board from './Board';
import AsyncAnalysisPanel from './AsyncAnalysisPanel';
import PgnUploadPanel from './PgnUploadPanel';
import { GameState, Move, Color } from '../game/state/GameState';
import { createInitialBoard } from '../game/state/GameState';
import { applyMoveClone, getLegalMovesForPlayer, isInCheck, isCheckmate, isStalemate } from '../game/engine/GameEngine';
import { getAIWorkerManager } from '../game/engine/AIWorkerManager';
import { parsePgn } from '../game/pgn/PgnParser';

const App: React.FC = () => {
  const initialState: GameState = {
    gameId: 'demo',
    board: createInitialBoard(),
    players: [
      { id: 'player1', color: 'white', name: 'White' },
      { id: 'player2', color: 'black', name: 'Black' },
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
    fullMoveNumber: 1,
  };

  const [gameState, setGameState] = useState<GameState>(initialState);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [aiThinking, setAiThinking] = useState(false);
  const [aiDepth, setAiDepth] = useState(1);
  const [analysisMode, setAnalysisMode] = useState(false);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [gameStates, setGameStates] = useState<GameState[]>([initialState]);
  const [loadedPgnMetadata, setLoadedPgnMetadata] = useState<any>(null);

  // Fallback: pick random legal move
  const getRandomMove = (state: GameState, color: 'white' | 'black'): Move | null => {
    const moves = getLegalMovesForPlayer(state, color);
    if (moves.length === 0) return null;
    const move = moves[Math.floor(Math.random() * moves.length)];
    return move || null;
  };

  // Helper: determine game status for the next player after a move
  const determineGameStatus = (state: GameState): GameState => {
    const nextPlayer = state.currentPlayer === 'white' ? 'black' : 'white';
    let status: typeof state.status = 'ongoing';
    let winner: Color | 'draw' | null = null;

    if (isCheckmate(state, nextPlayer)) {
      status = 'checkmate';
      winner = state.currentPlayer;
    } else if (isStalemate(state, nextPlayer)) {
      status = 'stalemate';
      winner = 'draw';
    } else if (isInCheck(state, nextPlayer)) {
      status = 'check';
    }

    return {
      ...state,
      status,
      winner,
    };
  };

  const handleMove = (move: Move) => {
    const newState = applyMoveClone(gameState, move);
    if (newState) {
      const statusUpdated = determineGameStatus(newState);
      setGameState(statusUpdated);
      setMoveHistory([...moveHistory, move]);
    }
  };

  const resetGame = () => {
    setGameState({ ...initialState, board: createInitialBoard() });
    setMoveHistory([]);
    setAiThinking(false);
    setAnalysisMode(false);
    setCurrentMoveIndex(0);
    setGameStates([initialState]);
  };

  const undoMove = () => {
    if (moveHistory.length === 0) return;

    // Reapply all moves except the last one
    const newMoves = moveHistory.slice(0, -1);
    let state = { ...initialState, board: createInitialBoard() };
    for (const move of newMoves) {
      const newState = applyMoveClone(state, move);
      if (newState) {
        state = newState;
      }
    }

    setGameState(state);
    setMoveHistory(newMoves);
    setGameStates([initialState, ...newMoves.map((m, i) => {
      let s = initialState;
      for (let j = 0; j <= i; j++) {
        const ns = applyMoveClone(s, newMoves[j]!);
        if (ns) s = ns;
      }
      return s;
    })]);
  };

  // Navigate to move index in analysis mode
  const handleMoveIndexChange = (index: number) => {
    if (index >= 0 && index < gameStates.length) {
      setCurrentMoveIndex(index);
      setGameState(gameStates[index]!);
    }
  };

  // Handle PGN file loaded
  const handlePgnGameLoaded = (states: GameState[], metadata: any) => {
    setGameStates(states);
    setGameState(states[0]!);
    setCurrentMoveIndex(0);
    setLoadedPgnMetadata(metadata);
    setAnalysisMode(true); // Auto-enable analysis mode
    setMoveHistory([]); // Clear any previous move history
  };

  // AI bot: DISABLED for test-drive (TODO: fix useEffect dependency)
  // Manually trigger with button instead
  /*
  useEffect(() => {
    if (gameState.currentPlayer !== 'black') return;
    if (gameState.status !== 'ongoing') return;
    if (aiThinking) return;

    console.log('[AI] Trigger: BLACK to move');
    setAiThinking(true);

    const timer = setTimeout(() => {
      try {
        const aiMove = getRandomMove(gameState, 'black');
        console.log('[AI] Move:', aiMove ? 'found' : 'none');
        if (aiMove) {
          const newState = applyMoveClone(gameState, aiMove);
          if (newState) {
            setGameState(newState);
            setMoveHistory((prev) => [...prev, aiMove]);
          }
        }
      } catch (err) {
        console.error('[AI] Error:', err);
      }
      setAiThinking(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [gameState.currentPlayer, gameState.status, aiThinking]);
  */

  const handleAIMove = async () => {
    if (gameState.currentPlayer !== 'black') return;
    if (gameState.status !== 'ongoing') return;
    if (aiThinking) return;

    setAiThinking(true);
    try {
      const manager = getAIWorkerManager();
      console.log('[AI] Starting search in Web Worker (depth', aiDepth, ')');

      // Run AI search in background worker
      const aiMove = await manager.searchForBestMove(gameState, 'black', aiDepth, 30000);

      if (aiMove) {
        console.log('[AI] Move found:', aiMove.san || 'unknown');
        const newState = applyMoveClone(gameState, aiMove);
        if (newState) {
          const statusUpdated = determineGameStatus(newState);
          setGameState(statusUpdated);
          setMoveHistory((prev) => [...prev, aiMove]);
        }
      } else {
        console.log('[AI] No move found (checkmate/stalemate?)');
      }
    } catch (err) {
      console.error('[AI] Error:', err);
    } finally {
      setAiThinking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <h1 className="text-4xl font-bold mb-2 text-center">♟ Chess Engine UI</h1>
        <p className="text-gray-400 text-center mb-8">Interactive board with legal move validation & PGN analysis</p>

        {/* PGN Upload Panel */}
        {!analysisMode && <PgnUploadPanel onGameLoaded={handlePgnGameLoaded} />}

        {/* Main content */}
        <div className="bg-slate-700 rounded-lg shadow-2xl p-6 mb-6">
          <Board gameState={gameState} onMove={handleMove} />
        </div>

        {/* Controls */}
        <div className="flex gap-4 justify-center mb-6 flex-wrap">
          <button
            onClick={undoMove}
            disabled={moveHistory.length === 0 || aiThinking}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-600 rounded font-semibold transition"
          >
            ↶ Undo
          </button>
          <button
            onClick={resetGame}
            disabled={aiThinking}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded font-semibold transition"
          >
            ↺ Reset
          </button>
          <button
            onClick={() => setAnalysisMode(!analysisMode)}
            className={`px-4 py-2 ${analysisMode ? 'bg-green-600' : 'bg-slate-600'} hover:${analysisMode ? 'bg-green-700' : 'bg-slate-700'} rounded font-semibold transition`}
          >
            {analysisMode ? '✓ Analysis ON' : '○ Analysis OFF'}
          </button>
          <button
            onClick={handleAIMove}
            disabled={gameState.currentPlayer !== 'black' || gameState.status !== 'ongoing' || aiThinking}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded font-semibold transition"
          >
            ⚙ AI Move
          </button>

          {/* AI Depth selector */}
          <div className="flex items-center gap-2">
            <label className="text-sm">Depth:</label>
            <select
              value={aiDepth}
              onChange={(e) => setAiDepth(Number(e.target.value))}
              disabled={aiThinking}
              className="px-2 py-2 bg-slate-600 rounded text-white text-sm disabled:opacity-50"
            >
              <option value={1}>1 (fast)</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
            </select>
          </div>
        </div>

        {/* AI Thinking indicator */}
        {aiThinking && (
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-2 bg-purple-700 rounded-lg font-semibold animate-pulse">
              ⚙ AI thinking... (depth {aiDepth})
            </span>
          </div>
        )}

        {/* Game Status Messages */}
        {gameState.status === 'check' && (
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-2 bg-yellow-600 rounded-lg font-semibold">
              ⚠ Check!
            </span>
          </div>
        )}
        {gameState.status === 'checkmate' && (
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-2 bg-red-600 rounded-lg font-bold text-lg">
              ✓ Checkmate! {gameState.currentPlayer === 'white' ? 'White' : 'Black'} wins!
            </span>
          </div>
        )}
        {gameState.status === 'stalemate' && (
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-2 bg-gray-600 rounded-lg font-semibold">
              ◇ Stalemate - Draw!
            </span>
          </div>
        )}

        {/* Move history */}
        <div className="bg-slate-700 rounded-lg p-4">
          <h2 className="font-bold mb-2">Move History ({moveHistory.length})</h2>
          <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto">
            {moveHistory.map((move, i) => {
              const moveNum = Math.floor(i / 2) + 1;
              const isWhiteMove = i % 2 === 0;
              const label = isWhiteMove ? `${moveNum}.` : '';
              return (
                <div
                  key={i}
                  className="bg-slate-600 px-2 py-1 rounded text-sm text-center"
                >
                  {label} {move.san || 'move'}
                </div>
              );
            })}
          </div>
        </div>

        {/* Analysis Panel (Analysis Mode) */}
        {/* Analysis Panel - Async Evaluation via Web Worker */}
        {analysisMode && (
          <AsyncAnalysisPanel
            currentState={gameState}
            gameStates={gameStates}
            currentMoveIndex={currentMoveIndex}
            onMoveIndexChange={handleMoveIndexChange}
          />
        )}
      </div>
    </div>
  );
};

export default App;
