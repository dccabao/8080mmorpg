import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProfile } from '../src/content/createProfile';
import type { EntityState } from '../src/content/schema';
import { GameClient } from '../src/net/client';
import { PROTOCOL, decodeClient, decodeHost, encodeClient, encodeSnapshot, withAck } from '../src/net/codec';
import { RECONNECT_TICKS, SILENCE_TICKS } from '../src/net/host';
import { SnapshotBuffer } from '../src/net/interpolation';
import type { Connection, Wire } from '../src/net/transport';
import { createRng } from '../src/sim/rng';
import { SaveError, parseProfileText, profileToText } from '../src/save/profileFile';
import { testRoom } from './helpers';

describe('codec', () => {
  it('keeps a snapshot intact', () => {
    const entities: EntityState[] = [
      { id: 70000, kind: 'player', defId: 'mage', pos: { x: 12.5, y: 80.25 }, facing: 0, hp: 80, maxHp: 90, anim: 'attack', statuses: [{ statusId: 'burn', stacks: 3, endsAtTick: 900, sourceEntityId: 70001 }] },
      { id: 2, kind: 'monster', defId: 'training-dummy', pos: { x: 1, y: 2 }, facing: 0, hp: 1, maxHp: 500, anim: 'idle', statuses: [] },
    ];
    expect(decodeHost(withAck(encodeSnapshot({ tick: 1234, ackSeq: 0, entities }), 77))).toEqual({ t: 'snapshot', tick: 1234, ackSeq: 77, entities });
  });
  it('ignores junk from the network', () => {
    for (const junk of ['', '{', '{"t":"nope"}', '{"t":"input","seq":1,"move":{"x":"a","y":0},"attackTarget":null}', '{"t":"input","seq":1e999,"move":{"x":0,"y":0},"attackTarget":null}', new ArrayBuffer(4)]) expect(decodeClient(junk)).toBeNull();
  });
});

describe('room', () => {
  it('seats four players and refuses a fifth', () => {
    const t = testRoom();
    for (const c of ['a', 'b', 'c', 'd']) t.join(c);
    t.join('e');
    expect(t.of('e', 'refused')).toEqual([{ t: 'refused', reason: 'full' }]);
    t.ticks(2);
    const snap = t.of('a', 'snapshot').at(-1)!;
    expect(snap.entities.filter((e) => e.kind === 'player')).toHaveLength(4);
    expect(t.of('d', 'roster').at(-1)!.players.map((p) => p.name)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('refuses a different version and a tampered save', () => {
    const t = testRoom();
    const profile = createProfile('x', 'mage');
    t.room.receive('old', encodeClient({ t: 'join', protocol: PROTOCOL + 1, profile }));
    expect(t.of('old', 'refused')[0]!.reason).toBe('protocol');
    t.join('bad', { ...profile, gear: [{ ...profile.gear[0]!, itemId: 'stormcaller-bow' }] });
    expect(t.of('bad', 'refused')[0]!.reason).toBe('badProfile');
  });
  it('holds a dropped seat, and puts the player back where they stood', () => {
    const t = testRoom();
    const saved = t.join('a');
    for (const c of ['b', 'c', 'd']) t.join(c);
    let seq = 0;
    t.ticks(30, () => t.room.receive('a', encodeClient({ t: 'input', seq: ++seq, move: { x: -1, y: 0 }, attackTarget: null })));
    const before = t.room.world.entity(t.of('a', 'welcome')[0]!.entityId)!.pos;
    t.room.closed('a');
    t.ticks(2);
    expect(t.of('b', 'roster').at(-1)!.players.find((p) => p.name === 'a')!.connected).toBe(false);
    t.join('stranger');
    expect(t.of('stranger', 'refused')).toHaveLength(1);
    t.join('a2', saved);
    expect(t.room.world.entity(t.of('a2', 'welcome')[0]!.entityId)!.pos).toEqual(before);
  });
  it('frees a seat after a minute away, or at once after leaving', () => {
    const t = testRoom();
    for (const c of ['a', 'b', 'c', 'd']) t.join(c);
    t.room.receive('d', encodeClient({ t: 'leave' }));
    t.join('e');
    expect(t.of('e', 'welcome')).toHaveLength(1);
    t.room.closed('a');
    const ping = () => ['b', 'c', 'e'].forEach((c) => t.room.receive(c, encodeClient({ t: 'ping', at: 0 })));
    t.ticks(RECONNECT_TICKS + 31, ping);
    t.join('f');
    expect(t.of('f', 'welcome')).toHaveLength(1);
  });
  it('drops a silent player, and replaces a save opened twice', () => {
    const t = testRoom();
    const saved = t.join('a');
    t.join('a-again', saved);
    expect(t.of('a', 'closed')).toEqual([{ t: 'closed', reason: 'replaced' }]);
    expect(t.dropped).toEqual(['a']);
    t.ticks(SILENCE_TICKS + 31);
    expect(t.dropped).toEqual(['a', 'a-again']);
  });
});

describe('interpolation', () => {
  const at = (x: number): EntityState => ({ id: 1, kind: 'player', defId: 'mage', pos: { x, y: 0 }, facing: 0, hp: 1, maxHp: 1, anim: 'move', statuses: [] });
  it('drops late snapshots and moves evenly between the rest', () => {
    const buffer = new SnapshotBuffer();
    for (const tick of [2, 4, 8, 6, 10, 12]) expect(buffer.push(tick, [at(tick)], (tick * 1000) / 30)).toBe(tick !== 6);
    expect(buffer.sample((11 * 1000) / 30)[0]!.pos.x).toBeCloseTo(7, 5);
  });
});

describe('client over a slow, jittery link', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] }));
  afterEach(() => void vi.useRealTimers());

  it('predicts its own walk without visible corrections, and ends exactly where the host does', () => {
    const t = testRoom();
    const rng = createRng(5);
    let now = 0;
    const wire: { at: number; run: () => void }[] = [];
    let lastUp = 0;
    let lastDown = 0;
    let toClient: (d: Wire) => void = () => {};
    const link: Connection = {
      id: 'g',
      send: (d) => wire.push({ at: (lastUp = Math.max(lastUp, now + 60 + rng() * 40)), run: () => t.room.receive('g', d) }),
      onMessage: (h) => (toClient = h),
      onClose: () => {},
      close: () => {},
    };
    const room = t.room as unknown as { links: { send(c: string, d: Wire, fast: boolean): void; drop(c: string): void } };
    room.links = {
      drop: () => {},
      // Fast messages may overtake each other, the rest keep their order.
      send: (_c, d, fast) => wire.push({ at: fast ? now + 60 + rng() * 80 : (lastDown = Math.max(lastDown, now + 60 + rng() * 40)), run: () => toClient(d) }),
    };
    const nothing = () => {};
    const client = new GameClient(link, createProfile('G', 'archer'), { welcome: nothing, refused: nothing, ended: nothing, roster: nothing, profile: nothing, ping: nothing }, () => now);
    let previous: number | null = null;
    let worstJump = 0;
    const run = (ms: number) => {
      for (const end = now + ms; now < end; ) {
        now += 1000 / 60;
        const due = wire.filter((w) => w.at <= now).sort((a, b) => a.at - b.at);
        for (const w of due) wire.splice(wire.indexOf(w), 1);
        for (const w of due) w.run();
        if (Math.floor((now * 30) / 1000) > Math.floor(((now - 1000 / 60) * 30) / 1000)) t.room.tick();
        client.update();
        const me = client.view().find((e) => e.id === client.entityId);
        if (me) {
          if (previous !== null) worstJump = Math.max(worstJump, Math.abs(me.pos.x - previous));
          previous = me.pos.x;
        }
      }
    };
    run(500);
    client.keys = { x: -1, y: 0 };
    run(1000);
    client.keys = { x: 1, y: 0 };
    run(1000);
    client.halt();
    run(1500);
    const mine = client.view().find((e) => e.id === client.entityId)!;
    const host = t.room.world.entity(client.entityId)!;
    expect(mine.pos.x).toBeCloseTo(host.pos.x, 2);
    expect(mine.pos.y).toBeCloseTo(host.pos.y, 2);
    // At 4 tiles a second, one drawn frame covers 0.067 tiles.
    expect(worstJump).toBeLessThan(0.1);
    client.leave();
  });
});

describe('a plain http page, such as a phone on Wi-Fi', () => {
  it('can still make a character', () => {
    const real = crypto.randomUUID;
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      expect(createProfile('Phone', 'mage').playerId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      Object.defineProperty(crypto, 'randomUUID', { value: real, configurable: true });
    }
  });
});

describe('save files', () => {
  it('survive an export and import, and reject other files', () => {
    const profile = createProfile('Don', 'acolyte');
    expect(parseProfileText(profileToText(profile))).toEqual(profile);
    for (const bad of ['', '[]', '{"version":99}', JSON.stringify({ ...profile, gear: [] })]) expect(() => parseProfileText(bad)).toThrow(SaveError);
  });
});
