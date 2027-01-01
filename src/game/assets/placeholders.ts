import type * as Phaser from 'phaser';
import { CONTENT } from '../../content';
import { tileNoise } from '../../sim/rng';
import { TILE_H, TILE_W } from '../iso';
import type { ArtInfo } from './manifest';

/** Storybook-style stand-ins painted in code. Each one gives way to a file listed in the manifest. */
type Ctx = CanvasRenderingContext2D;
type Painter = { w: number; h: number; anchor: [number, number]; scale: number; paint: (c: Ctx) => void };

const OUTLINE = '#3a3128';

function blob(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, line = OUTLINE, width = 4): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = line;
    c.stroke();
  }
}
function shape(c: Ctx, points: number[], fill: string, width = 4): void {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (width) {
    c.lineJoin = 'round';
    c.lineWidth = width;
    c.strokeStyle = OUTLINE;
    c.stroke();
  }
}
function line(c: Ctx, points: number[], color: string, width: number): void {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// ---- ground ----

export const TILE_VARIANTS = 4;
interface Ground {
  base: string;
  dab: string[];
  flowers: string[];
}
const GROUND: Record<string, Ground> = {
  camp: { base: '#cdb583', dab: ['#c2a873', '#d9c595', '#b79c69'], flowers: [] },
  dewgrass: { base: '#8fbf62', dab: ['#82b457', '#a0cc70', '#77a94f'], flowers: ['#fff3c4', '#f6a7b8'] },
  'windmill-rise': { base: '#c3c46a', dab: ['#b7b75d', '#d2d27d', '#a8aa53'], flowers: ['#f4d35e', '#e98a5b'] },
  gloomwood: { base: '#5c8a68', dab: ['#527e5f', '#6a9a75', '#477053'], flowers: ['#a58fd0'] },
  'old-barrows': { base: '#93998a', dab: ['#868c7e', '#a3a998', '#787f72'], flowers: ['#cfd8c8'] },
  'elder-glade': { base: '#6fb89a', dab: ['#63aa8d', '#84c9ab', '#579a7f'], flowers: ['#ffe9a8', '#d6f5ff'] },
  wilds: { base: '#7aa85c', dab: ['#6f9c52', '#8ab66a', '#64904a'], flowers: ['#f2f0d0'] },
};
export const groundKey = (zoneId: string | undefined, variant: number) => `ground-${zoneId && GROUND[zoneId] ? zoneId : 'wilds'}-${variant}`;

/** Slightly larger than a tile, so neighbours overlap and no seams show. */
const BLEED = 2;
function paintGround(ground: Ground, seed: number): Painter {
  const w = TILE_W + BLEED * 2;
  const h = TILE_H + BLEED * 2;
  return {
    w, h, anchor: [0.5, 0.5], scale: 1,
    paint: (c) => {
      c.beginPath();
      c.moveTo(w / 2, 0);
      c.lineTo(w, h / 2);
      c.lineTo(w / 2, h);
      c.lineTo(0, h / 2);
      c.closePath();
      c.clip();
      c.fillStyle = ground.base;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const r = (salt: number) => tileNoise(i, seed, salt);
        c.globalAlpha = 0.5;
        blob(c, r(1) * w, r(2) * h, 8 + r(3) * 16, 3 + r(4) * 5, ground.dab[i % ground.dab.length]!, '', 0);
      }
      c.globalAlpha = 1;
      if (ground.flowers.length)
        for (let i = 0; i < 4 + seed; i++) {
          const x = w * (0.3 + tileNoise(i, seed, 7) * 0.4);
          const y = h * (0.3 + tileNoise(i, seed, 8) * 0.4);
          if (seed === 0 || i > 2) line(c, [x - 3, y - 5, x, y, x + 3, y - 6], ground.dab[2]!, 1.5);
          else blob(c, x, y, 2.4, 1.8, ground.flowers[i % ground.flowers.length]!, '', 0);
        }
    },
  };
}

// ---- scenery and landmarks ----

const SCENERY: Record<string, Painter> = {
  'prop-tree': {
    w: 220, h: 300, anchor: [0.5, 0.95], scale: 0.62,
    paint: (c) => {
      shape(c, [96, 284, 102, 190, 120, 190, 128, 284], '#8a6445');
      blob(c, 110, 130, 92, 78, '#4f8450');
      blob(c, 74, 112, 52, 46, '#5f9a5a', '', 0);
      blob(c, 138, 84, 56, 48, '#73ad64', '', 0);
      blob(c, 118, 64, 30, 20, '#92c678', '', 0);
    },
  },
  'prop-rock': {
    w: 130, h: 100, anchor: [0.5, 0.82], scale: 0.6,
    paint: (c) => {
      shape(c, [10, 84, 22, 42, 58, 14, 96, 28, 120, 82, 66, 94], '#8d9188');
      shape(c, [22, 42, 58, 14, 96, 28, 62, 46], '#b4b8ab', 0);
      line(c, [20, 78, 34, 86, 50, 82], '#6f9c52', 7);
    },
  },
  'landmark-merchant': {
    w: 260, h: 250, anchor: [0.5, 0.9], scale: 0.7,
    paint: (c) => {
      shape(c, [34, 226, 34, 110, 226, 110, 226, 226], '#a87d52');
      shape(c, [14, 116, 50, 44, 210, 44, 246, 116], '#c4523d');
      for (const x of [62, 134]) shape(c, [x - 8, 116, x + 12, 44, x + 44, 44, x + 34, 116], '#f4e4bd', 0);
      shape(c, [26, 176, 234, 176, 234, 200, 26, 200], '#d8b07a');
      blob(c, 80, 164, 14, 14, '#dd6b55');
      blob(c, 112, 164, 14, 14, '#e6b04a');
      blob(c, 180, 158, 18, 20, '#6f9ec4');
    },
  },
  'landmark-gachaAltar': {
    w: 220, h: 270, anchor: [0.5, 0.9], scale: 0.7,
    paint: (c) => {
      const glow = c.createRadialGradient(110, 90, 8, 110, 90, 90);
      glow.addColorStop(0, 'rgba(255,236,160,0.9)');
      glow.addColorStop(1, 'rgba(255,236,160,0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, 220, 190);
      shape(c, [30, 244, 46, 196, 174, 196, 190, 244], '#8f8a9b');
      shape(c, [70, 196, 80, 142, 140, 142, 150, 196], '#aaa5b8');
      shape(c, [110, 30, 140, 86, 110, 142, 80, 86], '#9f7fe0');
      shape(c, [110, 30, 122, 86, 110, 142, 80, 86], '#cdb6ff', 0);
    },
  },
  'landmark-partyBoard': {
    w: 200, h: 200, anchor: [0.5, 0.92], scale: 0.65,
    paint: (c) => {
      for (const x of [40, 148]) shape(c, [x, 186, x, 40, x + 14, 40, x + 14, 186], '#7c5a3c');
      shape(c, [22, 120, 22, 42, 180, 42, 180, 120], '#b98b5b');
      shape(c, [36, 104, 40, 54, 84, 56, 80, 106], '#f7efd9', 2);
      shape(c, [98, 100, 96, 56, 160, 54, 164, 104], '#fdf7e6', 2);
    },
  },
  'landmark-jobMaster': {
    w: 200, h: 250, anchor: [0.5, 0.92], scale: 0.65,
    paint: (c) => {
      shape(c, [52, 232, 74, 120, 126, 120, 148, 232], '#4c5f8f');
      blob(c, 100, 84, 40, 38, '#f2d3b0');
      shape(c, [50, 68, 100, 4, 150, 68], '#3b4b78');
      shape(c, [76, 92, 124, 92, 100, 160], '#f4f1ea');
      line(c, [164, 236, 160, 60], '#8a6445', 9);
      blob(c, 160, 50, 14, 14, '#7fd1c7');
    },
  },
  'mob-training-dummy': {
    w: 160, h: 200, anchor: [0.5, 0.94], scale: 0.6,
    paint: (c) => {
      line(c, [80, 188, 80, 60], '#7c5a3c', 14);
      line(c, [24, 96, 136, 96], '#8a6445', 13);
      blob(c, 80, 118, 32, 42, '#e0bd6c');
      blob(c, 80, 52, 30, 28, '#ecd08a');
      line(c, [50, 110, 110, 128], '#a8834a', 5);
      line(c, [50, 128, 110, 110], '#a8834a', 5);
      for (const x of [68, 92]) line(c, [x - 5, 46, x + 5, 56], OUTLINE, 4);
      blob(c, 80, 118, 9, 11, '#c4523d', '', 0);
    },
  },
};

// ---- people ----

const LOOKS: Record<string, { coat: string; trim: string; hair: string; weapon: (c: Ctx) => void }> = {
  swordsman: {
    coat: '#b8483a', trim: '#e6c36a', hair: '#6b4630',
    weapon: (c) => {
      shape(c, [150, 130, 176, 56, 186, 60, 164, 136], '#dfe6ea', 3);
      line(c, [142, 126, 172, 138], '#e0a93b', 7);
    },
  },
  mage: {
    coat: '#5564b8', trim: '#a8d8f0', hair: '#e7d9f2',
    weapon: (c) => {
      line(c, [150, 196, 164, 62], '#8a6445', 8);
      blob(c, 166, 52, 15, 15, '#7fd1e8', OUTLINE, 3);
    },
  },
  archer: {
    coat: '#4f8a50', trim: '#f0dfa0', hair: '#d9913f',
    weapon: (c) => {
      c.beginPath();
      c.arc(136, 130, 48, -1.2, 1.2);
      c.lineWidth = 8;
      c.strokeStyle = '#8a5a34';
      c.stroke();
      line(c, [153, 85, 153, 175], '#f7efd9', 2);
    },
  },
  acolyte: {
    coat: '#f1ead8', trim: '#d9a441', hair: '#4a3f5c',
    weapon: (c) => {
      line(c, [144, 158, 168, 88], '#8a6445', 8);
      blob(c, 171, 78, 18, 18, '#e0b64a', OUTLINE, 3);
    },
  },
};

function paintPerson(classId: string): Painter {
  const look = LOOKS[classId] ?? LOOKS.swordsman!;
  return {
    w: 200, h: 230, anchor: [0.46, 0.94], scale: 0.52,
    paint: (c) => {
      for (const x of [76, 108]) blob(c, x, 206, 15, 11, '#6b4e36');
      shape(c, [62, 200, 72, 126, 112, 126, 124, 200], look.coat);
      line(c, [66, 194, 120, 194], look.trim, 6);
      blob(c, 92, 78, 50, 48, look.hair);
      blob(c, 97, 88, 39, 34, '#f6d9ba', OUTLINE, 0);
      shape(c, [46, 82, 62, 36, 110, 32, 140, 74, 112, 62, 88, 74, 72, 62], look.hair, 0);
      for (const x of [88, 118]) blob(c, x, 94, 5, 8, OUTLINE, '', 0);
      for (const x of [74, 128]) blob(c, x, 106, 7, 4, '#f0a898', '', 0);
      line(c, [99, 111, 107, 111], OUTLINE, 3);
      look.weapon(c);
      blob(c, 138, 150, 11, 11, '#f6d9ba', OUTLINE, 3);
    },
  };
}

/** Any monster without its own drawing yet. The colour comes from its name. */
function paintMonster(id: string): Painter {
  const hue = Math.floor(tileNoise(id.length, id.charCodeAt(0), id.charCodeAt(id.length - 1)) * 360);
  return {
    w: 140, h: 130, anchor: [0.5, 0.93], scale: 0.6,
    paint: (c) => {
      blob(c, 70, 72, 54, 48, `hsl(${hue} 45% 62%)`);
      blob(c, 56, 52, 24, 14, `hsl(${hue} 55% 76%)`, '', 0);
      for (const x of [54, 88]) blob(c, x, 74, 6, 9, OUTLINE, '', 0);
    },
  };
}

/** Draws every key that the manifest did not supply, and returns how each picture should be placed. */
export function addPlaceholders(textures: Phaser.Textures.TextureManager, art: Map<string, ArtInfo>): void {
  const painters = new Map<string, Painter>(Object.entries(SCENERY));
  for (const [zoneId, ground] of Object.entries(GROUND)) for (let v = 0; v < TILE_VARIANTS; v++) painters.set(groundKey(zoneId, v), paintGround(ground, v));
  for (const cls of CONTENT.classes.values()) painters.set(cls.spriteKey, paintPerson(cls.id));
  for (const mob of CONTENT.monsters.values()) if (!painters.has(mob.spriteKey)) painters.set(mob.spriteKey, paintMonster(mob.id));
  for (const [key, p] of painters) {
    if (textures.exists(key)) continue;
    const texture = textures.createCanvas(key, p.w, p.h);
    if (!texture) continue;
    p.paint(texture.getContext());
    texture.refresh();
    art.set(key, { anchor: p.anchor, scale: p.scale, anims: {} });
  }
}
