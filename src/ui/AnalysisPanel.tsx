import React, { useState } from 'react';
import { GameState, Move } from '../game/state/GameState';
import {
  evaluatePositionCached,
  formatEvalScore,
  evalScoreToBarPercentage,
  getStateAtMoveIndex,
  PositionEval,
} from '../game/engine/AnalysisMode';
import { getLegalMovesForPlayer } from '../game/engine/GameEngine';

interface AnalysisPanelProps {
  gameState: GameState;
  stateSequence?: GameState[]; // Precomputed state at each move
  currentMoveIndex?: number;
  onMoveIndexChange?: (index: number) => void;
}

/**
 * Analysis Panel: Display position evaluation, best move, navigation.
 * Appears in sidebar during analysis mode.
 */
const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  gameState,
  stateSequence = [gameState],
  currentMoveIndex = stateSequence.length - 1,
  onMoveIndexChange = () => {},
}) => {
  const [evalCache] = useState<Map<string, PositionEval>>(new Map());
  const [searching, setSearching] = useState(false);

  const displayState = getStateAtMoveIndex(stateSequence, currentMoveIndex);
  const eval_ = evaluatePositionCached(displayState, evalCache, 2);

  const handleStepBack = () => {
    onMoveIndexChange(Math.max(0, currentMoveIndex - 1));
  };

  const handleStepForward = () => {
    onMoveIndexChange(Math.min(stateSequence.length - 1, currentMoveIndex + 1));
  };

  const handleEvaluate = async () => {
    setSearching(true);
    try {
      // Re-evaluate with deeper search
      evaluatePositionCached(displayState, evalCache, 3);
    } finally {
      setSearching(false);
    }
  };

  const legalMoves = getLegalMovesForPlayer(displayState, displayState.currentPlayer);
  const barPercent = evalScoreToBarPercentage(eval_.score);

  return (
    <div className="bg-slate-700 rounded-lg p-4 mt-6">
      <h3 className="text-lg font-bold mb-4">♟ Analysis</h3>

      {/* Move Navigation */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={handleStepBack}
          disabled={currentMoveIndex === 0}
          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded text-sm font-semibold transition"
        >
          ← Step
        </button>
        <div className="flex-1 bg-slate-600 px-3 py-2 rounded text-center text-sm">
          Move {currentMoveIndex + 1} / {stateSequence.length}
        </div>
        <button
          onClick={handleStepForward}
          disabled={currentMoveIndex >= stateSequence.length - 1}
          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded text-sm font-semibold transition"
        >
          Step →
        </button>
      </div>

      {/* Evaluation Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1">
          <span>Evaluation</span>
          <span className="font-semibold">{formatEvalScore(eval_.score)}</span>
        </div>
        <div className="w-full h-6 bg-slate-600 rounded overflow-hidden flex">
          {/* Black advantage (left) */}
          <div
            className="bg-slate-900 transition-all"
            style={{
              width: `${Math.max(0, (1 - barPercent) / 2) * 100}%`,
            }}
          />
          {/* White advantage (right) */}
          <div
            className="bg-white transition-all"
            style={{
              width: `${Math.max(0, barPercent) / 2 + 50}%`,
            }}
          />
        </div>
      </div>

      {/* Best Move */}
      {eval_.bestMove && (
        <div className="mb-4 p-3 bg-slate-600 rounded">
          <div className="text-xs text-gray-300 mb-1">Best Move</div>
          <div className="text-lg font-bold">
            {eval_.bestMove.san || 'move'}
          </div>
        </div>
      )}

      {/* Legal Moves Count */}
      <div className="mb-4 text-sm">
        <span className="text-gray-300">Legal moves:</span>
        <span className="ml-2 font-semibold">{legalMoves.length}</span>
      </div>

      {/* Evaluation Button */}
      <button
        onClick={handleEvaluate}
        disabled={searching}
        className="w-full px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded font-semibold transition text-sm"
      >
        {searching ? '⚙ Evaluating...' : '📊 Deep Eval (Depth 3)'}
      </button>
    </div>
  );
};

export default AnalysisPanel;
