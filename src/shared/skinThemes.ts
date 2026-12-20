export type SkinArchetype =
  | 'classic'
  | 'flame'
  | 'magma'
  | 'frost'
  | 'cyber'
  | 'gold'
  | 'hyper'
  | 'shadow'
  | 'void'
  | 'toxic'
  | 'nature'
  | 'sakura'
  | 'galaxy'
  | 'rainbow'
  | 'angel'
  | 'crystal'
  | 'steel'
  | 'martial'
  | 'candy'
  | 'chalk'
  | 'caramel'
  | 'guacamole'
  | 'salsa'
  | 'viking'
  | 'neon'
  | 'pastel'
  | 'plastic';

export type SkinSurfacePattern =
  | 'none'
  | 'flames'
  | 'lava-cracks'
  | 'frost-facets'
  | 'circuits'
  | 'stars'
  | 'sparkles'
  | 'rainbow'
  | 'bubbles'
  | 'stripes'
  | 'petals'
  | 'caramel-drip'
  | 'guac-chunks'
  | 'brushed-metal'
  | 'obsidian-shards'
  | 'chalk-dust'
  | 'prism'
  | 'energy-veins'
  | 'candy-dots'
  | 'citrus-glow'
  | 'emerald-hex';

export type SkinAuraKind =
  | 'none'
  | 'fire-ring'
  | 'ember-crown'
  | 'frost-crystals'
  | 'cyber-ring'
  | 'gold-halo'
  | 'hyper-prism'
  | 'shadow-wisps'
  | 'toxic-bubbles'
  | 'sakura-orbit'
  | 'star-orbit'
  | 'angel-wings'
  | 'spark-bolts'
  | 'rainbow-arc'
  | 'crystal-shards'
  | 'viking-rune'
  | 'leaf-orbit'
  | 'void-vortex';

export type SkinAttackStyle =
  | 'default'
  | 'blaze'
  | 'frost-glide'
  | 'cyber-snap'
  | 'royal-sweep'
  | 'shadow-flick'
  | 'cosmic-float'
  | 'hyper-overdrive'
  | 'slime-bounce'
  | 'sakura-whirl'
  | 'heavy-magma'
  | 'martial-spin'
  | 'spark-zip';

export type ProjectileAddonKind =
  | 'none'
  | 'flame'
  | 'ice'
  | 'cyber'
  | 'gold'
  | 'hyper'
  | 'shadow'
  | 'toxic'
  | 'sakura'
  | 'star'
  | 'rainbow'
  | 'angel'
  | 'crystal'
  | 'bolt'
  | 'chili'
  | 'rune';

export interface SkinMaterialSpec {
  roughness: number;
  metalness: number;
  emissive: string;
  emissiveIntensity: number;
  transparent?: boolean;
  opacity?: number;
}

export interface SkinAnimSpec {
  cadenceMult: number;
  hopMult: number;
  leanAdd: number;
  hoverY: number;
  hoverAmp: number;
  swayMult: number;
  attackSpeedMult: number;
}

export interface SkinThemeSpec {
  archetype: SkinArchetype;
  label: string;
  pattern: SkinSurfacePattern;
  aura: SkinAuraKind;
  attackStyle: SkinAttackStyle;
  projAddon: ProjectileAddonKind;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  darkColor: string;
  trailColor: string;
  weaponColor: string;
  headbandColor: string;
  leafColor: string;
  gradTop: string;
  gradBot: string;
  outlineColor: string;
  stageTint: string;
  stageRing: string;
  material: SkinMaterialSpec;
  anim: SkinAnimSpec;
  isViking?: boolean;
  flameWick?: boolean;
}

const DEFAULT_ANIM: SkinAnimSpec = {
  cadenceMult: 1,
  hopMult: 1,
  leanAdd: 0,
  hoverY: 0,
  hoverAmp: 0,
  swayMult: 1,
  attackSpeedMult: 1,
};

const CLASSIC_THEME: SkinThemeSpec = {
  archetype: 'classic',
  label: 'Klasyczny',
  pattern: 'none',
  aura: 'none',
  attackStyle: 'default',
  projAddon: 'none',
  primaryColor: '#3b82f6',
  secondaryColor: '#fde68a',
  glowColor: '#60a5fa',
  darkColor: '#0f172a',
  trailColor: '#60a5fa',
  weaponColor: '#facc15',
  headbandColor: '#dc2626',
  leafColor: '#22c55e',
  gradTop: '#ffffff',
  gradBot: '#0f172a',
  outlineColor: '#0f172a',
  stageTint: 'rgba(148, 163, 184, 0.14)',
  stageRing: 'rgba(100, 116, 139, 0.35)',
  material: {
    roughness: 0.34,
    metalness: 0.06,
    emissive: '#000000',
    emissiveIntensity: 0,
  },
  anim: DEFAULT_ANIM,
};

const ARCHETYPE_PRESETS: Record<Exclude<SkinArchetype, 'classic'>, Omit<SkinThemeSpec, 'archetype'>> = {
  flame: {
    label: 'Płomień',
    pattern: 'flames',
    aura: 'fire-ring',
    attackStyle: 'blaze',
    projAddon: 'flame',
    primaryColor: '#f97316',
    secondaryColor: '#fef08a',
    glowColor: '#fb923c',
    darkColor: '#450a0a',
    trailColor: '#f97316',
    weaponColor: '#ef4444',
    headbandColor: '#f97316',
    leafColor: '#facc15',
    gradTop: '#fef08a',
    gradBot: '#b91c1c',
    outlineColor: '#450a0a',
    stageTint: 'rgba(249, 115, 22, 0.24)',
    stageRing: 'rgba(234, 88, 12, 0.58)',
    material: { roughness: 0.28, metalness: 0.12, emissive: '#ea580c', emissiveIntensity: 0.42 },
    anim: { cadenceMult: 1.12, hopMult: 1.18, leanAdd: 0.06, hoverY: 0, hoverAmp: 0, swayMult: 1.15, attackSpeedMult: 1.14 },
    flameWick: true,
  },
  magma: {
    label: 'Magma',
    pattern: 'lava-cracks',
    aura: 'fire-ring',
    attackStyle: 'heavy-magma',
    projAddon: 'flame',
    primaryColor: '#dc2626',
    secondaryColor: '#fb923c',
    glowColor: '#f97316',
    darkColor: '#1c1917',
    trailColor: '#ef4444',
    weaponColor: '#f97316',
    headbandColor: '#dc2626',
    leafColor: '#fb923c',
    gradTop: '#44403c',
    gradBot: '#7f1d1d',
    outlineColor: '#1c1917',
    stageTint: 'rgba(185, 28, 28, 0.25)',
    stageRing: 'rgba(239, 68, 68, 0.6)',
    material: { roughness: 0.46, metalness: 0.28, emissive: '#dc2626', emissiveIntensity: 0.36 },
    anim: { cadenceMult: 0.9, hopMult: 0.88, leanAdd: 0.05, hoverY: 0, hoverAmp: 0, swayMult: 1.24, attackSpeedMult: 0.92 },
    flameWick: true,
  },
  frost: {
    label: 'Mróz',
    pattern: 'frost-facets',
    aura: 'frost-crystals',
    attackStyle: 'frost-glide',
    projAddon: 'ice',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    glowColor: '#7dd3fc',
    darkColor: '#0c4a6e',
    trailColor: '#38bdf8',
    weaponColor: '#67e8f9',
    headbandColor: '#0ea5e9',
    leafColor: '#67e8f9',
    gradTop: '#f0f9ff',
    gradBot: '#0284c7',
    outlineColor: '#0c4a6e',
    stageTint: 'rgba(56, 189, 248, 0.22)',
    stageRing: 'rgba(14, 165, 233, 0.55)',
    material: { roughness: 0.14, metalness: 0.18, emissive: '#0ea5e9', emissiveIntensity: 0.26 },
    anim: { cadenceMult: 0.96, hopMult: 0.62, leanAdd: 0.1, hoverY: 0.04, hoverAmp: 0.03, swayMult: 0.72, attackSpeedMult: 1.08 },
  },
  cyber: {
    label: 'Cyber',
    pattern: 'circuits',
    aura: 'cyber-ring',
    attackStyle: 'cyber-snap',
    projAddon: 'cyber',
    primaryColor: '#06b6d4',
    secondaryColor: '#67e8f9',
    glowColor: '#22d3ee',
    darkColor: '#083344',
    trailColor: '#22d3ee',
    weaponColor: '#22d3ee',
    headbandColor: '#06b6d4',
    leafColor: '#22d3ee',
    gradTop: '#67e8f9',
    gradBot: '#1e1b4b',
    outlineColor: '#083344',
    stageTint: 'rgba(6, 182, 212, 0.23)',
    stageRing: 'rgba(34, 211, 238, 0.6)',
    material: { roughness: 0.2, metalness: 0.62, emissive: '#06b6d4', emissiveIntensity: 0.34 },
    anim: { cadenceMult: 1.15, hopMult: 0.85, leanAdd: 0.08, hoverY: 0.03, hoverAmp: 0.02, swayMult: 0.65, attackSpeedMult: 1.2 },
  },
  gold: {
    label: 'Złoto',
    pattern: 'sparkles',
    aura: 'gold-halo',
    attackStyle: 'royal-sweep',
    projAddon: 'gold',
    primaryColor: '#facc15',
    secondaryColor: '#fef9c3',
    glowColor: '#fde047',
    darkColor: '#713f12',
    trailColor: '#facc15',
    weaponColor: '#fef08a',
    headbandColor: '#eab308',
    leafColor: '#fde047',
    gradTop: '#fef9c3',
    gradBot: '#b45309',
    outlineColor: '#713f12',
    stageTint: 'rgba(250, 204, 21, 0.24)',
    stageRing: 'rgba(217, 119, 6, 0.58)',
    material: { roughness: 0.16, metalness: 0.86, emissive: '#d97706', emissiveIntensity: 0.22 },
    anim: { cadenceMult: 0.98, hopMult: 1.06, leanAdd: -0.02, hoverY: 0.02, hoverAmp: 0.02, swayMult: 0.95, attackSpeedMult: 1.0 },
  },
  hyper: {
    label: 'Hiperskin',
    pattern: 'prism',
    aura: 'hyper-prism',
    attackStyle: 'hyper-overdrive',
    projAddon: 'hyper',
    primaryColor: '#22d3ee',
    secondaryColor: '#f0abfc',
    glowColor: '#facc15',
    darkColor: '#3b0764',
    trailColor: '#e879f9',
    weaponColor: '#c084fc',
    headbandColor: '#ec4899',
    leafColor: '#fde047',
    gradTop: '#67e8f9',
    gradBot: '#c026d3',
    outlineColor: '#312e81',
    stageTint: 'rgba(168, 85, 247, 0.26)',
    stageRing: 'rgba(34, 211, 238, 0.65)',
    material: { roughness: 0.14, metalness: 0.58, emissive: '#a855f7', emissiveIntensity: 0.42 },
    anim: { cadenceMult: 1.2, hopMult: 1.15, leanAdd: 0.09, hoverY: 0.1, hoverAmp: 0.06, swayMult: 1.05, attackSpeedMult: 1.22 },
  },
  shadow: {
    label: 'Cień',
    pattern: 'obsidian-shards',
    aura: 'shadow-wisps',
    attackStyle: 'shadow-flick',
    projAddon: 'shadow',
    primaryColor: '#475569',
    secondaryColor: '#e11d48',
    glowColor: '#f43f5e',
    darkColor: '#09090b',
    trailColor: '#be123c',
    weaponColor: '#e11d48',
    headbandColor: '#e11d48',
    leafColor: '#f43f5e',
    gradTop: '#475569',
    gradBot: '#09090b',
    outlineColor: '#09090b',
    stageTint: 'rgba(30, 41, 59, 0.28)',
    stageRing: 'rgba(225, 29, 72, 0.55)',
    material: { roughness: 0.3, metalness: 0.42, emissive: '#881337', emissiveIntensity: 0.3 },
    anim: { cadenceMult: 1.18, hopMult: 0.72, leanAdd: 0.15, hoverY: 0.02, hoverAmp: 0.02, swayMult: 0.78, attackSpeedMult: 1.2 },
  },
  void: {
    label: 'Pustka',
    pattern: 'stars',
    aura: 'void-vortex',
    attackStyle: 'cosmic-float',
    projAddon: 'shadow',
    primaryColor: '#6d28d9',
    secondaryColor: '#f43f5e',
    glowColor: '#c084fc',
    darkColor: '#1e1b4b',
    trailColor: '#9333ea',
    weaponColor: '#c084fc',
    headbandColor: '#f43f5e',
    leafColor: '#e879f9',
    gradTop: '#7c3aed',
    gradBot: '#1e1b4b',
    outlineColor: '#2e1065',
    stageTint: 'rgba(109, 40, 217, 0.26)',
    stageRing: 'rgba(192, 132, 252, 0.58)',
    material: { roughness: 0.22, metalness: 0.45, emissive: '#6d28d9', emissiveIntensity: 0.4 },
    anim: { cadenceMult: 1.0, hopMult: 0.75, leanAdd: 0.06, hoverY: 0.18, hoverAmp: 0.08, swayMult: 0.9, attackSpeedMult: 1.08 },
  },
  toxic: {
    label: 'Toksyczny',
    pattern: 'bubbles',
    aura: 'toxic-bubbles',
    attackStyle: 'slime-bounce',
    projAddon: 'toxic',
    primaryColor: '#84cc16',
    secondaryColor: '#ecfccb',
    glowColor: '#a3e635',
    darkColor: '#14532d',
    trailColor: '#84cc16',
    weaponColor: '#a3e635',
    headbandColor: '#16a34a',
    leafColor: '#bef264',
    gradTop: '#bef264',
    gradBot: '#15803d',
    outlineColor: '#14532d',
    stageTint: 'rgba(132, 204, 22, 0.24)',
    stageRing: 'rgba(101, 163, 13, 0.58)',
    material: { roughness: 0.18, metalness: 0.08, emissive: '#65a30d', emissiveIntensity: 0.36 },
    anim: { cadenceMult: 1.06, hopMult: 1.24, leanAdd: 0.02, hoverY: 0, hoverAmp: 0, swayMult: 1.2, attackSpeedMult: 1.06 },
  },
  nature: {
    label: 'Cytrus',
    pattern: 'citrus-glow',
    aura: 'leaf-orbit',
    attackStyle: 'slime-bounce',
    projAddon: 'toxic',
    primaryColor: '#4ade80',
    secondaryColor: '#dcfce7',
    glowColor: '#86efac',
    darkColor: '#14532d',
    trailColor: '#22c55e',
    weaponColor: '#22c55e',
    headbandColor: '#16a34a',
    leafColor: '#15803d',
    gradTop: '#bbf7d0',
    gradBot: '#16a34a',
    outlineColor: '#14532d',
    stageTint: 'rgba(34, 197, 94, 0.2)',
    stageRing: 'rgba(22, 163, 74, 0.5)',
    material: { roughness: 0.22, metalness: 0.04, emissive: '#16a34a', emissiveIntensity: 0.12 },
    anim: { cadenceMult: 1.06, hopMult: 1.15, leanAdd: 0.02, hoverY: 0, hoverAmp: 0, swayMult: 1.05, attackSpeedMult: 1.04 },
  },
  sakura: {
    label: 'Sakura',
    pattern: 'petals',
    aura: 'sakura-orbit',
    attackStyle: 'sakura-whirl',
    projAddon: 'sakura',
    primaryColor: '#f472b6',
    secondaryColor: '#fce7f3',
    glowColor: '#f9a8d4',
    darkColor: '#831843',
    trailColor: '#ec4899',
    weaponColor: '#f472b6',
    headbandColor: '#db2777',
    leafColor: '#f472b6',
    gradTop: '#fdf2f8',
    gradBot: '#db2777',
    outlineColor: '#9d174d',
    stageTint: 'rgba(244, 114, 182, 0.22)',
    stageRing: 'rgba(219, 39, 119, 0.52)',
    material: { roughness: 0.26, metalness: 0.08, emissive: '#ec4899', emissiveIntensity: 0.16 },
    anim: { cadenceMult: 1.08, hopMult: 1.1, leanAdd: 0.05, hoverY: 0.04, hoverAmp: 0.03, swayMult: 1.12, attackSpeedMult: 1.14 },
  },
  galaxy: {
    label: 'Kosmos',
    pattern: 'stars',
    aura: 'star-orbit',
    attackStyle: 'cosmic-float',
    projAddon: 'star',
    primaryColor: '#4c1d95',
    secondaryColor: '#ddd6fe',
    glowColor: '#a855f7',
    darkColor: '#1e1b4b',
    trailColor: '#8b5cf6',
    weaponColor: '#a855f7',
    headbandColor: '#f43f5e',
    leafColor: '#c4b5fd',
    gradTop: '#6d28d9',
    gradBot: '#0f172a',
    outlineColor: '#1e1b4b',
    stageTint: 'rgba(91, 33, 182, 0.26)',
    stageRing: 'rgba(139, 92, 246, 0.58)',
    material: { roughness: 0.16, metalness: 0.35, emissive: '#5b21b6', emissiveIntensity: 0.38 },
    anim: { cadenceMult: 0.96, hopMult: 0.78, leanAdd: 0.02, hoverY: 0.18, hoverAmp: 0.07, swayMult: 0.88, attackSpeedMult: 1.04 },
  },
  rainbow: {
    label: 'Tęcza',
    pattern: 'rainbow',
    aura: 'rainbow-arc',
    attackStyle: 'royal-sweep',
    projAddon: 'rainbow',
    primaryColor: '#ec4899',
    secondaryColor: '#fde047',
    glowColor: '#38bdf8',
    darkColor: '#4c1d95',
    trailColor: '#f472b6',
    weaponColor: '#ec4899',
    headbandColor: '#8b5cf6',
    leafColor: '#34d399',
    gradTop: '#f43f5e',
    gradBot: '#3b82f6',
    outlineColor: '#701a75',
    stageTint: 'rgba(236, 72, 153, 0.2)',
    stageRing: 'rgba(139, 92, 246, 0.55)',
    material: { roughness: 0.18, metalness: 0.22, emissive: '#a855f7', emissiveIntensity: 0.2 },
    anim: { cadenceMult: 1.08, hopMult: 1.2, leanAdd: 0, hoverY: 0.05, hoverAmp: 0.03, swayMult: 1.15, attackSpeedMult: 1.08 },
  },
  angel: {
    label: 'Niebiański',
    pattern: 'sparkles',
    aura: 'angel-wings',
    attackStyle: 'cosmic-float',
    projAddon: 'angel',
    primaryColor: '#fef3c7',
    secondaryColor: '#ffffff',
    glowColor: '#fde047',
    darkColor: '#92400e',
    trailColor: '#fde047',
    weaponColor: '#fef08a',
    headbandColor: '#facc15',
    leafColor: '#fde047',
    gradTop: '#ffffff',
    gradBot: '#fcd34d',
    outlineColor: '#b45309',
    stageTint: 'rgba(254, 240, 138, 0.26)',
    stageRing: 'rgba(234, 179, 8, 0.58)',
    material: { roughness: 0.2, metalness: 0.28, emissive: '#fef08a', emissiveIntensity: 0.3 },
    anim: { cadenceMult: 0.92, hopMult: 0.55, leanAdd: 0, hoverY: 0.26, hoverAmp: 0.1, swayMult: 0.72, attackSpeedMult: 1.0 },
  },
  crystal: {
    label: 'Kryształ',
    pattern: 'frost-facets',
    aura: 'crystal-shards',
    attackStyle: 'spark-zip',
    projAddon: 'crystal',
    primaryColor: '#f43f5e',
    secondaryColor: '#ffe4e6',
    glowColor: '#fb7185',
    darkColor: '#881337',
    trailColor: '#f43f5e',
    weaponColor: '#fb7185',
    headbandColor: '#fbbf24',
    leafColor: '#fde047',
    gradTop: '#fda4af',
    gradBot: '#be123c',
    outlineColor: '#881337',
    stageTint: 'rgba(244, 63, 94, 0.22)',
    stageRing: 'rgba(225, 29, 72, 0.55)',
    material: { roughness: 0.1, metalness: 0.38, emissive: '#e11d48', emissiveIntensity: 0.28 },
    anim: { cadenceMult: 1.05, hopMult: 0.96, leanAdd: 0.04, hoverY: 0.06, hoverAmp: 0.03, swayMult: 0.88, attackSpeedMult: 1.12 },
  },
  steel: {
    label: 'Chrom',
    pattern: 'brushed-metal',
    aura: 'spark-bolts',
    attackStyle: 'cyber-snap',
    projAddon: 'bolt',
    primaryColor: '#cbd5e1',
    secondaryColor: '#f8fafc',
    glowColor: '#38bdf8',
    darkColor: '#1e293b',
    trailColor: '#94a3b8',
    weaponColor: '#e2e8f0',
    headbandColor: '#3b82f6',
    leafColor: '#38bdf8',
    gradTop: '#f8fafc',
    gradBot: '#475569',
    outlineColor: '#0f172a',
    stageTint: 'rgba(148, 163, 184, 0.22)',
    stageRing: 'rgba(56, 189, 248, 0.52)',
    material: { roughness: 0.12, metalness: 0.92, emissive: '#38bdf8', emissiveIntensity: 0.1 },
    anim: { cadenceMult: 1.02, hopMult: 0.9, leanAdd: 0.04, hoverY: 0, hoverAmp: 0, swayMult: 0.78, attackSpeedMult: 1.08 },
  },
  martial: {
    label: 'Mistrz',
    pattern: 'stripes',
    aura: 'ember-crown',
    attackStyle: 'martial-spin',
    projAddon: 'flame',
    primaryColor: '#dc2626',
    secondaryColor: '#fef3c7',
    glowColor: '#f59e0b',
    darkColor: '#7f1d1d',
    trailColor: '#ef4444',
    weaponColor: '#dc2626',
    headbandColor: '#dc2626',
    leafColor: '#f59e0b',
    gradTop: '#fca5a5',
    gradBot: '#991b1b',
    outlineColor: '#7f1d1d',
    stageTint: 'rgba(220, 38, 38, 0.2)',
    stageRing: 'rgba(245, 158, 11, 0.55)',
    material: { roughness: 0.28, metalness: 0.18, emissive: '#b91c1c', emissiveIntensity: 0.18 },
    anim: { cadenceMult: 1.14, hopMult: 1.04, leanAdd: 0.1, hoverY: 0, hoverAmp: 0, swayMult: 0.96, attackSpeedMult: 1.18 },
  },
  candy: {
    label: 'Słodki',
    pattern: 'candy-dots',
    aura: 'sakura-orbit',
    attackStyle: 'slime-bounce',
    projAddon: 'sakura',
    primaryColor: '#f472b6',
    secondaryColor: '#fce7f3',
    glowColor: '#f9a8d4',
    darkColor: '#831843',
    trailColor: '#f472b6',
    weaponColor: '#f472b6',
    headbandColor: '#ec4899',
    leafColor: '#34d399',
    gradTop: '#fbcfe8',
    gradBot: '#db2777',
    outlineColor: '#9d174d',
    stageTint: 'rgba(244, 114, 182, 0.2)',
    stageRing: 'rgba(236, 72, 153, 0.48)',
    material: { roughness: 0.16, metalness: 0.05, emissive: '#ec4899', emissiveIntensity: 0.12 },
    anim: { cadenceMult: 1.06, hopMult: 1.18, leanAdd: 0, hoverY: 0, hoverAmp: 0, swayMult: 1.14, attackSpeedMult: 1.05 },
  },
  chalk: {
    label: 'Kreda',
    pattern: 'chalk-dust',
    aura: 'star-orbit',
    attackStyle: 'frost-glide',
    projAddon: 'star',
    primaryColor: '#f1f5f9',
    secondaryColor: '#ffffff',
    glowColor: '#cbd5e1',
    darkColor: '#1e293b',
    trailColor: '#94a3b8',
    weaponColor: '#e2e8f0',
    headbandColor: '#475569',
    leafColor: '#cbd5e1',
    gradTop: '#ffffff',
    gradBot: '#94a3b8',
    outlineColor: '#334155',
    stageTint: 'rgba(100, 116, 139, 0.2)',
    stageRing: 'rgba(71, 85, 105, 0.5)',
    material: { roughness: 0.88, metalness: 0.0, emissive: '#cbd5e1', emissiveIntensity: 0.08 },
    anim: { cadenceMult: 0.98, hopMult: 0.95, leanAdd: 0.02, hoverY: 0, hoverAmp: 0, swayMult: 0.9, attackSpeedMult: 1.0 },
  },
  caramel: {
    label: 'Karmel',
    pattern: 'caramel-drip',
    aura: 'spark-bolts',
    attackStyle: 'slime-bounce',
    projAddon: 'gold',
    primaryColor: '#d97706',
    secondaryColor: '#fde68a',
    glowColor: '#f59e0b',
    darkColor: '#451a03',
    trailColor: '#f59e0b',
    weaponColor: '#f43f5e',
    headbandColor: '#f43f5e',
    leafColor: '#fb7185',
    gradTop: '#fbbf24',
    gradBot: '#92400e',
    outlineColor: '#451a03',
    stageTint: 'rgba(217, 119, 6, 0.22)',
    stageRing: 'rgba(245, 158, 11, 0.56)',
    material: { roughness: 0.1, metalness: 0.12, emissive: '#b45309', emissiveIntensity: 0.18 },
    anim: { cadenceMult: 1.04, hopMult: 1.16, leanAdd: 0.02, hoverY: 0, hoverAmp: 0, swayMult: 1.12, attackSpeedMult: 1.05 },
  },
  guacamole: {
    label: 'Guacamole',
    pattern: 'guac-chunks',
    aura: 'toxic-bubbles',
    attackStyle: 'slime-bounce',
    projAddon: 'chili',
    primaryColor: '#65a30d',
    secondaryColor: '#bef264',
    glowColor: '#ef4444',
    darkColor: '#1a2e05',
    trailColor: '#84cc16',
    weaponColor: '#65a30d',
    headbandColor: '#ef4444',
    leafColor: '#16a34a',
    gradTop: '#a3e635',
    gradBot: '#3f6212',
    outlineColor: '#1a2e05',
    stageTint: 'rgba(101, 163, 13, 0.24)',
    stageRing: 'rgba(239, 68, 68, 0.52)',
    material: { roughness: 0.36, metalness: 0.02, emissive: '#4d7c0f', emissiveIntensity: 0.14 },
    anim: { cadenceMult: 1.08, hopMult: 1.22, leanAdd: 0.04, hoverY: 0, hoverAmp: 0, swayMult: 1.18, attackSpeedMult: 1.08 },
  },
  salsa: {
    label: 'Ostra Salsa',
    pattern: 'flames',
    aura: 'fire-ring',
    attackStyle: 'blaze',
    projAddon: 'chili',
    primaryColor: '#ef4444',
    secondaryColor: '#fde047',
    glowColor: '#84cc16',
    darkColor: '#450a0a',
    trailColor: '#ef4444',
    weaponColor: '#dc2626',
    headbandColor: '#84cc16',
    leafColor: '#84cc16',
    gradTop: '#fb923c',
    gradBot: '#991b1b',
    outlineColor: '#450a0a',
    stageTint: 'rgba(239, 68, 68, 0.24)',
    stageRing: 'rgba(132, 204, 22, 0.56)',
    material: { roughness: 0.24, metalness: 0.08, emissive: '#dc2626', emissiveIntensity: 0.32 },
    anim: { cadenceMult: 1.16, hopMult: 1.2, leanAdd: 0.06, hoverY: 0, hoverAmp: 0, swayMult: 1.2, attackSpeedMult: 1.14 },
    flameWick: true,
  },
  viking: {
    label: 'Wiking',
    pattern: 'stripes',
    aura: 'viking-rune',
    attackStyle: 'heavy-magma',
    projAddon: 'rune',
    primaryColor: '#9f1239',
    secondaryColor: '#fde68a',
    glowColor: '#fbbf24',
    darkColor: '#4c0519',
    trailColor: '#fbbf24',
    weaponColor: '#fbbf24',
    headbandColor: '#b45309',
    leafColor: '#fbbf24',
    gradTop: '#be123c',
    gradBot: '#4c0519',
    outlineColor: '#4c0519',
    stageTint: 'rgba(159, 18, 57, 0.24)',
    stageRing: 'rgba(251, 191, 36, 0.58)',
    material: { roughness: 0.42, metalness: 0.48, emissive: '#92400e', emissiveIntensity: 0.2 },
    anim: { cadenceMult: 0.94, hopMult: 0.95, leanAdd: 0.06, hoverY: 0, hoverAmp: 0, swayMult: 1.22, attackSpeedMult: 0.96 },
    isViking: true,
  },
  neon: {
    label: 'Neon',
    pattern: 'energy-veins',
    aura: 'spark-bolts',
    attackStyle: 'spark-zip',
    projAddon: 'bolt',
    primaryColor: '#22c55e',
    secondaryColor: '#fef08a',
    glowColor: '#4ade80',
    darkColor: '#052e16',
    trailColor: '#22c55e',
    weaponColor: '#4ade80',
    headbandColor: '#22c55e',
    leafColor: '#86efac',
    gradTop: '#bef264',
    gradBot: '#15803d',
    outlineColor: '#052e16',
    stageTint: 'rgba(34, 197, 94, 0.22)',
    stageRing: 'rgba(74, 222, 128, 0.6)',
    material: { roughness: 0.2, metalness: 0.12, emissive: '#22c55e', emissiveIntensity: 0.42 },
    anim: { cadenceMult: 1.14, hopMult: 1.08, leanAdd: 0.06, hoverY: 0, hoverAmp: 0, swayMult: 1.05, attackSpeedMult: 1.14 },
  },
  pastel: {
    label: 'Pastel',
    pattern: 'candy-dots',
    aura: 'star-orbit',
    attackStyle: 'sakura-whirl',
    projAddon: 'star',
    primaryColor: '#d8b4fe',
    secondaryColor: '#fef08a',
    glowColor: '#38bdf8',
    darkColor: '#581c87',
    trailColor: '#c084fc',
    weaponColor: '#38bdf8',
    headbandColor: '#a855f7',
    leafColor: '#86efac',
    gradTop: '#fef08a',
    gradBot: '#c084fc',
    outlineColor: '#6b21a8',
    stageTint: 'rgba(216, 180, 254, 0.24)',
    stageRing: 'rgba(168, 85, 247, 0.48)',
    material: { roughness: 0.24, metalness: 0.08, emissive: '#c084fc', emissiveIntensity: 0.16 },
    anim: { cadenceMult: 1.04, hopMult: 1.14, leanAdd: 0, hoverY: 0.03, hoverAmp: 0.02, swayMult: 1.08, attackSpeedMult: 1.04 },
  },
  plastic: {
    label: 'Kryształek',
    pattern: 'frost-facets',
    aura: 'frost-crystals',
    attackStyle: 'frost-glide',
    projAddon: 'ice',
    primaryColor: '#7dd3fc',
    secondaryColor: '#e0f2fe',
    glowColor: '#38bdf8',
    darkColor: '#0369a1',
    trailColor: '#38bdf8',
    weaponColor: '#0ea5e9',
    headbandColor: '#0284c7',
    leafColor: '#38bdf8',
    gradTop: '#e0f2fe',
    gradBot: '#0284c7',
    outlineColor: '#0369a1',
    stageTint: 'rgba(125, 211, 252, 0.22)',
    stageRing: 'rgba(2, 132, 199, 0.5)',
    material: { roughness: 0.08, metalness: 0.1, emissive: '#0ea5e9', emissiveIntensity: 0.18, transparent: true, opacity: 0.86 },
    anim: { cadenceMult: 1.04, hopMult: 0.86, leanAdd: 0.06, hoverY: 0.02, hoverAmp: 0.02, swayMult: 0.82, attackSpeedMult: 1.06 },
  },
};

type ThemeOverride = Partial<Omit<SkinThemeSpec, 'archetype' | 'material' | 'anim'>> & {
  archetype: Exclude<SkinArchetype, 'classic'>;
  material?: Partial<SkinMaterialSpec>;
  anim?: Partial<SkinAnimSpec>;
};

const SKIN_OVERRIDES: Record<string, ThemeOverride> = {
  // WOREN
  'woren-cinnamon': {"archetype":"chalk","label":"Pieczona Szarlotka","pattern":"chalk-dust","aura":"ember-crown","primaryColor":"#c28550","secondaryColor":"#fef3c7","glowColor":"#f59e0b","darkColor":"#5c2d16","trailColor":"#92400e","weaponColor":"#92400e","headbandColor":"#92400e","leafColor":"#92400e","gradTop":"#fde68a","gradBot":"#7c2d12","outlineColor":"#5c2d16","stageTint":"rgba(194, 133, 80, 0.24)","stageRing":"rgba(245, 158, 11, 0.58)","attackStyle":"slime-bounce","projAddon":"star","material":{"roughness":0.72,"metalness":0.02,"emissive":"#b45309","emissiveIntensity":0.14}},
  'woren-green': {"archetype":"nature","label":"Sad Antonówki","pattern":"citrus-glow","aura":"leaf-orbit","primaryColor":"#4ade80","secondaryColor":"#bbf7d0","glowColor":"#86efac","darkColor":"#14532d","trailColor":"#15803d","weaponColor":"#84cc16","headbandColor":"#15803d","leafColor":"#15803d","gradTop":"#dcfce7","gradBot":"#15803d","outlineColor":"#14532d","stageTint":"rgba(74, 222, 128, 0.24)","stageRing":"rgba(134, 239, 172, 0.58)","material":{"roughness":0.24,"metalness":0.06,"emissive":"#22c55e","emissiveIntensity":0.16}},
  'woren-caramel': {"archetype":"caramel","label":"Karmelowa Polewa","pattern":"caramel-drip","aura":"star-orbit","primaryColor":"#ea580c","secondaryColor":"#fef3c7","glowColor":"#fbbf24","darkColor":"#78350f","trailColor":"#fbbf24","weaponColor":"#b45309","headbandColor":"#f59e0b","leafColor":"#facc15","gradTop":"#fef08a","gradBot":"#9a3412","outlineColor":"#78350f","stageTint":"rgba(234, 88, 12, 0.26)","stageRing":"rgba(251, 191, 36, 0.66)","material":{"roughness":0.16,"metalness":0.14,"emissive":"#d97706","emissiveIntensity":0.26}},
  'woren-poison': {"archetype":"toxic","label":"Baśniowy Jad","pattern":"bubbles","aura":"toxic-bubbles","primaryColor":"#6b21a8","secondaryColor":"#d9f99d","glowColor":"#a3e635","darkColor":"#3b0764","trailColor":"#84cc16","weaponColor":"#84cc16","headbandColor":"#84cc16","leafColor":"#84cc16","gradTop":"#9333ea","gradBot":"#3b0764","outlineColor":"#3b0764","stageTint":"rgba(107, 33, 168, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","material":{"emissive":"#65a30d","emissiveIntensity":0.34}},
  'woren-galaxy': {"archetype":"galaxy","label":"Purpurowa Mgławica","pattern":"stars","aura":"star-orbit","primaryColor":"#4c1d95","secondaryColor":"#e9d5ff","glowColor":"#f43f5e","darkColor":"#1e1b4b","trailColor":"#f43f5e","weaponColor":"#c084fc","headbandColor":"#f43f5e","leafColor":"#f43f5e","gradTop":"#7c3aed","gradBot":"#1e1b4b","outlineColor":"#1e1b4b","stageTint":"rgba(76, 29, 149, 0.24)","stageRing":"rgba(244, 63, 94, 0.58)","material":{"roughness":0.16,"metalness":0.44,"emissive":"#6d28d9","emissiveIntensity":0.38}},
  'woren-gold': {"archetype":"gold","label":"Szczere Złoto 24K","pattern":"sparkles","aura":"gold-halo","primaryColor":"#facc15","secondaryColor":"#fef9c3","glowColor":"#fde047","darkColor":"#713f12","trailColor":"#eab308","weaponColor":"#eab308","headbandColor":"#eab308","leafColor":"#eab308","gradTop":"#fef9c3","gradBot":"#b45309","outlineColor":"#713f12","stageTint":"rgba(250, 204, 21, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.12,"metalness":0.88,"emissive":"#eab308","emissiveIntensity":0.28}},
  'woren-hyper': {"archetype":"hyper","label":"Szmaragdowa Zorza","pattern":"prism","aura":"leaf-orbit","primaryColor":"#10b981","secondaryColor":"#f472b6","glowColor":"#f59e0b","darkColor":"#064e3b","trailColor":"#10b981","weaponColor":"#f472b6","headbandColor":"#f59e0b","leafColor":"#fde047","gradTop":"#34d399","gradBot":"#be185d","outlineColor":"#064e3b","stageTint":"rgba(16, 185, 129, 0.24)","stageRing":"rgba(245, 158, 11, 0.58)","material":{"roughness":0.14,"metalness":0.52,"emissive":"#10b981","emissiveIntensity":0.4}},
  // MURPHY-O
  'murphy-o-mango': {"archetype":"pastel","label":"Koralowe Mango","pattern":"citrus-glow","aura":"leaf-orbit","primaryColor":"#fb7185","secondaryColor":"#fef08a","glowColor":"#facc15","darkColor":"#881337","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#16a34a","gradTop":"#fef08a","gradBot":"#e11d48","outlineColor":"#881337","stageTint":"rgba(251, 113, 133, 0.24)","stageRing":"rgba(250, 204, 21, 0.58)","material":{"roughness":0.22,"metalness":0.04,"emissive":"#fb7185","emissiveIntensity":0.14}},
  'murphy-o-pineapple': {"archetype":"nature","label":"Wakacyjny Ananas","pattern":"candy-dots","aura":"leaf-orbit","primaryColor":"#fde047","secondaryColor":"#fef9c3","glowColor":"#14b8a6","darkColor":"#854d0e","trailColor":"#0d9488","weaponColor":"#0d9488","headbandColor":"#0d9488","leafColor":"#0d9488","gradTop":"#fef9c3","gradBot":"#ca8a04","outlineColor":"#854d0e","stageTint":"rgba(253, 224, 71, 0.24)","stageRing":"rgba(20, 184, 166, 0.58)","material":{"roughness":0.28,"metalness":0.06,"emissive":"#eab308","emissiveIntensity":0.18}},
  'murphy-o-tiger': {"archetype":"martial","label":"Drapieżne Pręgi","pattern":"stripes","aura":"spark-bolts","primaryColor":"#ea580c","secondaryColor":"#fed7aa","glowColor":"#fb923c","darkColor":"#431407","trailColor":"#ea580c","weaponColor":"#18181b","headbandColor":"#18181b","leafColor":"#18181b","gradTop":"#fdba74","gradBot":"#9a3412","outlineColor":"#431407","stageTint":"rgba(234, 88, 12, 0.24)","stageRing":"rgba(251, 146, 60, 0.58)","material":{"roughness":0.34,"metalness":0.12,"emissive":"#c2410c","emissiveIntensity":0.22}},
  'murphy-o-coconut': {"archetype":"chalk","label":"Orzechowa Skorupa","pattern":"brushed-metal","aura":"leaf-orbit","primaryColor":"#78350f","secondaryColor":"#f8fafc","glowColor":"#fef3c7","darkColor":"#291509","trailColor":"#15803d","weaponColor":"#f8fafc","headbandColor":"#15803d","leafColor":"#15803d","gradTop":"#a16207","gradBot":"#451a03","outlineColor":"#291509","stageTint":"rgba(120, 53, 15, 0.24)","stageRing":"rgba(254, 243, 199, 0.58)","material":{"roughness":0.68,"metalness":0.08,"emissive":"#78350f","emissiveIntensity":0.12}},
  'murphy-o-glacier': {"archetype":"frost","label":"Krystaliczny Mróz","pattern":"frost-facets","aura":"frost-crystals","primaryColor":"#7dd3fc","secondaryColor":"#f0f9ff","glowColor":"#38bdf8","darkColor":"#0c4a6e","trailColor":"#38bdf8","weaponColor":"#0284c7","headbandColor":"#0284c7","leafColor":"#bae6fd","gradTop":"#f0f9ff","gradBot":"#0284c7","outlineColor":"#0c4a6e","stageTint":"rgba(56, 189, 248, 0.24)","stageRing":"rgba(125, 211, 252, 0.62)","attackStyle":"frost-glide","projAddon":"ice","material":{"roughness":0.12,"metalness":0.34,"emissive":"#0284c7","emissiveIntensity":0.28}},
  'murphy-o-obsidian': {"archetype":"shadow","label":"Wulkaniczny Obsydian","pattern":"obsidian-shards","aura":"shadow-wisps","primaryColor":"#1c1917","secondaryColor":"#fda4af","glowColor":"#f43f5e","darkColor":"#09090b","trailColor":"#e11d48","weaponColor":"#e11d48","headbandColor":"#e11d48","leafColor":"#e11d48","gradTop":"#44403c","gradBot":"#09090b","outlineColor":"#09090b","stageTint":"rgba(28, 25, 23, 0.24)","stageRing":"rgba(244, 63, 94, 0.58)","material":{"roughness":0.16,"metalness":0.66,"emissive":"#be123c","emissiveIntensity":0.34}},
  'murphy-o-shogun': {"archetype":"gold","label":"Zbroja Shoguna","pattern":"flames","aura":"gold-halo","primaryColor":"#b91c1c","secondaryColor":"#fef08a","glowColor":"#facc15","darkColor":"#450a0a","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#ef4444","gradBot":"#450a0a","outlineColor":"#450a0a","stageTint":"rgba(185, 28, 28, 0.28)","stageRing":"rgba(250, 204, 21, 0.72)","attackStyle":"royal-sweep","projAddon":"gold","material":{"roughness":0.16,"metalness":0.76,"emissive":"#b91c1c","emissiveIntensity":0.3}},
  'murphy-o-hyper': {"archetype":"flame","label":"Słoneczna Supernowa","pattern":"energy-veins","aura":"ember-crown","primaryColor":"#fff7ed","secondaryColor":"#facc15","glowColor":"#fb923c","darkColor":"#7c2d12","trailColor":"#facc15","weaponColor":"#f97316","headbandColor":"#f97316","leafColor":"#f97316","gradTop":"#ffffff","gradBot":"#ea580c","outlineColor":"#7c2d12","stageTint":"rgba(255, 247, 237, 0.24)","stageRing":"rgba(251, 146, 60, 0.58)","attackStyle":"hyper-overdrive","projAddon":"flame","flameWick":true,"material":{"roughness":0.12,"metalness":0.25,"emissive":"#f97316","emissiveIntensity":0.56}},
  'murphy-o-hyper-nova': {"archetype":"hyper","label":"Astralny Pryzmat","pattern":"prism","aura":"hyper-prism","primaryColor":"#4f46e5","secondaryColor":"#f0abfc","glowColor":"#22d3ee","darkColor":"#1e1b4b","trailColor":"#22d3ee","weaponColor":"#f0abfc","headbandColor":"#22d3ee","leafColor":"#f0abfc","gradTop":"#818cf8","gradBot":"#1e1b4b","outlineColor":"#1e1b4b","stageTint":"rgba(79, 70, 229, 0.28)","stageRing":"rgba(34, 211, 238, 0.72)","attackStyle":"hyper-overdrive","projAddon":"hyper","material":{"roughness":0.1,"metalness":0.62,"emissive":"#4f46e5","emissiveIntensity":0.5}},
  // MURPHY-JR
  'murphy-jr-pomelo': {"archetype":"pastel","label":"Świeże Pomelo","pattern":"citrus-glow","aura":"leaf-orbit","primaryColor":"#bef264","secondaryColor":"#fef9c3","glowColor":"#a3e635","darkColor":"#365314","trailColor":"#65a30d","weaponColor":"#65a30d","headbandColor":"#65a30d","leafColor":"#4d7c0f","gradTop":"#ecfccb","gradBot":"#65a30d","outlineColor":"#365314","stageTint":"rgba(190, 242, 100, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","material":{"roughness":0.24,"metalness":0.04,"emissive":"#84cc16","emissiveIntensity":0.14}},
  'murphy-jr-flame': {"archetype":"flame","label":"Żywy Płomień","pattern":"flames","aura":"fire-ring","primaryColor":"#f97316","secondaryColor":"#fef08a","glowColor":"#fb923c","darkColor":"#7f1d1d","trailColor":"#dc2626","weaponColor":"#dc2626","headbandColor":"#dc2626","leafColor":"#dc2626","gradTop":"#fef08a","gradBot":"#b91c1c","outlineColor":"#7f1d1d","stageTint":"rgba(249, 115, 22, 0.24)","stageRing":"rgba(251, 146, 60, 0.58)","flameWick":true,"material":{"roughness":0.2,"metalness":0.12,"emissive":"#f97316","emissiveIntensity":0.44}},
  'murphy-jr-bee': {"archetype":"neon","label":"Miodowe Paski","pattern":"stripes","aura":"spark-bolts","primaryColor":"#facc15","secondaryColor":"#fef9c3","glowColor":"#fde047","darkColor":"#1e293b","trailColor":"#facc15","weaponColor":"#eab308","headbandColor":"#1e293b","leafColor":"#1e293b","gradTop":"#fef08a","gradBot":"#ca8a04","outlineColor":"#1e293b","stageTint":"rgba(250, 204, 21, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.24,"metalness":0.1,"emissive":"#eab308","emissiveIntensity":0.22}},
  'murphy-jr-candy': {"archetype":"candy","label":"Owocowa Żelka","pattern":"candy-dots","aura":"rainbow-arc","primaryColor":"#f472b6","secondaryColor":"#fce7f3","glowColor":"#f472b6","darkColor":"#9d174d","trailColor":"#facc15","weaponColor":"#ec4899","headbandColor":"#facc15","leafColor":"#4ade80","gradTop":"#fce7f3","gradBot":"#ec4899","outlineColor":"#9d174d","stageTint":"rgba(244, 114, 182, 0.24)","stageRing":"rgba(244, 114, 182, 0.58)","material":{"roughness":0.14,"metalness":0.06,"emissive":"#ec4899","emissiveIntensity":0.22}},
  'murphy-jr-ghost': {"archetype":"chalk","label":"Widmo Zeszytu","pattern":"chalk-dust","aura":"void-vortex","primaryColor":"#ecfeff","secondaryColor":"#ffffff","glowColor":"#5eead4","darkColor":"#115e59","trailColor":"#2dd4bf","weaponColor":"#2dd4bf","headbandColor":"#2dd4bf","leafColor":"#2dd4bf","gradTop":"#ffffff","gradBot":"#99f6e4","outlineColor":"#115e59","stageTint":"rgba(236, 254, 255, 0.24)","stageRing":"rgba(94, 234, 212, 0.58)","attackStyle":"cosmic-float","projAddon":"star","material":{"roughness":0.18,"metalness":0.05,"emissive":"#2dd4bf","emissiveIntensity":0.36,"transparent":true,"opacity":0.84},"anim":{"hoverY":0.22,"hoverAmp":0.09,"hopMult":0.65}},
  'murphy-jr-angel': {"archetype":"angel","label":"Niebiańskie Skrzydła","pattern":"sparkles","aura":"angel-wings","primaryColor":"#fef3c7","secondaryColor":"#ffffff","glowColor":"#fde047","darkColor":"#92400e","trailColor":"#bae6fd","weaponColor":"#fef08a","headbandColor":"#38bdf8","leafColor":"#38bdf8","gradTop":"#ffffff","gradBot":"#fde68a","outlineColor":"#92400e","stageTint":"rgba(254, 243, 199, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.18,"metalness":0.32,"emissive":"#fde047","emissiveIntensity":0.3}},
  'murphy-jr-hyper': {"archetype":"cyber","label":"Astralna Burza","pattern":"energy-veins","aura":"void-vortex","primaryColor":"#312e81","secondaryColor":"#e0f2fe","glowColor":"#22d3ee","darkColor":"#0f172a","trailColor":"#22d3ee","weaponColor":"#a78bfa","headbandColor":"#22d3ee","leafColor":"#a78bfa","gradTop":"#4f46e5","gradBot":"#0f172a","outlineColor":"#0f172a","stageTint":"rgba(34, 211, 238, 0.28)","stageRing":"rgba(139, 92, 246, 0.72)","attackStyle":"hyper-overdrive","projAddon":"bolt","flameWick":false,"material":{"roughness":0.12,"metalness":0.58,"emissive":"#38bdf8","emissiveIntensity":0.5}},
  // CARLOS
  'carlos-ketchup': {"archetype":"salsa","label":"Sos Pomidorowy","pattern":"caramel-drip","aura":"ember-crown","primaryColor":"#dc2626","secondaryColor":"#ffffff","glowColor":"#ef4444","darkColor":"#7f1d1d","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#f87171","gradBot":"#991b1b","outlineColor":"#7f1d1d","stageTint":"rgba(220, 38, 38, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","flameWick":false,"material":{"roughness":0.16,"metalness":0.04,"emissive":"#b91c1c","emissiveIntensity":0.16}},
  'carlos-mint': {"archetype":"plastic","label":"Świeża Mięta","pattern":"stripes","aura":"frost-crystals","primaryColor":"#2dd4bf","secondaryColor":"#f0fdfa","glowColor":"#5eead4","darkColor":"#0f766e","trailColor":"#06b6d4","weaponColor":"#0284c7","headbandColor":"#0d9488","leafColor":"#99f6e4","gradTop":"#ccfbf1","gradBot":"#0d9488","outlineColor":"#115e59","stageTint":"rgba(45, 212, 191, 0.26)","stageRing":"rgba(94, 234, 212, 0.66)","material":{"roughness":0.1,"metalness":0.18,"emissive":"#14b8a6","emissiveIntensity":0.28,"transparent":false,"opacity":1}},
  'carlos-mustard': {"archetype":"neon","label":"Napięcie Cytrusowe","pattern":"energy-veins","aura":"spark-bolts","primaryColor":"#facc15","secondaryColor":"#fefce8","glowColor":"#38bdf8","darkColor":"#1e3a8a","trailColor":"#38bdf8","weaponColor":"#2563eb","headbandColor":"#1d4ed8","leafColor":"#38bdf8","gradTop":"#fef08a","gradBot":"#1d4ed8","outlineColor":"#1e3a8a","stageTint":"rgba(250, 204, 21, 0.28)","stageRing":"rgba(56, 189, 248, 0.7)","projAddon":"bolt","material":{"roughness":0.14,"metalness":0.32,"emissive":"#0284c7","emissiveIntensity":0.34}},
  'carlos-honey': {"archetype":"caramel","label":"Plaster Miodu","pattern":"emerald-hex","aura":"gold-halo","primaryColor":"#f59e0b","secondaryColor":"#fef3c7","glowColor":"#fbbf24","darkColor":"#78350f","trailColor":"#92400e","weaponColor":"#fbbf24","headbandColor":"#92400e","leafColor":"#92400e","gradTop":"#fde68a","gradBot":"#b45309","outlineColor":"#78350f","stageTint":"rgba(245, 158, 11, 0.24)","stageRing":"rgba(251, 191, 36, 0.58)","material":{"roughness":0.14,"metalness":0.28,"emissive":"#d97706","emissiveIntensity":0.26}},
  'carlos-berry': {"archetype":"candy","label":"Brokatowa Jagoda","pattern":"bubbles","aura":"star-orbit","primaryColor":"#7e22ce","secondaryColor":"#f3e8ff","glowColor":"#e879f9","darkColor":"#4c1d95","trailColor":"#e879f9","weaponColor":"#e879f9","headbandColor":"#e879f9","leafColor":"#e879f9","gradTop":"#c084fc","gradBot":"#581c87","outlineColor":"#4c1d95","stageTint":"rgba(126, 34, 206, 0.24)","stageRing":"rgba(232, 121, 249, 0.58)","material":{"roughness":0.14,"metalness":0.22,"emissive":"#9333ea","emissiveIntensity":0.34}},
  'carlos-potion': {"archetype":"crystal","label":"Fiolka Alchemika","pattern":"energy-veins","aura":"toxic-bubbles","primaryColor":"#14b8a6","secondaryColor":"#ccfbf1","glowColor":"#ec4899","darkColor":"#134e4a","trailColor":"#14b8a6","weaponColor":"#2dd4bf","headbandColor":"#ec4899","leafColor":"#ec4899","gradTop":"#5eead4","gradBot":"#0f766e","outlineColor":"#134e4a","stageTint":"rgba(20, 184, 166, 0.24)","stageRing":"rgba(236, 72, 153, 0.58)","material":{"roughness":0.1,"metalness":0.28,"emissive":"#14b8a6","emissiveIntensity":0.38}},
  'carlos-hyper': {"archetype":"hyper","label":"Kwantowy Żel","pattern":"prism","aura":"hyper-prism","primaryColor":"#06b6d4","secondaryColor":"#e0f2fe","glowColor":"#22d3ee","darkColor":"#164e63","trailColor":"#a855f7","weaponColor":"#a855f7","headbandColor":"#a855f7","leafColor":"#a855f7","gradTop":"#67e8f9","gradBot":"#6b21a8","outlineColor":"#164e63","stageTint":"rgba(6, 182, 212, 0.24)","stageRing":"rgba(34, 211, 238, 0.58)","material":{"roughness":0.12,"metalness":0.48,"emissive":"#06b6d4","emissiveIntensity":0.48}},
  // CLAYTOM
  'claytom-pastel': {"archetype":"pastel","label":"Liliowy Wosk","pattern":"chalk-dust","aura":"rainbow-arc","primaryColor":"#d8b4fe","secondaryColor":"#fef08a","glowColor":"#c084fc","darkColor":"#6b21a8","trailColor":"#fb923c","weaponColor":"#fb923c","headbandColor":"#fb923c","leafColor":"#fb923c","gradTop":"#fef08a","gradBot":"#a855f7","outlineColor":"#6b21a8","stageTint":"rgba(216, 180, 254, 0.24)","stageRing":"rgba(192, 132, 252, 0.58)","material":{"roughness":0.48,"metalness":0.04,"emissive":"#a855f7","emissiveIntensity":0.14}},
  'claytom-hazard': {"archetype":"plastic","label":"Strefa Budowy","pattern":"stripes","aura":"spark-bolts","primaryColor":"#f97316","secondaryColor":"#fef08a","glowColor":"#facc15","darkColor":"#1e293b","trailColor":"#f59e0b","weaponColor":"#ea580c","headbandColor":"#0f172a","leafColor":"#facc15","gradTop":"#fde047","gradBot":"#c2410c","outlineColor":"#1e293b","stageTint":"rgba(249, 115, 22, 0.28)","stageRing":"rgba(250, 204, 21, 0.66)","material":{"roughness":0.24,"metalness":0.22,"emissive":"#ea580c","emissiveIntensity":0.28,"transparent":false,"opacity":1}},
  'claytom-marble': {"archetype":"chalk","label":"Antyczny Marmur","pattern":"obsidian-shards","aura":"crystal-shards","primaryColor":"#e2e8f0","secondaryColor":"#ffffff","glowColor":"#cbd5e1","darkColor":"#334155","trailColor":"#475569","weaponColor":"#94a3b8","headbandColor":"#475569","leafColor":"#475569","gradTop":"#ffffff","gradBot":"#94a3b8","outlineColor":"#334155","stageTint":"rgba(226, 232, 240, 0.24)","stageRing":"rgba(203, 213, 225, 0.58)","material":{"roughness":0.28,"metalness":0.18,"emissive":"#64748b","emissiveIntensity":0.1}},
  'claytom-steel': {"archetype":"steel","label":"Tytanowy Pancerz","pattern":"brushed-metal","aura":"cyber-ring","primaryColor":"#cbd5e1","secondaryColor":"#f8fafc","glowColor":"#38bdf8","darkColor":"#0f172a","trailColor":"#3b82f6","weaponColor":"#3b82f6","headbandColor":"#3b82f6","leafColor":"#3b82f6","gradTop":"#f8fafc","gradBot":"#475569","outlineColor":"#0f172a","stageTint":"rgba(203, 213, 225, 0.24)","stageRing":"rgba(56, 189, 248, 0.58)","material":{"roughness":0.2,"metalness":0.82,"emissive":"#0284c7","emissiveIntensity":0.18}},
  'claytom-thunder': {"archetype":"neon","label":"Wysokie Napięcie","pattern":"energy-veins","aura":"spark-bolts","primaryColor":"#1e3a8a","secondaryColor":"#38bdf8","glowColor":"#fde047","darkColor":"#172554","trailColor":"#facc15","weaponColor":"#fde047","headbandColor":"#fde047","leafColor":"#fde047","gradTop":"#3b82f6","gradBot":"#0f172a","outlineColor":"#172554","stageTint":"rgba(30, 58, 138, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.2,"metalness":0.45,"emissive":"#2563eb","emissiveIntensity":0.36}},
  'claytom-sensei': {"archetype":"martial","label":"Karmazynowy Wojownik","pattern":"flames","aura":"ember-crown","primaryColor":"#991b1b","secondaryColor":"#fef3c7","glowColor":"#fbbf24","darkColor":"#450a0a","trailColor":"#f59e0b","weaponColor":"#f59e0b","headbandColor":"#f59e0b","leafColor":"#f59e0b","gradTop":"#ef4444","gradBot":"#450a0a","outlineColor":"#450a0a","stageTint":"rgba(153, 27, 27, 0.24)","stageRing":"rgba(251, 191, 36, 0.58)","material":{"roughness":0.28,"metalness":0.34,"emissive":"#b91c1c","emissiveIntensity":0.26}},
  'claytom-hyper': {"archetype":"crystal","label":"Różowy Kwarc","pattern":"frost-facets","aura":"crystal-shards","primaryColor":"#fda4af","secondaryColor":"#fff1f2","glowColor":"#60a5fa","darkColor":"#1e3a8a","trailColor":"#fb7185","weaponColor":"#3b82f6","headbandColor":"#2563eb","leafColor":"#2563eb","gradTop":"#fff1f2","gradBot":"#e11d48","outlineColor":"#1e3a8a","stageTint":"rgba(253, 164, 175, 0.24)","stageRing":"rgba(96, 165, 250, 0.58)","attackStyle":"hyper-overdrive","material":{"roughness":0.08,"metalness":0.42,"emissive":"#f43f5e","emissiveIntensity":0.38}},
  // LINER
  'liner-cork': {"archetype":"chalk","label":"Klasowy Korek","pattern":"chalk-dust","aura":"leaf-orbit","primaryColor":"#d6a46c","secondaryColor":"#fef3c7","glowColor":"#d97706","darkColor":"#451a03","trailColor":"#92400e","weaponColor":"#92400e","headbandColor":"#92400e","leafColor":"#92400e","gradTop":"#fde68a","gradBot":"#92400e","outlineColor":"#451a03","stageTint":"rgba(214, 164, 108, 0.24)","stageRing":"rgba(217, 119, 6, 0.58)","material":{"roughness":0.88,"metalness":0,"emissive":"#92400e","emissiveIntensity":0.06}},
  'liner-plastic': {"archetype":"plastic","label":"Szkolny Akryl","pattern":"brushed-metal","aura":"crystal-shards","primaryColor":"#7dd3fc","secondaryColor":"#e0f2fe","glowColor":"#38bdf8","darkColor":"#0369a1","trailColor":"#0284c7","weaponColor":"#0284c7","headbandColor":"#0284c7","leafColor":"#0284c7","gradTop":"#e0f2fe","gradBot":"#0284c7","outlineColor":"#0369a1","stageTint":"rgba(125, 211, 252, 0.24)","stageRing":"rgba(56, 189, 248, 0.58)","material":{"roughness":0.12,"metalness":0.24,"emissive":"#0284c7","emissiveIntensity":0.2}},
  'liner-tailor': {"archetype":"pastel","label":"Centymetr Krawca","pattern":"stripes","aura":"rainbow-arc","primaryColor":"#fef08a","secondaryColor":"#1e293b","glowColor":"#f43f5e","darkColor":"#1e293b","trailColor":"#e11d48","weaponColor":"#e11d48","headbandColor":"#e11d48","leafColor":"#e11d48","gradTop":"#fef9c3","gradBot":"#eab308","outlineColor":"#1e293b","stageTint":"rgba(254, 240, 138, 0.24)","stageRing":"rgba(244, 63, 94, 0.58)","material":{"roughness":0.42,"metalness":0.04,"emissive":"#ca8a04","emissiveIntensity":0.14}},
  'liner-bamboo': {"archetype":"nature","label":"Bambus Zen","pattern":"emerald-hex","aura":"leaf-orbit","primaryColor":"#22c55e","secondaryColor":"#fef08a","glowColor":"#86efac","darkColor":"#14532d","trailColor":"#15803d","weaponColor":"#eab308","headbandColor":"#166534","leafColor":"#4ade80","gradTop":"#bbf7d0","gradBot":"#14532d","outlineColor":"#14532d","stageTint":"rgba(34, 197, 94, 0.26)","stageRing":"rgba(250, 204, 21, 0.58)","material":{"roughness":0.22,"metalness":0.18,"emissive":"#16a34a","emissiveIntensity":0.26}},
  'liner-blueprint': {"archetype":"cyber","label":"Rysunek Techniczny","pattern":"circuits","aura":"cyber-ring","primaryColor":"#1d4ed8","secondaryColor":"#93c5fd","glowColor":"#93c5fd","darkColor":"#172554","trailColor":"#3b82f6","weaponColor":"#ffffff","headbandColor":"#f8fafc","leafColor":"#f8fafc","gradTop":"#2563eb","gradBot":"#1e3a8a","outlineColor":"#172554","stageTint":"rgba(29, 78, 216, 0.24)","stageRing":"rgba(147, 197, 253, 0.58)","material":{"roughness":0.24,"metalness":0.36,"emissive":"#1d4ed8","emissiveIntensity":0.32}},
  'liner-ruby': {"archetype":"crystal","label":"Szlifowany Rubin","pattern":"frost-facets","aura":"crystal-shards","primaryColor":"#be123c","secondaryColor":"#ffe4e6","glowColor":"#fb7185","darkColor":"#881337","trailColor":"#fbbf24","weaponColor":"#fbbf24","headbandColor":"#fbbf24","leafColor":"#fbbf24","gradTop":"#fda4af","gradBot":"#881337","outlineColor":"#881337","stageTint":"rgba(190, 18, 60, 0.24)","stageRing":"rgba(251, 113, 133, 0.58)","material":{"roughness":0.08,"metalness":0.48,"emissive":"#e11d48","emissiveIntensity":0.34}},
  'liner-hyper': {"archetype":"neon","label":"Laser Synthwave","pattern":"rainbow","aura":"cyber-ring","primaryColor":"#c026d3","secondaryColor":"#312e81","glowColor":"#a3e635","darkColor":"#312e81","trailColor":"#e879f9","weaponColor":"#a3e635","headbandColor":"#a3e635","leafColor":"#a3e635","gradTop":"#e879f9","gradBot":"#312e81","outlineColor":"#312e81","stageTint":"rgba(192, 38, 211, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","attackStyle":"hyper-overdrive","projAddon":"cyber","material":{"roughness":0.14,"metalness":0.56,"emissive":"#a21caf","emissiveIntensity":0.44}},
  // SENSEI-EKIERKA
  'ekierka-origami': {"archetype":"chalk","label":"Sztuka Origami","pattern":"chalk-dust","aura":"leaf-orbit","primaryColor":"#f5f5f4","secondaryColor":"#e7e5e4","glowColor":"#ef4444","darkColor":"#44403c","trailColor":"#dc2626","weaponColor":"#dc2626","headbandColor":"#dc2626","leafColor":"#dc2626","gradTop":"#ffffff","gradBot":"#d6d3d1","outlineColor":"#44403c","stageTint":"rgba(245, 245, 244, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","material":{"roughness":0.78,"metalness":0,"emissive":"#e7e5e4","emissiveIntensity":0.08}},
  'ekierka-matcha': {"archetype":"pastel","label":"Ceramika Matcha","pattern":"citrus-glow","aura":"leaf-orbit","primaryColor":"#84cc16","secondaryColor":"#ecfccb","glowColor":"#bef264","darkColor":"#365314","trailColor":"#365314","weaponColor":"#365314","headbandColor":"#365314","leafColor":"#365314","gradTop":"#d9f99d","gradBot":"#4d7c0f","outlineColor":"#365314","stageTint":"rgba(132, 204, 22, 0.24)","stageRing":"rgba(190, 242, 100, 0.58)","material":{"roughness":0.34,"metalness":0.06,"emissive":"#65a30d","emissiveIntensity":0.14}},
  'ekierka-violet': {"archetype":"crystal","label":"Fioletowy Ametyst","pattern":"prism","aura":"crystal-shards","primaryColor":"#8b5cf6","secondaryColor":"#f5f3ff","glowColor":"#c084fc","darkColor":"#4c1d95","trailColor":"#8b5cf6","weaponColor":"#c4b5fd","headbandColor":"#c4b5fd","leafColor":"#c4b5fd","gradTop":"#ddd6fe","gradBot":"#5b21b6","outlineColor":"#4c1d95","stageTint":"rgba(139, 92, 246, 0.24)","stageRing":"rgba(192, 132, 252, 0.58)","material":{"roughness":0.12,"metalness":0.32,"emissive":"#7c3aed","emissiveIntensity":0.28}},
  'ekierka-sakura': {"archetype":"sakura","label":"Wiśniowe Dojo","pattern":"petals","aura":"sakura-orbit","primaryColor":"#f9a8d4","secondaryColor":"#fdf2f8","glowColor":"#f472b6","darkColor":"#9d174d","trailColor":"#db2777","weaponColor":"#db2777","headbandColor":"#db2777","leafColor":"#db2777","gradTop":"#fdf2f8","gradBot":"#ec4899","outlineColor":"#9d174d","stageTint":"rgba(249, 168, 212, 0.24)","stageRing":"rgba(244, 114, 182, 0.58)","material":{"roughness":0.26,"metalness":0.1,"emissive":"#ec4899","emissiveIntensity":0.22}},
  'ekierka-shadow': {"archetype":"shadow","label":"Cień Zmierzchu","pattern":"obsidian-shards","aura":"shadow-wisps","primaryColor":"#334155","secondaryColor":"#0f172a","glowColor":"#f43f5e","darkColor":"#09090b","trailColor":"#e11d48","weaponColor":"#e11d48","headbandColor":"#e11d48","leafColor":"#e11d48","gradTop":"#64748b","gradBot":"#09090b","outlineColor":"#09090b","stageTint":"rgba(51, 65, 85, 0.24)","stageRing":"rgba(244, 63, 94, 0.58)","material":{"roughness":0.22,"metalness":0.54,"emissive":"#e11d48","emissiveIntensity":0.28}},
  'ekierka-jade': {"archetype":"nature","label":"Cesarski Nefryt","pattern":"emerald-hex","aura":"leaf-orbit","primaryColor":"#059669","secondaryColor":"#a7f3d0","glowColor":"#34d399","darkColor":"#064e3b","trailColor":"#fb7185","weaponColor":"#fb7185","headbandColor":"#fb7185","leafColor":"#fb7185","gradTop":"#6ee7b7","gradBot":"#065f46","outlineColor":"#064e3b","stageTint":"rgba(5, 150, 105, 0.24)","stageRing":"rgba(52, 211, 153, 0.58)","attackStyle":"martial-spin","projAddon":"rune","material":{"roughness":0.16,"metalness":0.42,"emissive":"#059669","emissiveIntensity":0.26}},
  'ekierka-hyper': {"archetype":"galaxy","label":"Gwiezdne Astrolabium","pattern":"stars","aura":"void-vortex","primaryColor":"#1e1b4b","secondaryColor":"#38bdf8","glowColor":"#facc15","darkColor":"#0f172a","trailColor":"#38bdf8","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#312e81","gradBot":"#020617","outlineColor":"#0f172a","stageTint":"rgba(30, 27, 75, 0.24)","stageRing":"rgba(250, 204, 21, 0.58)","attackStyle":"hyper-overdrive","projAddon":"star","material":{"roughness":0.14,"metalness":0.68,"emissive":"#4338ca","emissiveIntensity":0.46}},
  // DOUBLEMARK
  'doublemark-chalk': {"archetype":"chalk","label":"Pył Tablicy","pattern":"chalk-dust","aura":"star-orbit","primaryColor":"#f1f5f9","secondaryColor":"#cbd5e1","glowColor":"#cbd5e1","darkColor":"#1e293b","trailColor":"#334155","weaponColor":"#334155","headbandColor":"#334155","leafColor":"#334155","gradTop":"#ffffff","gradBot":"#64748b","outlineColor":"#1e293b","stageTint":"rgba(241, 245, 249, 0.24)","stageRing":"rgba(203, 213, 225, 0.58)","material":{"roughness":0.84,"metalness":0.02,"emissive":"#94a3b8","emissiveIntensity":0.08}},
  'doublemark-watermelon': {"archetype":"nature","label":"Letni Arbuz","pattern":"candy-dots","aura":"leaf-orbit","primaryColor":"#fb7185","secondaryColor":"#fecdd3","glowColor":"#fb7185","darkColor":"#14532d","trailColor":"#16a34a","weaponColor":"#16a34a","headbandColor":"#16a34a","leafColor":"#16a34a","gradTop":"#fda4af","gradBot":"#16a34a","outlineColor":"#14532d","stageTint":"rgba(251, 113, 133, 0.24)","stageRing":"rgba(251, 113, 133, 0.58)","material":{"roughness":0.22,"metalness":0.04,"emissive":"#e11d48","emissiveIntensity":0.14}},
  'doublemark-zebra': {"archetype":"steel","label":"Kontrastowy Tusz","pattern":"stripes","aura":"shadow-wisps","primaryColor":"#f8fafc","secondaryColor":"#94a3b8","glowColor":"#94a3b8","darkColor":"#09090b","trailColor":"#334155","weaponColor":"#0f172a","headbandColor":"#09090b","leafColor":"#09090b","gradTop":"#ffffff","gradBot":"#1e293b","outlineColor":"#09090b","stageTint":"rgba(248, 250, 252, 0.24)","stageRing":"rgba(148, 163, 184, 0.58)","material":{"roughness":0.3,"metalness":0.18,"emissive":"#334155","emissiveIntensity":0.12}},
  'doublemark-pastel': {"archetype":"neon","label":"Neonowy Zakreślacz","pattern":"citrus-glow","aura":"spark-bolts","primaryColor":"#ec4899","secondaryColor":"#fbcfe8","glowColor":"#fde047","darkColor":"#831843","trailColor":"#ec4899","weaponColor":"#fde047","headbandColor":"#fde047","leafColor":"#fde047","gradTop":"#fde047","gradBot":"#db2777","outlineColor":"#831843","stageTint":"rgba(236, 72, 153, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.18,"metalness":0.08,"emissive":"#ec4899","emissiveIntensity":0.36}},
  'doublemark-graffiti': {"archetype":"rainbow","label":"Uliczne Graffiti","pattern":"rainbow","aura":"rainbow-arc","primaryColor":"#d946ef","secondaryColor":"#f5d0fe","glowColor":"#a3e635","darkColor":"#701a75","trailColor":"#e879f9","weaponColor":"#84cc16","headbandColor":"#84cc16","leafColor":"#84cc16","gradTop":"#f0abfc","gradBot":"#a21caf","outlineColor":"#701a75","stageTint":"rgba(217, 70, 239, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","material":{"roughness":0.18,"metalness":0.24,"emissive":"#d946ef","emissiveIntensity":0.3}},
  'doublemark-eclipse': {"archetype":"void","label":"Pierścień Zaćmienia","pattern":"stars","aura":"void-vortex","primaryColor":"#312e81","secondaryColor":"#fbbf24","glowColor":"#ef4444","darkColor":"#1e1b4b","trailColor":"#f59e0b","weaponColor":"#ef4444","headbandColor":"#ef4444","leafColor":"#ef4444","gradTop":"#4338ca","gradBot":"#09090b","outlineColor":"#1e1b4b","stageTint":"rgba(49, 46, 129, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","material":{"roughness":0.18,"metalness":0.44,"emissive":"#b91c1c","emissiveIntensity":0.38}},
  'doublemark-royal': {"archetype":"gold","label":"Cesarski Aksamit","pattern":"sparkles","aura":"gold-halo","primaryColor":"#881337","secondaryColor":"#fef08a","glowColor":"#facc15","darkColor":"#450a0a","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#10b981","gradTop":"#be123c","gradBot":"#450a0a","outlineColor":"#450a0a","stageTint":"rgba(190, 18, 60, 0.28)","stageRing":"rgba(250, 204, 21, 0.76)","attackStyle":"royal-sweep","projAddon":"gold","material":{"roughness":0.14,"metalness":0.86,"emissive":"#be123c","emissiveIntensity":0.34}},
  'doublemark-hyper': {"archetype":"cyber","label":"Kobaltowy Cesarz","pattern":"circuits","aura":"cyber-ring","primaryColor":"#1e3a8a","secondaryColor":"#38bdf8","glowColor":"#facc15","darkColor":"#0f172a","trailColor":"#38bdf8","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#38bdf8","gradTop":"#2563eb","gradBot":"#0f172a","outlineColor":"#0f172a","stageTint":"rgba(30, 58, 138, 0.3)","stageRing":"rgba(250, 204, 21, 0.7)","attackStyle":"hyper-overdrive","projAddon":"bolt","material":{"roughness":0.12,"metalness":0.66,"emissive":"#1d4ed8","emissiveIntensity":0.48}},
  'doublemark-hyper-omni': {"archetype":"galaxy","label":"Kwantowy Impuls","pattern":"energy-veins","aura":"hyper-prism","primaryColor":"#06b6d4","secondaryColor":"#fef08a","glowColor":"#e879f9","darkColor":"#0f172a","trailColor":"#22d3ee","weaponColor":"#e879f9","headbandColor":"#fef08a","leafColor":"#22d3ee","gradTop":"#67e8f9","gradBot":"#701a75","outlineColor":"#0f172a","stageTint":"rgba(6, 182, 212, 0.26)","stageRing":"rgba(232, 121, 249, 0.72)","attackStyle":"hyper-overdrive","projAddon":"hyper","material":{"roughness":0.1,"metalness":0.6,"emissive":"#0891b2","emissiveIntensity":0.5}},
  // CIRCLE-MASTER
  'circle-brass': {"archetype":"steel","label":"Warsztat Zegarmistrza","pattern":"brushed-metal","aura":"spark-bolts","primaryColor":"#a16207","secondaryColor":"#fde68a","glowColor":"#eab308","darkColor":"#451a03","trailColor":"#451a03","weaponColor":"#ca8a04","headbandColor":"#451a03","leafColor":"#451a03","gradTop":"#fde68a","gradBot":"#713f12","outlineColor":"#451a03","stageTint":"rgba(161, 98, 7, 0.24)","stageRing":"rgba(234, 179, 8, 0.58)","material":{"roughness":0.28,"metalness":0.78,"emissive":"#78350f","emissiveIntensity":0.12}},
  'circle-copper': {"archetype":"caramel","label":"Nitowana Miedź","pattern":"circuits","aura":"ember-crown","primaryColor":"#c2410c","secondaryColor":"#fed7aa","glowColor":"#f59e0b","darkColor":"#431407","trailColor":"#f59e0b","weaponColor":"#f59e0b","headbandColor":"#f59e0b","leafColor":"#f59e0b","gradTop":"#fb923c","gradBot":"#7c2d12","outlineColor":"#431407","stageTint":"rgba(194, 65, 12, 0.24)","stageRing":"rgba(245, 158, 11, 0.58)","material":{"roughness":0.24,"metalness":0.76,"emissive":"#c2410c","emissiveIntensity":0.2}},
  'circle-emerald': {"archetype":"nature","label":"Rycerski Szmaragd","pattern":"emerald-hex","aura":"crystal-shards","primaryColor":"#10b981","secondaryColor":"#d1fae5","glowColor":"#34d399","darkColor":"#064e3b","trailColor":"#064e3b","weaponColor":"#10b981","headbandColor":"#064e3b","leafColor":"#064e3b","gradTop":"#6ee7b7","gradBot":"#065f46","outlineColor":"#064e3b","stageTint":"rgba(16, 185, 129, 0.24)","stageRing":"rgba(52, 211, 153, 0.58)","material":{"roughness":0.16,"metalness":0.62,"emissive":"#059669","emissiveIntensity":0.24}},
  'circle-vampire': {"archetype":"shadow","label":"Szkarłatny Hrabia","pattern":"obsidian-shards","aura":"fire-ring","primaryColor":"#881337","secondaryColor":"#fecdd3","glowColor":"#f43f5e","darkColor":"#4c0519","trailColor":"#9f1239","weaponColor":"#be123c","headbandColor":"#09090b","leafColor":"#09090b","gradTop":"#be123c","gradBot":"#09090b","outlineColor":"#4c0519","stageTint":"rgba(136, 19, 55, 0.24)","stageRing":"rgba(244, 63, 94, 0.58)","material":{"roughness":0.22,"metalness":0.42,"emissive":"#9f1239","emissiveIntensity":0.34}},
  'circle-void': {"archetype":"void","label":"Wektor Pustki","pattern":"stars","aura":"void-vortex","primaryColor":"#6d28d9","secondaryColor":"#ddd6fe","glowColor":"#c084fc","darkColor":"#2e1065","trailColor":"#f43f5e","weaponColor":"#f43f5e","headbandColor":"#f43f5e","leafColor":"#f43f5e","gradTop":"#8b5cf6","gradBot":"#1e1b4b","outlineColor":"#2e1065","stageTint":"rgba(109, 40, 217, 0.24)","stageRing":"rgba(192, 132, 252, 0.58)","material":{"roughness":0.16,"metalness":0.5,"emissive":"#7c3aed","emissiveIntensity":0.42}},
  'circle-moon': {"archetype":"angel","label":"Blask Pełni","pattern":"sparkles","aura":"star-orbit","primaryColor":"#e2e8f0","secondaryColor":"#ffffff","glowColor":"#a5b4fc","darkColor":"#312e81","trailColor":"#818cf8","weaponColor":"#e2e8f0","headbandColor":"#6366f1","leafColor":"#6366f1","gradTop":"#ffffff","gradBot":"#64748b","outlineColor":"#312e81","stageTint":"rgba(226, 232, 240, 0.24)","stageRing":"rgba(165, 180, 252, 0.58)","material":{"roughness":0.14,"metalness":0.64,"emissive":"#6366f1","emissiveIntensity":0.26}},
  'circle-hyper': {"archetype":"cyber","label":"Wir Plazmy","pattern":"energy-veins","aura":"void-vortex","primaryColor":"#e11d48","secondaryColor":"#ffe4e6","glowColor":"#22d3ee","darkColor":"#4c0519","trailColor":"#f43f5e","weaponColor":"#22d3ee","headbandColor":"#22d3ee","leafColor":"#22d3ee","gradTop":"#fb7185","gradBot":"#0891b2","outlineColor":"#4c0519","stageTint":"rgba(225, 29, 72, 0.24)","stageRing":"rgba(34, 211, 238, 0.58)","attackStyle":"hyper-overdrive","projAddon":"hyper","material":{"roughness":0.12,"metalness":0.68,"emissive":"#e11d48","emissiveIntensity":0.46}},
  // KREGIELON
  'kregielon-moss': {"archetype":"nature","label":"Kamień i Mech","pattern":"chalk-dust","aura":"leaf-orbit","primaryColor":"#57534e","secondaryColor":"#d6d3d1","glowColor":"#4ade80","darkColor":"#1c1917","trailColor":"#22c55e","weaponColor":"#22c55e","headbandColor":"#22c55e","leafColor":"#22c55e","gradTop":"#a8a29e","gradBot":"#292524","outlineColor":"#1c1917","stageTint":"rgba(87, 83, 78, 0.24)","stageRing":"rgba(74, 222, 128, 0.58)","material":{"roughness":0.86,"metalness":0.04,"emissive":"#15803d","emissiveIntensity":0.12}},
  'kregielon-pumpkin': {"archetype":"salsa","label":"Latarnia Dyni","pattern":"flames","aura":"ember-crown","primaryColor":"#ea580c","secondaryColor":"#fed7aa","glowColor":"#f97316","darkColor":"#431407","trailColor":"#451a03","weaponColor":"#fb923c","headbandColor":"#451a03","leafColor":"#451a03","gradTop":"#fb923c","gradBot":"#7c2d12","outlineColor":"#431407","stageTint":"rgba(234, 88, 12, 0.24)","stageRing":"rgba(249, 115, 22, 0.58)","flameWick":true,"material":{"roughness":0.34,"metalness":0.06,"emissive":"#ea580c","emissiveIntensity":0.28}},
  'kregielon-frost': {"archetype":"frost","label":"Arktyczny Mróz","pattern":"frost-facets","aura":"frost-crystals","primaryColor":"#bae6fd","secondaryColor":"#f0f9ff","glowColor":"#38bdf8","darkColor":"#0c4a6e","trailColor":"#0284c7","weaponColor":"#0284c7","headbandColor":"#0284c7","leafColor":"#0284c7","gradTop":"#f0f9ff","gradBot":"#0284c7","outlineColor":"#0c4a6e","stageTint":"rgba(186, 230, 253, 0.24)","stageRing":"rgba(56, 189, 248, 0.58)","material":{"roughness":0.12,"metalness":0.36,"emissive":"#0ea5e9","emissiveIntensity":0.3}},
  'kregielon-pirate': {"archetype":"martial","label":"Banda Korsarza","pattern":"stripes","aura":"spark-bolts","primaryColor":"#1e293b","secondaryColor":"#fde047","glowColor":"#f59e0b","darkColor":"#0f172a","trailColor":"#dc2626","weaponColor":"#fbbf24","headbandColor":"#dc2626","leafColor":"#dc2626","gradTop":"#334155","gradBot":"#0f172a","outlineColor":"#0f172a","stageTint":"rgba(30, 41, 59, 0.24)","stageRing":"rgba(245, 158, 11, 0.58)","material":{"emissive":"#b91c1c","emissiveIntensity":0.24}},
  'kregielon-toxic': {"archetype":"toxic","label":"Strefa Skażenia","pattern":"bubbles","aura":"toxic-bubbles","primaryColor":"#84cc16","secondaryColor":"#ecfccb","glowColor":"#a3e635","darkColor":"#14532d","trailColor":"#14532d","weaponColor":"#84cc16","headbandColor":"#14532d","leafColor":"#14532d","gradTop":"#d9f99d","gradBot":"#15803d","outlineColor":"#14532d","stageTint":"rgba(132, 204, 22, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","material":{"roughness":0.18,"metalness":0.12,"emissive":"#65a30d","emissiveIntensity":0.36}},
  'kregielon-phantom': {"archetype":"void","label":"Widmowy Ogień","pattern":"energy-veins","aura":"shadow-wisps","primaryColor":"#581c87","secondaryColor":"#f3e8ff","glowColor":"#e879f9","darkColor":"#2e1065","trailColor":"#e879f9","weaponColor":"#e879f9","headbandColor":"#e879f9","leafColor":"#e879f9","gradTop":"#9333ea","gradBot":"#1e1b4b","outlineColor":"#2e1065","stageTint":"rgba(88, 28, 135, 0.24)","stageRing":"rgba(232, 121, 249, 0.58)","material":{"roughness":0.24,"metalness":0.3,"emissive":"#a855f7","emissiveIntensity":0.42}},
  'kregielon-hyper': {"archetype":"magma","label":"Serce Wulkanu","pattern":"lava-cracks","aura":"fire-ring","primaryColor":"#292524","secondaryColor":"#fde047","glowColor":"#facc15","darkColor":"#1c1917","trailColor":"#f97316","weaponColor":"#f97316","headbandColor":"#f97316","leafColor":"#f97316","gradTop":"#57534e","gradBot":"#7f1d1d","outlineColor":"#1c1917","stageTint":"rgba(41, 37, 36, 0.24)","stageRing":"rgba(250, 204, 21, 0.58)","attackStyle":"hyper-overdrive","flameWick":true,"material":{"roughness":0.36,"metalness":0.34,"emissive":"#ea580c","emissiveIntensity":0.5}},
  // ADMIROS
  'admiros-referee': {"archetype":"steel","label":"Pasy Sędziego","pattern":"stripes","aura":"spark-bolts","primaryColor":"#f8fafc","secondaryColor":"#e2e8f0","glowColor":"#94a3b8","darkColor":"#0f172a","trailColor":"#0f172a","weaponColor":"#0f172a","headbandColor":"#0f172a","leafColor":"#0f172a","gradTop":"#ffffff","gradBot":"#cbd5e1","outlineColor":"#0f172a","stageTint":"rgba(248, 250, 252, 0.24)","stageRing":"rgba(148, 163, 184, 0.58)","material":{"roughness":0.46,"metalness":0.08,"emissive":"#334155","emissiveIntensity":0.08}},
  'admiros-chef': {"archetype":"chalk","label":"Mistrz Kuchni","pattern":"chalk-dust","aura":"ember-crown","primaryColor":"#ffffff","secondaryColor":"#f1f5f9","glowColor":"#ef4444","darkColor":"#450a0a","trailColor":"#dc2626","weaponColor":"#dc2626","headbandColor":"#dc2626","leafColor":"#dc2626","gradTop":"#ffffff","gradBot":"#e2e8f0","outlineColor":"#450a0a","stageTint":"rgba(255, 255, 255, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","material":{"roughness":0.52,"metalness":0.04,"emissive":"#dc2626","emissiveIntensity":0.1}},
  'admiros-lumber': {"archetype":"martial","label":"Leśna Flanela","pattern":"obsidian-shards","aura":"leaf-orbit","primaryColor":"#b91c1c","secondaryColor":"#fca5a5","glowColor":"#ea580c","darkColor":"#450a0a","trailColor":"#b91c1c","weaponColor":"#18181b","headbandColor":"#18181b","leafColor":"#18181b","gradTop":"#dc2626","gradBot":"#450a0a","outlineColor":"#450a0a","stageTint":"rgba(185, 28, 28, 0.24)","stageRing":"rgba(234, 88, 12, 0.58)","material":{"roughness":0.58,"metalness":0.05,"emissive":"#991b1b","emissiveIntensity":0.14}},
  'admiros-wizard': {"archetype":"galaxy","label":"Szata Maga","pattern":"stars","aura":"star-orbit","primaryColor":"#3730a3","secondaryColor":"#c7d2fe","glowColor":"#facc15","darkColor":"#1e1b4b","trailColor":"#facc15","weaponColor":"#38bdf8","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#4f46e5","gradBot":"#1e1b4b","outlineColor":"#1e1b4b","stageTint":"rgba(55, 48, 163, 0.24)","stageRing":"rgba(250, 204, 21, 0.58)","material":{"roughness":0.24,"metalness":0.32,"emissive":"#4338ca","emissiveIntensity":0.34}},
  'admiros-viking': {"archetype":"viking","label":"Runy Północy","pattern":"brushed-metal","aura":"viking-rune","primaryColor":"#9f1239","secondaryColor":"#fde68a","glowColor":"#fbbf24","darkColor":"#4c0519","trailColor":"#fbbf24","weaponColor":"#fbbf24","headbandColor":"#fbbf24","leafColor":"#fbbf24","gradTop":"#be123c","gradBot":"#4c0519","outlineColor":"#4c0519","stageTint":"rgba(159, 18, 57, 0.24)","stageRing":"rgba(251, 191, 36, 0.58)","isViking":true,"material":{"roughness":0.24,"metalness":0.74,"emissive":"#9f1239","emissiveIntensity":0.24}},
  'admiros-santa': {"archetype":"candy","label":"Świąteczna Broda","pattern":"candy-dots","aura":"frost-crystals","primaryColor":"#dc2626","secondaryColor":"#bae6fd","glowColor":"#bae6fd","darkColor":"#7f1d1d","trailColor":"#ef4444","weaponColor":"#facc15","headbandColor":"#f8fafc","leafColor":"#f8fafc","gradTop":"#ef4444","gradBot":"#991b1b","outlineColor":"#7f1d1d","stageTint":"rgba(220, 38, 38, 0.24)","stageRing":"rgba(186, 230, 253, 0.58)","material":{"roughness":0.28,"metalness":0.08,"emissive":"#b91c1c","emissiveIntensity":0.2}},
  'admiros-hyper': {"archetype":"hyper","label":"Astralna Moc","pattern":"prism","aura":"hyper-prism","primaryColor":"#7c3aed","secondaryColor":"#f0abfc","glowColor":"#38bdf8","darkColor":"#2e1065","trailColor":"#c084fc","weaponColor":"#38bdf8","headbandColor":"#38bdf8","leafColor":"#38bdf8","gradTop":"#a78bfa","gradBot":"#3b0764","outlineColor":"#2e1065","stageTint":"rgba(124, 58, 237, 0.24)","stageRing":"rgba(56, 189, 248, 0.58)","material":{"roughness":0.14,"metalness":0.54,"emissive":"#7c3aed","emissiveIntensity":0.46}},
  // TAKIS
  'takis-bbq': {"archetype":"chalk","label":"Dymne BBQ","pattern":"stripes","aura":"ember-crown","primaryColor":"#7c2d12","secondaryColor":"#fed7aa","glowColor":"#f97316","darkColor":"#431407","trailColor":"#f97316","weaponColor":"#f97316","headbandColor":"#f97316","leafColor":"#f97316","gradTop":"#c2410c","gradBot":"#431407","outlineColor":"#431407","stageTint":"rgba(124, 45, 18, 0.24)","stageRing":"rgba(249, 115, 22, 0.58)","material":{"roughness":0.56,"metalness":0.04,"emissive":"#9a3412","emissiveIntensity":0.16}},
  'takis-nacho': {"archetype":"caramel","label":"Posypka Cheddar","pattern":"chalk-dust","aura":"ember-crown","primaryColor":"#f59e0b","secondaryColor":"#fef08a","glowColor":"#fb923c","darkColor":"#78350f","trailColor":"#ea580c","weaponColor":"#b45309","headbandColor":"#d97706","leafColor":"#fde047","gradTop":"#fef08a","gradBot":"#c2410c","outlineColor":"#78350f","stageTint":"rgba(245, 158, 11, 0.28)","stageRing":"rgba(251, 146, 60, 0.64)","material":{"roughness":0.38,"metalness":0.08,"emissive":"#ea580c","emissiveIntensity":0.28}},
  'takis-fuego': {"archetype":"flame","label":"Ostre Fuego","pattern":"flames","aura":"fire-ring","primaryColor":"#dc2626","secondaryColor":"#facc15","glowColor":"#ef4444","darkColor":"#450a0a","trailColor":"#7f1d1d","weaponColor":"#7f1d1d","headbandColor":"#7f1d1d","leafColor":"#7f1d1d","gradTop":"#f87171","gradBot":"#7f1d1d","outlineColor":"#450a0a","stageTint":"rgba(220, 38, 38, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","flameWick":true,"material":{"roughness":0.22,"metalness":0.14,"emissive":"#dc2626","emissiveIntensity":0.44}},
  'takis-nitro': {"archetype":"neon","label":"Kwaśne Nitro","pattern":"citrus-glow","aura":"toxic-bubbles","primaryColor":"#84cc16","secondaryColor":"#d9f99d","glowColor":"#a3e635","darkColor":"#14532d","trailColor":"#84cc16","weaponColor":"#ef4444","headbandColor":"#ef4444","leafColor":"#ef4444","gradTop":"#bef264","gradBot":"#15803d","outlineColor":"#14532d","stageTint":"rgba(132, 204, 22, 0.24)","stageRing":"rgba(163, 230, 53, 0.58)","material":{"roughness":0.18,"metalness":0.12,"emissive":"#84cc16","emissiveIntensity":0.34}},
  'takis-cherry': {"archetype":"candy","label":"Ciemna Wiśnia","pattern":"bubbles","aura":"ember-crown","primaryColor":"#9f1239","secondaryColor":"#ffe4e6","glowColor":"#f472b6","darkColor":"#4c0519","trailColor":"#e11d48","weaponColor":"#f472b6","headbandColor":"#f472b6","leafColor":"#f472b6","gradTop":"#f43f5e","gradBot":"#4c0519","outlineColor":"#4c0519","stageTint":"rgba(159, 18, 57, 0.24)","stageRing":"rgba(244, 114, 182, 0.58)","material":{"roughness":0.22,"metalness":0.16,"emissive":"#be123c","emissiveIntensity":0.34}},
  'takis-dragon': {"archetype":"magma","label":"Żar Habanero","pattern":"lava-cracks","aura":"fire-ring","primaryColor":"#1c1917","secondaryColor":"#fb923c","glowColor":"#f97316","darkColor":"#1c1917","trailColor":"#ef4444","weaponColor":"#ef4444","headbandColor":"#ef4444","leafColor":"#ef4444","gradTop":"#57534e","gradBot":"#7f1d1d","outlineColor":"#1c1917","stageTint":"rgba(28, 25, 23, 0.24)","stageRing":"rgba(249, 115, 22, 0.58)","flameWick":true,"material":{"roughness":0.32,"metalness":0.3,"emissive":"#f97316","emissiveIntensity":0.46}},
  'takis-hyper': {"archetype":"hyper","label":"Kobaltowy Błysk","pattern":"energy-veins","aura":"star-orbit","primaryColor":"#2563eb","secondaryColor":"#fde047","glowColor":"#ec4899","darkColor":"#1e3a8a","trailColor":"#3b82f6","weaponColor":"#ec4899","headbandColor":"#ec4899","leafColor":"#ec4899","gradTop":"#60a5fa","gradBot":"#be185d","outlineColor":"#1e3a8a","stageTint":"rgba(37, 99, 235, 0.24)","stageRing":"rgba(236, 72, 153, 0.58)","material":{"roughness":0.14,"metalness":0.46,"emissive":"#2563eb","emissiveIntensity":0.46}},
  'takis-hyper-supernova': {"archetype":"void","label":"Rdzeń Supernowej","pattern":"prism","aura":"void-vortex","primaryColor":"#c026d3","secondaryColor":"#67e8f9","glowColor":"#facc15","darkColor":"#3b0764","trailColor":"#facc15","weaponColor":"#67e8f9","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#f0abfc","gradBot":"#3b0764","outlineColor":"#3b0764","stageTint":"rgba(192, 38, 211, 0.28)","stageRing":"rgba(250, 204, 21, 0.72)","attackStyle":"hyper-overdrive","projAddon":"hyper","flameWick":true,"material":{"roughness":0.1,"metalness":0.54,"emissive":"#a21caf","emissiveIntensity":0.52}},
  // KLUCZ
  'klucz-rust': {"archetype":"chalk","label":"Stara Patyna","pattern":"chalk-dust","aura":"shadow-wisps","primaryColor":"#9a3412","secondaryColor":"#fdba74","glowColor":"#ea580c","darkColor":"#431407","trailColor":"#57534e","weaponColor":"#57534e","headbandColor":"#57534e","leafColor":"#57534e","gradTop":"#c2410c","gradBot":"#44403c","outlineColor":"#431407","stageTint":"rgba(154, 52, 18, 0.24)","stageRing":"rgba(234, 88, 12, 0.58)","material":{"roughness":0.82,"metalness":0.42,"emissive":"#7c2d12","emissiveIntensity":0.08}},
  'klucz-steel': {"archetype":"steel","label":"Stal Ślusarza","pattern":"brushed-metal","aura":"spark-bolts","primaryColor":"#cbd5e1","secondaryColor":"#f8fafc","glowColor":"#94a3b8","darkColor":"#1e293b","trailColor":"#334155","weaponColor":"#334155","headbandColor":"#334155","leafColor":"#334155","gradTop":"#f8fafc","gradBot":"#475569","outlineColor":"#1e293b","stageTint":"rgba(203, 213, 225, 0.24)","stageRing":"rgba(148, 163, 184, 0.58)","material":{"roughness":0.2,"metalness":0.86,"emissive":"#475569","emissiveIntensity":0.14}},
  'klucz-pirate': {"archetype":"nature","label":"Jadeitowy Skarbiec","pattern":"emerald-hex","aura":"gold-halo","primaryColor":"#059669","secondaryColor":"#a7f3d0","glowColor":"#34d399","darkColor":"#064e3b","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#34d399","gradBot":"#065f46","outlineColor":"#064e3b","stageTint":"rgba(5, 150, 105, 0.24)","stageRing":"rgba(52, 211, 153, 0.58)","material":{"roughness":0.16,"metalness":0.78,"emissive":"#059669","emissiveIntensity":0.22}},
  'klucz-cyber': {"archetype":"cyber","label":"Cyfrowy Układ","pattern":"circuits","aura":"cyber-ring","primaryColor":"#06b6d4","secondaryColor":"#67e8f9","glowColor":"#22d3ee","darkColor":"#083344","trailColor":"#06b6d4","weaponColor":"#22d3ee","headbandColor":"#0f172a","leafColor":"#0f172a","gradTop":"#67e8f9","gradBot":"#164e63","outlineColor":"#083344","stageTint":"rgba(6, 182, 212, 0.24)","stageRing":"rgba(34, 211, 238, 0.58)","material":{"roughness":0.14,"metalness":0.62,"emissive":"#06b6d4","emissiveIntensity":0.42}},
  'klucz-sapphire': {"archetype":"crystal","label":"Głęboki Szafir","pattern":"frost-facets","aura":"crystal-shards","primaryColor":"#1d4ed8","secondaryColor":"#dbeafe","glowColor":"#38bdf8","darkColor":"#172554","trailColor":"#2563eb","weaponColor":"#38bdf8","headbandColor":"#38bdf8","leafColor":"#38bdf8","gradTop":"#93c5fd","gradBot":"#1e3a8a","outlineColor":"#172554","stageTint":"rgba(29, 78, 216, 0.24)","stageRing":"rgba(56, 189, 248, 0.58)","material":{"roughness":0.1,"metalness":0.48,"emissive":"#1d4ed8","emissiveIntensity":0.34}},
  'klucz-mateo': {"archetype":"neon","label":"Styl Mateo","pattern":"stars","aura":"spark-bolts","primaryColor":"#6366f1","secondaryColor":"#fef08a","glowColor":"#34d399","darkColor":"#1e1b4b","trailColor":"#34d399","weaponColor":"#facc15","headbandColor":"#34d399","leafColor":"#34d399","gradTop":"#818cf8","gradBot":"#312e81","outlineColor":"#1e1b4b","stageTint":"rgba(99, 102, 241, 0.26)","stageRing":"rgba(52, 211, 153, 0.68)","attackStyle":"spark-zip","projAddon":"star","material":{"roughness":0.16,"metalness":0.52,"emissive":"#4f46e5","emissiveIntensity":0.34}},
  'klucz-dyrektor': {"archetype":"martial","label":"Gabinet Dyrektora","pattern":"sparkles","aura":"gold-halo","primaryColor":"#881337","secondaryColor":"#fef3c7","glowColor":"#fde047","darkColor":"#4c0519","trailColor":"#facc15","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#be123c","gradBot":"#4c0519","outlineColor":"#4c0519","stageTint":"rgba(136, 19, 55, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","attackStyle":"royal-sweep","projAddon":"gold","material":{"roughness":0.18,"metalness":0.68,"emissive":"#9f1239","emissiveIntensity":0.28}},
  'klucz-hyper': {"archetype":"void","label":"Portal Wymiarów","pattern":"prism","aura":"void-vortex","primaryColor":"#7c3aed","secondaryColor":"#22d3ee","glowColor":"#f59e0b","darkColor":"#2e1065","trailColor":"#22d3ee","weaponColor":"#f59e0b","headbandColor":"#f59e0b","leafColor":"#f59e0b","gradTop":"#a78bfa","gradBot":"#0f172a","outlineColor":"#2e1065","stageTint":"rgba(124, 58, 237, 0.24)","stageRing":"rgba(245, 158, 11, 0.58)","attackStyle":"hyper-overdrive","projAddon":"hyper","material":{"roughness":0.12,"metalness":0.64,"emissive":"#7c3aed","emissiveIntensity":0.48}},
  // MARCHEWKOWY-KOLOR
  'marchew-baby': {"archetype":"pastel","label":"Wiosenna Grządka","pattern":"citrus-glow","aura":"leaf-orbit","primaryColor":"#fdba74","secondaryColor":"#ffedd5","glowColor":"#fdba74","darkColor":"#9a3412","trailColor":"#4ade80","weaponColor":"#4ade80","headbandColor":"#4ade80","leafColor":"#4ade80","gradTop":"#ffedd5","gradBot":"#fb923c","outlineColor":"#9a3412","stageTint":"rgba(253, 186, 116, 0.24)","stageRing":"rgba(253, 186, 116, 0.58)","material":{"roughness":0.24,"metalness":0.02,"emissive":"#f97316","emissiveIntensity":0.12}},
  'marchew-guacamole': {"archetype":"guacamole","label":"Meksykańskie Guac","pattern":"guac-chunks","aura":"leaf-orbit","primaryColor":"#65a30d","secondaryColor":"#bef264","glowColor":"#ef4444","darkColor":"#1a2e05","trailColor":"#ef4444","weaponColor":"#ef4444","headbandColor":"#ef4444","leafColor":"#16a34a","gradTop":"#a3e635","gradBot":"#3f6212","outlineColor":"#1a2e05","stageTint":"rgba(101, 163, 13, 0.24)","stageRing":"rgba(239, 68, 68, 0.58)","material":{"roughness":0.54,"metalness":0.04,"emissive":"#65a30d","emissiveIntensity":0.16}},
  'marchew-fioletowa': {"archetype":"nature","label":"Rzadka Odmiana","pattern":"stripes","aura":"leaf-orbit","primaryColor":"#7e22ce","secondaryColor":"#e9d5ff","glowColor":"#c084fc","darkColor":"#3b0764","trailColor":"#16a34a","weaponColor":"#16a34a","headbandColor":"#16a34a","leafColor":"#16a34a","gradTop":"#c084fc","gradBot":"#4c1d95","outlineColor":"#3b0764","stageTint":"rgba(126, 34, 206, 0.24)","stageRing":"rgba(192, 132, 252, 0.58)","material":{"roughness":0.28,"metalness":0.06,"emissive":"#7e22ce","emissiveIntensity":0.2}},
  'marchew-soup': {"archetype":"caramel","label":"Niedzielny Rosół","pattern":"bubbles","aura":"gold-halo","primaryColor":"#fbbf24","secondaryColor":"#fef9c3","glowColor":"#fde047","darkColor":"#78350f","trailColor":"#16a34a","weaponColor":"#16a34a","headbandColor":"#16a34a","leafColor":"#16a34a","gradTop":"#fef08a","gradBot":"#d97706","outlineColor":"#78350f","stageTint":"rgba(251, 191, 36, 0.24)","stageRing":"rgba(253, 224, 71, 0.58)","material":{"roughness":0.14,"metalness":0.1,"emissive":"#eab308","emissiveIntensity":0.2}},
  'marchew-salsa': {"archetype":"salsa","label":"Ognista Salsa","pattern":"flames","aura":"fire-ring","primaryColor":"#ef4444","secondaryColor":"#fde047","glowColor":"#84cc16","darkColor":"#450a0a","trailColor":"#84cc16","weaponColor":"#84cc16","headbandColor":"#84cc16","leafColor":"#84cc16","gradTop":"#fb923c","gradBot":"#991b1b","outlineColor":"#450a0a","stageTint":"rgba(239, 68, 68, 0.24)","stageRing":"rgba(132, 204, 53, 0.58)","flameWick":true,"material":{"roughness":0.2,"metalness":0.12,"emissive":"#ef4444","emissiveIntensity":0.38}},
  'marchew-gold': {"archetype":"crystal","label":"Bałtycki Bursztyn","pattern":"frost-facets","aura":"crystal-shards","primaryColor":"#d97706","secondaryColor":"#fef3c7","glowColor":"#fbbf24","darkColor":"#78350f","trailColor":"#fb923c","weaponColor":"#fb923c","headbandColor":"#fb923c","leafColor":"#facc15","gradTop":"#fde68a","gradBot":"#92400e","outlineColor":"#78350f","stageTint":"rgba(217, 119, 6, 0.24)","stageRing":"rgba(251, 191, 36, 0.58)","material":{"roughness":0.1,"metalness":0.28,"emissive":"#d97706","emissiveIntensity":0.34,"transparent":true,"opacity":0.92}},
  'marchew-hyper': {"archetype":"galaxy","label":"Konstelacja Indygo","pattern":"stars","aura":"star-orbit","primaryColor":"#312e81","secondaryColor":"#c7d2fe","glowColor":"#2dd4bf","darkColor":"#1e1b4b","trailColor":"#6366f1","weaponColor":"#2dd4bf","headbandColor":"#2dd4bf","leafColor":"#5eead4","gradTop":"#4f46e5","gradBot":"#0f172a","outlineColor":"#1e1b4b","stageTint":"rgba(49, 46, 129, 0.24)","stageRing":"rgba(45, 212, 191, 0.58)","attackStyle":"hyper-overdrive","material":{"roughness":0.14,"metalness":0.44,"emissive":"#4338ca","emissiveIntensity":0.44}},
  // MYSI-NINJA
  'mysi-emerald': {"archetype":"nature","label":"Bambusowy Liść","pattern":"stripes","aura":"leaf-orbit","primaryColor":"#d1fae5","secondaryColor":"#ffffff","glowColor":"#10b981","darkColor":"#047857","trailColor":"#10b981","weaponColor":"#059669","headbandColor":"#10b981","leafColor":"#34d399","gradTop":"#ecfdf5","gradBot":"#34d399","outlineColor":"#047857","stageTint":"rgba(16, 185, 129, 0.22)","stageRing":"rgba(52, 211, 153, 0.62)","attackStyle":"spark-zip","projAddon":"rune","material":{"roughness":0.3,"metalness":0.08,"emissive":"#059669","emissiveIntensity":0.18}},
  'mysi-magma': {"archetype":"flame","label":"Płonący Węgiel","pattern":"lava-cracks","aura":"fire-ring","primaryColor":"#fb923c","secondaryColor":"#fef08a","glowColor":"#f97316","darkColor":"#7f1d1d","trailColor":"#dc2626","weaponColor":"#facc15","headbandColor":"#dc2626","leafColor":"#fb923c","gradTop":"#fef08a","gradBot":"#b91c1c","outlineColor":"#991b1b","stageTint":"rgba(249, 115, 22, 0.28)","stageRing":"rgba(251, 146, 60, 0.7)","attackStyle":"blaze","projAddon":"flame","flameWick":true,"material":{"roughness":0.28,"metalness":0.14,"emissive":"#ea580c","emissiveIntensity":0.48}},
  'mysi-amethyst': {"archetype":"crystal","label":"Kryształowy Ametyst","pattern":"frost-facets","aura":"crystal-shards","primaryColor":"#c084fc","secondaryColor":"#f3e8ff","glowColor":"#e879f9","darkColor":"#581c87","trailColor":"#d946ef","weaponColor":"#f472b6","headbandColor":"#7e22ce","leafColor":"#f0abfc","gradTop":"#f3e8ff","gradBot":"#7e22ce","outlineColor":"#581c87","stageTint":"rgba(192, 132, 252, 0.24)","stageRing":"rgba(232, 121, 249, 0.64)","attackStyle":"frost-glide","projAddon":"crystal","material":{"roughness":0.1,"metalness":0.38,"emissive":"#9333ea","emissiveIntensity":0.36}},
  'mysi-crimson': {"archetype":"martial","label":"Szarfa Ronina","pattern":"flames","aura":"fire-ring","primaryColor":"#e11d48","secondaryColor":"#ffe4e6","glowColor":"#fb923c","darkColor":"#881337","trailColor":"#fb923c","weaponColor":"#fb923c","headbandColor":"#9f1239","leafColor":"#fb923c","gradTop":"#fb7185","gradBot":"#9f1239","outlineColor":"#9f1239","stageTint":"rgba(225, 29, 72, 0.24)","stageRing":"rgba(251, 146, 60, 0.64)","flameWick":true,"material":{"roughness":0.24,"metalness":0.18,"emissive":"#dc2626","emissiveIntensity":0.34}},
  'mysi-jade-dragon': {"archetype":"nature","label":"Łuska Smoka","pattern":"emerald-hex","aura":"void-vortex","primaryColor":"#2dd4bf","secondaryColor":"#ccfbf1","glowColor":"#facc15","darkColor":"#0f766e","trailColor":"#14b8a6","weaponColor":"#facc15","headbandColor":"#0f766e","leafColor":"#fde047","gradTop":"#99f6e4","gradBot":"#0f766e","outlineColor":"#0f766e","stageTint":"rgba(20, 184, 166, 0.24)","stageRing":"rgba(250, 204, 21, 0.64)","attackStyle":"martial-spin","projAddon":"rune","material":{"roughness":0.16,"metalness":0.44,"emissive":"#0d9488","emissiveIntensity":0.36}},
  'mysi-lotus': {"archetype":"angel","label":"Perłowy Lotos","pattern":"petals","aura":"angel-wings","primaryColor":"#f5f3ff","secondaryColor":"#ffffff","glowColor":"#c084fc","darkColor":"#6d28d9","trailColor":"#a855f7","weaponColor":"#a855f7","headbandColor":"#7c3aed","leafColor":"#c084fc","gradTop":"#ffffff","gradBot":"#ddd6fe","outlineColor":"#6d28d9","stageTint":"rgba(192, 132, 252, 0.24)","stageRing":"rgba(192, 132, 252, 0.58)","material":{"roughness":0.2,"metalness":0.18,"emissive":"#a855f7","emissiveIntensity":0.28}},
  'mysi-kitsune': {"archetype":"sakura","label":"Maska Kitsune","pattern":"stars","aura":"sakura-orbit","primaryColor":"#fffbeb","secondaryColor":"#fde68a","glowColor":"#ef4444","darkColor":"#991b1b","trailColor":"#ef4444","weaponColor":"#f43f5e","headbandColor":"#dc2626","leafColor":"#f43f5e","gradTop":"#ffffff","gradBot":"#fef3c7","outlineColor":"#b91c1c","stageTint":"rgba(239, 68, 68, 0.2)","stageRing":"rgba(239, 68, 68, 0.62)","attackStyle":"sakura-whirl","projAddon":"sakura","material":{"roughness":0.2,"metalness":0.24,"emissive":"#ef4444","emissiveIntensity":0.26}},
  'mysi-gold-ronin': {"archetype":"gold","label":"Cesarskie Złoto","pattern":"sparkles","aura":"gold-halo","primaryColor":"#fde68a","secondaryColor":"#fffbeb","glowColor":"#fbbf24","darkColor":"#78350f","trailColor":"#f59e0b","weaponColor":"#fbbf24","headbandColor":"#b45309","leafColor":"#fef08a","gradTop":"#fef9c3","gradBot":"#d97706","outlineColor":"#92400e","stageTint":"rgba(245, 158, 11, 0.26)","stageRing":"rgba(251, 191, 36, 0.68)","attackStyle":"royal-sweep","projAddon":"gold","material":{"roughness":0.14,"metalness":0.78,"emissive":"#d97706","emissiveIntensity":0.34}},
  'mysi-hyper': {"archetype":"neon","label":"Błyskawica Gumki","pattern":"energy-veins","aura":"spark-bolts","primaryColor":"#38bdf8","secondaryColor":"#e0f2fe","glowColor":"#facc15","darkColor":"#1d4ed8","trailColor":"#38bdf8","weaponColor":"#facc15","headbandColor":"#facc15","leafColor":"#facc15","gradTop":"#e0f2fe","gradBot":"#0284c7","outlineColor":"#1d4ed8","stageTint":"rgba(56, 189, 248, 0.24)","stageRing":"rgba(250, 204, 21, 0.58)","attackStyle":"hyper-overdrive","projAddon":"bolt","material":{"roughness":0.12,"metalness":0.42,"emissive":"#0ea5e9","emissiveIntensity":0.48}},
  'mysi-nova-hyper': {"archetype":"hyper","label":"Gorąca Supernowa","pattern":"prism","aura":"hyper-prism","primaryColor":"#fb7185","secondaryColor":"#fff1f2","glowColor":"#fde047","darkColor":"#881337","trailColor":"#f43f5e","weaponColor":"#fde047","headbandColor":"#be123c","leafColor":"#fde047","gradTop":"#ffe4e6","gradBot":"#be123c","outlineColor":"#881337","stageTint":"rgba(244, 63, 94, 0.26)","stageRing":"rgba(253, 224, 71, 0.7)","attackStyle":"hyper-overdrive","projAddon":"hyper","flameWick":true,"material":{"roughness":0.1,"metalness":0.52,"emissive":"#e11d48","emissiveIntensity":0.52}},
};

const THEME_CACHE = new Map<string, SkinThemeSpec>();

export function getSkinTheme(fighterId: string, skinId?: string): SkinThemeSpec {
  if (!skinId || skinId === 'default') {
    if (fighterId === 'mysi-ninja') {
      const cached = THEME_CACHE.get('mysi-ninja:default');
      if (cached) return cached;
      const spec: SkinThemeSpec = {
        ...CLASSIC_THEME,
        primaryColor: '#2563eb',
        glowColor: '#38bdf8',
        trailColor: '#3b82f6',
        headbandColor: '#2563eb',
        outlineColor: '#1d4ed8',
      };
      THEME_CACHE.set('mysi-ninja:default', spec);
      return spec;
    }
    return CLASSIC_THEME;
  }

  const cached = THEME_CACHE.get(skinId);
  if (cached) return cached;

  const override = SKIN_OVERRIDES[skinId];
  if (!override) return CLASSIC_THEME;

  const preset = ARCHETYPE_PRESETS[override.archetype];
  const spec: SkinThemeSpec = {
    ...preset,
    ...override,
    archetype: override.archetype,
    material: {
      ...preset.material,
      ...(override.material || {}),
    },
    anim: {
      ...preset.anim,
      ...(override.anim || {}),
    },
  };
  THEME_CACHE.set(skinId, spec);
  return spec;
}

export function isNonDefaultTheme(theme: SkinThemeSpec | null | undefined): theme is SkinThemeSpec {
  return Boolean(theme && theme.archetype !== 'classic');
}
