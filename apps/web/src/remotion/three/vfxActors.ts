import * as THREE from 'three';
import type { VfxActor, VfxEmitterKind } from '@kine/shared';
import { buildArticulatedCharacter, poseCharacter } from './characterRig';
import { getStoneMasonryTexture, getWoodTexture } from './proceduralTextures';

export interface BuiltActorEntry {
  group: THREE.Group;
  spec: VfxActor;
  basePos: THREE.Vector3;
  baseScale: number;
  labelAnchorOffsetY: number;
  update: (t: number, audioLevel: number) => void;
}

/** Creates a biconcave discoid geometry for authentic 3D Red Blood Cells */
function createBiconcaveDiscGeometry(radius = 0.22): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 (center) -> 1 (rim)
    const r = u * radius;
    // Biconcave profile: thin dimple in center, plump torus-like rim
    const rim = Math.sqrt(Math.max(0, 1 - u * u));
    const dimple = 0.35 + 0.85 * Math.pow(u, 1.8);
    const halfH = radius * 0.34 * rim * dimple;
    pts.push(new THREE.Vector2(r, halfH));
  }
  for (let i = steps; i >= 0; i--) {
    pts.push(new THREE.Vector2(pts[i].x, -pts[i].y));
  }
  return new THREE.LatheGeometry(pts, 24);
}

/** Builds one high-craft PBR / Physical 3D Actor with custom 60fps procedural animation */
export function buildVfxActor(spec: VfxActor, index: number): BuiltActorEntry {
  const group = new THREE.Group();
  const defaultPositions: Array<[number, number, number]> = [
    [0, 1.35, -1.8],
    [-1.65, 1.55, -2.4],
    [1.65, 1.45, -2.3],
    [0, 2.55, -3.2],
    [-1.2, 0.75, -1.4],
    [1.2, 0.85, -1.5],
  ];
  const posArr = spec.position || defaultPositions[index % defaultPositions.length];
  const basePos = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
  const baseScale = spec.scale ?? 1;
  group.position.copy(basePos);
  group.scale.setScalar(baseScale);

  const speed = spec.speed ?? 1;
  let labelAnchorOffsetY = 0.95;
  const customUpdaters: Array<(t: number, audioLevel: number) => void> = [];

  switch (spec.kind) {
    case 'sun-star': {
      labelAnchorOffsetY = 1.15;
      const coreColor = spec.color || '#FBBF24';
      const emColor = spec.emissiveColor || '#F97316';
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.78, 4),
        new THREE.MeshStandardMaterial({
          color: '#FFFBEB',
          emissive: coreColor,
          emissiveIntensity: 2.2,
          roughness: 0.2,
        })
      );
      const corona1 = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.94, 3),
        new THREE.MeshBasicMaterial({
          color: emColor,
          transparent: true,
          opacity: 0.34,
          wireframe: false,
        })
      );
      const corona2 = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.14, 2),
        new THREE.MeshBasicMaterial({
          color: '#FDE047',
          transparent: true,
          opacity: 0.16,
        })
      );
      const sunLight = new THREE.PointLight(coreColor, 5.5, 18);
      group.add(core, corona1, corona2, sunLight);
      customUpdaters.push((t, audio) => {
        const pulse = 1 + Math.sin(t * 3.2 * speed) * 0.05 + audio * 0.06;
        corona1.scale.setScalar(pulse);
        corona2.scale.setScalar(pulse * 1.06);
        corona1.rotation.y = t * 0.4;
        corona2.rotation.x = -t * 0.3;
      });
      break;
    }

    case 'volumetric-cloud': {
      labelAnchorOffsetY = 0.85;
      const col = spec.color || '#F1F5F9';
      const cloudMat = new THREE.MeshPhysicalMaterial({
        color: col,
        roughness: 0.75,
        metalness: 0.0,
        sheen: 0.6,
        sheenColor: new THREE.Color('#E0F2FE'),
      });
      const puffs: Array<[number, number, number, number]> = [
        [0, 0, 0, 0.72],
        [-0.62, -0.1, 0.15, 0.56],
        [0.64, -0.08, -0.1, 0.58],
        [-0.28, 0.34, -0.12, 0.52],
        [0.32, 0.3, 0.18, 0.5],
        [1.05, -0.18, 0.05, 0.42],
        [-1.02, -0.16, -0.05, 0.44],
      ];
      const meshes = puffs.map(([x, y, z, r]) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), cloudMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        group.add(m);
        return { m, baseY: y, r };
      });
      customUpdaters.push((t) => {
        meshes.forEach((item, idx) => {
          item.m.position.y = item.baseY + Math.sin(t * 1.4 + idx) * 0.045;
        });
      });
      break;
    }

    case 'h2o-molecule':
    case 'molecule-cluster': {
      labelAnchorOffsetY = 0.9;
      const oxyMat = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#EF4444',
        emissive: spec.emissiveColor || '#991B1B',
        emissiveIntensity: 0.45,
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      });
      const hydMat = new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        emissive: '#38BDF8',
        emissiveIntensity: 0.35,
        roughness: 0.15,
        clearcoat: 1.0,
      });
      const bondMat = new THREE.MeshStandardMaterial({
        color: '#94A3B8',
        metalness: 0.75,
        roughness: 0.2,
      });

      const count = spec.kind === 'molecule-cluster' ? 5 : 3;
      const subMols: THREE.Group[] = [];
      for (let m = 0; m < count; m++) {
        const mg = new THREE.Group();
        const ox = m === 0 ? 0 : Math.cos((m / (count - 1)) * Math.PI * 2) * 0.88;
        const oy = m === 0 ? 0 : Math.sin((m / (count - 1)) * Math.PI * 2) * 0.56;
        const oz = m === 0 ? 0 : ((m % 2) - 0.5) * 0.55;
        mg.position.set(ox, oy, oz);
        mg.scale.setScalar(m === 0 ? 1 : 0.72);

        const oxygen = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), oxyMat);
        mg.add(oxygen);

        // 104.5-degree H2O bond angle!
        [-0.91, 0.91].forEach((ang) => {
          const hx = Math.sin(ang) * 0.44;
          const hy = Math.cos(ang) * 0.44;
          const hyd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), hydMat);
          hyd.position.set(hx, hy, 0);
          const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 12), bondMat);
          bond.position.set(hx * 0.5, hy * 0.5, 0);
          bond.rotation.z = -ang;
          mg.add(hyd, bond);
        });
        group.add(mg);
        subMols.push(mg);
      }

      customUpdaters.push((t) => {
        subMols.forEach((mg, idx) => {
          // Thermal kinetic vibration & rising buoyancy!
          mg.rotation.x = t * (1.2 + idx * 0.3) * speed;
          mg.rotation.y = t * (1.5 - idx * 0.2) * speed;
          if (spec.anim === 'rise') {
            const cycle = ((t * 0.42 * speed + idx * 0.21) % 1);
            mg.position.y = -0.6 + cycle * 2.2;
          } else {
            mg.position.y += Math.sin(t * 5.5 + idx * 1.7) * 0.004;
          }
        });
      });
      break;
    }

    case 'atom-bohr': {
      labelAnchorOffsetY = 1.1;
      const nucGroup = new THREE.Group();
      const pMat = new THREE.MeshPhysicalMaterial({
        color: '#F97316',
        emissive: '#EA580C',
        emissiveIntensity: 1.1,
        clearcoat: 1,
        roughness: 0.18,
      });
      const nMat = new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.85,
        clearcoat: 1,
        roughness: 0.18,
      });
      for (let i = 0; i < 10; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 10);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), i % 2 === 0 ? pMat : nMat);
        s.position.setFromSphericalCoords(0.18, phi, theta);
        nucGroup.add(s);
      }
      group.add(nucGroup);

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.45,
      });
      const elecMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: '#38BDF8',
        emissiveIntensity: 2.4,
      });
      const electrons: Array<{ mesh: THREE.Mesh; ringGroup: THREE.Group; phase: number }> = [];

      [0, Math.PI / 3, -Math.PI / 3].forEach((tilt, idx) => {
        const rg = new THREE.Group();
        rg.rotation.z = tilt;
        rg.rotation.x = 0.45 + idx * 0.35;
        const torus = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 10, 64), ringMat);
        rg.add(torus);
        const el = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), elecMat);
        rg.add(el);
        group.add(rg);
        electrons.push({ mesh: el, ringGroup: rg, phase: idx * 2.1 });
      });

      customUpdaters.push((t) => {
        nucGroup.rotation.y = t * 1.2;
        electrons.forEach((e, idx) => {
          const a = t * (3.8 + idx * 0.5) * speed + e.phase;
          e.mesh.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
        });
      });
      break;
    }

    case 'organic-cell': {
      labelAnchorOffsetY = 1.05;
      const cellColor = spec.color || '#F472B6';
      const nucColor = spec.emissiveColor || '#FBBF24';

      // Glowing inner nucleus
      const nucleus = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.34, 4),
        new THREE.MeshStandardMaterial({
          color: nucColor,
          emissive: nucColor,
          emissiveIntensity: 1.45,
          roughness: 0.25,
        })
      );
      group.add(nucleus);

      // Floating internal mitochondria/organelles
      const orgMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.9,
      });
      for (let i = 0; i < 8; i++) {
        const org = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.08, 6, 10), orgMat);
        const ang = (i / 8) * Math.PI * 2;
        org.position.set(Math.cos(ang) * 0.55, Math.sin(ang * 2) * 0.25, Math.sin(ang) * 0.55);
        org.rotation.set(ang, ang * 0.5, 0);
        group.add(org);
      }

      // Translucent Fresnel Physical Cell Membrane!
      const membrane = new THREE.Mesh(
        new THREE.SphereGeometry(0.86, 36, 28),
        new THREE.MeshPhysicalMaterial({
          color: cellColor,
          emissive: cellColor,
          emissiveIntensity: 0.22,
          roughness: 0.12,
          metalness: 0.02,
          transmission: 0.68,
          thickness: 0.8,
          transparent: true,
          opacity: 0.62,
          clearcoat: 1.0,
          ior: 1.38,
        })
      );
      group.add(membrane);

      customUpdaters.push((t, audio) => {
        const breathe = 1 + Math.sin(t * 2.4 * speed) * 0.045 + audio * 0.04;
        membrane.scale.set(breathe, 1 / Math.sqrt(breathe), breathe);
        nucleus.scale.setScalar(1 + Math.sin(t * 3.8) * 0.06);
        group.rotation.y = t * 0.35;
      });
      break;
    }

    case 'cell-mitosis': {
      // REAL-TIME 60FPS EMBRYOGENESIS / ZYGOTE MITOSIS: 1 -> 2 -> 4 -> 8 -> 16 dividing 3D translucent blastomeres!
      labelAnchorOffsetY = 1.15;
      const col = spec.color || '#38BDF8';
      const nucCol = spec.emissiveColor || '#F472B6';

      const memMat = new THREE.MeshPhysicalMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        transmission: 0.62,
        transparent: true,
        opacity: 0.68,
        clearcoat: 1,
      });
      const nucMat = new THREE.MeshStandardMaterial({
        color: nucCol,
        emissive: nucCol,
        emissiveIntensity: 1.4,
      });

      // 8 blastomere cell units that smoothly separate from center as t progresses!
      const offsets: Array<[number, number, number]> = [
        [-1, -1, -1],
        [1, -1, -1],
        [-1, 1, -1],
        [1, 1, -1],
        [-1, -1, 1],
        [1, -1, 1],
        [-1, 1, 1],
        [1, 1, 1],
      ];
      const cells = offsets.map(([ox, oy, oz]) => {
        const cg = new THREE.Group();
        const mem = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), memMat);
        const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), nucMat);
        cg.add(mem, nuc);
        group.add(cg);
        return { cg, dir: new THREE.Vector3(ox, oy, oz).normalize() };
      });

      customUpdaters.push((t) => {
        // Stage 1 (0..1.6s): 1->2 cleavage along X; Stage 2 (1.6..3.2s): 2->4 along Y; Stage 3 (3.2s+): 4->8 morula cluster!
        const sX = Math.min(1, Math.max(0, t * 0.65));
        const sY = Math.min(1, Math.max(0, (t - 1.3) * 0.65));
        const sZ = Math.min(1, Math.max(0, (t - 2.6) * 0.65));
        const cellShrink = 1 - 0.28 * ((sX + sY + sZ) / 3);

        cells.forEach(({ cg, dir }, idx) => {
          cg.position.set(
            dir.x * 0.34 * sX,
            dir.y * 0.34 * sY,
            dir.z * 0.34 * sZ
          );
          const pulse = 1 + Math.sin(t * 3.5 + idx) * 0.04;
          cg.scale.setScalar(cellShrink * pulse);
        });
        group.rotation.y = t * 0.45;
        group.rotation.x = Math.sin(t * 0.3) * 0.2;
      });
      break;
    }

    case 'micro-swimmers': {
      // 12 animated microscopic flagellated swimmers with sinusoidal whipping tails!
      labelAnchorOffsetY = 0.85;
      const headMat = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#E0F2FE',
        emissive: '#38BDF8',
        emissiveIntensity: 0.9,
        clearcoat: 1,
        roughness: 0.15,
      });
      const tailMat = new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.75,
      });

      const swimmers: Array<{
        wrap: THREE.Group;
        tailSegs: THREE.Mesh[];
        angle: number;
        radius: number;
        yOff: number;
      }> = [];

      for (let i = 0; i < 12; i++) {
        const wrap = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), headMat);
        head.scale.set(0.8, 0.8, 1.35);
        wrap.add(head);

        const tailSegs: THREE.Mesh[] = [];
        for (let s = 0; s < 7; s++) {
          const seg = new THREE.Mesh(
            new THREE.SphereGeometry(0.028 * (1 - s * 0.1), 8, 8),
            tailMat
          );
          seg.position.z = -0.09 - s * 0.055;
          wrap.add(seg);
          tailSegs.push(seg);
        }
        const angle = (i / 12) * Math.PI * 2;
        const radius = 1.45 + (i % 3) * 0.38;
        const yOff = ((i % 5) - 2) * 0.28;
        group.add(wrap);
        swimmers.push({ wrap, tailSegs, angle, radius, yOff });
      }

      customUpdaters.push((t) => {
        swimmers.forEach((sw, idx) => {
          const dist = Math.max(0.88, sw.radius - ((t * 0.32 + idx * 0.12) % 1.1));
          const x = Math.cos(sw.angle + t * 0.15) * dist;
          const z = Math.sin(sw.angle + t * 0.15) * dist;
          sw.wrap.position.set(x, sw.yOff + Math.sin(t * 2 + idx) * 0.08, z);
          sw.wrap.lookAt(group.position.x, group.position.y, group.position.z);

          sw.tailSegs.forEach((seg, sIdx) => {
            seg.position.x = Math.sin(t * 15 - sIdx * 0.85 + idx) * 0.045 * (1 + sIdx * 0.15);
          });
        });
      });
      break;
    }

    case 'dna-helix': {
      labelAnchorOffsetY = 1.35;
      const matA = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 1.1,
        clearcoat: 1,
      });
      const matB = new THREE.MeshPhysicalMaterial({
        color: spec.emissiveColor || '#A855F7',
        emissive: '#7E22CE',
        emissiveIntensity: 1.1,
        clearcoat: 1,
      });
      const rungMat = new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#CA8A04',
        emissiveIntensity: 0.75,
      });

      for (let i = 0; i < 24; i++) {
        const y = -1.15 + i * 0.1;
        const ang = i * 0.46;
        const r = 0.46;
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), matA);
        s1.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), matB);
        s2.position.set(-Math.cos(ang) * r, y, -Math.sin(ang) * r);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, r * 2, 10), rungMat);
        bar.position.y = y;
        bar.rotation.z = Math.PI / 2;
        bar.rotation.y = -ang;
        group.add(s1, s2, bar);
      }
      customUpdaters.push((t) => {
        group.rotation.y = t * 0.9 * speed;
      });
      break;
    }

    case 'brain-3d': {
      labelAnchorOffsetY = 0.95;
      const brainMat = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#F472B6',
        emissive: spec.emissiveColor || '#D97706',
        emissiveIntensity: 0.55,
        roughness: 0.32,
        clearcoat: 0.85,
      });
      // Dual cortical hemispheres sculpted from clustered gyri lobes
      [-0.28, 0.28].forEach((sideX) => {
        const hemi = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 3), brainMat);
        hemi.scale.set(0.68, 0.88, 1.16);
        hemi.position.x = sideX;
        group.add(hemi);
      });
      // Flashing golden neural synapse nodes on cortex
      const sparkMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#F59E0B',
        emissiveIntensity: 2.5,
      });
      const sparks: THREE.Mesh[] = [];
      for (let i = 0; i < 16; i++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), sparkMat.clone());
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        sp.position.setFromSphericalCoords(0.58, phi, theta);
        sp.position.z *= 1.15;
        group.add(sp);
        sparks.push(sp);
      }
      customUpdaters.push((t) => {
        group.rotation.y = Math.sin(t * 0.55) * 0.55;
        sparks.forEach((sp, idx) => {
          const flash = Math.pow(Math.max(0, Math.sin(t * 5.5 + idx * 1.3)), 4);
          sp.scale.setScalar(0.6 + flash * 1.3);
        });
      });
      break;
    }

    case 'heart-lungs-3d': {
      labelAnchorOffsetY = 1.05;
      const lungMat = new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.42,
        transmission: 0.55,
        transparent: true,
        opacity: 0.58,
        clearcoat: 1,
      });
      const lungs: THREE.Mesh[] = [];
      [-0.64, 0.64].forEach((lx) => {
        const lung = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.62, 12, 20), lungMat);
        lung.position.set(lx, 0.04, -0.1);
        group.add(lung);
        lungs.push(lung);
      });

      const heartGroup = new THREE.Group();
      const heartMat = new THREE.MeshPhysicalMaterial({
        color: '#EF4444',
        emissive: '#DC2626',
        emissiveIntensity: 0.95,
        roughness: 0.18,
        clearcoat: 1,
      });
      const ventricle = new THREE.Mesh(new THREE.SphereGeometry(0.38, 26, 22), heartMat);
      ventricle.scale.set(0.92, 1.2, 0.88);
      const aorta = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.075, 12, 24, Math.PI),
        heartMat
      );
      aorta.position.set(0.04, 0.36, 0);
      heartGroup.add(ventricle, aorta);
      heartGroup.position.set(0.05, 0, 0.18);
      group.add(heartGroup);

      customUpdaters.push((t) => {
        // Authentic lub-dub cardiac double beat!
        const phase = (t * 1.25) % 1;
        const lub = Math.exp(-Math.pow((phase - 0.15) * 14, 2));
        const dub = Math.exp(-Math.pow((phase - 0.34) * 16, 2)) * 0.7;
        const beat = 1 + (lub + dub) * 0.16;
        heartGroup.scale.setScalar(beat);

        const breath = 1 + Math.sin(t * 1.6) * 0.07;
        lungs.forEach((l) => l.scale.set(breath, breath, breath));
        group.rotation.y = Math.sin(t * 0.45) * 0.32;
      });
      break;
    }

    case 'skeleton-3d': {
      labelAnchorOffsetY = 1.2;
      const boneMat = new THREE.MeshPhysicalMaterial({
        color: '#FEF3C7',
        emissive: '#D97706',
        emissiveIntensity: 0.2,
        roughness: 0.28,
        clearcoat: 0.7,
      });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), boneMat);
      skull.scale.set(0.9, 1.08, 0.96);
      skull.position.y = 0.85;
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.24), boneMat);
      jaw.position.set(0, 0.65, 0.05);
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.45, 14), boneMat);
      spine.position.y = -0.02;
      group.add(skull, jaw, spine);

      for (let r = 0; r < 7; r++) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.4 - r * 0.026, 0.028, 10, 28, Math.PI * 1.6),
          boneMat
        );
        rib.rotation.x = Math.PI / 2;
        rib.rotation.z = -Math.PI * 0.3;
        rib.position.y = 0.44 - r * 0.13;
        group.add(rib);
      }
      const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 24), boneMat);
      pelvis.rotation.x = Math.PI * 0.45;
      pelvis.position.y = -0.68;
      group.add(pelvis);

      customUpdaters.push((t) => {
        group.rotation.y = t * 0.55;
      });
      break;
    }

    case 'stomach-digestive-3d': {
      labelAnchorOffsetY = 1.0;
      const gutMat = new THREE.MeshPhysicalMaterial({
        color: '#FB7185',
        emissive: '#E11D48',
        emissiveIntensity: 0.45,
        transmission: 0.52,
        transparent: true,
        opacity: 0.68,
        clearcoat: 1,
      });
      const stomach = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.48, 14, 22), gutMat);
      stomach.rotation.z = 0.52;
      stomach.position.y = 0.34;
      group.add(stomach);

      for (let c = 0; c < 4; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 12, 28), gutMat);
        coil.rotation.x = Math.PI * 0.42;
        coil.position.y = -0.15 - c * 0.15;
        group.add(coil);
      }

      // Glowing golden molecular nutrient spheres inside stomach!
      const nutMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#F59E0B',
        emissiveIntensity: 2.0,
      });
      const nuts: THREE.Mesh[] = [];
      for (let i = 0; i < 12; i++) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), nutMat);
        group.add(n);
        nuts.push(n);
      }
      customUpdaters.push((t) => {
        nuts.forEach((n, idx) => {
          const p = (t * 0.45 + idx * 0.083) % 1;
          n.position.set(
            Math.cos(p * Math.PI * 6) * 0.24,
            0.5 - p * 1.15,
            Math.sin(p * Math.PI * 6) * 0.24
          );
        });
        group.rotation.y = Math.sin(t * 0.5) * 0.35;
      });
      break;
    }

    case 'red-blood-cells': {
      labelAnchorOffsetY = 0.9;
      const rbcGeo = createBiconcaveDiscGeometry(0.24);
      const rbcMat = new THREE.MeshPhysicalMaterial({
        color: '#EF4444',
        emissive: '#991B1B',
        emissiveIntensity: 0.45,
        roughness: 0.22,
        clearcoat: 0.9,
      });
      const wbcMat = new THREE.MeshStandardMaterial({
        color: '#E0F2FE',
        emissive: '#38BDF8',
        emissiveIntensity: 1.25,
        roughness: 0.4,
      });

      const cells: THREE.Mesh[] = [];
      for (let i = 0; i < 18; i++) {
        const isWbc = i % 6 === 0;
        const m = new THREE.Mesh(
          isWbc ? new THREE.IcosahedronGeometry(0.2, 2) : rbcGeo,
          isWbc ? wbcMat : rbcMat
        );
        group.add(m);
        cells.push(m);
      }
      customUpdaters.push((t) => {
        cells.forEach((m, idx) => {
          const flow = ((t * 0.55 * speed + idx * 0.14) % 2.8) - 1.4;
          m.position.set(
            flow * 1.8,
            Math.sin(idx * 2.1 + t) * 0.55,
            Math.cos(idx * 1.7 + t * 0.8) * 0.55
          );
          m.rotation.set(t * 1.4 + idx, t * 1.1 + idx, idx);
        });
      });
      break;
    }

    case 'human-holo-body': {
      labelAnchorOffsetY = 1.35;
      const holoMat = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#38BDF8',
        emissive: spec.emissiveColor || '#6D5EF6',
        emissiveIntensity: 0.65,
        transmission: 0.65,
        transparent: true,
        opacity: 0.58,
        clearcoat: 1,
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 18), holoMat);
      head.position.y = 0.96;
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.54, 12, 20), holoMat);
      torso.scale.set(1.1, 1, 0.68);
      torso.position.y = 0.34;
      [-0.36, 0.36].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.52, 8, 14), holoMat);
        arm.position.set(ax, 0.34, 0);
        arm.rotation.z = ax > 0 ? 0.16 : -0.16;
        group.add(arm);
      });
      [-0.14, 0.14].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.66, 8, 14), holoMat);
        leg.position.set(lx, -0.45, 0);
        group.add(leg);
      });
      const coreHeart = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 14),
        new THREE.MeshStandardMaterial({ color: '#FFF', emissive: '#F43F5E', emissiveIntensity: 2.4 })
      );
      coreHeart.position.set(0.04, 0.44, 0.05);
      group.add(head, torso, coreHeart);

      customUpdaters.push((t) => {
        group.rotation.y = t * 0.55;
        coreHeart.scale.setScalar(1 + Math.sin(t * 7.5) * 0.18);
      });
      break;
    }

    case 'earth-planet': {
      labelAnchorOffsetY = 1.15;
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(0.88, 36, 28),
        new THREE.MeshPhysicalMaterial({
          color: spec.color || '#2563EB',
          emissive: spec.emissiveColor || '#1D4ED8',
          emissiveIntensity: 0.28,
          roughness: 0.32,
          clearcoat: 0.8,
        })
      );
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 32, 24),
        new THREE.MeshBasicMaterial({
          color: '#38BDF8',
          transparent: true,
          opacity: 0.18,
        })
      );
      group.add(planet, atmo);
      customUpdaters.push((t) => {
        planet.rotation.y = t * 0.45 * speed;
      });
      break;
    }

    case 'black-hole': {
      labelAnchorOffsetY = 1.1;
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 32, 24),
        new THREE.MeshBasicMaterial({ color: '#000000' })
      );
      const disk = new THREE.Mesh(
        new THREE.RingGeometry(0.66, 1.55, 64),
        new THREE.MeshStandardMaterial({
          color: '#F97316',
          emissive: '#FB923C',
          emissiveIntensity: 2.1,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      disk.rotation.x = Math.PI * 0.41;
      const lensHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.035, 16, 64),
        new THREE.MeshBasicMaterial({ color: '#FEF08A' })
      );
      group.add(horizon, disk, lensHalo);
      customUpdaters.push((t) => {
        disk.rotation.z = t * 1.4;
      });
      break;
    }

    case 'reactor-core': {
      labelAnchorOffsetY = 1.35;
      const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 1.9, 28, 1, true, Math.PI * 0.25, Math.PI * 1.45),
        new THREE.MeshPhysicalMaterial({
          color: '#94A3B8',
          metalness: 0.85,
          roughness: 0.2,
          clearcoat: 0.8,
          side: THREE.DoubleSide,
        })
      );
      const cherenkov = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 1.5, 24),
        new THREE.MeshPhysicalMaterial({
          color: '#38BDF8',
          emissive: '#0284C7',
          emissiveIntensity: 1.3,
          transparent: true,
          opacity: 0.5,
        })
      );
      group.add(shell, cherenkov);

      const rods: THREE.Mesh[] = [];
      const fuelMat = new THREE.MeshStandardMaterial({
        color: '#F97316',
        emissive: '#EA580C',
        emissiveIntensity: 1.8,
      });
      const ctrlMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.9, roughness: 0.15 });
      [-0.28, 0, 0.28].forEach((rx) => {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.1, 12), fuelMat);
        f.position.set(rx, -0.15, 0);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.0, 12), ctrlMat);
        c.position.set(rx, 0.65, 0);
        group.add(f, c);
        rods.push(c);
      });
      customUpdaters.push((t) => {
        const slide = Math.sin(t * 1.8) * 0.28;
        rods.forEach((r) => (r.position.y = 0.62 + slide));
      });
      break;
    }

    case 'turbine-rotor': {
      labelAnchorOffsetY = 0.95;
      const metal = new THREE.MeshPhysicalMaterial({
        color: spec.color || '#38BDF8',
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1,
      });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.65, 20), metal);
      hub.rotation.z = Math.PI / 2;
      group.add(hub);
      for (let i = 0; i < 12; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.2), metal);
        const a = (i / 12) * Math.PI * 2;
        blade.position.set(0, Math.cos(a) * 0.44, Math.sin(a) * 0.44);
        blade.rotation.x = a + 0.28;
        group.add(blade);
      }
      customUpdaters.push((t) => {
        group.rotation.x = t * 5.2 * speed;
      });
      break;
    }

    case 'plant-leaf-cell': {
      labelAnchorOffsetY = 0.95;
      const leafMat = new THREE.MeshPhysicalMaterial({
        color: '#22C55E',
        emissive: '#15803D',
        emissiveIntensity: 0.4,
        roughness: 0.24,
        clearcoat: 0.9,
      });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 12), leafMat);
      group.add(stem);
      [-1, 1].forEach((s, idx) => {
        const blade = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), leafMat);
        blade.scale.set(1.3, 0.14, 0.65);
        blade.position.set(s * 0.46, 0.15 + idx * 0.18, 0);
        blade.rotation.z = s * 0.35;
        group.add(blade);
      });
      customUpdaters.push((t) => {
        group.rotation.z = Math.sin(t * 1.6) * 0.06;
        group.rotation.y = Math.sin(t * 0.7) * 0.35;
      });
      break;
    }

    case 'volcano-cone':
    case 'mountain-peak': {
      labelAnchorOffsetY = 1.25;
      const isVolcano = spec.kind === 'volcano-cone';
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 1.85, 24, 4, isVolcano),
        new THREE.MeshStandardMaterial({
          color: isVolcano ? '#44403C' : '#64748B',
          roughness: 0.88,
        })
      );
      group.add(cone);
      if (isVolcano) {
        const lava = new THREE.Mesh(
          new THREE.CircleGeometry(0.38, 20),
          new THREE.MeshStandardMaterial({
            color: '#FEF08A',
            emissive: '#EA580C',
            emissiveIntensity: 2.4,
          })
        );
        lava.rotation.x = -Math.PI / 2;
        lava.position.y = 0.72;
        group.add(lava);
      }
      break;
    }

    case 'fort-gateway':
    case 'palace-domes':
    case 'temple-tower': {
      labelAnchorOffsetY = 1.5;
      const isPalace = spec.kind === 'palace-domes';
      const isTemple = spec.kind === 'temple-tower';
      const stoneMat = new THREE.MeshStandardMaterial({
        map: getStoneMasonryTexture(isPalace ? '#EFE6D5' : isTemple ? '#C88D55' : '#6B5E55'),
        roughness: 0.75,
      });

      if (isPalace) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 1.1), stoneMat);
        const domeMat = new THREE.MeshPhysicalMaterial({
          color: '#FDE68A',
          metalness: 0.45,
          roughness: 0.25,
          clearcoat: 0.8,
        });
        [-0.85, 0, 0.85].forEach((dx, i) => {
          const r = i === 1 ? 0.44 : 0.28;
          const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), domeMat);
          dome.position.set(dx, 0.65 + r * 0.4, 0);
          group.add(dome);
        });
        group.add(body);
      } else if (isTemple) {
        for (let t = 0; t < 5; t++) {
          const w = 1.6 - t * 0.26;
          const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, w), stoneMat);
          tier.position.y = -0.5 + t * 0.33;
          group.add(tier);
        }
      } else {
        [-0.85, 0.85].forEach((bx) => {
          const bast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 1.6, 18), stoneMat);
          bast.position.x = bx;
          group.add(bast);
        });
        const gate = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.2, 0.6),
          new THREE.MeshStandardMaterial({ map: getWoodTexture('#5C3A21'), roughness: 0.75 })
        );
        gate.position.y = -0.15;
        group.add(gate);
      }
      break;
    }

    case 'character-human': {
      labelAnchorOffsetY = 1.85;
      const rig = buildArticulatedCharacter(
        {
          id: spec.id,
          shirtColor: spec.color || '#F8FAFC',
          pantsColor: '#3B5998',
          hairStyle: 'textured-side',
        },
        index
      );
      group.add(rig.root);
      const act =
        spec.anim === 'wave'
          ? 'wave'
          : spec.anim === 'walk'
            ? 'walk'
            : 'explain-gesture';
      customUpdaters.push((t, audio) => {
        poseCharacter(rig, act, t, audio, index);
      });
      break;
    }

    case 'crystal-lattice':
    case 'energy-torus':
    case 'holo-data-pillars':
    default: {
      labelAnchorOffsetY = 1.05;
      const col = spec.color || '#6D5EF6';
      const em = spec.emissiveColor || '#38BDF8';
      const mat = new THREE.MeshPhysicalMaterial({
        color: col,
        emissive: em,
        emissiveIntensity: 0.95,
        roughness: 0.15,
        metalness: 0.35,
        clearcoat: 1,
      });

      if (spec.kind === 'holo-data-pillars') {
        [-0.55, 0, 0.55].forEach((px, i) => {
          const h = 0.7 + i * 0.38;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.32), mat);
          bar.position.set(px, h * 0.5 - 0.4, 0);
          group.add(bar);
        });
      } else {
        const torus = new THREE.Mesh(new THREE.TorusKnotGeometry(0.54, 0.16, 96, 20), mat);
        group.add(torus);
        customUpdaters.push((t) => {
          torus.rotation.x = t * 0.8 * speed;
          torus.rotation.y = t * 1.1 * speed;
        });
      }
      break;
    }
  }

  return {
    group,
    spec,
    basePos,
    baseScale,
    labelAnchorOffsetY,
    update: (t: number, audioLevel: number) => {
      // Base declarative motion + per-actor custom simulation
      if (spec.anim === 'float' || !spec.anim) {
        group.position.y = basePos.y + Math.sin(t * 1.8 * speed + index) * 0.08;
      } else if (spec.anim === 'spin') {
        group.rotation.y = t * 1.1 * speed;
      } else if (spec.anim === 'pulse-beat') {
        const p = 1 + Math.sin(t * 4.2 * speed) * 0.07 + audioLevel * 0.05;
        group.scale.setScalar(baseScale * p);
      } else if (spec.anim === 'orbit') {
        const a = t * 0.85 * speed + index * 2.1;
        group.position.x = Math.cos(a) * 1.45;
        group.position.z = -2.0 + Math.sin(a) * 0.95;
      } else if (spec.anim === 'slide-y') {
        group.position.y = basePos.y + Math.sin(t * 2.2 * speed) * 0.35;
      }
      customUpdaters.forEach((fn) => fn(t, audioLevel));
    },
  };
}

/** Builds high-density 60fps 3D Volumetric Particle & Energy Beam Physics Emitters */
export function buildVfxEmitter(
  kind: VfxEmitterKind | undefined,
  accentHex = '#38BDF8'
): { object: THREE.Object3D; update: (t: number) => void } | null {
  if (!kind || kind === 'none') return null;

  const container = new THREE.Group();

  if (kind === 'rising-vapor') {
    // 180 shimmering rising 3D water-vapor droplets + upward heat streamlines (Evaporation / Steam / Clouds!)
    const count = 180;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#E0F2FE',
      size: 0.085,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    container.add(pts);

    return {
      object: container,
      update: (t) => {
        const arr = geo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const life = ((t * 0.38 + (i * 0.037)) % 1);
          const seedX = (((i * 73) % 100) / 100 - 0.5) * 5.6;
          const seedZ = -0.5 - (((i * 41) % 100) / 100) * 4.5;
          arr[i * 3] = seedX + Math.sin(t * 2.2 + i) * 0.22;
          arr[i * 3 + 1] = 0.05 + life * 3.8;
          arr[i * 3 + 2] = seedZ + Math.cos(t * 1.9 + i) * 0.16;
        }
        geo.attributes.position.needsUpdate = true;
      },
    };
  }

  if (kind === 'solar-rays') {
    // 8 Volumetric 3D golden solar photon beams + 140 streaming golden photon particles!
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let b = 0; b < 7; b++) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.42, 5.4, 12, 1, true), beamMat);
      cone.position.set(1.6 - b * 0.52, 1.9, -2.2 - (b % 2) * 0.5);
      cone.rotation.z = 0.46;
      container.add(cone);
    }

    const count = 130;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#FEF08A',
        size: 0.075,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      })
    );
    container.add(pts);

    return {
      object: container,
      update: (t) => {
        const arr = geo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const p = (t * 0.65 + i * 0.029) % 1;
          const startX = 2.6 - ((i * 53) % 100) * 0.035;
          arr[i * 3] = startX - p * 2.4;
          arr[i * 3 + 1] = 3.8 - p * 3.7;
          arr[i * 3 + 2] = -1.0 - ((i * 31) % 100) * 0.035;
        }
        geo.attributes.position.needsUpdate = true;
      },
    };
  }

  if (kind === 'shockwave-rings') {
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.022, 10, 48),
        new THREE.MeshBasicMaterial({
          color: accentHex,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
        })
      );
      r.rotation.x = Math.PI / 2;
      r.position.set(0, 1.2, -1.8);
      container.add(r);
      rings.push(r);
    }
    return {
      object: container,
      update: (t) => {
        rings.forEach((r, idx) => {
          const p = (t * 0.55 + idx * 0.25) % 1;
          r.scale.setScalar(0.6 + p * 3.4);
          (r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.7;
        });
      },
    };
  }

  // 'neural-sparks' | 'flowing-stream' | 'rain-storm' | 'snow-blizzard'
  const count = kind === 'rain-storm' ? 210 : 150;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const color =
    kind === 'rain-storm'
      ? '#BAE6FD'
      : kind === 'snow-blizzard'
        ? '#FFFFFF'
        : accentHex;
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color,
      size: kind === 'rain-storm' ? 0.055 : 0.08,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    })
  );
  container.add(pts);

  return {
    object: container,
    update: (t) => {
      const arr = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i++) {
        if (kind === 'flowing-stream') {
          const p = (t * 0.52 + i * 0.019) % 1;
          const x = -2.6 + p * 5.2;
          const spread = (((i * 67) % 100) / 100 - 0.5) * 0.65;
          arr[i * 3] = x;
          arr[i * 3 + 1] = 1.35 + Math.sin(p * Math.PI * 2 + i * 0.1) * 0.38 + spread * 0.4;
          arr[i * 3 + 2] = -1.9 + spread;
        } else if (kind === 'rain-storm' || kind === 'snow-blizzard') {
          const spd = kind === 'rain-storm' ? 6.2 : 1.1;
          const baseY = ((i * 37) % 100) / 18;
          let y = (baseY - t * spd) % 5.5;
          if (y < 0) y += 5.5;
          arr[i * 3] = (((i * 73) % 100) / 100 - 0.5) * 7;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = -0.5 - (((i * 53) % 100) / 100) * 5;
        } else {
          // Orbital bioluminescent neural/quantum sparks
          const a = t * (0.4 + (i % 5) * 0.12) + i * 0.7;
          const rad = 0.7 + ((i * 29) % 100) * 0.025;
          arr[i * 3] = Math.cos(a) * rad;
          arr[i * 3 + 1] = 1.35 + Math.sin(t * 1.4 + i) * 0.95;
          arr[i * 3 + 2] = -1.9 + Math.sin(a) * rad * 0.8;
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
