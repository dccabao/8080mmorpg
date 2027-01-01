import { PROFILE_VERSION, PlayerProfile } from '../content/schema';
import { readLoadout } from '../sim/loadout';

export class SaveError extends Error {}

/** Brings an older save up to date. Add one step here for each new PROFILE_VERSION. */
function migrate(raw: unknown): unknown {
  const version = (raw as { version?: unknown } | null)?.version;
  if (typeof version === 'number' && version > PROFILE_VERSION) throw new SaveError('This save comes from a newer version of the game. Refresh the page and try again.');
  return raw;
}

/** Reads a save from storage or a file. Throws SaveError with a message meant for the player. */
export function parseProfile(raw: unknown): PlayerProfile {
  const result = PlayerProfile.safeParse(migrate(raw));
  if (!result.success || !readLoadout(result.data)) throw new SaveError('This file is not a working Whispering Meadows save.');
  return result.data;
}

export function parseProfileText(text: string): PlayerProfile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('This file is not a working Whispering Meadows save.');
  }
  return parseProfile(raw);
}

export const profileToText = (profile: PlayerProfile) => JSON.stringify(profile, null, 2);
export const fileNameFor = (profile: PlayerProfile) => `whispering-meadows-${profile.displayName.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-${profile.updatedAt.slice(0, 10)}.json`;
