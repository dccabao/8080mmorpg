import type { z } from 'zod';
import type { MonsterDef } from '../schema';

type Drops = z.input<typeof MonsterDef>['drops'];

/** Every normal monster shares the same shard odds: 0.7 shards a kill, so about 14 kills per pull. */
const common = (gold: number): Drops => [
  { drop: { currency: 'gold' }, chance: 0.8, amount: [gold, gold * 2] },
  { drop: { currency: 'shards' }, chance: 0.35, amount: [1, 3] },
];
const card = (itemId: string): Drops => [{ drop: { itemId }, chance: 0.01 }];
const tonic: Drops = [{ drop: { itemId: 'red-tonic' }, chance: 0.12 }];

export const monsters: z.input<typeof MonsterDef>[] = [
  { id: 'training-dummy', name: 'Straw Dummy', level: 1, race: 'plant', element: 'neutral', size: 'medium', hp: 500, atk: 1, def: 0, mdef: 0, hit: 1, flee: 0, moveSpeed: 1, attackRange: 1, attacksPerSec: 1, ai: { behavior: 'passive', aggroRange: 0, leashRange: 1 }, baseExp: 1, jobExp: 1, drops: [], spriteKey: 'mob-training-dummy' },
  { id: 'puffling', name: 'Puffling', level: 1, race: 'plant', element: 'neutral', size: 'small', hp: 45, atk: 6, def: 0, mdef: 0, hit: 10, flee: 2, moveSpeed: 1.6, attackRange: 1.2, attacksPerSec: 0.6, ai: { behavior: 'passive', aggroRange: 0, leashRange: 8 }, baseExp: 8, jobExp: 6, drops: [...common(2), ...tonic, { drop: { itemId: 'soft-fluff' }, chance: 0.4 }, ...card('card-puffling')], spriteKey: 'mob-puffling' },
  { id: 'sproutkin', name: 'Sproutkin', level: 3, race: 'plant', element: 'earth', size: 'small', hp: 90, atk: 11, def: 3, mdef: 2, hit: 16, flee: 4, moveSpeed: 1.8, attackRange: 1.2, attacksPerSec: 0.7, ai: { behavior: 'passive', aggroRange: 0, leashRange: 8 }, baseExp: 18, jobExp: 13, drops: [...common(4), ...tonic, { drop: { itemId: 'meadow-cap' }, chance: 0.04 }, ...card('card-sproutkin')], spriteKey: 'mob-sproutkin' },
  { id: 'dustwing', name: 'Dustwing', level: 5, race: 'insect', element: 'wind', size: 'small', hp: 130, atk: 17, def: 2, mdef: 6, hit: 24, flee: 16, moveSpeed: 3, attackRange: 1.2, attacksPerSec: 1.1, ai: { behavior: 'aggressive', aggroRange: 5, leashRange: 11 }, baseExp: 32, jobExp: 24, drops: [...common(6), ...tonic, { drop: { itemId: 'trail-boots' }, chance: 0.04 }, ...card('card-dustwing')], spriteKey: 'mob-dustwing' },
  { id: 'thornback', name: 'Thornback', level: 7, race: 'beast', element: 'earth', size: 'medium', hp: 260, atk: 24, def: 14, mdef: 4, hit: 28, flee: 8, moveSpeed: 2, attackRange: 1.4, attacksPerSec: 0.7, ai: { behavior: 'aggressive', aggroRange: 4, leashRange: 10 }, baseExp: 55, jobExp: 40, drops: [...common(9), ...tonic, { drop: { itemId: 'padded-tunic' }, chance: 0.04 }, { drop: { itemId: 'oak-shield' }, chance: 0.03 }, ...card('card-thornback')], spriteKey: 'mob-thornback' },
  { id: 'gloomcap', name: 'Gloomcap', level: 9, race: 'plant', element: 'shadow', size: 'medium', hp: 300, atk: 32, attackKind: 'magic', def: 6, mdef: 16, hit: 34, flee: 10, moveSpeed: 1.6, attackRange: 6, attacksPerSec: 0.6, ai: { behavior: 'ranged', aggroRange: 7, leashRange: 12 }, baseExp: 78, jobExp: 58, drops: [...common(12), ...tonic, { drop: { itemId: 'blue-tonic' }, chance: 0.15 }, ...card('card-gloomcap')], spriteKey: 'mob-gloomcap' },
  { id: 'mosshorn', name: 'Mosshorn', level: 11, race: 'beast', element: 'earth', size: 'large', hp: 620, atk: 42, def: 20, mdef: 8, hit: 38, flee: 10, moveSpeed: 2.8, attackRange: 1.8, attacksPerSec: 0.7, ai: { behavior: 'aggressive', aggroRange: 5, leashRange: 12 }, baseExp: 120, jobExp: 88, drops: [...common(16), ...tonic, { drop: { itemId: 'old-antler' }, chance: 0.1 }, ...card('card-mosshorn')], spriteKey: 'mob-mosshorn' },
  { id: 'lantern-wisp', name: 'Lantern Wisp', level: 13, race: 'spirit', element: 'fire', size: 'small', hp: 480, atk: 56, attackKind: 'magic', def: 5, mdef: 26, hit: 46, flee: 26, moveSpeed: 2.6, attackRange: 6, attacksPerSec: 0.8, ai: { behavior: 'ranged', aggroRange: 7, leashRange: 13 }, baseExp: 155, jobExp: 115, drops: [...common(20), { drop: { itemId: 'blue-tonic' }, chance: 0.2 }, { drop: { itemId: 'clover-ring' }, chance: 0.02 }, ...card('card-wisp')], spriteKey: 'mob-lantern-wisp' },
  { id: 'barrow-knight', name: 'Barrow Knight', level: 15, rank: 'elite', race: 'undead', element: 'shadow', size: 'large', hp: 1500, atk: 74, def: 32, mdef: 14, hit: 52, flee: 14, moveSpeed: 2.2, attackRange: 1.8, attacksPerSec: 0.8, ai: { behavior: 'aggressive', aggroRange: 6, leashRange: 14 }, baseExp: 340, jobExp: 250, drops: [{ drop: { currency: 'gold' }, chance: 1, amount: [40, 80] }, { drop: { currency: 'shards' }, chance: 1, amount: [2, 5] }, ...card('card-barrow-knight')], spriteKey: 'mob-barrow-knight' },
  {
    id: 'elderhorn', name: 'Elderhorn, Keeper of the Meadow', level: 18, rank: 'mvp', race: 'beast', element: 'wind', size: 'large', hp: 22000, atk: 110, def: 40, mdef: 30, hit: 70, flee: 20, moveSpeed: 2.6, attackRange: 2.5, attacksPerSec: 0.8,
    ai: { behavior: 'boss', aggroRange: 10, leashRange: 18 },
    specials: [
      { name: 'Antler Sweep', cooldownSec: 7, telegraphSec: 0.9, radius: 4, vfxKey: 'vfx-antler-sweep', actions: [{ do: 'damage', kind: 'physical', power: { base: 1.8 } }, { do: 'knockback', tiles: 3 }] },
      { name: 'Call of the Gale', belowHpPct: 0.6, cooldownSec: 16, telegraphSec: 1.4, radius: 6, vfxKey: 'vfx-gale', actions: [{ do: 'zone', radius: 6, durationSec: 5, tickSec: 0.5, affects: 'enemies', onTick: [{ do: 'damage', kind: 'magic', element: 'wind', power: { base: 0.35 } }, { do: 'status', to: 'target', statusId: 'slow', durationSec: 1 }] }] },
    ],
    baseExp: 4000, jobExp: 3000,
    drops: [{ drop: { currency: 'gold' }, chance: 1, amount: [300, 600] }, { drop: { currency: 'tickets' }, chance: 1, amount: [3, 5] }, { drop: { itemId: 'sunpetal-blade' }, chance: 0.05 }, { drop: { itemId: 'card-elderhorn' }, chance: 0.03 }],
    spriteKey: 'mob-elderhorn',
  },
];
