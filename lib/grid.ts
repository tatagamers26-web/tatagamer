export const GRID_PER_PAGE = 60;
export const GRID_FEATURED_POOL = 60;

// Bento grid pattern: tiles span 1-3 cells in dense flow.
export const GRID_SPANS = [
  3, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 3, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1,
] as const;

export const GRID_BIG_SLOTS = GRID_SPANS.filter((s) => s > 1).length;

export interface BentoTile<T> {
  game: T;
  span: number;
}

/**
 * Interleave featured multi-cell tiles and standard 1x1 tiles using GRID_SPANS.
 */
export function buildBentoTiles<T>(featured: T[], standard: T[]): BentoTile<T>[] {
  const big = [...featured];
  const small = [...standard];
  const tiles: BentoTile<T>[] = [];

  for (let i = 0; small.length > 0 || big.length > 0; i++) {
    const rawSpan = GRID_SPANS[i % GRID_SPANS.length];
    const useBig = rawSpan > 1 && big.length > 0;
    const game = useBig ? big.shift() : (small.shift() ?? big.shift());
    if (!game) break;
    tiles.push({ game, span: useBig ? rawSpan : 1 });
  }

  return tiles;
}
