import { createNewGame } from './game/api/GameController';

const players: [import('./game/state/GameState').Player, import('./game/state/GameState').Player] = [
  { id: 'p1', color: 'white', name: 'Player 1' },
  { id: 'p2', color: 'black', name: 'Player 2' },
];

const engine = createNewGame(players);
const state = engine.getState();

console.log('Hello from my-automation-bot-chesslike\n');
console.log('Initial board:');

const pieceSymbol: Record<string, string> = {
  king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: 'P',
};

for (let row = 0; row < 8; row++) {
  const rowStr = state.board[row]!
    .map((p) => {
      if (!p) return '.';
      const s = pieceSymbol[p.type] ?? '?';
      return p.color === 'white' ? s : s.toLowerCase();
    })
    .join(' ');
  console.log(`${8 - row}  ${rowStr}`);
}
console.log('   a b c d e f g h');
