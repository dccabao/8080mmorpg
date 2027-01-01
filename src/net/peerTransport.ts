import Peer, { type DataConnection } from 'peerjs';
import type { Connection, Wire } from './transport';

const PREFIX = 'whispering-meadows-1-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I
const CODE_LENGTH = 6;
const OPEN_TIMEOUT_MS = 15_000;
const RETRY_MS = 3000;

export type JoinProblem = 'notFound' | 'unreachable' | 'offline';
export class JoinError extends Error {
  constructor(readonly problem: JoinProblem) {
    super(problem);
  }
}

export interface OpenRoom {
  code: string;
  close(): void;
}

/** What people type: any case, with or without spaces and dashes. */
export function cleanCode(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
}
export const isCode = (code: string) => code.length === CODE_LENGTH;

function newCode(): string {
  return [...crypto.getRandomValues(new Uint8Array(CODE_LENGTH))].map((n) => ALPHABET[n % ALPHABET.length]).join('');
}

/** A reliable channel for most messages, plus an unordered one for snapshots once it is ready. */
class PeerLink implements Connection {
  readonly id: string;
  private fast: DataConnection | null = null;
  private message: (data: Wire) => void = () => {};
  private closeHandler: () => void = () => {};
  private open = true;

  constructor(
    private readonly main: DataConnection,
    private readonly cleanUp: () => void = () => {},
  ) {
    this.id = main.connectionId;
    main.on('data', (data) => this.message(data as Wire));
    main.on('close', () => this.finish());
    main.on('error', () => this.finish());
  }

  attachFast(channel: DataConnection): void {
    channel.on('data', (data) => this.message(data as Wire));
    const ready = () => (this.fast = channel);
    if (channel.open) ready();
    else channel.on('open', ready);
    const gone = () => (this.fast = null); // snapshots fall back to the main channel
    channel.on('close', gone);
    channel.on('error', gone);
  }

  send(data: Wire, fast = false): void {
    if (!this.open) return;
    const channel = fast && this.fast?.open ? this.fast : this.main;
    if (channel.open) void channel.send(data);
  }
  onMessage(handler: (data: Wire) => void): void {
    this.message = handler;
  }
  onClose(handler: () => void): void {
    this.closeHandler = handler;
  }
  close(): void {
    // Leave a moment for a goodbye that was just sent.
    setTimeout(() => this.finish(), 250);
  }
  private finish(): void {
    if (!this.open) return;
    this.open = false;
    this.fast?.close();
    this.main.close();
    this.cleanUp();
    this.closeHandler();
  }
}

function problemOf(type: string): JoinProblem {
  if (type === 'peer-unavailable') return 'notFound';
  if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') return 'offline';
  return 'unreachable';
}

/** Opens a room under a fresh code. The code is only used to find the host, then traffic goes browser to browser. */
export async function openRoom(onConnection: (link: Connection) => void): Promise<OpenRoom> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    const peer = new Peer(PREFIX + code);
    const ready = await new Promise<boolean>((resolve, reject) => {
      const timer = setTimeout(() => reject(new JoinError('offline')), OPEN_TIMEOUT_MS);
      peer.once('open', () => (clearTimeout(timer), resolve(true)));
      peer.once('error', (e) => {
        clearTimeout(timer);
        if (e.type === 'unavailable-id') resolve(false);
        else reject(new JoinError(problemOf(e.type)));
      });
    }).catch((e: unknown) => {
      peer.destroy();
      throw e;
    });
    if (!ready) {
      peer.destroy();
      continue;
    }

    const links = new Map<string, PeerLink>(); // by the guest's peer id
    peer.on('connection', (channel) => {
      if (channel.label === 'fast') {
        channel.on('open', () => links.get(channel.peer)?.attachFast(channel));
        return;
      }
      channel.on('open', () => {
        const link = new PeerLink(channel, () => links.delete(channel.peer));
        links.set(channel.peer, link);
        onConnection(link);
      });
    });
    // The lookup server may drop us during a long match. Players stay connected, but rejoining needs it.
    let closed = false;
    peer.on('disconnected', () => {
      setTimeout(() => !closed && !peer.destroyed && peer.disconnected && peer.reconnect(), RETRY_MS);
    });
    peer.on('error', () => {});
    return {
      code,
      close: () => {
        closed = true;
        setTimeout(() => peer.destroy(), 300);
      },
    };
  }
  throw new JoinError('offline');
}

export async function joinRoom(code: string): Promise<Connection> {
  const peer = new Peer();
  try {
    return await new Promise<Connection>((resolve, reject) => {
      const timer = setTimeout(() => reject(new JoinError('unreachable')), OPEN_TIMEOUT_MS);
      const fail = (problem: JoinProblem) => (clearTimeout(timer), reject(new JoinError(problem)));
      peer.on('error', (e) => fail(problemOf(e.type)));
      peer.on('open', () => {
        const options = { serialization: 'raw' };
        const main = peer.connect(PREFIX + code, { ...options, label: 'main', reliable: true });
        main.on('open', () => {
          clearTimeout(timer);
          const link = new PeerLink(main, () => peer.destroy());
          link.attachFast(peer.connect(PREFIX + code, { ...options, label: 'fast', reliable: false }));
          resolve(link);
        });
      });
    });
  } catch (e) {
    peer.destroy();
    throw e;
  }
}
