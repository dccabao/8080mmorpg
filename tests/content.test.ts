import { describe, expect, it } from 'vitest';
import { BALANCE, CONTENT } from '../src/content';
import { createProfile } from '../src/content/createProfile';
import { PlayerProfile, RARITIES } from '../src/content/schema';

/** Every value stored under `key` anywhere inside `root`. */
function collect(root: unknown, key: string, out: string[] = []): string[] {
  if (Array.isArray(root)) root.forEach((v) => collect(v, key, out));
  else if (root && typeof root === 'object')
    for (const [k, v] of Object.entries(root)) {
      if (k === key && typeof v === 'string') out.push(v);
      else collect(v, key, out);
    }
  return out;
}
const { classes, skills, items, monsters, statuses, blessings, maps, gacha } = CONTENT;
const missing = (ids: Iterable<string>, table: ReadonlyMap<string, unknown>) => [...new Set(ids)].filter((id) => !table.has(id));
const everything = [classes, skills, items, monsters, statuses, blessings].flatMap((t) => [...t.values()] as unknown[]);

describe('references', () => {
  it('point at content that exists', () => {
    expect(missing(collect(everything, 'statusId'), statuses)).toEqual([]);
    expect(missing(collect([...monsters.values()], 'itemId'), items)).toEqual([]);
    expect(missing(collect([...items.values()], 'sourceMonsterId'), monsters)).toEqual([]);
    expect(missing(gacha.banners.flatMap((b) => b.pool.map((p) => p.itemId)), items)).toEqual([]);
    expect(missing([...blessings.values()].flatMap((b) => b.classIds), classes)).toEqual([]);
    expect(missing([...skills.values()].flatMap((s) => (s.type === 'active' && s.combo ? [s.combo.after] : [])), skills)).toEqual([]);
  });
});

describe('classes', () => {
  it('has 4 classes with 2 ascendancies each, and no orphan skills', () => {
    expect(classes.size).toBe(4);
    const listed: string[] = [];
    for (const c of classes.values()) {
      for (const [asc, ids] of [[null, c.skillIds], ...c.ascendancies.map((a) => [a.id, a.skillIds] as const)] as const)
        for (const id of ids) {
          listed.push(id);
          expect(skills.get(id), id).toMatchObject({ classId: c.id, ascendancyId: asc });
        }
      const weapon = items.get(c.startingWeaponId);
      expect(weapon?.type === 'weapon' && c.weaponTypes.includes(weapon.weaponType), c.id).toBe(true);
    }
    expect([...listed].sort()).toEqual([...skills.keys()].sort());
  });
});

describe('gacha', () => {
  it.each(gacha.banners)('$id has rates that total 1 and something to win at every rarity', (banner) => {
    expect(RARITIES.reduce((sum, r) => sum + banner.rates[r], 0)).toBeCloseTo(1, 9);
    const inPool = new Set(banner.pool.map((p) => items.get(p.itemId)!.rarity));
    for (const r of RARITIES) if (banner.rates[r] > 0) expect(inPool.has(r), r).toBe(true);
  });
});

describe('map', () => {
  it('keeps zones in bounds, apart, and stocked with monsters of the right level', () => {
    for (const map of maps.values()) {
      map.zones.forEach((z, i) => {
        expect(z.area.x + z.area.w <= map.size.w && z.area.y + z.area.h <= map.size.h, z.id).toBe(true);
        for (const o of map.zones.slice(i + 1)) {
          const overlap = z.area.x < o.area.x + o.area.w && o.area.x < z.area.x + z.area.w && z.area.y < o.area.y + o.area.h && o.area.y < z.area.y + z.area.h;
          expect(overlap, `${z.id} / ${o.id}`).toBe(false);
        }
        for (const s of z.spawns) {
          const level = monsters.get(s.monsterId)!.level;
          expect(z.levels && level >= z.levels[0] && level <= z.levels[1], s.monsterId).toBe(true);
        }
      });
      const camp = map.zones.find((z) => z.kind === 'safe')!.area;
      for (const p of [map.playerSpawn, ...map.landmarks.map((l) => l.at)])
        expect(p.x >= camp.x && p.x < camp.x + camp.w && p.y >= camp.y && p.y < camp.y + camp.h).toBe(true);
    }
  });
});

describe('player profile', () => {
  it.each([...classes.keys()])('a new %s survives a save and load', (classId) => {
    const profile = createProfile('Tester', classId);
    expect(PlayerProfile.parse(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  });
  it('rejects a tampered save', () => {
    const profile = createProfile('Tester', 'mage');
    expect(PlayerProfile.safeParse({ ...profile, wallet: { ...profile.wallet, tickets: -1 } }).success).toBe(false);
    profile.characters[0]!.stats.int = 9999;
    expect(PlayerProfile.safeParse(profile).success).toBe(false);
  });
  it('charges more for higher stats', () => {
    expect([1, 10, 11, 98].map(BALANCE.statCost)).toEqual([2, 2, 3, 11]);
  });
});
