import type { AspectRatio, KineScene, KineStoryboard, Pacing, TemplateId } from './schema.js';

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  styleReference: string;
  description: string;
  bestFor: string;
  defaultAspectRatio: AspectRatio;
}

export const TEMPLATE_DEFINITIONS: Record<TemplateId, TemplateDefinition> = {
  'cinematic-explainer': {
    id: 'cinematic-explainer',
    name: 'GenAI 3D Cinema & Documentary',
    styleReference: 'FLUX Pixar-3D Renders + 3D Depth Parallax + AI Voice',
    description:
      'Bespoke AI-generated 3D Pixar/Octane renders & verified HD visuals animated at 60fps with 3D spatial depth parallax, sweeping volumetric light, dynamic multi-shot cuts, and neural voiceover.',
    bestFor: 'Any topic—human body, science, history, travel, nature, biographies & explainers',
    defaultAspectRatio: '16:9',
  },
  'three-3d-animation': {
    id: 'three-3d-animation',
    name: '3D Character World (Three.js)',
    styleReference: '@animate.cloud / Live WebGL 3D Skit Stage',
    description:
      'Real-time WebGL Three.js 3D worlds, landmarks & hologram stages with articulated 3D human characters, dynamic 3D camera cuts, and synced neural voiceover.',
    bestFor: 'Relatable street skits, desk stories, 3D hologram presenters & Reels',
    defaultAspectRatio: '9:16',
  },
  'animated-scene': {
    id: 'animated-scene',
    name: 'Generative Motion Canvas',
    styleReference: 'Kurzgesagt / Vox Animated Visual',
    description:
      'Bespoke AI-directed vector illustrations with real 60fps physics—spinning turbines, orbiting atoms, flowing fluid loops, sliding mechanisms, and glowing bursts.',
    bestFor: 'Science, engineering, how anything works, biology & visual stories',
    defaultAspectRatio: '16:9',
  },
  'system-explainer': {
    id: 'system-explainer',
    name: 'System Explainer',
    styleReference: 'ByteByteGo / Architecture',
    description:
      'Animated system topology nodes, flowing SVG data-packet trails along Bézier curves, throughput pills, and clean code snippets.',
    bestFor: 'Engineering breakdowns, cloud architectures, APIs & payments',
    defaultAspectRatio: '16:9',
  },
  'kinetic-data-chart': {
    id: 'kinetic-data-chart',
    name: 'Kinetic Data Chart',
    styleReference: 'Vox / Financial Times',
    description:
      'Spring-animated bar and trend charts, rolling number counters, editorial takeaway callouts, and source attribution.',
    bestFor: 'Benchmarks, macro finance, SaaS metrics & market research',
    defaultAspectRatio: '16:9',
  },
  'story-timeline': {
    id: 'story-timeline',
    name: 'Story Timeline',
    styleReference: 'Editorial History / Event',
    description:
      'Animated era spine, rolling dramatic year counters, staggered milestone cards, and punchy closing impact numbers.',
    bestFor: 'Historical breakdowns, company origin stories & roadmaps',
    defaultAspectRatio: '16:9',
  },
  'viral-hook-reel': {
    id: 'viral-hook-reel',
    name: 'Viral Hook Reel',
    styleReference: 'Fireship / High-Retention',
    description:
      'Rhythmic word-by-word kinetic text slams, highlighted accent pills, and floating telemetry metrics engineered for retention.',
    bestFor: 'YouTube Shorts, Instagram Reels, X video hooks & explainers',
    defaultAspectRatio: '9:16',
  },
  'versus-battle': {
    id: 'versus-battle',
    name: 'Versus Battle',
    styleReference: 'Head-to-Head Comparison',
    description:
      'Split-screen contender cards, metric-by-metric animated comparison bars, pros breakdown, and a spring-slammed final verdict.',
    bestFor: 'Framework comparisons, product vs competitor & tech debates',
    defaultAspectRatio: '16:9',
  },
  'product-launch': {
    id: 'product-launch',
    name: 'Product Launch',
    styleReference: 'Linear / Apple Keynote',
    description:
      'Minimalist animated UI window mockups, sweeping studio light reveals, cascading feature pills, and crisp closing CTA.',
    bestFor: 'Seed decks, Product Hunt launches, changelogs & landing teasers',
    defaultAspectRatio: '16:9',
  },
};

export const TEMPLATE_LIST: TemplateDefinition[] = Object.values(TEMPLATE_DEFINITIONS);

export function getDimensions(aspectRatio: AspectRatio): { width: number; height: number } {
  switch (aspectRatio) {
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '16:9':
    default:
      return { width: 1920, height: 1080 };
  }
}

export function getSpringConfig(pacing: Pacing): { damping: number; stiffness: number; mass: number } {
  switch (pacing) {
    case 'snappy':
      return { damping: 16, stiffness: 260, mass: 0.7 };
    case 'cinematic':
      return { damping: 24, stiffness: 110, mass: 1.1 };
    case 'balanced':
    default:
      return { damping: 19, stiffness: 175, mass: 0.85 };
  }
}

export interface SceneTiming {
  scene: KineScene;
  index: number;
  startFrame: number;
  durationInFrames: number;
  startSec: number;
  endSec: number;
}

export function getSceneTimings(storyboard: KineStoryboard): {
  timings: SceneTiming[];
  totalFrames: number;
  totalDurationSec: number;
} {
  const fps = storyboard.fps || 60;
  let cursorFrame = 0;
  let cursorSec = 0;

  const timings: SceneTiming[] = storyboard.scenes.map((scene, index) => {
    const durationInFrames = Math.max(fps, Math.round(scene.durationSec * fps));
    const startFrame = cursorFrame;
    const startSec = cursorSec;
    cursorFrame += durationInFrames;
    cursorSec += scene.durationSec;

    return {
      scene,
      index,
      startFrame,
      durationInFrames,
      startSec,
      endSec: cursorSec,
    };
  });

  return {
    timings,
    totalFrames: Math.max(fps, cursorFrame),
    totalDurationSec: Number(cursorSec.toFixed(1)),
  };
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createDefaultScene(templateId: TemplateId, index: number): KineScene {
  const id = `scene-${Date.now().toString(36)}-${index + 1}`;
  const badge = `0${index + 1}`;

  switch (templateId) {
    case 'three-3d-animation':
      return {
        id,
        durationSec: 5.5,
        badge,
        headline: '3D Animated Story Scene',
        subheadline: 'Articulated 3D characters and sunlit Three.js environments rendered live at 60fps.',
        voiceoverScript:
          'Watch how full three-dimensional worlds and expressive characters bring any story to life right inside your browser.',
        accentMetric: '60 FPS',
        accentMetricLabel: '3D WEBGL ENGINE',
        threeStage: {
          preset: 'city-sidewalk',
          timeOfDay: 'golden-hour',
          cameraShot: 'over-shoulder',
          weather: 'sunbeams',
          captionStyle: 'viral-reel',
          characters: [
            {
              id: 'c1',
              action: 'wave',
              expression: 'happy',
              shirtColor: '#F8FAFC',
              pantsColor: '#3B5998',
              skinTone: '#E8B89A',
              hairStyle: 'textured-side',
              hairColor: '#2B1D12',
            },
            {
              id: 'c2',
              action: 'walk',
              expression: 'curious',
              shirtColor: '#EAB308',
              pantsColor: '#4A3728',
              skinTone: '#8D5524',
              hairStyle: 'short-crop',
              hairColor: '#111113',
            },
          ],
        },
      };
    case 'cinematic-explainer':
      return {
        id,
        durationSec: 5.5,
        badge,
        headline: 'Cinematic Visual Story',
        subheadline: 'Smooth 60fps camera motion, live atmospheric particles, and synced AI narration.',
        voiceoverScript:
          'Every scene combines high-resolution imagery, silky camera motion, atmospheric effects, and crisp neural narration.',
        accentMetric: '60 FPS',
        accentMetricLabel: 'CINEMA ENGINE',
        visualQuery: 'Himalayas sunrise mountains',
        cameraMotion: 'zoom-in',
        atmosphere: 'sunbeams',
        moodColor: '#F59E0B',
      };
    case 'animated-scene':
      return {
        id,
        durationSec: 5,
        badge,
        headline: 'Kinetic Energy in Motion',
        subheadline: 'Custom animated vector layers driven at 60fps with real motion physics.',
        voiceoverScript:
          'Every component on the canvas animates independently—from spinning rotors to glowing fluid streams.',
        accentMetric: '60 FPS',
        accentMetricLabel: 'VECTOR MOTION',
        motionStage: {
          backdropFrom: '#101828',
          backdropTo: '#1D2939',
          accentGlowColor: '#38BDF8',
          caption: 'Custom Animated Illustration Stage',
          elements: [
            { id: 'ring-1', type: 'circle', cx: 500, cy: 280, r: 150, fill: 'none', stroke: '#38BDF8', strokeWidth: 2, strokeDasharray: '8 8', anim: 'spin', speed: 0.4, originX: 500, originY: 280 },
            { id: 'core-glow', type: 'circle', cx: 500, cy: 280, r: 64, fill: '#F97316', glow: true, anim: 'pulse', speed: 1.5, amplitude: 14 },
            { id: 'pulse-wave', type: 'circle', cx: 500, cy: 280, r: 80, fill: 'none', stroke: '#FBBF24', strokeWidth: 3, glow: true, anim: 'radiate', speed: 1.1, amplitude: 110 },
            { id: 'orb-1', type: 'circle', cx: 500, cy: 280, r: 14, fill: '#38BDF8', glow: true, anim: 'orbit', originX: 500, originY: 280, orbitRadius: 150, speed: 1.4 },
            { id: 'orb-2', type: 'circle', cx: 500, cy: 280, r: 11, fill: '#A78BFA', glow: true, anim: 'orbit', originX: 500, originY: 280, orbitRadius: 150, speed: 1.4, delaySec: 1.2 },
            { id: 'lbl', type: 'text', x: 500, y: 495, text: 'ANIMATED CORE MECHANISM', fill: '#E2E8F0', fontSize: 18, fontWeight: 600, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.3 },
          ],
        },
      };
    case 'system-explainer':
      return {
        id,
        durationSec: 4.5,
        badge,
        headline: 'Distributed Request Pipeline',
        subheadline: 'Edge routing splits read and write workloads under 12ms p99.',
        voiceoverScript:
          'Requests enter at the edge gateway and fan out to stateless workers with sub-twelve millisecond latency.',
        accentMetric: '11.4ms',
        accentMetricLabel: 'P99 LATENCY',
        nodes: [
          { id: 'n1', label: 'Client App', sublabel: 'HTTPS / QUIC', kind: 'client' },
          { id: 'n2', label: 'Edge Gateway', sublabel: 'Rate Limit + Auth', kind: 'gateway', highlight: true },
          { id: 'n3', label: 'Core Worker', sublabel: 'Stateless Pool', kind: 'service', metric: '99.99%' },
          { id: 'n4', label: 'Primary Ledger', sublabel: 'Sharded Postgres', kind: 'db' },
        ],
        edges: [
          { from: 'n1', to: 'n2', label: 'TLS 1.3' },
          { from: 'n2', to: 'n3', label: 'gRPC' },
          { from: 'n3', to: 'n4', label: 'ACID Write' },
        ],
        codeSnippet: 'await ledger.commit({ idempotencyKey, isolation: "SERIALIZABLE" });',
      };
    case 'kinetic-data-chart':
      return {
        id,
        durationSec: 4.5,
        badge,
        headline: 'Quarterly Growth Acceleration',
        subheadline: 'Compounding adoption after dropping recurring subscriptions.',
        voiceoverScript:
          'Adoption accelerated fourfold once creators switched from monthly fees to instant browser rendering.',
        accentMetric: '4.2×',
        accentMetricLabel: 'YOY LIFT',
        chartType: 'bar',
        unit: 'K',
        sourceLabel: 'Internal Telemetry · Q4 2026',
        chartData: [
          { label: 'Q1', value: 24, displayValue: '24K' },
          { label: 'Q2', value: 46, displayValue: '46K', delta: '+91%' },
          { label: 'Q3', value: 78, displayValue: '78K', delta: '+70%' },
          { label: 'Q4', value: 112, displayValue: '112K', delta: '+44%', highlight: true },
        ],
      };
    case 'story-timeline':
      return {
        id,
        durationSec: 4.5,
        badge,
        year: '1889',
        eraLabel: 'CONSTRUCTION MILESTONE',
        headline: 'From Blueprint to Skyline',
        subheadline: 'Prefabricated ironwork allowed 300 workers to assemble 18,038 pieces.',
        voiceoverScript:
          'Every iron beam arrived pre-punched within a tenth of a millimeter, finishing ahead of schedule.',
        accentMetric: '2 yrs 2 mos',
        accentMetricLabel: 'BUILD TIME',
        milestones: [
          { year: '1887', title: 'Foundations Laid', detail: 'Hydraulic caissons anchor 4 piers.' },
          { year: '1888', title: 'First Platform', detail: 'Precision trusses join 57m above ground.' },
          { year: '1889', title: 'Summit Crowned', detail: '300m iron lattice opens for the World Fair.', highlight: true },
        ],
      };
    case 'viral-hook-reel':
      return {
        id,
        durationSec: 3.5,
        badge,
        headline: 'Stop Paying $40 Every Month',
        subheadline: 'Your laptop already has a hardware H.264 encoder built in.',
        voiceoverScript:
          'Stop paying forty dollars every month. Your browser already has a hardware video encoder.',
        kineticWords: ['STOP', 'PAYING', '$40/MO', 'FOR', 'CLOUD', 'GPUS'],
        highlightWords: ['$40/MO', 'GPUS'],
        statPills: [
          { label: 'Render Cost', value: '$0.00' },
          { label: 'Output', value: '60 FPS HD' },
        ],
      };
    case 'versus-battle':
      return {
        id,
        durationSec: 5,
        badge,
        headline: 'Head-to-Head Benchmark',
        subheadline: 'Real-world production bundles measured across 50,000 components.',
        voiceoverScript:
          'When we benchmark real production workloads side by side, memory overhead tells the real story.',
        leftSide: {
          name: 'Contender A',
          tag: 'Ecosystem Leader',
          score: '91',
          pros: ['Massive hiring pool', 'Battle-tested tooling'],
        },
        rightSide: {
          name: 'Contender B',
          tag: 'Speed Specialist',
          score: '95',
          pros: ['Smaller runtime bundle', 'Fine-grained reactivity'],
        },
        metrics: [
          { label: 'Cold Startup', leftValue: 78, rightValue: 94, leftDisplay: '142ms', rightDisplay: '86ms', winner: 'right' },
          { label: 'Bundle Weight', leftValue: 70, rightValue: 92, leftDisplay: '44 KB', rightDisplay: '18 KB', winner: 'right' },
          { label: 'Ecosystem Depth', leftValue: 98, rightValue: 82, leftDisplay: '9.8/10', rightDisplay: '8.2/10', winner: 'left' },
        ],
        verdict: 'Choose A for team scale, B for raw bundle speed.',
      };
    case 'product-launch':
    default:
      return {
        id,
        durationSec: 4.5,
        badge,
        headline: 'Designed for Speed. Built for Craft.',
        subheadline: 'Instant 60fps previews with live inspector overrides.',
        voiceoverScript:
          'Designed for speed and built for craft. Edit every headline live and export straight from your browser.',
        uiMockup: {
          windowTitle: 'Kine Studio · Live Canvas',
          urlBar: 'kine.studio/workspace',
          heroMetric: '60 FPS',
          heroMetricLabel: 'LOCAL WEBCODECS ENGINE',
          features: [
            { title: 'Zero GPU Tax', desc: 'Renders crisp MP4 directly on your device', tag: '₹0 Server' },
            { title: 'Director JSON', desc: 'Deterministic layouts that never crash', tag: 'Type-Safe' },
            { title: '1-Click Themes', desc: 'Re-skin entire storyboards instantaneously', tag: '4 Palettes' },
          ],
          ctaLabel: 'Export 1080p MP4 →',
        },
      };
  }
}
