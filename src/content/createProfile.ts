import { CONTENT } from './index';
import { PROFILE_VERSION, PlayerProfile, type Character, type GearInstance } from './schema';
import { newUuid } from './uuid';

export function createCharacter(name: string, classId: string): { character: Character; gear: GearInstance[] } {
  const cls = CONTENT.classes.get(classId);
  if (!cls) throw new Error(`Unknown class: ${classId}`);
  const weaponDef = CONTENT.items.get(cls.startingWeaponId);
  if (weaponDef?.type !== 'weapon') throw new Error(`${classId} has no valid starting weapon`);
  const weapon: GearInstance = {
    uid: newUuid(),
    itemId: weaponDef.id,
    refine: 0,
    cards: Array<string | null>(weaponDef.cardSlots).fill(null),
  };
  const firstSkill = cls.skillIds[0]!;
  return {
    gear: [weapon],
    character: {
      id: newUuid(),
      name,
      classId,
      ascendancyId: null,
      baseLevel: 1,
      baseExp: 0,
      jobLevel: 1,
      jobExp: 0,
      stats: { ...cls.startingStats },
      statPoints: 0,
      skillPoints: 0,
      skills: { [firstSkill]: 1 },
      hotbar: [firstSkill, null, null, null, null, null],
      equipment: { weapon: weapon.uid, offhand: null, head: null, body: null, boots: null, accessory: null },
    },
  };
}

export function createProfile(displayName: string, classId: string): PlayerProfile {
  const { character, gear } = createCharacter(displayName, classId);
  return PlayerProfile.parse({
    version: PROFILE_VERSION,
    playerId: newUuid(),
    displayName,
    characters: [character],
    activeCharacterId: character.id,
    wallet: { gold: 50, shards: 0, tickets: 3 },
    gear,
    stacks: { 'red-tonic': 5 },
    cosmetics: { owned: [], wings: null, aura: null },
    gachaPity: {},
    updatedAt: new Date().toISOString(),
  });
}
