import * as Phaser from 'phaser';
import { currentClient } from '../../app';
import type { EntityState } from '../../content/schema';
import type { GameClient } from '../../net/client';
import { zoneAt } from '../../sim/scenery';
import { useGame } from '../../store/useGame';
import type { ArtInfo } from '../assets/manifest';
import { EntityView } from '../entities/EntityView';
import { Ground } from '../Ground';
import { depthOf, screenToTileDirection, toScreen, toTile } from '../iso';

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.6;
/** Phones start further out, so the camp still fits on a small screen. */
const SMALL_SCREEN = 500;
const SMALL_ZOOM = 0.7;
const NUMBER_STYLE = { fontFamily: 'Georgia, serif', fontSize: '24px', fontStyle: 'bold', color: '#fff6dc', stroke: '#5b2c1c', strokeThickness: 5 };

type MoveKey = 'up' | 'down' | 'left' | 'right';

/** Draws the match and passes clicks and keys on. All rules live in src/sim. */
export class WorldScene extends Phaser.Scene {
  private art = new Map<string, ArtInfo>();
  private ground: Ground | null = null;
  private client: GameClient | null = null;
  private readonly views = new Map<number, EntityView>();
  private marker!: Phaser.GameObjects.Ellipse;
  private moveKeys: Record<MoveKey, Phaser.Input.Keyboard.Key[]> = { up: [], down: [], left: [], right: [] };
  /** Holding the button on open ground keeps the player walking toward the pointer. */
  private steering = false;
  private cameraReady = false;

  constructor() {
    super('world');
  }

  init(data: { art: Map<string, ArtInfo> }): void {
    this.art = data.art;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#2b3d33');
    if (Math.min(this.scale.width, this.scale.height) < SMALL_SCREEN) this.cameras.main.setZoom(SMALL_ZOOM);
    this.marker = this.add.ellipse(0, 0, 36, 18).setStrokeStyle(3, 0xfff3c4, 0.9).setVisible(false).setDepth(0);
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const codes = Phaser.Input.Keyboard.KeyCodes;
      const key = (code: number) => keyboard.addKey(code, false);
      this.moveKeys = {
        up: [key(codes.W), key(codes.UP)],
        down: [key(codes.S), key(codes.DOWN)],
        left: [key(codes.A), key(codes.LEFT)],
        right: [key(codes.D), key(codes.RIGHT)],
      };
    }
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointerup', () => (this.steering = false));
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.9 : 1.1), MIN_ZOOM, MAX_ZOOM));
    });
    const halt = () => {
      this.steering = false;
      keyboard?.resetKeys();
      this.client?.halt();
    };
    const onHide = () => document.hidden && halt();
    addEventListener('blur', halt);
    document.addEventListener('visibilitychange', onHide);
    this.events.once('destroy', () => {
      removeEventListener('blur', halt);
      document.removeEventListener('visibilitychange', onHide);
    });
  }

  override update(now: number, delta: number): void {
    const client = currentClient();
    if (client && client !== this.client) this.adopt(client);
    if (!client?.map) return; // reconnecting: keep the last picture on screen
    this.ground ??= new Ground(this, client.map, this.art);

    client.keys = this.readKeys();
    if (this.steering) {
      const pointer = this.input.activePointer;
      if (pointer.isDown) client.walkTo(this.tileUnder(pointer));
      else this.steering = false;
    }
    client.update();
    const states = client.view();
    this.draw(client, states, now, delta);
    this.showEvents(client, now);
    const me = states.find((s) => s.id === client.entityId);
    if (me) this.follow(me, client, delta);
    this.ground.update(this.cameras.main.worldView);
  }

  private adopt(client: GameClient): void {
    this.client = client;
    for (const view of this.views.values()) view.destroy();
    this.views.clear();
    this.cameraReady = false;
  }

  private readKeys() {
    const held = (name: MoveKey) => (this.moveKeys[name].some((k) => k.isDown) ? 1 : 0);
    return screenToTileDirection(held('right') - held('left'), held('down') - held('up'));
  }

  private tileUnder(pointer: Phaser.Input.Pointer) {
    return toTile(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
  }

  private press(pointer: Phaser.Input.Pointer): void {
    const client = this.client;
    if (!client?.map) return;
    const at = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const front = client
      .view()
      .filter((s) => s.kind === 'monster' && this.views.get(s.id)?.contains(at.x, at.y))
      .sort((a, b) => depthOf(b.pos) - depthOf(a.pos))[0];
    if (front) return client.attack(front.id);
    this.steering = true;
    client.walkTo(toTile(at));
  }

  private draw(client: GameClient, states: EntityState[], now: number, delta: number): void {
    const { roster } = useGame.getState();
    const alive = new Set<number>();
    for (const state of states) {
      alive.add(state.id);
      let view = this.views.get(state.id);
      const isMe = state.id === client.entityId;
      if (!view) this.views.set(state.id, (view = new EntityView(this, state, this.art, isMe)));
      if (state.kind === 'player') view.setName(roster.find((p) => p.entityId === state.id)?.name ?? '');
      if (!isMe) view.setTargeted(state.id === client.targetId);
      view.update(state, now, delta);
    }
    for (const [id, view] of this.views)
      if (!alive.has(id)) {
        view.destroy();
        this.views.delete(id);
      }
    const goal = client.destination;
    this.marker.setVisible(goal !== null);
    if (goal) {
      const at = toScreen(goal);
      this.marker.setPosition(at.x, at.y);
    }
  }

  /** Plain numbers for now. Phase 3 adds colours, crits, hit-stop and shake. */
  private showEvents(client: GameClient, now: number): void {
    for (const event of client.takeEvents()) {
      if (event.type !== 'damage') continue;
      this.views.get(event.source)?.swing(now);
      const target = this.views.get(event.target);
      if (!target) continue;
      target.flinch();
      const text = this.add
        .text(target.root.x + Phaser.Math.Between(-14, 14), target.root.y - target.height * 0.7, String(event.amount), NUMBER_STYLE)
        .setOrigin(0.5)
        .setDepth(10_000)
        .setResolution(2);
      this.tweens.add({ targets: text, y: text.y - 54, alpha: { from: 1, to: 0 }, duration: 750, ease: 'Cubic.easeOut', onComplete: () => text.destroy() });
    }
  }

  private follow(me: EntityState, client: GameClient, delta: number): void {
    const cam = this.cameras.main;
    const at = toScreen(me.pos);
    if (!this.cameraReady) {
      cam.centerOn(at.x, at.y - 30);
      this.cameraReady = true;
    } else {
      const mid = cam.midPoint;
      const ease = 1 - Math.exp(-delta / 110);
      cam.centerOn(mid.x + (at.x - mid.x) * ease, mid.y + (at.y - 30 - mid.y) * ease);
    }
    const zoneName = zoneAt(client.map!, me.pos)?.name ?? 'The Wilds';
    const shown = useGame.getState();
    if (shown.hp !== me.hp || shown.maxHp !== me.maxHp || shown.zoneName !== zoneName) useGame.setState({ hp: me.hp, maxHp: me.maxHp, zoneName });
  }
}
