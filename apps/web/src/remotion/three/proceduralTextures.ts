import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Concrete sidewalk paver grid with subtle mineral speckle — @animate.cloud sidewalk look */
export function getSidewalkPaverTexture(): THREE.CanvasTexture {
  const key = 'sidewalk-paver';
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(512, 512);
  if (ctx) {
    const rng = makeSeededRng(101);
    ctx.fillStyle = '#B8B3AA';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tile-to-tile tonal variation (4x4 pavers)
    const tile = 128;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const shade = Math.round(176 + (rng() - 0.5) * 18);
        ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
        ctx.fillRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);
      }
    }

    // Aggregate speckle
    for (let i = 0; i < 2400; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const dark = rng() > 0.45;
      ctx.fillStyle = dark ? 'rgba(60,56,50,0.14)' : 'rgba(255,252,245,0.16)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Crisp paver mortar seams
    ctx.strokeStyle = 'rgba(72, 68, 62, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      const p = i * tile;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Weathered dark-oak woodgrain with subtle desk wear scratches — @eliotroom desk look */
export function getWoodTexture(baseHex = '#5C3A24'): THREE.CanvasTexture {
  const key = `wood:${baseHex}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(512, 512);
  if (ctx) {
    const rng = makeSeededRng(202);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Long woodgrain streaks
    for (let i = 0; i < 220; i++) {
      const y = rng() * 512;
      const h = 1 + rng() * 4;
      ctx.fillStyle = rng() > 0.4 ? 'rgba(28, 15, 7, 0.22)' : 'rgba(168, 118, 78, 0.16)';
      ctx.fillRect(0, y, 512, h);
    }

    // Subtle vintage wear marks / highlights
    for (let i = 0; i < 95; i++) {
      const x = rng() * 480;
      const y = rng() * 500;
      const len = 14 + rng() * 60;
      ctx.strokeStyle = rng() > 0.35 ? 'rgba(215, 168, 122, 0.22)' : 'rgba(22, 10, 4, 0.25)';
      ctx.lineWidth = 1 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Warm mottled clay/stucco plaster wall texture */
export function getPlasterWallTexture(baseHex = '#C9AD8C'): THREE.CanvasTexture {
  const key = `plaster:${baseHex}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(512, 512);
  if (ctx) {
    const rng = makeSeededRng(303);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 420; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 10 + rng() * 38;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 244, 224, 0.06)' : 'rgba(84, 62, 42, 0.065)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Cut stone masonry blocks for forts, palaces, and monuments (Shaniwar Wada / Sinhagad / Aga Khan Palace) */
export function getStoneMasonryTexture(baseHex = '#7C6E63'): THREE.CanvasTexture {
  const key = `stone:${baseHex}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(512, 512);
  if (ctx) {
    const rng = makeSeededRng(404);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 48;
      const blockW = 96;
      for (let x = -blockW; x < 512 + blockW; x += blockW) {
        const bx = x + offset;
        const delta = (rng() - 0.5) * 26;
        ctx.fillStyle = delta > 0 ? `rgba(255,245,230,${(delta / 180).toFixed(3)})` : `rgba(20,16,14,${(-delta / 160).toFixed(3)})`;
        ctx.fillRect(bx + 2, r * rowH + 2, blockW - 4, rowH - 4);
      }
      ctx.strokeStyle = 'rgba(32, 26, 22, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, r * rowH);
      ctx.lineTo(512, r * rowH);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Dappled leafy foliage canopy texture for stylized 3D street & valley trees */
export function getFoliageTexture(baseHex = '#3E7B31'): THREE.CanvasTexture {
  const key = `foliage:${baseHex}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(256, 256);
  if (ctx) {
    const rng = makeSeededRng(505);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const shades = ['#25541D', '#356E29', '#4E913C', '#67AB4F', '#1D4216'];
    for (let i = 0; i < 620; i++) {
      ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
      const x = rng() * 256;
      const y = rng() * 256;
      const rx = 4 + rng() * 9;
      const ry = 3 + rng() * 6;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Ribbed knit sweater or faded denim fabric weave texture */
export function getFabricTexture(baseHex: string, kind: 'knit' | 'denim' = 'knit'): THREE.CanvasTexture {
  const key = `fabric:${kind}:${baseHex}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(256, 256);
  if (ctx) {
    const rng = makeSeededRng(606);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (kind === 'knit') {
      for (let x = 0; x < 256; x += 8) {
        ctx.fillStyle = x % 16 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(x, 0, 3, 256);
      }
      for (let y = 0; y < 256; y += 6) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, 256, 1.5);
      }
    } else {
      // Denim thigh highlight fade + diagonal twill weave
      const grad = ctx.createRadialGradient(128, 120, 14, 128, 120, 120);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      for (let i = -256; i < 512; i += 5) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
      }
    }

    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/** Glowing warm monitor display texture with prompt bar & send button (@eliotroom "Fable 9" homage) */
export function getMonitorScreenTexture(label = 'kine. studio'): THREE.CanvasTexture {
  const clean = label.slice(0, 24);
  const key = `monitor:${clean}`;
  const hit = textureCache.get(key);
  if (hit) return hit;

  const [canvas, ctx] = createCanvas(512, 384);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#F5F0E6');
    grad.addColorStop(1, '#E6DEC8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    // Subtle editorial code/story lines
    ctx.fillStyle = 'rgba(40, 35, 28, 0.14)';
    ctx.fillRect(54, 62, 190, 12);
    ctx.fillRect(54, 88, 320, 9);
    ctx.fillRect(54, 108, 275, 9);
    ctx.fillRect(54, 128, 220, 9);

    // Bottom prompt pill + orange send circle
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(48, 288, 416, 56, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 50, 40, 0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#3A322B';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(clean, 74, 323);

    ctx.fillStyle = '#D96B38';
    ctx.beginPath();
    ctx.arc(432, 316, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(432, 325);
    ctx.lineTo(432, 307);
    ctx.moveTo(425, 314);
    ctx.lineTo(432, 307);
    ctx.lineTo(439, 314);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
