import type { TemplateCatalogItem } from './schema.js';

export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [
  {
    slug: 'how-evaporation-powers-storms-3d',
    category: 'Science & How-It-Works',
    featuredChip: 'How evaporation works (3D VFX)',
    seoTitle: 'How Evaporation Works — 60fps Three.js PBR & UnrealBloom 3D VFX Explainer',
    seoDescription:
      'Real-time 60fps 3D ocean wave simulation, volumetric solar photon rays, escaping 3D H2O molecules, rising vapor particles, and 3D cloud condensation.',
    tags: ['3D VFX', 'Evaporation', 'Physics', 'Three.js', 'UnrealBloom'],
    storyboard: {
      id: 'tpl-evaporation-3d-vfx',
      title: 'How Evaporation Lifts Oceans Into Clouds',
      subtitle: 'Real-time 60fps Three.js PBR 3D ocean waves, H2O molecules & UnrealBloom solar VFX',
      templateId: 'three-3d-animation',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: false,
      showGrain: false,
      sfxEnabled: true,
      musicMood: 'cinematic',
      voiceName: 'Kore',
      brandTag: 'kine.',
      scenes: [
        {
          id: 'evap-1',
          durationSec: 5.5,
          badge: '01 · SOLAR RADIATION',
          headline: 'Sunlight Energizes the Ocean Surface',
          subheadline: 'Golden solar photons strike liquid waves, pumping kinetic energy into surface H2O.',
          voiceoverScript:
            'Every second, blazing solar radiation strikes the ocean surface, pumping thermal energy into trillions of water molecules.',
          accentMetric: '2.26 MJ/kg',
          accentMetricLabel: 'LATENT HEAT',
          vfxStage: {
            environment: 'ocean-water',
            vfx: 'rising-vapor',
            vfxSecondary: 'solar-rays',
            cameraMotion3D: 'orbit-smooth',
            accentColor: '#38BDF8',
            bloomStrength: 0.5,
            actors: [
              { id: 'sun', kind: 'sun-star', label: 'SOLAR PHOTONS', position: [1.85, 2.75, -3.2], scale: 1.0 },
              { id: 'h2o', kind: 'h2o-molecule', label: 'SURFACE H2O', position: [-0.7, 1.05, -1.7], scale: 0.95, anim: 'rise' },
            ],
          },
        },
        {
          id: 'evap-2',
          durationSec: 5.5,
          badge: '02 · MOLECULAR ESCAPE',
          headline: 'Fast H2O Molecules Break Free as Vapor',
          subheadline: 'High-velocity molecules snap hydrogen bonds and launch upward as invisible water vapor.',
          voiceoverScript:
            'The fastest vibrating water molecules snap their hydrogen bonds and launch skyward as invisible rising vapor.',
          accentMetric: '600 m/s',
          accentMetricLabel: 'MOLECULAR SPEED',
          vfxStage: {
            environment: 'ocean-water',
            vfx: 'rising-vapor',
            cameraMotion3D: 'dolly-macro',
            accentColor: '#F59E0B',
            bloomStrength: 0.52,
            actors: [
              { id: 'mols', kind: 'molecule-cluster', label: 'ESCAPING H2O VAPOR', position: [0, 1.35, -1.65], scale: 1.25, anim: 'rise' },
            ],
          },
        },
        {
          id: 'evap-3',
          durationSec: 5.5,
          badge: '03 · CLOUD CONDENSATION',
          headline: 'Cooling Vapor Condenses Into Storm Clouds',
          subheadline: 'High in the cold troposphere, rising moisture clusters into billowing rain clouds.',
          voiceoverScript:
            'Miles above Earth, cold air slows that rising vapor back down, condensing it into towering rain clouds.',
          accentMetric: '100% RH',
          accentMetricLabel: 'DEW POINT',
          vfxStage: {
            environment: 'alpine-terrain',
            vfx: 'rain-storm',
            cameraMotion3D: 'crane-epic',
            accentColor: '#60A5FA',
            bloomStrength: 0.44,
            actors: [
              { id: 'cld-1', kind: 'volumetric-cloud', label: 'CUMULUS CONDENSATION', position: [-0.75, 2.35, -2.35], scale: 1.25 },
              { id: 'cld-2', kind: 'volumetric-cloud', label: 'PRECIPITATION FRONT', position: [1.05, 2.5, -2.8], scale: 1.05, color: '#CBD5E1' },
            ],
          },
        },
      ],
    },
  },
  {
    slug: 'the-four-seasons-of-india',
    category: 'Science & How-It-Works',
    featuredChip: 'Seasons of India',
    seoTitle: 'The Four Seasons of India — Cinematic 60fps AI Documentary Video',
    seoDescription:
      'Full-bleed 60fps cinematic explainer showcasing India’s Summer, Southwest Monsoon, Post-Monsoon, and Himalayan Winter with live atmospheric VFX and ambient soundtrack.',
    tags: ['India', 'Seasons', 'Monsoon', 'Documentary', 'Cinema'],
    storyboard: {
      id: 'tpl-seasons-india',
      title: 'The Four Seasons of India',
      subtitle: 'From scorching golden dunes to monsoon rains and Himalayan snow',
      templateId: 'cinematic-explainer',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'cinematic',
      showGrid: false,
      showGrain: true,
      sfxEnabled: true,
      musicMood: 'cinematic',
      voiceName: 'Kore',
      brandTag: 'kine.',
      scenes: [
        {
          id: 'ind-summer',
          durationSec: 6.5,
          badge: '01 · SUMMER (MAR – MAY)',
          headline: 'Golden Heat Across the Plains',
          highlightKeyword: 'Heat',
          subheadline:
            'Intense solar heating builds a low-pressure thermal engine across Rajasthan and central India.',
          voiceoverScript:
            'From March to May, relentless sun heats the Indian plains, creating the low-pressure engine that pulls in the monsoon.',
          accentMetric: '45°C',
          accentMetricLabel: 'PEAK SUMMER',
          visualQuery: 'Thar Desert Rajasthan',
          visualModule: 'globe-3d',
          shaderBackdrop: 'golden-anamorphic',
          imageUrl:
            '/api/media/image?url=https%3A%2F%2Fthumb.wikimedia.org%2Fwikipedia%2Fcommons%2Fthumb%2F9%2F92%2FThar_desert_Rajasthan_India.jpg%2F1280px-Thar_desert_Rajasthan_India.jpg',
          imageFit: 'cover',
          cameraMotion: 'zoom-in',
          atmosphere: 'sunbeams',
          moodColor: '#F59E0B',
        },
        {
          id: 'ind-monsoon',
          durationSec: 6.5,
          badge: '02 · MONSOON (JUN – SEP)',
          headline: 'The Southwest Monsoon Arrives',
          highlightKeyword: 'Monsoon',
          subheadline:
            'Moisture-laden ocean winds strike the Western Ghats, delivering over 75% of India’s annual rainfall.',
          voiceoverScript:
            'In June, moisture-rich winds surge off the Indian Ocean, transforming dry earth into emerald forests and roaring rivers.',
          accentMetric: '75%',
          accentMetricLabel: 'ANNUAL RAINFALL',
          visualQuery: 'Kerala monsoon clouds hills',
          visualModule: 'fluid-monsoon-cfd',
          shaderBackdrop: 'monsoon-fluid',
          imageUrl:
            '/api/media/image?url=https%3A%2F%2Flive.staticflickr.com%2F3756%2F9421742217_bfefed0982_b.jpg',
          imageFit: 'cover',
          cameraMotion: 'pan-right',
          atmosphere: 'rain',
          moodColor: '#38BDF8',
        },
        {
          id: 'ind-winter',
          durationSec: 6.5,
          badge: '03 · WINTER (DEC – FEB)',
          headline: 'Himalayan Snow & Crisp Skies',
          highlightKeyword: 'Himalayan',
          subheadline:
            'Cool dry winds sweep south while fresh snowfall blankets Kashmir, Himachal, and Uttarakhand.',
          voiceoverScript:
            'By December, clear blue skies return across the peninsula while fresh winter snow crowns the towering Himalayas.',
          accentMetric: '-5°C',
          accentMetricLabel: 'HIMALAYAN PEAKS',
          visualQuery: 'Kashmir Himalayas winter snow',
          visualModule: 'globe-3d',
          shaderBackdrop: 'aurora-silk',
          imageUrl:
            '/api/media/image?url=https%3A%2F%2Fthumb.wikimedia.org%2Fwikipedia%2Fcommons%2Fthumb%2Fb%2Fb7%2FKashmir%252C_aerial_view_of_snow-clad_mountains_-_20170201_161036.jpg%2F1280px-Kashmir%252C_aerial_view_of_snow-clad_mountains_-_20170201_161036.jpg',
          imageFit: 'cover',
          cameraMotion: 'zoom-out',
          atmosphere: 'snow',
          moodColor: '#60A5FA',
        },
      ],
    },
  },
  {
    slug: 'awkward-street-wave-3d-reel',
    category: 'Viral Reel',
    featuredChip: '3D Street Story (@animate.cloud style)',
    seoTitle: 'The Awkward Street Wave — 60fps Three.js 3D Character Animation Reel',
    seoDescription:
      'Real-time WebGL Three.js 3D sidewalk world with articulated 3D human characters, dynamic over-the-shoulder camera cuts, sunlit shadows, and viral outlined captions.',
    tags: ['3D Animation', 'Three.js', 'Characters', 'Viral Reel', 'Story'],
    storyboard: {
      id: 'tpl-3d-street-wave',
      title: 'When You Wave Back by Mistake',
      subtitle: 'Real-time 60fps Three.js 3D characters, shadows & over-the-shoulder cinema cuts',
      templateId: 'three-3d-animation',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: false,
      showGrain: false,
      sfxEnabled: true,
      musicMood: 'upbeat',
      voiceName: 'Puck',
      brandTag: 'kine.',
      scenes: [
        {
          id: 'wave-1',
          durationSec: 5.5,
          badge: '01 · THE WAVE',
          headline: 'Someone Across the Sidewalk Waves',
          subheadline: 'You lock eyes on a sunny afternoon street and instinctively raise your hand.',
          voiceoverScript:
            'If someone waves at you on the sidewalk, and you confidently wave right back...',
          accentMetric: '60 FPS',
          accentMetricLabel: '3D WEBGL',
          threeStage: {
            preset: 'city-sidewalk',
            timeOfDay: 'daylight',
            cameraShot: 'over-shoulder',
            weather: 'clear',
            accentColor: '#6D5EF6',
            characters: [
              {
                id: 'me',
                action: 'wave',
                expression: 'awkward',
                shirtColor: '#F5F5F4',
                pantsColor: '#3B5998',
                skinTone: '#E5B596',
                hairStyle: 'textured-side',
              },
              {
                id: 'stranger',
                action: 'wave',
                expression: 'happy',
                shirtColor: '#EAB308',
                pantsColor: '#4A3728',
                skinTone: '#7B4B2A',
                hairStyle: 'short-crop',
              },
              {
                id: 'behind',
                action: 'walk',
                expression: 'happy',
                shirtColor: '#E04F33',
                pantsColor: '#2563EB',
                skinTone: '#E5B596',
                hairStyle: 'bun',
              },
            ],
          },
        },
        {
          id: 'wave-2',
          durationSec: 5.5,
          badge: '02 · LATE NIGHT BUILD',
          headline: '2 AM Solo Founder at the Desk',
          subheadline: 'Warm clay studio lighting, weathered oak desk, steaming coffee, and live 3D keystrokes.',
          voiceoverScript:
            'Hours later at your desk, you replay that exact three-second moment over a hot mug of coffee.',
          accentMetric: '2:14 AM',
          accentMetricLabel: 'CLAY STUDIO',
          threeStage: {
            preset: 'cozy-desk-room',
            timeOfDay: 'warm-indoor',
            cameraShot: 'side-profile-close',
            weather: 'sunbeams',
            propLabel: 'Fable 9 ↑',
            accentColor: '#D96B38',
            characters: [
              {
                id: 'dev',
                action: 'type-at-desk',
                expression: 'focused',
                shirtColor: '#6B705C',
                pantsColor: '#292524',
                skinTone: '#E6B89C',
                hairStyle: 'textured-side',
                hairColor: '#2D1E14',
              },
            ],
          },
        },
        {
          id: 'wave-3',
          durationSec: 5.5,
          badge: '03 · 3D ANATOMY HOLOGRAM',
          headline: 'Interactive 3D Heart & Lungs',
          subheadline: 'Live beating 3D cardiac hologram on a medical projector stage.',
          voiceoverScript:
            'Even complex human anatomy comes alive with real-time beating organs and glowing DNA strands.',
          accentMetric: '100K/day',
          accentMetricLabel: 'HEARTBEATS',
          threeStage: {
            preset: 'anatomy-holo-stage',
            timeOfDay: 'night-neon',
            cameraShot: 'hero-orbit',
            weather: 'clear',
            accentColor: '#EF4444',
            characters: [
              {
                id: 'doc',
                action: 'explain-gesture',
                expression: 'happy',
                shirtColor: '#F8FAFC',
                pantsColor: '#1E293B',
                hairStyle: 'textured-side',
              },
            ],
          },
        },
      ],
    },
  },
  {
    slug: 'how-a-nuclear-reactor-works',
    category: 'Science & How-It-Works',
    featuredChip: 'How a nuclear reactor works',
    seoTitle: 'How a Nuclear Reactor Works — 60fps Animated Physics Explainer',
    seoDescription:
      'Bespoke 60fps animated cutaway illustration showing Uranium-235 fission chain reactions, plunging control rods, pressurized steam loops, and spinning turbines.',
    tags: ['Nuclear Energy', 'Physics', 'Engineering', 'Science', 'Animation'],
    storyboard: {
      id: 'tpl-nuclear-reactor',
      title: 'How a Nuclear Reactor Works',
      subtitle: 'From splitting Uranium-235 atoms to spinning gigawatt turbines',
      templateId: 'animated-scene',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'nuc-1',
          durationSec: 5,
          badge: '01 · NUCLEAR FISSION',
          headline: 'One Neutron Splits Uranium-235',
          subheadline:
            'A slow neutron strikes a Uranium-235 nucleus, releasing immense thermal energy and three new neutrons.',
          voiceoverScript:
            'Deep inside the fuel rods, a single neutron strikes a Uranium-235 atom—splitting it apart and unleashing heat plus three new neutrons to sustain the chain reaction.',
          accentMetric: '200 MeV',
          accentMetricLabel: 'PER ATOM SPLIT',
          motionStage: {
            backdropFrom: '#0C1424',
            backdropTo: '#162238',
            accentGlowColor: '#38BDF8',
            caption: 'Chain Reaction Inside Zirconium Fuel Rods',
            elements: [
              // Subtle concentric energy field
              { id: 'field-1', type: 'circle', cx: 500, cy: 270, r: 205, fill: 'none', stroke: '#1E3A5F', strokeWidth: 2, strokeDasharray: '6 8', anim: 'spin', speed: 0.25, originX: 500, originY: 270 },
              { id: 'field-2', type: 'circle', cx: 500, cy: 270, r: 145, fill: 'none', stroke: '#2563EB', strokeWidth: 1.5, opacity: 0.55, anim: 'spin', speed: -0.45, originX: 500, originY: 270 },
              // Expanding fission shockwaves
              { id: 'wave-1', type: 'circle', cx: 500, cy: 270, r: 58, fill: 'none', stroke: '#F97316', strokeWidth: 4, glow: true, anim: 'radiate', speed: 1.15, amplitude: 175, delaySec: 0.3 },
              { id: 'wave-2', type: 'circle', cx: 500, cy: 270, r: 58, fill: 'none', stroke: '#FACC15', strokeWidth: 3, glow: true, anim: 'radiate', speed: 1.15, amplitude: 175, delaySec: 1.1 },
              // Incoming thermal neutron stream from left
              { id: 'in-track', type: 'path', d: 'M 75 270 L 440 270', fill: 'none', stroke: '#38BDF8', strokeWidth: 3, strokeDasharray: '8 8', opacity: 0.5, anim: 'flow-along', speed: 1.4, particleCount: 3, particleColor: '#38BDF8', particleRadius: 9 },
              // Outgoing 3 neutron trajectories
              { id: 'out-top', type: 'path', d: 'M 545 245 Q 700 155 900 120', fill: 'none', stroke: '#38BDF8', strokeWidth: 3, opacity: 0.6, anim: 'flow-along', delaySec: 0.4, speed: 1.5, particleCount: 3, particleColor: '#7DD3FC', particleRadius: 8 },
              { id: 'out-mid', type: 'path', d: 'M 555 270 L 920 270', fill: 'none', stroke: '#F97316', strokeWidth: 3, opacity: 0.6, anim: 'flow-along', delaySec: 0.5, speed: 1.6, particleCount: 3, particleColor: '#FDBA74', particleRadius: 8 },
              { id: 'out-bot', type: 'path', d: 'M 545 295 Q 700 385 900 420', fill: 'none', stroke: '#38BDF8', strokeWidth: 3, opacity: 0.6, anim: 'flow-along', delaySec: 0.6, speed: 1.5, particleCount: 3, particleColor: '#7DD3FC', particleRadius: 8 },
              // Uranium-235 pulsing core cluster
              { id: 'u235-halo', type: 'circle', cx: 500, cy: 270, r: 68, fill: '#F97316', opacity: 0.25, glow: true, anim: 'pulse', speed: 2.2, amplitude: 18 },
              { id: 'u235-core', type: 'circle', cx: 500, cy: 270, r: 46, fill: '#EA580C', stroke: '#FDE047', strokeWidth: 3, glow: true, anim: 'pulse', speed: 2.2, amplitude: 8 },
              // Protons/neutrons texture inside nucleus
              { id: 'nuc-p1', type: 'circle', cx: 486, cy: 258, r: 12, fill: '#FB923C', anim: 'pulse', speed: 2.2, amplitude: 6 },
              { id: 'nuc-p2', type: 'circle', cx: 514, cy: 260, r: 11, fill: '#FACC15', anim: 'pulse', speed: 2.2, amplitude: 6 },
              { id: 'nuc-p3', type: 'circle', cx: 496, cy: 286, r: 12, fill: '#F97316', anim: 'pulse', speed: 2.2, amplitude: 6 },
              { id: 'nuc-p4', type: 'circle', cx: 516, cy: 282, r: 10, fill: '#FDE047', anim: 'pulse', speed: 2.2, amplitude: 6 },
              // Orbiting electrons
              { id: 'elec-1', type: 'circle', cx: 500, cy: 270, r: 7, fill: '#38BDF8', glow: true, anim: 'orbit', originX: 500, originY: 270, orbitRadius: 145, speed: 1.8 },
              { id: 'elec-2', type: 'circle', cx: 500, cy: 270, r: 7, fill: '#A78BFA', glow: true, anim: 'orbit', originX: 500, originY: 270, orbitRadius: 145, speed: 1.8, delaySec: 1.7 },
              { id: 'elec-3', type: 'circle', cx: 500, cy: 270, r: 6, fill: '#34D399', glow: true, anim: 'orbit', originX: 500, originY: 270, orbitRadius: 205, speed: -1.1 },
              // Target nuclei on right
              { id: 'ba-141', type: 'circle', cx: 880, cy: 120, r: 24, fill: '#1E293B', stroke: '#38BDF8', strokeWidth: 3, anim: 'float', speed: 1.4, amplitude: 8 },
              { id: 'kr-92', type: 'circle', cx: 880, cy: 420, r: 24, fill: '#1E293B', stroke: '#38BDF8', strokeWidth: 3, anim: 'float', speed: 1.6, amplitude: -8 },
              // Crisp diagram labels
              { id: 'lbl-in', type: 'text', x: 185, y: 242, text: 'INCOMING NEUTRON', fill: '#7DD3FC', fontSize: 16, fontWeight: 600, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.2 },
              { id: 'lbl-core', type: 'text', x: 500, y: 360, text: 'URANIUM-235 CORE', fill: '#FEF08A', fontSize: 18, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.2 },
              { id: 'lbl-out', type: 'text', x: 805, y: 68, text: 'CHAIN REACTION + HEAT', fill: '#FDBA74', fontSize: 16, fontWeight: 600, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.5 },
            ],
          },
        },
        {
          id: 'nuc-2',
          durationSec: 5,
          badge: '02 · PRESSURIZED CORE & STEAM',
          headline: 'Control Rods Tame a 320°C Loop',
          subheadline:
            'Boron control rods slide down to absorb excess neutrons while pressurized water boils a clean secondary loop.',
          voiceoverScript:
            'Boron control rods slide into the core to regulate heat like a gas pedal. Superheated pressurized water carries 320-degree energy into the steam generator without ever mixing.',
          accentMetric: '320°C',
          accentMetricLabel: 'PRIMARY LOOP',
          motionStage: {
            backdropFrom: '#111827',
            backdropTo: '#1E293B',
            accentGlowColor: '#F97316',
            caption: 'Cutaway Pressurized Water Reactor (PWR) & Heat Exchanger',
            elements: [
              // Containment dome silhouette
              { id: 'dome', type: 'path', d: 'M 70 490 L 70 210 C 70 70 430 70 430 210 L 430 490 Z', fill: '#1E293B', stroke: '#475569', strokeWidth: 4, anim: 'fade-in' },
              // Heavy Steel Reactor Pressure Vessel
              { id: 'vessel', type: 'rect', x: 145, y: 175, width: 210, height: 270, rx: 80, fill: '#0F172A', stroke: '#94A3B8', strokeWidth: 6, anim: 'pop-in' },
              // Glowing heated core interior
              { id: 'core-heat', type: 'rect', x: 178, y: 275, width: 144, height: 120, rx: 14, fill: '#DC2626', opacity: 0.35, glow: true, anim: 'pulse', speed: 2.0, amplitude: 10 },
              // Uranium Fuel Rods (vertical glowing bars)
              { id: 'fuel-1', type: 'rect', x: 196, y: 292, width: 16, height: 92, rx: 5, fill: '#F97316', glow: true, anim: 'pulse', speed: 2.4, amplitude: 4 },
              { id: 'fuel-2', type: 'rect', x: 226, y: 292, width: 16, height: 92, rx: 5, fill: '#FB923C', glow: true, anim: 'pulse', speed: 2.1, amplitude: 4 },
              { id: 'fuel-3', type: 'rect', x: 256, y: 292, width: 16, height: 92, rx: 5, fill: '#F97316', glow: true, anim: 'pulse', speed: 2.6, amplitude: 4 },
              { id: 'fuel-4', type: 'rect', x: 286, y: 292, width: 16, height: 92, rx: 5, fill: '#FB923C', glow: true, anim: 'pulse', speed: 2.2, amplitude: 4 },
              // Sliding Boron Control Rods plunging from top
              { id: 'ctrl-1', type: 'rect', x: 213, y: 160, width: 10, height: 142, rx: 4, fill: '#38BDF8', stroke: '#E0F2FE', strokeWidth: 1.5, anim: 'slide-y', speed: 1.2, amplitude: 32 },
              { id: 'ctrl-2', type: 'rect', x: 243, y: 160, width: 10, height: 142, rx: 4, fill: '#38BDF8', stroke: '#E0F2FE', strokeWidth: 1.5, anim: 'slide-y', speed: 1.2, amplitude: 32 },
              { id: 'ctrl-3', type: 'rect', x: 273, y: 160, width: 10, height: 142, rx: 4, fill: '#38BDF8', stroke: '#E0F2FE', strokeWidth: 1.5, anim: 'slide-y', speed: 1.2, amplitude: 32 },
              // Steam Generator Tank on right
              { id: 'sg-tank', type: 'rect', x: 645, y: 125, width: 220, height: 320, rx: 44, fill: '#0F172A', stroke: '#64748B', strokeWidth: 5, anim: 'pop-in', delaySec: 0.15 },
              // Blue water reservoir inside steam generator
              { id: 'sg-water', type: 'rect', x: 655, y: 280, width: 200, height: 155, rx: 32, fill: '#0284C7', opacity: 0.45, anim: 'fade-in', delaySec: 0.2 },
              // Primary superheated red loop pipe (Reactor -> Heat Exchanger U-Tube -> Return)
              { id: 'hot-pipe', type: 'path', d: 'M 355 245 L 700 245 C 785 245 785 375 700 375 L 355 375', fill: 'none', stroke: '#EF4444', strokeWidth: 12, strokeDasharray: '1 0', opacity: 0.9, anim: 'flow-along', speed: 1.3, particleCount: 7, particleColor: '#FDE047', particleRadius: 6 },
              // Rising clean steam bubbles inside steam generator
              { id: 'bub-1', type: 'circle', cx: 715, cy: 240, r: 13, fill: '#E0F2FE', opacity: 0.85, anim: 'slide-y', speed: 1.9, amplitude: -55 },
              { id: 'bub-2', type: 'circle', cx: 760, cy: 250, r: 10, fill: '#BAE6FD', opacity: 0.8, anim: 'slide-y', speed: 2.3, amplitude: -68, delaySec: 0.3 },
              { id: 'bub-3', type: 'circle', cx: 800, cy: 235, r: 15, fill: '#F0F9FF', opacity: 0.9, anim: 'slide-y', speed: 1.7, amplitude: -60, delaySec: 0.6 },
              // High-pressure clean steam outlet pipe heading right to turbine
              { id: 'steam-out', type: 'path', d: 'M 755 125 L 755 75 L 960 75', fill: 'none', stroke: '#E0F2FE', strokeWidth: 10, anim: 'flow-along', speed: 1.8, particleCount: 5, particleColor: '#FFFFFF', particleRadius: 6 },
              // Labels
              { id: 'lbl-ctrl', type: 'text', x: 250, y: 122, text: 'SLIDING CONTROL RODS', fill: '#7DD3FC', fontSize: 15, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.2 },
              { id: 'lbl-hot', type: 'text', x: 505, y: 222, text: '320°C PRESSURIZED WATER', fill: '#FCA5A5', fontSize: 15, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.3 },
              { id: 'lbl-sg', type: 'text', x: 755, y: 482, text: 'STEAM GENERATOR', fill: '#E2E8F0', fontSize: 16, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.3 },
            ],
          },
        },
        {
          id: 'nuc-3',
          durationSec: 5,
          badge: '03 · TURBINE & ZERO-CARBON GRID',
          headline: 'Spinning Steam Into Gigawatts',
          subheadline:
            'High-pressure steam spins multi-stage turbine blades at 1,800 RPM—generating carbon-free electricity 24/7.',
          voiceoverScript:
            'That clean high-pressure steam blasts across giant turbine blades spinning at 1,800 RPM, turning magnets inside the generator to power an entire city with zero carbon emissions.',
          accentMetric: '1,000 MW',
          accentMetricLabel: 'CLEAN POWER',
          motionStage: {
            backdropFrom: '#0B1324',
            backdropTo: '#16253F',
            accentGlowColor: '#22C55E',
            caption: 'Steam Turbine, Electromagnetic Generator & Cooling Tower',
            elements: [
              // Steam jet entering turbine from left
              { id: 'steam-jet', type: 'path', d: 'M 40 270 L 230 270', fill: 'none', stroke: '#BAE6FD', strokeWidth: 14, opacity: 0.75, anim: 'flow-along', speed: 2.2, particleCount: 5, particleColor: '#FFFFFF', particleRadius: 7 },
              // Turbine Housing Circle
              { id: 'turb-ring', type: 'circle', cx: 315, cy: 270, r: 108, fill: '#1E293B', stroke: '#64748B', strokeWidth: 6, anim: 'pop-in' },
              // Continuously Spinning Turbine Blades (3 intersecting blades around 315,270)
              { id: 'blade-1', type: 'rect', x: 303, y: 176, width: 24, height: 188, rx: 10, fill: '#38BDF8', anim: 'spin', speed: 2.2, originX: 315, originY: 270 },
              { id: 'blade-2', type: 'rect', x: 221, y: 258, width: 188, height: 24, rx: 10, fill: '#0EA5E9', anim: 'spin', speed: 2.2, originX: 315, originY: 270 },
              { id: 'blade-3', type: 'polygon', points: '315,182 332,270 315,358 298,270', fill: '#E0F2FE', anim: 'spin', speed: -2.2, originX: 315, originY: 270 },
              { id: 'turb-hub', type: 'circle', cx: 315, cy: 270, r: 28, fill: '#F8FAFC', stroke: '#0284C7', strokeWidth: 5, anim: 'pop-in' },
              // Drive Shaft connecting Turbine to Generator
              { id: 'shaft', type: 'rect', x: 420, y: 258, width: 105, height: 24, rx: 6, fill: '#94A3B8', anim: 'fade-in' },
              // Electromagnetic Generator Block
              { id: 'gen-body', type: 'rect', x: 520, y: 190, width: 155, height: 160, rx: 24, fill: '#0F172A', stroke: '#22C55E', strokeWidth: 4, glow: true, anim: 'pulse', speed: 1.6, amplitude: 5 },
              // Lightning bolt inside generator
              { id: 'bolt', type: 'polygon', points: '608,218 574,274 598,274 584,324 624,264 600,264', fill: '#4ADE80', glow: true, anim: 'pulse', speed: 2.6, amplitude: 12 },
              // Hyperbolic Cooling Tower in background right
              { id: 'tower', type: 'path', d: 'M 770 465 Q 805 330 792 225 L 892 225 Q 879 330 914 465 Z', fill: '#334155', stroke: '#64748B', strokeWidth: 3, anim: 'pop-in', delaySec: 0.2 },
              // Floating clean water-vapor clouds above cooling tower
              { id: 'cloud-1', type: 'circle', cx: 822, cy: 175, r: 28, fill: '#F1F5F9', opacity: 0.85, anim: 'float', speed: 1.5, amplitude: 16 },
              { id: 'cloud-2', type: 'circle', cx: 862, cy: 160, r: 34, fill: '#E2E8F0', opacity: 0.78, anim: 'float', speed: 1.3, amplitude: 22, delaySec: 0.3 },
              { id: 'cloud-3', type: 'circle', cx: 842, cy: 120, r: 24, fill: '#FFFFFF', opacity: 0.65, anim: 'float', speed: 1.7, amplitude: 18, delaySec: 0.5 },
              // Electric grid power line streaming right from generator
              { id: 'grid-line', type: 'path', d: 'M 675 270 Q 740 270 765 360 L 965 360', fill: 'none', stroke: '#4ADE80', strokeWidth: 5, glow: true, anim: 'flow-along', speed: 2.4, particleCount: 6, particleColor: '#FEF08A', particleRadius: 7 },
              // Labels
              { id: 'lbl-turb', type: 'text', x: 315, y: 422, text: '1,800 RPM TURBINE', fill: '#7DD3FC', fontSize: 16, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.2 },
              { id: 'lbl-gen', type: 'text', x: 598, y: 392, text: 'GENERATOR', fill: '#86EFAC', fontSize: 16, fontWeight: 700, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.3 },
              { id: 'lbl-vapor', type: 'text', x: 842, y: 74, text: 'PURE WATER VAPOR', fill: '#E2E8F0', fontSize: 15, fontWeight: 600, textAnchor: 'middle', anim: 'fade-in', delaySec: 0.4 },
            ],
          },
        },
      ],
    },
  },
  {
    slug: 'how-upi-handles-500m-txns-day',
    category: 'System Design',
    featuredChip: 'How UPI handles 500M txns/day',
    seoTitle: 'How UPI Handles 500M Transactions/Day — System Design Motion Template',
    seoDescription:
      'Interactive 60fps animated explainer showing NPCI UPI architecture, PSP routing, IMPS settlement rails, and sub-second debit/credit finality.',
    tags: ['UPI', 'System Design', 'Fintech', 'NPCI', 'Architecture'],
    storyboard: {
      id: 'tpl-upi-500m',
      title: 'How UPI Handles 500M+ Txns/Day',
      subtitle: 'Inside India’s real-time interoperable payment rail',
      templateId: 'system-explainer',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'upi-1',
          durationSec: 4.5,
          badge: '01 · INGRESS',
          headline: 'One QR Scan. Zero Card Networks.',
          subheadline:
            'Every payment starts as a signed Virtual Payment Address payload routed to the payer PSP.',
          voiceoverScript:
            'When you scan a UPI QR code, there is no Visa or Mastercard in the middle. Your app sends an encrypted payload straight to your Payment Service Provider.',
          accentMetric: '520M+',
          accentMetricLabel: 'DAILY TXNS',
          nodes: [
            { id: 'app', label: 'UPI App', sublabel: 'Signed MPIN', kind: 'client' },
            { id: 'psp', label: 'Payer PSP', sublabel: 'VPA Lookup', kind: 'gateway', highlight: true },
            { id: 'npci', label: 'NPCI Switch', sublabel: 'Central Router', kind: 'service', metric: '99.98%' },
            { id: 'bank', label: 'Remitter Bank', sublabel: 'CBS Debit', kind: 'db' },
          ],
          edges: [
            { from: 'app', to: 'psp', label: 'XML / TLS' },
            { from: 'psp', to: 'npci', label: 'ReqPay' },
            { from: 'npci', to: 'bank', label: 'ISO 8583' },
          ],
          codeSnippet: 'ReqPay { payer: "asha@okaxis", payee: "chai@ybl", amount: "₹49.00" }',
        },
        {
          id: 'upi-2',
          durationSec: 4.5,
          badge: '02 · ASYNC SWITCH',
          headline: 'Non-Blocking Async Settlement',
          subheadline:
            'NPCI never holds funds. It orchestrates stateless async callbacks between two bank ledgers.',
          voiceoverScript:
            'Here is the architectural genius: the NPCI switch never blocks a thread waiting for banks. It uses asynchronous request-response queues across active-active data centers.',
          accentMetric: '18,000',
          accentMetricLabel: 'PEAK TPS',
          nodes: [
            { id: 'npci2', label: 'NPCI Core', sublabel: 'Active-Active', kind: 'gateway', highlight: true },
            { id: 'queue', label: 'Async Queue', sublabel: 'Partitioned', kind: 'queue', metric: '<4ms' },
            { id: 'remit', label: 'Payer Bank', sublabel: 'Instant Debit', kind: 'db' },
            { id: 'bene', label: 'Payee Bank', sublabel: 'Instant Credit', kind: 'db' },
          ],
          edges: [
            { from: 'npci2', to: 'queue', label: 'Dispatch' },
            { from: 'queue', to: 'remit', label: 'Debit' },
            { from: 'queue', to: 'bene', label: 'Credit' },
          ],
          codeSnippet: 'RespPay { status: "SUCCESS", rrn: "435819204911", latencyMs: 680 }',
        },
        {
          id: 'upi-3',
          durationSec: 4,
          badge: '03 · FINALITY',
          headline: 'Settled in Under One Second',
          subheadline:
            'Zero MDR for merchants, instant soundbox confirmation, and T+0 interbank netting.',
          voiceoverScript:
            'In under a second, both ledgers commit and the merchant soundbox announces payment received—at zero merchant discount rate.',
          accentMetric: '0.7s',
          accentMetricLabel: 'MEDIAN FINALITY',
          nodes: [
            { id: 'bene3', label: 'Payee Bank', sublabel: 'Ledger Commit', kind: 'db' },
            { id: 'npci3', label: 'NPCI Ack', sublabel: 'Signed Receipt', kind: 'service', highlight: true },
            { id: 'merch', label: 'Merchant Box', sublabel: 'Audio Alert', kind: 'client', metric: '0% MDR' },
          ],
          edges: [
            { from: 'bene3', to: 'npci3', label: 'Ack' },
            { from: 'npci3', to: 'merch', label: 'Push Webhook' },
          ],
          callout: 'Open rails + async architecture = 500M daily transactions at fractional cost.',
        },
      ],
    },
  },
  {
    slug: 'how-the-eiffel-tower-was-built',
    category: 'History & Story',
    featuredChip: 'How the Eiffel Tower was built',
    seoTitle: 'How the Eiffel Tower Was Built — Animated Historical Timeline Video',
    seoDescription:
      'Editorial 60fps story timeline breaking down how 300 workers assembled 18,038 wrought-iron pieces in just 26 months without a single fatal fall during assembly.',
    tags: ['History', 'Engineering', 'Paris', 'Timeline', 'Storytelling'],
    storyboard: {
      id: 'tpl-eiffel-tower',
      title: 'How the Eiffel Tower Was Built',
      subtitle: '18,038 iron parts. 2.5 million rivets. 26 months.',
      templateId: 'story-timeline',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'cinematic',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'eiffel-1',
          durationSec: 4.5,
          badge: 'CHAPTER 01',
          year: '1887',
          eraLabel: 'HYDRAULIC FOUNDATIONS',
          headline: 'Digging Beneath the Seine',
          subheadline:
            'Engineers sank pressurized iron caissons 15 meters underground to anchor four angled masonry piers.',
          voiceoverScript:
            'In January 1887, crews began excavating right beside the Seine. Using pressurized caissons, they poured massive stone foundations engineered to hold ten thousand tons.',
          accentMetric: '15m',
          accentMetricLabel: 'CAISSON DEPTH',
          milestones: [
            { year: 'Jan 1887', title: 'Excavation Starts', detail: '30,000 cubic meters of earth removed by hand.' },
            { year: 'Jun 1887', title: 'Piers Complete', detail: 'Four hydraulic jacks installed under each leg.', highlight: true },
            { year: 'Jul 1887', title: 'Ironwork Arrives', detail: 'Prefabricated pieces shipped from Levallois-Perret.' },
          ],
        },
        {
          id: 'eiffel-2',
          durationSec: 4.5,
          badge: 'CHAPTER 02',
          year: '1888',
          eraLabel: 'MODULAR PRECISION',
          headline: 'LEGO Engineering at 115 Meters',
          subheadline:
            'Every girder was drafted to 0.1mm tolerance off-site so workers bolted beams mid-air without drilling.',
          voiceoverScript:
            'Eiffel’s secret was factory precision. Every single bolt hole was punched to a tenth of a millimeter off-site, letting four-man riveting crews climb upward at record speed.',
          accentMetric: '2.5M',
          accentMetricLabel: 'HOT RIVETS',
          milestones: [
            { year: 'Mar 1888', title: 'First Deck Joined', detail: 'Four leaning legs meet seamlessly at 57 meters.' },
            { year: 'Aug 1888', title: 'Second Platform', detail: 'Creeper cranes climb inside elevator shafts.', highlight: true },
            { year: 'Dec 1888', title: 'Above 200m', detail: 'Surpasses the Washington Monument.' },
          ],
        },
        {
          id: 'eiffel-3',
          durationSec: 4.5,
          badge: 'CHAPTER 03',
          year: '1889',
          eraLabel: 'WORLD’S FAIR DEBUT',
          headline: 'A Temporary Icon Made Forever',
          subheadline:
            'Built to be dismantled in 20 years, Gustave Eiffel saved it by mounting a radio antenna on top.',
          voiceoverScript:
            'Completed in just twenty-six months for the 1889 World’s Fair, it was slated for demolition in 1909—until Eiffel turned it into a vital radio tower.',
          accentMetric: '300m',
          accentMetricLabel: 'WORLD RECORD (41 YRS)',
          milestones: [
            { year: 'Mar 1889', title: 'Flag Raised', detail: '300 workers finish ahead of schedule.' },
            { year: 'May 1889', title: '2M Visitors', detail: 'Recoups nearly the entire build cost in year one.' },
            { year: '1909', title: 'Saved by Radio', detail: 'Military telegraphy secures its permanent future.', highlight: true },
          ],
        },
      ],
    },
  },
  {
    slug: 'react-vs-vue-2026-benchmarks',
    category: 'Tech Versus',
    featuredChip: 'React vs Vue 2026 benchmarks',
    seoTitle: 'React 19 vs Vue 3.5 Benchmarks (2026) — Versus Battle Motion Video',
    seoDescription:
      'Side-by-side animated frontend framework comparison covering React Compiler, Vue Vapor Mode, bundle weight, memory footprint, and hiring ecosystem.',
    tags: ['React', 'Vue', 'Frontend', 'Benchmarks', 'JavaScript'],
    storyboard: {
      id: 'tpl-react-vs-vue',
      title: 'React 19 vs Vue 3.5 — 2026 Benchmarks',
      subtitle: 'Compiler ergonomics vs Vapor Mode raw speed',
      templateId: 'versus-battle',
      themeId: 'swiss-paper',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'snappy',
      showGrid: true,
      showGrain: false,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'rv-1',
          durationSec: 4.5,
          badge: 'ROUND 01 · RUNTIME',
          headline: 'Bundle Weight & Hydration',
          subheadline: 'Measured on a 10,000-row interactive financial grid in Chrome 134.',
          voiceoverScript:
            'In round one, we test baseline footprint and initial hydration. Vue’s Vapor Mode strips away the virtual DOM for a razor-thin payload.',
          leftSide: {
            name: 'React 19',
            tag: 'React Compiler',
            score: '89',
            pros: ['Auto-memoization out of the box', 'Server Components ecosystem'],
          },
          rightSide: {
            name: 'Vue 3.5',
            tag: 'Vapor Mode',
            score: '96',
            pros: ['Zero-VDOM compiled templates', '56% smaller runtime payload'],
          },
          metrics: [
            { label: 'Gzipped Runtime', leftValue: 64, rightValue: 94, leftDisplay: '43 KB', rightDisplay: '19 KB', winner: 'right' },
            { label: '10k Row Swap', leftValue: 82, rightValue: 95, leftDisplay: '38ms', rightDisplay: '21ms', winner: 'right' },
            { label: 'Memory Overhead', leftValue: 76, rightValue: 91, leftDisplay: '62 MB', rightDisplay: '41 MB', winner: 'right' },
          ],
        },
        {
          id: 'rv-2',
          durationSec: 4.5,
          badge: 'ROUND 02 · ECOSYSTEM',
          headline: 'Jobs, Libraries & AI Code Quality',
          subheadline: 'Raw frame speed matters—until you need battle-tested UI primitives and talent.',
          voiceoverScript:
            'Round two flips the scoreboard. React dominates enterprise hiring, cross-platform mobile with React Native, and first-try LLM code accuracy.',
          leftSide: {
            name: 'React 19',
            tag: 'Industry Standard',
            score: '98',
            pros: ['4× larger job market', 'Remotion, Next.js & RN ecosystem'],
          },
          rightSide: {
            name: 'Vue 3.5',
            tag: 'Craft Favorite',
            score: '84',
            pros: ['Cohesive official router & Pinia', 'Fastest onboarding curve'],
          },
          metrics: [
            { label: 'Global Job Demand', leftValue: 98, rightValue: 52, leftDisplay: '76%', rightDisplay: '19%', winner: 'left' },
            { label: 'Library Depth', leftValue: 97, rightValue: 80, leftDisplay: 'Massive', rightDisplay: 'Curated', winner: 'left' },
            { label: 'DX & Learning Curve', leftValue: 81, rightValue: 95, leftDisplay: '8.1/10', rightDisplay: '9.5/10', winner: 'right' },
          ],
          verdict: 'Pick React for scale & ecosystem; pick Vue for solo velocity & raw speed.',
        },
      ],
    },
  },
  {
    slug: 'startup-seed-deck-teaser',
    category: 'Startup Launch',
    featuredChip: 'Startup seed deck teaser',
    seoTitle: 'Startup Seed Deck Teaser — Apple & Linear Style Motion Template',
    seoDescription:
      'Minimalist 60fps product launch video template with crisp UI mockups, animated metrics, cascading feature pills, and closing investor CTA.',
    tags: ['Startup', 'Launch', 'Seed Deck', 'SaaS', 'Product Hunt'],
    storyboard: {
      id: 'tpl-seed-teaser',
      title: 'Introducing Kine — Zero-GPU Video Studio',
      subtitle: 'Studio-grade motion graphics for ₹49 instead of $39/mo',
      templateId: 'product-launch',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'pl-1',
          durationSec: 4.5,
          badge: 'THE SHIFT',
          headline: 'Cloud Video Rendering Is Obsolete.',
          subheadline:
            'Legacy tools charge $39/month because they rent cloud GPUs to render your videos. We render natively in your browser.',
          voiceoverScript:
            'Cloud video editors charge forty dollars a month because they rent expensive GPUs. We moved the entire 60fps render engine straight into your browser.',
          uiMockup: {
            windowTitle: 'Kine Studio · 60fps Canvas',
            urlBar: 'kine.app/studio',
            heroMetric: '$0.00',
            heroMetricLabel: 'SERVER GPU COST PER EXPORT',
            features: [
              { title: 'WebCodecs Native', desc: 'Hardware H.264 export in Chrome & Safari', tag: '1080p60' },
              { title: 'Director JSON', desc: 'Zero broken code-gen—100% deterministic', tag: 'Type-Safe' },
              { title: 'Zero-Credit Editor', desc: 'Tweak text, charts & themes live for free', tag: 'Instant' },
            ],
          },
        },
        {
          id: 'pl-2',
          durationSec: 4.5,
          badge: 'JIO-EFFECT PRICING',
          headline: 'Studio Craft. ₹49 One-Time.',
          subheadline:
            'Built for indie founders, educators, and creators from Bengaluru to San Francisco.',
          voiceoverScript:
            'Zero cloud compute means radical economics. Unlock unlimited 1080p exports for forty-nine rupees in India or three ninety-nine globally—one time.',
          uiMockup: {
            windowTitle: 'Kine Studio Pass · Unlocked',
            urlBar: 'kine.app/pricing',
            heroMetric: '₹49 / $3.99',
            heroMetricLabel: 'ONE-TIME STUDIO PASS · NO SUBSCRIPTION',
            features: [
              { title: '6 Broadcast Templates', desc: 'System Design, Charts, Timelines & Reels', tag: '9:16 + 16:9' },
              { title: '4 Editorial Themes', desc: 'Warm Cream, Swiss Paper, Midnight & Obsidian', tag: '1-Click' },
              { title: 'Built-In VO Recorder', desc: 'Timed scripts prevent AI-voice demonetization', tag: 'Human VO' },
            ],
            ctaLabel: 'Open Studio Free →',
          },
        },
      ],
    },
  },
  {
    slug: 'why-saas-burn-cash-on-gpus',
    category: 'Viral Reel',
    seoTitle: 'Why 90% of AI Video SaaS Burn Cash — Viral 9:16 Hook Reel',
    seoDescription:
      'High-retention 9:16 kinetic typography Shorts/Reels template with word-by-word slams and floating stat pills.',
    tags: ['Shorts', 'Reels', 'Kinetic Typography', 'SaaS', 'Indie Hackers'],
    storyboard: {
      id: 'tpl-viral-gpu',
      title: 'Why AI Video Tools Charge $39/Month',
      subtitle: '9:16 vertical retention hook',
      templateId: 'viral-hook-reel',
      themeId: 'obsidian-studio',
      aspectRatio: '9:16',
      fps: 60,
      pacing: 'snappy',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'vr-1',
          durationSec: 3.5,
          badge: 'THE TRAP',
          headline: 'Why Every AI Video Tool Charges $39/Mo',
          subheadline: 'They rent $2/hr cloud GPUs just to stitch text over shapes.',
          voiceoverScript:
            'Ever wonder why every AI motion graphics tool charges thirty-nine dollars a month? Because they rent cloud GPUs for every single render.',
          kineticWords: ['WHY', 'AI', 'VIDEO', 'TOOLS', 'CHARGE', '$39/MO'],
          highlightWords: ['VIDEO', '$39/MO'],
          statPills: [
            { label: 'Cloud GPU Tax', value: '78% of Bill' },
            { label: 'Your Browser', value: 'Already Free' },
          ],
        },
        {
          id: 'vr-2',
          durationSec: 3.5,
          badge: 'THE FIX',
          headline: 'WebCodecs Changes Everything',
          subheadline: 'Export crisp 1080p 60fps MP4s directly on your laptop GPU.',
          voiceoverScript:
            'Modern browsers ship with WebCodecs—meaning your own laptop renders broadcast 60fps MP4s at zero server cost.',
          kineticWords: ['RENDER', '60FPS', 'MP4', 'INSIDE', 'YOUR', 'BROWSER'],
          highlightWords: ['60FPS', 'BROWSER'],
          statPills: [
            { label: 'Server Cost', value: '₹0.00' },
            { label: 'Studio Pass', value: '₹49 Once' },
          ],
        },
      ],
    },
  },
  {
    slug: 'india-digital-payments-growth-2026',
    category: 'Data & Finance',
    seoTitle: 'India Digital Payments Growth 2020–2026 — Kinetic Data Chart Template',
    seoDescription:
      'Vox & Financial Times inspired animated bar chart tracking India UPI monthly transaction volume from 2B to 16B+.',
    tags: ['Finance', 'India', 'UPI', 'Data Viz', 'Charts'],
    storyboard: {
      id: 'tpl-india-payments',
      title: 'India’s Real-Time Payment Explosion',
      subtitle: 'Monthly UPI transaction volume in billions (2020–2026)',
      templateId: 'kinetic-data-chart',
      themeId: 'warm-cream',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'fin-1',
          durationSec: 4.5,
          badge: 'VOLUME SURGE',
          headline: 'From 2 Billion to 16.5 Billion / Month',
          subheadline: 'UPI surpassed every legacy card network combined in transaction count.',
          voiceoverScript:
            'In six short years, monthly UPI volume climbed from two billion to over sixteen and a half billion transactions every single month.',
          accentMetric: '8.2×',
          accentMetricLabel: '6-YEAR GROWTH',
          chartType: 'bar',
          unit: 'B',
          sourceLabel: 'Source: NPCI Public Monthly Statistics',
          chartData: [
            { label: '2020', value: 2.0, displayValue: '2.0B' },
            { label: '2021', value: 4.2, displayValue: '4.2B', delta: '+110%' },
            { label: '2022', value: 7.3, displayValue: '7.3B', delta: '+74%' },
            { label: '2023', value: 11.2, displayValue: '11.2B', delta: '+53%' },
            { label: '2024', value: 14.4, displayValue: '14.4B', delta: '+29%' },
            { label: '2026', value: 16.5, displayValue: '16.5B', delta: '+15%', highlight: true },
          ],
        },
        {
          id: 'fin-2',
          durationSec: 4.5,
          badge: 'MICRO-ECONOMY',
          headline: 'Small Tickets Powered the S-Curve',
          subheadline: 'Average ticket size dropped as street vendors and chai stalls went cashless.',
          voiceoverScript:
            'What made the curve unstoppable wasn’t big wire transfers—it was zero-fee micro-payments under two hundred rupees.',
          accentMetric: '₹0',
          accentMetricLabel: 'MERCHANT FEE',
          chartType: 'line',
          unit: '%',
          sourceLabel: 'Share of Sub-₹500 Retail Payments',
          chartData: [
            { label: '2020', value: 18, displayValue: '18%' },
            { label: '2022', value: 44, displayValue: '44%' },
            { label: '2024', value: 68, displayValue: '68%' },
            { label: '2026', value: 84, displayValue: '84%', highlight: true },
          ],
          callout: 'When transaction friction hits zero, digital velocity compounds.',
        },
      ],
    },
  },
  {
    slug: 'how-whatsapp-scales-100b-messages',
    category: 'System Design',
    seoTitle: 'How WhatsApp Scales to 100B Messages/Day — Erlang System Explainer',
    seoDescription:
      'System architecture animation showing how WhatsApp used Erlang BEAM lightweight actors and Mnesia to run 2M+ connections per server.',
    tags: ['WhatsApp', 'Erlang', 'Distributed Systems', 'Architecture'],
    storyboard: {
      id: 'tpl-whatsapp-scale',
      title: 'How WhatsApp Scales to 100B Messages/Day',
      subtitle: '2 million concurrent sockets per FreeBSD node',
      templateId: 'system-explainer',
      themeId: 'midnight-chalk',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: false,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'wa-1',
          durationSec: 4.5,
          badge: '01 · BEAM ACTORS',
          headline: 'One Lightweight Process Per User',
          subheadline:
            'Instead of heavy OS threads, Erlang spawns 300-byte isolated actors on the BEAM VM.',
          voiceoverScript:
            'WhatsApp served hundreds of millions of users with fifty engineers by betting on Erlang’s BEAM runtime—where each user gets a tiny isolated actor.',
          accentMetric: '2M+',
          accentMetricLabel: 'SOCKETS / NODE',
          nodes: [
            { id: 'w1', label: 'Mobile Client', sublabel: 'Noise Protocol', kind: 'client' },
            { id: 'w2', label: 'Edge Proxy', sublabel: 'FreeBSD Tuned', kind: 'gateway' },
            { id: 'w3', label: 'BEAM Cluster', sublabel: 'Erlang Actors', kind: 'service', highlight: true, metric: '300B RAM' },
            { id: 'w4', label: 'Transient Queue', sublabel: 'Delete on Ack', kind: 'queue' },
          ],
          edges: [
            { from: 'w1', to: 'w2', label: 'Persistent TCP' },
            { from: 'w2', to: 'w3', label: 'Route PID' },
            { from: 'w3', to: 'w4', label: 'Offline Buffer' },
          ],
          codeSnippet: 'Pid ! {deliver, MsgId, Ciphertext}  %% Zero-copy actor dispatch',
        },
        {
          id: 'wa-2',
          durationSec: 4.5,
          badge: '02 · STORE & FORGET',
          headline: 'Delete Immediately After Delivery',
          subheadline:
            'Messages live in server memory only until the recipient sends a double-tick receipt.',
          voiceoverScript:
            'Unlike social feeds, WhatsApp never stores your chat history on servers permanently. Once the recipient acknowledges delivery, the payload is purged.',
          accentMetric: '0 KB',
          accentMetricLabel: 'LONG-TERM STORAGE',
          nodes: [
            { id: 'd1', label: 'Sender', sublabel: 'E2EE Cipher', kind: 'client' },
            { id: 'd2', label: 'Mnesia RAM', sublabel: 'In-Memory Buffer', kind: 'cache', highlight: true },
            { id: 'd3', label: 'Recipient', sublabel: 'Local SQLite', kind: 'client', metric: '✓✓ Ack' },
          ],
          edges: [
            { from: 'd1', to: 'd2', label: 'Store Temp' },
            { from: 'd2', to: 'd3', label: 'Deliver + Purge' },
          ],
        },
      ],
    },
  },
  {
    slug: 'how-the-internet-was-invented',
    category: 'History & Story',
    seoTitle: 'How the Internet Was Invented (1969–1991) — Story Timeline Template',
    seoDescription:
      'From ARPANET’s first crashed message "LO" to TCP/IP and Tim Berners-Lee’s World Wide Web.',
    tags: ['Internet', 'History', 'Tech History', 'Education'],
    storyboard: {
      id: 'tpl-internet-history',
      title: 'How the Internet Was Invented',
      subtitle: 'From a 2-letter crash at UCLA to 5.5 billion connected humans',
      templateId: 'story-timeline',
      themeId: 'swiss-paper',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: false,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'net-1',
          durationSec: 4.5,
          badge: 'ERA 01',
          year: '1969',
          eraLabel: 'PACKET SWITCHING',
          headline: 'The First Message Crashed After “LO”',
          subheadline:
            'UCLA tried typing “LOGIN” to Stanford over ARPANET—the computer crashed on letter three.',
          voiceoverScript:
            'On October 29, 1969, researchers at UCLA tried to type the word LOGIN to a computer at Stanford. It crashed right after L-O.',
          accentMetric: '4 Nodes',
          accentMetricLabel: 'INITIAL NETWORK',
          milestones: [
            { year: '1969', title: 'ARPANET Live', detail: 'First packet-switched message between UCLA & SRI.', highlight: true },
            { year: '1971', title: 'First Email', detail: 'Ray Tomlinson introduces the @ symbol.' },
            { year: '1974', title: 'TCP Spec', detail: 'Vint Cerf & Bob Kahn design universal internetworking.' },
          ],
        },
        {
          id: 'net-2',
          durationSec: 4.5,
          badge: 'ERA 02',
          year: '1991',
          eraLabel: 'THE OPEN WEB',
          headline: 'Given to Humanity Royalty-Free',
          subheadline:
            'Tim Berners-Lee launched HTML, HTTP, and URLs at CERN—and CERN put the Web in the public domain.',
          voiceoverScript:
            'Twenty-two years later, Tim Berners-Lee invented the World Wide Web at CERN and made the most consequential decision in tech history: giving it away royalty-free.',
          accentMetric: '5.5B',
          accentMetricLabel: 'USERS TODAY',
          milestones: [
            { year: '1983', title: 'TCP/IP Flag Day', detail: 'Networks unify under one global protocol.' },
            { year: '1989', title: 'WWW Proposal', detail: 'Hypertext meets the Internet at CERN.' },
            { year: '1993', title: 'Public Domain', detail: 'Zero patents unlocks the modern digital economy.', highlight: true },
          ],
        },
      ],
    },
  },
  {
    slug: 'postgres-vs-mongodb-for-startups',
    category: 'Tech Versus',
    seoTitle: 'PostgreSQL vs MongoDB for Startups — Animated Versus Template',
    seoDescription:
      'Compare PostgreSQL JSONB + pgvector against MongoDB document scaling for early-stage engineering teams.',
    tags: ['PostgreSQL', 'MongoDB', 'Database', 'Startups', 'Backend'],
    storyboard: {
      id: 'tpl-pg-vs-mongo',
      title: 'PostgreSQL vs MongoDB for Startups',
      subtitle: 'One database to rule relational, JSON, and AI vectors',
      templateId: 'versus-battle',
      themeId: 'midnight-chalk',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: false,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'db-1',
          durationSec: 5,
          badge: 'DATABASE SHOWDOWN',
          headline: 'The 2026 Default Stack Verdict',
          subheadline: 'With JSONB and pgvector, Postgres absorbed 80% of NoSQL use cases.',
          voiceoverScript:
            'Ten years ago, startups picked MongoDB for schema flexibility. Today, Postgres handles relational joins, indexed JSON, and AI vector search inside one engine.',
          leftSide: {
            name: 'PostgreSQL 17',
            tag: 'Relational + JSONB',
            score: '96',
            pros: ['ACID transactions & strict joins', 'pgvector + PostGIS + Full-Text'],
          },
          rightSide: {
            name: 'MongoDB 8',
            tag: 'Document Store',
            score: '84',
            pros: ['Native horizontal sharding', 'Zero-migration rapid prototyping'],
          },
          metrics: [
            { label: 'Complex Joins', leftValue: 98, rightValue: 55, leftDisplay: 'Native', rightDisplay: '$lookup', winner: 'left' },
            { label: 'Horizontal Write Scale', leftValue: 74, rightValue: 94, leftDisplay: 'Citus', rightDisplay: 'Built-in', winner: 'right' },
            { label: 'AI Vector + SQL Combo', leftValue: 96, rightValue: 82, leftDisplay: 'pgvector', rightDisplay: 'Atlas', winner: 'left' },
          ],
          verdict: 'Default to Postgres for 95% of startups; reach for Mongo on massive unstructured ingest.',
        },
      ],
    },
  },
  {
    slug: 'ai-inference-costs-drop-98-percent',
    category: 'Data & Finance',
    seoTitle: 'AI Inference Costs Dropped 98% in 24 Months — Data Chart Video',
    seoDescription:
      'Financial Times style animated trend chart tracking LLM cost per million tokens from $30 in 2023 to under $0.10 in 2026.',
    tags: ['AI', 'Economics', 'LLM', 'Startups', 'Charts'],
    storyboard: {
      id: 'tpl-ai-costs',
      title: 'Why AI Inference Costs Collapsed 98%',
      subtitle: 'Cost per 1M GPT-4-class output tokens (USD)',
      templateId: 'kinetic-data-chart',
      themeId: 'obsidian-studio',
      aspectRatio: '16:9',
      fps: 60,
      pacing: 'balanced',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'ai-1',
          durationSec: 4.5,
          badge: 'DEFLATION CURVE',
          headline: 'Intelligence Too Cheap to Meter',
          subheadline: 'MoE routing, FP4 quantization, and custom LPUs crushed token prices.',
          voiceoverScript:
            'In just twenty-four months, frontier-quality token prices plummeted over ninety-eight percent—making one-time consumer software economically viable again.',
          accentMetric: '-98.6%',
          accentMetricLabel: 'PRICE COLLAPSE',
          chartType: 'bar',
          unit: '$',
          sourceLabel: 'Public API Pricing Index · 2023–2026',
          chartData: [
            { label: '2023', value: 30, displayValue: '$30.00' },
            { label: '2024', value: 5.0, displayValue: '$5.00', delta: '-83%' },
            { label: '2025', value: 0.6, displayValue: '$0.60', delta: '-88%' },
            { label: '2026', value: 0.1, displayValue: '$0.10', delta: '-83%', highlight: true },
          ],
          callout: 'Cheap Director-JSON + local WebCodecs = profitable ₹49 software.',
        },
      ],
    },
  },
  {
    slug: 'compound-interest-explained-20-seconds',
    category: 'Viral Reel',
    seoTitle: 'Compound Interest Explained in 20 Seconds — 9:16 Educational Reel',
    seoDescription:
      'Punchy 9:16 kinetic reel explaining the Rule of 72 and why the last 5 years generate half your wealth.',
    tags: ['Finance', 'Investing', 'Shorts', 'Education'],
    storyboard: {
      id: 'tpl-compound-reel',
      title: 'The Rule of 72 in 10 Seconds',
      subtitle: 'Why starting 5 years earlier doubles the finish line',
      templateId: 'viral-hook-reel',
      themeId: 'warm-cream',
      aspectRatio: '9:16',
      fps: 60,
      pacing: 'snappy',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'ci-1',
          durationSec: 3.5,
          badge: 'RULE OF 72',
          headline: 'Divide 72 By Your Annual Return',
          subheadline: 'At 12% CAGR, your money doubles every 6 years automatically.',
          voiceoverScript:
            'Want to calculate compounding in your head? Divide seventy-two by your annual return. At twelve percent, your portfolio doubles every six years.',
          kineticWords: ['DIVIDE', '72', 'BY', 'YOUR', 'ANNUAL', 'RETURN'],
          highlightWords: ['72', 'RETURN'],
          statPills: [
            { label: 'At 12% CAGR', value: 'Doubles / 6 Yrs' },
            { label: 'Over 30 Yrs', value: '32× Multiplier' },
          ],
        },
        {
          id: 'ci-2',
          durationSec: 3.5,
          badge: 'THE SECRET',
          headline: 'Half Your Wealth Arrives in the Last Doubling',
          subheadline: 'Time in the market beats timing the market—mathematically.',
          voiceoverScript:
            'That means fifty percent of your lifetime compounding happens in the final six years. Never interrupt the curve.',
          kineticWords: ['NEVER', 'INTERRUPT', 'THE', 'FINAL', 'DOUBLING'],
          highlightWords: ['NEVER', 'DOUBLING'],
          statPills: [
            { label: 'Year 24 → 30', value: '50% of Total' },
            { label: 'Edge', value: 'Start Today' },
          ],
        },
      ],
    },
  },
  {
    slug: 'product-hunt-launch-teaser',
    category: 'Startup Launch',
    seoTitle: 'Product Hunt Launch Teaser — 1:1 Social Motion Video Template',
    seoDescription:
      'Square 1:1 launch teaser optimized for LinkedIn, X, and Product Hunt gallery embeds with clean UI mockups.',
    tags: ['Product Hunt', 'LinkedIn', 'X', 'Launch', 'Marketing'],
    storyboard: {
      id: 'tpl-ph-launch',
      title: 'Ship Your Launch Video in 60 Seconds',
      subtitle: 'Square 1:1 teaser built for X, LinkedIn & Product Hunt',
      templateId: 'product-launch',
      themeId: 'obsidian-studio',
      aspectRatio: '1:1',
      fps: 60,
      pacing: 'snappy',
      showGrid: true,
      showGrain: true,
      sfxEnabled: true,
      brandTag: 'kine.',
      scenes: [
        {
          id: 'ph-1',
          durationSec: 4.5,
          badge: 'LAUNCH DAY',
          headline: 'No After Effects. No Agency Invoice.',
          subheadline: 'Turn your changelog into a 60fps keynote teaser right inside your browser.',
          voiceoverScript:
            'Launch day shouldn’t cost a three-thousand-dollar agency invoice. Turn your product pitch into a 60fps keynote video in sixty seconds.',
          uiMockup: {
            windowTitle: 'Launch Teaser · 1080×1080',
            urlBar: 'kine.app/templates/product-hunt',
            heroMetric: '60 SEC',
            heroMetricLabel: 'PROMPT TO 1080P MP4',
            features: [
              { title: '1:1 + 16:9 + 9:16', desc: 'One storyboard adapts to every social feed', tag: 'Auto-Layout' },
              { title: 'Live Inspector', desc: 'Tweak copy & metrics without regenerating', tag: 'Zero Credits' },
            ],
            ctaLabel: 'Remix This Template →',
          },
        },
      ],
    },
  },
];

export const HERO_DEMO_CHIPS = TEMPLATE_CATALOG.filter((item) => Boolean(item.featuredChip));

export function getCatalogItemBySlug(slug: string): TemplateCatalogItem | undefined {
  return TEMPLATE_CATALOG.find((item) => item.slug === slug);
}
