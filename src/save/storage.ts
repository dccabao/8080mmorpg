import type { PlayerProfile } from '../content/schema';
import { parseProfile } from './profileFile';

const DB = 'whispering-meadows';
const STORE = 'profiles';

/**
 * Adding ?player=2 to the address uses a second save on the same PC.
 * That is how one person can test with several players at once.
 */
export const playerSlot = Math.max(1, Number.parseInt(new URLSearchParams(location.search).get('player') ?? '1', 10) || 1);
const KEY = `player-${playerSlot}`;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadProfile(): Promise<PlayerProfile | null> {
  const raw: unknown = await run('readonly', (s) => s.get(KEY));
  return raw === undefined ? null : parseProfile(raw);
}

export async function saveProfile(profile: PlayerProfile): Promise<void> {
  await run('readwrite', (s) => s.put(profile, KEY));
}
