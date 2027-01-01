import { z } from 'zod';
import { BlessingDef, ClassDef, GachaConfig, ItemDef, MapDef, MonsterDef, SkillDef, StatusDef } from './schema';
import { blessings } from './data/blessings';
import { classes } from './data/classes';
import { gacha } from './data/gacha';
import { items } from './data/items';
import { whisperingMeadows } from './data/map-whispering-meadows';
import { monsters } from './data/monsters';
import { skills } from './data/skills';
import { statuses } from './data/statuses';

export { BALANCE } from './data/balance';

function table<S extends z.ZodType<{ id: string }>>(name: string, schema: S, rows: z.input<S>[]): ReadonlyMap<string, z.output<S>> {
  const out = new Map<string, z.output<S>>();
  for (const row of rows) {
    const def = schema.parse(row);
    if (out.has(def.id)) throw new Error(`Duplicate ${name} id: ${def.id}`);
    out.set(def.id, def);
  }
  return out;
}

/** All game content, validated once at startup. Look things up by id: CONTENT.items.get('red-tonic'). */
export const CONTENT = {
  statuses: table('status', StatusDef, statuses),
  skills: table('skill', SkillDef, skills),
  classes: table('class', ClassDef, classes),
  items: table('item', ItemDef, items),
  monsters: table('monster', MonsterDef, monsters),
  blessings: table('blessing', BlessingDef, blessings),
  maps: table('map', MapDef, [whisperingMeadows]),
  gacha: GachaConfig.parse(gacha),
};
