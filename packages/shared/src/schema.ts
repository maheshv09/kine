import { z } from 'zod';

export const TemplateIdSchema = z.enum([
  'three-3d-animation',
  'cinematic-explainer',
  'animated-scene',
  'system-explainer',
  'kinetic-data-chart',
  'story-timeline',
  'viral-hook-reel',
  'versus-battle',
  'product-launch',
]);
export type TemplateId = z.infer<typeof TemplateIdSchema>;

export const CameraMotionSchema = z.enum([
  'zoom-in',
  'zoom-out',
  'pan-left',
  'pan-right',
  'drift-up',
]);
export type CameraMotion = z.infer<typeof CameraMotionSchema>;

export const AtmosphereVfxSchema = z.enum([
  'none',
  'rain',
  'sunbeams',
  'snow',
  'embers',
  'petals',
  'stars',
  'bokeh',
]);
export type AtmosphereVfx = z.infer<typeof AtmosphereVfxSchema>;

export const MusicMoodSchema = z.enum([
  'cinematic',
  'upbeat',
  'calm',
  'dramatic',
  'none',
]);
export type MusicMood = z.infer<typeof MusicMoodSchema>;

export const VoiceNameSchema = z.enum(['Kore', 'Charon', 'Puck', 'Aoede', 'Fenrir']);
export type VoiceName = z.infer<typeof VoiceNameSchema>;

export const VisualModuleSchema = z.enum([
  'none',
  'globe-3d',
  'neural-3d',
  'fluid-monsoon-cfd',
  'atomic-reactor-3d',
  'aerodynamic-cfd',
  'cosmos-accretion-3d',
  'stadium-hawkeye-3d',
  'financial-wave-3d',
  // Legacy aliases seamlessly mapped to the 8 3D Canvas engines
  'india-seasons-map',
  'nuclear-fission',
  'jet-turbine',
  'orbital-cosmos',
  'heartbeat-flow',
  'kinetic-stat-stage',
]);
export type VisualModule = z.infer<typeof VisualModuleSchema>;

export const ShaderBackdropSchema = z.enum([
  'aurora-silk',
  'nebula-cosmos',
  'plasma-core',
  'monsoon-fluid',
  'prism-studio',
  'golden-anamorphic',
]);
export type ShaderBackdrop = z.infer<typeof ShaderBackdropSchema>;

export const TransitionStyleSchema = z.enum([
  'whip-pan',
  'zoom-punch',
  'light-leak',
  'crossfade',
]);
export type TransitionStyle = z.infer<typeof TransitionStyleSchema>;

export const VideoFormatSchema = z.enum(['reel', 'long-form']);
export type VideoFormat = z.infer<typeof VideoFormatSchema>;

export const PlanTierSchema = z.enum(['reel', 'pro']);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const WordTimingSchema = z.object({
  word: z.string(),
  startSec: z.number().min(0),
  endSec: z.number().min(0),
});
export type WordTiming = z.infer<typeof WordTimingSchema>;

export const BRollShotSchema = z.object({
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  imageFit: z.enum(['cover', 'portrait-card']).optional(),
  caption: z.string().optional(),
  attribution: z.string().optional(),
});
export type BRollShot = z.infer<typeof BRollShotSchema>;

export const ThemeIdSchema = z.enum([
  'warm-cream',
  'swiss-paper',
  'midnight-chalk',
  'obsidian-studio',
]);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const AspectRatioSchema = z.enum(['16:9', '9:16', '1:1']);
export type AspectRatio = z.infer<typeof AspectRatioSchema>;

export const PacingSchema = z.enum(['snappy', 'balanced', 'cinematic']);
export type Pacing = z.infer<typeof PacingSchema>;

export const SystemNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  sublabel: z.string().optional(),
  kind: z
    .enum(['client', 'gateway', 'service', 'db', 'queue', 'cache'])
    .optional()
    .default('service'),
  metric: z.string().optional(),
  highlight: z.boolean().optional(),
});
export type SystemNode = z.infer<typeof SystemNodeSchema>;

export const SystemEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
});
export type SystemEdge = z.infer<typeof SystemEdgeSchema>;

export const ChartDatumSchema = z.object({
  label: z.string().min(1),
  value: z.number(),
  displayValue: z.string().optional(),
  delta: z.string().optional(),
  highlight: z.boolean().optional(),
});
export type ChartDatum = z.infer<typeof ChartDatumSchema>;

export const TimelineMilestoneSchema = z.object({
  year: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().min(1),
  highlight: z.boolean().optional(),
});
export type TimelineMilestone = z.infer<typeof TimelineMilestoneSchema>;

export const StatPillSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});
export type StatPill = z.infer<typeof StatPillSchema>;

export const VersusSideSchema = z.object({
  name: z.string().min(1),
  tag: z.string().optional(),
  score: z.string().optional(),
  pros: z.array(z.string()).default([]),
});
export type VersusSide = z.infer<typeof VersusSideSchema>;

export const VersusMetricSchema = z.object({
  label: z.string().min(1),
  leftValue: z.number().min(0).max(100),
  rightValue: z.number().min(0).max(100),
  leftDisplay: z.string().optional(),
  rightDisplay: z.string().optional(),
  winner: z.enum(['left', 'right', 'tie']).optional(),
});
export type VersusMetric = z.infer<typeof VersusMetricSchema>;

export const ProductFeatureSchema = z.object({
  title: z.string().min(1),
  desc: z.string().min(1),
  tag: z.string().optional(),
});
export type ProductFeature = z.infer<typeof ProductFeatureSchema>;

export const UiMockupSchema = z.object({
  windowTitle: z.string().min(1),
  urlBar: z.string().optional(),
  heroMetric: z.string().optional(),
  heroMetricLabel: z.string().optional(),
  features: z.array(ProductFeatureSchema).default([]),
  ctaLabel: z.string().optional(),
});
export type UiMockup = z.infer<typeof UiMockupSchema>;

export const MotionAnimTypeSchema = z.enum([
  'none',
  'fade-in',
  'pop-in',
  'draw',
  'spin',
  'pulse',
  'float',
  'slide-x',
  'slide-y',
  'orbit',
  'radiate',
  'flow-along',
]);
export type MotionAnimType = z.infer<typeof MotionAnimTypeSchema>;

export const MotionElementSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  type: z.enum(['path', 'circle', 'ellipse', 'rect', 'polygon', 'line', 'text']),
  // Geometry (1000x560 stage coordinate space)
  d: z.string().optional(),
  points: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  rx: z.number().optional(),
  ry: z.number().optional(),
  cx: z.number().optional(),
  cy: z.number().optional(),
  r: z.number().optional(),
  x1: z.number().optional(),
  y1: z.number().optional(),
  x2: z.number().optional(),
  y2: z.number().optional(),
  text: z.string().optional(),
  fontSize: z.number().optional(),
  fontWeight: z.union([z.number(), z.string()]).optional(),
  textAnchor: z.enum(['start', 'middle', 'end']).optional(),
  // Styling
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  strokeDasharray: z.string().optional(),
  opacity: z.number().min(0).max(1).optional(),
  glow: z.boolean().optional(),
  // Deterministic 60fps animation controls
  anim: MotionAnimTypeSchema.optional(),
  delaySec: z.number().min(0).max(10).optional(),
  speed: z.number().min(0.1).max(8).optional(),
  amplitude: z.number().min(-400).max(400).optional(),
  originX: z.number().optional(),
  originY: z.number().optional(),
  orbitRadius: z.number().optional(),
  particleCount: z.number().int().min(1).max(12).optional(),
  particleColor: z.string().optional(),
  particleRadius: z.number().min(2).max(16).optional(),
});
export type MotionElement = z.infer<typeof MotionElementSchema>;

export const MotionStageSchema = z.object({
  backdropFrom: z.string().optional(),
  backdropTo: z.string().optional(),
  accentGlowColor: z.string().optional(),
  caption: z.string().optional(),
  elements: z.array(MotionElementSchema).default([]),
});
export type MotionStage = z.infer<typeof MotionStageSchema>;

export const ThreePresetSchema = z.enum([
  'city-sidewalk',
  'cozy-desk-room',
  'heritage-fort-palace',
  'nature-valley',
  'anatomy-holo-stage',
  'science-reactor-lab',
  'cricket-stadium',
  'space-cosmos',
  'studio-stage',
]);
export type ThreePreset = z.infer<typeof ThreePresetSchema>;

export const ThreeLandmarkKindSchema = z.enum([
  'fort-gate',
  'mountain-fort',
  'palace-arches',
  'temple-gopuram',
  'iron-tower',
  'modern-skyline',
]);
export type ThreeLandmarkKind = z.infer<typeof ThreeLandmarkKindSchema>;

export const ThreeTimeOfDaySchema = z.enum([
  'daylight',
  'golden-hour',
  'warm-indoor',
  'monsoon-overcast',
  'night-neon',
]);
export type ThreeTimeOfDay = z.infer<typeof ThreeTimeOfDaySchema>;

export const ThreeCameraShotSchema = z.enum([
  'over-shoulder',
  'side-profile-close',
  'wide-establishing',
  'hero-orbit',
  'dolly-in',
  'low-angle-epic',
]);
export type ThreeCameraShot = z.infer<typeof ThreeCameraShotSchema>;

export const ThreeCharActionSchema = z.enum([
  'walk',
  'wave',
  'type-at-desk',
  'explain-gesture',
  'point-at-landmark',
  'look-around',
  'celebrate',
  'bat-swing',
]);
export type ThreeCharAction = z.infer<typeof ThreeCharActionSchema>;

export const ThreeCharExpressionSchema = z.enum([
  'neutral',
  'happy',
  'curious',
  'surprised',
  'awkward',
  'focused',
]);
export type ThreeCharExpression = z.infer<typeof ThreeCharExpressionSchema>;

export const ThreeHairStyleSchema = z.enum([
  'short-crop',
  'textured-side',
  'bun',
  'bald',
  'cap',
]);
export type ThreeHairStyle = z.infer<typeof ThreeHairStyleSchema>;

export const ThreeCharacterSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  action: ThreeCharActionSchema.optional(),
  expression: ThreeCharExpressionSchema.optional(),
  shirtColor: z.string().optional(),
  pantsColor: z.string().optional(),
  skinTone: z.string().optional(),
  hairStyle: ThreeHairStyleSchema.optional(),
  hairColor: z.string().optional(),
});
export type ThreeCharacter = z.infer<typeof ThreeCharacterSchema>;

export const ThreeStageSchema = z.object({
  preset: ThreePresetSchema.optional(),
  landmarkKind: ThreeLandmarkKindSchema.optional(),
  timeOfDay: ThreeTimeOfDaySchema.optional(),
  cameraShot: ThreeCameraShotSchema.optional(),
  weather: z.enum(['clear', 'sunbeams', 'rain', 'snow', 'embers']).optional(),
  skyColor: z.string().optional(),
  accentColor: z.string().optional(),
  propLabel: z.string().optional(),
  captionStyle: z.enum(['viral-reel', 'cinematic-pill']).optional(),
  characters: z.array(ThreeCharacterSchema).optional(),
});
export type ThreeStage = z.infer<typeof ThreeStageSchema>;

export const VfxEnvironmentSchema = z.enum([
  'ocean-water',
  'alpine-terrain',
  'bio-microscopic',
  'cosmos-nebula',
  'dark-studio-grid',
  'golden-courtyard',
  'city-street',
  'cozy-room',
]);
export type VfxEnvironment = z.infer<typeof VfxEnvironmentSchema>;

export const VfxActorKindSchema = z.enum([
  'sun-star',
  'volumetric-cloud',
  'earth-planet',
  'volcano-cone',
  'plant-leaf-cell',
  'mountain-peak',
  'h2o-molecule',
  'molecule-cluster',
  'atom-bohr',
  'reactor-core',
  'turbine-rotor',
  'black-hole',
  'crystal-lattice',
  'energy-torus',
  'organic-cell',
  'cell-mitosis',
  'micro-swimmers',
  'dna-helix',
  'brain-3d',
  'heart-lungs-3d',
  'skeleton-3d',
  'stomach-digestive-3d',
  'red-blood-cells',
  'human-holo-body',
  'fort-gateway',
  'palace-domes',
  'temple-tower',
  'character-human',
  'holo-data-pillars',
]);
export type VfxActorKind = z.infer<typeof VfxActorKindSchema>;

export const VfxActorAnimSchema = z.enum([
  'float',
  'spin',
  'pulse-beat',
  'orbit',
  'divide-mitosis',
  'undulate',
  'rise',
  'slide-y',
  'walk',
  'wave',
  'explain',
]);
export type VfxActorAnim = z.infer<typeof VfxActorAnimSchema>;

export const VfxActorSchema = z.object({
  id: z.string().min(1),
  kind: VfxActorKindSchema,
  label: z.string().optional(),
  position: z.tuple([z.number(), z.number(), z.number()]).optional(),
  scale: z.number().min(0.2).max(4).optional(),
  color: z.string().optional(),
  emissiveColor: z.string().optional(),
  anim: VfxActorAnimSchema.optional(),
  speed: z.number().min(0.1).max(5).optional(),
});
export type VfxActor = z.infer<typeof VfxActorSchema>;

export const VfxEmitterKindSchema = z.enum([
  'none',
  'rising-vapor',
  'solar-rays',
  'rain-storm',
  'snow-blizzard',
  'flowing-stream',
  'neural-sparks',
  'shockwave-rings',
]);
export type VfxEmitterKind = z.infer<typeof VfxEmitterKindSchema>;

export const VfxStageSchema = z.object({
  environment: VfxEnvironmentSchema.optional(),
  skyColor: z.string().optional(),
  accentColor: z.string().optional(),
  vfx: VfxEmitterKindSchema.optional(),
  vfxSecondary: VfxEmitterKindSchema.optional(),
  cameraMotion3D: z.enum(['orbit-smooth', 'dolly-macro', 'crane-epic', 'ots-cut']).optional(),
  bloomStrength: z.number().min(0).max(1.5).optional(),
  actors: z.array(VfxActorSchema).optional(),
});
export type VfxStage = z.infer<typeof VfxStageSchema>;

export const KineSceneSchema = z.object({
  id: z.string().min(1),
  durationSec: z.number().min(1.5).max(30).default(4.5),
  badge: z.string().optional().default('CHAPTER'),
  headline: z.string().min(1),
  subheadline: z.string().optional().default(''),
  voiceoverScript: z.string().optional().default(''),
  accentMetric: z.string().optional(),
  accentMetricLabel: z.string().optional(),
  callout: z.string().optional(),
  sourceLabel: z.string().optional(),

  // cinematic-explainer (Hybrid Real-Place + Pixar-3D GenAI Cinema + 2.5D WebGL Depth Parallax + Neural Voiceover)
  visualMode: z.enum(['real-place', 'genai-3d']).optional(),
  visualQuery: z.string().optional(),
  bRollQueries: z.array(z.string()).optional(),
  bRollShots: z.array(BRollShotSchema).optional(),
  visualPrompt: z.string().optional(),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  imageFit: z.enum(['cover', 'portrait-card']).optional(),
  imageAttribution: z.string().optional(),
  visualModule: VisualModuleSchema.optional(),
  shaderBackdrop: ShaderBackdropSchema.optional(),
  highlightKeyword: z.string().optional(),
  transitionStyle: TransitionStyleSchema.optional(),
  cameraMotion: CameraMotionSchema.optional(),
  atmosphere: AtmosphereVfxSchema.optional(),
  moodColor: z.string().optional(),
  voiceoverAudioUrl: z.string().optional(),
  wordTimings: z.array(WordTimingSchema).optional(),
  audioEnvelope: z.array(z.number().min(0).max(1)).optional(),

  // three-3d-animation (Real WebGL Three.js PBR + UnrealBloom 3D VFX Scene Composer & 3D Worlds)
  vfxStage: VfxStageSchema.optional(),
  threeStage: ThreeStageSchema.optional(),

  // animated-scene (Generative Motion Canvas — bespoke animated illustrations)
  motionStage: MotionStageSchema.optional(),

  // system-explainer
  nodes: z.array(SystemNodeSchema).optional(),
  edges: z.array(SystemEdgeSchema).optional(),
  codeSnippet: z.string().optional(),

  // kinetic-data-chart
  chartType: z.enum(['bar', 'line', 'metric-grid']).optional(),
  chartData: z.array(ChartDatumSchema).optional(),
  unit: z.string().optional(),

  // story-timeline
  year: z.string().optional(),
  eraLabel: z.string().optional(),
  milestones: z.array(TimelineMilestoneSchema).optional(),

  // viral-hook-reel
  kineticWords: z.array(z.string()).optional(),
  highlightWords: z.array(z.string()).optional(),
  statPills: z.array(StatPillSchema).optional(),

  // versus-battle
  leftSide: VersusSideSchema.optional(),
  rightSide: VersusSideSchema.optional(),
  metrics: z.array(VersusMetricSchema).optional(),
  verdict: z.string().optional(),

  // product-launch
  uiMockup: UiMockupSchema.optional(),
});
export type KineScene = z.infer<typeof KineSceneSchema>;

export const KineStoryboardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional().default(''),
  templateId: TemplateIdSchema,
  videoFormat: VideoFormatSchema.optional(),
  themeId: ThemeIdSchema.default('warm-cream'),
  aspectRatio: AspectRatioSchema.default('16:9'),
  fps: z.number().int().min(24).max(60).default(60),
  pacing: PacingSchema.default('balanced'),
  showGrid: z.boolean().default(true),
  showGrain: z.boolean().default(true),
  sfxEnabled: z.boolean().default(true),
  musicMood: MusicMoodSchema.optional(),
  voiceName: VoiceNameSchema.optional(),
  masterAudioUrl: z.string().optional(),
  brandTag: z.string().optional().default('kine.'),
  scenes: z.array(KineSceneSchema).min(1).max(12),
});
export type KineStoryboard = z.infer<typeof KineStoryboardSchema>;

export const GenerateRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(800),
  videoFormat: VideoFormatSchema.optional(),
  templateId: TemplateIdSchema.optional(),
  themeId: ThemeIdSchema.optional(),
  aspectRatio: AspectRatioSchema.optional(),
  pacing: PacingSchema.optional(),
  voiceName: VoiceNameSchema.optional(),
  enableAiVoice: z.boolean().optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export interface TemplateCatalogItem {
  slug: string;
  category:
    | 'Science & How-It-Works'
    | 'System Design'
    | 'History & Story'
    | 'Data & Finance'
    | 'Tech Versus'
    | 'Startup Launch'
    | 'Viral Reel';
  featuredChip?: string;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
  storyboard: KineStoryboard;
}

const VALID_MOTION_TYPES = new Set(['path', 'circle', 'ellipse', 'rect', 'polygon', 'line', 'text']);
const VALID_MOTION_ANIMS = new Set([
  'none',
  'fade-in',
  'pop-in',
  'draw',
  'spin',
  'pulse',
  'float',
  'slide-x',
  'slide-y',
  'orbit',
  'radiate',
  'flow-along',
]);

function toOptNum(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function sanitizeMotionStage(rawStage: unknown): MotionStage | undefined {
  if (!rawStage || typeof rawStage !== 'object') return undefined;
  const stage = rawStage as Record<string, unknown>;
  const rawEls = Array.isArray(stage.elements) ? stage.elements : [];

  const elements: MotionElement[] = [];
  for (let i = 0; i < Math.min(rawEls.length, 48); i++) {
    const el = rawEls[i];
    if (!el || typeof el !== 'object') continue;
    const e = el as Record<string, unknown>;
    const rawType = typeof e.type === 'string' ? e.type.toLowerCase().trim() : '';
    if (!VALID_MOTION_TYPES.has(rawType)) continue;

    const rawAnimInput = e.anim ?? e.animation ?? e.motion;
    const rawAnim = typeof rawAnimInput === 'string' ? rawAnimInput.toLowerCase().trim() : 'pop-in';
    const anim = (VALID_MOTION_ANIMS.has(rawAnim) ? rawAnim : 'pop-in') as MotionAnimType;

    const opacityNum = toOptNum(e.opacity);
    const delayNum = toOptNum(e.delaySec);
    const speedNum = toOptNum(e.speed);
    const ampNum = toOptNum(e.amplitude);
    const pCount = toOptNum(e.particleCount);
    const pRad = toOptNum(e.particleRadius);

    elements.push({
      id: typeof e.id === 'string' && e.id.trim() ? e.id : `el-${i + 1}`,
      label: typeof e.label === 'string' ? e.label : undefined,
      type: rawType as MotionElement['type'],
      d: typeof e.d === 'string' ? e.d : undefined,
      points: typeof e.points === 'string' ? e.points : undefined,
      x: toOptNum(e.x),
      y: toOptNum(e.y),
      width: toOptNum(e.width),
      height: toOptNum(e.height),
      rx: toOptNum(e.rx),
      ry: toOptNum(e.ry),
      cx: toOptNum(e.cx),
      cy: toOptNum(e.cy),
      r: toOptNum(e.r),
      x1: toOptNum(e.x1),
      y1: toOptNum(e.y1),
      x2: toOptNum(e.x2),
      y2: toOptNum(e.y2),
      text: typeof e.text === 'string' ? e.text : undefined,
      fontSize: toOptNum(e.fontSize),
      fontWeight:
        typeof e.fontWeight === 'number' || typeof e.fontWeight === 'string'
          ? e.fontWeight
          : undefined,
      textAnchor:
        e.textAnchor === 'start' || e.textAnchor === 'middle' || e.textAnchor === 'end'
          ? e.textAnchor
          : undefined,
      fill: typeof e.fill === 'string' ? e.fill : undefined,
      stroke: typeof e.stroke === 'string' ? e.stroke : undefined,
      strokeWidth: toOptNum(e.strokeWidth),
      strokeDasharray: typeof e.strokeDasharray === 'string' ? e.strokeDasharray : undefined,
      opacity: opacityNum !== undefined ? Math.min(1, Math.max(0, opacityNum)) : undefined,
      glow: typeof e.glow === 'boolean' ? e.glow : undefined,
      anim,
      delaySec: delayNum !== undefined ? Math.min(10, Math.max(0, delayNum)) : 0,
      speed: speedNum !== undefined ? Math.min(8, Math.max(0.1, speedNum)) : 1,
      amplitude: ampNum !== undefined ? Math.min(400, Math.max(-400, ampNum)) : 18,
      originX: toOptNum(e.originX),
      originY: toOptNum(e.originY),
      orbitRadius: toOptNum(e.orbitRadius),
      particleCount:
        pCount !== undefined ? Math.min(12, Math.max(1, Math.round(pCount))) : undefined,
      particleColor: typeof e.particleColor === 'string' ? e.particleColor : undefined,
      particleRadius: pRad !== undefined ? Math.min(16, Math.max(2, pRad)) : undefined,
    });
  }

  return {
    backdropFrom: typeof stage.backdropFrom === 'string' ? stage.backdropFrom : undefined,
    backdropTo: typeof stage.backdropTo === 'string' ? stage.backdropTo : undefined,
    accentGlowColor: typeof stage.accentGlowColor === 'string' ? stage.accentGlowColor : undefined,
    caption: typeof stage.caption === 'string' ? stage.caption : undefined,
    elements,
  };
}

const VALID_CAMERAS = new Set(['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'drift-up']);
const VALID_ATMOSPHERES = new Set(['none', 'rain', 'sunbeams', 'snow', 'embers', 'petals', 'stars', 'bokeh']);
const VALID_MODULES = new Set([
  'none',
  'globe-3d',
  'neural-3d',
  'fluid-monsoon-cfd',
  'atomic-reactor-3d',
  'aerodynamic-cfd',
  'cosmos-accretion-3d',
  'stadium-hawkeye-3d',
  'financial-wave-3d',
  'india-seasons-map',
  'nuclear-fission',
  'jet-turbine',
  'orbital-cosmos',
  'heartbeat-flow',
  'kinetic-stat-stage',
]);
const VALID_SHADERS = new Set([
  'aurora-silk',
  'nebula-cosmos',
  'plasma-core',
  'monsoon-fluid',
  'prism-studio',
  'golden-anamorphic',
]);
const VALID_TRANSITIONS = new Set(['whip-pan', 'zoom-punch', 'light-leak', 'crossfade']);
const VALID_THREE_PRESETS = new Set([
  'city-sidewalk',
  'cozy-desk-room',
  'heritage-fort-palace',
  'nature-valley',
  'anatomy-holo-stage',
  'science-reactor-lab',
  'cricket-stadium',
  'space-cosmos',
  'studio-stage',
]);
const VALID_THREE_LANDMARKS = new Set([
  'fort-gate',
  'mountain-fort',
  'palace-arches',
  'temple-gopuram',
  'iron-tower',
  'modern-skyline',
]);
const VALID_THREE_TIMES = new Set([
  'daylight',
  'golden-hour',
  'warm-indoor',
  'monsoon-overcast',
  'night-neon',
]);
const VALID_THREE_CAMERAS = new Set([
  'over-shoulder',
  'side-profile-close',
  'wide-establishing',
  'hero-orbit',
  'dolly-in',
  'low-angle-epic',
]);
const VALID_THREE_ACTIONS = new Set([
  'walk',
  'wave',
  'type-at-desk',
  'explain-gesture',
  'point-at-landmark',
  'look-around',
  'celebrate',
  'bat-swing',
]);
const VALID_THREE_EXPRESSIONS = new Set([
  'neutral',
  'happy',
  'curious',
  'surprised',
  'awkward',
  'focused',
]);
const VALID_THREE_HAIRS = new Set(['short-crop', 'textured-side', 'bun', 'bald', 'cap']);
const VALID_VFX_ENVS = new Set([
  'ocean-water',
  'alpine-terrain',
  'bio-microscopic',
  'cosmos-nebula',
  'dark-studio-grid',
  'golden-courtyard',
  'city-street',
  'cozy-room',
]);
const VALID_VFX_ACTORS = new Set([
  'sun-star',
  'volumetric-cloud',
  'earth-planet',
  'volcano-cone',
  'plant-leaf-cell',
  'mountain-peak',
  'h2o-molecule',
  'molecule-cluster',
  'atom-bohr',
  'reactor-core',
  'turbine-rotor',
  'black-hole',
  'crystal-lattice',
  'energy-torus',
  'organic-cell',
  'cell-mitosis',
  'micro-swimmers',
  'dna-helix',
  'brain-3d',
  'heart-lungs-3d',
  'skeleton-3d',
  'stomach-digestive-3d',
  'red-blood-cells',
  'human-holo-body',
  'fort-gateway',
  'palace-domes',
  'temple-tower',
  'character-human',
  'holo-data-pillars',
]);
const VALID_VFX_ANIMS = new Set([
  'float',
  'spin',
  'pulse-beat',
  'orbit',
  'divide-mitosis',
  'undulate',
  'rise',
  'slide-y',
  'walk',
  'wave',
  'explain',
]);
const VALID_VFX_EMITTERS = new Set([
  'none',
  'rising-vapor',
  'solar-rays',
  'rain-storm',
  'snow-blizzard',
  'flowing-stream',
  'neural-sparks',
  'shockwave-rings',
]);

function sanitizeVfxStage(rawStage: unknown): VfxStage | undefined {
  if (!rawStage || typeof rawStage !== 'object') return undefined;
  const st = rawStage as Record<string, unknown>;
  const envRaw = typeof st.environment === 'string' ? st.environment.toLowerCase().trim() : '';
  const vfxRaw = typeof st.vfx === 'string' ? st.vfx.toLowerCase().trim() : '';
  const vfx2Raw = typeof st.vfxSecondary === 'string' ? st.vfxSecondary.toLowerCase().trim() : '';
  const camRaw = typeof st.cameraMotion3D === 'string' ? st.cameraMotion3D.toLowerCase().trim() : '';

  const rawActors = Array.isArray(st.actors) ? st.actors : [];
  const actors: VfxActor[] = [];
  for (let i = 0; i < Math.min(rawActors.length, 8); i++) {
    const item = rawActors[i];
    if (!item || typeof item !== 'object') continue;
    const a = item as Record<string, unknown>;
    const kindRaw = typeof a.kind === 'string' ? a.kind.toLowerCase().trim() : '';
    if (!VALID_VFX_ACTORS.has(kindRaw)) continue;
    const animRaw = typeof a.anim === 'string' ? a.anim.toLowerCase().trim() : '';
    const pos =
      Array.isArray(a.position) &&
      a.position.length === 3 &&
      a.position.every((n) => Number.isFinite(Number(n)))
        ? ([
            Math.max(-8, Math.min(8, Number(a.position[0]))),
            Math.max(-2, Math.min(7, Number(a.position[1]))),
            Math.max(-14, Math.min(4, Number(a.position[2]))),
          ] as [number, number, number])
        : undefined;
    const scaleNum = toOptNum(a.scale);
    const speedNum = toOptNum(a.speed);

    actors.push({
      id: typeof a.id === 'string' && a.id.trim() ? a.id : `actor-${i + 1}`,
      kind: kindRaw as VfxActorKind,
      label: typeof a.label === 'string' && a.label.trim() ? a.label.trim().slice(0, 26) : undefined,
      position: pos,
      scale: scaleNum !== undefined ? Math.min(3.5, Math.max(0.3, scaleNum)) : undefined,
      color: typeof a.color === 'string' ? a.color : undefined,
      emissiveColor: typeof a.emissiveColor === 'string' ? a.emissiveColor : undefined,
      anim: VALID_VFX_ANIMS.has(animRaw) ? (animRaw as VfxActorAnim) : undefined,
      speed: speedNum !== undefined ? Math.min(4, Math.max(0.2, speedNum)) : undefined,
    });
  }

  const bloomNum = toOptNum(st.bloomStrength);

  return {
    environment: VALID_VFX_ENVS.has(envRaw) ? (envRaw as VfxEnvironment) : undefined,
    skyColor: typeof st.skyColor === 'string' ? st.skyColor : undefined,
    accentColor: typeof st.accentColor === 'string' ? st.accentColor : undefined,
    vfx: VALID_VFX_EMITTERS.has(vfxRaw) ? (vfxRaw as VfxEmitterKind) : undefined,
    vfxSecondary: VALID_VFX_EMITTERS.has(vfx2Raw) ? (vfx2Raw as VfxEmitterKind) : undefined,
    cameraMotion3D:
      camRaw === 'orbit-smooth' ||
      camRaw === 'dolly-macro' ||
      camRaw === 'crane-epic' ||
      camRaw === 'ots-cut'
        ? camRaw
        : undefined,
    bloomStrength: bloomNum !== undefined ? Math.min(1.2, Math.max(0, bloomNum)) : undefined,
    actors: actors.length > 0 ? actors : undefined,
  };
}

function sanitizeThreeStage(rawStage: unknown): ThreeStage | undefined {
  if (!rawStage || typeof rawStage !== 'object') return undefined;
  const st = rawStage as Record<string, unknown>;
  const presetRaw = typeof st.preset === 'string' ? st.preset.toLowerCase().trim() : '';
  const landmarkRaw = typeof st.landmarkKind === 'string' ? st.landmarkKind.toLowerCase().trim() : '';
  const timeRaw = typeof st.timeOfDay === 'string' ? st.timeOfDay.toLowerCase().trim() : '';
  const camRaw = typeof st.cameraShot === 'string' ? st.cameraShot.toLowerCase().trim() : '';
  const weatherRaw = typeof st.weather === 'string' ? st.weather.toLowerCase().trim() : '';

  const rawChars = Array.isArray(st.characters) ? st.characters : [];
  const characters: ThreeCharacter[] = [];
  for (let i = 0; i < Math.min(rawChars.length, 3); i++) {
    const item = rawChars[i];
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const actRaw = typeof c.action === 'string' ? c.action.toLowerCase().trim() : '';
    const expRaw = typeof c.expression === 'string' ? c.expression.toLowerCase().trim() : '';
    const hairRaw = typeof c.hairStyle === 'string' ? c.hairStyle.toLowerCase().trim() : '';
    characters.push({
      id: typeof c.id === 'string' && c.id.trim() ? c.id : `char-${i + 1}`,
      name: typeof c.name === 'string' ? c.name : undefined,
      action: VALID_THREE_ACTIONS.has(actRaw) ? (actRaw as ThreeCharAction) : undefined,
      expression: VALID_THREE_EXPRESSIONS.has(expRaw) ? (expRaw as ThreeCharExpression) : undefined,
      shirtColor: typeof c.shirtColor === 'string' ? c.shirtColor : undefined,
      pantsColor: typeof c.pantsColor === 'string' ? c.pantsColor : undefined,
      skinTone: typeof c.skinTone === 'string' ? c.skinTone : undefined,
      hairStyle: VALID_THREE_HAIRS.has(hairRaw) ? (hairRaw as ThreeHairStyle) : undefined,
      hairColor: typeof c.hairColor === 'string' ? c.hairColor : undefined,
    });
  }

  return {
    preset: VALID_THREE_PRESETS.has(presetRaw) ? (presetRaw as ThreePreset) : undefined,
    landmarkKind: VALID_THREE_LANDMARKS.has(landmarkRaw)
      ? (landmarkRaw as ThreeLandmarkKind)
      : undefined,
    timeOfDay: VALID_THREE_TIMES.has(timeRaw) ? (timeRaw as ThreeTimeOfDay) : undefined,
    cameraShot: VALID_THREE_CAMERAS.has(camRaw) ? (camRaw as ThreeCameraShot) : undefined,
    weather:
      weatherRaw === 'clear' ||
      weatherRaw === 'sunbeams' ||
      weatherRaw === 'rain' ||
      weatherRaw === 'snow' ||
      weatherRaw === 'embers'
        ? weatherRaw
        : undefined,
    skyColor: typeof st.skyColor === 'string' ? st.skyColor : undefined,
    accentColor: typeof st.accentColor === 'string' ? st.accentColor : undefined,
    propLabel: typeof st.propLabel === 'string' ? st.propLabel : undefined,
    captionStyle:
      st.captionStyle === 'viral-reel' || st.captionStyle === 'cinematic-pill'
        ? st.captionStyle
        : undefined,
    characters: characters.length > 0 ? characters : undefined,
  };
}

export function normalizeStoryboard(
  raw: unknown,
  fallbackOverrides?: Partial<
    Pick<
      KineStoryboard,
      'templateId' | 'videoFormat' | 'themeId' | 'aspectRatio' | 'pacing' | 'voiceName'
    >
  >
): KineStoryboard {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const rawScenes = Array.isArray(input.scenes) ? input.scenes : [];

  const sanitizedScenes = rawScenes.slice(0, 12).map((s, idx) => {
    const scene = (typeof s === 'object' && s !== null ? s : {}) as Record<string, unknown>;
    const durationNum = Number(scene.durationSec);
    const durationSec = Number.isFinite(durationNum)
      ? Math.min(28, Math.max(2, Number(durationNum.toFixed(2))))
      : 5;

    const rawCam = typeof scene.cameraMotion === 'string' ? scene.cameraMotion.toLowerCase().trim() : '';
    const cameraMotion = VALID_CAMERAS.has(rawCam) ? (rawCam as CameraMotion) : undefined;
    const rawAtmo = typeof scene.atmosphere === 'string' ? scene.atmosphere.toLowerCase().trim() : '';
    const atmosphere = VALID_ATMOSPHERES.has(rawAtmo) ? (rawAtmo as AtmosphereVfx) : undefined;
    const rawMod = typeof scene.visualModule === 'string' ? scene.visualModule.toLowerCase().trim() : '';
    const visualModule = VALID_MODULES.has(rawMod) ? (rawMod as VisualModule) : undefined;
    const rawShader = typeof scene.shaderBackdrop === 'string' ? scene.shaderBackdrop.toLowerCase().trim() : '';
    const shaderBackdrop = VALID_SHADERS.has(rawShader) ? (rawShader as ShaderBackdrop) : undefined;
    const rawTrans = typeof scene.transitionStyle === 'string' ? scene.transitionStyle.toLowerCase().trim() : '';
    const transitionStyle = VALID_TRANSITIONS.has(rawTrans) ? (rawTrans as TransitionStyle) : undefined;

    return {
      ...scene,
      cameraMotion,
      atmosphere,
      visualModule,
      shaderBackdrop,
      transitionStyle,
      bRollQueries: Array.isArray(scene.bRollQueries)
        ? scene.bRollQueries.filter((q): q is string => typeof q === 'string' && q.trim().length > 0).slice(0, 3)
        : undefined,
      vfxStage: sanitizeVfxStage(scene.vfxStage),
      threeStage: sanitizeThreeStage(scene.threeStage),
      motionStage: sanitizeMotionStage(scene.motionStage),
      id: typeof scene.id === 'string' && scene.id.trim() ? scene.id : `scene-${idx + 1}`,
      durationSec,
      badge: typeof scene.badge === 'string' && scene.badge.trim() ? scene.badge : `0${idx + 1}`,
      headline:
        typeof scene.headline === 'string' && scene.headline.trim()
          ? scene.headline
          : `Scene ${idx + 1}`,
      subheadline: typeof scene.subheadline === 'string' ? scene.subheadline : '',
      voiceoverScript:
        typeof scene.voiceoverScript === 'string' && scene.voiceoverScript.trim()
          ? scene.voiceoverScript
          : typeof scene.subheadline === 'string' && scene.subheadline.trim()
            ? scene.subheadline
            : typeof scene.headline === 'string'
              ? scene.headline
              : '',
    };
  });

  const candidate = {
    id:
      typeof input.id === 'string' && input.id.trim()
        ? input.id
        : `kine-${Date.now().toString(36)}`,
    title:
      typeof input.title === 'string' && input.title.trim()
        ? input.title
        : 'Untitled Motion Project',
    subtitle: typeof input.subtitle === 'string' ? input.subtitle : '',
    templateId:
      fallbackOverrides?.templateId ??
      (TemplateIdSchema.safeParse(input.templateId).success
        ? (input.templateId as TemplateId)
        : 'cinematic-explainer'),
    videoFormat:
      fallbackOverrides?.videoFormat ??
      (VideoFormatSchema.safeParse(input.videoFormat).success
        ? (input.videoFormat as VideoFormat)
        : sanitizedScenes.length >= 5
          ? 'long-form'
          : 'reel'),
    themeId:
      fallbackOverrides?.themeId ??
      (ThemeIdSchema.safeParse(input.themeId).success
        ? (input.themeId as ThemeId)
        : 'warm-cream'),
    aspectRatio:
      fallbackOverrides?.aspectRatio ??
      (AspectRatioSchema.safeParse(input.aspectRatio).success
        ? (input.aspectRatio as AspectRatio)
        : '16:9'),
    fps: 60,
    pacing:
      fallbackOverrides?.pacing ??
      (PacingSchema.safeParse(input.pacing).success
        ? (input.pacing as Pacing)
        : 'balanced'),
    showGrid: typeof input.showGrid === 'boolean' ? input.showGrid : true,
    showGrain: typeof input.showGrain === 'boolean' ? input.showGrain : true,
    sfxEnabled: typeof input.sfxEnabled === 'boolean' ? input.sfxEnabled : true,
    musicMood: MusicMoodSchema.safeParse(input.musicMood).success
      ? (input.musicMood as MusicMood)
      : 'cinematic',
    voiceName:
      fallbackOverrides?.voiceName ??
      (VoiceNameSchema.safeParse(input.voiceName).success
        ? (input.voiceName as VoiceName)
        : 'Kore'),
    brandTag:
      typeof input.brandTag === 'string' && input.brandTag.trim() ? input.brandTag : 'kine.',
    scenes:
      sanitizedScenes.length > 0
        ? sanitizedScenes
        : [
            {
              id: 'scene-1',
              durationSec: 4,
              badge: '01',
              headline: 'Motion Graphics Ready',
              subheadline: 'Edit every element live with zero cloud GPU cost.',
              voiceoverScript: 'Edit every element live with zero cloud GPU cost.',
            },
          ],
  };

  return KineStoryboardSchema.parse(candidate);
}
