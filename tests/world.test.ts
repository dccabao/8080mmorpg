import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { createProfile } from '../src/content/createProfile';
import { toScreen, toTile } from '../src/game/iso';
import { readLoadout } from '../src/sim/loadout';
import { BODY_RADIUS, stepMove } from '../src/sim/movement';
import { PROP_RADIUS, propAt, zoneAt } from '../src/sim/scenery';
import { World } from '../src/sim/world';

const MAP = CONTENT.maps.get('whispering-meadows')!;
const loadout = (classId: string) => readLoadout(createProfile('Tester', classId))!;
const still = { x: 0, y: 0 };

describe('isometric maths', () => {
  it('goes to the screen and back', () => {
    const back = toTile(toScreen({ x: 12.25, y: 80.5 }));
    expect(back.x).toBeCloseTo(12.25, 9);
    expect(back.y).toBeCloseTo(80.5, 9);
  });
});

describe('scenery', () => {
  it('puts something in every wild zone and nothing in the camp', () => {
    const count: Record<string, number> = {};
    for (let y = 0; y < MAP.size.h; y++)
      for (let x = 0; x < MAP.size.w; x++)
        if (propAt(MAP, x, y)) {
          const id = zoneAt(MAP, { x: x + 0.5, y: y + 0.5 })?.id ?? 'wilds';
          count[id] = (count[id] ?? 0) + 1;
        }
    expect(count.camp).toBeUndefined();
    for (const id of ['dewgrass', 'windmill-rise', 'gloomwood', 'old-barrows', 'elder-glade', 'wilds']) expect(count[id], id).toBeGreaterThan(5);
    expect(count.gloomwood! / (48 * 36)).toBeLessThan(0.12);
  });
});

describe('movement', () => {
  it('covers 4 tiles in a second, in any direction', () => {
    for (const move of [{ x: 1, y: 0 }, { x: 5, y: 5 }]) {
      let pos = { x: 12, y: 84 };
      for (let i = 0; i < 15; i++) pos = stepMove(MAP, pos, move, 4, 1 / 30);
      expect(Math.hypot(pos.x - 12, pos.y - 84)).toBeCloseTo(2, 5);
    }
  });
  it('stays on the map and out of trees and rocks', () => {
    let pos = { x: 1, y: 95 };
    for (let i = 0; i < 90; i++) pos = stepMove(MAP, pos, { x: -1, y: 1 }, 4, 1 / 30);
    expect(pos.x).toBeCloseTo(BODY_RADIUS, 6);
    expect(pos.y).toBeCloseTo(96 - BODY_RADIUS, 6);
    for (let y = 30; y < 40; y++)
      for (let x = 5; x < 40; x++) {
        const prop = propAt(MAP, x, y);
        if (!prop || propAt(MAP, x + 1, y) || propAt(MAP, x - 1, y)) continue;
        let p = { x: x - 1, y: y + 0.5 };
        for (let i = 0; i < 20; i++) p = stepMove(MAP, p, { x: 1, y: 0 }, 4, 1 / 30);
        expect(Math.hypot(p.x - x - 0.5, p.y - y - 0.5)).toBeGreaterThan(PROP_RADIUS[prop]);
      }
  });
});

describe('auto-attack', () => {
  const dummy = MAP.fixtures[0]!.at;
  it.each(['swordsman', 'mage', 'archer', 'acolyte'])('%s hits at the weapon speed, only inside its range', (classId) => {
    const { weapon } = loadout(classId);
    const hitsFrom = (gap: number) => {
      const world = new World(MAP.id, 7);
      const id = world.addPlayer(loadout(classId), { x: dummy.x - gap, y: dummy.y });
      // The mage and archer reach several dummies, so name the one being tested.
      world.pushInput(id, { seq: 1, move: still, attackTarget: [...world.states].find((e) => e.kind === 'monster')!.id });
      let hits = 0;
      for (let i = 0; i < 300; i++) hits += world.tick().length;
      return hits;
    };
    expect(Math.abs(hitsFrom(weapon.rangeTiles) - weapon.attacksPerSec * 10)).toBeLessThanOrEqual(1);
    expect(hitsFrom(weapon.rangeTiles + 1)).toBe(0);
  });
  it('needs no click when standing close, and stops while walking', () => {
    const world = new World(MAP.id, 7);
    const id = world.addPlayer(loadout('swordsman'), { x: dummy.x - 1.2, y: dummy.y });
    expect(Array.from({ length: 30 }, () => world.tick()).flat().length).toBeGreaterThan(0);
    let hits = 0;
    for (let seq = 1; seq <= 30; seq++) {
      world.pushInput(id, { seq, move: { x: 0, y: seq % 2 ? 0.01 : -0.01 }, attackTarget: null });
      hits += world.tick().length;
    }
    expect(hits).toBe(0);
  });
  it('never kills a dummy, and the dummy mends itself', () => {
    const world = new World(MAP.id, 7);
    const id = world.addPlayer(loadout('swordsman'), { x: dummy.x - 1.2, y: dummy.y });
    for (let i = 0; i < 3000; i++) world.tick();
    const target = [...world.states].find((e) => e.kind === 'monster' && e.hp < e.maxHp)!;
    expect(target.hp).toBe(1);
    world.removePlayer(id);
    for (let i = 0; i < 100; i++) world.tick();
    expect(target.hp).toBe(target.maxHp);
  });
});

describe('late inputs', () => {
  it('one late step does not slow a walk down', () => {
    const world = new World(MAP.id, 7);
    const id = world.addPlayer(loadout('swordsman'), { x: 4, y: 92 });
    let seq = 0;
    const steps: number[] = [];
    for (let t = 0; t < 20; t++) {
      const before = world.entity(id)!.pos.x;
      // Step 10 arrives together with step 11.
      for (let n = t === 10 ? 0 : t === 11 ? 2 : 1; n > 0; n--) world.pushInput(id, { seq: ++seq, move: { x: 1, y: 0 }, attackTarget: null });
      world.tick();
      steps.push(world.entity(id)!.pos.x - before);
    }
    for (const step of steps.slice(1)) expect(step).toBeCloseTo(4 / 30, 6);
  });
});

describe('input limits', () => {
  it('a flood of inputs does not make a player faster', () => {
    const world = new World(MAP.id, 7);
    const id = world.addPlayer(loadout('swordsman'), { x: 4, y: 92 });
    let seq = 0;
    for (let t = 0; t < 60; t++) {
      for (let i = 0; i < 5; i++) world.pushInput(id, { seq: ++seq, move: { x: 1, y: 0 }, attackTarget: null });
      world.tick();
    }
    expect(world.entity(id)!.pos.x - 4).toBeLessThan(4 * 2 + 1.1);
  });
});
