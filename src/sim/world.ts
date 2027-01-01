import { BALANCE, CONTENT } from '../content';
import type { EntityState, GameEvent, MapDef, RunState, Vec2 } from '../content/schema';
import { basicPower, type Loadout } from './loadout';
import { BODY_RADIUS, limitMove, stepMove } from './movement';
import { createRng } from './rng';

export interface PlayerInput {
  seq: number;
  move: Vec2;
  attackTarget: number | null;
}

interface PlayerBody {
  state: EntityState;
  loadout: Loadout;
  queue: PlayerInput[];
  last: PlayerInput;
  /** One credit per tick, one spent per input. Late inputs can catch up, extra inputs cannot. */
  credits: number;
  /** Set once a walk has one input in hand, so a slightly late one does not make the player stutter for others. */
  cushioned: boolean;
  nextAttackTick: number;
  attackAnimUntil: number;
}

export const DT = 1 / BALANCE.simHz;
const MAX_QUEUE = 30;
const MAX_CREDITS = 8;
const MAX_INPUTS_PER_TICK = 3;
const DUMMY_HEAL_TICKS = 3 * BALANCE.simHz;
const ATTACK_ANIM_TICKS = 9;

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/** How far apart two bodies may be for a weapon to reach. */
export const reachOf = (rangeTiles: number) => rangeTiles + BODY_RADIUS;

/** The authoritative simulation. Pure: no clock, network or drawing. One call to tick() is 1/30 second. */
export class World {
  readonly map: MapDef;
  readonly run: RunState;
  private readonly entities = new Map<number, EntityState>();
  private readonly players = new Map<number, PlayerBody>();
  private readonly lastHitTick = new Map<number, number>();
  private readonly rng: () => number;
  private nextId = 1;

  constructor(mapId: string, seed: number) {
    const map = CONTENT.maps.get(mapId);
    if (!map) throw new Error(`Unknown map: ${mapId}`);
    this.map = map;
    this.rng = createRng(seed);
    this.run = { seed, tick: 0, phase: 'camp', wavesCleared: 0, killsInWave: {}, mvpKills: 0 };
    for (const f of map.fixtures) {
      const def = CONTENT.monsters.get(f.monsterId);
      if (!def) throw new Error(`Unknown monster: ${f.monsterId}`);
      this.addEntity('monster', def.id, f.at, def.hp, def.hp);
    }
  }

  get states(): Iterable<EntityState> {
    return this.entities.values();
  }

  entity(id: number): EntityState | undefined {
    return this.entities.get(id);
  }

  ackSeq(id: number): number {
    return this.players.get(id)?.last.seq ?? 0;
  }

  addPlayer(loadout: Loadout, at?: Vec2, hp?: number): number {
    const slot = this.players.size;
    const spawn = this.map.playerSpawn;
    const pos = at ?? { x: spawn.x + (slot % 2) * 1.2, y: spawn.y + Math.floor(slot / 2) * 1.2 };
    const state = this.addEntity('player', loadout.character.classId, pos, hp ?? loadout.maxHp, loadout.maxHp);
    this.players.set(state.id, {
      state,
      loadout,
      queue: [],
      last: { seq: 0, move: { x: 0, y: 0 }, attackTarget: null },
      credits: 0,
      cushioned: false,
      nextAttackTick: 0,
      attackAnimUntil: 0,
    });
    return state.id;
  }

  removePlayer(id: number): void {
    this.players.delete(id);
    this.entities.delete(id);
  }

  pushInput(id: number, input: PlayerInput): void {
    const body = this.players.get(id);
    if (!body) return;
    const newest = body.queue.at(-1)?.seq ?? body.last.seq;
    if (input.seq <= newest || body.queue.length >= MAX_QUEUE) return;
    body.queue.push({ ...input, move: limitMove(input.move) });
  }

  tick(): GameEvent[] {
    this.run.tick++;
    const events: GameEvent[] = [];
    for (const body of this.players.values()) {
      this.applyInputs(body);
      this.autoAttack(body, events);
      const { move } = body.last;
      body.state.anim = this.run.tick < body.attackAnimUntil ? 'attack' : move.x || move.y ? 'move' : 'idle';
    }
    // Training dummies never die, and mend themselves once left alone.
    for (const [id, hitAt] of this.lastHitTick) {
      if (this.run.tick - hitAt < DUMMY_HEAL_TICKS) continue;
      const dummy = this.entities.get(id);
      if (dummy) dummy.hp = dummy.maxHp;
      this.lastHitTick.delete(id);
    }
    return events;
  }

  private addEntity(kind: EntityState['kind'], defId: string, at: Vec2, hp: number, maxHp: number): EntityState {
    const state: EntityState = { id: this.nextId++, kind, defId, pos: { ...at }, facing: Math.PI / 4, hp, maxHp, anim: 'idle', statuses: [] };
    this.entities.set(state.id, state);
    return state;
  }

  private applyInputs(body: PlayerBody): void {
    body.credits = Math.min(MAX_CREDITS, body.credits + 1);
    if (!body.queue.length && !body.last.move.x && !body.last.move.y) body.cushioned = false;
    else if (!body.cushioned) {
      body.cushioned = true;
      if (body.queue.length === 1) return;
    }
    for (let n = 0; n < MAX_INPUTS_PER_TICK && body.credits > 0; n++) {
      const input = body.queue.shift();
      if (!input) return;
      body.credits--;
      body.last = input;
      const { move } = input;
      if (!move.x && !move.y) continue;
      body.state.pos = stepMove(this.map, body.state.pos, move, BALANCE.baseMoveSpeed, DT);
      body.state.facing = Math.atan2(move.y, move.x);
      body.attackAnimUntil = 0;
      if (body.queue.length < 3) return; // only hurry when inputs have piled up
    }
  }

  private autoAttack(body: PlayerBody, events: GameEvent[]): void {
    const { state, loadout, last } = body;
    if (last.move.x || last.move.y) return;
    const target = this.pickTarget(body);
    if (!target) return;
    state.facing = Math.atan2(target.pos.y - state.pos.y, target.pos.x - state.pos.x);
    const { tick } = this.run;
    if (tick < body.nextAttackTick) return;
    // Carry the fraction of a tick over, so 1.1 attacks a second really averages 1.1.
    const due = tick - body.nextAttackTick < 1 ? body.nextAttackTick : tick;
    body.nextAttackTick = due + BALANCE.simHz / loadout.weapon.attacksPerSec;
    body.attackAnimUntil = tick + ATTACK_ANIM_TICKS;
    const amount = Math.max(1, Math.round(basicPower(loadout) * (0.9 + this.rng() * 0.2)));
    target.hp = Math.max(1, target.hp - amount);
    this.lastHitTick.set(target.id, tick);
    events.push({ type: 'damage', target: target.id, source: state.id, amount, crit: false, miss: false, element: loadout.weapon.element });
  }

  /** The clicked target if there is one, otherwise the nearest monster in reach. */
  private pickTarget({ state, loadout, last }: PlayerBody): EntityState | null {
    const reach = reachOf(loadout.weapon.rangeTiles);
    if (last.attackTarget !== null) {
      const chosen = this.entities.get(last.attackTarget);
      if (chosen?.kind === 'monster') return distance(chosen.pos, state.pos) <= reach ? chosen : null;
    }
    let best: EntityState | null = null;
    let bestDistance = reach;
    for (const e of this.entities.values()) {
      if (e.kind !== 'monster') continue;
      const d = distance(e.pos, state.pos);
      if (d <= bestDistance) {
        best = e;
        bestDistance = d;
      }
    }
    return best;
  }
}
