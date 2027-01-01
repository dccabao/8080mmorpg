import { z } from 'zod';
import { DamageKind, Element, Id, Race, Rarity, Rect, Size, Vec2 } from './common';
import { Action, Effect } from './effects';

const Range = z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]);

/** Each entry rolls on its own, for each player who took part in the kill. */
export const DropEntry = z.object({
  drop: z.union([
    z.object({ itemId: Id }),
    z.object({ currency: z.enum(['gold', 'shards', 'tickets']) }),
  ]),
  chance: z.number().gt(0).max(1),
  amount: Range.default([1, 1]),
});

export const MonsterDef = z.object({
  id: Id,
  name: z.string(),
  level: z.number().int().positive(),
  rank: z.enum(['normal', 'elite', 'mvp']).default('normal'),
  race: Race,
  element: Element,
  size: Size,
  hp: z.number().positive(),
  atk: z.number().positive(),
  attackKind: DamageKind.default('physical'),
  def: z.number().nonnegative(),
  mdef: z.number().nonnegative(),
  hit: z.number().positive(),
  flee: z.number().nonnegative(),
  moveSpeed: z.number().positive(),
  attackRange: z.number().positive(),
  attacksPerSec: z.number().positive(),
  ai: z.object({
    behavior: z.enum(['passive', 'aggressive', 'ranged', 'boss']),
    aggroRange: z.number().nonnegative(),
    leashRange: z.number().positive(),
  }),
  /** Boss attacks. Telegraph is the warning time shown on the ground. */
  specials: z
    .array(
      z.object({
        name: z.string(),
        belowHpPct: z.number().gt(0).max(1).default(1),
        cooldownSec: z.number().positive(),
        telegraphSec: z.number().positive(),
        radius: z.number().positive(),
        actions: z.array(Action).min(1),
        vfxKey: z.string(),
      }),
    )
    .default([]),
  baseExp: z.number().int().positive(),
  jobExp: z.number().int().positive(),
  drops: z.array(DropEntry),
  spriteKey: z.string(),
});
export type MonsterDef = z.infer<typeof MonsterDef>;

export const ZoneDef = z.object({
  id: Id,
  name: z.string(),
  kind: z.enum(['safe', 'field', 'boss']),
  area: Rect, // tiles
  levels: z.tuple([z.number().int().positive(), z.number().int().positive()]).optional(),
  spawns: z
    .array(z.object({ monsterId: Id, maxAlive: z.number().int().positive(), respawnSec: z.number().nonnegative() }))
    .default([]),
  /** Party kills that count as one cleared wave and open a blessing draft. */
  killsPerWave: z.number().int().positive().optional(),
});

export const MapDef = z.object({
  id: Id,
  name: z.string(),
  size: z.object({ w: z.number().int().positive(), h: z.number().int().positive() }), // tiles
  playerSpawn: Vec2,
  landmarks: z.array(
    z.object({ id: Id, kind: z.enum(['merchant', 'gachaAltar', 'partyBoard', 'jobMaster']), at: Vec2 }),
  ),
  zones: z.array(ZoneDef).min(1),
  /** Monsters that stand still at a fixed spot, such as the camp's training dummies. */
  fixtures: z.array(z.object({ monsterId: Id, at: Vec2 })).default([]),
  tilesetKey: z.string(),
  musicKey: z.string(),
});
export type MapDef = z.infer<typeof MapDef>;

export const BlessingDef = z.object({
  id: Id,
  name: z.string(),
  description: z.string(),
  rarity: Rarity,
  maxStacks: z.number().int().positive(),
  /** Applied once per stack. */
  effects: z.array(Effect).min(1),
  /** Empty = offered to everyone. */
  classIds: z.array(Id).default([]),
  iconKey: z.string(),
});
export type BlessingDef = z.infer<typeof BlessingDef>;
