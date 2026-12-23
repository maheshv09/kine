import { z } from 'zod';

export const TemplateIdSchema = z.enum([
  'system-explainer',
  'kinetic-data-chart',
  'story-timeline',
  'viral-hook-reel',
  'versus-battle',
  'product-launch',
]);
export type TemplateId = z.infer<typeof TemplateIdSchema>;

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

export const KineSceneSchema = z.object({
  id: z.string().min(1),
  durationSec: z.number().min(1.5).max(15).default(4),
  badge: z.string().optional().default('CHAPTER'),
  headline: z.string().min(1),
  subheadline: z.string().optional().default(''),
  voiceoverScript: z.string().optional().default(''),
  accentMetric: z.string().optional(),
  accentMetricLabel: z.string().optional(),
  callout: z.string().optional(),
  sourceLabel: z.string().optional(),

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
  themeId: ThemeIdSchema.default('warm-cream'),
  aspectRatio: AspectRatioSchema.default('16:9'),
  fps: z.number().int().min(24).max(60).default(60),
  pacing: PacingSchema.default('balanced'),
  showGrid: z.boolean().default(true),
  showGrain: z.boolean().default(true),
  sfxEnabled: z.boolean().default(true),
  brandTag: z.string().optional().default('kine.'),
  scenes: z.array(KineSceneSchema).min(1).max(10),
});
export type KineStoryboard = z.infer<typeof KineStoryboardSchema>;

export const GenerateRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(800),
  templateId: TemplateIdSchema.optional(),
  themeId: ThemeIdSchema.optional(),
  aspectRatio: AspectRatioSchema.optional(),
  pacing: PacingSchema.optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export interface TemplateCatalogItem {
  slug: string;
  category:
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

export function normalizeStoryboard(
  raw: unknown,
  fallbackOverrides?: Partial<Pick<KineStoryboard, 'templateId' | 'themeId' | 'aspectRatio' | 'pacing'>>
): KineStoryboard {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const rawScenes = Array.isArray(input.scenes) ? input.scenes : [];

  const sanitizedScenes = rawScenes.slice(0, 8).map((s, idx) => {
    const scene = (typeof s === 'object' && s !== null ? s : {}) as Record<string, unknown>;
    const durationNum = Number(scene.durationSec);
    const durationSec = Number.isFinite(durationNum)
      ? Math.min(12, Math.max(2, Number(durationNum.toFixed(1))))
      : 4;

    return {
      ...scene,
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
        : 'system-explainer'),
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
