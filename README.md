# my-automation-bot: Chess Engine & UI

**Status:** ✅ v1.0.0 RELEASED - Feature-complete chess engine with React UI, PGN analysis, async evaluation, and opening book. 125 tests passing.

A fully-functional chess engine written in TypeScript with a React-based UI, complete with game state management, move validation, checkmate/stalemate detection, algebraic notation support (SAN), PGN import/export, interactive game analysis with Web Worker evaluation, and opening book lookup. Designed as a modular system for building chess-like strategy games.

## Features

### Game Engine ✅
- Complete chess rule implementation (move validation, castling, en passant, pawn promotion)
- Checkmate and stalemate detection
- Check detection and validation
- FEN serialization/deserialization (save/load game state)
- Standard Algebraic Notation (SAN) parsing and generation
- Minimax search with alpha-beta pruning and quiescence search
- Transposition table for search optimization
- Move perft validation (test fixture generation)

### PGN Import/Export ✅ (Phase 2)
- Parse standard PGN files (metadata, moves, annotations)
- Export games to valid PGN format
- Round-trip validation (parse → format → parse)
- Support for SAN notation, check/checkmate symbols, move annotations

### Game Analysis Mode ✅ (Phase 2-3)
- Interactive move navigation (step forward/backward through game)
- Position evaluation display (score bar + best move)
- PGN file upload and playback
- Async evaluation via Web Workers (non-blocking UI)
- Zobrist hash caching for fast re-evaluation
- Loading indicators during background search

### Web Worker Optimization ✅ (Phase 3)
- Non-blocking AI evaluation in background thread
- Cached position analysis (avoid redundant searches)
- Graceful fallback to sync eval on worker errors
- Responsive UI during engine thinking

### Opening Book ✅ (Phase 4)
- 30+ standard opening positions (Italian, Sicilian, French, Caro-Kann, Queen's Gambit, etc.)
- Instant move lookup in opening phase (first ~15 moves)
- Fallback to minimax search for unknown positions
- Opening name metadata

### UI ✅
- React-based interactive chessboard
- Visual feedback for valid moves, check, checkmate, stalemate
- Game state display (current player, move history)
- Piece selection and move execution
- Board state updates on valid moves
- Game-over alerts (checkmate/stalemate with disable)

### Testing ✅
- 125 automated tests across all modules
- Engine tests: move validation, special moves, game end conditions
- SAN tests: notation parsing and generation for all move types
- Search tests: minimax, alpha-beta, quiescence search
- Perft tests: node count validation (8902 nodes @ depth 3)
- PGN tests: parser, writer, round-trip validation (20 tests)
- Analysis tests: async evaluation, caching, error handling (18 tests)
- Opening book tests: lookup, fallback, position matching (16 tests)

## Project Structure

```
my-automation-bot/
├── src/
│   ├── game/
│   │   ├── engine/
│   │   │   ├── GameEngine.ts           # Core engine & move validation
│   │   │   ├── Search.ts               # Minimax + alpha-beta + quiescence
│   │   │   ├── Evaluation.ts           # Position evaluation (material + tactics)
│   │   │   ├── TranspositionTable.ts   # Zobrist hashing + cache
│   │   │   ├── Perft.ts                # Node counting for validation
│   │   │   ├── AIWorkerManager.ts      # Web Worker pool (async search)
│   │   │   ├── AIWorker.ts             # Worker script (runs search)
│   │   │   ├── AnalysisMode.ts         # Game analysis state builder + async eval
│   │   │   ├── OpeningBook.ts          # 30+ opening positions database
│   │   │   ├── OpeningBookLookup.ts    # FEN lookup + fallback to search
│   │   │   └── *.test.ts               # All test suites (71 tests Phase 1)
│   │   ├── san/
│   │   │   ├── SanGenerator.ts         # Move → SAN notation (e2-e4, Nxf6+, etc.)
│   │   │   ├── SanParser.ts            # SAN → Move (reverse lookup)
│   │   │   └── index.ts                # Public API
│   │   ├── fen/
│   │   │   ├── FenParser.ts            # FEN string → GameState
│   │   │   ├── FenSerializer.ts        # GameState → FEN string
│   │   │   └── index.ts                # Public API
│   │   ├── state/
│   │   │   └── GameState.ts            # Type definitions (Player, Piece, Board, etc.)
│   │   ├── coord.ts                    # Coordinate helpers (rowcol ↔ algebraic)
│   │   └── api/
│   │       └── GameController.ts       # Public game API (createNewGame, applyMove, etc.)
│   ├── ui/
│   │   ├── App.tsx                     # Main React app
│   │   ├── Board.tsx                   # Chessboard component
│   │   ├── index.tsx                   # React root
│   │   └── declarations.d.ts           # Type declarations
│   ├── api/
│   │   └── server.ts                   # Express server (optional backend)
│   └── index.ts                        # CLI entry point (display board state)
├── dist/                               # TypeScript build output
├── dist-client/                        # Vite build (React UI)
├── vitest.config.ts                    # Vitest configuration
├── tsconfig.json                       # TypeScript config
├── vite.config.ts                      # Vite config (React dev server)
├── package.json                        # Dependencies
└── README.md                           # This file
```

## Tech Stack

- **Language:** TypeScript 6.0 with strict mode (`noUncheckedIndexedAccess`)
- **Testing:** Vitest 4.1 with UI mode
- **Build (Backend):** TypeScript compiler
- **Build (UI):** Vite 8.1 + React 18.2
- **Linting:** ESLint 9 + Prettier 3.8
- **Runtime:** Node.js 22+ (backend), Browser (UI)
- **Game Logic:** Pure TypeScript (no external chess libs—fully custom implementation)

## Quick Start

### Setup
```bash
cd D:\Dev\my-automation-bot
npm install
```

### Development

**Run tests (all 71 tests)**
```bash
npm test
```

**Run tests in watch mode**
```bash
npm test:watch
```

**Start React UI dev server**
```bash
npm run dev:ui
# Opens http://localhost:5173 in your browser
```

**Build React UI for production**
```bash
npm run build:ui
```

**Preview production UI locally**
```bash
npm run preview
```

**Run CLI (display board state)**
```bash
npm run dev
```

**Start Express backend server**
```bash
npm run serve
```

### Code Quality
```bash
npm run lint          # Check ESLint issues
npm run format        # Auto-format with Prettier
npm run build         # Compile TypeScript
```

## Game Rules & Controls

### Rules Implemented
- Standard chess: capture, check, checkmate, stalemate
- Special moves: castling (kingside/queenside), en passant, pawn promotion
- Move validation: piece movement patterns, friendly-fire check, pin detection
- Game end: checkmate (opponent loses), stalemate (draw)

### UI Controls
- Click a piece to select it (highlights in color)
- Click a valid square to move (green highlight shows valid destinations)
- After a valid move, board updates and turn switches
- Check: player is alerted visually; must escape check
- Checkmate/Stalemate: game-over alert appears, board becomes disabled

## API Reference

### Game Controller (`src/game/api/GameController.ts`)

```typescript
// Create new game (white to play)
const engine = createNewGame(players);

// Get current game state
const state = engine.getState();
// Returns: { board, currentPlayer, moveHistory, castleRights, enPassantTarget, ... }

// Get valid moves for a piece at [row, col]
const moves = getValidMovesForPiece([4, 4], state);
// Returns: Move[] where Move = { from: [r,c], to: [r,c], piece, captured?, promotion? }

// Apply a move to the board (returns new state, doesn't mutate)
const newState = applyMoveClone(state, move);

// Check game end conditions
isCheckmate(state)    // Returns: boolean
isStalemate(state)    // Returns: boolean
isInCheck(state)      // Returns: boolean
```

### SAN Notation (`src/game/san/index.ts`)

```typescript
// Generate SAN from move + state
const san = generateSAN(move, state);
// Returns: "e4", "Nxf6+", "O-O", "e8=Q#", etc.

// Parse SAN back to move
const move = parseSAN(san, state);
// Returns: Move object or throws error if invalid
```

### FEN (`src/game/fen/index.ts`)

```typescript
// Save state to FEN string
const fen = serializeGameStateFen(state);
// Returns: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

// Load state from FEN string
const state = parseGameStateFen(fen);
// Returns: GameState object
```

## Testing

### Run All Tests
```bash
npm test
```

### Expected Output (v1.0.0)
```
Test Files  7 passed | 1 skipped (8)
Tests  125 passed | 4 skipped (129)
Duration  ~6s
```

### Breakdown by Phase
- **Phase 1 (Core Engine):** 71 tests (GameEngine, SAN, Search, Perft)
- **Phase 2 (PGN + Analysis):** 20 tests (PgnParser, PgnWriter)
- **Phase 3 (Web Workers):** 18 tests (AnalysisMode, async eval)
- **Phase 4 (Opening Book):** 16 tests (OpeningBook, lookup)

### Running Specific Tests
```bash
npx vitest run src/game/engine/GameEngine.test.ts
npx vitest run src/game/san/SAN.test.ts
```

### Watch Mode (Development)
```bash
npm run test:watch
# Tests re-run on file changes
```

## Development Workflow

### Adding a New Feature
1. Write test first (TDD): add test to `*.test.ts` file
2. Run `npm test:watch` to validate test failure
3. Implement feature to pass test
4. Run `npm run lint` and `npm run format`
5. Verify all tests still pass: `npm test`

### Debugging Engine Issues
- Use `GameState` type to inspect board state
- Add logging to `Search.ts` for move selection
- Run perft tests to validate move generation

### Frontend Updates
1. Modify `src/ui/Board.tsx` or `src/ui/App.tsx`
2. Start dev server: `npm run dev:ui`
3. Browser hot-reloads on changes
4. Build for production: `npm run build:ui`

## Release Status

**v1.0.0** ✅ STABLE (2026-07-04)

### What's Included
- ✅ Complete chess engine (Phase 1: 71 tests)
- ✅ PGN import/export + game analysis UI (Phase 2: 20 tests)
- ✅ Web Worker async evaluation (Phase 3: 18 tests)
- ✅ Opening book with 30+ positions (Phase 4: 16 tests)
- ✅ 125 total tests, TypeScript strict mode, full documentation

### Ready for Production
- Suitable for chess game development
- Extensible architecture for custom features
- Comprehensive test coverage
- Well-documented API

## Future Roadmap (v1.1+)

### Version 1.1: Persistent Storage
- **IndexedDB game storage:** Save/load analyzed games locally
- **Game collections:** Organize and export multiple games
- **Est. release:** Q3 2026

### Version 1.2: Multiplayer
- **WebSocket integration:** Real-time 2-player games
- **Server validation:** Move legality checked server-side
- **Game lobby:** Matchmaking and invite system
- **Est. release:** Q4 2026

### Version 2.0: Advanced Engine
- **Improved evaluation:** Pawn structure, king safety, piece activity
- **Endgame tables:** Perfect play in 7+ piece endgames
- **Opening refinement:** Extended book from Lichess/Polyglot
- **Time management:** Adaptive depth based on remaining time
- **Est. release:** 2027

## Architecture Notes

### State Management
- **Immutable game state:** `applyMoveClone()` returns new state, doesn't mutate
- **Move validation:** Checked before applying (no invalid states possible)
- **Piece representation:** `Piece = { type, color }` (minimal, extensible)

### Board Representation
- **8×8 array:** `board[row][col]` where row 0 = rank 8 (black), row 7 = rank 1 (white)
- **Coordinates:** Algebraic (a-h, 1-8) converted to array indices via `coord.ts`
- **Type safety:** `noUncheckedIndexedAccess=true` enforces optional checks

### Move Validation Pipeline
1. Piece type → determine legal move patterns
2. Check legal destination (on board, not friendly piece)
3. Validate special moves (castling, en passant, promotion)
4. Simulate move → check if leaves king in check (illegal move)
5. Return valid moves list

### Search Algorithm
- **Minimax with alpha-beta pruning:** Eliminate dead branches
- **Quiescence search:** Analyze forcing moves (captures, checks) at leaf nodes
- **Transposition table:** Cache evaluated positions (Zobrist hashing)
- **Iterative deepening:** Search depth 1, 2, 3... progressively for time management

## Known Issues & Workarounds

- **AIWorkerManager tests skipped:** Web Worker tests require browser environment; run in Vitest UI or browser for full validation
- **Board display in CLI:** Simple text-based board (no graphics); UI version is recommended
- **No time management:** Engine searches to fixed depth (no adaptive time allocation yet)

## Contributing

1. Fork or clone the repo
2. Create feature branch: `git checkout -b feature/your-feature`
3. Write tests first (TDD)
4. Implement feature to pass tests
5. Run full test suite and linters
6. Commit and push
7. Open PR with description of changes

## License

ISC

---

**Version:** 1.0.0 ✅  
**Last Updated:** 2026-07-04  
**Release Date:** 2026-07-04  
**Maintainer:** lalaa  
**Status:** STABLE - Production Ready
