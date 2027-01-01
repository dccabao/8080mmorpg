import * as Phaser from 'phaser';
import { ArtManifest, type ArtInfo } from '../assets/manifest';
import { addPlaceholders } from '../assets/placeholders';

const ROOT = 'assets/';

/** Loads the art that exists, paints stand-ins for the rest, then starts the world. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.json('manifest', `${ROOT}manifest.json`);
  }

  create(): void {
    const parsed = ArtManifest.safeParse(this.cache.json.get('manifest'));
    if (!parsed.success) console.warn('assets/manifest.json has a mistake in it, so placeholders are used.', parsed.error);
    const images = parsed.data?.images ?? {};
    const art = new Map<string, ArtInfo>();
    for (const [key, entry] of Object.entries(images)) {
      if (this.textures.exists(key)) continue;
      if (entry.frame) this.load.spritesheet(key, ROOT + entry.file, { frameWidth: entry.frame.width, frameHeight: entry.frame.height });
      else this.load.image(key, ROOT + entry.file);
    }
    this.load.once('complete', () => {
      for (const [key, entry] of Object.entries(images)) {
        if (!this.textures.exists(key)) continue; // the file was missing, so a placeholder takes over
        art.set(key, entry);
        for (const [name, anim] of Object.entries(entry.anims))
          this.anims.create({ key: `${key}:${name}`, frames: this.anims.generateFrameNumbers(key, { frames: anim.frames }), frameRate: anim.fps, repeat: anim.loop ? -1 : 0 });
      }
      addPlaceholders(this.textures, art);
      this.scene.start('world', { art });
    });
    this.load.start();
  }
}
