import React, { useState, useEffect } from 'react';
import { GameState, Move } from '../game/state/GameState';
import { PositionEval, evaluatePositionAsync, formatEvalScore, evalScoreToBarPercentage } from '../game/engine/AnalysisMode';

interface AsyncAnalysisPanelProps {
  currentState: GameState;
  gameStates: GameState[];
  currentMoveIndex: number;
  onMoveIndexChange: (index: number) => void;
}

/**
 * AsyncAnalysisPanel: Async evaluation via Web Worker (non-blocking UI)
 * Shows loading indicator while worker computes best move.
 */
const AsyncAnalysisPanel: React.FC<AsyncAnalysisPanelProps> = ({
  currentState,
  gameStates,
  currentMoveIndex,
  onMoveIndexChange,
}) => {
  const [eval_, setEval] = useState<PositionEval | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const evalCache = React.useRef<Map<string, PositionEval>>(new Map());

  // Fetch evaluation asynchronously when position changes
  useEffect(() => {
    const fetchEval = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await evaluatePositionAsync(currentState, evalCache.current, 3);
        setEval(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Evaluation failed');
      } finally {
        setLoading(false);
      }
    };

    fetchEval();
  }, [currentState]);

  const moveCount = gameStates.length - 1; // Total moves in game

  return (
    <div className="bg-slate-700 rounded-lg p-4 mb-6">
      <h3 className="text-lg font-bold mb-4">🔍 Analysis (Web Worker)</h3>

      {/* Move Navigation */}
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => onMoveIndexChange(Math.max(0, currentMoveIndex - 1))}
          disabled={currentMoveIndex === 0 || loading}
          className="px-3 py-2 bg-slate-600 hover:bg-slate-500 disabled:opacity-50 rounded text-sm font-semibold"
        >
          ← Step
        </button>

        <span className="text-sm text-gray-300">
          Move {currentMoveIndex} / {moveCount}
        </span>

        <button
          onClick={() => onMoveIndexChange(Math.min(moveCount, currentMoveIndex + 1))}
          disabled={currentMoveIndex >= moveCount || loading}
          className="px-3 py-2 bg-slate-600 hover:bg-slate-500 disabled:opacity-50 rounded text-sm font-semibold"
        >
          Step →
        </button>

        {loading && <span className="text-yellow-400 text-sm">⏳ Evaluating...</span>}
      </div>

      {/* Error Display */}
      {error && <div className="text-sm text-red-400 mb-2">❌ {error}</div>}

      {/* Evaluation Display */}
      {eval_ && !loading && (
        <div className="bg-slate-600 rounded p-3">
          {/* Eval Score Bar */}
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm text-gray-300">Eval:</span>
              <span className="font-bold">{formatEvalScore(eval_.score)}</span>
              <span className="text-xs text-gray-400">depth {eval_.depth}</span>
            </div>

            {/* Score Bar (white advantage left, black advantage right) */}
            <div className="w-full bg-slate-500 rounded h-6 overflow-hidden border border-slate-400">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{
                  width: `${(evalScoreToBarPercentage(eval_.score) + 1) * 50}%`,
                }}
              />
            </div>
          </div>

          {/* Best Move Display */}
          {eval_.bestMove && (
            <div className="text-sm">
              <span className="text-gray-300">Best Move: </span>
              <span className="font-semibold text-green-400">{eval_.bestMove.san || '?'}</span>
            </div>
          )}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="bg-slate-600 rounded p-3 animate-pulse">
          <div className="h-4 bg-slate-500 rounded mb-2"></div>
          <div className="h-6 bg-slate-500 rounded mb-2"></div>
          <div className="h-4 bg-slate-500 rounded w-2/3"></div>
        </div>
      )}
    </div>
  );
};

export default AsyncAnalysisPanel;
