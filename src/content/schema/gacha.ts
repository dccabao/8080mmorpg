import { z } from 'zod';
import { Id, Rarity } from './common';

export const BannerDef = z.object({
  id: Id,
  name: z.string(),
  ticketsPerPull: z.number().int().positive(),
  /** Chance per pull. Must total 1. A player sees exactly these numbers in the altar UI. */
  rates: z.record(Rarity, z.number().min(0).max(1)),
  /** At pull N without this rarity or better, pull N is upgraded to it. */
  pity: z.array(z.object({ rarity: Rarity, every: z.number().int().positive() })),
  /** Rarity is read from the item. Weight is relative within that rarity. */
  pool: z.array(z.object({ itemId: Id, weight: z.number().positive() })).min(1),
});
export type BannerDef = z.infer<typeof BannerDef>;

export const GachaConfig = z.object({
  shardsPerTicket: z.number().int().positive(),
  /** An already owned cosmetic turns into shards. Cards and weapons stack instead. */
  duplicateCosmeticShards: z.record(Rarity, z.number().int().nonnegative()),
  banners: z.array(BannerDef).min(1),
});
export type GachaConfig = z.infer<typeof GachaConfig>;
