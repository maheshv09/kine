import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme, SystemNode } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

const NodeGlyph: React.FC<{ kind?: SystemNode['kind']; color: string }> = ({ kind, color }) => {
  const strokeProps = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (kind) {
    case 'client':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <rect x="4" y="2" width="16" height="20" rx="3" {...strokeProps} />
          <line x1="10" y1="18" x2="14" y2="18" {...strokeProps} />
        </svg>
      );
    case 'gateway':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <path d="M12 2L20 6v6c0 5-3.5 8.8-8 10-4.5-1.2-8-5-8-10V6l8-4z" {...strokeProps} />
          <circle cx="12" cy="11" r="2.2" fill={color} />
        </svg>
      );
    case 'db':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <ellipse cx="12" cy="5" rx="8" ry="3" {...strokeProps} />
          <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" {...strokeProps} />
          <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" {...strokeProps} />
        </svg>
      );
    case 'queue':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <rect x="3" y="5" width="4" height="14" rx="1.5" {...strokeProps} />
          <rect x="10" y="5" width="4" height="14" rx="1.5" {...strokeProps} />
          <rect x="17" y="5" width="4" height="14" rx="1.5" {...strokeProps} />
        </svg>
      );
    case 'cache':
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" {...strokeProps} />
        </svg>
      );
    case 'service':
    default:
      return (
        <svg width="26" height="26" viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="7" rx="2" {...strokeProps} />
          <rect x="3" y="13" width="18" height="7" rx="2" {...strokeProps} />
          <circle cx="7" cy="7.5" r="1" fill={color} />
          <circle cx="7" cy="16.5" r="1" fill={color} />
        </svg>
      );
  }
};

export const SystemExplainerScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const headerSpring = spring({ frame, fps, config: springCfg });
  const nodes = (scene.nodes && scene.nodes.length > 0
    ? scene.nodes
    : [
        { id: 'n1', label: 'Client', sublabel: 'HTTPS', kind: 'client' as const },
        { id: 'n2', label: 'Gateway', sublabel: 'Router', kind: 'gateway' as const, highlight: true },
        { id: 'n3', label: 'Ledger', sublabel: 'Commit', kind: 'db' as const },
      ]
  ).slice(0, 4);

  const edges = scene.edges || [];

  // Diagram coordinate space (responsive viewBox)
  const vbW = isVertical ? 940 : isSquare ? 930 : 1720;
  const vbH = isVertical ? 980 : isSquare ? 420 : 410;

  const nodeW = isVertical ? 460 : isSquare ? 210 : Math.min(340, (vbW - 140) / nodes.length - 65);
  const nodeH = isVertical ? 145 : 170;

  const nodePositions = nodes.map((n, idx) => {
    if (isVertical) {
      const gapY = (vbH - nodes.length * nodeH) / Math.max(1, nodes.length - 1);
      const x = vbW / 2 - nodeW / 2 + (idx % 2 === 0 ? -36 : 36);
      const y = idx * (nodeH + Math.max(46, Math.min(100, gapY)));
      return { node: n, x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
    }
    const totalW = nodes.length * nodeW;
    const gapX = nodes.length > 1 ? (vbW - totalW - 40) / (nodes.length - 1) : 0;
    const x = 20 + idx * (nodeW + gapX);
    const y = vbH / 2 - nodeH / 2 + (idx % 2 === 1 ? -18 : 18);
    return { node: n, x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
  });

  const posById = new Map(nodePositions.map((p) => [p.node.id, p]));

  // Build explicit or sequential edges
  const resolvedEdges =
    edges.length > 0
      ? edges
          .map((e) => {
            const a = posById.get(e.from);
            const b = posById.get(e.to);
            return a && b ? { from: a, to: b, label: e.label } : null;
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      : nodePositions.slice(0, -1).map((a, i) => ({
          from: a,
          to: nodePositions[i + 1],
          label: 'Flow',
        }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 36 : 26, height: '100%', justifyContent: 'center' }}>
      {/* Editorial Title + Accent Metric */}
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isVertical ? 'flex-start' : 'flex-end',
          gap: 24,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [28, 0])}px)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ maxWidth: isVertical ? '100%' : '74%' }}>
          <h1
            style={{
              fontFamily: "'Instrument Sans', sans-serif",
              fontSize: isVertical ? 66 : isSquare ? 56 : 70,
              fontWeight: 600,
              lineHeight: 1.04,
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
                fontSize: isVertical ? 28 : 24,
                lineHeight: 1.4,
                color: theme.muted,
                marginTop: 14,
                marginBottom: 0,
                maxWidth: 960,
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
              borderRadius: 22,
              padding: isVertical ? '18px 28px' : '20px 32px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: isVertical ? 'flex-start' : 'flex-end',
              boxShadow: theme.isDark ? 'none' : '0 10px 30px rgba(17,17,19,0.05)',
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 15,
                letterSpacing: '0.1em',
                color: theme.muted,
                textTransform: 'uppercase',
              }}
            >
              {scene.accentMetricLabel || 'THROUGHPUT'}
            </span>
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 54 : 56,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: theme.accent,
                lineHeight: 1.05,
                marginTop: 4,
              }}
            >
              {scene.accentMetric}
            </span>
          </div>
        )}
      </div>

      {/* Animated Architecture SVG Canvas */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          borderRadius: 28,
          padding: isVertical ? 28 : 26,
          boxShadow: theme.isDark ? 'none' : '0 18px 50px rgba(17,17,19,0.04)',
        }}
      >
        <svg viewBox={`0 0 ${vbW} ${vbH}`} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}>
          <defs>
            <filter id="packetGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Animated Bézier Edges & Data Packets */}
          {resolvedEdges.map((edge, eIdx) => {
            const edgeDelay = 14 + eIdx * 10;
            const drawProgress = spring({
              frame: Math.max(0, frame - edgeDelay),
              fps,
              config: { damping: 22, stiffness: 120 },
            });

            const startX = isVertical ? edge.from.cx : edge.from.x + nodeW;
            const startY = isVertical ? edge.from.y + nodeH : edge.from.cy;
            const endX = isVertical ? edge.to.cx : edge.to.x;
            const endY = isVertical ? edge.to.y : edge.to.cy;

            const c1x = isVertical ? startX : startX + (endX - startX) * 0.5;
            const c1y = isVertical ? startY + (endY - startY) * 0.5 : startY;
            const c2x = isVertical ? endX : endX - (endX - startX) * 0.5;
            const c2y = isVertical ? endY - (endY - startY) * 0.5 : endY;

            const d = `M ${startX} ${startY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`;

            // Flowing packet interpolation along cubic Bézier
            const tRaw = ((frame - edgeDelay) % 68) / 68;
            const t = Math.max(0, Math.min(1, tRaw));
            const inv = 1 - t;
            const px =
              inv * inv * inv * startX +
              3 * inv * inv * t * c1x +
              3 * inv * t * t * c2x +
              t * t * t * endX;
            const py =
              inv * inv * inv * startY +
              3 * inv * inv * t * c1y +
              3 * inv * t * t * c2y +
              t * t * t * endY;

            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;

            return (
              <g key={`edge-${eIdx}`} opacity={drawProgress}>
                <path
                  d={d}
                  fill="none"
                  stroke={theme.border}
                  strokeWidth={3.5}
                  strokeDasharray="10 8"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth={2.5}
                  strokeOpacity={0.55}
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - drawProgress}
                />
                {frame > edgeDelay && (
                  <circle
                    cx={px}
                    cy={py}
                    r={7.5}
                    fill={theme.accent}
                    filter="url(#packetGlow)"
                  />
                )}
              </g>
            );
          })}

          {/* Edge Protocol Labels (rendered above paths so curves never cross text) */}
          {resolvedEdges.map((edge, eIdx) => {
            if (!edge.label) return null;
            const edgeDelay = 14 + eIdx * 10;
            const drawProgress = spring({
              frame: Math.max(0, frame - edgeDelay),
              fps,
              config: { damping: 22, stiffness: 120 },
            });
            const startX = isVertical ? edge.from.cx : edge.from.x + nodeW;
            const startY = isVertical ? edge.from.y + nodeH : edge.from.cy;
            const endX = isVertical ? edge.to.cx : edge.to.x;
            const endY = isVertical ? edge.to.y : edge.to.cy;
            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            const labelOffsetY = isVertical ? 0 : eIdx % 2 === 0 ? -24 : 26;

            return (
              <g
                key={`edge-label-${eIdx}`}
                opacity={drawProgress}
                transform={`translate(${midX}, ${midY + labelOffsetY})`}
              >
                <rect
                  x={-68}
                  y={-15}
                  width={136}
                  height={30}
                  rx={15}
                  fill={theme.surface}
                  stroke={theme.border}
                  strokeWidth={1.5}
                />
                <text
                  x={0}
                  y={5}
                  textAnchor="middle"
                  fill={theme.muted}
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 15,
                    fontWeight: 500,
                  }}
                >
                  {edge.label}
                </text>
              </g>
            );
          })}

          {/* System Architecture Nodes */}
          {nodePositions.map(({ node, x, y }, nIdx) => {
            const s = spring({
              frame: Math.max(0, frame - nIdx * 8),
              fps,
              config: springCfg,
            });
            const liftY = interpolate(s, [0, 1], [24, 0]);
            const isHighlighted = Boolean(node.highlight);
            const pulse = isHighlighted ? 1 + Math.sin(frame * 0.12) * 0.014 : 1;

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y + liftY}) scale(${pulse})`}
                opacity={s}
              >
                <rect
                  width={nodeW}
                  height={nodeH}
                  rx={22}
                  fill={isHighlighted ? theme.ink : theme.surfaceAlt}
                  stroke={isHighlighted ? theme.accent : theme.border}
                  strokeWidth={isHighlighted ? 3 : 2}
                />
                {/* Top Icon & Metric Row */}
                <g transform="translate(22, 22)">
                  <rect
                    width={46}
                    height={46}
                    rx={13}
                    fill={isHighlighted ? theme.accent : theme.surface}
                    stroke={isHighlighted ? 'none' : theme.border}
                  />
                  <g transform="translate(10, 10)">
                    <NodeGlyph
                      kind={node.kind}
                      color={isHighlighted ? theme.accentInk : theme.ink}
                    />
                  </g>
                </g>

                {node.metric && (
                  <g transform={`translate(${nodeW - 22}, 30)`}>
                    <rect
                      x={-96}
                      y={-12}
                      width={96}
                      height={32}
                      rx={16}
                      fill={isHighlighted ? 'rgba(255,255,255,0.14)' : theme.accentSoft}
                    />
                    <text
                      x={-48}
                      y={9}
                      textAnchor="middle"
                      fill={isHighlighted ? theme.accentInk : theme.accent}
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 15,
                        fontWeight: 600,
                      }}
                    >
                      {node.metric}
                    </text>
                  </g>
                )}

                <text
                  x={22}
                  y={nodeH - 52}
                  fill={isHighlighted ? theme.bg : theme.ink}
                  style={{
                    fontFamily: "'Instrument Sans', sans-serif",
                    fontSize: isSquare ? 22 : 26,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text
                    x={22}
                    y={nodeH - 22}
                    fill={isHighlighted ? 'rgba(250,248,244,0.72)' : theme.muted}
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isSquare ? 15 : 17,
                    }}
                  >
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Monospace Code / Callout Footer */}
      {(scene.codeSnippet || scene.callout) && (
        <div
          style={{
            backgroundColor: theme.isDark ? theme.surfaceAlt : '#161619',
            color: '#FAF8F4',
            borderRadius: 18,
            padding: isVertical ? '22px 26px' : '18px 28px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            borderLeft: `5px solid ${theme.accent}`,
            opacity: spring({ frame: Math.max(0, frame - 26), fps, config: springCfg }),
          }}
        >
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
              color: theme.accent,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {scene.codeSnippet ? 'PAYLOAD >' : 'INSIGHT >'}
          </span>
          <span
            style={{
              fontFamily: scene.codeSnippet ? "'JetBrains Mono', monospace" : "'Inter', sans-serif",
              fontSize: isVertical ? 20 : 21,
              color: '#FAF8F4',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: isVertical ? 'normal' : 'nowrap',
            }}
          >
            {scene.codeSnippet || scene.callout}
          </span>
        </div>
      )}
    </div>
  );
};
