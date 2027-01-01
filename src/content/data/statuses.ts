import type { z } from 'zod';
import type { StatusDef } from '../schema';

export const statuses: z.input<typeof StatusDef>[] = [
  { id: 'burn', name: 'Burn', beneficial: false, maxStacks: 10, dot: { powerPerStack: 0.15, tickSec: 0.5, kind: 'magic', element: 'fire' }, iconKey: 'st-burn' },
  { id: 'bleed', name: 'Bleed', beneficial: false, maxStacks: 10, dot: { powerPerStack: 0.12, tickSec: 0.5, kind: 'physical', element: 'neutral' }, iconKey: 'st-bleed' },
  { id: 'stun', name: 'Stun', beneficial: false, control: 'stun', iconKey: 'st-stun' },
  { id: 'root', name: 'Snared', beneficial: false, control: 'root', iconKey: 'st-root' },
  { id: 'slow', name: 'Slow', beneficial: false, effects: [{ kind: 'stat', stat: 'moveSpeed', op: 'pct', value: -0.5 }, { kind: 'stat', stat: 'attackSpeed', op: 'pct', value: -0.3 }], iconKey: 'st-slow' },
  { id: 'armor-break', name: 'Armor Break', beneficial: false, maxStacks: 5, effects: [{ kind: 'stat', stat: 'def', op: 'pct', value: -0.1 }], iconKey: 'st-armor-break' },
  { id: 'aegis', name: 'Aegis', beneficial: true, effects: [{ kind: 'stat', stat: 'damageTaken', op: 'pct', value: -0.3 }], iconKey: 'st-aegis' },
  { id: 'frenzy', name: 'Frenzy', beneficial: true, effects: [{ kind: 'stat', stat: 'attackSpeed', op: 'pct', value: 0.6 }, { kind: 'stat', stat: 'lifeSteal', op: 'flat', value: 0.1 }], iconKey: 'st-frenzy' },
  { id: 'haste', name: 'Haste', beneficial: true, effects: [{ kind: 'stat', stat: 'attackSpeed', op: 'pct', value: 0.35 }, { kind: 'stat', stat: 'castSpeed', op: 'pct', value: 0.35 }], iconKey: 'st-haste' },
  { id: 'focus', name: 'Focus', beneficial: true, effects: [{ kind: 'stat', stat: 'hit', op: 'pct', value: 0.25 }, { kind: 'stat', stat: 'critChance', op: 'flat', value: 0.15 }], iconKey: 'st-focus' },
  { id: 'benediction', name: 'Benediction', beneficial: true, effects: [{ kind: 'stat', stat: 'str', op: 'flat', value: 8 }, { kind: 'stat', stat: 'int', op: 'flat', value: 8 }, { kind: 'stat', stat: 'dex', op: 'flat', value: 8 }], iconKey: 'st-benediction' },
  { id: 'taunted', name: 'Taunted', beneficial: false, effects: [{ kind: 'stat', stat: 'damageDealt', op: 'pct', value: -0.15 }], iconKey: 'st-taunted' },
];
