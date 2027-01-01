import { z } from 'zod';
import { CONTENT } from '../content';
import { Vec2, type ClientMessage, type EntityKind, type EntityState, type HostMessage } from '../content/schema';
import type { Wire } from './transport';

/** Raise this whenever the messages or the content tables change, so old pages are told to refresh. */
export const PROTOCOL = 1;

const KINDS: EntityKind[] = ['player', 'monster', 'projectile', 'zone', 'trap', 'summon', 'loot'];
const ANIMS: EntityState['anim'][] = ['idle', 'move', 'attack', 'cast', 'hurt', 'dead'];
const keys = (table: ReadonlyMap<string, unknown>) => [...table.keys()];
const skillIds = keys(CONTENT.skills);
/** Ids travel as positions in these lists. Everyone in a room has the same content version. */
const DEFS: Record<EntityKind, string[]> = {
  player: keys(CONTENT.classes),
  monster: keys(CONTENT.monsters),
  projectile: skillIds,
  zone: skillIds,
  trap: skillIds,
  summon: skillIds,
  loot: keys(CONTENT.items),
};
const STATUSES = keys(CONTENT.statuses);

type Snapshot = Extract<HostMessage, { t: 'snapshot' }>;

const SNAPSHOT_TAG = 1;
const HEADER = 11; // tag 1, tick 4, ackSeq 4, count 2
const ACK_OFFSET = 5;
const ENTITY = 26; // id 4, kind 1, def 1, x 4, y 4, facing 2, anim 1, hp 4, maxHp 4, status count 1
const STATUS = 10; // id 1, stacks 1, ends 4, source 4
const TURN = Math.PI * 2;

function indexOrThrow(list: readonly string[], value: string): number {
  const i = list.indexOf(value);
  if (i < 0) throw new Error(`Cannot encode ${value}`);
  return i;
}

/** Every snapshot is complete, so one that arrives late can simply be thrown away. */
export function encodeSnapshot(snap: Omit<Snapshot, 't'>): ArrayBuffer {
  const size = snap.entities.reduce((n, e) => n + ENTITY + e.statuses.length * STATUS, HEADER);
  const buf = new ArrayBuffer(size);
  const v = new DataView(buf);
  v.setUint8(0, SNAPSHOT_TAG);
  v.setUint32(1, snap.tick);
  v.setUint32(ACK_OFFSET, snap.ackSeq);
  v.setUint16(9, snap.entities.length);
  let o = HEADER;
  for (const e of snap.entities) {
    v.setUint32(o, e.id);
    v.setUint8(o + 4, KINDS.indexOf(e.kind));
    v.setUint8(o + 5, indexOrThrow(DEFS[e.kind], e.defId));
    v.setFloat32(o + 6, e.pos.x);
    v.setFloat32(o + 10, e.pos.y);
    v.setUint16(o + 14, Math.round((((e.facing % TURN) + TURN) % TURN) / TURN * 65535));
    v.setUint8(o + 16, ANIMS.indexOf(e.anim));
    v.setUint32(o + 17, Math.ceil(e.hp));
    v.setUint32(o + 21, Math.ceil(e.maxHp));
    v.setUint8(o + 25, e.statuses.length);
    o += ENTITY;
    for (const s of e.statuses) {
      v.setUint8(o, indexOrThrow(STATUSES, s.statusId));
      v.setUint8(o + 1, s.stacks);
      v.setUint32(o + 2, s.endsAtTick);
      v.setUint32(o + 6, s.sourceEntityId);
      o += STATUS;
    }
  }
  return buf;
}

/** The same snapshot for another player: only the acknowledged input number differs. */
export function withAck(snapshot: ArrayBuffer, ackSeq: number): ArrayBuffer {
  const copy = snapshot.slice(0);
  new DataView(copy).setUint32(ACK_OFFSET, ackSeq);
  return copy;
}

function decodeSnapshot(buf: ArrayBuffer): Snapshot {
  const v = new DataView(buf);
  if (v.getUint8(0) !== SNAPSHOT_TAG) throw new Error('Unknown binary message');
  const count = v.getUint16(9);
  const entities: EntityState[] = [];
  let o = HEADER;
  for (let i = 0; i < count; i++) {
    const kind = KINDS[v.getUint8(o + 4)];
    const defId = kind && DEFS[kind][v.getUint8(o + 5)];
    const anim = ANIMS[v.getUint8(o + 16)];
    if (!kind || !defId || !anim) throw new Error('Snapshot names unknown content');
    const entity: EntityState = {
      id: v.getUint32(o),
      kind,
      defId,
      pos: { x: v.getFloat32(o + 6), y: v.getFloat32(o + 10) },
      facing: (v.getUint16(o + 14) / 65535) * TURN,
      anim,
      hp: v.getUint32(o + 17),
      maxHp: v.getUint32(o + 21),
      statuses: [],
    };
    const statuses = v.getUint8(o + 25);
    o += ENTITY;
    for (let s = 0; s < statuses; s++, o += STATUS) {
      const statusId = STATUSES[v.getUint8(o)];
      if (!statusId) throw new Error('Snapshot names an unknown status');
      entity.statuses.push({ statusId, stacks: v.getUint8(o + 1), endsAtTick: v.getUint32(o + 2), sourceEntityId: v.getUint32(o + 6) });
    }
    entities.push(entity);
  }
  return { t: 'snapshot', tick: v.getUint32(1), ackSeq: v.getUint32(ACK_OFFSET), entities };
}

export function encodeHost(msg: HostMessage): Wire {
  return msg.t === 'snapshot' ? encodeSnapshot(msg) : JSON.stringify(msg);
}

/** Guests trust their host, so this only parses. */
export function decodeHost(data: Wire): HostMessage {
  return typeof data === 'string' ? (JSON.parse(data) as HostMessage) : decodeSnapshot(data);
}

export function encodeClient(msg: ClientMessage): Wire {
  return JSON.stringify(msg);
}

/** Messages the host accepts in Phase 2. The profile itself is checked when the player joins. */
const Incoming = z.discriminatedUnion('t', [
  z.object({ t: z.literal('join'), protocol: z.number(), profile: z.unknown() }),
  z.object({ t: z.literal('input'), seq: z.number().int().positive().max(0xffffffff), move: Vec2, attackTarget: z.number().int().nullable() }),
  z.object({ t: z.literal('ping'), at: z.number() }),
  z.object({ t: z.literal('leave') }),
]);
export type Incoming = z.infer<typeof Incoming>;

/** Anything may arrive from the network. Returns null for what the host does not understand. */
export function decodeClient(data: Wire): Incoming | null {
  if (typeof data !== 'string') return null;
  try {
    return Incoming.safeParse(JSON.parse(data)).data ?? null;
  } catch {
    return null;
  }
}
