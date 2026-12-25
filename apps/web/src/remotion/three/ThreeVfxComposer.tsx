import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type {
  KineScene,
  VfxActor,
  VfxEmitterKind,
  VfxEnvironment,
  VfxStage,
} from '@kine/shared';
import { buildVfxActor, buildVfxEmitter, type BuiltActorEntry } from './vfxActors';

interface SharedVfxPipeline {
  renderer: THREE.WebGLRenderer;
  envTexture: THREE.Texture;
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  width: number;
  height: number;
}

let sharedPipeline: SharedVfxPipeline | null = null;

function getSharedVfxPipeline(w: number, h: number): SharedVfxPipeline | null {
  try {
    if (!sharedPipeline) {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = w;
      offCanvas.height = h;
      const renderer = new THREE.WebGLRenderer({
        canvas: offCanvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.setSize(w, h, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      // Physically-based Studio HDRI Environment Map for realistic clearcoat, water, glass & metal reflections!
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const placeholderScene = new THREE.Scene();
      const placeholderCam = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      const composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(placeholderScene, placeholderCam);
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.44, 0.55, 0.72);
      const outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);

      sharedPipeline = {
        renderer,
        envTexture,
        composer,
        renderPass,
        bloomPass,
        width: w,
        height: h,
      };
    } else if (sharedPipeline.width !== w || sharedPipeline.height !== h) {
      sharedPipeline.renderer.setSize(w, h, false);
      sharedPipeline.composer.setSize(w, h);
      sharedPipeline.bloomPass.setSize(w, h);
      sharedPipeline.width = w;
      sharedPipeline.height = h;
    }
    return sharedPipeline;
  } catch {
    return null;
  }
}

/** Smartly synthesizes a rich multi-actor 3D VFX recipe from scene text whenever vfxStage isn't explicitly populated */
export function autoComposeVfxStage(scene: KineScene): Required<
  Pick<VfxStage, 'environment' | 'actors'>
> &
  VfxStage {
  const existing = scene.vfxStage;
  if (existing && existing.actors && existing.actors.length > 0) {
    return {
      ...existing,
      environment: existing.environment || 'dark-studio-grid',
      actors: existing.actors,
    };
  }

  const text = `${scene.badge || ''} ${scene.headline} ${scene.subheadline || ''} ${scene.voiceoverScript || ''}`.toLowerCase();

  // 1. EVAPORATION / WATER CYCLE / OCEAN / WEATHER
  if (/\b(evaporat|vapor|steam|boil|ocean|sea|water molecule|h2o|condens|cloud|rain|monsoon|sunlight.*water|solar.*heat)\b/.test(text)) {
    const isCondense = /\b(condens|cloud|rain|precipitat|droplet)\b/.test(text);
    const isMolecule = /\b(molecule|kinetic|break|bond|vapor|escape)\b/.test(text);
    const actors: VfxActor[] = isCondense
      ? [
          { id: 'c1', kind: 'volumetric-cloud', label: 'CONDENSATION CLOUD', position: [-0.8, 2.35, -2.4], scale: 1.2 },
          { id: 'c2', kind: 'volumetric-cloud', label: 'COOLING VAPOR', position: [1.05, 2.55, -2.9], scale: 1.05, color: '#CBD5E1' },
          { id: 'm1', kind: 'h2o-molecule', label: 'H2O DROPLETS', position: [0, 1.15, -1.6], scale: 0.85, anim: 'rise' },
        ]
      : isMolecule
        ? [
            { id: 'mol', kind: 'molecule-cluster', label: 'ESCAPING H2O MOLECULES', position: [-0.35, 1.35, -1.65], scale: 1.15, anim: 'rise' },
            { id: 'sun', kind: 'sun-star', label: 'THERMAL ENERGY', position: [1.95, 2.75, -3.4], scale: 0.85 },
          ]
        : [
            { id: 'sun', kind: 'sun-star', label: 'SOLAR RADIATION', position: [1.75, 2.75, -3.2], scale: 1.0 },
            { id: 'mol', kind: 'h2o-molecule', label: 'HEATED H2O SURFACE', position: [-0.75, 0.95, -1.7], scale: 0.95, anim: 'rise' },
            { id: 'cld', kind: 'volumetric-cloud', label: 'RISING MOISTURE', position: [-1.45, 2.65, -3.1], scale: 0.85 },
          ];
    return {
      environment: 'ocean-water',
      vfx: isCondense ? 'rain-storm' : 'rising-vapor',
      vfxSecondary: 'solar-rays',
      accentColor: '#38BDF8',
      bloomStrength: 0.48,
      actors,
    };
  }

  // 2. REPRODUCTION / FERTILIZATION / ZYGOTE / EMBRYOGENESIS / CELL DIVISION
  if (/\b(reproduc|fertiliz|zygote|embryo|blastula|gastrula|mitosis|meiosis|cell division|sperm|ovum|egg cell|fetus|conception)\b/.test(text)) {
    const isDivision = /\b(divis|mitosis|zygote|cleavage|blast|multipl|embryo)\b/.test(text);
    const isDna = /\b(dna|gene|chromosom|heredit|blueprint)\b/.test(text);
    const actors: VfxActor[] = isDivision
      ? [
          { id: 'mit', kind: 'cell-mitosis', label: 'RAPID CELL MITOSIS', position: [0, 1.4, -1.75], scale: 1.35 },
          { id: 'dna', kind: 'dna-helix', label: 'GENETIC CODE', position: [1.75, 1.45, -2.5], scale: 0.78 },
        ]
      : isDna
        ? [
            { id: 'dna1', kind: 'dna-helix', label: '23 CHROMOSOME PAIRS', position: [-0.65, 1.4, -1.8], scale: 1.15 },
            { id: 'cell', kind: 'organic-cell', label: 'FUSED NUCLEUS', position: [1.1, 1.4, -2.1], scale: 0.95 },
          ]
        : [
            { id: 'ovum', kind: 'organic-cell', label: 'OVUM CELL MEMBRANE', position: [0, 1.4, -1.85], scale: 1.2 },
            { id: 'swim', kind: 'micro-swimmers', label: 'CONVERGING GAMETES', position: [0, 1.4, -1.85], scale: 1.05 },
          ];
    return {
      environment: 'bio-microscopic',
      vfx: 'neural-sparks',
      accentColor: '#EC4899',
      bloomStrength: 0.52,
      actors,
    };
  }

  // 3. HUMAN BODY / ANATOMY / ORGANS
  if (/\b(brain|neuron|nervous|synapse|mind)\b/.test(text)) {
    return {
      environment: 'dark-studio-grid',
      vfx: 'neural-sparks',
      accentColor: '#F59E0B',
      bloomStrength: 0.52,
      actors: [
        { id: 'br', kind: 'brain-3d', label: '86B CORTICAL NEURONS', position: [0, 1.42, -1.75], scale: 1.4 },
      ],
    };
  }
  if (/\b(heart|lung|cardiac|oxygen|breath|circulat)\b/.test(text)) {
    return {
      environment: 'dark-studio-grid',
      vfx: 'flowing-stream',
      accentColor: '#EF4444',
      bloomStrength: 0.5,
      actors: [
        { id: 'hl', kind: 'heart-lungs-3d', label: 'CARDIOPULMONARY CORE', position: [0, 1.42, -1.8], scale: 1.35 },
      ],
    };
  }
  if (/\b(skeleton|bone|ribcage|skull|spine|scaffold|framework)\b/.test(text)) {
    return {
      environment: 'dark-studio-grid',
      vfx: 'neural-sparks',
      accentColor: '#F59E0B',
      bloomStrength: 0.38,
      actors: [
        { id: 'sk', kind: 'skeleton-3d', label: '206 SKELETAL BONES', position: [0, 1.4, -1.85], scale: 1.25 },
      ],
    };
  }
  if (/\b(stomach|digest|intestine|nutrient|gut|food)\b/.test(text)) {
    return {
      environment: 'bio-microscopic',
      vfx: 'rising-vapor',
      accentColor: '#FB7185',
      bloomStrength: 0.46,
      actors: [
        { id: 'st', kind: 'stomach-digestive-3d', label: 'ENZYMATIC BREAKDOWN', position: [0, 1.4, -1.8], scale: 1.35 },
      ],
    };
  }
  if (/\b(blood cell|capillar|artery|immune|white blood|red blood)\b/.test(text)) {
    return {
      environment: 'bio-microscopic',
      vfx: 'flowing-stream',
      accentColor: '#EF4444',
      bloomStrength: 0.48,
      actors: [
        { id: 'rbc', kind: 'red-blood-cells', label: 'ERYTHROCYTE STREAM', position: [0, 1.4, -1.8], scale: 1.2 },
      ],
    };
  }
  if (/\b(human body|anatomy|biological|dna|gene|cell)\b/.test(text)) {
    return {
      environment: 'dark-studio-grid',
      vfx: 'neural-sparks',
      accentColor: '#38BDF8',
      bloomStrength: 0.5,
      actors: [
        { id: 'hb', kind: 'human-holo-body', label: 'HUMAN BIOLOGICAL SYSTEM', position: [-0.55, 1.35, -1.85], scale: 1.25 },
        { id: 'dn', kind: 'dna-helix', label: 'DNA DOUBLE HELIX', position: [1.1, 1.4, -2.1], scale: 0.95 },
      ],
    };
  }

  // 4. NUCLEAR / PHYSICS / ATOMS / ENERGY
  if (/\b(nuclear|reactor|fission|uranium|atom|electron|quantum|turbine)\b/.test(text)) {
    return {
      environment: 'dark-studio-grid',
      vfx: 'shockwave-rings',
      accentColor: '#38BDF8',
      bloomStrength: 0.55,
      actors: [
        { id: 'rc', kind: 'reactor-core', label: 'PRESSURIZED FISSION CORE', position: [-0.75, 1.25, -2.0], scale: 1.1 },
        { id: 'tb', kind: 'turbine-rotor', label: 'STEAM TURBINE', position: [1.2, 1.35, -2.1], scale: 1.0 },
      ],
    };
  }

  // 5. SPACE / COSMOS / BLACK HOLES / PLANETS
  if (/\b(black hole|accretion|spacetime|galaxy|star|planet|orbit|universe|cosmos)\b/.test(text)) {
    const isBh = /\b(black hole|event horizon|accretion|gravity)\b/.test(text);
    return {
      environment: 'cosmos-nebula',
      vfx: 'neural-sparks',
      accentColor: '#8B5CF6',
      bloomStrength: 0.62,
      actors: [
        isBh
          ? { id: 'bh', kind: 'black-hole', label: 'EVENT HORIZON', position: [0, 1.45, -2.1], scale: 1.35 }
          : { id: 'pl', kind: 'earth-planet', label: 'ORBITAL PLANET', position: [-0.5, 1.45, -2.1], scale: 1.2 },
      ],
    };
  }

  // 6. PHOTOSYNTHESIS / PLANTS / NATURE
  if (/\b(photosynthe|plant|leaf|chloroplast|tree|forest|carbon dioxide)\b/.test(text)) {
    return {
      environment: 'alpine-terrain',
      vfx: 'solar-rays',
      accentColor: '#22C55E',
      bloomStrength: 0.45,
      actors: [
        { id: 'lf', kind: 'plant-leaf-cell', label: 'CHLOROPHYLL SYNTHESIS', position: [-0.45, 1.15, -1.75], scale: 1.25 },
        { id: 'sn', kind: 'sun-star', label: 'SOLAR PHOTONS', position: [1.75, 2.7, -3.3], scale: 0.85 },
      ],
    };
  }

  // DEFAULT: High-Craft 3D Holographic Studio Mechanism
  return {
    environment: 'dark-studio-grid',
    vfx: 'neural-sparks',
    accentColor: '#6D5EF6',
    bloomStrength: 0.48,
    actors: [
      { id: 'core', kind: 'atom-bohr', label: scene.headline.split(/\s+/).slice(0, 3).join(' ').toUpperCase(), position: [0, 1.4, -1.85], scale: 1.25 },
    ],
  };
}

interface BuiltVfxWorld {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  actors: BuiltActorEntry[];
  bloomStrength: number;
  updateWorld: (t: number, audioLevel: number) => void;
  dispose: () => void;
}

function buildVfxEnvironment(
  scene: THREE.Scene,
  env: VfxEnvironment,
  skyOverride?: string
): (t: number) => void {
  const updaters: Array<(t: number) => void> = [];

  if (env === 'ocean-water') {
    const skyCol = skyOverride || '#0B1D3A';
    scene.background = new THREE.Color(skyCol);
    scene.fog = new THREE.FogExp2(skyCol, 0.035);

    // Animated 3D Gerstner-like Wave Mesh with PBR specular HDRI reflections!
    const oceanGeo = new THREE.PlaneGeometry(34, 28, 72, 56);
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: '#0284C7',
      emissive: '#082F49',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(0, 0, -5);
    scene.add(oceanMesh);

    const basePos = oceanGeo.attributes.position.array.slice();
    updaters.push((t) => {
      const arr = oceanGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = basePos[i];
        const y = basePos[i + 1];
        arr[i + 2] =
          Math.sin(x * 1.15 + t * 2.4) * 0.11 +
          Math.cos(y * 1.4 - t * 1.9) * 0.09 +
          Math.sin((x + y) * 2.1 + t * 3.1) * 0.04;
      }
      oceanGeo.attributes.position.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    });

    scene.add(new THREE.HemisphereLight('#7DD3FC', '#082F49', 1.1));
    const key = new THREE.DirectionalLight('#FEF3C7', 2.4);
    key.position.set(5, 8, 3);
    scene.add(key);
  } else if (env === 'bio-microscopic') {
    const bg = skyOverride || '#12081F';
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.FogExp2(bg, 0.055);
    scene.add(new THREE.HemisphereLight('#F472B6', '#1E1B4B', 1.15));
    const key = new THREE.DirectionalLight('#FFE4E6', 2.1);
    key.position.set(4, 7, 5);
    const rim = new THREE.PointLight('#38BDF8', 4.5, 14);
    rim.position.set(-3, 2, -2);
    scene.add(key, rim);
  } else if (env === 'cosmos-nebula') {
    const bg = skyOverride || '#040613';
    scene.background = new THREE.Color(bg);
    const starCount = 320;
    const sGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      sPos[i * 3] = (((i * 97) % 200) / 200 - 0.5) * 26;
      sPos[i * 3 + 1] = (((i * 61) % 200) / 200 - 0.2) * 18;
      sPos[i * 3 + 2] = -3 - (((i * 43) % 200) / 200) * 18;
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    scene.add(
      new THREE.Points(
        sGeo,
        new THREE.PointsMaterial({ color: '#E2E8F0', size: 0.06, transparent: true, opacity: 0.85 })
      )
    );
    scene.add(new THREE.HemisphereLight('#A5B4FC', '#0F172A', 0.9));
    const key = new THREE.DirectionalLight('#FFF7ED', 2.2);
    key.position.set(6, 7, 5);
    scene.add(key);
  } else if (env === 'alpine-terrain' || env === 'golden-courtyard') {
    const isGolden = env === 'golden-courtyard';
    const sky = skyOverride || (isGolden ? '#2A1B12' : '#0F2537');
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.FogExp2(sky, 0.032);

    const floorGeo = new THREE.PlaneGeometry(36, 26, 48, 32);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const dist = Math.max(0, (y + 2) / 14);
      const h = isGolden
        ? 0
        : Math.pow(dist, 1.5) * (2.6 + 1.6 * Math.sin(x * 0.35) + 0.9 * Math.cos(x * 0.8));
      pos.setZ(i, Math.max(0, h));
    }
    floorGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({
        color: isGolden ? '#57493F' : '#1E4628',
        roughness: 0.82,
      })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, 0, -7);
    scene.add(terrain);

    scene.add(new THREE.HemisphereLight(isGolden ? '#FDE68A' : '#BAE6FD', '#3F3F46', 1.2));
    const sun = new THREE.DirectionalLight('#FFEDD5', 2.5);
    sun.position.set(6, 9, 5);
    scene.add(sun);
  } else {
    // 'dark-studio-grid' (Apple / Kurzgesagt / Unreal 5 Obsidian Reflective Studio Floor!)
    const bg = skyOverride || '#070A14';
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.FogExp2(bg, 0.042);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshPhysicalMaterial({
        color: '#0D1326',
        roughness: 0.24,
        metalness: 0.45,
        clearcoat: 0.9,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(26, 26, '#334155', '#1E293B');
    grid.position.y = 0.005;
    scene.add(grid);

    scene.add(new THREE.HemisphereLight('#C7D2FE', '#0F172A', 1.05));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.3);
    key.position.set(5, 8, 5);
    const rim = new THREE.PointLight('#6D5EF6', 4.5, 14);
    rim.position.set(-3.5, 2.5, -2.5);
    scene.add(key, rim);
  }

  return (t) => updaters.forEach((fn) => fn(t));
}

function buildVfxWorld(
  stage: ReturnType<typeof autoComposeVfxStage>,
  envTexture: THREE.Texture | null,
  aspect: number
): BuiltVfxWorld {
  const scene = new THREE.Scene();
  if (envTexture) {
    scene.environment = envTexture;
  }
  const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 100);

  const updateEnv = buildVfxEnvironment(scene, stage.environment, stage.skyColor);
  const builtActors = stage.actors.map((spec, idx) => {
    const entry = buildVfxActor(spec, idx);
    scene.add(entry.group);
    return entry;
  });

  const accent = stage.accentColor || '#38BDF8';
  const emitter1 = buildVfxEmitter(stage.vfx as VfxEmitterKind | undefined, accent);
  const emitter2 = buildVfxEmitter(stage.vfxSecondary as VfxEmitterKind | undefined, '#FDE047');
  if (emitter1) scene.add(emitter1.object);
  if (emitter2) scene.add(emitter2.object);

  return {
    scene,
    camera,
    actors: builtActors,
    bloomStrength: stage.bloomStrength ?? 0.46,
    updateWorld: (t, audioLevel) => {
      updateEnv(t);
      builtActors.forEach((a) => a.update(t, audioLevel));
      emitter1?.update(t);
      emitter2?.update(t);
    },
    dispose: () => {
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    },
  };
}

export interface ThreeVfxComposerProps {
  scene: KineScene;
  audioLevel: number;
  durationSec: number;
}

export const ThreeVfxComposer: React.FC<ThreeVfxComposerProps> = ({
  scene,
  audioLevel,
  durationSec,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isVertical = height > width;
  const renderW = isVertical ? 648 : 1152;
  const renderH = isVertical ? 1152 : 648;

  const stage = useMemo(() => autoComposeVfxStage(scene), [scene]);
  const worldKey = useMemo(() => JSON.stringify(stage), [stage]);
  const worldRef = useRef<{ key: string; world: BuiltVfxWorld } | null>(null);

  useEffect(() => {
    return () => {
      if (worldRef.current) {
        worldRef.current.world.dispose();
        worldRef.current = null;
      }
    };
  }, []);

  useLayoutEffect(() => {
    const outCanvas = canvasRef.current;
    if (!outCanvas) return;
    const pipeline = getSharedVfxPipeline(renderW, renderH);
    const ctx = outCanvas.getContext('2d');
    if (!pipeline || !ctx) return;

    if (!worldRef.current || worldRef.current.key !== worldKey) {
      if (worldRef.current) {
        worldRef.current.world.dispose();
      }
      worldRef.current = {
        key: worldKey,
        world: buildVfxWorld(stage, pipeline.envTexture, width / height),
      };
    }

    const { world } = worldRef.current;
    const t = frame / fps;
    const progress = Math.min(1, Math.max(0, t / Math.max(1, durationSec)));
    const isSecondBeat = durationSec >= 4.2 && progress > 0.54;
    const vPull = isVertical ? 1.15 : 0;

    // 1. Step 3D simulation & particle emitters
    world.updateWorld(t, audioLevel);

    // 2. Multi-Angle 3D Cinema Camera Choreography (Beat 1 Wide Orbital -> Beat 2 Macro Push-In!)
    world.camera.aspect = width / height;
    world.camera.fov = isVertical ? 44 : 37;
    const camMode = stage.cameraMotion3D || 'orbit-smooth';

    if (!isSecondBeat) {
      const orbitX =
        camMode === 'crane-epic'
          ? -1.35 + progress * 1.6
          : Math.sin(progress * 1.6 - 0.5) * 1.15;
      const camY = camMode === 'crane-epic' ? 2.15 - progress * 0.5 : 1.65 + Math.sin(t * 0.8) * 0.08;
      const camZ = 2.75 + vPull - progress * 0.45;
      world.camera.position.set(orbitX, camY, camZ);
      world.camera.lookAt(0, 1.38, -2.0);
    } else {
      // Beat 2: Dramatic Closer 3D Angle on primary focal actor!
      const focusPos = world.actors[0]?.group.position || new THREE.Vector3(0, 1.35, -1.8);
      const subProg = (progress - 0.54) / 0.46;
      world.camera.position.set(
        focusPos.x + 0.72 - subProg * 0.55,
        focusPos.y + 0.22,
        focusPos.z + 2.55 + vPull * 0.75 - subProg * 0.35
      );
      world.camera.lookAt(focusPos.x * 0.6, focusPos.y, focusPos.z);
    }
    world.camera.updateProjectionMatrix();
    world.camera.updateMatrixWorld();

    // 3. Render HDRI + PBR + UnrealBloom 3D frame synchronously!
    pipeline.renderPass.scene = world.scene;
    pipeline.renderPass.camera = world.camera;
    pipeline.bloomPass.strength = world.bloomStrength + audioLevel * 0.14;
    pipeline.composer.render();

    ctx.clearRect(0, 0, renderW, renderH);
    ctx.drawImage(pipeline.renderer.domElement, 0, 0, renderW, renderH);

    // 4. Project 3D World-Space Telemetry Callout Pins onto the 2D HUD Canvas!
    const accent = stage.accentColor || scene.moodColor || '#38BDF8';
    ctx.save();
    world.actors.slice(0, 3).forEach((entry, idx) => {
      const label = entry.spec.label;
      if (!label) return;

      const worldPt = new THREE.Vector3(
        entry.group.position.x,
        entry.group.position.y + entry.labelAnchorOffsetY * entry.baseScale * 0.72,
        entry.group.position.z
      );
      const ndc = worldPt.clone().project(world.camera);
      if (ndc.z > 1 || ndc.z < -1) return;

      const sx = (ndc.x * 0.5 + 0.5) * renderW;
      const sy = (-ndc.y * 0.5 + 0.5) * renderH;
      if (sx < 50 || sx > renderW - 50 || sy < 90 || sy > renderH - 160) return;

      const dir = idx % 2 === 0 ? 1 : -1;
      const elbowX = Math.max(85, Math.min(renderW - 85, sx + dir * 36));
      const elbowY = Math.max(100, sy - 26);

      // Glowing 3D anchor dot + crisp leader line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(elbowX, elbowY);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Frosted Telemetry Pill
      ctx.font = '600 13px "JetBrains Mono", monospace';
      const textW = ctx.measureText(label).width;
      const pillW = textW + 22;
      const pillH = 26;
      const pillX = Math.max(16, Math.min(renderW - pillW - 16, dir > 0 ? elbowX : elbowX - pillW));
      const pillY = elbowY - pillH * 0.5;

      ctx.fillStyle = 'rgba(10, 13, 24, 0.78)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + 11, pillY + pillH * 0.5 + 0.5);
    });
    ctx.restore();
  }, [frame, fps, width, height, renderW, renderH, isVertical, worldKey, stage, scene, audioLevel, durationSec]);

  return (
    <canvas
      ref={canvasRef}
      width={renderW}
      height={renderH}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
};
