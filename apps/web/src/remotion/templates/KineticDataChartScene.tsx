import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

export const KineticDataChartScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const headerSpring = spring({ frame, fps, config: springCfg });
  const data = (
    scene.chartData && scene.chartData.length > 0
      ? scene.chartData
      : [
          { label: '2023', value: 24, displayValue: '24' },
          { label: '2024', value: 52, displayValue: '52', delta: '+116%' },
          { label: '2025', value: 84, displayValue: '84', delta: '+61%' },
          { label: '2026', value: 118, displayValue: '118', delta: '+40%', highlight: true },
        ]
  ).slice(0, 7);

  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const isLine = scene.chartType === 'line';

  // Line chart SVG coordinates
  const svgW = isVertical ? 900 : 1560;
  const svgH = isVertical ? 560 : 390;
  const padL = 60;
  const padR = 60;
  const padT = 64;
  const padB = 64;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const linePoints = data.map((d, i) => {
    const x = padL + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
    const y = padT + plotH - (Math.max(0, d.value) / maxVal) * plotH;
    return { x, y, datum: d };
  });

  const linePath = linePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');
  const areaPath =
    linePoints.length > 1
      ? `${linePath} L ${linePoints[linePoints.length - 1].x} ${padT + plotH} L ${linePoints[0].x} ${padT + plotH} Z`
      : '';

  const lineDraw = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 24, stiffness: 85 } });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 34 : 24, height: '100%', justifyContent: 'center' }}>
      {/* Editorial Header + Big Metric Callout */}
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isVertical ? 'flex-start' : 'flex-end',
          gap: 20,
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ maxWidth: isVertical ? '100%' : '74%' }}>
          <h1
            style={{
              fontFamily: "'Instrument Sans', sans-serif",
              fontSize: isVertical ? 64 : isSquare ? 54 : 68,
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
                fontSize: isVertical ? 28 : 24,
                lineHeight: 1.38,
                color: theme.muted,
                marginTop: 12,
                marginBottom: 0,
              }}
            >
              {scene.subheadline}
            </p>
          )}
        </div>

        {scene.accentMetric && (
          <div
            style={{
              backgroundColor: theme.ink,
              color: theme.bg,
              borderRadius: 22,
              padding: '20px 30px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: isVertical ? 'flex-start' : 'flex-end',
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 15,
                letterSpacing: '0.1em',
                opacity: 0.72,
              }}
            >
              {scene.accentMetricLabel || 'KEY STAT'}
            </span>
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: 54,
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

      {/* Main Chart Card */}
      <div
        style={{
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          borderRadius: 28,
          padding: isVertical ? '42px 32px' : '38px 46px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          boxShadow: theme.isDark ? 'none' : '0 18px 48px rgba(17,17,19,0.04)',
        }}
      >
        {isLine ? (
          <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
            <defs>
              <linearGradient id="kineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.accent} stopOpacity="0.28" />
                <stop offset="100%" stopColor={theme.accent} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[0, 0.25, 0.5, 0.75, 1].map((g) => (
              <line
                key={g}
                x1={padL}
                x2={svgW - padR}
                y1={padT + plotH * g}
                y2={padT + plotH * g}
                stroke={theme.border}
                strokeDasharray="6 6"
              />
            ))}
            {areaPath && <path d={areaPath} fill="url(#kineAreaGrad)" opacity={lineDraw} />}
            <path
              d={linePath}
              fill="none"
              stroke={theme.accent}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - lineDraw}
            />
            {linePoints.map((pt, idx) => {
              const dotSpring = spring({ frame: Math.max(0, frame - 14 - idx * 8), fps, config: springCfg });
              const animatedNum = Math.round(pt.datum.value * dotSpring * 10) / 10;
              const labelText =
                dotSpring > 0.94 && pt.datum.displayValue
                  ? pt.datum.displayValue
                  : `${animatedNum}${scene.unit || ''}`;

              return (
                <g key={pt.datum.label} opacity={dotSpring}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.datum.highlight ? 13 : 9}
                    fill={pt.datum.highlight ? theme.accent : theme.surface}
                    stroke={theme.accent}
                    strokeWidth={4}
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 24}
                    textAnchor="middle"
                    fill={pt.datum.highlight ? theme.accent : theme.ink}
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isVertical ? 26 : 24,
                      fontWeight: 600,
                    }}
                  >
                    {labelText}
                  </text>
                  <text
                    x={pt.x}
                    y={padT + plotH + 42}
                    textAnchor="middle"
                    fill={theme.muted}
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isVertical ? 24 : 22,
                    }}
                  >
                    {pt.datum.label}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: isVertical ? 18 : 28,
              height: isVertical ? 540 : isSquare ? 340 : 370,
              paddingTop: 56,
              borderBottom: `2px solid ${theme.border}`,
              paddingBottom: 16,
            }}
          >
            {data.map((item, idx) => {
              const barSpring = spring({
                frame: Math.max(0, frame - 8 - idx * 7),
                fps,
                config: springCfg,
              });
              const targetPct = Math.max(10, (Math.abs(item.value) / maxVal) * 100);
              const heightPct = targetPct * barSpring;
              const rollingVal = Math.round(item.value * barSpring * 10) / 10;
              const display =
                barSpring > 0.94 && item.displayValue
                  ? item.displayValue
                  : `${rollingVal}${scene.unit || ''}`;

              return (
                <div
                  key={`${item.label}-${idx}`}
                  style={{
                    flex: 1,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  {item.delta && (
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: isVertical ? 18 : 16,
                        fontWeight: 600,
                        color: theme.positive,
                        backgroundColor: theme.isDark ? 'rgba(52,211,153,0.14)' : '#EAF7EE',
                        padding: '4px 10px',
                        borderRadius: 999,
                        opacity: barSpring,
                      }}
                    >
                      {item.delta}
                    </span>
                  )}
                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isVertical ? 26 : 24,
                      fontWeight: 600,
                      color: item.highlight ? theme.accent : theme.ink,
                    }}
                  >
                    {display}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 160,
                      height: `${heightPct}%`,
                      borderRadius: '18px 18px 6px 6px',
                      backgroundColor: item.highlight ? theme.accent : theme.ink,
                      opacity: item.highlight ? 1 : 0.84,
                      transition: 'none',
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isVertical ? 22 : 20,
                      color: theme.muted,
                      marginTop: 6,
                    }}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Takeaway & Editorial Source Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            paddingTop: 4,
          }}
        >
          {scene.callout ? (
            <span
              style={{
                fontSize: isVertical ? 23 : 21,
                fontWeight: 500,
                color: theme.ink,
                backgroundColor: theme.accentSoft,
                padding: '10px 18px',
                borderRadius: 12,
              }}
            >
              {scene.callout}
            </span>
          ) : (
            <span />
          )}
          {scene.sourceLabel && (
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 16,
                color: theme.muted,
              }}
            >
              {scene.sourceLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
