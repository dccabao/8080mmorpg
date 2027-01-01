import { z } from 'zod';

/** Content ids are kebab-case strings. They are saved in player profiles, so never rename one. */
export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const RARITIES = ['common', 'rare', 'epic', 'mythic'] as const;
export const Rarity = z.enum(RARITIES);
export type Rarity = z.infer<typeof Rarity>;

export const Element = z.enum(['neutral', 'fire', 'water', 'wind', 'earth', 'holy', 'shadow']);
export type Element = z.infer<typeof Element>;

export const Race = z.enum(['beast', 'plant', 'insect', 'undead', 'demon', 'humanoid', 'spirit']);
export type Race = z.infer<typeof Race>;

export const Size = z.enum(['small', 'medium', 'large']);
export type Size = z.infer<typeof Size>;

export const DamageKind = z.enum(['physical', 'magic']);

/** Value at skill rank r = base + perRank * (r - 1). */
export const Scaled = z.object({ base: z.number(), perRank: z.number().default(0) });
export type Scaled = z.infer<typeof Scaled>;

/** World position in tiles on a flat plane. Isometric projection happens only in src/game. */
export const Vec2 = z.object({ x: z.number(), y: z.number() });
export type Vec2 = z.infer<typeof Vec2>;

export const Rect = z.object({
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  w: z.number().positive(),
  h: z.number().positive(),
});
