import { z } from 'zod';
import { DamageKind, Element, Id, Race, Scaled, Size } from './common';
import { AnyStat } from './stats';

/**
 * The one vocabulary shared by skills, gear, cards, blessings and statuses.
 * New content should be new data. Add a kind here only when no existing kind can express it.
 */

/** Who a leaf action applies to. "target" = whatever the skill shape or trigger hit. */
export const Recipient = z.enum(['target', 'self', 'party']);

export const LeafAction = z.discriminatedUnion('do', [
  z.object({
    do: z.literal('damage'),
    kind: DamageKind,
    power: Scaled, // multiplier on ATK or MATK
    element: Element.optional(), // default: weapon element
    hits: z.number().int().positive().default(1),
    /** Spend all of the caster's resource; each point adds this much power. */
    powerPerResource: z.number().positive().optional(),
    /** Extra multiplier against one race, e.g. a holy nuke vs undead. */
    versus: z.object({ race: Race, multiplier: z.number().positive() }).optional(),
  }),
  z.object({ do: z.literal('heal'), to: Recipient, power: Scaled }), // multiplier on MATK
  z.object({
    do: z.literal('status'),
    to: Recipient,
    statusId: Id,
    durationSec: z.number().positive(),
    stacks: z.number().int().positive().default(1),
    chance: z.number().min(0).max(1).default(1),
  }),
  z.object({ do: z.literal('knockback'), tiles: z.number().positive() }),
  z.object({
    do: z.literal('chain'),
    jumps: z.number().int().positive(),
    rangeTiles: z.number().positive(),
    kind: DamageKind,
    power: Scaled,
    element: Element,
  }),
  z.object({
    do: z.literal('burst'),
    radius: z.number().positive(),
    kind: DamageKind,
    power: Scaled,
    element: Element,
  }),
  /** Consume all stacks of a status on the target for damage per stack. */
  z.object({
    do: z.literal('detonate'),
    statusId: Id,
    kind: DamageKind,
    powerPerStack: z.number().positive(),
  }),
  /** "all" clears every other cooldown; a number removes that many seconds. */
  z.object({
    do: z.literal('refreshCooldowns'),
    to: Recipient,
    amount: z.union([z.literal('all'), z.number().positive()]),
  }),
  z.object({ do: z.literal('gainResource'), amount: z.number().int().positive() }),
]);
export type LeafAction = z.infer<typeof LeafAction>;

export const Action = z.discriminatedUnion('do', [
  ...LeafAction.options,
  /** Lingering area: healing circles, slow fields, burning ground. */
  z.object({
    do: z.literal('zone'),
    radius: z.number().positive(),
    durationSec: z.number().positive(),
    tickSec: z.number().positive(),
    affects: z.enum(['enemies', 'allies']),
    onTick: z.array(LeafAction).min(1),
  }),
  z.object({
    do: z.literal('trap'),
    triggerRadius: z.number().positive(),
    blastRadius: z.number().positive(),
    lifetimeSec: z.number().positive(),
    maxActive: z.number().int().positive(),
    onTrigger: z.array(LeafAction).min(1),
  }),
  z.object({
    do: z.literal('summon'),
    spriteKey: z.string(),
    durationSec: z.number().positive(),
    attackIntervalSec: z.number().positive(),
    onAttack: z.array(LeafAction).min(1),
  }),
]);
export type Action = z.infer<typeof Action>;

/** Passive effect on whoever holds the gear, card, blessing, passive skill or status. */
export const Effect = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('stat'),
    stat: AnyStat,
    /** flat adds. pct values sum together, then multiply once: 0.5 = +50%. */
    op: z.enum(['flat', 'pct']),
    value: z.number(),
  }),
  /** Damage dealt multiplier against matching targets. */
  z.object({
    kind: z.literal('versus'),
    match: z.union([
      z.object({ race: Race }),
      z.object({ element: Element }),
      z.object({ size: Size }),
      z.object({ boss: z.literal(true) }),
    ]),
    pct: z.number(),
  }),
  z.object({
    kind: z.literal('proc'),
    on: z.enum(['basicHit', 'skillHit', 'anyHit', 'crit', 'kill', 'damaged', 'dodge', 'cast']),
    chance: z.number().gt(0).max(1),
    internalCooldownSec: z.number().nonnegative().default(0),
    actions: z.array(LeafAction).min(1),
  }),
  z.object({ kind: z.literal('attackElement'), element: Element }),
  /** Switches the simulation checks for by name. */
  z.object({
    kind: z.literal('rule'),
    rule: z.enum(['dualWield', 'uninterruptibleCast', 'surviveLethalOncePerWave']),
  }),
]);
export type Effect = z.infer<typeof Effect>;

export const StatusDef = z.object({
  id: Id,
  name: z.string(),
  beneficial: z.boolean(),
  maxStacks: z.number().int().positive().default(1),
  /** Applied once per stack. */
  effects: z.array(Effect).default([]),
  control: z.enum(['stun', 'root']).optional(),
  dot: z
    .object({ powerPerStack: z.number().positive(), tickSec: z.number().positive(), kind: DamageKind, element: Element })
    .optional(),
  iconKey: z.string(),
});
export type StatusDef = z.infer<typeof StatusDef>;
