import type { z } from 'zod';
import type { Effect, ItemDef } from '../schema';

type Item = z.input<typeof ItemDef>;
type Fx = z.input<typeof Effect>;
const pct = (stat: Extract<Fx, { kind: 'stat' }>['stat'], value: number): Fx => ({ kind: 'stat', stat, op: 'pct', value });
const flat = (stat: Extract<Fx, { kind: 'stat' }>['stat'], value: number): Fx => ({ kind: 'stat', stat, op: 'flat', value });

const weapons: Item[] = [
  { id: 'training-sword', name: 'Training Sword', type: 'weapon', weaponType: 'sword', rarity: 'common', atk: 12, rangeTiles: 1.6, attacksPerSec: 1.2, cardSlots: 1, iconKey: 'it-training-sword', sellGold: 5 },
  { id: 'training-staff', name: 'Training Staff', type: 'weapon', weaponType: 'staff', rarity: 'common', atk: 6, matk: 14, rangeTiles: 6, attacksPerSec: 0.9, cardSlots: 1, iconKey: 'it-training-staff', sellGold: 5 },
  { id: 'training-bow', name: 'Training Bow', type: 'weapon', weaponType: 'bow', twoHanded: true, rarity: 'common', atk: 11, rangeTiles: 8, attacksPerSec: 1.1, cardSlots: 1, iconKey: 'it-training-bow', sellGold: 5 },
  { id: 'training-mace', name: 'Training Mace', type: 'weapon', weaponType: 'mace', rarity: 'common', atk: 10, matk: 8, rangeTiles: 1.6, attacksPerSec: 1.1, cardSlots: 1, iconKey: 'it-training-mace', sellGold: 5 },
  { id: 'thornbite-axe', name: 'Thornbite Axe', type: 'weapon', weaponType: 'axe', rarity: 'rare', atk: 30, rangeTiles: 1.6, attacksPerSec: 1, cardSlots: 2, minLevel: 5, effects: [{ kind: 'proc', on: 'basicHit', chance: 0.25, actions: [{ do: 'status', to: 'target', statusId: 'bleed', durationSec: 5 }] }], iconKey: 'it-thornbite-axe', sellGold: 60 },
  { id: 'dewlight-staff', name: 'Dewlight Staff', type: 'weapon', weaponType: 'staff', rarity: 'rare', atk: 12, matk: 34, rangeTiles: 6, attacksPerSec: 0.9, cardSlots: 2, minLevel: 5, effects: [pct('spRegen', 0.25)], iconKey: 'it-dewlight-staff', sellGold: 60 },
  { id: 'reed-bow', name: 'Whistling Reed Bow', type: 'weapon', weaponType: 'bow', twoHanded: true, rarity: 'rare', atk: 27, rangeTiles: 8.5, attacksPerSec: 1.2, cardSlots: 2, minLevel: 5, element: 'wind', effects: [flat('critChance', 0.08)], iconKey: 'it-reed-bow', sellGold: 60 },
  { id: 'pilgrim-knuckles', name: 'Pilgrim Knuckles', type: 'weapon', weaponType: 'fist', rarity: 'rare', atk: 26, rangeTiles: 1.5, attacksPerSec: 1.6, cardSlots: 2, minLevel: 10, effects: [pct('attackSpeed', 0.1)], iconKey: 'it-pilgrim-knuckles', sellGold: 60 },
  { id: 'sunpetal-blade', name: 'Sunpetal Blade', type: 'weapon', weaponType: 'sword', rarity: 'epic', atk: 52, rangeTiles: 1.8, attacksPerSec: 1.3, cardSlots: 3, minLevel: 10, element: 'holy', effects: [{ kind: 'proc', on: 'crit', chance: 0.5, internalCooldownSec: 1, actions: [{ do: 'burst', radius: 2.5, kind: 'physical', element: 'holy', power: { base: 1.2 } }] }], iconKey: 'it-sunpetal-blade', sellGold: 300 },
  { id: 'bellflower-mace', name: 'Bellflower Mace', type: 'weapon', weaponType: 'mace', rarity: 'epic', atk: 42, matk: 40, rangeTiles: 1.7, attacksPerSec: 1.1, cardSlots: 3, minLevel: 10, effects: [pct('healPower', 0.25), { kind: 'proc', on: 'cast', chance: 0.3, internalCooldownSec: 3, actions: [{ do: 'heal', to: 'party', power: { base: 0.5 } }] }], iconKey: 'it-bellflower-mace', sellGold: 300 },
  { id: 'stormcaller-bow', name: 'Stormcaller', type: 'weapon', weaponType: 'bow', twoHanded: true, rarity: 'mythic', atk: 74, rangeTiles: 9, attacksPerSec: 1.3, cardSlots: 4, minLevel: 12, element: 'wind', effects: [flat('extraProjectiles', 1), { kind: 'proc', on: 'basicHit', chance: 0.35, actions: [{ do: 'chain', jumps: 4, rangeTiles: 4, kind: 'physical', element: 'wind', power: { base: 0.9 } }] }], iconKey: 'it-stormcaller', sellGold: 1500 },
  { id: 'emberheart-staff', name: 'Emberheart', type: 'weapon', weaponType: 'staff', rarity: 'mythic', atk: 25, matk: 88, rangeTiles: 7, attacksPerSec: 1, cardSlots: 4, minLevel: 12, element: 'fire', effects: [pct('areaSize', 0.25), { kind: 'proc', on: 'kill', chance: 1, actions: [{ do: 'burst', radius: 2.5, kind: 'magic', element: 'fire', power: { base: 1.5 } }] }], iconKey: 'it-emberheart', sellGold: 1500 },
];

const armor: Item[] = [
  { id: 'meadow-cap', name: 'Meadow Cap', type: 'armor', slot: 'head', rarity: 'common', def: 4, cardSlots: 1, iconKey: 'it-meadow-cap', sellGold: 8 },
  { id: 'padded-tunic', name: 'Padded Tunic', type: 'armor', slot: 'body', rarity: 'common', def: 9, cardSlots: 1, iconKey: 'it-padded-tunic', sellGold: 10 },
  { id: 'trail-boots', name: 'Trail Boots', type: 'armor', slot: 'boots', rarity: 'common', def: 3, cardSlots: 1, effects: [pct('moveSpeed', 0.05)], iconKey: 'it-trail-boots', sellGold: 8 },
  { id: 'oak-shield', name: 'Oak Shield', type: 'armor', slot: 'offhand', rarity: 'common', def: 10, cardSlots: 1, iconKey: 'it-oak-shield', sellGold: 12 },
  { id: 'clover-ring', name: 'Clover Ring', type: 'armor', slot: 'accessory', rarity: 'rare', def: 0, cardSlots: 1, minLevel: 5, effects: [flat('luk', 5), pct('dropRate', 0.1)], iconKey: 'it-clover-ring', sellGold: 80 },
];

const cards: Item[] = [
  { id: 'card-puffling', name: 'Puffling Card', type: 'card', rarity: 'common', fits: ['body', 'head'], effects: [pct('maxHp', 0.08)], sourceMonsterId: 'puffling', iconKey: 'cd-puffling' },
  { id: 'card-sproutkin', name: 'Sproutkin Card', type: 'card', rarity: 'common', fits: ['boots', 'accessory'], effects: [flat('hpRegen', 4), flat('vit', 2)], sourceMonsterId: 'sproutkin', iconKey: 'cd-sproutkin' },
  { id: 'card-dustwing', name: 'Dustwing Card', type: 'card', rarity: 'common', fits: ['boots'], effects: [pct('moveSpeed', 0.08), flat('flee', 8)], sourceMonsterId: 'dustwing', iconKey: 'cd-dustwing' },
  { id: 'card-thornback', name: 'Thornback Card', type: 'card', rarity: 'rare', fits: ['body', 'offhand'], effects: [{ kind: 'proc', on: 'damaged', chance: 0.3, internalCooldownSec: 1, actions: [{ do: 'burst', radius: 2, kind: 'physical', element: 'earth', power: { base: 1 } }] }], sourceMonsterId: 'thornback', iconKey: 'cd-thornback' },
  { id: 'card-mosshorn', name: 'Mosshorn Card', type: 'card', rarity: 'rare', fits: ['weapon'], effects: [{ kind: 'versus', match: { size: 'large' }, pct: 0.25 }], sourceMonsterId: 'mosshorn', iconKey: 'cd-mosshorn' },
  { id: 'card-gloomcap', name: 'Gloomcap Card', type: 'card', rarity: 'rare', fits: ['weapon'], effects: [{ kind: 'proc', on: 'anyHit', chance: 0.15, actions: [{ do: 'status', to: 'target', statusId: 'armor-break', durationSec: 6 }] }], sourceMonsterId: 'gloomcap', iconKey: 'cd-gloomcap' },
  { id: 'card-barrow-knight', name: 'Barrow Knight Card', type: 'card', rarity: 'epic', fits: ['weapon'], effects: [flat('lifeSteal', 0.06), pct('atk', 0.08)], sourceMonsterId: 'barrow-knight', iconKey: 'cd-barrow-knight' },
  { id: 'card-wisp', name: 'Lantern Wisp Card', type: 'card', rarity: 'epic', fits: ['weapon', 'accessory'], effects: [{ kind: 'proc', on: 'skillHit', chance: 0.2, internalCooldownSec: 0.5, actions: [{ do: 'refreshCooldowns', to: 'self', amount: 1 }] }], sourceMonsterId: 'lantern-wisp', iconKey: 'cd-wisp' },
  { id: 'card-elderhorn', name: 'Elderhorn Card', type: 'card', rarity: 'mythic', fits: ['weapon'], effects: [{ kind: 'proc', on: 'anyHit', chance: 0.2, internalCooldownSec: 0.3, actions: [{ do: 'chain', jumps: 5, rangeTiles: 5, kind: 'magic', element: 'wind', power: { base: 1.2 } }] }], sourceMonsterId: 'elderhorn', iconKey: 'cd-elderhorn' },
  { id: 'card-first-light', name: 'First Light Card', type: 'card', rarity: 'mythic', fits: ['body'], effects: [{ kind: 'rule', rule: 'surviveLethalOncePerWave' }, pct('maxHp', 0.15)], iconKey: 'cd-first-light' },
];

const cosmetics: Item[] = [
  { id: 'wings-leaf', name: 'Leaf Wings', type: 'cosmetic', slot: 'wings', rarity: 'common', vfxKey: 'cos-wings-leaf', iconKey: 'it-wings-leaf' },
  { id: 'aura-firefly', name: 'Firefly Aura', type: 'cosmetic', slot: 'aura', rarity: 'common', vfxKey: 'cos-aura-firefly', iconKey: 'it-aura-firefly' },
  { id: 'wings-moth', name: 'Moonmoth Wings', type: 'cosmetic', slot: 'wings', rarity: 'rare', vfxKey: 'cos-wings-moth', iconKey: 'it-wings-moth' },
  { id: 'aura-petal', name: 'Petalstorm Aura', type: 'cosmetic', slot: 'aura', rarity: 'epic', vfxKey: 'cos-aura-petal', iconKey: 'it-aura-petal' },
  { id: 'wings-seraph', name: 'Dawn Seraph Wings', type: 'cosmetic', slot: 'wings', rarity: 'mythic', vfxKey: 'cos-wings-seraph', iconKey: 'it-wings-seraph' },
];

const misc: Item[] = [
  { id: 'red-tonic', name: 'Red Tonic', type: 'consumable', rarity: 'common', restoreHp: 80, cooldownSec: 5, iconKey: 'it-red-tonic', sellGold: 2 },
  { id: 'blue-tonic', name: 'Blue Tonic', type: 'consumable', rarity: 'common', restoreSp: 40, cooldownSec: 5, iconKey: 'it-blue-tonic', sellGold: 4 },
  { id: 'soft-fluff', name: 'Soft Fluff', type: 'material', rarity: 'common', iconKey: 'it-soft-fluff', sellGold: 3 },
  { id: 'old-antler', name: 'Old Antler', type: 'material', rarity: 'rare', iconKey: 'it-old-antler', sellGold: 40 },
];

export const items: Item[] = [...weapons, ...armor, ...cards, ...cosmetics, ...misc];
