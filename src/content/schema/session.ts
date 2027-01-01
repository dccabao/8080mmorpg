import type { PrimaryStat } from './stats';
import type { Character, PlayerProfile } from './player';
import type { Vec2 } from './common';

/** Live state. Exists only while a room is open, and only the host writes it. */

export type EntityKind = 'player' | 'monster' | 'projectile' | 'zone' | 'trap' | 'summon' | 'loot';

export interface ActiveStatus {
  statusId: string;
  stacks: number;
  endsAtTick: number;
  sourceEntityId: number;
}

export interface EntityState {
  id: number;
  kind: EntityKind;
  /** classId, monsterId, skillId or itemId, depending on kind. */
  defId: string;
  pos: Vec2;
  facing: number; // radians on the flat plane
  hp: number;
  maxHp: number;
  anim: 'idle' | 'move' | 'attack' | 'cast' | 'hurt' | 'dead';
  statuses: ActiveStatus[];
}

export interface PlayerSession {
  playerId: string;
  entityId: number;
  character: Character;
  sp: number;
  resource: number; // monk spheres
  cooldowns: Record<string, number>; // skillId -> ready at tick
  blessings: Record<string, number>; // blessingId -> stacks
  draft: [string, string, string] | null; // three blessing ids waiting for a pick
  connected: boolean;
}

export interface RunState {
  seed: number;
  tick: number;
  phase: 'camp' | 'hunting' | 'mvp' | 'wiped';
  wavesCleared: number;
  killsInWave: Record<string, number>; // zoneId -> kills
  mvpKills: number;
}

/** One-off events that drive juice. Clients turn these into numbers, shake, hit-stop and sound. */
export type GameEvent =
  | { type: 'damage'; target: number; source: number; amount: number; crit: boolean; miss: boolean; element: string }
  | { type: 'heal'; target: number; amount: number }
  | { type: 'skill'; source: number; skillId: string; at: Vec2 }
  | { type: 'death'; target: number }
  | { type: 'loot'; playerId: string; itemId: string; amount: number }
  | { type: 'levelUp'; playerId: string; track: 'base' | 'job' }
  | { type: 'waveCleared'; zoneId: string };

export type ClientMessage =
  | { t: 'join'; protocol: number; profile: PlayerProfile }
  | { t: 'input'; seq: number; move: Vec2; attackTarget: number | null }
  | { t: 'cast'; seq: number; skillId: string; at: Vec2; target: number | null }
  | { t: 'pickBlessing'; index: 0 | 1 | 2 }
  | { t: 'pull'; bannerId: string; count: 1 | 10 }
  | { t: 'equip'; uid: string; slot: string }
  | { t: 'socket'; uid: string; socket: number; cardId: string }
  | { t: 'spendStat'; stat: PrimaryStat }
  | { t: 'spendSkill'; skillId: string }
  | { t: 'ascend'; ascendancyId: string }
  | { t: 'ping'; at: number }
  | { t: 'leave' }; // gives up the seat at once instead of holding it for a rejoin

export type HostMessage =
  | { t: 'welcome'; playerId: string; entityId: number; mapId: string; run: RunState }
  | { t: 'refused'; reason: 'full' | 'protocol' | 'badProfile' }
  | { t: 'snapshot'; tick: number; ackSeq: number; entities: EntityState[] } // always complete: late ones are dropped
  | { t: 'events'; tick: number; events: GameEvent[] }
  | { t: 'session'; session: PlayerSession }
  | { t: 'profile'; profile: PlayerProfile } // client writes this to its save
  | { t: 'pullResult'; bannerId: string; itemIds: string[] }
  | { t: 'roster'; players: { entityId: number; name: string; classId: string; level: number; connected: boolean }[] }
  | { t: 'pong'; at: number }
  | { t: 'closed'; reason: 'hostLeft' | 'replaced' };
