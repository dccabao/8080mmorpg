import type { PlayerProfile } from './content/schema';
import { GameClient, type EndReason, type RefusedReason } from './net/client';
import { HostRelay } from './net/hostRelay';
import { createLoopback } from './net/loopback';
import { JoinError, joinRoom, openRoom, type JoinProblem, type OpenRoom } from './net/peerTransport';
import type { Connection } from './net/transport';
import { SaveError } from './save/profileFile';
import { loadProfile, saveProfile } from './save/storage';
import { useGame } from './store/useGame';

const set = useGame.setState;
const get = useGame.getState;

const JOIN_TEXT: Record<JoinProblem, string> = {
  notFound: 'No open room has that code. Check it with your host.',
  unreachable: 'Found no way to connect to that room. A strict network or firewall may be blocking it.',
  offline: 'Could not reach the service that links players together. Check your internet connection and try again.',
};
const REFUSED_TEXT: Record<RefusedReason, string> = {
  full: 'That room already has 4 players.',
  protocol: 'You and the host have different versions of the game. Both of you should refresh the page.',
  badProfile: 'The host could not read your save. Try another character.',
};
const SAFE = 'Your character and items are saved on this device.';
const RETRY_DELAYS_MS = [500, 1500, 3000, 5000, 8000, 8000];

let client: GameClient | null = null;
let relay: HostRelay | null = null;
let room: OpenRoom | null = null;
/** Goes up whenever the player starts or leaves something, so slow work from before is ignored. */
let attempt = 0;

/** The scene asks for this every frame, because a reconnect replaces it. */
export const currentClient = () => client;

export async function boot(): Promise<void> {
  try {
    set({ profile: await loadProfile(), screen: 'lobby' });
  } catch (e) {
    set({ screen: 'lobby', notice: e instanceof SaveError ? 'Your saved character could not be read. Import a backup or make a new one.' : 'This browser is blocking storage, so progress cannot be saved here.' });
  }
}

export async function keepProfile(profile: PlayerProfile): Promise<void> {
  set({ profile });
  try {
    await saveProfile(profile);
  } catch {
    set({ notice: 'This browser is blocking storage, so progress cannot be saved here.' });
  }
}

function rememberRoom(code: string | null): void {
  const url = new URL(location.href);
  if (code) url.searchParams.set('room', code);
  else url.searchParams.delete('room');
  history.replaceState(null, '', url);
}

/** Address that puts another person in this room. */
export function inviteLink(player?: number): string {
  const url = new URL(location.href);
  url.searchParams.set('room', get().roomCode);
  if (player) url.searchParams.set('player', String(player));
  else url.searchParams.delete('player');
  return url.href;
}

function teardown(): void {
  attempt++;
  client?.leave();
  client = null;
  relay?.stop();
  relay = null;
  room?.close();
  room = null;
}

function end(message: string): void {
  teardown();
  set({ screen: 'ended', endMessage: message, reconnecting: false });
}

function backToLobby(notice: string | null): void {
  teardown();
  set({ screen: 'lobby', notice, reconnecting: false });
}

function attach(link: Connection, profile: PlayerProfile, onLost: () => void): void {
  const mine = attempt;
  const current = () => mine === attempt;
  const next = new GameClient(link, profile, {
    welcome: () => current() && set({ screen: 'playing', myEntityId: next.entityId, reconnecting: false, notice: null }),
    refused: (reason) => current() && backToLobby(REFUSED_TEXT[reason]),
    ended: (reason: EndReason) => {
      if (!current()) return;
      if (reason === 'hostLeft') end(`The host closed the room, so this match is over. ${SAFE}`);
      else if (reason === 'replaced') end('You joined this room again from another tab or window, so this one stopped.');
      else onLost();
    },
    roster: (roster) => current() && set({ roster }),
    profile: (p) => void (current() && p.playerId === profile.playerId && keepProfile(p)),
    ping: (pingMs) => current() && set({ pingMs }),
  });
  client = next;
}

export async function hostRoom(): Promise<void> {
  const { profile } = get();
  if (!profile) return;
  teardown();
  const mine = attempt;
  set({ screen: 'connecting', isHost: true, notice: null, roster: [], pingMs: null, roomCode: '' });
  const crashed = () => mine === attempt && end(`The match stopped because of an error. ${SAFE}`);
  try {
    const host = new HostRelay(crashed);
    relay = host;
    const opened = await openRoom((link) => host.add(link));
    if (mine !== attempt) return opened.close();
    room = opened;
    set({ roomCode: opened.code });
    const [hostEnd, playerEnd] = createLoopback('host-player');
    host.add(hostEnd);
    attach(playerEnd, profile, crashed);
  } catch (e) {
    if (mine === attempt) backToLobby(JOIN_TEXT[e instanceof JoinError ? e.problem : 'offline']);
  }
}

export async function joinAsGuest(code: string): Promise<void> {
  const { profile } = get();
  if (!profile) return;
  teardown();
  const mine = attempt;
  set({ screen: 'connecting', isHost: false, notice: null, roster: [], pingMs: null, roomCode: code });
  rememberRoom(code);
  try {
    const link = await joinRoom(code);
    if (mine !== attempt) return link.close();
    attach(link, profile, () => void rejoin(code));
  } catch (e) {
    if (mine === attempt) backToLobby(JOIN_TEXT[e instanceof JoinError ? e.problem : 'unreachable']);
  }
}

/** The link broke without a goodbye. The host holds the seat for a minute, so keep trying for a while. */
async function rejoin(code: string): Promise<void> {
  const mine = ++attempt;
  client = null;
  set({ reconnecting: true });
  let missing = 0;
  for (const delay of RETRY_DELAYS_MS) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    if (mine !== attempt) return;
    try {
      const link = await joinRoom(code);
      if (mine !== attempt) return link.close();
      const { profile } = get();
      if (profile) attach(link, profile, () => void rejoin(code));
      return;
    } catch (e) {
      if (mine !== attempt) return;
      if (e instanceof JoinError && e.problem === 'notFound' && ++missing >= 3) break;
    }
  }
  end(missing >= 3 ? `The host has left, so this match is over. ${SAFE}` : `The connection to the host was lost. ${SAFE}`);
}

export function leaveRoom(): void {
  rememberRoom(null);
  backToLobby(null);
}

// A closing host tab says goodbye, so guests do not sit waiting for it. Guests keep their seat on refresh.
addEventListener('pagehide', () => relay?.stop());
