import type { z } from 'zod';
import type { GachaConfig } from '../schema';

const rates = { common: 0.6, rare: 0.28, epic: 0.1, mythic: 0.02 };
const pity = [
  { rarity: 'epic' as const, every: 10 },
  { rarity: 'mythic' as const, every: 50 },
];
const even = (...ids: string[]) => ids.map((itemId) => ({ itemId, weight: 1 }));

/** Tickets are earned in play only. There is no purchase path anywhere in the schema. */
export const gacha: z.input<typeof GachaConfig> = {
  shardsPerTicket: 10,
  duplicateCosmeticShards: { common: 3, rare: 8, epic: 25, mythic: 100 },
  banners: [
    {
      id: 'monster-cards', name: 'Whispers of the Wild', ticketsPerPull: 1, rates, pity,
      pool: even('card-puffling', 'card-sproutkin', 'card-dustwing', 'card-thornback', 'card-mosshorn', 'card-gloomcap', 'card-barrow-knight', 'card-wisp', 'card-elderhorn', 'card-first-light'),
    },
    {
      id: 'armory', name: "The Wanderer's Armory", ticketsPerPull: 1, rates, pity,
      pool: even('wings-leaf', 'aura-firefly', 'wings-moth', 'thornbite-axe', 'dewlight-staff', 'reed-bow', 'pilgrim-knuckles', 'aura-petal', 'sunpetal-blade', 'bellflower-mace', 'wings-seraph', 'stormcaller-bow', 'emberheart-staff'),
    },
  ],
};
