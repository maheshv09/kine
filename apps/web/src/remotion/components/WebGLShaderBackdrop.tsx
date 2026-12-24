import React, { useLayoutEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { ShaderBackdrop } from '@kine/shared';

interface WebGLShaderBackdropProps {
  shader: ShaderBackdrop;
  moodColor: string;
  audioLevel?: number;
  intensity?: number;
}

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.43, 0.37, 0.96];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function shaderModeIndex(shader: ShaderBackdrop): number {
  switch (shader) {
    case 'aurora-silk':
      return 0;
    case 'nebula-cosmos':
      return 1;
    case 'plasma-core':
      return 2;
    case 'monsoon-fluid':
      return 3;
    case 'prism-studio':
      return 4;
    case 'golden-anamorphic':
    default:
      return 5;
  }
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Physically-inspired domain-warped FBM & volumetric light field shader (6 distinct cinema modes)
const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_audio;
uniform vec3 u_accent;
uniform float u_mode;
uniform float u_intensity;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);
  float t = u_time * 0.28;
  float pulse = 1.0 + u_audio * 0.35;

  // Deep obsidian-indigo base studio floor
  vec3 baseDark = vec3(0.024, 0.028, 0.055);
  vec3 secondary = vec3(0.28, 0.22, 0.78); // Subtle iris-violet harmonic
  vec3 col = baseDark;

  if (u_mode < 0.5) {
    // 0: AURORA SILK — Flowing volumetric silk ribbons
    vec2 q = vec2(fbm(p * 1.6 + vec2(0.0, t * 0.7)), fbm(p * 1.6 + vec2(5.2, -t * 0.5)));
    float silk = fbm(p * 2.2 + 2.4 * q + vec2(t * 0.6, 0.0));
    float ribbon = smoothstep(0.28, 0.88, silk);
    float wave = exp(-abs(p.y + 0.18 * sin(p.x * 2.8 + t * 2.2) - (q.x - 0.5) * 0.5) * 3.8);
    col += mix(secondary, u_accent, ribbon) * (ribbon * 0.38 + wave * 0.48 * pulse);
  } else if (u_mode < 1.5) {
    // 1: NEBULA COSMOS — Volumetric deep-space FBM clouds & micro-starlight
    vec2 warp = vec2(fbm(p * 1.9 + t * 0.3), fbm(p * 1.9 - t * 0.25 + 3.1));
    float cloud = fbm(p * 2.8 + warp * 2.2);
    float core = exp(-length(p - vec2(0.18, 0.06)) * 2.1);
    float stars = pow(hash(floor(uv * u_res * 0.5)), 340.0) * (0.5 + 0.5 * sin(u_time * 3.0 + uv.x * 40.0));
    col = vec3(0.015, 0.02, 0.045);
    col += secondary * smoothstep(0.25, 0.85, cloud) * 0.42;
    col += u_accent * (pow(cloud, 2.2) * 0.65 + core * 0.42 * pulse);
    col += vec3(0.9, 0.95, 1.0) * stars * 0.85;
  } else if (u_mode < 2.5) {
    // 2: PLASMA CORE — Convective thermal energy & magnetic filaments
    float r = length(p);
    float angle = atan(p.y, p.x);
    float fil = fbm(vec2(r * 3.2 - t * 1.4, angle * 1.8 + fbm(p * 2.4 + t)));
    float glow = exp(-r * 1.85) * pulse;
    col = vec3(0.03, 0.018, 0.028);
    col += u_accent * (smoothstep(0.3, 0.9, fil) * 0.58 + glow * 0.62);
    col += vec3(1.0, 0.86, 0.52) * pow(glow, 2.6) * 0.55;
  } else if (u_mode < 3.5) {
    // 3: MONSOON FLUID — Refracted liquid caustics & storm light shafts
    vec2 w1 = p * 2.6 + vec2(t * 0.5, t * 0.8);
    vec2 w2 = p * 2.6 - vec2(t * 0.6, -t * 0.4);
    float caustic = abs(fbm(w1) - fbm(w2));
    float ridge = pow(1.0 - clamp(caustic * 2.8, 0.0, 1.0), 4.0);
    float shaft = smoothstep(-0.6, 0.8, uv.y) * (0.5 + 0.5 * sin((p.x + p.y * 0.45) * 5.0 - t * 1.5));
    col = vec3(0.018, 0.036, 0.068);
    col += mix(vec3(0.08, 0.42, 0.72), u_accent, 0.55) * (ridge * 0.46 * pulse + shaft * 0.22);
  } else if (u_mode < 4.5) {
    // 4: PRISM STUDIO — Apple / Linear / Stripe architectural light caustics
    float beam1 = exp(-abs(p.y - p.x * 0.55 + 0.25 * sin(t * 1.3 + p.x * 1.8)) * 3.4);
    float beam2 = exp(-abs(p.y + p.x * 0.42 - 0.22 * cos(t * 1.1 - p.x * 2.1)) * 4.2);
    float grain = (hash(uv * u_time) - 0.5) * 0.018;
    col = vec3(0.028, 0.026, 0.052);
    col += secondary * beam1 * 0.52 * pulse;
    col += u_accent * beam2 * 0.48 * pulse;
    col += vec3(0.85, 0.82, 1.0) * pow(beam1 * beam2, 1.4) * 0.6 + grain;
  } else {
    // 5: GOLDEN ANAMORPHIC — Volumetric God-rays & anamorphic cinema streak
    vec2 src = vec2(0.32, 0.24);
    vec2 dir = p - src;
    float dist = length(dir);
    float rays = 0.5 + 0.5 * sin(atan(dir.y, dir.x) * 9.0 + fbm(p * 2.5 + t) * 4.0);
    float godray = exp(-dist * 1.5) * (0.55 + 0.45 * rays);
    float streak = exp(-abs(p.y - src.y) * 16.0) * exp(-abs(p.x - src.x) * 1.2);
    col = vec3(0.032, 0.024, 0.038);
    col += u_accent * godray * 0.68 * pulse;
    col += vec3(1.0, 0.93, 0.78) * streak * 0.42 * pulse;
  }

  // Soft anamorphic cinema vignette
  float vig = smoothstep(1.38, 0.28, length(p * vec2(0.82, 1.05)));
  col *= mix(0.42, 1.05, vig) * u_intensity;

  // Subtle ACES-like filmic tone curve so highlights never clip harshly
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface GlResources {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uAudio: WebGLUniformLocation | null;
  uAccent: WebGLUniformLocation | null;
  uMode: WebGLUniformLocation | null;
  uIntensity: WebGLUniformLocation | null;
}

export const WebGLShaderBackdrop: React.FC<WebGLShaderBackdropProps> = ({
  shader,
  moodColor,
  audioLevel = 0.35,
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glResRef = useRef<GlResources | null>(null);

  // Render at half internal resolution (960x540 or 540x960) — silky 60fps + instant WebCodecs capture
  const internalW = Math.max(480, Math.round(width * 0.5));
  const internalH = Math.max(480, Math.round(height * 0.5));

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!glResRef.current) {
      const gl = (canvas.getContext('webgl', {
        preserveDrawingBuffer: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
      }) ||
        canvas.getContext('experimental-webgl', {
          preserveDrawingBuffer: true,
        })) as WebGLRenderingContext | null;

      if (gl) {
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

        const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        const prog = gl.createProgram();

        if (vs && fs && prog) {
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);

          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
              gl.STATIC_DRAW
            );
            const posLoc = gl.getAttribLocation(prog, 'a_pos');
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

            glResRef.current = {
              gl,
              program: prog,
              uRes: gl.getUniformLocation(prog, 'u_res'),
              uTime: gl.getUniformLocation(prog, 'u_time'),
              uAudio: gl.getUniformLocation(prog, 'u_audio'),
              uAccent: gl.getUniformLocation(prog, 'u_accent'),
              uMode: gl.getUniformLocation(prog, 'u_mode'),
              uIntensity: gl.getUniformLocation(prog, 'u_intensity'),
            };
          }
        }
      }
    }

    const res = glResRef.current;
    const t = frame / fps;
    const [r, g, b] = hexToRgbNorm(moodColor);

    if (res) {
      const { gl, program } = res;
      gl.viewport(0, 0, internalW, internalH);
      gl.useProgram(program);
      gl.uniform2f(res.uRes, internalW, internalH);
      gl.uniform1f(res.uTime, t);
      gl.uniform1f(res.uAudio, audioLevel);
      gl.uniform3f(res.uAccent, r, g, b);
      gl.uniform1f(res.uMode, shaderModeIndex(shader));
      gl.uniform1f(res.uIntensity, intensity);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.flush();
    } else {
      // Pure 2D Canvas volumetric fallback if headless environment disables WebGL
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#070812';
        ctx.fillRect(0, 0, internalW, internalH);
        const cx = internalW * (0.5 + 0.18 * Math.sin(t * 0.4));
        const cy = internalH * (0.45 + 0.12 * Math.cos(t * 0.35));
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, internalW * 0.65);
        grad.addColorStop(0, `${moodColor}66`);
        grad.addColorStop(0.5, 'rgba(99, 85, 235, 0.18)');
        grad.addColorStop(1, 'rgba(7, 8, 18, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, internalW, internalH);
      }
    }
  }, [frame, fps, shader, moodColor, audioLevel, intensity, internalW, internalH]);

  return (
    <canvas
      ref={canvasRef}
      width={internalW}
      height={internalH}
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
