import * as THREE from 'three';
import type {
  ThreeCharAction,
  ThreeCharExpression,
  ThreeCharacter,
  ThreeHairStyle,
} from '@kine/shared';
import { getFabricTexture } from './proceduralTextures';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  jawMouth: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  propBat?: THREE.Group;
}

const DEFAULT_PALETTES = [
  {
    skinTone: '#E5B596',
    shirtColor: '#F5F5F4',
    pantsColor: '#3B5998',
    hairColor: '#2B1D12',
    hairStyle: 'textured-side' as ThreeHairStyle,
  },
  {
    skinTone: '#7B4B2A',
    shirtColor: '#EAB308',
    pantsColor: '#4A3728',
    hairColor: '#141210',
    hairStyle: 'short-crop' as ThreeHairStyle,
  },
  {
    skinTone: '#D9A17C',
    shirtColor: '#E04F33',
    pantsColor: '#2E4A7D',
    hairColor: '#23170E',
    hairStyle: 'bun' as ThreeHairStyle,
  },
];

function createOpenHand(skinMat: THREE.Material, side: -1 | 1): THREE.Group {
  const hand = new THREE.Group();

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.032), skinMat);
  palm.position.y = -0.04;
  palm.castShadow = true;
  hand.add(palm);

  // 4 distinct articulated-look fingers so waves & typing gestures read super clearly
  const fingerOffsets = [-0.024, -0.008, 0.008, 0.024];
  const fingerLens = [0.052, 0.062, 0.058, 0.045];
  fingerOffsets.forEach((ox, idx) => {
    const f = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0068, fingerLens[idx] * 0.65, 4, 8),
      skinMat
    );
    f.position.set(ox, -0.095 - fingerLens[idx] * 0.15, 0);
    f.rotation.z = ox * 1.4;
    f.castShadow = true;
    hand.add(f);
  });

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.032, 4, 8), skinMat);
  thumb.position.set(side * 0.044, -0.042, 0.01);
  thumb.rotation.z = side * 0.65;
  thumb.castShadow = true;
  hand.add(thumb);

  return hand;
}

function buildHairMesh(style: ThreeHairStyle, hairColor: string): THREE.Group {
  const g = new THREE.Group();
  if (style === 'bald') return g;

  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.72,
    metalness: 0.04,
  });

  if (style === 'cap') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.6 })
    );
    dome.position.y = 0.02;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.014, 18, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.6 })
    );
    visor.position.set(0, 0.025, 0.07);
    visor.rotation.x = 0.16;
    g.add(dome, visor);
    return g;
  }

  // Base cranial hair cap
  const baseCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.131, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  baseCap.position.set(0, 0.018, -0.012);
  baseCap.rotation.x = -0.22;
  baseCap.castShadow = true;
  g.add(baseCap);

  // Sideburn temples
  [-1, 1].forEach((s) => {
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.055, 4, 8), hairMat);
    sideLock.position.set(s * 0.112, -0.005, 0.005);
    sideLock.rotation.x = 0.2;
    g.add(sideLock);
  });

  if (style === 'textured-side') {
    // Sculpted layered Pixar/clay hair tufts (@eliotroom protagonist look)
    const tufts: Array<[number, number, number, number, number]> = [
      [0.0, 0.125, 0.06, 0.048, -0.35],
      [-0.045, 0.118, 0.055, 0.042, -0.25],
      [0.048, 0.115, 0.05, 0.042, -0.4],
      [0.0, 0.132, -0.01, 0.052, 0.1],
      [-0.065, 0.095, -0.02, 0.044, 0.2],
      [0.065, 0.095, -0.02, 0.044, -0.2],
    ];
    tufts.forEach(([x, y, z, r, rz]) => {
      const t = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      t.scale.set(1.25, 0.78, 1.45);
      t.position.set(x, y, z);
      t.rotation.z = rz;
      t.castShadow = true;
      g.add(t);
    });
  } else if (style === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), hairMat);
    bun.position.set(0, 0.095, -0.135);
    bun.castShadow = true;
    g.add(bun);
  }

  return g;
}

export function applyFacialExpression(rig: CharacterRig, expression: ThreeCharExpression = 'neutral') {
  let lAngle = 0;
  let rAngle = 0;
  let browY = 0.046;

  switch (expression) {
    case 'happy':
      lAngle = 0.12;
      rAngle = -0.12;
      browY = 0.052;
      break;
    case 'surprised':
      lAngle = 0.06;
      rAngle = -0.06;
      browY = 0.062;
      break;
    case 'awkward':
      lAngle = 0.22;
      rAngle = 0.14;
      browY = 0.05;
      break;
    case 'focused':
      lAngle = -0.16;
      rAngle = 0.16;
      browY = 0.041;
      break;
    case 'curious':
      lAngle = 0.18;
      rAngle = -0.05;
      browY = 0.051;
      break;
    case 'neutral':
    default:
      break;
  }

  rig.leftBrow.rotation.z = lAngle;
  rig.rightBrow.rotation.z = rAngle;
  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
}

export function buildArticulatedCharacter(
  spec: ThreeCharacter,
  index = 0,
  options?: { knitSweater?: boolean; withCricketBat?: boolean }
): CharacterRig {
  const pal = DEFAULT_PALETTES[index % DEFAULT_PALETTES.length];
  const skinHex = spec.skinTone || pal.skinTone;
  const shirtHex = spec.shirtColor || pal.shirtColor;
  const pantsHex = spec.pantsColor || pal.pantsColor;
  const hairHex = spec.hairColor || pal.hairColor;
  const hairStyle = spec.hairStyle || pal.hairStyle;

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.54,
    metalness: 0.02,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtHex,
    roughness: 0.68,
    metalness: 0.03,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    map: getFabricTexture(pantsHex, 'denim'),
    roughness: 0.76,
    metalness: 0.03,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#18181B',
    roughness: 0.42,
    metalness: 0.08,
  });

  const root = new THREE.Group();

  // HIPS (pelvis pivot at ~0.92m above ground)
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.15, 18), pantsMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  // Belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.149, 0.149, 0.035, 18),
    new THREE.MeshStandardMaterial({ color: '#27201C', roughness: 0.48 })
  );
  belt.position.y = 0.068;
  hips.add(belt);

  // TORSO / CHEST
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.158, 0.27, 8, 18), shirtMat);
  chestMesh.scale.set(1.08, 1, 0.74);
  chestMesh.position.y = 0.23;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.016, 8, 18), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.43, 0.008);
  torso.add(collar);

  // NECK & HEAD
  const neck = new THREE.Group();
  neck.position.set(0, 0.44, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 14), skinMat);
  neckMesh.position.y = 0.04;
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.155;
  neck.add(head);

  // Sculpted Pixar/Clay head + jawline
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.124, 24, 20), skinMat);
  cranium.scale.set(0.94, 1.08, 0.98);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 14), skinMat);
  jaw.scale.set(0.92, 0.95, 0.95);
  jaw.position.set(0, -0.048, 0.022);
  jaw.castShadow = true;
  head.add(jaw);

  // Distinct sculpted 3D Nose bridge (looks super expressive in side profile & 3/4 angles!)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 10), skinMat);
  nose.position.set(0, -0.004, 0.128);
  nose.rotation.x = Math.PI * 0.42;
  nose.castShadow = true;
  head.add(nose);

  // Ears
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), skinMat);
    ear.scale.set(0.45, 0.95, 0.7);
    ear.position.set(s * 0.116, -0.008, -0.005);
    head.add(ear);
  });

  // Warm stylized Pixar / Memoji eyes (glossy dark iris + crisp white specular catchlight — never bug-eyed!)
  const irisMat = new THREE.MeshStandardMaterial({
    color: '#1C1917',
    roughness: 0.12,
    metalness: 0.08,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const browMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.65 });

  const makeEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.042, 0.018, 0.111);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 14, 12), irisMat);
    iris.scale.set(0.95, 1.15, 0.55);
    eyeGroup.add(iris);

    // Specular catchlight dot (gives instant Pixar life & warmth!)
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), catchlightMat);
    catchlight.position.set(0.0045, 0.0055, 0.0075);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    lid.scale.set(1.05, 0.12, 0.65);
    lid.position.y = 0.005;
    eyeGroup.add(lid);

    head.add(eyeGroup);
    return lid;
  };

  const leftEyelid = makeEye(-1);
  const rightEyelid = makeEye(1);

  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.014), browMat);
  leftBrow.position.set(-0.045, 0.046, 0.116);
  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.014), browMat);
  rightBrow.position.set(0.045, 0.046, 0.116);
  head.add(leftBrow, rightBrow);

  // Mouth (scales subtly when character speaks!)
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#7F3D34', roughness: 0.6 });
  const jawMouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.026, 4, 8), mouthMat);
  jawMouth.rotation.z = Math.PI / 2;
  jawMouth.position.set(0, -0.056, 0.112);
  head.add(jawMouth);

  // Hair
  head.add(buildHairMesh(hairStyle, hairHex));

  // ARMS (Seamless tucked shoulders so limbs connect naturally to torso!)
  const longSleeve = Boolean(options?.knitSweater);
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.178, 0.37, 0);
    torso.add(shoulder);

    // Short tee sleeve or upper sweater sleeve
    const sleeveLen = longSleeve ? 0.23 : 0.12;
    const sleeveMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, sleeveLen, 6, 12),
      shirtMat
    );
    sleeveMesh.position.y = -sleeveLen * 0.55;
    sleeveMesh.castShadow = true;
    shoulder.add(sleeveMesh);

    if (!longSleeve) {
      const upperArmSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.13, 6, 12), skinMat);
      upperArmSkin.position.y = -0.16;
      upperArmSkin.castShadow = true;
      shoulder.add(upperArmSkin);
    }

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearmMat = longSleeve ? shirtMat : skinMat;
    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(longSleeve ? 0.043 : 0.035, 0.2, 6, 12),
      forearmMat
    );
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    if (longSleeve) {
      // Ribbed sweater cuff (@eliotroom detail!)
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.042, 14), shirtMat);
      cuff.position.y = -0.225;
      elbow.add(cuff);
    }

    const hand = createOpenHand(skinMat, side);
    hand.position.y = -0.245;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Optional 3D wooden cricket bat attached to right hand
  let propBat: THREE.Group | undefined;
  if (options?.withCricketBat) {
    propBat = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.26, 10),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.6 })
    );
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.56, 0.038),
      new THREE.MeshStandardMaterial({ color: '#DEB887', roughness: 0.45 })
    );
    blade.position.y = -0.38;
    blade.castShadow = true;
    propBat.add(handle, blade);
    propBat.position.set(0, -0.08, 0.04);
    propBat.rotation.x = Math.PI * 0.35;
    rightArm.hand.add(propBat);
  }

  // LEGS (Thigh -> Knee -> Calf + White Cuffed Hem + Dark Shoe)
  const buildLeg = (side: -1 | 1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.088, -0.03, 0);
    hips.add(hipJoint);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.33, 6, 14), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.y = -0.42;
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.33, 6, 14), pantsMat);
    calf.position.y = -0.2;
    calf.castShadow = true;
    calf.receiveShadow = true;
    kneeJoint.add(calf);

    // Rolled denim cuff (@animate.cloud signature detail!)
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.035, 14),
      new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.7 })
    );
    cuff.position.y = -0.38;
    kneeJoint.add(cuff);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.21), shoeMat);
    shoe.position.set(0, -0.435, 0.042);
    shoe.castShadow = true;
    kneeJoint.add(shoe);

    return { hipJoint, kneeJoint };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const rig: CharacterRig = {
    root,
    hips,
    torso,
    neck,
    head,
    jawMouth,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.hand,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.hand,
    leftHip: leftLeg.hipJoint,
    leftKnee: leftLeg.kneeJoint,
    rightHip: rightLeg.hipJoint,
    rightKnee: rightLeg.kneeJoint,
    propBat,
  };

  applyFacialExpression(rig, spec.expression || 'neutral');
  return rig;
}

/** Deterministic 60fps skeletal pose solver driven purely by scene time `t` (seconds) and `audioLevel` */
export function poseCharacter(
  rig: CharacterRig,
  action: ThreeCharAction,
  t: number,
  audioLevel: number,
  charIndex = 0
) {
  const phase = charIndex * 1.35;

  // Reset joint rotations cleanly every frame (100% deterministic for Remotion frame scrubbing!)
  rig.hips.position.y = 0.92;
  rig.hips.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, -0.1);
  rig.leftElbow.rotation.set(0, 0, 0);
  rig.leftHand.rotation.set(0, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, 0.1);
  rig.rightElbow.rotation.set(0, 0, 0);
  rig.rightHand.rotation.set(0, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);

  // Natural periodic eye blink (~140ms blink every 3.4s)
  const blinkCycle = (t + charIndex * 1.1) % 3.4;
  const blinkAmount = blinkCycle > 3.22 ? Math.sin(((blinkCycle - 3.22) / 0.18) * Math.PI) : 0;
  const lidScaleY = 0.15 + blinkAmount * 0.95;
  rig.leftEyelid.scale.y = lidScaleY;
  rig.rightEyelid.scale.y = lidScaleY;

  // Audio-reactive speech mouth motion on primary speaker (charIndex === 0)
  const speakOpen = charIndex === 0 ? Math.max(0.25, audioLevel * 1.75) : 0.25;
  rig.jawMouth.scale.set(1 + speakOpen * 0.45, 1, 1);

  switch (action) {
    case 'walk': {
      const w = t * 4.4 + phase;
      const stride = Math.sin(w);
      const liftL = Math.max(0, -Math.cos(w));
      const liftR = Math.max(0, Math.cos(w));

      rig.hips.position.y = 0.91 + Math.abs(Math.cos(w)) * 0.032;
      rig.hips.rotation.y = stride * 0.09;
      rig.torso.rotation.y = -stride * 0.08;
      rig.torso.rotation.x = 0.04;

      rig.leftHip.rotation.x = stride * 0.52;
      rig.leftKnee.rotation.x = liftL * 0.68;
      rig.rightHip.rotation.x = -stride * 0.52;
      rig.rightKnee.rotation.x = liftR * 0.68;

      rig.leftShoulder.rotation.x = -stride * 0.42;
      rig.leftElbow.rotation.x = -0.22 - Math.max(0, stride) * 0.25;
      rig.rightShoulder.rotation.x = stride * 0.42;
      rig.rightElbow.rotation.x = -0.22 - Math.max(0, -stride) * 0.25;

      rig.head.rotation.y = Math.sin(t * 1.4 + phase) * 0.12;
      break;
    }

    case 'wave': {
      // Anatomically correct outward raised wave (+Z on right shoulder swings +X arm OUTWARD & UP!)
      const waveOsc = Math.sin(t * 8.2 + phase);
      rig.hips.position.y = 0.92 + Math.sin(t * 2.2) * 0.01;
      rig.torso.rotation.z = -0.03;
      rig.torso.rotation.y = -0.08 + Math.sin(t * 1.6) * 0.05;

      // Left arm relaxed naturally outward at side
      rig.leftShoulder.rotation.z = -0.12;
      rig.leftShoulder.rotation.x = 0.05;
      rig.leftElbow.rotation.x = -0.16;

      // Right arm raised cleanly OUTWARD to the right (+Z) and slightly forward (-X), never clipping head!
      rig.rightShoulder.rotation.z = 2.28 + waveOsc * 0.1;
      rig.rightShoulder.rotation.x = -0.15;
      rig.rightElbow.rotation.z = 0.38 + waveOsc * 0.3;
      rig.rightHand.rotation.z = waveOsc * 0.22;

      rig.head.rotation.z = 0.04 + waveOsc * 0.02;
      rig.head.rotation.y = 0.06 + Math.sin(t * 1.8) * 0.08;
      break;
    }

    case 'type-at-desk': {
      // Iconic @eliotroom seated side-profile desk typing pose!
      rig.hips.position.y = 0.56;
      rig.torso.rotation.x = 0.16 + Math.sin(t * 1.9) * 0.02;

      // Seated 90-degree legs
      rig.leftHip.rotation.x = -1.48;
      rig.leftKnee.rotation.x = 1.48;
      rig.rightHip.rotation.x = -1.48;
      rig.rightKnee.rotation.x = 1.48;

      // Arms reaching forward onto mechanical keyboard with rapid alternating keystrokes
      const typeL = Math.sin(t * 16.0);
      const typeR = Math.cos(t * 17.5);
      rig.leftShoulder.rotation.x = -0.78 + typeL * 0.04;
      rig.leftShoulder.rotation.z = 0.14;
      rig.leftElbow.rotation.x = -0.82 + typeL * 0.09;
      rig.leftHand.rotation.x = 0.38 + typeL * 0.12;

      rig.rightShoulder.rotation.x = -0.78 + typeR * 0.04;
      rig.rightShoulder.rotation.z = -0.14;
      rig.rightElbow.rotation.x = -0.82 + typeR * 0.09;
      rig.rightHand.rotation.x = 0.38 + typeR * 0.12;

      // Focused gaze flickering slightly across the monitor lines
      rig.head.rotation.x = -0.06 + Math.sin(t * 2.4) * 0.04;
      rig.head.rotation.y = Math.sin(t * 1.7) * 0.07;
      break;
    }

    case 'point-at-landmark': {
      // Turning smoothly toward the 3D monument/fort/diagram & gesturing upward toward it
      const g = Math.sin(t * 2.8 + phase);
      rig.torso.rotation.y = 0.28 + Math.sin(t * 1.2) * 0.08;
      rig.rightShoulder.rotation.x = -1.18 + g * 0.08;
      rig.rightShoulder.rotation.z = -0.35;
      rig.rightElbow.rotation.x = -0.35 + g * 0.08;
      rig.leftShoulder.rotation.z = 0.14;
      rig.leftElbow.rotation.x = -0.32;

      // Head alternates looking up at the landmark and back toward the camera!
      const lookCam = Math.sin(t * 1.6);
      rig.head.rotation.y = lookCam > 0 ? -0.22 : 0.25;
      rig.head.rotation.x = lookCam > 0 ? -0.04 : -0.18;
      break;
    }

    case 'celebrate': {
      // Both arms raised wide in a natural V-shape (+Z for right arm, -Z for left arm!)
      const bounce = Math.abs(Math.sin(t * 5.0 + phase));
      rig.hips.position.y = 0.92 + bounce * 0.06;
      rig.leftShoulder.rotation.z = -2.38 + bounce * 0.14;
      rig.rightShoulder.rotation.z = 2.38 - bounce * 0.14;
      rig.leftElbow.rotation.z = -0.22;
      rig.rightElbow.rotation.z = 0.22;
      rig.head.rotation.x = -0.1;
      break;
    }

    case 'bat-swing': {
      // Smooth repeating lofted cover-drive cricket swing!
      const cycle = (t % 3.2) / 3.2;
      const swing =
        cycle < 0.35
          ? -0.45 - (cycle / 0.35) * 0.4 // Backlift
          : cycle < 0.58
            ? -0.85 + ((cycle - 0.35) / 0.23) * 2.25 // High-velocity downswing & lofted follow-through!
            : 1.4 - ((cycle - 0.58) / 0.42) * 0.35; // Hold pose
      rig.hips.position.y = 0.88;
      rig.leftKnee.rotation.x = 0.22;
      rig.rightKnee.rotation.x = 0.18;
      rig.torso.rotation.y = swing * 0.38;
      rig.torso.rotation.x = 0.14;
      rig.rightShoulder.rotation.x = -0.75 - swing * 0.72;
      rig.rightShoulder.rotation.z = -0.22;
      rig.rightElbow.rotation.x = -0.55;
      rig.leftShoulder.rotation.x = -0.7 - swing * 0.65;
      rig.leftShoulder.rotation.z = -0.35;
      rig.leftElbow.rotation.x = -0.45;
      rig.head.rotation.y = Math.max(0, swing * 0.28);
      rig.head.rotation.x = -Math.max(0, swing * 0.18);
      break;
    }

    case 'look-around': {
      const pan = Math.sin(t * 1.6 + phase);
      rig.torso.rotation.y = pan * 0.22;
      rig.head.rotation.y = pan * 0.42;
      rig.head.rotation.x = Math.cos(t * 2.1) * 0.06;
      rig.leftElbow.rotation.x = -0.25;
      rig.rightElbow.rotation.x = -0.25;
      break;
    }

    case 'explain-gesture':
    default: {
      // Expressive conversational presenter synced to audio loudness
      const emph = 0.5 + audioLevel * 0.85;
      const g1 = Math.sin(t * 3.6 + phase) * emph;
      const g2 = Math.cos(t * 2.9 + phase) * emph;

      rig.hips.position.y = 0.92 + Math.sin(t * 2.0) * 0.008;
      rig.torso.rotation.y = Math.sin(t * 1.3 + phase) * 0.1;

      rig.leftShoulder.rotation.x = -0.42 + g1 * 0.16;
      rig.leftShoulder.rotation.z = -0.16 - Math.abs(g2) * 0.1;
      rig.leftElbow.rotation.x = -0.78 + g2 * 0.2;
      rig.leftHand.rotation.z = -0.18;

      rig.rightShoulder.rotation.x = -0.48 - g2 * 0.18;
      rig.rightShoulder.rotation.z = 0.16 + Math.abs(g1) * 0.12;
      rig.rightElbow.rotation.x = -0.82 - g1 * 0.22;
      rig.rightHand.rotation.z = 0.18;

      rig.head.rotation.y = Math.sin(t * 1.8 + phase) * 0.11;
      rig.head.rotation.x = -audioLevel * 0.09 + Math.sin(t * 4.2) * 0.03;
      break;
    }
  }
}
