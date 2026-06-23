/**
 * Mapping nama square catur (a1-h8) ke koordinat [row, col].
 *
 * Board orientation:
 *   row 0 = rank 8 (black back rank)
 *   row 7 = rank 1 (white back rank)
 *   col 0 = file a, col 7 = file h
 *
 * Contoh: e2 = [6, 4], c1 = [7, 2], g1 = [7, 6]
 */
export const coord: Record<string, [number, number]> = {
  // Rank 8 (row 0)
  a8: [0, 0], b8: [0, 1], c8: [0, 2], d8: [0, 3], e8: [0, 4], f8: [0, 5], g8: [0, 6], h8: [0, 7],
  // Rank 7 (row 1)
  a7: [1, 0], b7: [1, 1], c7: [1, 2], d7: [1, 3], e7: [1, 4], f7: [1, 5], g7: [1, 6], h7: [1, 7],
  // Rank 6 (row 2)
  a6: [2, 0], b6: [2, 1], c6: [2, 2], d6: [2, 3], e6: [2, 4], f6: [2, 5], g6: [2, 6], h6: [2, 7],
  // Rank 5 (row 3)
  a5: [3, 0], b5: [3, 1], c5: [3, 2], d5: [3, 3], e5: [3, 4], f5: [3, 5], g5: [3, 6], h5: [3, 7],
  // Rank 4 (row 4)
  a4: [4, 0], b4: [4, 1], c4: [4, 2], d4: [4, 3], e4: [4, 4], f4: [4, 5], g4: [4, 6], h4: [4, 7],
  // Rank 3 (row 5)
  a3: [5, 0], b3: [5, 1], c3: [5, 2], d3: [5, 3], e3: [5, 4], f3: [5, 5], g3: [5, 6], h3: [5, 7],
  // Rank 2 (row 6)
  a2: [6, 0], b2: [6, 1], c2: [6, 2], d2: [6, 3], e2: [6, 4], f2: [6, 5], g2: [6, 6], h2: [6, 7],
  // Rank 1 (row 7)
  a1: [7, 0], b1: [7, 1], c1: [7, 2], d1: [7, 3], e1: [7, 4], f1: [7, 5], g1: [7, 6], h1: [7, 7],
};

/**
 * Helper: cari nama square dari koordinat [row, col].
 * Contoh: [6, 4] → 'e2', [7, 2] → 'c1'
 */
export function posToSquare(pos: [number, number]): string {
  const [row, col] = pos;
  const file = String.fromCharCode('a'.charCodeAt(0) + col);
  const rank = String(8 - row);
  return file + rank;
}

/**
 * Helper: convert nama square ke koordinat.
 * Contoh: 'e2' → [6, 4], 'c1' → [7, 2]
 */
export function squareToPos(square: string): [number, number] {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = 8 - parseInt(square[1]!, 10);
  return [rank, file];
}
