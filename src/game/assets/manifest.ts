import { z } from 'zod';

/**
 * public/assets/manifest.json maps art keys to files. Any key that is missing is drawn as a placeholder,
 * so real art can arrive one picture at a time. Example entry:
 *   "cls-mage": { "file": "sprites/mage.png", "anchor": [0.5, 0.95], "scale": 0.5 }
 */
export const ArtEntry = z.object({
  file: z.string(),
  /** The point of the picture that stands on the ground, as fractions of its size. */
  anchor: z.tuple([z.number(), z.number()]).default([0.5, 1]),
  scale: z.number().positive().default(1),
  /** For a sheet of equal frames. Animation names match EntityState.anim. */
  frame: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }).optional(),
  anims: z
    .record(z.string(), z.object({ frames: z.array(z.number().int().nonnegative()).min(1), fps: z.number().positive(), loop: z.boolean().default(true) }))
    .default({}),
});
export type ArtEntry = z.infer<typeof ArtEntry>;
export const ArtManifest = z.object({ images: z.record(z.string(), ArtEntry) });

export type ArtInfo = Pick<ArtEntry, 'anchor' | 'scale' | 'anims'>;
