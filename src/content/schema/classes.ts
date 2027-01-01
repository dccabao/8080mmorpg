import { z } from 'zod';
import { Id, Scaled } from './common';
import { Action, Effect } from './effects';
import { PrimaryStats } from './stats';

export const WeaponType = z.enum(['sword', 'axe', 'staff', 'bow', 'mace', 'fist']);
export type WeaponType = z.infer<typeof WeaponType>;

export const SkillShape = z.discriminatedUnion('type', [
  z.object({ type: z.literal('self') }),
  z.object({ type: z.literal('single'), range: z.number().positive() }),
  z.object({ type: z.literal('circle'), range: z.number().nonnegative(), radius: z.number().positive() }), // range 0 = around caster
  z.object({ type: z.literal('cone'), range: z.number().positive(), angleDeg: z.number().positive().max(360) }),
  z.object({
    type: z.literal('projectile'),
    range: z.number().positive(),
    speed: z.number().positive(), // tiles per second
    count: z.number().int().positive().default(1),
    spreadDeg: z.number().nonnegative().default(0),
    pierce: z.number().int().nonnegative().default(0),
  }),
  z.object({ type: z.literal('screen') }), // every enemy near the caster's view
]);

const SkillBase = z.object({
  id: Id,
  name: z.string(),
  description: z.string(),
  classId: Id,
  /** null = base class skill, available before and after ascending. */
  ascendancyId: Id.nullable(),
  maxRank: z.number().int().positive().default(5),
  requires: z.array(z.object({ skillId: Id, rank: z.number().int().positive() })).default([]),
  iconKey: z.string(),
});

export const SkillDef = z.discriminatedUnion('type', [
  SkillBase.extend({
    type: z.literal('active'),
    spCost: Scaled,
    cooldownSec: z.number().nonnegative(),
    castSec: z.number().nonnegative().default(0),
    /** Gap between landing point shown and impact, e.g. a meteor. */
    delaySec: z.number().nonnegative().default(0),
    shape: SkillShape,
    /** Monk chains: usable only within windowSec after the named skill lands. */
    combo: z.object({ after: Id, windowSec: z.number().positive() }).optional(),
    actions: z.array(Action).min(1),
    vfxKey: z.string(),
    sfxKey: z.string(),
    shake: z.enum(['none', 'light', 'heavy']).default('none'),
  }),
  SkillBase.extend({
    type: z.literal('passive'),
    /** Multiplied by the current rank for "stat" effects. Other kinds ignore rank. */
    effects: z.array(Effect).min(1),
  }),
]);
export type SkillDef = z.infer<typeof SkillDef>;

export const AscendancyDef = z.object({
  id: Id,
  name: z.string(),
  fantasy: z.string(),
  bonuses: z.array(Effect),
  /** Weapon types gained on top of the base class. */
  extraWeaponTypes: z.array(WeaponType).default([]),
  resource: z.object({ name: z.string(), max: z.number().int().positive() }).optional(),
  skillIds: z.array(Id).length(3),
});
export type AscendancyDef = z.infer<typeof AscendancyDef>;

export const ClassDef = z.object({
  id: Id,
  name: z.string(),
  role: z.string(),
  startingStats: PrimaryStats,
  growth: z.object({
    baseHp: z.number().positive(),
    hpPerLevel: z.number().positive(),
    baseSp: z.number().positive(),
    spPerLevel: z.number().positive(),
  }),
  weaponTypes: z.array(WeaponType).min(1),
  startingWeaponId: Id,
  skillIds: z.array(Id).length(3),
  ascendancies: z.tuple([AscendancyDef, AscendancyDef]),
  spriteKey: z.string(),
});
export type ClassDef = z.infer<typeof ClassDef>;
