import React, { useRef } from 'react';
import { parsePgn, pgmMovesToMoves } from '../game/pgn/PgnParser';
import { GameState, createInitialBoard } from '../game/state/GameState';

interface PgnUploadPanelProps {
  onGameLoaded?: (gameStates: GameState[], metadata: any) => void;
}

/**
 * PGN Upload Panel: Load .pgn files, parse, and prepare for analysis.
 * Emits array of game states and metadata.
 */
const PgnUploadPanel: React.FC<PgnUploadPanelProps> = ({ onGameLoaded = () => {} }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [gameInfo, setGameInfo] = React.useState<{ white?: string; black?: string; result?: string } | null>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setGameInfo(null);

    try {
      const text = await file.text();
      const parsed = parsePgn(text);

      if (parsed.games.length === 0) {
        setError('No valid PGN games found in file');
        setLoading(false);
        return;
      }

      const game = parsed.games[0]!; // Load first game
      const initialState: GameState = {
        gameId: `pgn-${Date.now()}`,
        board: createInitialBoard(),
        players: [
          { id: 'white', color: 'white', ...(game.metadata.White && { name: game.metadata.White }) },
          { id: 'black', color: 'black', ...(game.metadata.Black && { name: game.metadata.Black }) },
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

      // Convert PGN moves to Move objects
      const moves = pgmMovesToMoves(game.moves, initialState);

      // Build full game state sequence
      let states = [initialState];
      let currentState = initialState;
      for (const move of moves) {
        const { applyMoveClone } = require('../game/engine/GameEngine');
        const newState = applyMoveClone(currentState, move);
        if (newState) {
          states.push(newState);
          currentState = newState;
        }
      }

      setGameInfo({
        ...(game.metadata.White && { white: game.metadata.White }),
        ...(game.metadata.Black && { black: game.metadata.Black }),
        ...(game.result && { result: game.result }),
      });

      onGameLoaded(states, game.metadata);
    } catch (err) {
      setError(`Failed to load PGN: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-700 rounded-lg p-4 mb-6">
      <h3 className="text-lg font-bold mb-4">📂 Load PGN</h3>

      <div className="mb-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pgn"
          onChange={handleFileSelect}
          disabled={loading}
          className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 disabled:opacity-50"
        />
      </div>

      {loading && <div className="text-sm text-yellow-400 mb-2">⏳ Loading PGN...</div>}

      {error && <div className="text-sm text-red-400 mb-2">❌ {error}</div>}

      {gameInfo && (
        <div className="text-sm bg-slate-600 rounded p-3">
          <div>
            <span className="text-gray-300">White:</span> <span className="font-semibold">{gameInfo.white || '?'}</span>
          </div>
          <div>
            <span className="text-gray-300">Black:</span> <span className="font-semibold">{gameInfo.black || '?'}</span>
          </div>
          <div>
            <span className="text-gray-300">Result:</span> <span className="font-semibold">{gameInfo.result}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PgnUploadPanel;
