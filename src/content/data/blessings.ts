import type { z } from 'zod';
import type { BlessingDef } from '../schema';

const b = (id: string) => ({ id, iconKey: `bl-${id}` });

export const blessings: z.input<typeof BlessingDef>[] = [
  { ...b('swift-hands'), name: 'Swift Hands', description: '+50% attack speed.', rarity: 'rare', maxStacks: 3, effects: [{ kind: 'stat', stat: 'attackSpeed', op: 'pct', value: 0.5 }] },
  { ...b('chain-lightning'), name: 'Chain Lightning', description: 'Basic hits have a 25% chance to arc to 3 enemies.', rarity: 'epic', maxStacks: 3, effects: [{ kind: 'proc', on: 'basicHit', chance: 0.25, actions: [{ do: 'chain', jumps: 3, rangeTiles: 4, kind: 'magic', element: 'wind', power: { base: 0.8 } }] }] },
  { ...b('golden-whispers'), name: 'Golden Whispers', description: 'Double shard and ticket drops.', rarity: 'epic', maxStacks: 2, effects: [{ kind: 'stat', stat: 'gachaDropRate', op: 'pct', value: 1 }] },
  { ...b('sharpened'), name: 'Sharpened', description: '+15% crit chance.', rarity: 'common', maxStacks: 4, effects: [{ kind: 'stat', stat: 'critChance', op: 'flat', value: 0.15 }] },
  { ...b('executioner'), name: 'Executioner', description: '+75% crit damage.', rarity: 'rare', maxStacks: 3, effects: [{ kind: 'stat', stat: 'critDamage', op: 'flat', value: 0.75 }] },
  { ...b('thick-bark'), name: 'Thick Bark', description: '+25% max HP.', rarity: 'common', maxStacks: 4, effects: [{ kind: 'stat', stat: 'maxHp', op: 'pct', value: 0.25 }] },
  { ...b('leeching-vines'), name: 'Leeching Vines', description: 'Heal for 8% of damage dealt.', rarity: 'rare', maxStacks: 3, effects: [{ kind: 'stat', stat: 'lifeSteal', op: 'flat', value: 0.08 }] },
  { ...b('corpse-bloom'), name: 'Corpse Bloom', description: 'Slain enemies explode.', rarity: 'epic', maxStacks: 3, effects: [{ kind: 'proc', on: 'kill', chance: 1, actions: [{ do: 'burst', radius: 2.5, kind: 'magic', element: 'earth', power: { base: 1.5 } }] }] },
  { ...b('split-shot'), name: 'Split Shot', description: 'Projectile skills fire 2 more.', rarity: 'epic', maxStacks: 2, effects: [{ kind: 'stat', stat: 'extraProjectiles', op: 'flat', value: 2 }], classIds: ['archer', 'mage'] },
  { ...b('wide-reach'), name: 'Wide Reach', description: '+30% area size.', rarity: 'common', maxStacks: 3, effects: [{ kind: 'stat', stat: 'areaSize', op: 'pct', value: 0.3 }] },
  { ...b('borrowed-time'), name: 'Borrowed Time', description: 'Cooldowns recover 30% faster.', rarity: 'rare', maxStacks: 3, effects: [{ kind: 'stat', stat: 'cooldownRate', op: 'pct', value: 0.3 }] },
  { ...b('second-dawn'), name: 'Second Dawn', description: 'Survive one lethal hit each wave.', rarity: 'mythic', maxStacks: 1, effects: [{ kind: 'rule', rule: 'surviveLethalOncePerWave' }] },
];
