import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, MotionElement, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

interface Pt {
  x: number;
  y: number;
}

type PathSegment =
  | { kind: 'line'; p0: Pt; p1: Pt; len: number }
  | { kind: 'quad'; p0: Pt; p1: Pt; p2: Pt; len: number }
  | { kind: 'cubic'; p0: Pt; p1: Pt; p2: Pt; p3: Pt; len: number };

function dist(a: Pt, b: Pt): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function evalSeg(seg: PathSegment, t: number): Pt {
  const u = 1 - t;
  if (seg.kind === 'line') {
    return {
      x: seg.p0.x + (seg.p1.x - seg.p0.x) * t,
      y: seg.p0.y + (seg.p1.y - seg.p0.y) * t,
    };
  }
  if (seg.kind === 'quad') {
    return {
      x: u * u * seg.p0.x + 2 * u * t * seg.p1.x + t * t * seg.p2.x,
      y: u * u * seg.p0.y + 2 * u * t * seg.p1.y + t * t * seg.p2.y,
    };
  }
  return {
    x:
      u * u * u * seg.p0.x +
      3 * u * u * t * seg.p1.x +
      3 * u * t * t * seg.p2.x +
      t * t * t * seg.p3.x,
    y:
      u * u * u * seg.p0.y +
      3 * u * u * t * seg.p1.y +
      3 * u * t * t * seg.p2.y +
      t * t * t * seg.p3.y,
  };
}

function parseSvgPathSegments(d: string): PathSegment[] {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return [];

  const segs: PathSegment[] = [];
  let i = 0;
  let cmd = '';
  let cur: Pt = { x: 0, y: 0 };
  let start: Pt = { x: 0, y: 0 };

  const nextNum = (): number => {
    const val = Number(tokens[i++]);
    return Number.isFinite(val) ? val : 0;
  };

  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
    }
    const isRel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'M') {
      const x = nextNum() + (isRel ? cur.x : 0);
      const y = nextNum() + (isRel ? cur.y : 0);
      cur = { x, y };
      start = { x, y };
      cmd = isRel ? 'l' : 'L';
    } else if (upper === 'L') {
      const x = nextNum() + (isRel ? cur.x : 0);
      const y = nextNum() + (isRel ? cur.y : 0);
      const p1 = { x, y };
      segs.push({ kind: 'line', p0: { ...cur }, p1, len: Math.max(1, dist(cur, p1)) });
      cur = p1;
    } else if (upper === 'H') {
      const x = nextNum() + (isRel ? cur.x : 0);
      const p1 = { x, y: cur.y };
      segs.push({ kind: 'line', p0: { ...cur }, p1, len: Math.max(1, dist(cur, p1)) });
      cur = p1;
    } else if (upper === 'V') {
      const y = nextNum() + (isRel ? cur.y : 0);
      const p1 = { x: cur.x, y };
      segs.push({ kind: 'line', p0: { ...cur }, p1, len: Math.max(1, dist(cur, p1)) });
      cur = p1;
    } else if (upper === 'Q') {
      const cx = nextNum() + (isRel ? cur.x : 0);
      const cy = nextNum() + (isRel ? cur.y : 0);
      const x = nextNum() + (isRel ? cur.x : 0);
      const y = nextNum() + (isRel ? cur.y : 0);
      const p1 = { x: cx, y: cy };
      const p2 = { x, y };
      const len = Math.max(1, (dist(cur, p1) + dist(p1, p2) + dist(cur, p2)) * 0.5);
      segs.push({ kind: 'quad', p0: { ...cur }, p1, p2, len });
      cur = p2;
    } else if (upper === 'C') {
      const c1x = nextNum() + (isRel ? cur.x : 0);
      const c1y = nextNum() + (isRel ? cur.y : 0);
      const c2x = nextNum() + (isRel ? cur.x : 0);
      const c2y = nextNum() + (isRel ? cur.y : 0);
      const x = nextNum() + (isRel ? cur.x : 0);
      const y = nextNum() + (isRel ? cur.y : 0);
      const p1 = { x: c1x, y: c1y };
      const p2 = { x: c2x, y: c2y };
      const p3 = { x, y };
      const len = Math.max(1, (dist(cur, p1) + dist(p1, p2) + dist(p2, p3) + dist(cur, p3)) * 0.5);
      segs.push({ kind: 'cubic', p0: { ...cur }, p1, p2, p3, len });
      cur = p3;
    } else if (upper === 'Z') {
      if (dist(cur, start) > 0.5) {
        segs.push({ kind: 'line', p0: { ...cur }, p1: { ...start }, len: dist(cur, start) });
      }
      cur = { ...start };
    } else {
      i++;
    }
  }
  return segs;
}

function samplePathAt(segs: PathSegment[], totalLen: number, tRaw: number): Pt {
  if (segs.length === 0) return { x: 500, y: 280 };
  const t = ((tRaw % 1) + 1) % 1;
  let target = t * totalLen;
  for (const seg of segs) {
    if (target <= seg.len) {
      return evalSeg(seg, seg.len > 0 ? target / seg.len : 0);
    }
    target -= seg.len;
  }
  const last = segs[segs.length - 1];
  return evalSeg(last, 1);
}

function getElementPivot(el: MotionElement): Pt {
  if (el.originX !== undefined && el.originY !== undefined) {
    return { x: el.originX, y: el.originY };
  }
  if (el.cx !== undefined && el.cy !== undefined) {
    return { x: el.cx, y: el.cy };
  }
  if (el.x !== undefined && el.y !== undefined) {
    return {
      x: el.x + (el.width ?? 0) / 2,
      y: el.y + (el.height ?? 0) / 2,
    };
  }
  if (el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
    return { x: (el.x1 + el.x2) / 2, y: (el.y1 + el.y2) / 2 };
  }
  if (el.points) {
    const nums = el.points.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
    if (nums.length >= 2) {
      let sx = 0;
      let sy = 0;
      const count = Math.floor(nums.length / 2);
      for (let i = 0; i < count; i++) {
        sx += nums[i * 2];
        sy += nums[i * 2 + 1];
      }
      return { x: sx / count, y: sy / count };
    }
  }
  return { x: 500, y: 280 };
}

export const AnimatedSceneTemplate: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const stage = scene.motionStage;
  const elements = stage?.elements ?? [];

  // Pre-parse SVG paths for flow-along elements deterministically
  const parsedPaths = useMemo(() => {
    const map = new Map<string, { segs: PathSegment[]; totalLen: number }>();
    for (const el of elements) {
      if (el.anim === 'flow-along' && el.d) {
        const segs = parseSvgPathSegments(el.d);
        const totalLen = segs.reduce((acc, s) => acc + s.len, 0) || 1;
        map.set(el.id, { segs, totalLen });
      }
    }
    return map;
  }, [elements]);

  const headerSpring = spring({ frame, fps, config: springCfg });
  const stageSpring = spring({ frame: Math.max(0, frame - 4), fps, config: springCfg });

  const backdropFrom = stage?.backdropFrom || (theme.isDark ? '#0B1220' : '#111827');
  const backdropTo = stage?.backdropTo || (theme.isDark ? '#18243A' : '#1E293B');
  const accentGlow = stage?.accentGlowColor || theme.accent;

  const renderElement = (el: MotionElement, idx: number) => {
    const delayFrames = Math.round((el.delaySec ?? 0) * fps);
    const localFrame = Math.max(0, frame - delayFrames);
    const elapsedSec = localFrame / fps;
    const speed = el.speed ?? 1;
    const amp = el.amplitude ?? 18;
    const baseOpacity = el.opacity ?? 1;
    const pivot = getElementPivot(el);
    const anim = el.anim ?? 'pop-in';

    const enterSpring = spring({
      frame: Math.max(0, frame - Math.min(delayFrames, 24) - Math.min(idx, 10) * 2),
      fps,
      config: springCfg,
    });

    let transform = '';
    let opacity = baseOpacity;
    let strokeDashoffset: number | undefined;
    let pathLengthAttr: number | undefined;
    let computedDasharray = el.strokeDasharray;

    switch (anim) {
      case 'none':
        break;
      case 'fade-in': {
        opacity = baseOpacity * enterSpring;
        const dy = interpolate(enterSpring, [0, 1], [12, 0]);
        transform = `translate(0, ${dy.toFixed(2)})`;
        break;
      }
      case 'pop-in': {
        opacity = baseOpacity * enterSpring;
        const s = interpolate(enterSpring, [0, 1], [0.74, 1]);
        transform = `translate(${pivot.x}, ${pivot.y}) scale(${s.toFixed(4)}) translate(${-pivot.x}, ${-pivot.y})`;
        break;
      }
      case 'draw': {
        const drawProg = spring({
          frame: localFrame,
          fps,
          config: { damping: 24, stiffness: 80 },
        });
        pathLengthAttr = 1;
        computedDasharray = '1';
        strokeDashoffset = 1 - drawProg;
        opacity = baseOpacity * Math.min(1, drawProg * 2.5);
        break;
      }
      case 'spin': {
        const deg = (elapsedSec * speed * 95) % 360;
        opacity = baseOpacity * Math.min(1, enterSpring * 1.4);
        transform = `rotate(${deg.toFixed(2)} ${pivot.x} ${pivot.y})`;
        break;
      }
      case 'pulse': {
        const wave = Math.sin(elapsedSec * speed * Math.PI * 1.8);
        const scale = 1 + wave * (amp / 150);
        opacity = baseOpacity * (0.86 + wave * 0.14) * enterSpring;
        transform = `translate(${pivot.x}, ${pivot.y}) scale(${scale.toFixed(4)}) translate(${-pivot.x}, ${-pivot.y})`;
        break;
      }
      case 'float': {
        const dy = Math.sin(elapsedSec * speed * Math.PI * 1.35 + idx * 0.7) * amp;
        const dx = Math.cos(elapsedSec * speed * Math.PI * 0.7 + idx) * (amp * 0.22);
        opacity = baseOpacity * enterSpring;
        transform = `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`;
        break;
      }
      case 'slide-x': {
        const dx = Math.sin(elapsedSec * speed * Math.PI) * amp;
        opacity = baseOpacity * enterSpring;
        transform = `translate(${dx.toFixed(2)}, 0)`;
        break;
      }
      case 'slide-y': {
        // Continuous rising loop for bubbles/steam (large negative amplitude), oscillating for pistons/control rods
        if (amp <= -35) {
          const cycle = (elapsedSec * speed * 0.45) % 1;
          const dy = cycle * amp;
          const edgeFade = Math.sin(cycle * Math.PI);
          opacity = baseOpacity * edgeFade;
          transform = `translate(0, ${dy.toFixed(2)})`;
        } else {
          const dy = Math.sin(elapsedSec * speed * Math.PI) * amp;
          opacity = baseOpacity * enterSpring;
          transform = `translate(0, ${dy.toFixed(2)})`;
        }
        break;
      }
      case 'orbit': {
        const ox = el.originX ?? 500;
        const oy = el.originY ?? 280;
        const radius = el.orbitRadius ?? 130;
        const angle = elapsedSec * speed * Math.PI * 1.15 + idx * 1.2;
        const targetX = ox + Math.cos(angle) * radius;
        const targetY = oy + Math.sin(angle) * radius;
        const dx = targetX - (el.cx ?? ox);
        const dy = targetY - (el.cy ?? oy);
        opacity = baseOpacity * enterSpring;
        transform = `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`;
        break;
      }
      case 'radiate': {
        const cycle = (elapsedSec * speed * 0.65) % 1;
        const baseR = Math.max(18, el.r ?? 40);
        const maxScale = 1 + Math.abs(amp) / baseR;
        const s = 1 + cycle * (maxScale - 1);
        opacity = baseOpacity * (1 - cycle) * Math.min(1, cycle * 8);
        transform = `translate(${pivot.x}, ${pivot.y}) scale(${s.toFixed(4)}) translate(${-pivot.x}, ${-pivot.y})`;
        break;
      }
      case 'flow-along': {
        opacity = baseOpacity * enterSpring;
        break;
      }
    }

    const commonProps = {
      fill: el.fill ?? 'none',
      stroke: el.stroke,
      strokeWidth: el.strokeWidth,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      strokeDasharray: computedDasharray,
      strokeDashoffset,
      pathLength: pathLengthAttr,
      filter: el.glow ? 'url(#kineStageGlow)' : undefined,
    };

    let shapeNode: React.ReactNode = null;
    switch (el.type) {
      case 'path':
        shapeNode = el.d ? <path d={el.d} {...commonProps} /> : null;
        break;
      case 'circle':
        shapeNode = (
          <circle cx={el.cx ?? 500} cy={el.cy ?? 280} r={el.r ?? 24} {...commonProps} />
        );
        break;
      case 'ellipse':
        shapeNode = (
          <ellipse
            cx={el.cx ?? 500}
            cy={el.cy ?? 280}
            rx={el.rx ?? 40}
            ry={el.ry ?? 24}
            {...commonProps}
          />
        );
        break;
      case 'rect':
        shapeNode = (
          <rect
            x={el.x ?? 450}
            y={el.y ?? 240}
            width={el.width ?? 100}
            height={el.height ?? 80}
            rx={el.rx ?? 0}
            ry={el.ry}
            {...commonProps}
          />
        );
        break;
      case 'polygon':
        shapeNode = el.points ? <polygon points={el.points} {...commonProps} /> : null;
        break;
      case 'line':
        shapeNode = (
          <line
            x1={el.x1 ?? 100}
            y1={el.y1 ?? 280}
            x2={el.x2 ?? 900}
            y2={el.y2 ?? 280}
            {...commonProps}
          />
        );
        break;
      case 'text':
        shapeNode = el.text ? (
          <text
            x={el.x ?? 500}
            y={el.y ?? 280}
            fill={el.fill ?? '#F8FAFC'}
            textAnchor={el.textAnchor ?? 'middle'}
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: el.fontSize ?? 16,
              fontWeight: el.fontWeight ?? 600,
              letterSpacing: '0.06em',
            }}
          >
            {el.text}
          </text>
        ) : null;
        break;
    }

    // Flowing animated particles along any flow-along path
    let flowParticles: React.ReactNode = null;
    if (anim === 'flow-along' && el.d) {
      const parsed = parsedPaths.get(el.id);
      if (parsed && parsed.segs.length > 0) {
        const count = el.particleCount ?? 4;
        const pColor = el.particleColor || el.stroke || '#38BDF8';
        const pRadius = el.particleRadius ?? 7;

        flowParticles = Array.from({ length: count }).map((_, pIdx) => {
          const t = (elapsedSec * speed * 0.42 + pIdx / count) % 1;
          const pt = samplePathAt(parsed.segs, parsed.totalLen, t);
          return (
            <circle
              key={`${el.id}-p-${pIdx}`}
              cx={pt.x}
              cy={pt.y}
              r={pRadius}
              fill={pColor}
              filter="url(#kineStageGlow)"
            />
          );
        });
      }
    }

    return (
      <g key={`${el.id}-${idx}`} opacity={opacity} transform={transform || undefined}>
        {shapeNode}
        {flowParticles}
      </g>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: isVertical ? 28 : 20,
        height: '100%',
        justifyContent: 'center',
      }}
    >
      {/* Compact Editorial Title + Hero Stat Row */}
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isVertical ? 'flex-start' : 'flex-end',
          gap: 18,
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [22, 0])}px)`,
        }}
      >
        <div style={{ maxWidth: isVertical ? '100%' : '76%' }}>
          <h1
            style={{
              fontFamily: "'Instrument Sans', sans-serif",
              fontSize: isVertical ? 58 : isSquare ? 46 : 56,
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: '-0.04em',
              margin: 0,
              color: theme.ink,
            }}
          >
            {scene.headline}
          </h1>
          {scene.subheadline && (
            <p
              style={{
                fontSize: isVertical ? 26 : 21,
                lineHeight: 1.36,
                color: theme.muted,
                marginTop: 10,
                marginBottom: 0,
                maxWidth: 1020,
              }}
            >
              {scene.subheadline}
            </p>
          )}
        </div>

        {scene.accentMetric && (
          <div
            style={{
              backgroundColor: theme.surface,
              border: `1.5px solid ${theme.border}`,
              borderRadius: 20,
              padding: isVertical ? '14px 24px' : '14px 26px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: isVertical ? 'flex-start' : 'flex-end',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13,
                letterSpacing: '0.1em',
                color: theme.muted,
              }}
            >
              {scene.accentMetricLabel || 'METRIC'}
            </span>
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 44 : 46,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: theme.accent,
                lineHeight: 1.05,
                marginTop: 2,
              }}
            >
              {scene.accentMetric}
            </span>
          </div>
        )}
      </div>

      {/* FULL-BLEED CINEMATIC 60FPS ANIMATED VECTOR STAGE */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          width: '100%',
          borderRadius: 28,
          overflow: 'hidden',
          border: `1.5px solid ${theme.border}`,
          background: `linear-gradient(145deg, ${backdropFrom} 0%, ${backdropTo} 100%)`,
          boxShadow: theme.isDark
            ? '0 24px 60px rgba(0,0,0,0.45)'
            : '0 22px 60px rgba(17,17,19,0.1)',
          opacity: stageSpring,
          transform: `scale(${interpolate(stageSpring, [0, 1], [0.97, 1])})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid meet"
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <defs>
            <filter id="kineStageGlow" x="-45%" y="-45%" width="190%" height="190%">
              <feGaussianBlur stdDeviation="5.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="kineAmbientGlow" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor={accentGlow} stopOpacity="0.18" />
              <stop offset="100%" stopColor={accentGlow} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle blueprint dots + ambient focal light */}
          <rect x="0" y="0" width="1000" height="560" fill="url(#kineAmbientGlow)" />
          {Array.from({ length: 14 }).map((_, i) => {
            const sx = ((i * 197 + 60) % 920) + 40;
            const sy = ((i * 131 + 45) % 460) + 40;
            const driftY = Math.sin(frame / 45 + i) * 7;
            return (
              <circle
                key={`dust-${i}`}
                cx={sx}
                cy={sy + driftY}
                r={i % 3 === 0 ? 2.4 : 1.5}
                fill="#94A3B8"
                opacity={0.22}
              />
            );
          })}

          {/* Bespoke AI-Directed Animated Illustration Layers */}
          {elements.map((el, idx) => renderElement(el, idx))}
        </svg>

        {/* Top-Right Caption Pill (never overlaps bottom Remotion scrubber bar) */}
        {(stage?.caption || scene.callout) && (
          <div
            style={{
              position: 'absolute',
              top: 16,
              right: 20,
              backgroundColor: 'rgba(11, 17, 32, 0.78)',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              backdropFilter: 'blur(8px)',
              borderRadius: 999,
              padding: '7px 16px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: isVertical ? 15 : 14,
              color: '#E2E8F0',
              letterSpacing: '0.04em',
            }}
          >
            {stage?.caption || scene.callout}
          </div>
        )}
      </div>
    </div>
  );
};
