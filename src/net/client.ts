import { BALANCE, CONTENT } from '../content';
import type { EntityState, GameEvent, HostMessage, MapDef, PlayerProfile, Vec2 } from '../content/schema';
import { readLoadout } from '../sim/loadout';
import { stepMove } from '../sim/movement';
import { DT, reachOf, type PlayerInput } from '../sim/world';
import { PROTOCOL, decodeHost, encodeClient } from './codec';
import { SnapshotBuffer } from './interpolation';
import type { Connection } from './transport';

export type Roster = Extract<HostMessage, { t: 'roster' }>['players'];
export type RefusedReason = Extract<HostMessage, { t: 'refused' }>['reason'];
export type EndReason = Extract<HostMessage, { t: 'closed' }>['reason'] | 'lost';

export interface ClientHandlers {
  welcome(): void;
  refused(reason: RefusedReason): void;
  /** "lost" means the link broke without a goodbye, so trying again makes sense. */
  ended(reason: EndReason): void;
  roster(players: Roster): void;
  profile(profile: PlayerProfile): void;
  ping(ms: number): void;
}

const STEP_MS = 1000 * DT;
const MAX_STEPS_PER_FRAME = 5;
const MAX_PENDING = 120;
const KEEPALIVE_MS = 1000;
const SILENCE_MS = 8000;
const ARRIVED = 0.05;
const STUCK_STEPS = 12;
const ZERO: Vec2 = { x: 0, y: 0 };
const EVENT_BACKLOG = 200;

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * One player's view of the match. Sends input, moves that player at once without waiting for the
 * host, then corrects itself from snapshots. Other players are smoothed between snapshots.
 */
export class GameClient {
  entityId = -1;
  map: MapDef | null = null;
  /** Direction held on the keyboard, in tiles. Set by the scene each frame. */
  keys: Vec2 = ZERO;
  targetId: number | null = null;
  destination: Vec2 | null = null;

  private readonly buffer = new SnapshotBuffer();
  private readonly events: GameEvent[] = [];
  private readonly range: number;
  private pending: PlayerInput[] = [];
  private seq = 0;
  private sent: PlayerInput = { seq: 0, move: ZERO, attackTarget: null };
  private pos: Vec2 | null = null;
  private previous: Vec2 = ZERO;
  private facing = Math.PI / 4;
  /** Leftover from a correction, faded out so the player never sees a snap. */
  private slip: Vec2 = ZERO;
  private clock: number | null = null;
  private stuck = 0;
  private lastHeard: number;
  private over = false;
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(
    private readonly link: Connection,
    profile: PlayerProfile,
    private readonly handlers: ClientHandlers,
    private readonly now: () => number = () => performance.now(),
  ) {
    this.range = readLoadout(profile)?.weapon.rangeTiles ?? 1;
    this.lastHeard = now();
    link.onMessage((data) => {
      if (this.over) return;
      this.lastHeard = this.now();
      this.receive(decodeHost(data));
    });
    link.onClose(() => this.finish('lost'));
    link.send(encodeClient({ t: 'join', protocol: PROTOCOL, profile }));
    this.timer = setInterval(() => {
      if (this.now() - this.lastHeard > SILENCE_MS) this.finish('lost');
      else this.link.send(encodeClient({ t: 'ping', at: this.now() }));
    }, KEEPALIVE_MS);
  }

  /** Runs as many fixed steps as real time asks for. Call once per drawn frame. */
  update(): void {
    const now = this.now();
    if (!this.pos || this.over) return;
    this.clock ??= now;
    if (now - this.clock > STEP_MS * MAX_STEPS_PER_FRAME) this.clock = now - STEP_MS * MAX_STEPS_PER_FRAME;
    while (now - this.clock >= STEP_MS) {
      this.clock += STEP_MS;
      this.step();
    }
  }

  /** Everything to draw right now, including this player. */
  view(): EntityState[] {
    const now = this.now();
    const others = this.buffer.sample(now).filter((e) => e.id !== this.entityId);
    const me = this.buffer.latest(this.entityId);
    if (!me || !this.pos) return others;
    const t = this.clock === null ? 1 : Math.min(1, (now - this.clock) / STEP_MS);
    const pos = {
      x: this.previous.x + (this.pos.x - this.previous.x) * t + this.slip.x,
      y: this.previous.y + (this.pos.y - this.previous.y) * t + this.slip.y,
    };
    const moving = this.sent.move.x !== 0 || this.sent.move.y !== 0;
    return [...others, { ...me, pos, facing: moving ? this.facing : me.facing, anim: moving ? 'move' : me.anim === 'move' ? 'idle' : me.anim }];
  }

  takeEvents(): GameEvent[] {
    return this.events.splice(0);
  }

  walkTo(at: Vec2): void {
    this.destination = at;
    this.targetId = null;
    this.stuck = 0;
  }

  attack(id: number): void {
    this.targetId = id;
    this.destination = null;
    this.stuck = 0;
  }

  /** Stand still, for example when the window loses focus while a key is held. */
  halt(): void {
    this.keys = ZERO;
    this.destination = null;
    if (this.pos && !this.over && (this.sent.move.x || this.sent.move.y)) this.sendInput(ZERO);
  }

  leave(): void {
    if (this.over) return;
    this.link.send(encodeClient({ t: 'leave' }));
    this.stop();
  }

  private stop(): void {
    this.over = true;
    clearInterval(this.timer);
  }

  private finish(reason: EndReason): void {
    if (this.over) return;
    this.stop();
    this.link.close();
    this.handlers.ended(reason);
  }

  private step(): void {
    this.slip = { x: this.slip.x * 0.8, y: this.slip.y * 0.8 };
    this.previous = this.pos!;
    const move = this.steer();
    const moving = move.x !== 0 || move.y !== 0;
    const changed = move.x !== this.sent.move.x || move.y !== this.sent.move.y || this.targetId !== this.sent.attackTarget;
    if (moving || changed) this.sendInput(move);
    if (!moving) return;
    const progress = distance(this.previous, this.pos!);
    this.stuck = progress < BALANCE.baseMoveSpeed * DT * 0.3 ? this.stuck + 1 : 0;
    if (this.stuck > STUCK_STEPS) this.destination = this.targetId = null;
  }

  private sendInput(move: Vec2): void {
    const input: PlayerInput = { seq: ++this.seq, move, attackTarget: this.targetId };
    this.sent = input;
    this.pending.push(input);
    if (this.pending.length > MAX_PENDING) this.pending.shift();
    this.link.send(encodeClient({ t: 'input', ...input }));
    if (move.x || move.y) {
      this.pos = stepMove(this.map!, this.pos!, move, BALANCE.baseMoveSpeed, DT);
      this.facing = Math.atan2(move.y, move.x);
    }
  }

  /** Turns keys, a clicked spot or a clicked target into one direction. */
  private steer(): Vec2 {
    if (this.keys.x || this.keys.y) {
      this.destination = this.targetId = null;
      return this.keys;
    }
    const from = this.pos!;
    let goal = this.destination;
    if (this.targetId !== null) {
      const target = this.buffer.latest(this.targetId);
      if (!target) this.targetId = null;
      else if (distance(target.pos, from) > reachOf(this.range) * 0.95) goal = target.pos;
      else return ZERO;
    }
    if (!goal) return ZERO;
    const left = distance(goal, from);
    if (left < ARRIVED) {
      this.destination = null;
      return ZERO;
    }
    const pace = Math.min(1, left / (BALANCE.baseMoveSpeed * DT));
    return { x: ((goal.x - from.x) / left) * pace, y: ((goal.y - from.y) / left) * pace };
  }

  private receive(msg: HostMessage): void {
    switch (msg.t) {
      case 'welcome': {
        this.entityId = msg.entityId;
        this.map = CONTENT.maps.get(msg.mapId) ?? null;
        if (!this.map) return this.finish('lost');
        return this.handlers.welcome();
      }
      case 'refused':
        this.stop();
        this.link.close();
        return this.handlers.refused(msg.reason);
      case 'closed':
        return this.finish(msg.reason);
      case 'snapshot':
        if (this.buffer.push(msg.tick, msg.entities, this.now())) this.reconcile(msg.ackSeq);
        return;
      case 'events':
        this.events.push(...msg.events);
        // A hidden tab draws nothing, so do not let old hits pile up.
        if (this.events.length > EVENT_BACKLOG) this.events.splice(0, this.events.length - EVENT_BACKLOG);
        return;
      case 'roster':
        return this.handlers.roster(msg.players);
      case 'profile':
        return this.handlers.profile(msg.profile);
      case 'pong':
        return this.handlers.ping(this.now() - msg.at);
    }
  }

  /** Start from where the host says we are, then replay the inputs it has not seen yet. */
  private reconcile(ackSeq: number): void {
    const me = this.buffer.latest(this.entityId);
    if (!me) return;
    this.pending = this.pending.filter((i) => i.seq > ackSeq);
    let pos = me.pos;
    for (const { move } of this.pending) if (move.x || move.y) pos = stepMove(this.map!, pos, move, BALANCE.baseMoveSpeed, DT);
    if (!this.pos) {
      this.pos = this.previous = pos;
      return;
    }
    const dx = this.pos.x - pos.x;
    const dy = this.pos.y - pos.y;
    const error = Math.hypot(dx, dy);
    if (error < 0.01) return;
    this.previous = { x: this.previous.x - dx, y: this.previous.y - dy };
    this.pos = pos;
    this.slip = error > 2 ? ZERO : { x: this.slip.x + dx, y: this.slip.y + dy };
  }
}
