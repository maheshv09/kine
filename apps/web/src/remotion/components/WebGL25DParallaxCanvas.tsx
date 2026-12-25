import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { AtmosphereVfx, CameraMotion } from '@kine/shared';

interface WebGL25DParallaxCanvasProps {
  imageUrl: string;
  cameraMotion?: CameraMotion;
  atmosphere?: AtmosphereVfx;
  moodColor: string;
  audioLevel: number;
  shotProgress: number;
  cutPunch: number;
  shotIndex: number;
}

const VERTEX_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Real-Time 60fps WebGL 2.5D Depth-Parallax & Living Motion Cinema Shader:
 * 1. Computes a smooth foreground-weighted luminance + local-contrast 3D depth map directly on the GPU.
 * 2. Displaces UVs in 3D parallax (CapCut 3D Zoom Pro / Runway 2.5D style) as the virtual camera orbits & dollies.
 * 3. Adds living heat-shimmer / subtle organic motion, audio-reactive specular rim glow, anamorphic light sweep,
 *    and subtle RGB chromatic aberration punch on whip-cuts.
 */
const FRAGMENT_SRC = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex;
uniform vec2 u_res;
uniform vec2 u_imgRes;
uniform float u_time;
uniform float u_prog;
uniform float u_audio;
uniform float u_punch;
uniform float u_mode;
uniform float u_ripple;
uniform vec3 u_accent;

vec2 coverUv(vec2 uv) {
  float canvasAspect = u_res.x / max(1.0, u_res.y);
  float imgAspect = u_imgRes.x / max(1.0, u_imgRes.y);
  vec2 scale = vec2(1.0);
  if (imgAspect > canvasAspect) {
    scale.x = canvasAspect / imgAspect;
  } else {
    scale.y = imgAspect / canvasAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// Smooth GPU 3D Depth Estimator: combines center-foreground subject saliency + luminance + lower-ground proximity
float estimateDepth(vec2 uv) {
  vec3 c = texture2D(u_tex, clamp(uv, 0.01, 0.99)).rgb;
  vec3 cL = texture2D(u_tex, clamp(uv + vec2(-0.015, 0.0), 0.01, 0.99)).rgb;
  vec3 cR = texture2D(u_tex, clamp(uv + vec2(0.015, 0.0), 0.01, 0.99)).rgb;
  vec3 cU = texture2D(u_tex, clamp(uv + vec2(0.0, -0.015), 0.01, 0.99)).rgb;
  float edge = length(c - cL) + length(c - cR) + length(c - cU);

  // Foreground subject sits near center-middle to lower-center; sky/background sits near top edges
  float centerBias = smoothstep(0.82, 0.12, length((uv - vec2(0.5, 0.54)) * vec2(1.0, 0.92)));
  float groundBias = smoothstep(0.18, 0.95, uv.y) * 0.32;
  float lum = luma(c);

  return clamp(centerBias * 0.58 + groundBias + lum * 0.18 + min(0.25, edge * 0.35), 0.0, 1.0);
}

void main() {
  vec2 baseUv = coverUv(v_uv);

  // Compute virtual 3D camera dolly zoom + smooth orbital parallax vector
  float zoom = 1.08 + u_prog * 0.11 + (1.0 - u_punch) * 0.075 + u_audio * 0.008;
  vec2 camOrbit = vec2(0.0);

  if (u_mode < 0.5) {
    // 0: zoom-in + subtle horizontal 3D arc
    camOrbit = vec2(sin(u_prog * 2.2 - 0.8) * 0.028, cos(u_prog * 1.6) * 0.014);
  } else if (u_mode < 1.5) {
    // 1: zoom-out + dramatic parallax sweep
    zoom = 1.19 - u_prog * 0.11 + (1.0 - u_punch) * 0.06;
    camOrbit = vec2(-sin(u_prog * 2.1 - 0.6) * 0.03, -0.012 + u_prog * 0.024);
  } else if (u_mode < 2.5) {
    // 2: pan-right 3D crane
    camOrbit = vec2(-0.028 + u_prog * 0.056, sin(u_prog * 2.4) * 0.012);
  } else if (u_mode < 3.5) {
    // 3: pan-left 3D crane
    camOrbit = vec2(0.028 - u_prog * 0.056, -sin(u_prog * 2.4) * 0.012);
  } else {
    // 4: drift-up aerial rise
    camOrbit = vec2(sin(u_prog * 1.9) * 0.018, 0.026 - u_prog * 0.052);
  }

  vec2 zoomedUv = (baseUv - 0.5) / zoom + 0.5;
  float depth = estimateDepth(zoomedUv);

  // TRUE 2.5D PARALLAX DISPLACEMENT: foreground shifts ahead of background!
  vec2 parallaxUv = zoomedUv + camOrbit * (depth - 0.44);

  // Subtle living organic shimmer on bright / atmospheric regions (ocean/fire/sunbeams)
  if (u_ripple > 0.5) {
    float wave = sin(parallaxUv.y * 28.0 + u_time * 3.2) * 0.0014 * smoothstep(0.45, 0.95, parallaxUv.y);
    parallaxUv.x += wave;
  }

  parallaxUv = clamp(parallaxUv, 0.005, 0.995);

  // Crisp RGB Chromatic Aberration punch during beat cut transitions (settles to 0)
  float ca = (1.0 - u_punch) * 0.0085;
  vec3 col;
  col.r = texture2D(u_tex, clamp(parallaxUv + vec2(ca, 0.0), 0.005, 0.995)).r;
  col.g = texture2D(u_tex, parallaxUv).g;
  col.b = texture2D(u_tex, clamp(parallaxUv - vec2(ca, 0.0), 0.005, 0.995)).b;

  // GPU Unsharp-Mask Sharpening pass so 9:16 vertical crops look razor sharp!
  vec2 px = 1.25 / max(u_res, vec2(1.0));
  vec3 blur = (
    texture2D(u_tex, clamp(parallaxUv + vec2(px.x, 0.0), 0.005, 0.995)).rgb +
    texture2D(u_tex, clamp(parallaxUv - vec2(px.x, 0.0), 0.005, 0.995)).rgb +
    texture2D(u_tex, clamp(parallaxUv + vec2(0.0, px.y), 0.005, 0.995)).rgb +
    texture2D(u_tex, clamp(parallaxUv - vec2(0.0, px.y), 0.005, 0.995)).rgb
  ) * 0.25;
  col = clamp(col + (col - blur) * 0.42, 0.0, 1.0);

  // Cinematic S-curve contrast + subtle saturation boost
  float l = luma(col);
  col = mix(vec3(l), col, 1.12);
  col = pow(max(col, vec3(0.0)), vec3(0.97));

  // Audio-reactive specular rim highlight bloom + sweeping anamorphic light sheen
  float hiMask = smoothstep(0.62, 0.98, l);
  col += u_accent * hiMask * (0.06 + u_audio * 0.14);

  float sheenCoord = (v_uv.x * 0.8 + v_uv.y * 0.35) - (u_prog * 1.4 - 0.2);
  float sheen = exp(-abs(sheenCoord) * 9.0) * 0.12;
  col += mix(vec3(1.0, 0.96, 0.9), u_accent, 0.35) * sheen;

  // Subtle 35mm cinema lens vignette
  float vig = smoothstep(1.12, 0.35, length((v_uv - 0.5) * vec2(1.05, 1.1)));
  col *= mix(0.76, 1.03, vig);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface Shared25DGl {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  texture: WebGLTexture;
  uRes: WebGLUniformLocation | null;
  uImgRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uProg: WebGLUniformLocation | null;
  uAudio: WebGLUniformLocation | null;
  uPunch: WebGLUniformLocation | null;
  uMode: WebGLUniformLocation | null;
  uRipple: WebGLUniformLocation | null;
  uAccent: WebGLUniformLocation | null;
  lastUploadedImg: HTMLImageElement | null;
}

let shared25D: Shared25DGl | null = null;

function getShared25DGl(w: number, h: number): Shared25DGl | null {
  if (!shared25D) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const gl = canvas.getContext('webgl', {
      preserveDrawingBuffer: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!gl) return null;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    if (!texture) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    shared25D = {
      canvas,
      gl,
      program,
      texture,
      uRes: gl.getUniformLocation(program, 'u_res'),
      uImgRes: gl.getUniformLocation(program, 'u_imgRes'),
      uTime: gl.getUniformLocation(program, 'u_time'),
      uProg: gl.getUniformLocation(program, 'u_prog'),
      uAudio: gl.getUniformLocation(program, 'u_audio'),
      uPunch: gl.getUniformLocation(program, 'u_punch'),
      uMode: gl.getUniformLocation(program, 'u_mode'),
      uRipple: gl.getUniformLocation(program, 'u_ripple'),
      uAccent: gl.getUniformLocation(program, 'u_accent'),
      lastUploadedImg: null,
    };
  } else if (shared25D.canvas.width !== w || shared25D.canvas.height !== h) {
    shared25D.canvas.width = w;
    shared25D.canvas.height = h;
  }
  return shared25D;
}

const loadedImageCache = new Map<string, HTMLImageElement>();

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '').padEnd(6, '0').slice(0, 6);
  const n = parseInt(c, 16);
  if (Number.isNaN(n)) return [0.43, 0.37, 0.96];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function motionToIndex(motion: CameraMotion | undefined, shotIndex: number): number {
  const m =
    motion ||
    (['zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'drift-up'] as CameraMotion[])[shotIndex % 5];
  switch (m) {
    case 'zoom-out':
      return 1;
    case 'pan-right':
      return 2;
    case 'pan-left':
      return 3;
    case 'drift-up':
      return 4;
    case 'zoom-in':
    default:
      return 0;
  }
}

export const WebGL25DParallaxCanvas: React.FC<WebGL25DParallaxCanvasProps> = ({
  imageUrl,
  cameraMotion,
  atmosphere,
  moodColor,
  audioLevel,
  shotProgress,
  cutPunch,
  shotIndex,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(
    () => loadedImageCache.get(imageUrl) || null
  );

  const isVertical = height > width;
  const renderW = isVertical ? 720 : 1280;
  const renderH = isVertical ? 1280 : 720;

  useEffect(() => {
    const cached = loadedImageCache.get(imageUrl);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      setLoadedImg(cached);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImageCache.set(imageUrl, img);
      if (!cancelled) setLoadedImg(img);
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  useLayoutEffect(() => {
    const outCanvas = canvasRef.current;
    if (!outCanvas || !loadedImg || loadedImg.naturalWidth === 0) return;

    const ctx = outCanvas.getContext('2d');
    const shared = getShared25DGl(renderW, renderH);
    if (!ctx) return;

    if (shared) {
      const { gl, program, texture } = shared;
      gl.viewport(0, 0, renderW, renderH);
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture);

      if (shared.lastUploadedImg !== loadedImg) {
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, loadedImg);
          shared.lastUploadedImg = loadedImg;
        } catch {
          // Cross-origin fallback to 2D drawImage
          ctx.drawImage(loadedImg, 0, 0, renderW, renderH);
          return;
        }
      }

      const [r, g, b] = hexToRgb(moodColor);
      gl.uniform2f(shared.uRes, renderW, renderH);
      gl.uniform2f(shared.uImgRes, loadedImg.naturalWidth, loadedImg.naturalHeight);
      gl.uniform1f(shared.uTime, frame / fps);
      gl.uniform1f(shared.uProg, shotProgress);
      gl.uniform1f(shared.uAudio, audioLevel);
      gl.uniform1f(shared.uPunch, cutPunch);
      gl.uniform1f(shared.uMode, motionToIndex(cameraMotion, shotIndex));
      gl.uniform1f(
        shared.uRipple,
        atmosphere === 'sunbeams' || atmosphere === 'embers' || atmosphere === 'rain' ? 1.0 : 0.0
      );
      gl.uniform3f(shared.uAccent, r, g, b);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.flush();

      ctx.clearRect(0, 0, renderW, renderH);
      ctx.drawImage(shared.canvas, 0, 0, renderW, renderH);
    } else {
      ctx.drawImage(loadedImg, 0, 0, renderW, renderH);
    }
  }, [
    frame,
    fps,
    renderW,
    renderH,
    loadedImg,
    cameraMotion,
    atmosphere,
    moodColor,
    audioLevel,
    shotProgress,
    cutPunch,
    shotIndex,
  ]);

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
