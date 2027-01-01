import * as Phaser from 'phaser';
import { CONTENT } from '../../content';
import type { EntityState } from '../../content/schema';
import type { ArtInfo } from '../assets/manifest';
import { depthOf, toScreen } from '../iso';

const BAR_W = 54;
const LABEL_STYLE = { fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', fontStyle: '600', color: '#fffaf0', stroke: '#2c2a22', strokeThickness: 4 };

/** One player or monster on screen. Draws what it is told and decides nothing. */
export class EntityView {
  readonly root: Phaser.GameObjects.Container;
  readonly height: number;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly ring: Phaser.GameObjects.Ellipse;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly barBack: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private readonly key: string;
  private readonly art: ArtInfo;
  private attackAt = -1;
  private anim: EntityState['anim'] = 'idle';

  constructor(scene: Phaser.Scene, state: EntityState, art: Map<string, ArtInfo>, isMe: boolean) {
    const def = state.kind === 'player' ? CONTENT.classes.get(state.defId) : CONTENT.monsters.get(state.defId);
    this.key = def?.spriteKey ?? 'mob-training-dummy';
    this.art = art.get(this.key) ?? { anchor: [0.5, 1], scale: 1, anims: {} };
    const shadow = scene.add.ellipse(0, 0, 52, 24, 0x1d2b24, 0.28);
    this.ring = scene.add.ellipse(0, 0, 62, 30).setStrokeStyle(3, isMe ? 0xffe08a : 0xff7a5c, 0.95).setVisible(isMe);
    this.sprite = scene.add.sprite(0, 0, this.key).setOrigin(...this.art.anchor).setScale(this.art.scale);
    this.height = this.sprite.displayHeight * this.art.anchor[1];
    const top = -this.height - 8;
    this.barBack = scene.add.rectangle(0, top, BAR_W + 4, 9, 0x2c2a22, 0.85);
    this.bar = scene.add.rectangle(-BAR_W / 2, top, BAR_W, 5, state.kind === 'player' ? 0x86c75a : 0xe0674b).setOrigin(0, 0.5);
    this.label = scene.add.text(0, top - 8, state.kind === 'player' ? '' : (def?.name ?? ''), LABEL_STYLE).setOrigin(0.5, 1).setResolution(2);
    this.root = scene.add.container(0, 0, [shadow, this.ring, this.sprite, this.barBack, this.bar, this.label]);
  }

  setName(name: string): void {
    if (this.label.text !== name) this.label.setText(name);
  }

  setTargeted(on: boolean): void {
    this.ring.setVisible(on);
  }

  /** True when a click at this world point should pick this entity. */
  contains(x: number, y: number): boolean {
    return Math.abs(x - this.root.x) < 34 && y < this.root.y + 16 && y > this.root.y - this.height - 6;
  }

  update(state: EntityState, now: number, deltaMs: number): void {
    const at = toScreen(state.pos);
    this.root.setPosition(at.x, at.y).setDepth(depthOf(state.pos));
    const ratio = state.maxHp ? state.hp / state.maxHp : 0;
    this.bar.width = BAR_W * Math.max(0, Math.min(1, ratio));
    const showBar = state.kind === 'player' || ratio < 1;
    this.bar.setVisible(showBar);
    this.barBack.setVisible(showBar);
    // Facing is a tile-plane angle. Only its left or right part on screen matters for a flat sprite.
    const screenX = Math.cos(state.facing) - Math.sin(state.facing);
    if (state.kind === 'player' && Math.abs(screenX) > 0.1) this.sprite.setFlipX(screenX < 0);
    if (this.sprite.flipX) this.sprite.setOrigin(1 - this.art.anchor[0], this.art.anchor[1]);
    else this.sprite.setOrigin(...this.art.anchor);
    if (state.anim !== this.anim) this.changeAnim(state.anim, now);
    if (Object.keys(this.art.anims).length === 0) this.movePuppet(now, deltaMs);
  }

  /** A swing started. Repeats even while the state stays "attack", which fast weapons do. */
  swing(now: number): void {
    this.attackAt = now;
  }

  /** A small squash when something lands on it. */
  flinch(): void {
    this.sprite.setScale(this.art.scale * 1.1, this.art.scale * 0.92);
  }

  destroy(): void {
    this.root.destroy();
  }

  private changeAnim(anim: EntityState['anim'], now: number): void {
    this.anim = anim;
    if (anim === 'attack' && now - this.attackAt > 200) this.attackAt = now;
    const key = `${this.key}:${anim}`;
    if (this.art.anims[anim]) this.sprite.play(key, true);
  }

  /** Placeholder art has one picture, so movement is faked with a hop, a lean and a lunge. */
  private movePuppet(now: number, deltaMs: number): void {
    const ease = Math.min(1, deltaMs / 90);
    const s = this.art.scale;
    this.sprite.setScale(this.sprite.scaleX + (s - this.sprite.scaleX) * ease, this.sprite.scaleY + (s - this.sprite.scaleY) * ease);
    const side = this.sprite.flipX ? -1 : 1;
    const swing = (now - this.attackAt) / 220;
    if (this.attackAt >= 0 && swing < 1) {
      const push = Math.sin(swing * Math.PI);
      this.sprite.setPosition(push * 12 * side, 0).setRotation(push * 0.22 * side);
    } else if (this.anim === 'move') {
      this.sprite.setPosition(0, -Math.abs(Math.sin(now / 95)) * 7).setRotation(Math.sin(now / 95) * 0.05);
    } else this.sprite.setPosition(0, 0).setRotation(0);
  }
}
