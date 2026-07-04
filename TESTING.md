# Testing & Debugging Guide

## Running Tests

### Quick Start
```bash
# Run all tests once
npm test

# Run tests in watch mode (re-run on file change)
npm run test:watch

# Run specific test file
npx vitest run src/game/engine/GameEngine.test.ts
```

### Test Results Format
```
Test Files  4 passed | 1 skipped (5)
Tests  71 passed | 4 skipped (75)
Start at  HH:MM:SS
Duration  ~6s (transform 385ms, setup 0ms, import 557ms, tests 6.68s)
```

## Test Coverage by Module

### GameEngine Tests (24 tests)
**File:** `src/game/engine/GameEngine.test.ts`

**Coverage:**
- Pawn moves: single step, double step, capture, en passant
- Piece moves: rook, bishop, knight, queen, king patterns
- Special moves: castling (kingside/queenside), pawn promotion
- Move validation: piece not on board, friendly piece check
- Game rules: check detection, checkmate, stalemate
- Move history: tracking moves, castling rights updates

**Key Tests:**
```
✓ Pawn moves one square forward
✓ Pawn captures diagonally
✓ En passant capture
✓ Rook moves straight
✓ Knight moves in L-shape
✓ Castling kingside (white)
✓ Castling queenside (black)
✓ Cannot castle through check
✓ Checkmate detection (back rank mate)
✓ Stalemate detection (no moves, not in check)
✓ Move validation: illegal move rejected
```

### SAN Tests (19 tests)
**File:** `src/game/san/SAN.test.ts`

**Coverage:**
- Basic notation: move to square (e4, e2e4)
- Captures: piece captures (exd5, Nxf6)
- Checks: move gives check (Nf3+, Qh5+)
- Checkmate: move delivers mate (Qh7#)
- Castling: kingside (O-O), queenside (O-O-O)
- Promotion: pawn reaches rank 8 (e8=Q, e8=Q+, e8=Q#)
- Disambiguation: multiple pieces to same square (Nbd2, Rfd1)
- Round-trip consistency: SAN → Move → SAN must match

**Key Tests:**
```
✓ Generates e4 for pawn push
✓ Generates exd5 for pawn capture
✓ Generates Nxf6+ for knight capture with check
✓ Generates O-O for kingside castling
✓ Generates e8=Q# for pawn promotion with checkmate
✓ Parses e4 back to correct move
✓ Round-trip: move → SAN → move (no loss)
```

### Search Tests (20 tests)
**File:** `src/game/engine/Search.test.ts`

**Coverage:**
- Minimax search: finds best move at shallow depths
- Alpha-beta pruning: evaluation correctness with pruning
- Quiescence search: avoids horizon effect
- Move evaluation: material + tactical scoring
- Search depth: depth 2 consistency, depth 3 thoroughness

**Key Tests:**
```
✓ Depth 2 search: same move on starting position (consistent)
✓ Depth 3 search: recognizes strong moves (e4, d4)
✓ Quiescence search: sees queen sacrifice is bad
✓ Evaluation: checks adds to score
✓ Transposition table: reduces duplicate evaluations
```

### Perft Tests (8 tests)
**File:** `src/game/engine/Perft.test.ts`

**Coverage:**
- Perft (Performance Test): node counting from starting position
- Depth validation: depth 3 = 8902 nodes (standard baseline)
- Per-move breakdown: distribution of nodes across moves
- Move generation correctness: no duplicates, no missing moves

**Key Tests:**
```
✓ Perft depth 3: returns 8902 nodes (standard value)
✓ Per-move distribution (e4: 600, d4: 560, ... TOTAL: 8902)
✓ Move generation: all legal moves counted exactly once
```

**Expected Perft Output (depth 3, starting position):**
```
e4: 600    e3: 599    d4: 560    d3: 539    c4: 441    Nc3: 440
Nf3: 440   b4: 421    g4: 421    a4: 420    b3: 420    c3: 420
g3: 420    h4: 420    f4: 401    Na3: 400   Nh3: 400   a3: 380
f3: 380    h3: 380
TOTAL: 8902
```

### AIWorkerManager Tests (4 tests, skipped)
**File:** `src/game/engine/AIWorkerManager.test.ts`

**Status:** Skipped in Node.js (requires browser environment)

**Why Skipped:**
- Web Workers only available in browsers
- Node.js doesn't have Worker API
- Run in browser or Vitest UI for full validation

**To Enable:**
```bash
# In browser (Vitest UI)
npm run test:watch
# Then open UI at http://localhost:51204, click AIWorkerManager tests

# Or run specific file in browser context
npx vitest run --browser chromium src/game/engine/AIWorkerManager.test.ts
```

## Debugging Techniques

### 1. Add Logging to Engine

**File:** `src/game/engine/GameEngine.ts`

```typescript
// Add console.log at key points
export function getValidMovesForPiece(pos: [number, number], state: GameState): Move[] {
  const piece = state.board[pos[0]]?.[pos[1]];
  
  // Debug log
  console.log(`getValidMovesForPiece called at [${pos[0]}, ${pos[1]}]`);
  console.log(`Piece found:`, piece);
  
  // ... rest of function
  
  console.log(`Found ${moves.length} valid moves`);
  return moves;
}
```

### 2. Inspect Game State

**In tests:**
```typescript
import { describe, it, expect } from 'vitest';
import { createNewGame } from '../api/GameController';

it('should show game state', () => {
  const players = [
    { id: 'p1', color: 'white', name: 'Player 1' },
    { id: 'p2', color: 'black', name: 'Player 2' },
  ];
  
  const engine = createNewGame(players);
  const state = engine.getState();
  
  // Print board
  console.log('Board:');
  for (let row = 0; row < 8; row++) {
    const rowStr = state.board[row]!
      .map(p => p ? `${p.color[0]}${p.type[0]}` : '..')
      .join(' ');
    console.log(`${row}: ${rowStr}`);
  }
  
  // Print state
  console.log('Current player:', state.currentPlayer.name);
  console.log('Castling rights:', state.castleRights);
  console.log('En passant target:', state.enPassantTarget);
});
```

### 3. Debug Search Issues

**File:** `src/game/engine/Search.ts`

```typescript
// Add depth tracking
function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  debug = false
): number {
  const indent = '  '.repeat(4 - depth);
  
  if (debug) {
    console.log(`${indent}minimax depth=${depth} alpha=${alpha} beta=${beta}`);
  }
  
  // ... rest of function
  
  if (debug && depth === 3) {
    console.log(`${indent}→ eval=${eval}`);
  }
  
  return eval;
}

// Call with debug flag
const bestScore = minimax(state, 3, -Infinity, Infinity, true, true);
```

### 4. Perft Debugging

**Count nodes at each depth:**
```bash
npm run test:watch
# Then run Perft tests, inspect per-move counts
```

**Expected progression:**
- Depth 1: 20 moves
- Depth 2: 400 positions
- Depth 3: 8902 positions (validate here)

### 5. SAN Parsing Issues

**Test parser directly:**
```typescript
import { parseSAN } from '../san/index';
import { createNewGame } from '../api/GameController';

// Create game
const engine = createNewGame(players);
const state = engine.getState();

// Test parsing
try {
  const move = parseSAN('e4', state);
  console.log('Parsed move:', move);
} catch (e) {
  console.error('Parse error:', e);
}
```

## Common Issues & Fixes

### Issue: Move appears valid but isCheckmate() returns false

**Cause:** Not all pieces checked for valid moves

**Fix:** Verify loop covers all pieces on board
```typescript
function isCheckmate(state: GameState): boolean {
  if (!isInCheck(state)) return false;
  
  // Check EVERY piece of current player
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row]?.[col];
      if (!piece || piece.color !== state.currentPlayer.color) continue;
      
      const moves = getValidMovesForPiece([row, col], state);
      if (moves.length > 0) return false;  // Has a move, not checkmate
    }
  }
  
  return true;  // No moves, in check = checkmate
}
```

### Issue: SAN notation generates wrong string

**Cause:** Disambiguation logic missing or incorrect

**Fix:** Check all pieces of same type can move to destination
```typescript
// Find all pieces of same type that can move to destination
const candidates = [];
for (let row = 0; row < 8; row++) {
  for (let col = 0; col < 8; col++) {
    const p = state.board[row]?.[col];
    if (!p || p.type !== move.piece.type || p.color !== move.piece.color) continue;
    
    const valid = getValidMovesForPiece([row, col], state);
    if (valid.some(m => m.to[0] === move.to[0] && m.to[1] === move.to[1])) {
      candidates.push([row, col]);
    }
  }
}

// If multiple candidates, need disambiguation
if (candidates.length > 1) {
  // Use file (column) if different, else use rank (row)
  const fileDiff = candidates.some(c => c[1] !== move.from[1]);
  if (fileDiff) {
    return `${char}${colToFile(move.from[1])}${dest}`;
  } else {
    return `${char}${8 - move.from[0]}${dest}`;
  }
}
```

### Issue: Search returns different move each time

**Cause:** Evaluation tie (multiple moves score equally), no move ordering

**Fix:** Add move ordering or consistent tiebreaker
```typescript
// Sort moves by estimated value (captures first, checks second)
const sortedMoves = moves.sort((a, b) => {
  if (a.captured && !b.captured) return -1;
  if (!a.captured && b.captured) return 1;
  if (a.captured && b.captured) return 0;  // Both captures, equal priority
  return 0;
});

// Now search in consistent order
for (const move of sortedMoves) {
  // ... minimax continues
}
```

### Issue: Performance degradation after many moves

**Cause:** Transposition table full, memory leak possible

**Fix:** Clear cache periodically
```typescript
// In AIWorkerManager or before new game
const tt = new TranspositionTable();
// ... play moves ...

// Every 100 moves, clear and reset
if (moveHistory.length % 100 === 0) {
  tt.clear();
}
```

## Performance Testing

### Measure Move Generation Time
```bash
npm run test:watch
# Run GameEngine tests, note time taken
# Expected: <50ms for all moves from starting position
```

### Measure Search Time
```bash
npm run test:watch
# Run Search tests, note time per depth
# Expected: depth 2 = <50ms, depth 3 = <500ms
```

### Profile Memory Usage
```typescript
// Before game
const before = process.memoryUsage().heapUsed / 1024 / 1024;

// Play 50 moves
for (let i = 0; i < 50; i++) {
  const moves = getValidMovesForPiece([4, 4], state);
  state = applyMoveClone(state, moves[0]);
}

// After game
const after = process.memoryUsage().heapUsed / 1024 / 1024;
console.log(`Memory used: ${(after - before).toFixed(2)} MB`);
// Expected: <10MB for 50 moves
```

## Test-Driven Development (TDD) Workflow

### Adding a New Feature

1. **Write test first** (RED phase):
   ```typescript
   it('should detect three-fold repetition draw', () => {
     // Make move 1
     let state = applyMoveClone(gameState, move1);
     // Make move 2
     state = applyMoveClone(state, move2);
     // Repeat moves...
     
     // Assert draw
     expect(isThreeFoldRepetition(state)).toBe(true);
   });
   ```

2. **Run test** (should fail):
   ```bash
   npm run test:watch
   # Test fails: "isThreeFoldRepetition is not defined"
   ```

3. **Implement feature** (GREEN phase):
   ```typescript
   function isThreeFoldRepetition(state: GameState): boolean {
     const counts: Record<string, number> = {};
     
     for (const move of state.moveHistory) {
       const fen = serializeGameStateFen(applyMoveClone(state, move));
       counts[fen] = (counts[fen] || 0) + 1;
       if (counts[fen] >= 3) return true;
     }
     
     return false;
   }
   ```

4. **Run test** (should pass):
   ```bash
   npm test
   # ✓ should detect three-fold repetition draw
   ```

5. **Refactor** (REFACTOR phase):
   - Optimize algorithm
   - Improve readability
   - Add edge case tests

6. **Commit**:
   ```bash
   git add src/game/engine/Draw.ts
   git commit -m "feat: add three-fold repetition detection"
   ```

## Continuous Integration (CI)

### Pre-commit Checklist
```bash
# 1. Run all tests
npm test

# 2. Check linting
npm run lint

# 3. Format code
npm run format

# 4. Build
npm run build

# 5. Commit
git add .
git commit -m "feature/description"
```

### GitHub Actions (Optional)
Recommended workflow:
```yaml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 22
      - run: npm install
      - run: npm test
      - run: npm run lint
```

---

**Document Version**: 1.0  
**Last Updated**: 2026-07-02
