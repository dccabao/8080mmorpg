import { BALANCE } from '../content';
import { PlayerProfile, type HostMessage, type PlayerSession, type Vec2 } from '../content/schema';
import { readLoadout, type Loadout } from '../sim/loadout';
import { World } from '../sim/world';
import { PROTOCOL, decodeClient, encodeHost, encodeSnapshot, withAck, type Incoming } from './codec';
import type { Wire } from './transport';

export interface RoomLinks {
  send(conn: string, data: Wire, fast: boolean): void;
  /** Hang up on a connection. */
  drop(conn: string): void;
}

interface Seat {
  profile: PlayerProfile;
  loadout: Loadout;
  session: PlayerSession;
  /** null while the player is away. The seat is then held for RECONNECT_TICKS. */
  conn: string | null;
  lastHeard: number;
  awaySince: number;
  pos: Vec2 | undefined;
  hp: number;
}

const MAP_ID = 'whispering-meadows';
export const SILENCE_TICKS = 10 * BALANCE.simHz;
export const RECONNECT_TICKS = 60 * BALANCE.simHz;
const SNAPSHOT_EVERY = Math.round(BALANCE.simHz / BALANCE.snapshotHz);

/** Who is in the match, and what each of them is told. Knows nothing about how messages travel. */
export class HostRoom {
  readonly world: World;
  private readonly seats = new Map<string, Seat>(); // by playerId
  private readonly byConn = new Map<string, Seat>();

  constructor(
    seed: number,
    private readonly links: RoomLinks,
  ) {
    this.world = new World(MAP_ID, seed);
  }

  receive(conn: string, data: Wire): void {
    const msg = decodeClient(data);
    if (!msg) return;
    const seat = this.byConn.get(conn);
    if (!seat) {
      if (msg.t === 'join') this.join(conn, msg);
      return;
    }
    seat.lastHeard = this.world.run.tick;
    if (msg.t === 'input') this.world.pushInput(seat.session.entityId, msg);
    else if (msg.t === 'ping') this.send(conn, { t: 'pong', at: msg.at });
    else if (msg.t === 'leave') {
      this.seats.delete(seat.profile.playerId);
      this.disconnect(seat);
      this.links.drop(conn);
    }
  }

  closed(conn: string): void {
    const seat = this.byConn.get(conn);
    if (seat) this.disconnect(seat);
  }

  tick(): void {
    const events = this.world.tick();
    const { tick } = this.world.run;
    if (events.length) this.broadcast({ t: 'events', tick, events });
    if (tick % SNAPSHOT_EVERY === 0 && this.byConn.size) {
      const shared = encodeSnapshot({ tick, ackSeq: 0, entities: [...this.world.states] });
      for (const [conn, seat] of this.byConn) this.links.send(conn, withAck(shared, this.world.ackSeq(seat.session.entityId)), true);
    }
    if (tick % BALANCE.simHz === 0) this.sweep(tick);
  }

  private join(conn: string, msg: Extract<Incoming, { t: 'join' }>): void {
    const refuse = (reason: Extract<HostMessage, { t: 'refused' }>['reason']) => {
      this.send(conn, { t: 'refused', reason });
    };
    if (msg.protocol !== PROTOCOL) return refuse('protocol');
    const parsed = PlayerProfile.safeParse(msg.profile);
    const loadout = parsed.success ? readLoadout(parsed.data) : null;
    if (!parsed.success || !loadout) return refuse('badProfile');
    const profile = parsed.data;

    let seat = this.seats.get(profile.playerId);
    if (seat?.conn) {
      // The same save opened again, for example after a refresh the host has not noticed yet.
      const old = seat.conn;
      this.disconnect(seat);
      this.send(old, { t: 'closed', reason: 'replaced' });
      this.links.drop(old);
    }
    if (!seat && this.seats.size >= BALANCE.maxPlayers) return refuse('full');

    const { tick } = this.world.run;
    const returning = seat?.loadout.character.id === loadout.character.id ? seat : undefined;
    const entityId = this.world.addPlayer(returning?.loadout ?? loadout, returning?.pos, returning?.hp);
    if (returning) {
      returning.session.entityId = entityId;
      returning.session.connected = true;
      Object.assign(returning, { conn, lastHeard: tick });
      seat = returning;
    } else {
      seat = {
        profile,
        loadout,
        conn,
        lastHeard: tick,
        awaySince: 0,
        pos: undefined,
        hp: loadout.maxHp,
        session: { playerId: profile.playerId, entityId, character: loadout.character, sp: loadout.maxSp, resource: 0, cooldowns: {}, blessings: {}, draft: null, connected: true },
      };
      this.seats.set(profile.playerId, seat);
    }
    this.byConn.set(conn, seat);
    this.send(conn, { t: 'welcome', playerId: profile.playerId, entityId, mapId: MAP_ID, run: this.world.run });
    this.send(conn, { t: 'session', session: seat.session });
    this.send(conn, { t: 'profile', profile: seat.profile });
    this.sendRoster();
  }

  /** The player is gone for now: take the body off the map and remember where it stood. */
  private disconnect(seat: Seat): void {
    if (!seat.conn) return;
    const body = this.world.entity(seat.session.entityId);
    if (body) {
      seat.pos = { ...body.pos };
      seat.hp = body.hp;
    }
    this.world.removePlayer(seat.session.entityId);
    this.byConn.delete(seat.conn);
    seat.conn = null;
    seat.awaySince = this.world.run.tick;
    seat.session.connected = false;
    this.sendRoster();
  }

  private sweep(tick: number): void {
    for (const [playerId, seat] of this.seats) {
      if (seat.conn && tick - seat.lastHeard > SILENCE_TICKS) {
        const { conn } = seat;
        this.disconnect(seat);
        this.links.drop(conn);
      } else if (!seat.conn && tick - seat.awaySince > RECONNECT_TICKS) {
        this.seats.delete(playerId);
        this.sendRoster();
      }
    }
  }

  private sendRoster(): void {
    const players = [...this.seats.values()].map(({ session, loadout }) => ({
      entityId: session.entityId,
      name: loadout.character.name,
      classId: loadout.character.classId,
      level: loadout.character.baseLevel,
      connected: session.connected,
    }));
    this.broadcast({ t: 'roster', players });
  }

  private broadcast(msg: HostMessage): void {
    const data = encodeHost(msg);
    for (const conn of this.byConn.keys()) this.links.send(conn, data, false);
  }

  private send(conn: string, msg: HostMessage): void {
    this.links.send(conn, encodeHost(msg), false);
  }
}
