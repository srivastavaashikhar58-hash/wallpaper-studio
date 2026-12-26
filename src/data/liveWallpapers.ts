import type { LiveVideoVariant, LiveWallpaper } from '../types/liveWallpaper';
import { withBase } from '../utils/assetUrl';
import liveManifestData from './liveManifest.json';

interface LiveManifestEntry {
  posterPath: string;
  variants: LiveVideoVariant[];
}

const MANIFEST = liveManifestData as Record<string, LiveManifestEntry>;

const USAGE_RIGHTS =
  'Original procedural looping video generated for Wallpaper Studio. Free for personal desktop and mobile wallpaper use.';

const LIVE_METADATA: Omit<
  LiveWallpaper,
  'posterPath' | 'variants' | 'usageRights'
>[] = [
  {
    id: 'midnight-rain',
    title: 'Midnight Rain',
    creator: 'Wallpaper Studio Lab',
    category: 'Cyberpunk',
    tags: ['rain', 'cyberpunk', 'cyan', 'night', 'loop', 'animated'],
    description:
      'Seamless wrapping rain streaks drift across an atmospheric dark glass chamber illuminated by a vertical cyan light slit and wet floor shimmer.',
    alt: 'Animated dark architectural scene with falling rain streaks and a vertical cyan light reflection',
    aspectValue: 16 / 9,
    dominantColor: '#060c14',
    palette: ['#05080f', '#0d2633', '#278294', '#9ce6f2'],
    dateAdded: '2026-12-26',
    durationSec: 6.0,
    fps: 24,
  },
  {
    id: 'obsidian-rotation',
    title: 'Obsidian Rotation',
    creator: 'Wallpaper Studio Lab',
    category: '3D Art',
    tags: ['3d', 'torus', 'obsidian', 'rotation', 'monochrome', 'oled', 'loop'],
    description:
      'A ray-marched matte obsidian torus performs a seamless 360° rotation against pure black while soft studio highlights glide across its surface.',
    alt: 'Animated matte black 3D torus rotating smoothly in pure black darkness with silver rim highlights',
    aspectValue: 16 / 9,
    dominantColor: '#060606',
    palette: ['#000000', '#161618', '#56565a', '#e0e0e4'],
    dateAdded: '2026-12-26',
    durationSec: 6.0,
    fps: 24,
  },
  {
    id: 'lunar-drift',
    title: 'Lunar Drift',
    creator: 'Wallpaper Studio Lab',
    category: 'Space',
    tags: ['moon', 'eclipse', 'stars', 'space', 'orbit', 'corona', 'loop'],
    description:
      'An obsidian eclipse disc floats gently through a breathing starfield while a cool silver-slate corona wave orbits its horizon.',
    alt: 'Animated dark eclipse sphere drifting among subtly twinkling stars with a moving corona glow',
    aspectValue: 16 / 9,
    dominantColor: '#070910',
    palette: ['#05070c', '#1c2433', '#4f607a', '#cad6e8'],
    dateAdded: '2026-12-26',
    durationSec: 6.0,
    fps: 24,
  },
  {
    id: 'carbon-flow',
    title: 'Carbon Flow',
    creator: 'Wallpaper Studio Lab',
    category: 'Dark',
    tags: ['oled', 'dark', 'black', 'waves', 'minimal', 'carbon', 'loop'],
    description:
      'Low-luminance undulating carbon pleats glide smoothly over true OLED black with restrained silver ridge highlights.',
    alt: 'Animated dark OLED waves of matte carbon pleats flowing across a black background',
    aspectValue: 16 / 9,
    dominantColor: '#050505',
    palette: ['#000000', '#0e0e10', '#2b2b30', '#7e7e86'],
    dateAdded: '2026-12-26',
    durationSec: 6.0,
    fps: 24,
  },
  {
    id: 'aurora-horizon',
    title: 'Aurora Horizon',
    creator: 'Wallpaper Studio Lab',
    category: 'Nature',
    tags: ['aurora', 'nature', 'mountains', 'lake', 'night', 'northern lights', 'loop'],
    description:
      'Translucent emerald and ice-blue aurora ribbons ripple silently above dark alpine silhouettes mirrored in a calm glacial lake.',
    alt: 'Animated emerald and blue aurora borealis undulating over dark mountains and calm water',
    aspectValue: 16 / 9,
    dominantColor: '#060c14',
    palette: ['#060a12', '#103338', '#228a6b', '#7be0c3'],
    dateAdded: '2026-12-26',
    durationSec: 6.0,
    fps: 24,
  },
];

export const LIVE_WALLPAPERS: LiveWallpaper[] = LIVE_METADATA.map((meta) => {
  const entry = MANIFEST[meta.id];
  if (!entry) {
    throw new Error(`Missing live manifest entry for "${meta.id}"`);
  }
  return {
    ...meta,
    usageRights: USAGE_RIGHTS,
    posterPath: withBase(entry.posterPath),
    variants: entry.variants.map((v) => ({
      ...v,
      filePath: withBase(v.filePath),
      posterPath: withBase(v.posterPath),
    })),
  };
});

export const LIVE_CATEGORIES: string[] = [
  'All',
  ...Array.from(new Set(LIVE_WALLPAPERS.map((item) => item.category))),
];
