import { z } from 'zod';
import { Id } from './common';
import { GEAR_SLOTS } from './items';
import { PrimaryStats } from './stats';

export const PROFILE_VERSION = 1;

const Count = z.number().int().nonnegative();

/** One owned piece of gear. Its stats come from the template, so balance changes reach old saves. */
export const GearInstance = z.object({
  uid: z.uuid(),
  itemId: Id,
  refine: z.number().int().min(0).max(10).default(0),
  /** Length equals the template's cardSlots. null = empty socket. */
  cards: z.array(Id.nullable()),
});
export type GearInstance = z.infer<typeof GearInstance>;

const slot = z.uuid().nullable();
export const Equipment = z.object(
  Object.fromEntries(GEAR_SLOTS.map((s) => [s, slot])) as Record<(typeof GEAR_SLOTS)[number], typeof slot>,
);

export const Character = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(16),
  classId: Id,
  ascendancyId: Id.nullable(),
  baseLevel: z.number().int().positive(),
  baseExp: Count, // progress inside the current level
  jobLevel: z.number().int().positive(), // restarts at 1 on ascending
  jobExp: Count,
  stats: PrimaryStats,
  statPoints: Count,
  skillPoints: Count,
  skills: z.record(Id, z.number().int().positive()), // skillId -> rank
  hotbar: z.array(Id.nullable()).length(6),
  equipment: Equipment, // values are GearInstance uids
});
export type Character = z.infer<typeof Character>;

/**
 * The whole save for one person, kept in their own browser.
 * Sent to the host on join, validated there, then owned by the host until they leave.
 */
export const PlayerProfile = z.object({
  version: z.literal(PROFILE_VERSION),
  playerId: z.uuid(),
  displayName: z.string().trim().min(1).max(16),
  characters: z.array(Character).max(4),
  activeCharacterId: z.uuid().nullable(),
  /** Shared by all of this person's characters. */
  wallet: z.object({ gold: Count, shards: Count, tickets: Count }),
  gear: z.array(GearInstance).max(300),
  stacks: z.record(Id, z.number().int().positive()), // cards, consumables, materials
  cosmetics: z.object({ owned: z.array(Id), wings: Id.nullable(), aura: Id.nullable() }),
  /** bannerId -> rarity -> pulls since that rarity or better. */
  gachaPity: z.record(Id, z.object({ epic: Count, mythic: Count })),
  updatedAt: z.iso.datetime(),
});
export type PlayerProfile = z.infer<typeof PlayerProfile>;
