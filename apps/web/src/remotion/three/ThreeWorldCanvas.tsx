import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import type {
  KineScene,
  ThreeCameraShot,
  ThreeCharAction,
  ThreeCharacter,
  ThreeLandmarkKind,
  ThreePreset,
  ThreeStage,
  ThreeTimeOfDay,
} from '@kine/shared';
import {
  buildArticulatedCharacter,
  poseCharacter,
  type CharacterRig,
} from './characterRig';
import {
  getFoliageTexture,
  getMonitorScreenTexture,
  getPlasterWallTexture,
  getSidewalkPaverTexture,
  getStoneMasonryTexture,
  getWoodTexture,
} from './proceduralTextures';

interface SharedRendererHolder {
  renderer: THREE.WebGLRenderer;
  width: number;
  height: number;
}

let sharedHolder: SharedRendererHolder | null = null;

function getSharedRenderer(w: number, h: number): THREE.WebGLRenderer | null {
  try {
    if (!sharedHolder) {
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
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setSize(w, h, false);
      sharedHolder = { renderer, width: w, height: h };
    } else if (sharedHolder.width !== w || sharedHolder.height !== h) {
      sharedHolder.renderer.setSize(w, h, false);
      sharedHolder.width = w;
      sharedHolder.height = h;
    }
    return sharedHolder.renderer;
  } catch {
    return null;
  }
}

export function inferThreeStage(scene: KineScene): Required<
  Pick<ThreeStage, 'preset' | 'timeOfDay' | 'cameraShot' | 'weather'>
> &
  ThreeStage {
  const st = scene.threeStage || {};
  const text = `${scene.headline} ${scene.subheadline || ''} ${scene.voiceoverScript || ''} ${scene.visualQuery || ''}`.toLowerCase();

  let preset: ThreePreset = st.preset || 'city-sidewalk';
  if (!st.preset) {
    if (
      /\b(human body|body part|organ|brain|neuron|heart|lung|blood|skeleton|bone|ribcage|skull|spine|muscle|stomach|digest|intestine|food|molecule|cell|dna|gene|immune|anatomy|medical|biology|health)\b/.test(
        text
      )
    ) {
      preset = 'anatomy-holo-stage';
    } else if (/\b(fort|wada|sinhagad|palace|mahal|temple|mandir|castle|monument|tower|eiffel|heritage|tourist|arch|tomb)\b/.test(text)) {
      preset = 'heritage-fort-palace';
    } else if (/\b(desk|code|coding|laptop|computer|developer|writer|study|office|work|typing|coffee|night|fable|ai|app)\b/.test(text)) {
      preset = 'cozy-desk-room';
    } else if (/\b(nuclear|reactor|atom|uranium|fission|turbine|physics|quantum|engine|lab|science|chemical|battery)\b/.test(text)) {
      preset = 'science-reactor-lab';
    } else if (/\b(cricket|kohli|dhoni|sachin|stadium|bat|ball|match|century|six|sport|champion)\b/.test(text)) {
      preset = 'cricket-stadium';
    } else if (/\b(monsoon|rain|summer|winter|season|mountain|himalaya|river|valley|forest|nature|kerala|kashmir|weather|climate)\b/.test(text)) {
      preset = 'nature-valley';
    } else if (/\b(space|planet|galaxy|black hole|orbit|mars|moon|star|universe|cosmos|rocket|nasa)\b/.test(text)) {
      preset = 'space-cosmos';
    } else if (/\b(revenue|growth|market|finance|gdp|startup|pitch|billion|million|economy)\b/.test(text)) {
      preset = 'studio-stage';
    } else {
      preset = 'city-sidewalk';
    }
  }

  let landmarkKind: ThreeLandmarkKind | undefined = st.landmarkKind;
  if (!landmarkKind && preset === 'heritage-fort-palace') {
    if (/\b(sinhagad|hill|peak|mountain|cliff|sahyadri|trek)\b/.test(text)) {
      landmarkKind = 'mountain-fort';
    } else if (/\b(palace|aga khan|mahal|taj|victoria|arch|garden)\b/.test(text)) {
      landmarkKind = 'palace-arches';
    } else if (/\b(temple|mandir|dagdusheth|shiva|ganesh|shrine)\b/.test(text)) {
      landmarkKind = 'temple-gopuram';
    } else if (/\b(eiffel|tower|spire)\b/.test(text)) {
      landmarkKind = 'iron-tower';
    } else {
      landmarkKind = 'fort-gate';
    }
  }

  let weather: NonNullable<ThreeStage['weather']> = st.weather || 'clear';
  if (!st.weather) {
    if (scene.atmosphere === 'rain' || /\b(monsoon|rain|storm|flood)\b/.test(text)) weather = 'rain';
    else if (scene.atmosphere === 'snow' || /\b(winter|snow|himalaya|ice|cold)\b/.test(text)) weather = 'snow';
    else if (preset === 'cozy-desk-room' || /\b(summer|sun|golden|morning)\b/.test(text)) weather = 'sunbeams';
  }

  let timeOfDay: ThreeTimeOfDay = st.timeOfDay || 'daylight';
  if (!st.timeOfDay) {
    if (preset === 'cozy-desk-room') timeOfDay = 'warm-indoor';
    else if (weather === 'rain') timeOfDay = 'monsoon-overcast';
    else if (preset === 'space-cosmos' || preset === 'anatomy-holo-stage') timeOfDay = 'night-neon';
    else if (preset === 'heritage-fort-palace') timeOfDay = 'golden-hour';
    else timeOfDay = 'daylight';
  }

  let cameraShot: ThreeCameraShot = st.cameraShot || 'over-shoulder';
  if (!st.cameraShot) {
    if (preset === 'cozy-desk-room') cameraShot = 'side-profile-close';
    else if (preset === 'heritage-fort-palace' || preset === 'nature-valley') cameraShot = 'wide-establishing';
    else if (preset === 'science-reactor-lab' || preset === 'cricket-stadium') cameraShot = 'hero-orbit';
    else cameraShot = 'over-shoulder';
  }

  return {
    ...st,
    preset,
    landmarkKind,
    timeOfDay,
    cameraShot,
    weather,
  };
}

interface BuiltWorld {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rigs: Array<{
    rig: CharacterRig;
    action: ThreeCharAction;
    basePos: THREE.Vector3;
    baseRotY: number;
    walkSpeedZ?: number;
  }>;
  updateDynamicProps: (t: number, audioLevel: number) => void;
  dispose: () => void;
}

function buildStylizedTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 1.9, 10),
    new THREE.MeshStandardMaterial({ map: getWoodTexture('#5B402B'), roughness: 0.85 })
  );
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    map: getFoliageTexture('#3D7B30'),
    roughness: 0.78,
  });

  const blobs: Array<[number, number, number, number]> = [
    [0, 2.55, 0, 0.98],
    [-0.52, 2.25, 0.25, 0.72],
    [0.54, 2.28, -0.2, 0.74],
    [0.12, 3.15, 0.1, 0.76],
    [-0.25, 2.82, -0.38, 0.68],
  ];
  blobs.forEach(([bx, by, bz, r]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    m.position.set(bx, by, bz);
    m.castShadow = true;
    m.receiveShadow = true;
    tree.add(m);
  });

  return tree;
}

function buildStreetLamp(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const metal = new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.35, metalness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.7, 10), metal);
  pole.position.y = 1.85;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.07), metal);
  arm.position.set(-0.34, 3.68, 0);
  const lampGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.03, 0.12),
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#FDE68A',
      emissiveIntensity: 0.9,
    })
  );
  lampGlow.position.set(-0.56, 3.64, 0);
  g.add(pole, arm, lampGlow);
  return g;
}

function setupLightingAndSky(
  scene: THREE.Scene,
  timeOfDay: ThreeTimeOfDay,
  skyOverride?: string
) {
  let skyTop = '#7DD3FC';
  let skyHorizon = '#E0F2FE';
  let sunHex = '#FFF7ED';
  let sunIntensity = 2.35;
  let hemiSky = '#BAE6FD';
  let hemiGround = '#9A846B';

  switch (timeOfDay) {
    case 'golden-hour':
      skyTop = '#60A5FA';
      skyHorizon = '#FED7AA';
      sunHex = '#FFEDD5';
      sunIntensity = 2.55;
      hemiSky = '#FDE68A';
      hemiGround = '#8C6246';
      break;
    case 'warm-indoor':
      skyTop = '#8C6D53';
      skyHorizon = '#D6BC9C';
      sunHex = '#FFE4B5';
      sunIntensity = 2.25;
      hemiSky = '#FDE68A';
      hemiGround = '#5C402C';
      break;
    case 'monsoon-overcast':
      skyTop = '#334155';
      skyHorizon = '#94A3B8';
      sunHex = '#E2E8F0';
      sunIntensity = 1.55;
      hemiSky = '#CBD5E1';
      hemiGround = '#3F4E4F';
      break;
    case 'night-neon':
      skyTop = '#060919';
      skyHorizon = '#1E1B4B';
      sunHex = '#C7D2FE';
      sunIntensity = 1.65;
      hemiSky = '#818CF8';
      hemiGround = '#1E293B';
      break;
    case 'daylight':
    default:
      break;
  }

  if (skyOverride) skyHorizon = skyOverride;
  scene.background = new THREE.Color(skyHorizon);
  scene.fog = new THREE.FogExp2(skyHorizon, timeOfDay === 'warm-indoor' ? 0.025 : 0.018);

  // Smooth gradient sky dome
  const skyGeo = new THREE.SphereGeometry(48, 24, 16);
  const cTop = new THREE.Color(skyTop);
  const cBot = new THREE.Color(skyHorizon);
  const posAttr = skyGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const k = Math.max(0, Math.min(1, (y + 4) / 36));
    const c = cBot.clone().lerp(cTop, Math.pow(k, 0.72));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(sunHex, sunIntensity);
  sun.position.set(6.5, 9.5, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // Subtle rim light for Pixar-style character shoulder & hair separation
  const rim = new THREE.DirectionalLight('#E0E7FF', 0.65);
  rim.position.set(-5, 4.5, -6);
  scene.add(rim);
}

function mergeChar(defaults: ThreeCharacter, override?: ThreeCharacter): ThreeCharacter {
  if (!override) return defaults;
  return {
    ...defaults,
    ...override,
    id: override.id || defaults.id,
  };
}

function buildWorld(
  stage: ReturnType<typeof inferThreeStage>,
  sceneData: KineScene,
  aspect: number
): BuiltWorld {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 100);
  setupLightingAndSky(scene, stage.timeOfDay, stage.skyColor);

  const rigs: BuiltWorld['rigs'] = [];
  const dynamicCallbacks: Array<(t: number, audioLevel: number) => void> = [];
  const charsInput: ThreeCharacter[] =
    stage.characters && stage.characters.length > 0
      ? stage.characters
      : [{ id: 'hero-1' }, { id: 'friend-2' }];

  const propLabel =
    stage.propLabel ||
    sceneData.accentMetric ||
    sceneData.headline.split(/\s+/).slice(0, 3).join(' ');

  // ==================== WORLD 1: CITY SIDEWALK (@animate.cloud style!) ====================
  if (stage.preset === 'city-sidewalk') {
    // Tiled concrete sidewalk
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.18, 34),
      new THREE.MeshStandardMaterial({ map: getSidewalkPaverTexture(), roughness: 0.85 })
    );
    sidewalk.position.set(0.3, -0.09, -4);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Asphalt road on left + white lane dashes
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 34),
      new THREE.MeshStandardMaterial({ color: '#33363D', roughness: 0.9 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(-5.5, -0.14, -4);
    road.receiveShadow = true;
    scene.add(road);

    for (let z = -18; z <= 8; z += 3.2) {
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 1.3),
        new THREE.MeshBasicMaterial({ color: '#E5E7EB' })
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(-3.4, -0.13, z);
      scene.add(dash);
    }

    // Trimmed lush green hedge along right sidewalk edge
    const hedge = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.15, 30),
      new THREE.MeshStandardMaterial({ map: getFoliageTexture('#357029'), roughness: 0.82 })
    );
    hedge.position.set(2.35, 0.56, -4);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    scene.add(hedge);

    // Row of lush street trees + modern black streetlamps
    [-1.5, -6.5, -12, -17.5].forEach((z, idx) => {
      scene.add(buildStylizedTree(2.05, z, 0.95 + (idx % 2) * 0.14));
      scene.add(buildStreetLamp(-1.25, z + 1.2));
    });

    // Park trash bin prop
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.22, 0.72, 12),
      new THREE.MeshStandardMaterial({ color: '#3F3F46', roughness: 0.5, metalness: 0.3 })
    );
    bin.position.set(1.55, 0.36, -3.4);
    bin.castShadow = true;
    scene.add(bin);

    // Background sunlit apartment buildings with windows
    [-3, -10, -17].forEach((z, bIdx) => {
      const colors = ['#F5F0E6', '#E7E0D3', '#EFECE6'];
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 6.5, 5.4),
        new THREE.MeshStandardMaterial({
          map: getPlasterWallTexture(colors[bIdx % colors.length]),
          roughness: 0.85,
        })
      );
      bldg.position.set(5.4, 3.25, z);
      bldg.receiveShadow = true;
      scene.add(bldg);

      for (let wy = 1.4; wy <= 4.8; wy += 1.6) {
        for (let wz = -1.4; wz <= 1.4; wz += 1.4) {
          const win = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.85, 0.65),
            new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.2, metalness: 0.5 })
          );
          win.position.set(3.14, wy, z + wz);
          scene.add(win);
        }
      }
    });

    // Stage 2–3 expressive characters in cinematic depth (@animate.cloud layout!)
    const heroSpec = mergeChar(
      {
        id: 'hero',
        shirtColor: '#F5F5F4',
        pantsColor: '#3B5998',
        hairStyle: 'textured-side',
        action: 'wave',
        expression: 'awkward',
      },
      charsInput[0]
    );
    const heroRig = buildArticulatedCharacter(heroSpec, 0);
    const heroPos = new THREE.Vector3(0.32, 0, -0.8);
    heroRig.root.position.copy(heroPos);
    scene.add(heroRig.root);
    rigs.push({
      rig: heroRig,
      action: heroSpec.action || 'wave',
      basePos: heroPos,
      baseRotY: -0.14,
      walkSpeedZ: heroSpec.action === 'walk' ? 0.42 : 0,
    });

    const fgSpec = mergeChar(
      {
        id: 'friend',
        shirtColor: '#EAB308',
        pantsColor: '#4A3728',
        skinTone: '#6F4226',
        hairStyle: 'short-crop',
        action: 'wave',
        expression: 'happy',
      },
      charsInput[1]
    );
    const fgRig = buildArticulatedCharacter(fgSpec, 1);
    const fgPos = new THREE.Vector3(-0.62, 0, 1.55);
    fgRig.root.position.copy(fgPos);
    fgRig.root.rotation.y = Math.PI - 0.32;
    scene.add(fgRig.root);
    rigs.push({
      rig: fgRig,
      action: fgSpec.action || 'wave',
      basePos: fgPos,
      baseRotY: Math.PI - 0.32,
    });

    const bgSpec = mergeChar(
      {
        id: 'bg-walker',
        shirtColor: '#E04F33',
        pantsColor: '#2563EB',
        hairStyle: 'bun',
        action: 'walk',
        expression: 'curious',
      },
      charsInput[2]
    );
    const bgRig = buildArticulatedCharacter(bgSpec, 2);
    const bgPos = new THREE.Vector3(-0.22, 0, -4.2);
    bgRig.root.position.copy(bgPos);
    scene.add(bgRig.root);
    rigs.push({
      rig: bgRig,
      action: bgSpec.action || 'walk',
      basePos: bgPos,
      baseRotY: 0.05,
      walkSpeedZ: 0.45,
    });
  }

  // ==================== WORLD 2: COZY DESK ROOM (@eliotroom Pixar/Clay style!) ====================
  else if (stage.preset === 'cozy-desk-room') {
    // Warm textured plaster walls & timber floor
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshStandardMaterial({ map: getPlasterWallTexture('#C7AA88'), roughness: 0.92 })
    );
    backWall.position.set(0, 2.5, -1.55);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const sideWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 6),
      new THREE.MeshStandardMaterial({ map: getPlasterWallTexture('#B89A78'), roughness: 0.92 })
    );
    sideWall.rotation.y = Math.PI / 2;
    sideWall.position.set(-1.75, 2.5, 0.5);
    sideWall.receiveShadow = true;
    scene.add(sideWall);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshStandardMaterial({ map: getWoodTexture('#4A2E1B'), roughness: 0.8 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Weathered Dark-Oak Desk
    const deskMat = new THREE.MeshStandardMaterial({
      map: getWoodTexture('#5A3821'),
      roughness: 0.65,
    });
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.075, 0.92), deskMat);
    deskTop.position.set(-0.25, 0.76, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    scene.add(deskTop);

    const deskApron = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.84), deskMat);
    deskApron.position.set(-0.25, 0.65, 0);
    scene.add(deskApron);

    [
      [-0.88, -0.38],
      [0.38, -0.38],
      [-0.88, 0.38],
      [0.38, 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), deskMat);
      leg.position.set(lx, 0.37, lz);
      leg.castShadow = true;
      scene.add(leg);
    });

    // Studio Monitor facing protagonist (sitting on right side x = +0.42 looking left toward x = -0.58)
    const bezelMat = new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.45 });
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(-0.56, 1.07, 0.02);
    monitorGroup.rotation.y = Math.PI / 2 - 0.12;

    const monitorBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.055), bezelMat);
    monitorBody.castShadow = true;
    const screenPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.51, 0.37),
      new THREE.MeshStandardMaterial({
        map: getMonitorScreenTexture(propLabel),
        emissive: '#FFFBEB',
        emissiveMap: getMonitorScreenTexture(propLabel),
        emissiveIntensity: 0.48,
        roughness: 0.25,
      })
    );
    screenPlane.position.z = 0.029;
    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.05), bezelMat);
    standNeck.position.set(0, -0.25, -0.02);
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.18), bezelMat);
    standBase.position.set(0, -0.265, 0.01);
    monitorGroup.add(monitorBody, screenPlane, standNeck, standBase);
    scene.add(monitorGroup);

    // Mechanical Keyboard with sculpted keycaps
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.08, 0.808, 0.04);
    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.42), bezelMat);
    kbBase.castShadow = true;
    kbGroup.add(kbBase);
    const keyMat = new THREE.MeshStandardMaterial({ color: '#44403C', roughness: 0.5 });
    for (let r = -2; r <= 2; r++) {
      for (let c = -5; c <= 5; c++) {
        const key = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.028), keyMat);
        key.position.set(r * 0.034, 0.016, c * 0.034);
        kbGroup.add(key);
      }
    }
    scene.add(kbGroup);

    // Terracotta Red Ceramic Coffee Mug + Rising Steam Puffs (@eliotroom signature prop!)
    const mugMat = new THREE.MeshStandardMaterial({
      color: '#9E4733',
      roughness: 0.28,
      metalness: 0.05,
    });
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-0.18, 0.865, -0.29);
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.13, 18), mugMat);
    mugBody.castShadow = true;
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI * 1.15),
      mugMat
    );
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.06, 0, 0);
    mugGroup.add(mugBody, handle);
    scene.add(mugGroup);

    // Rising steam puffs above coffee mug
    const steamPuffs: THREE.Mesh[] = [];
    const steamMat = new THREE.MeshBasicMaterial({
      color: '#FFF7ED',
      transparent: true,
      opacity: 0.26,
    });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), steamMat.clone());
      scene.add(puff);
      steamPuffs.push(puff);
    }
    dynamicCallbacks.push((t) => {
      steamPuffs.forEach((p, idx) => {
        const life = ((t * 0.55 + idx * 0.25) % 1);
        p.position.set(
          -0.18 + Math.sin(t * 2.2 + idx) * 0.02,
          0.95 + life * 0.28,
          -0.29 + Math.cos(t * 1.9 + idx) * 0.015
        );
        p.scale.setScalar(0.7 + life * 1.3);
        (p.material as THREE.MeshBasicMaterial).opacity = Math.sin(life * Math.PI) * 0.24;
      });
    });

    // Wooden chair + Protagonist in ribbed olive knit sweater typing at desk!
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), deskMat);
    chairSeat.position.set(0.36, 0.47, 0.04);
    scene.add(chairSeat);

    const charSpec = mergeChar(
      {
        id: 'desk-creator',
        shirtColor: '#6B705C',
        pantsColor: '#292524',
        skinTone: '#E6B89C',
        hairStyle: 'textured-side',
        hairColor: '#2D1E14',
        action: 'type-at-desk',
        expression: 'focused',
      },
      charsInput[0]
    );
    const deskRig = buildArticulatedCharacter(charSpec, 0, { knitSweater: true });
    const pos = new THREE.Vector3(0.34, 0, 0.04);
    deskRig.root.position.copy(pos);
    deskRig.root.rotation.y = -Math.PI / 2;
    scene.add(deskRig.root);
    rigs.push({
      rig: deskRig,
      action: 'type-at-desk',
      basePos: pos,
      baseRotY: -Math.PI / 2,
    });
  }

  // ==================== WORLD 3: HERITAGE FORT & PALACE (Pune / India / Global Monuments!) ====================
  else if (stage.preset === 'heritage-fort-palace') {
    const kind = stage.landmarkKind || 'fort-gate';

    // Courtyard / Lawn ground
    const isPalace = kind === 'palace-arches';
    const isMountainFort = kind === 'mountain-fort';
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        map: isPalace
          ? getFoliageTexture('#3F8232')
          : isMountainFort
            ? getFoliageTexture('#457B35')
            : getSidewalkPaverTexture(),
        roughness: 0.88,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Red sandstone / stone walkway leading to the monument
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.06, 16),
      new THREE.MeshStandardMaterial({
        map: getStoneMasonryTexture(isPalace ? '#B97A57' : '#8A7B6E'),
        roughness: 0.82,
      })
    );
    walkway.position.set(0, 0.03, -2);
    walkway.receiveShadow = true;
    scene.add(walkway);

    // Rolling green Sahyadri mountain peaks in background
    const hillMat = new THREE.MeshStandardMaterial({
      map: getFoliageTexture('#2F6328'),
      roughness: 0.9,
    });
    [
      [-9, -16, 6.5, 4.8],
      [0, -19, 8.5, 6.2],
      [9.5, -16.5, 7.2, 5.4],
    ].forEach(([hx, hz, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), hillMat);
      hill.position.set(hx, h * 0.45, hz);
      scene.add(hill);
    });

    if (kind === 'palace-arches') {
      // AGA KHAN PALACE / ROYAL PALACE: Cream-ivory multi-arched colonnade + grand central dome + cypress garden!
      const palaceMat = new THREE.MeshStandardMaterial({
        map: getPlasterWallTexture('#F2E8D5'),
        roughness: 0.72,
      });
      const trimMat = new THREE.MeshStandardMaterial({ color: '#C9A66B', roughness: 0.6 });

      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.6, 2.8), palaceMat);
      mainBlock.position.set(0, 1.8, -7.8);
      mainBlock.castShadow = true;
      mainBlock.receiveShadow = true;
      scene.add(mainBlock);

      // Arched colonnade pillars across the facade
      for (let px = -4.2; px <= 4.2; px += 1.2) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.4, 0.45), palaceMat);
        pillar.position.set(px, 1.7, -6.28);
        pillar.castShadow = true;
        scene.add(pillar);
      }
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.24, 3.2), trimMat);
      cornice.position.set(0, 3.68, -7.8);
      scene.add(cornice);

      // Central grand dome + twin side chhatri domes
      [
        [0, 4.35, 1.15],
        [-3.2, 4.05, 0.68],
        [3.2, 4.05, 0.68],
      ].forEach(([dx, dy, dr]) => {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(dr * 0.92, dr, 0.65, 18), palaceMat);
        drum.position.set(dx, 3.95, -7.6);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(dr, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
          trimMat
        );
        dome.position.set(dx, dy, -7.6);
        dome.castShadow = true;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 10), trimMat);
        spire.position.set(dx, dy + dr + 0.2, -7.6);
        scene.add(drum, dome, spire);
      });

      // Manicured garden cypress trees
      [-2.4, 2.4].forEach((cx) => {
        [-3.2, -5.2].forEach((cz) => {
          const cyp = new THREE.Mesh(
            new THREE.ConeGeometry(0.42, 2.1, 10),
            new THREE.MeshStandardMaterial({ map: getFoliageTexture('#2D6A27'), roughness: 0.8 })
          );
          cyp.position.set(cx, 1.15, cz);
          cyp.castShadow = true;
          scene.add(cyp);
        });
      });
    } else if (kind === 'temple-gopuram') {
      // Stepped carved sandstone temple shikhara
      const sandstone = new THREE.MeshStandardMaterial({
        map: getStoneMasonryTexture('#C88D55'),
        roughness: 0.75,
      });
      for (let tier = 0; tier < 6; tier++) {
        const w = 4.6 - tier * 0.62;
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.82, w * 0.85), sandstone);
        box.position.set(0, 0.6 + tier * 0.78, -7.4);
        box.castShadow = true;
        scene.add(box);
      }
      const kalash = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 16, 14),
        new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.7, roughness: 0.25 })
      );
      kalash.position.set(0, 5.45, -7.4);
      scene.add(kalash);
    } else if (kind === 'iron-tower') {
      const iron = new THREE.MeshStandardMaterial({ color: '#785A46', metalness: 0.55, roughness: 0.45 });
      for (let tier = 0; tier < 4; tier++) {
        const rTop = 1.6 - tier * 0.36;
        const rBot = 2.1 - tier * 0.38;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1.7, 4, 1, false), iron);
        seg.rotation.y = Math.PI / 4;
        seg.position.set(0, 0.85 + tier * 1.65, -8.2);
        seg.castShadow = true;
        scene.add(seg);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 2.2, 8), iron);
      spire.position.set(0, 7.4, -8.2);
      scene.add(spire);
    } else {
      // SHANIWAR WADA / SINHAGAD FORT: Massive basalt stone bastions, brick upper battlements, grand arched gate & fluttering saffron flag!
      const basaltMat = new THREE.MeshStandardMaterial({
        map: getStoneMasonryTexture('#5B534D'),
        roughness: 0.88,
      });
      const brickMat = new THREE.MeshStandardMaterial({
        map: getStoneMasonryTexture('#8F4A36'),
        roughness: 0.82,
      });

      // Left & Right wall wings + Twin Cylindrical Bastions
      [-2.6, 2.6].forEach((bx) => {
        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.52, 4.4, 18), basaltMat);
        bastion.position.set(bx, 2.2, -7.2);
        bastion.castShadow = true;
        bastion.receiveShadow = true;
        scene.add(bastion);

        const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.38, 1.05, 18), brickMat);
        upperCrown.position.set(bx, 4.85, -7.2);
        upperCrown.castShadow = true;
        scene.add(upperCrown);
      });

      // Gatehouse lintel above central pointed gateway + teak studded doors
      const gateTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 1.8), brickMat);
      gateTop.position.set(0, 4.1, -7.3);
      gateTop.castShadow = true;
      scene.add(gateTop);

      const teakDoor = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 3.0, 0.3),
        new THREE.MeshStandardMaterial({ map: getWoodTexture('#4A2C18'), roughness: 0.72 })
      );
      teakDoor.position.set(0, 1.5, -7.55);
      scene.add(teakDoor);

      // Merlon battlements along top
      for (let mx = -3.6; mx <= 3.6; mx += 0.65) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.42), brickMat);
        merlon.position.set(mx, 5.55, -6.5);
        scene.add(merlon);
      }

      // Fluttering Royal Saffron Flag atop flagpole!
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8),
        new THREE.MeshStandardMaterial({ color: '#27272A', metalness: 0.5 })
      );
      mast.position.set(0, 6.4, -7.1);
      scene.add(mast);

      const flagGeo = new THREE.PlaneGeometry(1.15, 0.68, 12, 4);
      const flagMesh = new THREE.Mesh(
        flagGeo,
        new THREE.MeshStandardMaterial({
          color: '#EA580C',
          emissive: '#C2410C',
          emissiveIntensity: 0.2,
          side: THREE.DoubleSide,
          roughness: 0.6,
        })
      );
      flagMesh.position.set(0.58, 7.22, -7.1);
      scene.add(flagMesh);

      const origFlagPos = flagGeo.attributes.position.array.slice();
      dynamicCallbacks.push((t) => {
        const arr = flagGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          const x = origFlagPos[i];
          const distFromPole = (x + 0.575) / 1.15;
          arr[i + 2] = Math.sin(t * 7.5 - distFromPole * 4.5) * 0.14 * distFromPole;
        }
        flagGeo.attributes.position.needsUpdate = true;
      });
    }

    // Guide / Traveler 3D characters exploring & pointing at the monument!
    const guideSpec = mergeChar(
      {
        id: 'guide',
        shirtColor: '#F8FAFC',
        pantsColor: '#3B5998',
        hairStyle: 'textured-side',
        action: 'point-at-landmark',
        expression: 'happy',
      },
      charsInput[0]
    );
    const guideRig = buildArticulatedCharacter(guideSpec, 0);
    const gPos = new THREE.Vector3(-0.55, 0, -1.2);
    guideRig.root.position.copy(gPos);
    scene.add(guideRig.root);
    rigs.push({
      rig: guideRig,
      action: guideSpec.action || 'point-at-landmark',
      basePos: gPos,
      baseRotY: 0.22,
    });

    const travelerSpec = mergeChar(
      {
        id: 'traveler',
        shirtColor: '#F59E0B',
        pantsColor: '#1E293B',
        hairStyle: 'short-crop',
        action: 'walk',
        expression: 'curious',
      },
      charsInput[1]
    );
    const travRig = buildArticulatedCharacter(travelerSpec, 1);
    const tPos = new THREE.Vector3(0.68, 0, -2.6);
    travRig.root.position.copy(tPos);
    scene.add(travRig.root);
    rigs.push({
      rig: travRig,
      action: travelerSpec.action || 'look-around',
      basePos: tPos,
      baseRotY: -0.35,
    });
  }

  // ==================== WORLD 4: NATURE & SEASONS VALLEY (Summer / Monsoon / Winter!) ====================
  else if (stage.preset === 'nature-valley') {
    const isSnow = stage.weather === 'snow';
    const isRain = stage.weather === 'rain';
    const terrainColor = isSnow ? '#E2E8F0' : isRain ? '#2E6F34' : '#658B38';

    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({
        color: isSnow ? '#F1F5F9' : '#FFFFFF',
        map: isSnow ? undefined : getFoliageTexture(terrainColor),
        roughness: 0.9,
      })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Winding shimmering river
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 32),
      new THREE.MeshStandardMaterial({
        color: isSnow ? '#7DD3FC' : '#0284C7',
        roughness: 0.16,
        metalness: 0.35,
      })
    );
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = 0.18;
    river.position.set(1.9, 0.02, -5);
    scene.add(river);

    // Smooth Sculpted 3D FBM Mountain Ridge (replaces sharp 8-sided cones with natural alpine topography!)
    const ridgeGeo = new THREE.PlaneGeometry(42, 18, 56, 26);
    const pos = ridgeGeo.attributes.position;
    const vCols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(isSnow ? '#94A3B8' : isRain ? '#1E4628' : '#3F6A2E');
    const cMid = new THREE.Color(isSnow ? '#CBD5E1' : '#64748B');
    const cSnow = new THREE.Color('#F8FAFC');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // depth along ridge
      const distBack = (y + 9) / 18;
      const h =
        Math.pow(distBack, 1.35) *
        (3.2 +
          2.2 * Math.sin(x * 0.28 + 0.7) * Math.cos(y * 0.22) +
          1.45 * Math.cos(x * 0.62 - 1.1) +
          0.75 * Math.sin(x * 1.35 + y * 0.8));
      const finalH = Math.max(0, h);
      pos.setZ(i, finalH);

      const col =
        finalH > 4.4 || (isSnow && finalH > 2.2)
          ? cMid.clone().lerp(cSnow, Math.min(1, (finalH - 2.2) / 3.2))
          : cLow.clone().lerp(cMid, Math.min(1, finalH / 4.4));
      vCols[i * 3] = col.r;
      vCols[i * 3 + 1] = col.g;
      vCols[i * 3 + 2] = col.b;
    }
    ridgeGeo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
    ridgeGeo.computeVertexNormals();

    const ridgeMesh = new THREE.Mesh(
      ridgeGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, flatShading: false })
    );
    ridgeMesh.rotation.x = -Math.PI / 2;
    ridgeMesh.position.set(0, -0.02, -16);
    scene.add(ridgeMesh);

    [
      [-2.6, -3.5],
      [-3.8, -7.2],
      [4.2, -5.5],
    ].forEach(([tx, tz]) => scene.add(buildStylizedTree(tx, tz, 0.95)));

    // Drifting 3D clouds
    const clouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({
      color: isRain ? '#64748B' : '#FFFFFF',
      roughness: 0.9,
    });
    [-4, 2.5].forEach((cx, idx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 5.2 + idx * 0.5, -9 - idx * 2);
      [-0.6, 0, 0.65].forEach((ox, j) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.75 - Math.abs(j - 1) * 0.15, 12, 10), cloudMat);
        b.position.x = ox;
        cg.add(b);
      });
      scene.add(cg);
      clouds.push(cg);
    });
    dynamicCallbacks.push((t) => {
      clouds.forEach((c, idx) => {
        c.position.x = (idx === 0 ? -4 : 2.5) + Math.sin(t * 0.35 + idx) * 1.1;
      });
    });

    const explorerRig = buildArticulatedCharacter(
      mergeChar(
        {
          id: 'explorer',
          shirtColor: isSnow ? '#DC2626' : '#F59E0B',
          pantsColor: '#1E293B',
          action: 'explain-gesture',
          expression: 'happy',
        },
        charsInput[0]
      ),
      0,
      { knitSweater: isSnow }
    );
    const ePos = new THREE.Vector3(-0.45, 0, -0.8);
    explorerRig.root.position.copy(ePos);
    scene.add(explorerRig.root);
    rigs.push({
      rig: explorerRig,
      action: charsInput[0]?.action || 'explain-gesture',
      basePos: ePos,
      baseRotY: 0.14,
    });
  }

  // ==================== WORLD 4B: 3D HUMAN ANATOMY & BIOLOGY HOLOGRAM STAGE ====================
  else if (stage.preset === 'anatomy-holo-stage') {
    const bioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({ color: '#0B1020', roughness: 0.3, metalness: 0.35 })
    );
    bioFloor.rotation.x = -Math.PI / 2;
    bioFloor.receiveShadow = true;
    scene.add(bioFloor);

    const holoGroup = new THREE.Group();
    holoGroup.position.set(0.85, 0, -2.5);
    scene.add(holoGroup);

    // Glowing holographic projector ring pedestal
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.045, 12, 48),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 1.5,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    holoGroup.add(ring);

    const organSubject = `${sceneData.headline} ${sceneData.subheadline || ''} ${sceneData.voiceoverScript || ''}`.toLowerCase();
    const organDisplay = new THREE.Group();
    organDisplay.position.y = 1.48;
    holoGroup.add(organDisplay);

    if (/\b(brain|mind|neuron|nervous|thought|synapse|head)\b/.test(organSubject)) {
      // Sculpted glowing 3D Dual-Hemisphere Brain + Firing Golden Neural Nodes
      const brainMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#D97706',
        emissiveIntensity: 0.85,
        roughness: 0.35,
      });
      [-0.26, 0.26].forEach((hx) => {
        const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), brainMat);
        hemi.scale.set(0.72, 0.88, 1.12);
        hemi.position.x = hx;
        organDisplay.add(hemi);
      });
      dynamicCallbacks.push((t) => {
        organDisplay.rotation.y = t * 0.55;
        organDisplay.scale.setScalar(1 + Math.sin(t * 4.0) * 0.03);
      });
    } else if (/\b(heart|lung|blood|oxygen|beat|breath|chest|cardiac)\b/.test(organSubject)) {
      // Pulsating 3D Bioluminescent Heart + Twin Translucent Bronchial Lungs!
      const lungMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0369A1',
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.52,
      });
      [-0.58, 0.58].forEach((lx) => {
        const lung = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.58, 8, 18), lungMat);
        lung.position.set(lx, 0.05, -0.08);
        organDisplay.add(lung);
      });
      const heartMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 22, 18),
        new THREE.MeshStandardMaterial({
          color: '#EF4444',
          emissive: '#DC2626',
          emissiveIntensity: 1.15,
          roughness: 0.28,
        })
      );
      heartMesh.scale.set(0.95, 1.18, 0.88);
      heartMesh.position.set(0.05, 0.02, 0.14);
      organDisplay.add(heartMesh);
      dynamicCallbacks.push((t) => {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 7.5)), 4) * 0.16;
        heartMesh.scale.set(0.95 * beat, 1.18 * beat, 0.88 * beat);
        organDisplay.rotation.y = Math.sin(t * 0.6) * 0.35;
      });
    } else if (/\b(bone|skeleton|spine|rib|skull|structure|armor|support|muscle)\b/.test(organSubject)) {
      // 3D Alabaster Spine, Ribcage Arches & Skull
      const boneMat = new THREE.MeshStandardMaterial({
        color: '#FEF3C7',
        emissive: '#D97706',
        emissiveIntensity: 0.28,
        roughness: 0.4,
      });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), boneMat);
      skull.position.y = 0.78;
      organDisplay.add(skull);
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.35, 12), boneMat);
      spine.position.y = 0.02;
      organDisplay.add(spine);
      for (let r = 0; r < 6; r++) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.36 - r * 0.025, 0.026, 8, 24, Math.PI * 1.55),
          boneMat
        );
        rib.rotation.x = Math.PI / 2;
        rib.rotation.z = -Math.PI * 0.28;
        rib.position.y = 0.42 - r * 0.13;
        organDisplay.add(rib);
      }
      dynamicCallbacks.push((t) => {
        organDisplay.rotation.y = t * 0.5;
      });
    } else if (/\b(stomach|digest|food|intestine|nutrient|gut|alchemy)\b/.test(organSubject)) {
      // Glowing 3D Stomach & Coiled Digestive Tract + Rising Golden Molecular Nutrients
      const gutMat = new THREE.MeshStandardMaterial({
        color: '#FB7185',
        emissive: '#E11D48',
        emissiveIntensity: 0.75,
        roughness: 0.35,
      });
      const stomach = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 10, 18), gutMat);
      stomach.rotation.z = 0.48;
      stomach.position.y = 0.32;
      organDisplay.add(stomach);
      for (let c = 0; c < 4; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 10, 24), gutMat);
        coil.rotation.x = Math.PI * 0.42;
        coil.position.y = -0.14 - c * 0.14;
        organDisplay.add(coil);
      }
      dynamicCallbacks.push((t) => {
        organDisplay.rotation.y = Math.sin(t * 0.8) * 0.4;
      });
    } else {
      // Rotating 3D Double-Helix DNA Strand (18 glowing base-pair rungs!)
      const strandMatA = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 1.1,
      });
      const strandMatB = new THREE.MeshStandardMaterial({
        color: '#A855F7',
        emissive: '#7E22CE',
        emissiveIntensity: 1.1,
      });
      const rungMat = new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#CA8A04',
        emissiveIntensity: 0.8,
      });
      for (let i = 0; i < 18; i++) {
        const y = -0.85 + i * 0.1;
        const ang = i * 0.48;
        const r = 0.42;
        const n1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), strandMatA);
        n1.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        const n2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), strandMatB);
        n2.position.set(-Math.cos(ang) * r, y, -Math.sin(ang) * r);
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, r * 2, 8), rungMat);
        rung.position.y = y;
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -ang;
        organDisplay.add(n1, n2, rung);
      }
      dynamicCallbacks.push((t) => {
        organDisplay.rotation.y = t * 0.85;
      });
    }

    const docRig = buildArticulatedCharacter(
      mergeChar(
        {
          id: 'bio-host',
          shirtColor: '#F8FAFC',
          pantsColor: '#1E293B',
          hairStyle: 'textured-side',
          action: 'explain-gesture',
          expression: 'happy',
        },
        charsInput[0]
      ),
      0,
      { knitSweater: true }
    );
    const dPos = new THREE.Vector3(-0.78, 0, -0.85);
    docRig.root.position.copy(dPos);
    scene.add(docRig.root);
    rigs.push({
      rig: docRig,
      action: charsInput[0]?.action || 'explain-gesture',
      basePos: dPos,
      baseRotY: 0.24,
    });
  }

  // ==================== WORLD 5: 3D SCIENCE & NUCLEAR REACTOR LAB ====================
  else if (stage.preset === 'science-reactor-lab') {
    const labFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.25 })
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.receiveShadow = true;
    scene.add(labFloor);

    // Cutaway 3D Reactor Pressure Vessel + Glowing Cherenkov Core + Sliding Boron Control Rods!
    const reactorGroup = new THREE.Group();
    reactorGroup.position.set(1.05, 0, -3.2);

    const basePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.48, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 })
    );
    basePedestal.position.y = 0.18;
    reactorGroup.add(basePedestal);

    // Cutaway half-cylinder steel pressure shell
    const vesselShell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 2.5, 24, 1, true, Math.PI * 0.25, Math.PI * 1.4),
      new THREE.MeshStandardMaterial({
        color: '#64748B',
        metalness: 0.72,
        roughness: 0.28,
        side: THREE.DoubleSide,
      })
    );
    vesselShell.position.y = 1.6;
    reactorGroup.add(vesselShell);

    // Glowing Cherenkov blue coolant volume
    const cherenkovCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 1.9, 20),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.42,
      })
    );
    cherenkovCore.position.y = 1.45;
    reactorGroup.add(cherenkovCore);

    // Pulsing Uranium-235 Fuel Rods + Sliding Boron Control Rods
    const fuelMat = new THREE.MeshStandardMaterial({
      color: '#F97316',
      emissive: '#EA580C',
      emissiveIntensity: 1.4,
    });
    const controlRods: THREE.Mesh[] = [];
    const ctrlMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.8, roughness: 0.2 });

    [-0.38, 0, 0.38].forEach((rx) => {
      [-0.25, 0.25].forEach((rz) => {
        const fuel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 10), fuelMat);
        fuel.position.set(rx, 1.2, rz);
        reactorGroup.add(fuel);

        const ctrl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.3, 10), ctrlMat);
        ctrl.position.set(rx, 2.35, rz);
        reactorGroup.add(ctrl);
        controlRods.push(ctrl);
      });
    });

    // Spinning 3D Steam Turbine Rotor alongside reactor
    const turbineHub = new THREE.Group();
    turbineHub.position.set(-1.55, 1.45, -3.5);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 16), ctrlMat);
    shaft.rotation.z = Math.PI / 2;
    turbineHub.add(shaft);
    for (let b = 0; b < 10; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.82, 0.22),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', metalness: 0.65, roughness: 0.25 })
      );
      const ang = (b / 10) * Math.PI * 2;
      blade.position.set(0, Math.cos(ang) * 0.45, Math.sin(ang) * 0.45);
      blade.rotation.x = ang;
      turbineHub.add(blade);
    }
    scene.add(reactorGroup, turbineHub);

    dynamicCallbacks.push((t) => {
      const slide = Math.sin(t * 1.8) * 0.32;
      controlRods.forEach((rod) => {
        rod.position.y = 2.2 + slide;
      });
      turbineHub.rotation.x = t * 5.5;
    });

    // 3D Scientist/Engineer in crisp white lab coat explaining
    const sciRig = buildArticulatedCharacter(
      mergeChar(
        {
          id: 'scientist',
          shirtColor: '#F8FAFC',
          pantsColor: '#1E293B',
          hairStyle: 'textured-side',
          action: 'explain-gesture',
          expression: 'focused',
        },
        charsInput[0]
      ),
      0,
      { knitSweater: true }
    );
    const sPos = new THREE.Vector3(-0.68, 0, -0.85);
    sciRig.root.position.copy(sPos);
    scene.add(sciRig.root);
    rigs.push({
      rig: sciRig,
      action: charsInput[0]?.action || 'explain-gesture',
      basePos: sPos,
      baseRotY: 0.22,
    });
  }

  // ==================== WORLD 6: 3D CRICKET STADIUM ARENA ====================
  else if (stage.preset === 'cricket-stadium') {
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: getFoliageTexture('#2E8B3C'), roughness: 0.85 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.receiveShadow = true;
    scene.add(turf);

    // 22-yard tan cricket pitch + white crease
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: '#D4B483', roughness: 0.88 })
    );
    pitch.position.set(0, 0.015, -2.5);
    pitch.receiveShadow = true;
    scene.add(pitch);

    // 3 Wooden Stumps behind batsman
    const stumpMat = new THREE.MeshStandardMaterial({ color: '#FDE68A', roughness: 0.4 });
    [-0.11, 0, 0.11].forEach((sx) => {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), stumpMat);
      stump.position.set(sx, 0.36, -1.65);
      stump.castShadow = true;
      scene.add(stump);
    });

    // Stadium floodlight towers in background
    [-7, 7].forEach((fx) => {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.2, 8.5, 8),
        new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6 })
      );
      tower.position.set(fx, 4.25, -14);
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 0.2),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FEF08A', emissiveIntensity: 1.4 })
      );
      bank.position.set(fx, 8.5, -13.9);
      scene.add(tower, bank);
    });

    // Animated 3D Batsman in India Blue swinging + Parabolic Red Cricket Ball!
    const batterRig = buildArticulatedCharacter(
      mergeChar(
        {
          id: 'batter',
          shirtColor: '#1D4ED8',
          pantsColor: '#1E3A8A',
          hairStyle: 'cap',
          action: 'bat-swing',
          expression: 'focused',
        },
        charsInput[0]
      ),
      0,
      { withCricketBat: true }
    );
    const bPos = new THREE.Vector3(-0.15, 0, -0.95);
    batterRig.root.position.copy(bPos);
    scene.add(batterRig.root);
    rigs.push({
      rig: batterRig,
      action: 'bat-swing',
      basePos: bPos,
      baseRotY: 0.25,
    });

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.3, emissive: '#991B1B', emissiveIntensity: 0.3 })
    );
    ball.castShadow = true;
    scene.add(ball);
    dynamicCallbacks.push((t) => {
      const cyc = (t % 3.2) / 3.2;
      if (cyc < 0.45) {
        // Incoming delivery
        const p = cyc / 0.45;
        ball.position.set(0.05, 0.55 + Math.abs(Math.sin(p * Math.PI)) * 0.35, -7.5 + p * 6.8);
      } else {
        // Lofted six trajectory!
        const p = (cyc - 0.45) / 0.55;
        ball.position.set(0.05 + p * 2.4, 0.65 + Math.sin(p * Math.PI) * 3.8, -0.7 - p * 11.5);
      }
    });
  }

  // ==================== WORLD 7 & 8: SPACE COSMOS / STUDIO KEYNOTE STAGE ====================
  else {
    const isSpace = stage.preset === 'space-cosmos';
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({
        color: isSpace ? '#0F172A' : '#E7E0D6',
        roughness: isSpace ? 0.35 : 0.72,
        metalness: isSpace ? 0.4 : 0.08,
      })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = true;
    scene.add(deck);

    if (isSpace) {
      // Giant rotating 3D ringed planet overhead!
      const planetGroup = new THREE.Group();
      planetGroup.position.set(1.8, 3.2, -9.5);
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 28, 22),
        new THREE.MeshStandardMaterial({ color: '#6366F1', roughness: 0.55, metalness: 0.15 })
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.65, 3.9, 40),
        new THREE.MeshStandardMaterial({
          color: '#FDE68A',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
        })
      );
      ring.rotation.x = Math.PI * 0.38;
      planetGroup.add(planet, ring);
      scene.add(planetGroup);
      dynamicCallbacks.push((t) => {
        planetGroup.rotation.y = t * 0.25;
      });
    } else {
      // Rising 3D glowing holographic metric plinths on studio stage
      const cols = ['#6D5EF6', '#38BDF8', '#10B981'];
      const bars: THREE.Mesh[] = [];
      cols.forEach((c, idx) => {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 1.8 + idx * 0.65, 0.62),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.2 })
        );
        bar.position.set(0.85 + idx * 0.85, (1.8 + idx * 0.65) * 0.5, -3.2);
        bar.castShadow = true;
        scene.add(bar);
        bars.push(bar);
      });
      dynamicCallbacks.push((t) => {
        bars.forEach((b, idx) => {
          const grow = Math.min(1, Math.max(0.15, (t - idx * 0.2) * 1.1));
          b.scale.y = grow;
          b.position.y = (1.8 + idx * 0.65) * 0.5 * grow;
        });
      });
    }

    const hostRig = buildArticulatedCharacter(
      mergeChar(
        {
          id: 'host',
          shirtColor: isSpace ? '#F8FAFC' : '#18181B',
          pantsColor: '#334155',
          action: 'explain-gesture',
          expression: 'happy',
        },
        charsInput[0]
      ),
      0,
      { knitSweater: true }
    );
    const hPos = new THREE.Vector3(-0.6, 0, -0.9);
    hostRig.root.position.copy(hPos);
    scene.add(hostRig.root);
    rigs.push({
      rig: hostRig,
      action: charsInput[0]?.action || 'explain-gesture',
      basePos: hPos,
      baseRotY: 0.18,
    });
  }

  // ==================== OPTIONAL 3D WEATHER PARTICLES (RAIN / SNOW / SUNBEAM MOTES) ====================
  if (stage.weather && stage.weather !== 'clear') {
    const count = stage.weather === 'rain' ? 180 : 95;
    const pGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = ((i * 73) % 100) / 10 - 5;
      positions[i * 3 + 1] = ((i * 37) % 100) / 16;
      positions[i * 3 + 2] = -(((i * 53) % 100) / 10) + 2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color:
        stage.weather === 'rain'
          ? '#BAE6FD'
          : stage.weather === 'snow'
            ? '#FFFFFF'
            : '#FDE68A',
      size: stage.weather === 'rain' ? 0.055 : 0.065,
      transparent: true,
      opacity: stage.weather === 'sunbeams' ? 0.52 : 0.78,
    });
    const pts = new THREE.Points(pGeo, pMat);
    scene.add(pts);

    const speedY = stage.weather === 'rain' ? 6.5 : stage.weather === 'snow' ? 1.15 : -0.18;
    dynamicCallbacks.push((t) => {
      const arr = pGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const baseY = ((i * 37) % 100) / 16;
        let y = (baseY - t * speedY) % 6.2;
        if (y < 0) y += 6.2;
        arr[i * 3 + 1] = y;
      }
      pGeo.attributes.position.needsUpdate = true;
    });
  }

  return {
    scene,
    camera,
    rigs,
    updateDynamicProps: (t, audioLevel) => {
      dynamicCallbacks.forEach((fn) => fn(t, audioLevel));
    },
    dispose: () => {
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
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

/** Multi-camera 3D Director: cuts smoothly from Beat A establishing/OTS angle to Beat B close-up/orbit angle! */
function applyCinemaCamera(
  camera: THREE.PerspectiveCamera,
  stage: ReturnType<typeof inferThreeStage>,
  t: number,
  durationSec: number,
  isVertical: boolean
) {
  const progress = Math.min(1, Math.max(0, t / Math.max(1, durationSec)));
  const isSecondBeat = durationSec >= 4.2 && progress > 0.54;
  const breathX = Math.sin(t * 1.1) * 0.03;
  const breathY = Math.cos(t * 1.4) * 0.02;
  const vPullBack = isVertical ? 0.85 : 0;

  camera.fov = isVertical ? 43 : 36;

  if (stage.preset === 'cozy-desk-room') {
    if (!isSecondBeat) {
      // Iconic @eliotroom close side-profile desk framing!
      camera.position.set(
        0.15 + breathX,
        1.22 + breathY,
        1.32 + vPullBack * 0.45 - progress * 0.18
      );
      camera.lookAt(-0.08, 1.09, 0.02);
    } else {
      // Beat 2: Over-monitor 3/4 character face reaction shot!
      camera.position.set(-0.32 + breathX, 1.28 + breathY, 0.96 + vPullBack * 0.3);
      camera.lookAt(0.28, 1.16, 0.04);
    }
  } else if (stage.preset === 'city-sidewalk' && stage.cameraShot === 'over-shoulder') {
    if (!isSecondBeat) {
      // Iconic @animate.cloud over-the-shoulder street framing!
      camera.position.set(
        -0.18 + breathX,
        1.48 + breathY,
        2.95 + vPullBack * 0.55 - progress * 0.25
      );
      camera.lookAt(0.08, 1.24, -1.2);
    } else {
      // Beat 2: Crisp medium close-up reaction on hero character + background walker!
      camera.position.set(0.45 + breathX, 1.46 + breathY, 1.38 + vPullBack * 0.4);
      camera.lookAt(0.18, 1.36, -1.0);
    }
  } else if (stage.preset === 'heritage-fort-palace' || stage.preset === 'nature-valley') {
    if (!isSecondBeat) {
      // Epic low-angle establishing push showing both 3D character AND towering monument/mountains!
      camera.position.set(
        -1.35 + progress * 0.65 + breathX,
        1.52 + breathY,
        2.55 + vPullBack - progress * 0.55
      );
      camera.lookAt(0.0, 2.05, -5.8);
    } else {
      // Beat 2: Sweeping hero orbit closer to the guide & monument details
      camera.position.set(0.95 - (progress - 0.54) * 0.6, 1.48 + breathY, 1.45 + vPullBack * 0.6);
      camera.lookAt(-0.25, 1.75, -4.5);
    }
  } else {
    // Science reactor / Cricket stadium / Space / Studio stage
    if (!isSecondBeat) {
      camera.position.set(
        -1.1 + progress * 0.7 + breathX,
        1.58 + breathY,
        2.65 + vPullBack - progress * 0.4
      );
      camera.lookAt(0.15, 1.25, -2.4);
    } else {
      camera.position.set(0.85 + breathX, 1.44 + breathY, 1.55 + vPullBack * 0.55);
      camera.lookAt(-0.25, 1.32, -1.8);
    }
  }

  camera.updateProjectionMatrix();
}

export interface ThreeWorldCanvasProps {
  scene: KineScene;
  audioLevel: number;
  durationSec: number;
}

export const ThreeWorldCanvas: React.FC<ThreeWorldCanvasProps> = ({
  scene,
  audioLevel,
  durationSec,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isVertical = height > width;
  // Crisp 720p-equivalent internal 3D buffer (648x1152 vertical or 1152x648 horizontal) -> razor sharp & >240fps render speed!
  const renderW = isVertical ? 648 : 1152;
  const renderH = isVertical ? 1152 : 648;

  const stage = useMemo(() => inferThreeStage(scene), [scene]);
  const worldKey = useMemo(() => JSON.stringify({ stage, headline: scene.headline }), [stage, scene.headline]);
  const worldRef = useRef<{ key: string; world: BuiltWorld } | null>(null);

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

    if (!worldRef.current || worldRef.current.key !== worldKey) {
      if (worldRef.current) {
        worldRef.current.world.dispose();
      }
      worldRef.current = {
        key: worldKey,
        world: buildWorld(stage, scene, width / height),
      };
    }

    const { world } = worldRef.current;
    const t = frame / fps;

    // 1. Update every articulated 3D character's bones & walking displacement
    world.rigs.forEach((entry, idx) => {
      poseCharacter(entry.rig, entry.action, t, audioLevel, idx);
      entry.rig.root.position.set(
        entry.basePos.x,
        entry.basePos.y,
        entry.basePos.z + (entry.walkSpeedZ ? t * entry.walkSpeedZ : 0)
      );
      entry.rig.root.rotation.y = entry.baseRotY;
    });

    // 2. Update world physics & props (coffee steam, fluttering fort flag, reactor rods, turbine, cricket ball, weather)
    world.updateDynamicProps(t, audioLevel);

    // 3. Apply multi-angle 3D cinema camera
    world.camera.aspect = width / height;
    applyCinemaCamera(world.camera, stage, t, durationSec, isVertical);

    // 4. Render synchronously via singleton WebGLRenderer & blit onto scene's 2D <canvas> for 100% safe WebCodecs MP4 capture!
    const renderer = getSharedRenderer(renderW, renderH);
    const ctx = outCanvas.getContext('2d');
    if (renderer && ctx) {
      renderer.render(world.scene, world.camera);
      ctx.clearRect(0, 0, renderW, renderH);
      ctx.drawImage(renderer.domElement, 0, 0, renderW, renderH);
    }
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
