import { BALANCE } from '../content';
import type { EntityState } from '../content/schema';

interface Frame {
  tick: number;
  entities: Map<number, EntityState>;
}

const TICK_MS = 1000 / BALANCE.simHz;
/** Other players are drawn this far in the past, so there is usually a later snapshot to move toward. */
const DELAY_TICKS = 4;
const KEEP = 20;

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

export class SnapshotBuffer {
  private frames: Frame[] = [];
  /** Host tick minus local time. */
  private offset: number | null = null;

  /** Returns false for a snapshot older than one already seen. */
  push(tick: number, entities: EntityState[], nowMs: number): boolean {
    const newest = this.frames.at(-1);
    if (newest && tick <= newest.tick) return false;
    const offset = tick - nowMs / TICK_MS;
    // Follow the fastest arrivals at once and slow ones gently, so one late packet does not cause a jump.
    if (this.offset === null || Math.abs(offset - this.offset) > BALANCE.simHz) this.offset = offset;
    else this.offset += (offset - this.offset) * (offset > this.offset ? 0.3 : 0.03);
    this.frames.push({ tick, entities: new Map(entities.map((e) => [e.id, e])) });
    if (this.frames.length > KEEP) this.frames.shift();
    return true;
  }

  latest(id: number): EntityState | undefined {
    return this.frames.at(-1)?.entities.get(id);
  }

  sample(nowMs: number): EntityState[] {
    const first = this.frames[0];
    if (!first || this.offset === null) return [];
    const at = nowMs / TICK_MS + this.offset - DELAY_TICKS;
    let before = first;
    let after: Frame | undefined;
    for (const frame of this.frames) {
      if (frame.tick <= at) before = frame;
      else {
        after = frame;
        break;
      }
    }
    if (!after || after === before) return [...before.entities.values()];
    const t = Math.max(0, (at - before.tick) / (after.tick - before.tick));
    const next = after.entities;
    return [...before.entities.values()].map((a) => {
      const b = next.get(a.id);
      if (!b) return a;
      const pos = { x: a.pos.x + (b.pos.x - a.pos.x) * t, y: a.pos.y + (b.pos.y - a.pos.y) * t };
      return { ...a, pos, facing: lerpAngle(a.facing, b.facing, t) };
    });
  }
}
