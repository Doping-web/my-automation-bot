import React, { useState, useEffect } from 'react';
import { GameState, Color, Piece, Move } from '../game/state/GameState';
import { GameEngine, getValidMovesForPiece } from '../game/engine/GameEngine';
import { createInitialBoard } from '../game/state/GameState';

interface BoardProps {
  gameState: GameState;
  onMove?: (move: Move) => void;
}

interface SquareCoord {
  row: number;
  col: number;
}

const Board: React.FC<BoardProps> = ({ gameState, onMove }) => {
  const [selectedSquare, setSelectedSquare] = useState<SquareCoord | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [highlightedSquares, setHighlightedSquares] = useState<SquareCoord[]>([]);

  // Update legal moves when selected square changes
  useEffect(() => {
    if (selectedSquare === null) {
      setLegalMoves([]);
      setHighlightedSquares([]);
      return;
    }

    const square = gameState.board[selectedSquare.row]?.[selectedSquare.col];
    if (!square || square.color !== gameState.currentPlayer) {
      setLegalMoves([]);
      return;
    }

    const moves = getValidMovesForPiece([selectedSquare.row, selectedSquare.col], gameState);
    setLegalMoves(moves);

    // Highlight destination squares
    const highlighted = moves.map((move) => ({
      row: move.to[0],
      col: move.to[1],
    }));
    setHighlightedSquares(highlighted);
  }, [selectedSquare, gameState]);

  // Handle square click
  const handleSquareClick = (row: number, col: number) => {
    // Disable clicks if game is over
    if (gameState.status !== 'ongoing' && gameState.status !== 'check') {
      return;
    }

    const boardRow = gameState.board[row];
    const piece = boardRow ? boardRow[col] : null;

    // If clicking on own piece, select it
    if (piece && piece.color === gameState.currentPlayer) {
      setSelectedSquare({ row, col });
      return;
    }

    // If square is in legal moves, make move
    if (selectedSquare !== null) {
      const moveIndex = legalMoves.findIndex(
        (move) => move.to[0] === row && move.to[1] === col
      );

      if (moveIndex !== -1) {
        const selectedMove = legalMoves[moveIndex];
        if (selectedMove && onMove) {
          onMove(selectedMove);
        }
        setSelectedSquare(null);
        setLegalMoves([]);
        setHighlightedSquares([]);
      }
    }
  };

  // Helper: Check if square is highlighted
  const isHighlighted = (row: number, col: number): boolean => {
    return highlightedSquares.some((sq) => sq.row === row && sq.col === col);
  };

  // Helper: Check if square is selected
  const isSelected = (row: number, col: number): boolean => {
    return selectedSquare !== null && selectedSquare.row === row && selectedSquare.col === col;
  };

  // Helper: Get piece unicode symbol
  const getPieceSymbol = (piece: Piece | null | undefined): string => {
    if (!piece) return '';

    const symbols: Record<string, Record<Color, string>> = {
      pawn: { white: '♙', black: '♟' },
      rook: { white: '♖', black: '♜' },
      knight: { white: '♘', black: '♞' },
      bishop: { white: '♗', black: '♝' },
      queen: { white: '♕', black: '♛' },
      king: { white: '♔', black: '♚' },
    };

    return symbols[piece.type]?.[piece.color] || '?';
  };

  // Helper: Square background color
  const getSquareColor = (row: number, col: number): string => {
    const isLight = (row + col) % 2 === 0;
    const base = isLight ? 'bg-amber-100' : 'bg-amber-700';

    if (isSelected(row, col)) {
      return 'bg-yellow-300';
    }

    if (isHighlighted(row, col)) {
      return isLight ? 'bg-yellow-200' : 'bg-yellow-600';
    }

    return base;
  };

  // Render board (8x8)
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <div className="flex gap-1">
        {/* File labels (a-h) */}
        <div className="w-12" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
          <div key={`file-${col}`} className="w-12 h-6 flex items-center justify-center text-sm font-bold">
            {String.fromCharCode(97 + col)}
          </div>
        ))}
      </div>

      {/* Board rows */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
        <div key={`row-${row}`} className="flex gap-1">
          {/* Rank labels (8-1) */}
          <div className="w-12 h-12 flex items-center justify-center text-sm font-bold">
            {8 - row}
          </div>

          {/* Squares */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => {
            const boardRow = gameState.board[row];
            const squarePiece = boardRow ? boardRow[col] : null;
            const symbol = getPieceSymbol(squarePiece);

            return (
              <button
                key={`square-${row}-${col}`}
                onClick={() => handleSquareClick(row, col)}
                className={`
                  w-12 h-12
                  flex items-center justify-center
                  text-3xl font-bold
                  cursor-pointer
                  border border-gray-400
                  transition-colors
                  ${getSquareColor(row, col)}
                  ${isHighlighted(row, col) ? 'ring-2 ring-green-400' : ''}
                  hover:opacity-80
                `}
              >
                {symbol}
              </button>
            );
          })}
        </div>
      ))}

      {/* Info section */}
      <div className="mt-4 text-center">
        <p className="text-sm">
          To move: <span className="font-bold uppercase">{gameState.currentPlayer}</span>
        </p>
        {selectedSquare && (
          <p className="text-xs text-gray-600">
            Selected: {String.fromCharCode(97 + selectedSquare.col)}{8 - selectedSquare.row}
            {' '}
            ({legalMoves.length} legal moves)
          </p>
        )}
      </div>
    </div>
  );
};

export default Board;
