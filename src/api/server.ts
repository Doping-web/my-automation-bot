import express from 'express';
import { createNewGame, applyMoveFromRequest, serializeState } from '../game/api/GameController';
import { Move } from '../game/state/GameState';

const app = express();
const PORT = 3000;

app.use(express.json());

createNewGame([
  { id: 'p1', color: 'white', name: 'Player 1' },
  { id: 'p2', color: 'black', name: 'Player 2' },
]);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/game/state', (_req, res) => {
  res.json(serializeState());
});

app.post('/game/move', (req, res) => {
  const move: Move = req.body;
  try {
    const newState = applyMoveFromRequest(move);
    res.json({ success: true, state: newState });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Game server running at http://localhost:${PORT}`);
});
