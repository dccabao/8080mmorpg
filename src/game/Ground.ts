import * as Phaser from 'phaser';
import type { MapDef } from '../content/schema';
import { propAt, zoneAt } from '../sim/scenery';
import { tileNoise } from '../sim/rng';
import type { ArtInfo } from './assets/manifest';
import { TILE_VARIANTS, groundKey } from './assets/placeholders';
import { TILE_H, TILE_W, depthOf, toScreen, toTile } from './iso';

/** Draws only the tiles and scenery near the camera, reusing the same pictures as it moves. */
export class Ground {
  private readonly tiles = new Map<number, Phaser.GameObjects.Image>();
  private readonly props = new Map<number, Phaser.GameObjects.Image>();
  private readonly spareTiles: Phaser.GameObjects.Image[] = [];
  private readonly spareProps: Phaser.GameObjects.Image[] = [];
  private seen = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: MapDef,
    private readonly art: Map<string, ArtInfo>,
  ) {
    for (const l of map.landmarks) this.place(scene.add.image(0, 0, `landmark-${l.kind}`), `landmark-${l.kind}`, l.at);
  }

  update(view: Phaser.Geom.Rectangle): void {
    // Tall trees just below the screen still show, so look a little further down.
    const left = view.x - TILE_W;
    const right = view.right + TILE_W;
    const top = view.y - TILE_H;
    const bottom = view.bottom + TILE_H * 4;
    const seen = [left / TILE_W, right / TILE_W, top / TILE_H, bottom / TILE_H].map(Math.floor).join();
    if (seen === this.seen) return;
    this.seen = seen;

    const wanted = new Set<number>();
    const corners = [toTile({ x: left, y: top }), toTile({ x: right, y: top }), toTile({ x: left, y: bottom }), toTile({ x: right, y: bottom })];
    const { w, h } = this.map.size;
    const x0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.x))));
    const x1 = Math.min(w - 1, Math.ceil(Math.max(...corners.map((c) => c.x))));
    const y0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c.y))));
    const y1 = Math.min(h - 1, Math.ceil(Math.max(...corners.map((c) => c.y))));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const at = toScreen({ x: x + 0.5, y: y + 0.5 });
        if (at.x >= left && at.x <= right && at.y >= top && at.y <= bottom) wanted.add(y * w + x);
      }
    for (const [pool, spare] of [[this.tiles, this.spareTiles], [this.props, this.spareProps]] as const)
      for (const [id, image] of pool)
        if (!wanted.has(id)) {
          pool.delete(id);
          spare.push(image.setVisible(false));
        }
    for (const id of wanted) if (!this.tiles.has(id)) this.fill(id, id % w, Math.floor(id / w));
  }

  private fill(id: number, x: number, y: number): void {
    const centre = { x: x + 0.5, y: y + 0.5 };
    const at = toScreen(centre);
    const key = groundKey(zoneAt(this.map, centre)?.id, Math.floor(tileNoise(x, y, 3) * TILE_VARIANTS));
    const tile = this.take(this.spareTiles, key).setPosition(at.x, at.y).setDepth(-1);
    this.tiles.set(id, tile);
    const prop = propAt(this.map, x, y);
    if (prop) this.props.set(id, this.place(this.take(this.spareProps, `prop-${prop}`), `prop-${prop}`, centre, 0.85 + tileNoise(x, y, 5) * 0.35));
  }

  private take(spare: Phaser.GameObjects.Image[], key: string): Phaser.GameObjects.Image {
    const image = spare.pop();
    return image ? image.setTexture(key).setVisible(true) : this.scene.add.image(0, 0, key);
  }

  private place(image: Phaser.GameObjects.Image, key: string, pos: { x: number; y: number }, size = 1): Phaser.GameObjects.Image {
    const at = toScreen(pos);
    const info = this.art.get(key);
    return image
      .setOrigin(...(info?.anchor ?? [0.5, 1]))
      .setScale((info?.scale ?? 1) * size)
      .setPosition(at.x, at.y)
      .setDepth(depthOf(pos));
  }
}
