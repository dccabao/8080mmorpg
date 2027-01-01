import type { Vec2 } from '../content/schema';

/** The only place that turns flat tile positions into screen positions and back. */
export const TILE_W = 128;
export const TILE_H = 64;

export const toScreen = ({ x, y }: Vec2): Vec2 => ({ x: ((x - y) * TILE_W) / 2, y: ((x + y) * TILE_H) / 2 });
export const toTile = ({ x, y }: Vec2): Vec2 => ({ x: x / TILE_W + y / TILE_H, y: y / TILE_H - x / TILE_W });

/** Draw order: whoever is further down the screen is in front. */
export const depthOf = ({ x, y }: Vec2): number => x + y;

/** Turns "up, down, left, right" on the screen into a direction on the tile plane. */
export function screenToTileDirection(right: number, down: number): Vec2 {
  const x = right + down;
  const y = down - right;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
