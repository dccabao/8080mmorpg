/** Session and progression constants. Every number here is a first pass to tune in play. */
export const BALANCE = {
  maxPlayers: 4,
  simHz: 30,
  snapshotHz: 15,
  baseLevelCap: 20,
  /** Both must be reached on the base class before ascending. */
  ascendAtBaseLevel: 10,
  ascendAtJobLevel: 10,
  baseClassJobCap: 10,
  ascendancyJobCap: 10,
  statCap: 99,
  /** Stat points granted on reaching a level. */
  statPointsAt: (level: number) => 3 + Math.floor(level / 5),
  /** Points to raise a stat by one from its current value. High stats cost more. */
  statCost: (current: number) => 2 + Math.floor((current - 1) / 10),
  skillPointsPerJobLevel: 1,
  critDamageBase: 1.5,
  baseMoveSpeed: 4, // tiles per second
  refineAtkPerLevel: 3,
  refineDefPerLevel: 1,
} as const;
