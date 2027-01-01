import type { z } from 'zod';
import type { ClassDef } from '../schema';

export const classes: z.input<typeof ClassDef>[] = [
  {
    id: 'swordsman', name: 'Swordsman', role: 'Melee tank and bruiser', spriteKey: 'cls-swordsman',
    startingStats: { str: 9, agi: 5, vit: 9, int: 1, dex: 5, luk: 1 },
    growth: { baseHp: 140, hpPerLevel: 28, baseSp: 40, spPerLevel: 3 },
    weaponTypes: ['sword', 'axe'], startingWeaponId: 'training-sword', skillIds: ['heavy-slash', 'war-cry', 'iron-body'],
    ascendancies: [
      { id: 'templar', name: 'Templar', fantasy: 'The wall the party stands behind.', bonuses: [{ kind: 'stat', stat: 'def', op: 'pct', value: 0.25 }, { kind: 'stat', stat: 'maxHp', op: 'pct', value: 0.15 }], skillIds: ['shield-bash', 'aegis-oath', 'judgment'] },
      { id: 'berserker', name: 'Berserker', fantasy: 'Two blades, no brakes.', bonuses: [{ kind: 'rule', rule: 'dualWield' }, { kind: 'stat', stat: 'attackSpeed', op: 'pct', value: 0.2 }, { kind: 'stat', stat: 'lifeSteal', op: 'flat', value: 0.04 }], skillIds: ['blood-frenzy', 'rending-whirl', 'blood-reaping'] },
    ],
  },
  {
    id: 'mage', name: 'Mage', role: 'Elemental caster', spriteKey: 'cls-mage',
    startingStats: { str: 1, agi: 4, vit: 4, int: 11, dex: 8, luk: 2 },
    growth: { baseHp: 80, hpPerLevel: 13, baseSp: 90, spPerLevel: 9 },
    weaponTypes: ['staff'], startingWeaponId: 'training-staff', skillIds: ['fire-bolt', 'frost-nova', 'arcane-mind'],
    ascendancies: [
      { id: 'pyromancer', name: 'Pyromancer', fantasy: 'If it is not on fire yet, wait.', bonuses: [{ kind: 'stat', stat: 'areaSize', op: 'pct', value: 0.2 }, { kind: 'proc', on: 'skillHit', chance: 0.25, actions: [{ do: 'status', to: 'target', statusId: 'burn', durationSec: 4 }] }], skillIds: ['wildfire', 'meteor', 'cataclysm'] },
      { id: 'chronomancer', name: 'Chronomancer', fantasy: 'Everyone else is simply late.', bonuses: [{ kind: 'stat', stat: 'cooldownRate', op: 'pct', value: 0.25 }], skillIds: ['time-warp', 'stasis-field', 'quicken'] },
    ],
  },
  {
    id: 'archer', name: 'Archer', role: 'Ranged damage and kiting', spriteKey: 'cls-archer',
    startingStats: { str: 4, agi: 8, vit: 3, int: 2, dex: 10, luk: 3 },
    growth: { baseHp: 95, hpPerLevel: 16, baseSp: 50, spPerLevel: 4 },
    weaponTypes: ['bow'], startingWeaponId: 'training-bow', skillIds: ['double-shot', 'hunters-focus', 'fleet-foot'],
    ascendancies: [
      { id: 'ranger', name: 'Ranger', fantasy: 'The air is mostly arrows.', bonuses: [{ kind: 'stat', stat: 'critChance', op: 'flat', value: 0.1 }, { kind: 'stat', stat: 'extraProjectiles', op: 'flat', value: 1 }], skillIds: ['arrow-storm', 'snare-trap', 'deadeye'] },
      { id: 'falconer', name: 'Falconer', fantasy: 'Two hunters, one target.', bonuses: [{ kind: 'stat', stat: 'attackSpeed', op: 'pct', value: 0.1 }, { kind: 'stat', stat: 'hit', op: 'pct', value: 0.15 }], skillIds: ['call-falcon', 'diving-strike', 'kindred-wings'] },
    ],
  },
  {
    id: 'acolyte', name: 'Acolyte', role: 'Support and melee hybrid', spriteKey: 'cls-acolyte',
    startingStats: { str: 5, agi: 5, vit: 6, int: 8, dex: 4, luk: 2 },
    growth: { baseHp: 110, hpPerLevel: 19, baseSp: 70, spPerLevel: 7 },
    weaponTypes: ['mace'], startingWeaponId: 'training-mace', skillIds: ['mend', 'holy-strike', 'devotion'],
    ascendancies: [
      { id: 'high-priest', name: 'High Priest', fantasy: 'Nobody dies on this watch.', bonuses: [{ kind: 'stat', stat: 'healPower', op: 'pct', value: 0.3 }, { kind: 'rule', rule: 'uninterruptibleCast' }], skillIds: ['sanctuary', 'benediction', 'turn-undead'] },
      { id: 'monk', name: 'Monk', fantasy: 'Three quick hits, then the real one.', bonuses: [{ kind: 'stat', stat: 'atk', op: 'pct', value: 0.15 }, { kind: 'stat', stat: 'flee', op: 'pct', value: 0.15 }], extraWeaponTypes: ['fist'], resource: { name: 'Spirit Spheres', max: 5 }, skillIds: ['triple-palm', 'rising-knee', 'heaven-fist'] },
    ],
  },
];
