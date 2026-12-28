import {
  DEVICE_FORMATS,
  type ArtworkSourceType,
  type DeviceFormatKey,
  type FilterCategory,
  type Wallpaper,
  type WallpaperVariant,
} from '../types/wallpaper';
import { withBase } from '../utils/assetUrl';
import manifestData from './generatedManifest.json';

interface ManifestEntry {
  sourceWidth: number;
  sourceHeight: number;
  thumbnailPath: string;
  thumbnailWidth: number;
  thumbnailHeight: number;
  formats: Partial<Record<DeviceFormatKey, WallpaperVariant[]>>;
}

const MANIFEST = manifestData as Record<string, ManifestEntry>;

const CATEGORY_ORDER: Wallpaper['category'][] = [
  'Anime',
  'Crossover',
  'Cinematic',
  'Original Characters',
  'Marvel',
  'Nature',
  'Space',
  'Architecture',
  'Abstract',
  'Minimal',
  'Digital Art',
  '3D Art',
  'Landscapes',
  'Cyberpunk',
  'Dark',
  'Gradient',
  'Texture',
  'Live Wallpapers',
];

type ArtworkMetadata = Omit<
  Wallpaper,
  | 'thumbnailPath'
  | 'thumbnailWidth'
  | 'thumbnailHeight'
  | 'sourceWidth'
  | 'sourceHeight'
  | 'previewFallbackPath'
  | 'variantsByFormat'
  | 'availableFormats'
  | 'missingFormatReason'
  | 'mediaType'
  | 'sourceType'
  | 'usageRights'
  | 'dateAdded'
> & {
  dateAdded: string;
  sourceType: ArtworkSourceType;
  usageRights?: string;
  mediaType?: Wallpaper['mediaType'];
  missingFormatReason?: Partial<Record<DeviceFormatKey, string>>;
};

const PROCEDURAL_RIGHTS =
  'Original procedural artwork rendered for Wallpaper Studio. Free for personal desktop and mobile wallpaper use.';
const AI_RIGHTS =
  'AI-generated artwork curated for Wallpaper Studio. Included for personal wallpaper use and portfolio demonstration.';

function defaultMissingReason(
  orientation: Wallpaper['orientation'],
  formatKey: DeviceFormatKey
): string {
  if (
    orientation === 'portrait' &&
    (formatKey === 'tablet-landscape-4-3' ||
      formatKey === 'desktop-16-9' ||
      formatKey === 'ultrawide-21-9')
  ) {
    return 'Portrait master — requires native landscape artwork to preserve composition.';
  }
  if (
    orientation === 'landscape' &&
    (formatKey === 'phone-9-195' ||
      formatKey === 'phone-9-16' ||
      formatKey === 'tablet-portrait-3-4')
  ) {
    return 'Landscape master — requires native portrait artwork to preserve composition.';
  }
  if (orientation === 'landscape' && formatKey === 'ultrawide-21-9') {
    return 'Source resolution is too narrow for an ultrawide crop — native 21:9 asset pending.';
  }
  if (
    orientation === 'square' &&
    (formatKey === 'desktop-16-9' ||
      formatKey === 'ultrawide-21-9' ||
      formatKey === 'phone-9-195')
  ) {
    return 'Square master — extreme crop would lose key framing and resolution.';
  }
  return 'No native or sufficiently high-resolution variant available yet.';
}

function hydrateArtwork(meta: ArtworkMetadata): Wallpaper {
  const entry = MANIFEST[meta.id];
  if (!entry) {
    throw new Error(`Missing verified manifest entry for artwork "${meta.id}"`);
  }

  const availableFormats = DEVICE_FORMATS.map((f) => f.key).filter(
    (key) => (entry.formats[key]?.length ?? 0) > 0
  );

  const missingFormatReason: Partial<Record<DeviceFormatKey, string>> = {};
  for (const fmt of DEVICE_FORMATS) {
    if (!availableFormats.includes(fmt.key)) {
      missingFormatReason[fmt.key] =
        meta.missingFormatReason?.[fmt.key] ??
        defaultMissingReason(meta.orientation, fmt.key);
    }
  }

  const variantsByFormat: Partial<Record<DeviceFormatKey, WallpaperVariant[]>> = {};
  for (const key of availableFormats) {
    variantsByFormat[key] = (entry.formats[key] ?? []).map((variant) => ({
      ...variant,
      filePath: withBase(variant.filePath),
    }));
  }

  const thumbnailPath = withBase(entry.thumbnailPath);
  const firstFormat = availableFormats[0];
  const fallbackPath =
    (firstFormat && variantsByFormat[firstFormat]?.[0]?.filePath) ||
    thumbnailPath;

  return {
    ...meta,
    mediaType: meta.mediaType ?? 'static',
    rightsCategory: meta.rightsCategory ?? 'original',
    publicationStatus: meta.publicationStatus ?? 'published',
    usageRights:
      meta.usageRights ??
      (meta.sourceType === 'procedural' ? PROCEDURAL_RIGHTS : AI_RIGHTS),
    thumbnailPath,
    thumbnailWidth: entry.thumbnailWidth,
    thumbnailHeight: entry.thumbnailHeight,
    sourceWidth: entry.sourceWidth,
    sourceHeight: entry.sourceHeight,
    previewFallbackPath: fallbackPath,
    variantsByFormat,
    availableFormats,
    missingFormatReason,
  };
}

/**
 * Structured catalog hydrated with verified on-disk files from `generatedManifest.json`.
 * Adding a new artwork only requires an entry here and its verified assets in `public/wallpapers/`.
 */
const ARTWORK_METADATA: ArtworkMetadata[] = [
  {
    id: 'arch-brutalist-skylight',
    title: 'Concrete Solstice',
    creator: 'Studio Kōen',
    category: 'Architecture',
    tags: ['brutalist', 'concrete', 'light', 'atrium', 'minimal', 'warm'],
    description:
      'A single diagonal shaft of late-afternoon sun slices across raw curved concrete walls inside a quiet brutalist atrium.',
    alt: 'Curved raw brutalist concrete atrium illuminated by a diagonal shaft of warm golden sunlight',
    aspectRatio: '2:3',
    aspectValue: 832 / 1248,
    dominantColor: '#111111',
    palette: ['#181716', '#4a4741', '#8e7c62', '#d7be92'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-25',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated fine-art architectural generation (portrait master)' },
  },
  {
    id: 'space-eclipse-horizon',
    title: 'Orbital Corona',
    creator: 'Meridian Lab',
    category: 'Space',
    tags: ['eclipse', 'solar', 'orbit', 'dark', 'oled', 'corona'],
    description:
      'A total solar eclipse emerging above a curved obsidian horizon, revealing a delicate silver-white corona against velvet darkness.',
    alt: 'Minimalist total solar eclipse rising behind a dark curved planet horizon in pitch-black space',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#080808',
    palette: ['#050507', '#262320', '#7e766b', '#e8e2d5'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-25',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated deep-space generation (16:9 master)' },
  },
  {
    id: 'nature-misty-fjord',
    title: 'Still Fjord',
    creator: 'Nordic Archive',
    category: 'Nature',
    tags: ['fjord', 'norway', 'mist', 'water', 'blue hour', 'cliffs'],
    description:
      'Mirror-calm slate water reflects sheer basalt cliffs draped in low drifting silver mist during a hushed Nordic blue hour.',
    alt: 'Moody Norwegian fjord at blue hour with sheer dark cliffs, low mist, and calm water reflections',
    aspectRatio: '3:4',
    aspectValue: 864 / 1152,
    dominantColor: '#0d0d0d',
    palette: ['#0f161d', '#2b3947', '#556778', '#98a6b5'],
    orientation: 'portrait',
    dateAdded: '2026-12-24',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated landscape generation (3:4 master)' },
  },
  {
    id: 'abstract-liquid-glass',
    title: 'Refracted Ribbon',
    creator: 'Atelier Form',
    category: 'Abstract',
    tags: ['glass', 'frosted', 'macro', 'caustics', '3d', 'sculpture'],
    description:
      'Frosted architectural glass loops bend cool silver and smoked ivory caustics across a matte dark studio floor.',
    alt: 'Curved frosted glass ribbons casting soft optical caustics on a deep dark studio backdrop',
    aspectRatio: '1:1',
    aspectValue: 1,
    dominantColor: '#101010',
    palette: ['#0b0c0e', '#404347', '#8f9397', '#d8d5ce'],
    orientation: 'square',
    dateAdded: '2026-12-24',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated optical abstract generation (1:1 master)' },
    missingFormatReason: {
      'phone-9-16': 'Horizontal glass loop clips tightly in a 9:16 frame — portrait variant pending.',
    },
  },
  {
    id: 'digital-amber-monolith',
    title: 'Signal Monolith',
    creator: 'Vektor Mono',
    category: 'Digital Art',
    tags: ['monolith', 'sci-fi', 'amber', 'mist', 'render', 'dark', '4k'],
    description:
      'A towering matte obsidian monolith bisects a misty volcanic basin with a solitary amber slit mirrored in damp basalt. Rendered natively for every device ratio up to 4K.',
    alt: 'Tall dark obsidian monolith with a glowing vertical amber slit standing in a misty dark valley',
    aspectRatio: '2:3',
    aspectValue: 900 / 1350,
    dominantColor: '#0c0c0c',
    palette: ['#0a0909', '#30231b', '#8d5630', '#f4be7b'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-25',
    sourceType: 'procedural',
  },
  {
    id: 'nature-obsidian-dunes',
    title: 'Amber Ridge',
    creator: 'Solstice Aerial',
    category: 'Nature',
    tags: ['desert', 'dunes', 'twilight', 'shadows', 'minimal', 'warm'],
    description:
      'Twilight catches only the sharpest crests of sweeping desert dunes while indigo shadows pool softly across the slopes.',
    alt: 'Minimalist aerial photograph of desert sand dunes at twilight with warm amber ridge lines',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#101010',
    palette: ['#131822', '#2b3140', '#7c655c', '#d5a382'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-24',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated aerial desert generation (16:9 master)' },
  },
  {
    id: 'abstract-silk-waves',
    title: 'Nocturne Drape',
    creator: 'Atelier Form',
    category: 'Abstract',
    tags: ['silk', 'fabric', 'obsidian', 'champagne', 'luxury', 'texture'],
    description:
      'Sculptural folds of matte charcoal silk intertwine with brushed champagne fabric under soft directional rim light.',
    alt: 'Flowing waves of matte obsidian charcoal silk and warm brushed champagne fabric',
    aspectRatio: '3:4',
    aspectValue: 864 / 1152,
    dominantColor: '#0e0e0e',
    palette: ['#0b0b0c', '#292a2c', '#7f6d5a', '#c9b296'],
    orientation: 'portrait',
    dateAdded: '2026-12-23',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated tactile fabric generation (3:4 master)' },
    missingFormatReason: {
      'phone-9-195': 'Wide diagonal silk waves would clip awkwardly at 9:19.5 — tall variant pending.',
    },
  },
  {
    id: 'minimal-horizon-fog',
    title: 'First Light Sea',
    creator: 'Quiet Frame',
    category: 'Minimal',
    tags: ['ultrawide', 'ocean', 'fog', 'horizon', 'calm', 'minimal', '4k'],
    description:
      'An expansive study of stillness where slate ocean waters dissolve effortlessly into silver dawn haze. Rendered natively across all six device ratios up to 4K.',
    alt: 'Minimalist ultrawide seascape dissolving into pale silver-slate morning mist',
    aspectRatio: '21:9',
    aspectValue: 1680 / 720,
    dominantColor: '#121212',
    palette: ['#121821', '#2f3a47', '#636e7a', '#b6bdc5'],
    orientation: 'ultrawide',
    dateAdded: '2026-12-25',
    sourceType: 'procedural',
  },
  {
    id: 'space-crimson-nebula',
    title: 'Dust of Orion',
    creator: 'Deep Field Co.',
    category: 'Space',
    tags: ['nebula', 'stars', 'cosmos', 'astrophotography', 'violet', 'dark'],
    description:
      'Restrained filaments of smoked rose, copper dust, and slate violet drift quietly across a pinprick obsidian starfield.',
    alt: 'Deep space nebula with restrained dark copper, smoked rose, and indigo gas clouds',
    aspectRatio: '3:4',
    aspectValue: 864 / 1152,
    dominantColor: '#0b0b0b',
    palette: ['#070609', '#231b25', '#58414b', '#a87d76'],
    orientation: 'portrait',
    dateAdded: '2026-12-23',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated nebula generation (3:4 master)' },
  },
  {
    id: 'digital-synth-topography',
    title: 'Contour Study 04',
    creator: 'Vektor Mono',
    category: 'Digital Art',
    tags: ['topography', 'contours', 'generative', 'map', 'dark', 'lines', '4k'],
    description:
      'Precision ivory and silver elevation contours trace organic ridges over a hushed midnight slate terrain field. Rendered natively across all device sizes up to 4K.',
    alt: 'Dark topographic canyon landscape rendered with crisp fine ivory and silver contour lines',
    aspectRatio: '16:9',
    aspectValue: 1440 / 810,
    dominantColor: '#0a0a0a',
    palette: ['#080b12', '#17202e', '#4c5767', '#d8d5cd'],
    orientation: 'landscape',
    dateAdded: '2026-12-25',
    sourceType: 'procedural',
  },
  {
    id: 'minimal-paper-arches',
    title: 'Layered Arches',
    creator: 'Quiet Frame',
    category: 'Minimal',
    tags: ['paper', 'arches', 'monochrome', 'geometric', 'shadow', 'texture', '4k'],
    description:
      'Concentric cutouts of tactile matte charcoal cotton paper step back in soft graduated depth. Rendered natively for every device ratio up to 4K.',
    alt: 'Minimalist layered charcoal and warm ash paper arches casting soft directional shadows',
    aspectRatio: '3:4',
    aspectValue: 960 / 1280,
    dominantColor: '#141414',
    palette: ['#1a1b1d', '#3e3f41', '#696660', '#9f998e'],
    orientation: 'portrait',
    dateAdded: '2026-12-24',
    sourceType: 'procedural',
  },
  {
    id: 'space-lunar-crater',
    title: 'Terminator Line',
    creator: 'Deep Field Co.',
    category: 'Space',
    tags: ['moon', 'lunar', 'crater', 'monochrome', 'black and white', 'space'],
    description:
      'Raking sunlight carves terraced craters and central peaks along the lunar terminator in stark silver-gelatin contrast.',
    alt: 'High-contrast monochrome close-up of lunar impact craters along the shadow terminator',
    aspectRatio: '1:1',
    aspectValue: 1,
    dominantColor: '#121212',
    palette: ['#050506', '#333335', '#777779', '#c8c8c6'],
    orientation: 'square',
    dateAdded: '2026-12-23',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated monochrome lunar study (1:1 master)' },
  },
  {
    id: 'nature-emerald-canopy',
    title: 'Boreal Drift',
    creator: 'Nordic Archive',
    category: 'Nature',
    tags: ['forest', 'pine', 'aerial', 'emerald', 'fog', 'trees'],
    description:
      'A straight-down aerial frame of ancient evergreens softened by cool drifting mist and deep overcast shadow.',
    alt: 'Overhead aerial view of a dense misty emerald evergreen pine forest canopy',
    aspectRatio: '2:3',
    aspectValue: 832 / 1248,
    dominantColor: '#0e110f',
    palette: ['#121814', '#263428', '#465845', '#7d8a7a'],
    orientation: 'portrait',
    dateAdded: '2026-12-22',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated aerial canopy generation (2:3 master)' },
  },
  {
    id: 'arch-horizon-colonnade',
    title: 'Dusk Pavilion',
    creator: 'Studio Kōen',
    category: 'Architecture',
    tags: ['pavilion', 'reflection', 'dusk', 'modernist', 'pool', 'warm', '4k'],
    description:
      'A cantilevered dark concrete gallery glows softly through an open aperture mirrored across a calm twilight pool. Rendered natively across all six device ratios up to 4K.',
    alt: 'Minimalist cantilevered concrete pavilion with warm glowing window reflected in a dark dusk pool',
    aspectRatio: '16:9',
    aspectValue: 1440 / 810,
    dominantColor: '#0d0d0d',
    palette: ['#090b12', '#262426', '#866958', '#d2a27d'],
    orientation: 'landscape',
    dateAdded: '2026-12-25',
    sourceType: 'procedural',
  },
  {
    id: 'digital-lunar-halo',
    title: 'Equinox Disc',
    creator: 'Meridian Lab',
    category: 'Digital Art',
    tags: ['eclipse', 'halo', 'minimal', 'ring', 'atmosphere', 'abstract', '4k'],
    description:
      'A matte obsidian sphere floats suspended in balanced warm bronze and cool ice atmospheric scattering. Rendered natively across all device sizes up to 4K.',
    alt: 'Dark matte obsidian sphere encircled by soft warm bronze and cool silver-blue corona glow',
    aspectRatio: '4:5',
    aspectValue: 960 / 1200,
    dominantColor: '#101010',
    palette: ['#0a0a0d', '#3e4754', '#9aa6b4', '#c9b497'],
    orientation: 'portrait',
    dateAdded: '2026-12-24',
    sourceType: 'procedural',
  },
  {
    id: 'abstract-mineral-strata',
    title: 'Basalt & Gold',
    creator: 'Solstice Aerial',
    category: 'Abstract',
    tags: ['stone', 'mineral', 'slate', 'gold', 'macro', 'texture'],
    description:
      'Natural dark slate strata traced with fine oxidized gold mineral seams in crisp museum-lit macro relief.',
    alt: 'Overhead macro texture of layered dark basalt stone with whisper-thin gold mineral veins',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#111111',
    palette: ['#101213', '#2d3031', '#696863', '#a99364'],
    orientation: 'landscape',
    dateAdded: '2026-12-22',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated geological macro generation (16:9 master)' },
  },
  {
    id: 'arch-glass-monolith',
    title: 'Skyward Canyon',
    creator: 'Studio Kōen',
    category: 'Architecture',
    tags: ['skyscraper', 'glass', 'symmetry', 'urban', 'grid', 'minimal'],
    description:
      'Symmetrical dark glass facades rise cleanly toward a quiet sliver of silver twilight sky in crisp architectural rhythm.',
    alt: 'Looking straight up between two symmetrical dark glass skyscrapers framing a sliver of pale sky',
    aspectRatio: '3:4',
    aspectValue: 864 / 1152,
    dominantColor: '#0e0f10',
    palette: ['#0a0d12', '#262d36', '#56616f', '#b2bac4'],
    orientation: 'portrait',
    dateAdded: '2026-12-22',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated architectural symmetry generation (3:4 master)' },
  },
  {
    id: 'minimal-frosted-arc',
    title: 'Frosted Arc',
    creator: 'Quiet Frame',
    category: 'Minimal',
    tags: ['glass', 'arc', 'minimal', 'silver', 'clean', 'studio'],
    description:
      'A serene close-up study of curved frosted glass catching gentle edge light against quiet matte obsidian.',
    alt: 'Minimalist macro composition of curved frosted translucent glass arcs on a deep black backdrop',
    aspectRatio: '1:1',
    aspectValue: 1,
    dominantColor: '#101010',
    palette: ['#0c0d0e', '#363b3e', '#868b8d', '#d2d0ca'],
    orientation: 'square',
    dateAdded: '2026-12-21',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Curated minimal glass generation (1:1 master)' },
    missingFormatReason: {
      'phone-9-16': 'Wide curved arc loses symmetry in a 9:16 crop — portrait variant pending.',
    },
  },
  // Phase 2 — 7 original procedural 4K artworks covering the expanded V2 categories
  {
    id: '3d-obsidian-torus',
    title: 'Obsidian Torus',
    creator: 'Wallpaper Studio Lab',
    category: '3D Art',
    tags: ['3d', 'torus', 'raymarch', 'monochrome', 'studio', 'minimal', '4k'],
    description:
      'A ray-marched matte obsidian torus suspended against pure black studio darkness with dual softbox rim reflections. Rendered natively across all six device formats up to 4K.',
    alt: 'Sculptural matte black 3D torus floating in darkness with crisp silver studio rim lighting',
    aspectRatio: '1:1',
    aspectValue: 1,
    dominantColor: '#080808',
    palette: ['#000000', '#18181a', '#525256', '#d8d8dc'],
    orientation: 'square',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'landscape-midnight-peaks',
    title: 'Midnight Peaks',
    creator: 'Wallpaper Studio Lab',
    category: 'Landscapes',
    tags: ['mountains', 'moon', 'lake', 'night', 'fog', 'reflection', '4k'],
    description:
      'Layered moonlit alpine ridges fade into cool atmospheric mist mirrored across a still glacial lake. Rendered natively across all six device formats up to 4K.',
    alt: 'Moonlit layered mountain peaks disappearing into fog reflected over a calm dark lake',
    aspectRatio: '16:9',
    aspectValue: 1440 / 810,
    dominantColor: '#0a0e16',
    palette: ['#080c14', '#182232', '#3c4c63', '#c8d2de'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'cyber-rain-grid',
    title: 'Sector Zero',
    creator: 'Wallpaper Studio Lab',
    category: 'Cyberpunk',
    tags: ['cyberpunk', 'skyline', 'rain', 'grid', 'cyan', 'night', '4k'],
    description:
      'A restrained rain-slicked perspective grid leads toward a dark brutalist skyline lit by cool cyan horizon haze. Rendered natively across all six device formats up to 4K.',
    alt: 'Minimal futuristic dark city skyline with a wet reflective cyan perspective grid at night',
    aspectRatio: '16:9',
    aspectValue: 1440 / 810,
    dominantColor: '#080f18',
    palette: ['#060a12', '#102636', '#1e6e84', '#7ce6f5'],
    orientation: 'landscape',
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'dark-carbon-folds',
    title: 'Carbon Pleats',
    creator: 'Wallpaper Studio Lab',
    category: 'Dark',
    tags: ['oled', 'dark', 'black', 'folds', 'geometric', 'minimal', '4k'],
    description:
      'Ultra-minimal architectural pleats carved into near-true-black shadow with whisper-thin silver edge sheen for OLED displays. Rendered natively across all six device formats up to 4K.',
    alt: 'Diagonal matte black architectural pleats catching delicate silver edge light in darkness',
    aspectRatio: '3:4',
    aspectValue: 960 / 1280,
    dominantColor: '#060606',
    palette: ['#000000', '#0d0d0f', '#262629', '#707075'],
    orientation: 'portrait',
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'gradient-ash-eclipse',
    title: 'Ash Veil',
    creator: 'Wallpaper Studio Lab',
    category: 'Gradient',
    tags: ['gradient', 'slate', 'smooth', 'minimal', 'calm', 'monochrome', '4k'],
    description:
      'Silky fine-dithered radial light dissolves smoothly from muted cool ash into deep obsidian black with zero banding. Rendered natively across all six device formats up to 4K.',
    alt: 'Smooth minimal dark slate and ash radial monochrome gradient fading into deep black',
    aspectRatio: '16:9',
    aspectValue: 1440 / 810,
    dominantColor: '#0d0f12',
    palette: ['#040507', '#1a1e24', '#38404a', '#6d7785'],
    orientation: 'landscape',
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'texture-brushed-titanium',
    title: 'Brushed Titanium',
    creator: 'Wallpaper Studio Lab',
    category: 'Texture',
    tags: ['texture', 'metal', 'titanium', 'brushed', 'industrial', 'dark', '4k'],
    description:
      'Anodized dark titanium micro-grain study swept by a quiet diagonal band of diffused gallery light. Rendered natively across all six device formats up to 4K.',
    alt: 'Macro dark brushed titanium metallic grain texture illuminated by a soft diagonal light band',
    aspectRatio: '1:1',
    aspectValue: 1,
    dominantColor: '#161719',
    palette: ['#0c0d0f', '#24262a', '#52565e', '#9ca1ab'],
    orientation: 'square',
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  {
    id: 'anime-moonlit-wires',
    title: 'Quiet Crossing',
    creator: 'Wallpaper Studio Lab',
    category: 'Anime',
    tags: ['anime', 'twilight', 'moon', 'clouds', 'sky', 'stars', '4k'],
    description:
      'An original anime-inspired twilight sky study pairing a luminous crescent moon, painterly clouds, and silhouetted power lines. Rendered natively across all six device formats up to 4K.',
    alt: 'Original anime-inspired twilight sky with a crescent moon, glowing clouds, and silhouetted power lines',
    aspectRatio: '3:4',
    aspectValue: 960 / 1280,
    dominantColor: '#0f1424',
    palette: ['#0b1021', '#222d4a', '#5a6382', '#d7dceb'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'procedural',
  },
  // Batch 3 — 11 original cinematic anime, crossover-aesthetic, and heroic sci-fi artworks
  {
    id: 'anime-moonlit-samurai',
    title: 'Moonlit Torii',
    creator: 'Wallpaper Studio AI',
    category: 'Anime',
    tags: ['anime', 'samurai', 'moon', 'torii', 'mist', 'maple', 'portrait'],
    description:
      'A lone armored samurai stands beside a weathered torii gate on a cliff edge overlooking misty peaks beneath an oversized full moon and drifting crimson leaves.',
    alt: 'Original anime samurai standing beside a mossy torii gate overlooking misty mountains under a huge full moon',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#121a22',
    palette: ['#0d141c', '#2b3e4f', '#8e9ea8', '#c9433b'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original anime-inspired concept (9:16 native master)' },
  },
  {
    id: 'anime-crimson-ruins',
    title: 'Crimson Eclipse',
    creator: 'Wallpaper Studio AI',
    category: 'Anime',
    tags: ['anime', 'crimson', 'eclipse', 'ruins', 'apocalyptic', 'warrior', 'dark'],
    description:
      'A cloaked warrior watches a shattered metropolis burn beneath a towering blood-crimson eclipse ringed by storm clouds and drifting embers.',
    alt: 'Cloaked anime warrior looking out over a ruined city beneath a glowing blood-crimson eclipse',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#180c0d',
    palette: ['#0e0808', '#3a1514', '#9e2b20', '#f07b42'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original dark anime concept (16:9 native master)' },
  },
  {
    id: 'anime-purple-sorcerer',
    title: 'Violet Fracture',
    creator: 'Wallpaper Studio AI',
    category: 'Anime',
    tags: ['anime', 'purple', 'sorcerer', 'energy', 'magic', 'glass', 'night'],
    description:
      'A silver-haired sorcerer floats above shattered rooftops wielding luminous violet energy surrounded by fractured dimensional mirror shards.',
    alt: 'Silver-haired anime sorcerer casting swirling purple energy surrounded by floating glass shards at night',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#120e1c',
    palette: ['#0b0912', '#2d1c47', '#7b43c9', '#d2b8ff'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original dark fantasy anime concept (16:9 native master)' },
  },
  {
    id: 'anime-flame-swordsman',
    title: 'Ember Katana',
    creator: 'Wallpaper Studio AI',
    category: 'Anime',
    tags: ['anime', 'flame', 'katana', 'fire', 'bamboo', 'warrior', 'action'],
    description:
      'An original swordsman drops into a fierce combat stance inside a swirling vortex of incandescent crimson embers along a midnight bamboo path.',
    alt: 'Anime swordsman swinging a blazing katana surrounded by fire and sparks in a dark bamboo forest',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#16110e',
    palette: ['#0b0e0e', '#3c1e14', '#b8421a', '#ffad42'],
    orientation: 'portrait',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original action anime concept (9:16 native master)' },
  },
  {
    id: 'cinematic-dimensional-rift',
    title: 'Fractured Mandala',
    creator: 'Wallpaper Studio AI',
    category: 'Crossover',
    tags: ['crossover', 'portal', 'mandala', 'dimension', 'violet', 'gold', 'cosmos'],
    description:
      'Two hooded mages float silently before a massive golden mandala portal fracturing deep amethyst space into crystalline mirror planes.',
    alt: 'Two silhouetted mages facing a glowing golden mandala portal shattering purple cosmic space',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#130e1c',
    palette: ['#0c0814', '#392259', '#9d6fd4', '#f2d07e'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original crossover-aesthetic concept (16:9 native master)' },
  },
  {
    id: 'crossover-violet-armor',
    title: 'Aether Armor',
    creator: 'Wallpaper Studio AI',
    category: 'Crossover',
    tags: ['crossover', 'armor', 'sci-fi', 'violet', 'hero', 'energy', 'night'],
    description:
      'A sleek armored aerial sentinel hovers above mist-wrapped skyscrapers encircled by swirling luminous violet arcane-energy rings.',
    alt: 'Futuristic metallic armored hero hovering at night surrounded by glowing purple energy rings',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#110f19',
    palette: ['#0a0b12', '#262436', '#7252a6', '#d6baff'],
    orientation: 'landscape',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original heroic sci-fi crossover aesthetic (16:9 native master)' },
  },
  {
    id: 'original-neon-guardian',
    title: 'Spire Guardian',
    creator: 'Wallpaper Studio AI',
    category: 'Original Characters',
    tags: ['original', 'cyberpunk', 'guardian', 'rain', 'neon', 'rooftop', 'city'],
    description:
      'A rain-soaked armored guardian crouches atop a towering antenna spire keeping watch over a misty neon-lit cyberpunk metropolis.',
    alt: 'Original armored cyber guardian perched on a skyscraper spire overlooking a rainy futuristic city',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#101820',
    palette: ['#0a1017', '#233847', '#4e758a', '#9ee6fa'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original character design (9:16 native master)' },
  },
  {
    id: 'original-panther-sentinel',
    title: 'Obsidian Sentinel',
    creator: 'Wallpaper Studio AI',
    category: 'Original Characters',
    tags: ['original', 'sentinel', 'stealth', 'violet', 'futuristic', 'city', 'night'],
    description:
      'An obsidian stealth-armored sentinel overlooks a sprawling futuristic skyline veined with restrained electric violet and silver architectural light.',
    alt: 'Original dark armored sentinel on a glass balcony overlooking a violet-lit futuristic city at night',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#10111a',
    palette: ['#0a0c14', '#222436', '#564c78', '#b8b0d9'],
    orientation: 'portrait',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original character design (9:16 native master)' },
  },
  {
    id: 'cinematic-storm-monolith',
    title: 'Storm Titan',
    creator: 'Wallpaper Studio AI',
    category: 'Cinematic',
    tags: ['cinematic', 'titan', 'lightning', 'storm', 'cliff', 'ocean', 'epic'],
    description:
      'A colossal rune-etched stone guardian rises from jagged sea cliffs beneath cracking arcs of pale blue lightning and driving midnight rain.',
    alt: 'Giant stone guardian standing amid sea cliffs beneath dramatic midnight lightning bolts',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#101820',
    palette: ['#0a1016', '#253542', '#526675', '#bce6ff'],
    orientation: 'portrait',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original mythic cinematic concept (9:16 native master)' },
  },
  {
    id: 'cinematic-scarlet-cosmos',
    title: 'Scarlet Rift',
    creator: 'Wallpaper Studio AI',
    category: 'Cinematic',
    tags: ['cinematic', 'scarlet', 'crimson', 'cosmos', 'sorceress', 'nebula', 'surreal'],
    description:
      'A lone scarlet-cloaked figure levitates peacefully inside an orbiting ring of shattered mirror glass and dark monoliths across crimson deep space.',
    alt: 'Scarlet-cloaked figure floating in the center of a crimson cosmic ring of floating glass shards',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#180c0f',
    palette: ['#0a0709', '#3d151d', '#9e2e3d', '#eb9ca6'],
    orientation: 'landscape',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original surreal cosmic concept (16:9 native master)' },
  },
  {
    id: 'cinematic-silver-voyager',
    title: 'Ring Voyager',
    creator: 'Wallpaper Studio AI',
    category: 'Cinematic',
    tags: ['cinematic', 'space', 'silver', 'chrome', 'rings', 'planet', 'sci-fi'],
    description:
      'A mirror-chrome celestial craft glides effortlessly past the luminous ring plane of a dark obsidian gas giant against quiet deep space.',
    alt: 'Sleek chrome silver starship gliding beside the icy rings of a dark shadowed gas giant',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#0b0e12',
    palette: ['#05070a', '#1d242e', '#6f7e8c', '#dce4eb'],
    orientation: 'landscape',
    dateAdded: '2026-12-26',
    sourceType: 'ai-generated',
    generationMeta: { note: 'Original cosmic sci-fi concept (16:9 native master)' },
  },
  {
    id: 'original-astral-ronin',
    title: 'Astral Horizon',
    creator: 'Wallpaper Studio AI',
    category: 'Original Characters',
    tags: ['original', 'cinematic', 'ronin', 'planet', 'rings', 'snow', 'sci-fi', 'landscape'],
    description:
      'A white-cloaked wanderer holding a pale ice-blue blade pauses above a frost-swept canyon beneath a towering ringed gas giant.',
    alt: 'Original cloaked wanderer with a glowing blue blade overlooking snowy ridges and a giant ringed planet',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#121824',
    palette: ['#0a0f18', '#2a384c', '#6e84a3', '#d6e3f0'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-27',
    sourceType: 'ai-generated',
    sourceAttribution: 'Original AI-generated concept created for Wallpaper Studio',
    rightsCategory: 'original',
    publicationStatus: 'published',
    generationMeta: { note: 'Original cinematic world concept (16:9 native master)' },
  },
  {
    id: 'anime-gojo-snow-torii',
    title: 'Snowbound Limitless',
    creator: 'Wallpaper Studio AI',
    characterName: 'Gojo Satoru',
    category: 'Anime',
    tags: ['anime', 'gojo', 'gojo satoru', 'jujutsu kaisen', 'snow', 'torii', 'cyan', 'night', 'fan-art'],
    description:
      'Gojo Satoru stands poised atop a snow-dusted wooden torii gate at night, channeling cool cyan energy under drifting mountain snow.',
    alt: 'Fan-art anime illustration of Gojo Satoru standing on a snowy torii gate under a moonlit winter sky with cyan energy',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#101622',
    palette: ['#0c121e', '#26354d', '#5d81a6', '#b8ecff'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-27',
    sourceType: 'ai-generated',
    sourceAttribution: 'AI-generated fan art inspired by Jujutsu Kaisen (© Gege Akutami / Shueisha)',
    rightsCategory: 'third-party-fan-art',
    publicationStatus: 'published',
    usageRights:
      'Unofficial AI-generated fan art shared for personal wallpaper use and portfolio demonstration. Not official or affiliated artwork; all character rights belong to their respective owners.',
    generationMeta: { note: 'Fan-art anime portrait master (9:16 native)' },
  },
  {
    id: 'anime-sukuna-blood-shrine',
    title: 'Blood Moon Shrine',
    creator: 'Wallpaper Studio AI',
    characterName: 'Ryomen Sukuna',
    category: 'Anime',
    tags: ['anime', 'sukuna', 'ryomen sukuna', 'jujutsu kaisen', 'blood moon', 'crimson', 'shrine', 'torii', 'fan-art'],
    description:
      'Ryomen Sukuna perches calmly atop a weathered obsidian torii gate bathed in crimson cursed flames beneath a vast blood-red moon.',
    alt: 'Fan-art anime illustration of Ryomen Sukuna seated on a dark torii shrine beneath a giant crimson full moon and dark red flames',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#1a0a0c',
    palette: ['#0c0507', '#3f1014', '#9e1f26', '#f26a5b'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-27',
    sourceType: 'ai-generated',
    sourceAttribution: 'AI-generated fan art inspired by Jujutsu Kaisen (© Gege Akutami / Shueisha)',
    rightsCategory: 'third-party-fan-art',
    publicationStatus: 'published',
    usageRights:
      'Unofficial AI-generated fan art shared for personal wallpaper use and portfolio demonstration. Not official or affiliated artwork; all character rights belong to their respective owners.',
    generationMeta: { note: 'Fan-art anime portrait master (9:16 native)' },
  },
  {
    id: 'anime-itachi-crimson-moon',
    title: 'Crows of the Pale Moon',
    creator: 'Wallpaper Studio AI',
    characterName: 'Itachi Uchiha',
    category: 'Anime',
    tags: ['anime', 'itachi', 'itachi uchiha', 'naruto', 'moon', 'crows', 'night', 'silhouette', 'fan-art'],
    description:
      'Itachi Uchiha crouches atop a timber utility pole before an enormous pale crimson moon as dark crows scatter across a quiet village skyline.',
    alt: 'Fan-art anime illustration of Itachi Uchiha perched on a wooden utility pole silhouetted against a huge pale red moon surrounded by crows',
    aspectRatio: '16:9',
    aspectValue: 1344 / 756,
    dominantColor: '#13131b',
    palette: ['#0a0b12', '#26232e', '#78484f', '#e8c4be'],
    orientation: 'landscape',
    featured: true,
    dateAdded: '2026-12-27',
    sourceType: 'ai-generated',
    sourceAttribution: 'AI-generated fan art inspired by Naruto (© Masashi Kishimoto / Shueisha)',
    rightsCategory: 'third-party-fan-art',
    publicationStatus: 'published',
    usageRights:
      'Unofficial AI-generated fan art shared for personal wallpaper use and portfolio demonstration. Not official or affiliated artwork; all character rights belong to their respective owners.',
    generationMeta: { note: 'Fan-art anime widescreen master (16:9 native)' },
  },
  {
    id: 'marvel-moon-knight',
    title: 'Crescent Sovereign',
    creator: 'Wallpaper Studio AI',
    characterName: 'Moon Knight',
    category: 'Marvel',
    tags: ['marvel', 'moon knight', 'moon', 'pyramid', 'desert', 'silver', 'cape', 'comic', 'fan-art'],
    description:
      'Moon Knight commands a moonlit desert pyramid crest in billowing silver armor, framed sharply against a stark full moon and dark Egyptian night.',
    alt: 'Fan-art comic illustration of Moon Knight standing atop an ancient pyramid under a bright full moon with a sweeping white cape',
    aspectRatio: '9:16',
    aspectValue: 756 / 1344,
    dominantColor: '#11161f',
    palette: ['#090c12', '#2b323d', '#828b96', '#e6ebf0'],
    orientation: 'portrait',
    featured: true,
    dateAdded: '2026-12-27',
    sourceType: 'ai-generated',
    sourceAttribution: 'AI-generated fan art inspired by Moon Knight (© Marvel Characters, Inc.)',
    rightsCategory: 'third-party-fan-art',
    publicationStatus: 'published',
    usageRights:
      'Unofficial AI-generated fan art shared for personal wallpaper use and portfolio demonstration. Not official or affiliated artwork; all character rights belong to their respective owners.',
    generationMeta: { note: 'Fan-art Marvel portrait master (9:16 native)' },
  },
];

const ALL_WALLPAPERS: Wallpaper[] = ARTWORK_METADATA.map(hydrateArtwork);

/**
 * Public builds exclude `review-pending` third-party fan art unless explicitly
 * opted in via `VITE_INCLUDE_REVIEW_ARTWORK=true` for local review sessions.
 */
const INCLUDE_REVIEW_ARTWORK =
  import.meta.env.VITE_INCLUDE_REVIEW_ARTWORK === 'true';

export const WALLPAPERS: Wallpaper[] = INCLUDE_REVIEW_ARTWORK
  ? ALL_WALLPAPERS
  : ALL_WALLPAPERS.filter(
      (item) => item.publicationStatus !== 'review-pending'
    );

export const CATEGORIES: FilterCategory[] = [
  'All',
  ...CATEGORY_ORDER.filter((cat) => WALLPAPERS.some((w) => w.category === cat)),
  ...Array.from(
    new Set(
      WALLPAPERS.map((w) => w.category).filter(
        (cat) => !CATEGORY_ORDER.includes(cat)
      )
    )
  ),
];
