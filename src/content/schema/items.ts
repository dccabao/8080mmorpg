import { z } from 'zod';
import { Element, Id, Rarity } from './common';
import { WeaponType } from './classes';
import { Effect } from './effects';

export const GEAR_SLOTS = ['weapon', 'offhand', 'head', 'body', 'boots', 'accessory'] as const;
export const GearSlot = z.enum(GEAR_SLOTS);
export type GearSlot = z.infer<typeof GearSlot>;

export const CosmeticSlot = z.enum(['wings', 'aura']);

const ItemBase = z.object({
  id: Id,
  name: z.string(),
  description: z.string().default(''),
  rarity: Rarity,
  iconKey: z.string(),
  sellGold: z.number().int().nonnegative().default(0),
});

/** Templates. Players own instances of gear, and counts of everything else (see player.ts). */
export const ItemDef = z.discriminatedUnion('type', [
  ItemBase.extend({
    type: z.literal('weapon'),
    weaponType: WeaponType,
    twoHanded: z.boolean().default(false),
    atk: z.number().nonnegative(),
    matk: z.number().nonnegative().default(0),
    rangeTiles: z.number().positive(),
    attacksPerSec: z.number().positive(),
    element: Element.default('neutral'),
    cardSlots: z.number().int().min(0).max(4),
    minLevel: z.number().int().positive().default(1),
    effects: z.array(Effect).default([]),
  }),
  ItemBase.extend({
    type: z.literal('armor'),
    slot: GearSlot.exclude(['weapon']),
    def: z.number().nonnegative(),
    mdef: z.number().nonnegative().default(0),
    cardSlots: z.number().int().min(0).max(1),
    minLevel: z.number().int().positive().default(1),
    effects: z.array(Effect).default([]),
  }),
  ItemBase.extend({
    type: z.literal('card'),
    fits: z.array(GearSlot).min(1),
    effects: z.array(Effect).min(1),
    /** Monster that can also drop this card directly. */
    sourceMonsterId: Id.optional(),
  }),
  ItemBase.extend({ type: z.literal('cosmetic'), slot: CosmeticSlot, vfxKey: z.string() }), // no stats, by design
  ItemBase.extend({
    type: z.literal('consumable'),
    restoreHp: z.number().nonnegative().default(0),
    restoreSp: z.number().nonnegative().default(0),
    cooldownSec: z.number().nonnegative(),
  }),
  ItemBase.extend({ type: z.literal('material') }),
]);
export type ItemDef = z.infer<typeof ItemDef>;
export type WeaponDef = Extract<ItemDef, { type: 'weapon' }>;
export type CardDef = Extract<ItemDef, { type: 'card' }>;
