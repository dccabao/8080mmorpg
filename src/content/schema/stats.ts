import { z } from 'zod';

export const PRIMARY_STATS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'] as const;
export const PrimaryStat = z.enum(PRIMARY_STATS);
export type PrimaryStat = z.infer<typeof PrimaryStat>;

/** Points the player has allocated. Gear and buffs are never written here. */
export const PrimaryStats = z.object({
  str: z.number().int().min(1).max(99),
  agi: z.number().int().min(1).max(99),
  vit: z.number().int().min(1).max(99),
  int: z.number().int().min(1).max(99),
  dex: z.number().int().min(1).max(99),
  luk: z.number().int().min(1).max(99),
});
export type PrimaryStats = z.infer<typeof PrimaryStats>;

/**
 * Computed by the host from primary stats + gear + cards + statuses + blessings.
 * Never saved. Fractions are 0..1 unless noted.
 */
export const DERIVED_STATS = [
  'maxHp', 'maxSp', 'hpRegen', 'spRegen',
  'atk', 'matk', 'def', 'mdef',
  'hit', 'flee',
  'critChance', // fraction
  'critDamage', // multiplier, 1.5 = +50%
  'attackSpeed', // attacks per second
  'castSpeed', // multiplier, 1 = base
  'cooldownRate', // multiplier on recovery, 1 = base
  'moveSpeed', // tiles per second
  'lifeSteal', // fraction of damage dealt
  'damageDealt', // multiplier, 1 = base
  'damageTaken', // multiplier, 1 = base
  'healPower', // multiplier, 1 = base
  'areaSize', // multiplier, 1 = base
  'extraProjectiles', // integer
  'dropRate', // multiplier, 1 = base
  'gachaDropRate', // multiplier, 1 = base
] as const;
export const DerivedStat = z.enum(DERIVED_STATS);
export type DerivedStat = z.infer<typeof DerivedStat>;
export type DerivedStats = Record<DerivedStat, number>;

export const AnyStat = z.enum([...PRIMARY_STATS, ...DERIVED_STATS]);
export type AnyStat = z.infer<typeof AnyStat>;
