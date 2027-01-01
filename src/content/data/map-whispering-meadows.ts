import type { z } from 'zod';
import type { MapDef } from '../schema';

/** 96 x 96 tiles. Camp in the south-west corner, difficulty rising toward the north-east. */
export const whisperingMeadows: z.input<typeof MapDef> = {
  id: 'whispering-meadows', name: 'The Whispering Meadows', size: { w: 96, h: 96 },
  playerSpawn: { x: 12, y: 82 }, tilesetKey: 'tiles-meadow', musicKey: 'bgm-meadow',
  landmarks: [
    { id: 'merchant', kind: 'merchant', at: { x: 7, y: 78 } },
    { id: 'altar', kind: 'gachaAltar', at: { x: 14, y: 76 } },
    { id: 'party-board', kind: 'partyBoard', at: { x: 18, y: 84 } },
    { id: 'job-master', kind: 'jobMaster', at: { x: 6, y: 88 } },
  ],
  fixtures: [
    { monsterId: 'training-dummy', at: { x: 18, y: 78 } },
    { monsterId: 'training-dummy', at: { x: 20.5, y: 79.5 } },
    { monsterId: 'training-dummy', at: { x: 21, y: 76.5 } },
  ],
  zones: [
    { id: 'camp', name: "Wanderers' Camp", kind: 'safe', area: { x: 0, y: 72, w: 24, h: 24 } },
    { id: 'dewgrass', name: 'Dewgrass Fields', kind: 'field', area: { x: 24, y: 60, w: 36, h: 36 }, levels: [1, 4], killsPerWave: 20, spawns: [{ monsterId: 'puffling', maxAlive: 14, respawnSec: 5 }, { monsterId: 'sproutkin', maxAlive: 8, respawnSec: 7 }] },
    { id: 'windmill-rise', name: 'Windmill Rise', kind: 'field', area: { x: 60, y: 48, w: 36, h: 48 }, levels: [5, 8], killsPerWave: 25, spawns: [{ monsterId: 'dustwing', maxAlive: 12, respawnSec: 6 }, { monsterId: 'thornback', maxAlive: 8, respawnSec: 8 }] },
    { id: 'gloomwood', name: 'Gloomwood Edge', kind: 'field', area: { x: 0, y: 24, w: 48, h: 36 }, levels: [9, 12], killsPerWave: 25, spawns: [{ monsterId: 'gloomcap', maxAlive: 10, respawnSec: 7 }, { monsterId: 'mosshorn', maxAlive: 7, respawnSec: 9 }] },
    { id: 'old-barrows', name: 'The Old Barrows', kind: 'field', area: { x: 0, y: 0, w: 60, h: 24 }, levels: [13, 15], killsPerWave: 25, spawns: [{ monsterId: 'lantern-wisp', maxAlive: 10, respawnSec: 7 }, { monsterId: 'barrow-knight', maxAlive: 4, respawnSec: 15 }] },
    { id: 'elder-glade', name: 'Elder Glade', kind: 'boss', area: { x: 60, y: 0, w: 36, h: 36 }, levels: [18, 18], spawns: [{ monsterId: 'elderhorn', maxAlive: 1, respawnSec: 300 }] },
  ],
};
