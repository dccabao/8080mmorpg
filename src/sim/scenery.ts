import type { MapDef, Vec2 } from '../content/schema';
import { tileNoise } from './rng';

/** Trees and rocks are worked out from the tile position. Host and guests agree without sending them. */
export type PropKind = 'tree' | 'rock';

/** Chance per tile of [tree, rock] in each zone. */
const DENSITY: Record<string, readonly [number, number]> = {
  camp: [0, 0],
  dewgrass: [0.015, 0.006],
  'windmill-rise': [0.01, 0.018],
  gloomwood: [0.07, 0.008],
  'old-barrows': [0.008, 0.045],
  'elder-glade': [0.025, 0.004],
};
const WILDS: readonly [number, number] = [0.05, 0.01];

export const PROP_RADIUS: Record<PropKind, number> = { tree: 0.35, rock: 0.4 };
export const LANDMARK_RADIUS = 0.8;
const CLEARANCE = 3;

export function zoneAt(map: MapDef, pos: Vec2): MapDef['zones'][number] | undefined {
  return map.zones.find((z) => pos.x >= z.area.x && pos.x < z.area.x + z.area.w && pos.y >= z.area.y && pos.y < z.area.y + z.area.h);
}

/** The prop standing in the middle of tile (tx, ty), if any. */
export function propAt(map: MapDef, tx: number, ty: number): PropKind | null {
  if (tx < 0 || ty < 0 || tx >= map.size.w || ty >= map.size.h) return null;
  const at = { x: tx + 0.5, y: ty + 0.5 };
  const zone = zoneAt(map, at);
  const [tree, rock] = (zone && DENSITY[zone.id]) ?? WILDS;
  const roll = tileNoise(tx, ty);
  const kind = roll < tree ? 'tree' : roll < tree + rock ? 'rock' : null;
  if (!kind) return null;
  const near = (p: Vec2) => Math.hypot(p.x - at.x, p.y - at.y) < CLEARANCE;
  return near(map.playerSpawn) || map.fixtures.some((f) => near(f.at)) ? null : kind;
}
