import { BALANCE, CONTENT } from '../content';
import type { Character, PlayerProfile, WeaponDef } from '../content/schema';

/** What Phase 2 needs to know about a character. Phase 3 replaces this with full derived stats. */
export interface Loadout {
  character: Character;
  weapon: WeaponDef;
  refine: number;
  maxHp: number;
  maxSp: number;
}

/** Checks a save against the game's content. Returns null when something in it does not exist or fit. */
export function readLoadout(profile: PlayerProfile): Loadout | null {
  const character = profile.characters.find((c) => c.id === profile.activeCharacterId);
  const cls = character && CONTENT.classes.get(character.classId);
  if (!character || !cls) return null;
  const gear = profile.gear.find((g) => g.uid === character.equipment.weapon);
  const weapon = gear && CONTENT.items.get(gear.itemId);
  if (!gear || weapon?.type !== 'weapon') return null;
  const ascendancy = cls.ascendancies.find((a) => a.id === character.ascendancyId);
  if (character.ascendancyId && !ascendancy) return null;
  if (![...cls.weaponTypes, ...(ascendancy?.extraWeaponTypes ?? [])].includes(weapon.weaponType)) return null;
  if (character.baseLevel > BALANCE.baseLevelCap) return null;
  const levels = character.baseLevel - 1;
  return {
    character,
    weapon,
    refine: gear.refine,
    maxHp: cls.growth.baseHp + cls.growth.hpPerLevel * levels,
    maxSp: cls.growth.baseSp + cls.growth.spPerLevel * levels,
  };
}

/** Placeholder damage until the Phase 3 formulas: weapon power plus the weapon's main stat. */
export function basicPower({ weapon, refine, character }: Loadout): number {
  const bonus = refine * BALANCE.refineAtkPerLevel;
  if (weapon.weaponType === 'staff') return weapon.matk + bonus + character.stats.int;
  return weapon.atk + bonus + (weapon.weaponType === 'bow' ? character.stats.dex : character.stats.str);
}
