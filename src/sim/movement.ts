import type { MapDef, Vec2 } from '../content/schema';
import { LANDMARK_RADIUS, PROP_RADIUS, propAt } from './scenery';

export const BODY_RADIUS = 0.3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Shortens anything longer than 1, so a changed client cannot run faster than everyone else. */
export function limitMove(move: Vec2): Vec2 {
  const len = Math.hypot(move.x, move.y);
  return len > 1 ? { x: move.x / len, y: move.y / len } : { x: move.x, y: move.y };
}

/**
 * One fixed step. The host and the client's prediction both call this with the same input,
 * which is why the player's own movement feels instant and rarely needs correcting.
 */
export function stepMove(map: MapDef, from: Vec2, move: Vec2, speed: number, dt: number): Vec2 {
  const dir = limitMove(move);
  const pos = { x: from.x + dir.x * speed * dt, y: from.y + dir.y * speed * dt };
  const pushOut = (cx: number, cy: number, radius: number) => {
    const dx = pos.x - cx;
    const dy = pos.y - cy;
    const dist = Math.hypot(dx, dy);
    const min = radius + BODY_RADIUS;
    if (dist >= min) return;
    if (dist < 1e-6) pos.x = cx + min;
    else {
      pos.x = cx + (dx / dist) * min;
      pos.y = cy + (dy / dist) * min;
    }
  };
  const tx = Math.floor(pos.x);
  const ty = Math.floor(pos.y);
  for (let y = ty - 1; y <= ty + 1; y++)
    for (let x = tx - 1; x <= tx + 1; x++) {
      const prop = propAt(map, x, y);
      if (prop) pushOut(x + 0.5, y + 0.5, PROP_RADIUS[prop]);
    }
  for (const l of map.landmarks) pushOut(l.at.x, l.at.y, LANDMARK_RADIUS);
  for (const f of map.fixtures) pushOut(f.at.x, f.at.y, BODY_RADIUS);
  pos.x = clamp(pos.x, BODY_RADIUS, map.size.w - BODY_RADIUS);
  pos.y = clamp(pos.y, BODY_RADIUS, map.size.h - BODY_RADIUS);
  return pos;
}
