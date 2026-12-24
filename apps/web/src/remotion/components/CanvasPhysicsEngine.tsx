import React, { useLayoutEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { AtmosphereVfx, VisualModule } from '@kine/shared';

interface CanvasPhysicsEngineProps {
  module: Exclude<VisualModule, 'none'>;
  moodColor: string;
  atmosphere?: AtmosphereVfx;
  audioLevel?: number;
  opacity?: number;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(109, 94, 246, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

/** 3D Perspective Camera Projection */
function project3D(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  fov = 640
): { sx: number; sy: number; scale: number; visible: boolean } {
  const denom = fov + z;
  if (denom < 40) return { sx: cx, sy: cy, scale: 0, visible: false };
  const scale = fov / denom;
  return {
    sx: cx + x * scale,
    sy: cy + y * scale,
    scale,
    visible: true,
  };
}

function rotateY3D(x: number, z: number, angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - z * s, x * s + z * c];
}

function rotateX3D(y: number, z: number, angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [y * c - z * s, y * s + z * c];
}

export function normalizeVisualModule(
  mod: Exclude<VisualModule, 'none'>,
  atmosphere?: AtmosphereVfx
):
  | 'globe-3d'
  | 'neural-3d'
  | 'fluid-monsoon-cfd'
  | 'atomic-reactor-3d'
  | 'aerodynamic-cfd'
  | 'cosmos-accretion-3d'
  | 'stadium-hawkeye-3d'
  | 'financial-wave-3d' {
  switch (mod) {
    case 'india-seasons-map':
      return atmosphere === 'rain' ? 'fluid-monsoon-cfd' : 'globe-3d';
    case 'nuclear-fission':
      return 'atomic-reactor-3d';
    case 'jet-turbine':
      return 'aerodynamic-cfd';
    case 'orbital-cosmos':
      return 'cosmos-accretion-3d';
    case 'heartbeat-flow':
      return 'neural-3d';
    case 'kinetic-stat-stage':
      return 'financial-wave-3d';
    default:
      return mod;
  }
}

export const CanvasPhysicsEngine: React.FC<CanvasPhysicsEngineProps> = ({
  module,
  moodColor,
  atmosphere,
  audioLevel = 0.4,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cw = Math.round(width * 0.75);
  const ch = Math.round(height * 0.75);
  const resolved = normalizeVisualModule(module, atmosphere);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = frame / fps;
    const cx = cw * 0.5;
    const cy = ch * 0.48;
    const minDim = Math.min(cw, ch);
    const pulse = 1 + audioLevel * 0.24;

    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (resolved === 'globe-3d') {
      // 1,050-POINT 3D FIBONACCI SPHERE EARTH + GREAT-CIRCLE MONSOON / FLIGHT ARCS
      const R = minDim * 0.34;
      const rotY = t * 0.38 + 1.1;
      const tiltX = 0.32;
      const N = 1050;
      const golden = Math.PI * (3 - Math.sqrt(5));

      // Atmospheric Fresnel Rim Halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R * 1.28);
      halo.addColorStop(0, 'rgba(0,0,0,0)');
      halo.addColorStop(0.7, hexToRgba(moodColor, 0.22 * pulse));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.28, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < N; i++) {
        const y0 = 1 - (i / (N - 1)) * 2;
        const rad = Math.sqrt(1 - y0 * y0);
        const theta = golden * i;
        const lx = Math.cos(theta) * rad;
        const lz = Math.sin(theta) * rad;

        // Procedural continent landmass clustering
        const land =
          Math.sin(lx * 3.4 + y0 * 2.2) * Math.cos(lz * 3.1 - y0 * 1.8) +
          0.5 * Math.sin(lx * 7.1 - lz * 6.2);
        const isLand = land > 0.08;

        let [rx, rz] = rotateY3D(lx * R, lz * R, rotY);
        let [ry, rz2] = rotateX3D(y0 * R, rz, tiltX);
        const p = project3D(rx, ry, rz2, cx, cy, 760);
        if (!p.visible) continue;

        const frontFade = rz2 < 0 ? 0.92 : 0.16;
        ctx.fillStyle = isLand
          ? hexToRgba(moodColor, frontFade * (0.65 + 0.35 * pulse))
          : `rgba(148, 163, 218, ${frontFade * 0.28})`;
        const dotR = (isLand ? 2.4 : 1.35) * p.scale;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8 Glowing 3D Great-Circle Energy / Wind Arcs shooting across curvature
      for (let a = 0; a < 8; a++) {
        const lat1 = (hash(a * 3 + 1) - 0.5) * 1.6;
        const lon1 = hash(a * 3 + 2) * Math.PI * 2;
        const lat2 = lat1 + (hash(a * 5 + 3) - 0.3) * 1.1;
        const lon2 = lon1 + 0.85 + hash(a * 7) * 0.9;

        const head = ((t * 0.55 + a * 0.19) % 1);
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 26; s++) {
          const u = (s / 26) * head;
          const lat = lat1 + (lat2 - lat1) * u;
          const lon = lon1 + (lon2 - lon1) * u;
          const alt = R * (1 + Math.sin(u * Math.PI) * 0.22);
          const x3 = Math.cos(lat) * Math.cos(lon) * alt;
          const y3 = Math.sin(lat) * alt;
          const z3 = Math.cos(lat) * Math.sin(lon) * alt;
          let [rx, rz] = rotateY3D(x3, z3, rotY);
          let [ry, rz2] = rotateX3D(y3, rz, tiltX);
          if (rz2 > R * 0.25) continue;
          const pt = project3D(rx, ry, rz2, cx, cy, 760);
          if (!started) {
            ctx.moveTo(pt.sx, pt.sy);
            started = true;
          } else {
            ctx.lineTo(pt.sx, pt.sy);
          }
        }
        ctx.strokeStyle = a % 2 === 0 ? hexToRgba('#38BDF8', 0.75) : hexToRgba(moodColor, 0.85);
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    } else if (resolved === 'neural-3d') {
      // 3D ROTATING SYNAPTIC CONSTELLATION + PHOTON DATA PACKETS
      const nodesCount = 78;
      const spread = minDim * 0.38;
      const rotY = t * 0.28;
      const rotX = Math.sin(t * 0.22) * 0.24;

      const pts: Array<{ sx: number; sy: number; z: number; scale: number }> = [];
      for (let i = 0; i < nodesCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / nodesCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const rad = spread * (0.45 + 0.55 * hash(i * 11));
        const x0 = Math.sin(phi) * Math.cos(theta) * rad;
        const y0 = Math.cos(phi) * rad * 0.78 + Math.sin(t * 1.4 + i) * 10;
        const z0 = Math.sin(phi) * Math.sin(theta) * rad;

        let [rx, rz] = rotateY3D(x0, z0, rotY);
        let [ry, rz2] = rotateX3D(y0, rz, rotX);
        const p = project3D(rx, ry, rz2, cx, cy, 680);
        pts.push({ sx: p.sx, sy: p.sy, z: rz2, scale: p.scale });
      }

      // Synaptic Fibers & Racing Photon Pulses
      const maxDist = minDim * 0.21;
      let edgeIdx = 0;
      for (let i = 0; i < nodesCount; i++) {
        for (let j = i + 1; j < nodesCount; j++) {
          const dx = pts[i].sx - pts[j].sx;
          const dy = pts[i].sy - pts[j].sy;
          const d = Math.hypot(dx, dy);
          if (d < maxDist) {
            edgeIdx++;
            const alpha = (1 - d / maxDist) * 0.32;
            ctx.strokeStyle = hexToRgba(moodColor, alpha);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pts[i].sx, pts[i].sy);
            ctx.lineTo(pts[j].sx, pts[j].sy);
            ctx.stroke();

            if (edgeIdx % 4 === 0) {
              const prog = (t * 0.9 + edgeIdx * 0.13) % 1;
              const px = pts[i].sx + (pts[j].sx - pts[i].sx) * prog;
              const py = pts[i].sy + (pts[j].sy - pts[i].sy) * prog;
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(px, py, 2.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Glowing Neural Soma Nodes
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const r = (2.8 + (i % 5 === 0 ? 3.5 : 0)) * p.scale * pulse;
        const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 4);
        glow.addColorStop(0, '#FFFFFF');
        glow.addColorStop(0.35, hexToRgba(moodColor, 0.85));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (resolved === 'fluid-monsoon-cfd') {
      // 550 CURL-NOISE ATMOSPHERIC WIND & WEATHER RIBBON TRAILS OVER 3D TERRAIN MESH
      const isCold = atmosphere === 'snow';
      const isHot = atmosphere === 'sunbeams';
      const c1 = isCold ? '#93C5FD' : isHot ? '#F59E0B' : '#38BDF8';
      const c2 = isCold ? '#E0F2FE' : isHot ? '#F43F5E' : '#818CF8';

      // Subtle 3D Topographic Wave Mesh
      for (let row = 0; row < 14; row++) {
        const z = (row - 7) * 52;
        ctx.beginPath();
        for (let col = 0; col <= 36; col++) {
          const x = (col / 36 - 0.5) * cw * 1.15;
          const elev =
            Math.sin(col * 0.35 + t * 1.2 + row * 0.5) * 26 +
            Math.cos(row * 0.6 - t * 0.9) * 18;
          const p = project3D(x, minDim * 0.24 - elev, z, cx, cy, 620);
          if (col === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = hexToRgba(c1, 0.14);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 420 Flowing Curl-Field Atmospheric Streamline Ribbons
      for (let i = 0; i < 420; i++) {
        const seedX = hash(i * 3 + 1);
        const seedY = hash(i * 3 + 2);
        let px = ((seedX + t * (0.14 + hash(i) * 0.12)) % 1) * cw;
        let py = seedY * ch * 0.86 + ch * 0.07;

        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let step = 0; step < 8; step++) {
          const angle =
            Math.sin(px * 0.0045 + t * 1.1) * 0.85 +
            Math.cos(py * 0.006 - t * 0.8) * 0.65;
          px += Math.cos(angle) * 11;
          py += Math.sin(angle) * 8;
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = i % 2 === 0 ? hexToRgba(c1, 0.42 * pulse) : hexToRgba(c2, 0.34);
        ctx.lineWidth = 1.4 + (i % 3) * 0.7;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    } else if (resolved === 'atomic-reactor-3d') {
      // 3D GYROSCOPIC CONTAINMENT TORUS + RELATIVISTIC FISSION PLASMA CASCADE
      const R = minDim * 0.32;
      const cycle = (t % 3.0) / 3.0;
      const shock = Math.max(0, (cycle - 0.25) / 0.75);

      // Core Cherenkov / Plasma HDR Bloom
      const coreR = minDim * (0.11 + Math.sin(t * 6) * 0.012) * pulse;
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 3.2);
      coreGrad.addColorStop(0, '#FFFFFF');
      coreGrad.addColorStop(0.22, '#FEF08A');
      coreGrad.addColorStop(0.55, hexToRgba(moodColor, 0.65));
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Expanding Relativistic Shockwave Ring
      if (shock > 0) {
        ctx.strokeStyle = hexToRgba('#38BDF8', (1 - shock) * 0.85);
        ctx.lineWidth = 4 * (1 - shock * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy, coreR + shock * R * 1.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3 Intersecting 3D Gyroscopic Electromagnetic Rings + 300 Orbiting Plasma Particles
      for (let ring = 0; ring < 3; ring++) {
        const tiltA = ring * 1.05 + t * (0.55 + ring * 0.18);
        const tiltB = ring * 0.8 - t * 0.42;

        ctx.beginPath();
        for (let s = 0; s <= 72; s++) {
          const a = (s / 72) * Math.PI * 2;
          const x0 = Math.cos(a) * R;
          const y0 = Math.sin(a) * R;
          let [y1, z1] = rotateX3D(y0, 0, tiltA);
          let [x2, z2] = rotateY3D(x0, z1, tiltB);
          const p = project3D(x2, y1, z2, cx, cy, 680);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = ring === 0 ? hexToRgba('#38BDF8', 0.55) : hexToRgba(moodColor, 0.48);
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // High-velocity particles along each 3D orbital
        for (let k = 0; k < 42; k++) {
          const a = (k / 42) * Math.PI * 2 + t * (2.4 + ring * 0.5);
          const spread = (hash(k * 7 + ring) - 0.5) * 18;
          const x0 = Math.cos(a) * (R + spread);
          const y0 = Math.sin(a) * (R + spread);
          let [y1, z1] = rotateX3D(y0, 0, tiltA);
          let [x2, z2] = rotateY3D(x0, z1, tiltB);
          const p = project3D(x2, y1, z2, cx, cy, 680);
          ctx.fillStyle = k % 3 === 0 ? '#E0F2FE' : hexToRgba(moodColor, 0.9);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.8 * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (resolved === 'aerodynamic-cfd') {
      // WIND-TUNNEL COMPUTATIONAL FLUID DYNAMICS (CFD) + 3D TURBINE ROTOR
      const rotorX = cw * 0.36;
      const rotorR = minDim * 0.24;

      // 3D Rotating Multi-Blade Turbine Rotor
      for (let b = 0; b < 14; b++) {
        const ang = (b / 14) * Math.PI * 2 + t * 5.2;
        const tipX = rotorX + Math.cos(ang) * rotorR * 0.32;
        const tipY = cy + Math.sin(ang) * rotorR;
        ctx.strokeStyle = hexToRgba('#7DD3FC', 0.65);
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rotorX, cy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
      }

      // 380 Velocity-Colored CFD Mach Streamlines
      for (let i = 0; i < 380; i++) {
        const lane = (hash(i * 5 + 1) - 0.5) * 2;
        const prog = (t * (0.85 + hash(i) * 0.45) + hash(i * 3 + 2)) % 1;
        const px = prog * cw;

        // Venturi compression through turbine throat + supersonic expansion
        const dx = (px - rotorX) / (cw * 0.25);
        const throat = 1 - 0.46 * Math.exp(-dx * dx * 2.2);
        const swirl = px > rotorX ? Math.sin(px * 0.03 - t * 14 + i) * 14 : 0;
        const py = cy + lane * rotorR * 1.35 * throat + swirl;

        const machColor =
          px < rotorX * 0.85
            ? '#38BDF8'
            : px < rotorX * 1.35
              ? '#34D399'
              : px < cw * 0.72
                ? '#FBBF24'
                : '#F43F5E';

        ctx.strokeStyle = hexToRgba(machColor, 0.58 * pulse);
        ctx.lineWidth = px > rotorX ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(px - 26, py);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    } else if (resolved === 'cosmos-accretion-3d') {
      // INTERSTELLAR RELATIVISTIC ACCRETION DISK & GRAVITATIONAL LENSING
      const bhR = minDim * 0.115;

      // 680 Keplerian Accretion Disk Particles + Relativistic Lensing Arch
      for (let i = 0; i < 680; i++) {
        const orbitR = bhR * (1.35 + Math.pow(hash(i * 3 + 1), 1.5) * 2.8);
        const angularVel = 2.6 / Math.pow(orbitR / bhR, 1.15);
        const ang = hash(i * 7 + 2) * Math.PI * 2 + t * angularVel;

        const x3 = Math.cos(ang) * orbitR;
        const z3 = Math.sin(ang) * orbitR;
        let [y3, zTilted] = rotateX3D((hash(i * 11) - 0.5) * 10, z3, 1.32);

        // Gravitational lensing bends rear disk light UP & OVER the black hole shadow!
        if (zTilted > 0) {
          const bend = Math.exp(-Math.abs(x3) / (bhR * 1.8)) * bhR * 1.15;
          y3 += i % 2 === 0 ? -bend : bend;
        }

        const p = project3D(x3, y3, zTilted, cx, cy, 700);
        // Relativistic Doppler beaming (approaching left side brighter/bluer)
        const doppler = 0.55 + 0.45 * (-x3 / orbitR);
        const col = doppler > 0.62 ? '#FEF08A' : hexToRgba(moodColor, 0.75);
        ctx.fillStyle = col;
        ctx.globalAlpha = Math.min(1, doppler * 0.9 * opacity);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, (1.4 + hash(i) * 2.2) * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = opacity;

      // Event Horizon Shadow + Photon Ring
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#03040A';
      ctx.beginPath();
      ctx.arc(cx, cy, bhR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (resolved === 'stadium-hawkeye-3d') {
      // 3D FLOODLIT STADIUM ARENA BOWL + LIVE HAWK-EYE BALL-TRACKING PARABOLIC ARC
      const bowlR = minDim * 0.44;
      const rotY = Math.sin(t * 0.25) * 0.22;

      // 300 3D Stadium Tier Floodlights & Flashbulbs
      for (let tier = 0; tier < 3; tier++) {
        const tr = bowlR * (0.82 + tier * 0.14);
        const ty = -minDim * (0.04 + tier * 0.065);
        for (let i = 0; i < 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          const x0 = Math.cos(a) * tr;
          const z0 = Math.sin(a) * tr;
          if (z0 < -tr * 0.25) continue;
          let [rx, rz] = rotateY3D(x0, z0, rotY);
          const p = project3D(rx, ty, rz, cx, cy + minDim * 0.08, 660);
          const flash = Math.pow(Math.max(0, Math.sin(t * 7 + i * 2.7 + tier)), 14);
          ctx.fillStyle = flash > 0.4 ? '#FFFFFF' : hexToRgba('#FBBF24', 0.34);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, (1.8 + flash * 3.2) * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3D Projected Pitch Strip
      ctx.beginPath();
      const corners: Array<[number, number]> = [
        [-42, -160],
        [42, -160],
        [42, 180],
        [-42, 180],
      ];
      corners.forEach(([px, pz], idx) => {
        let [rx, rz] = rotateY3D(px, pz, rotY);
        const p = project3D(rx, minDim * 0.2, rz, cx, cy + minDim * 0.06, 660);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.closePath();
      ctx.strokeStyle = hexToRgba('#34D399', 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Live 3D Hawk-Eye Glowing Parabolic Six-Hit Trajectory Ribbon!
      const ballProg = (t * 0.58) % 1;
      ctx.beginPath();
      let lastPt = { sx: cx, sy: cy };
      for (let s = 0; s <= 40; s++) {
        const u = (s / 40) * ballProg;
        const zBall = 170 - u * 430;
        const xBall = Math.sin(u * 2.2) * 140;
        const yBall =
          u < 0.24
            ? minDim * 0.2 - Math.abs(Math.cos(u * 6.5)) * 75
            : minDim * 0.2 - Math.sin(((u - 0.24) / 0.76) * Math.PI * 0.88) * minDim * 0.46;
        let [rx, rz] = rotateY3D(xBall, zBall, rotY);
        const pt = project3D(rx, yBall, rz, cx, cy + minDim * 0.06, 660);
        if (s === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
        lastPt = pt;
      }
      ctx.strokeStyle = moodColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Glowing Ball Head
      const ballGlow = ctx.createRadialGradient(lastPt.sx, lastPt.sy, 0, lastPt.sx, lastPt.sy, 22);
      ballGlow.addColorStop(0, '#FFFFFF');
      ballGlow.addColorStop(0.4, moodColor);
      ballGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ballGlow;
      ctx.beginPath();
      ctx.arc(lastPt.sx, lastPt.sy, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // financial-wave-3d — 3D HOLOGRAPHIC BLOOMBERG / LINEAR SPLINE HORIZON RIBBONS
      for (let layer = 0; layer < 5; layer++) {
        const z = layer * 68 - 90;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const x = (u - 0.5) * cw * 1.05;
          const trend = u * minDim * 0.26;
          const wave =
            Math.sin(u * 7 + t * 1.8 + layer) * 24 +
            Math.cos(u * 13 - t * 1.3) * 12 * pulse;
          const y = minDim * 0.2 - trend - wave;
          const p = project3D(x, y, z, cx, cy, 660);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle =
          layer === 0 ? hexToRgba(moodColor, 0.92) : hexToRgba('#818CF8', 0.55 - layer * 0.08);
        ctx.lineWidth = layer === 0 ? 4 : 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [frame, fps, cw, ch, resolved, moodColor, atmosphere, audioLevel, opacity]);

  return (
    <canvas
      ref={canvasRef}
      width={cw}
      height={ch}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity,
        pointerEvents: 'none',
      }}
    />
  );
};
