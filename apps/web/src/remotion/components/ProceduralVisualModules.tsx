import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AtmosphereVfx, VisualModule } from '@kine/shared';

interface ModuleProps {
  module: Exclude<VisualModule, 'none'>;
  moodColor: string;
  atmosphere?: AtmosphereVfx;
  metric?: string;
  metricLabel?: string;
  headline?: string;
}

/** 1. Johnny Harris / Vox Animated Relief Map of India (Summer Heat, Monsoon Winds, Himalayan Winter) */
const IndiaSeasonsMapModule: React.FC<{
  frame: number;
  fps: number;
  moodColor: string;
  atmosphere?: AtmosphereVfx;
}> = ({ frame, fps, moodColor, atmosphere }) => {
  const t = frame / fps;
  const isMonsoon = atmosphere === 'rain';
  const isWinter = atmosphere === 'snow';
  const isSummer = !isMonsoon && !isWinter;

  const mapReveal = spring({ frame, fps, config: { damping: 20, stiffness: 110 } });

  // Clean stylized silhouette of India (centered cleanly inside 1000x560)
  const indiaPath =
    'M 465 55 L 515 62 L 545 92 L 526 128 L 560 156 L 615 178 L 672 172 L 718 195 L 692 232 L 664 220 L 638 242 L 610 264 L 580 315 L 548 378 L 515 445 L 494 492 L 474 468 L 454 405 L 430 335 L 414 282 L 372 260 L 366 232 L 402 222 L 380 185 L 418 145 L 444 102 Z';

  // Sweeping Southwest Monsoon curved wind streams from Arabian Sea & Bay of Bengal
  const windPaths = [
    { d: 'M 210 420 Q 320 355 448 310 Q 515 280 568 210', color: '#38BDF8' },
    { d: 'M 250 470 Q 370 400 472 360 Q 545 320 618 235', color: '#7DD3FC' },
    { d: 'M 745 435 Q 675 350 622 250 Q 585 205 510 185', color: '#38BDF8' },
  ];

  // Sample quadratic/cubic approximations for wind droplets
  const evalQuad = (p0: [number, number], p1: [number, number], p2: [number, number], u: number) => {
    const inv = 1 - u;
    return {
      x: inv * inv * p0[0] + 2 * inv * u * p1[0] + u * u * p2[0],
      y: inv * inv * p0[1] + 2 * inv * u * p1[1] + u * u * p2[1],
    };
  };

  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <radialGradient id="mapThermal" cx="44%" cy="38%" r="36%">
          <stop offset="0%" stopColor={isSummer ? '#F97316' : isMonsoon ? '#0EA5E9' : '#93C5FD'} stopOpacity="0.65" />
          <stop offset="100%" stopColor={moodColor} stopOpacity="0" />
        </radialGradient>
        <filter id="mapGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Latitude / Longitude Cartographic Grid */}
      {[120, 220, 320, 420].map((y) => (
        <line key={`lat-${y}`} x1="80" x2="920" y1={y} y2={y} stroke="rgba(148,163,184,0.12)" strokeDasharray="5 8" />
      ))}
      {[200, 350, 500, 650, 800].map((x) => (
        <line key={`lon-${x}`} x1={x} x2={x} y1="40" y2="520" stroke="rgba(148,163,184,0.12)" strokeDasharray="5 8" />
      ))}

      {/* Ocean Labels */}
      <text x="235" y="395" fill="rgba(148,163,184,0.45)" fontSize="14" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.16em">
        ARABIAN SEA
      </text>
      <text x="655" y="395" fill="rgba(148,163,184,0.45)" fontSize="14" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.16em">
        BAY OF BENGAL
      </text>

      {/* Stylized India Relief Silhouette */}
      <g
        opacity={mapReveal}
        transform={`translate(500 280) scale(${interpolate(mapReveal, [0, 1], [0.88, 1])}) translate(-500 -280)`}
      >
        <path
          d={indiaPath}
          fill="#162238"
          stroke={moodColor}
          strokeWidth="3.5"
          filter="url(#mapGlow)"
        />
        <path d={indiaPath} fill="url(#mapThermal)" />

        {/* Himalayan Mountain Range Arc along North */}
        <path
          d="M 442 105 Q 515 72 605 162 Q 660 185 706 196"
          fill="none"
          stroke={isWinter ? '#FFFFFF' : '#94A3B8'}
          strokeWidth={isWinter ? 5 : 2.5}
          strokeDasharray={isWinter ? 'none' : '6 6'}
          filter={isWinter ? 'url(#mapGlow)' : undefined}
        />

        {/* Summer: Pulsing Rajasthan Thermal Low-Pressure Engine */}
        {isSummer && (
          <g>
            {[0, 0.33, 0.66].map((offset, idx) => {
              const cyc = (t * 0.65 + offset) % 1;
              return (
                <circle
                  key={idx}
                  cx="438"
                  cy="215"
                  r={22 + cyc * 95}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3"
                  opacity={(1 - cyc) * 0.85}
                />
              );
            })}
            <circle cx="438" cy="215" r="24" fill="#F97316" filter="url(#mapGlow)" />
            <text x="438" y="176" textAnchor="middle" fill="#FEF08A" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
              THAR THERMAL LOW · 45°C
            </text>
          </g>
        )}

        {/* Monsoon: Animated Sweeping Wind Currents & Moisture Droplets */}
        {isMonsoon && (
          <g>
            {windPaths.map((wp, idx) => {
              const draw = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 22, stiffness: 90 } });
              return (
                <path
                  key={idx}
                  d={wp.d}
                  fill="none"
                  stroke={wp.color}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="10 8"
                  opacity={draw * 0.85}
                  filter="url(#mapGlow)"
                />
              );
            })}
            {Array.from({ length: 10 }).map((_, i) => {
              const u = (t * 0.55 + i * 0.1) % 1;
              const p =
                i % 2 === 0
                  ? evalQuad([210, 420], [360, 345], [568, 210], u)
                  : evalQuad([745, 435], [645, 310], [510, 185], u);
              return (
                <circle key={i} cx={p.x} cy={p.y} r="6.5" fill="#E0F2FE" filter="url(#mapGlow)" />
              );
            })}
            <text x="515" y="345" textAnchor="middle" fill="#BAE6FD" fontSize="15" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
              SW MONSOON SURGE
            </text>
          </g>
        )}

        {/* Winter: Glowing Cold Front & Himalayan Snow Peaks */}
        {isWinter && (
          <g>
            {[
              [482, 82],
              [525, 108],
              [568, 146],
              [620, 174],
            ].map(([px, py], idx) => (
              <g key={idx}>
                <circle
                  cx={px}
                  cy={py}
                  r={10 + Math.sin(t * 3 + idx) * 4}
                  fill="#E0F2FE"
                  opacity="0.7"
                  filter="url(#mapGlow)"
                />
                <polygon
                  points={`${px},${py - 16} ${px - 14},${py + 10} ${px + 14},${py + 10}`}
                  fill="#FFFFFF"
                />
              </g>
            ))}
            <text x="530" y="64" textAnchor="middle" fill="#E0F2FE" fontSize="15" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
              HIMALAYAN SNOW FRONT
            </text>
          </g>
        )}

        {/* Key City Telemetry Pins */}
        {[
          { name: 'DELHI', x: 486, y: 174 },
          { name: 'MUMBAI', x: 428, y: 310 },
          { name: 'KERALA', x: 468, y: 446 },
        ].map((city, idx) => (
          <g key={city.name} opacity={spring({ frame: Math.max(0, frame - 14 - idx * 6), fps })}>
            <circle cx={city.x} cy={city.y} r="5.5" fill="#FFFFFF" stroke={moodColor} strokeWidth="3" />
            <text
              x={city.x + 12}
              y={city.y + 4}
              fill="#E2E8F0"
              fontSize="12"
              fontWeight="600"
              fontFamily="'JetBrains Mono', monospace"
            >
              {city.name}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};

/** 2. 60fps Physics-Driven Nuclear Fission & Cutaway Turbine Simulation */
const NuclearFissionModule: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const t = frame / fps;
  // Repeating 3.2-second fission collision cycle
  const cycle = (t % 3.2) / 3.2;
  const hitMoment = 0.32;
  const preHit = Math.min(1, cycle / hitMoment);
  const postHit = Math.max(0, (cycle - hitMoment) / (1 - hitMoment));

  const incomingX = interpolate(preHit, [0, 1], [85, 295]);
  const splitOffset = interpolate(postHit, [0, 1], [0, 92], { easing: Easing.out(Easing.cubic) });
  const shockR = 32 + postHit * 185;
  const shockOpacity = postHit > 0 ? Math.max(0, 1 - postHit * 1.15) : 0;
  const turbineDeg = (t * 240) % 360;
  const rodOffset = Math.sin(t * 1.7) * 26;

  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <filter id="nucGlow" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* LEFT HALF: LIVE URANIUM-235 FISSION PHYSICS */}
      <circle cx="305" cy="275" r="145" fill="none" stroke="rgba(56,189,248,0.22)" strokeDasharray="6 8" />
      {/* Expanding Fission Plasma Shockwaves */}
      {postHit > 0 && (
        <>
          <circle cx="305" cy="275" r={shockR} fill="none" stroke="#F97316" strokeWidth="5" opacity={shockOpacity} filter="url(#nucGlow)" />
          <circle cx="305" cy="275" r={shockR * 0.72} fill="none" stroke="#FEF08A" strokeWidth="3" opacity={shockOpacity} />
        </>
      )}

      {/* Incoming Neutron */}
      {cycle < hitMoment && (
        <g>
          <line x1={incomingX - 55} y1="275" x2={incomingX} y2="275" stroke="#38BDF8" strokeWidth="4" strokeOpacity="0.55" />
          <circle cx={incomingX} cy="275" r="11" fill="#38BDF8" filter="url(#nucGlow)" />
        </g>
      )}

      {/* Splitting Uranium-235 Nucleus -> Ba-141 + Kr-92 */}
      <g transform={`translate(0, ${-splitOffset * 0.75})`}>
        <circle cx={305 + splitOffset * 0.35} cy="275" r={postHit > 0 ? 28 : 42} fill="#EA580C" stroke="#FDE047" strokeWidth="3" filter="url(#nucGlow)" />
        <text x={305 + splitOffset * 0.35} y="280" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
          {postHit > 0.08 ? 'Ba-141' : 'U-235'}
        </text>
      </g>
      {postHit > 0.02 && (
        <g transform={`translate(0, ${splitOffset * 0.8})`}>
          <circle cx={305 + splitOffset * 0.45} cy="275" r="24" fill="#F97316" stroke="#FEF08A" strokeWidth="3" filter="url(#nucGlow)" />
          <text x={305 + splitOffset * 0.45} y="280" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
            Kr-92
          </text>
        </g>
      )}

      {/* 3 Secondary Chain-Reaction Neutrons */}
      {postHit > 0.03 &&
        [-0.55, 0, 0.55].map((angle, idx) => {
          const dist = postHit * 210;
          const nx = 305 + Math.cos(angle) * dist;
          const ny = 275 + Math.sin(angle) * dist;
          return <circle key={idx} cx={nx} cy={ny} r="8" fill="#7DD3FC" opacity={Math.max(0, 1 - postHit * 0.8)} filter="url(#nucGlow)" />;
        })}

      <text x="305" y="472" textAnchor="middle" fill="#FEF08A" fontSize="15" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
        LIVE FISSION CHAIN REACTION
      </text>

      {/* Divider Heat Conduit Pipe */}
      <path d="M 455 275 L 555 275" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" strokeDasharray="12 10" />

      {/* RIGHT HALF: CUTAWAY REACTOR RODS + SPINNING STEAM TURBINE */}
      <rect x="555" y="135" width="155" height="260" rx="46" fill="#0F172A" stroke="#94A3B8" strokeWidth="5" />
      {/* Fuel Rods */}
      {[586, 614, 642, 670].map((rx, i) => (
        <rect key={i} x={rx} y="250" width="12" height="110" rx="4" fill="#F97316" filter="url(#nucGlow)" />
      ))}
      {/* Sliding Boron Control Rods */}
      {[600, 628, 656].map((rx, i) => (
        <rect key={i} x={rx} y={145 + rodOffset} width="8" height="125" rx="3" fill="#38BDF8" />
      ))}
      <text x="632" y="428" textAnchor="middle" fill="#94A3B8" fontSize="13" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
        CORE &amp; RODS
      </text>

      {/* Steam Pipe to Spinning Turbine */}
      <path d="M 710 205 L 825 205" stroke="#E0F2FE" strokeWidth="8" strokeLinecap="round" />
      <circle cx="845" cy="275" r="88" fill="#1E293B" stroke="#38BDF8" strokeWidth="5" />
      <g transform={`rotate(${turbineDeg} 845 275)`}>
        {[0, 45, 90, 135].map((a) => (
          <rect
            key={a}
            x="837"
            y="198"
            width="16"
            height="154"
            rx="8"
            fill={a % 90 === 0 ? '#38BDF8' : '#0EA5E9'}
            transform={`rotate(${a} 845 275)`}
          />
        ))}
      </g>
      <circle cx="845" cy="275" r="22" fill="#F8FAFC" stroke="#0284C7" strokeWidth="5" />
      <text x="845" y="405" textAnchor="middle" fill="#7DD3FC" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
        1,800 RPM TURBINE
      </text>
    </svg>
  );
};

/** 3. Animated Cutaway Turbofan Jet Engine */
const JetTurbineModule: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const t = frame / fps;
  const fanSpin = (t * 260) % 360;
  const flamePulse = 1 + Math.sin(t * 16) * 0.08;

  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <linearGradient id="jetFlame" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </linearGradient>
        <filter id="jetGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Engine Cutaway Cowling */}
      <path
        d="M 190 120 C 310 110 560 135 760 185 L 760 375 C 560 425 310 450 190 440 Z"
        fill="#0F172A"
        stroke="#64748B"
        strokeWidth="5"
      />
      {/* Central Drive Shaft */}
      <rect x="210" y="266" width="510" height="28" rx="14" fill="#94A3B8" />

      {/* Spinning Front Intake Fan */}
      <g transform={`translate(225 280)`}>
        <ellipse cx="0" cy="0" rx="22" ry="135" fill="#1E293B" stroke="#38BDF8" strokeWidth="4" />
        {[0, 30, 60, 90, 120, 150].map((a) => {
          const yPos = Math.sin(((a + fanSpin) * Math.PI) / 180) * 124;
          return <line key={a} x1="-12" y1={yPos} x2="12" y2={yPos} stroke="#7DD3FC" strokeWidth="7" strokeLinecap="round" />;
        })}
      </g>

      {/* Multi-Stage Compressor Blades */}
      {[310, 355, 400, 445].map((x, idx) => {
        const h = 105 - idx * 14;
        const shift = Math.sin(t * 14 + idx) * 6;
        return (
          <g key={x}>
            <rect x={x} y={280 - h + shift} width="14" height={h * 2} rx="4" fill="#38BDF8" opacity="0.82" />
          </g>
        );
      })}

      {/* Combustion Chamber Plasma */}
      <ellipse
        cx="555"
        cy="280"
        rx={76 * flamePulse}
        ry={58 * flamePulse}
        fill="#F97316"
        opacity="0.85"
        filter="url(#jetGlow)"
      />
      <ellipse cx="555" cy="280" rx="44" ry="30" fill="#FEF08A" filter="url(#jetGlow)" />

      {/* High-Pressure Turbine Stage */}
      {[655, 690].map((x, idx) => (
        <rect key={x} x={x} y={208 + idx * 8} width="14" height={144 - idx * 16} rx="4" fill="#FBBF24" />
      ))}

      {/* Supersonic Exhaust Plume */}
      <polygon
        points={`760,210 ${955 + Math.sin(t * 22) * 18},280 760,350`}
        fill="url(#jetFlame)"
        filter="url(#jetGlow)"
      />

      {/* Streaming Airflow Particles (Cold Blue Intake -> Hot Gold Thrust) */}
      {Array.from({ length: 16 }).map((_, i) => {
        const p = (t * 0.95 + i / 16) % 1;
        const x = 60 + p * 880;
        const lane = (i % 3) - 1;
        const spread = x < 240 ? 95 : x < 550 ? 52 : 34;
        const y = 280 + lane * spread + Math.sin(x * 0.02 + i) * 8;
        const col = x < 360 ? '#38BDF8' : x < 520 ? '#FBBF24' : '#FEF08A';
        return <circle key={i} cx={x} cy={y} r={x > 520 ? 7 : 5.5} fill={col} filter="url(#jetGlow)" />;
      })}

      {/* Crisp Stage Annotations */}
      <text x="225" y="485" textAnchor="middle" fill="#7DD3FC" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">INTAKE FAN</text>
      <text x="385" y="485" textAnchor="middle" fill="#BAE6FD" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">COMPRESSOR</text>
      <text x="555" y="485" textAnchor="middle" fill="#FDBA74" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">COMBUSTION</text>
      <text x="840" y="485" textAnchor="middle" fill="#FEF08A" fontSize="14" fontWeight="700" fontFamily="'JetBrains Mono', monospace">THRUST</text>
    </svg>
  );
};

/** 4. Orbital Cosmos & Gravitational Spacetime Grid */
const OrbitalCosmosModule: React.FC<{ frame: number; fps: number; moodColor: string }> = ({ frame, fps, moodColor }) => {
  const t = frame / fps;
  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <radialGradient id="cosmosCore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor={moodColor} stopOpacity="0.85" />
          <stop offset="100%" stopColor={moodColor} stopOpacity="0" />
        </radialGradient>
        <filter id="cosGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* Warped Spacetime Grid */}
      {[120, 200, 280, 360, 440].map((y, idx) => {
        const pull = (280 - y) * 0.25;
        return (
          <path
            key={idx}
            d={`M 80 ${y} Q 500 ${y + pull + Math.sin(t + idx) * 6} 920 ${y}`}
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1.5"
          />
        );
      })}

      {/* Orbital Rings & Orbiting Bodies */}
      {[
        { rx: 140, ry: 52, speed: 1.6, r: 10, color: '#38BDF8' },
        { rx: 235, ry: 88, speed: 1.05, r: 14, color: '#A78BFA' },
        { rx: 345, ry: 128, speed: 0.65, r: 12, color: '#34D399' },
      ].map((orb, idx) => {
        const a = t * orb.speed + idx * 2.1;
        const bx = 500 + Math.cos(a) * orb.rx;
        const by = 280 + Math.sin(a) * orb.ry;
        return (
          <g key={idx}>
            <ellipse cx="500" cy="280" rx={orb.rx} ry={orb.ry} fill="none" stroke="rgba(255,255,255,0.18)" strokeDasharray="5 7" />
            <circle cx={bx} cy={by} r={orb.r} fill={orb.color} filter="url(#cosGlow)" />
          </g>
        );
      })}

      {/* Luminous Central Core / Accretion Halo */}
      <circle cx="500" cy="280" r={95 + Math.sin(t * 2.5) * 8} fill="url(#cosmosCore)" />
      <circle cx="500" cy="280" r="42" fill="#0B0F1A" stroke="#FEF08A" strokeWidth="4" filter="url(#cosGlow)" />
    </svg>
  );
};

/** 5. Organic Heartbeat / Fluid Flow Telemetry */
const HeartbeatFlowModule: React.FC<{ frame: number; fps: number; moodColor: string }> = ({ frame, fps, moodColor }) => {
  const t = frame / fps;
  const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2.2)), 6);
  const pulseScale = 1 + beat * 0.16;

  // Scrolling ECG trace
  const ecgPts = Array.from({ length: 85 })
    .map((_, i) => {
      const x = 100 + i * 9.5;
      const phase = ((i / 22) - t * 1.4) % 1;
      const p = (phase + 1) % 1;
      let y = 395;
      if (p > 0.42 && p < 0.47) y -= 22;
      else if (p >= 0.47 && p < 0.51) y += 26;
      else if (p >= 0.51 && p < 0.56) y -= 92;
      else if (p >= 0.56 && p < 0.61) y += 38;
      else if (p >= 0.68 && p < 0.78) y -= 20;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <filter id="hbGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* Arterial Flow Loops */}
      <path d="M 140 205 C 260 110 380 110 500 205 C 620 110 740 110 860 205" fill="none" stroke="#EF4444" strokeWidth="10" strokeOpacity="0.45" />
      <path d="M 140 205 C 260 295 380 295 500 205 C 620 295 740 295 860 205" fill="none" stroke="#38BDF8" strokeWidth="10" strokeOpacity="0.45" />

      {/* Central Pulsing Chamber */}
      <g transform={`translate(500 205) scale(${pulseScale}) translate(-500 -205)`}>
        <circle cx="500" cy="205" r="76" fill={moodColor} opacity="0.22" filter="url(#hbGlow)" />
        <circle cx="500" cy="205" r="48" fill="#EF4444" stroke="#FECACA" strokeWidth="4" filter="url(#hbGlow)" />
      </g>

      {/* Live ECG Trace */}
      <path d={ecgPts} fill="none" stroke="#4ADE80" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" filter="url(#hbGlow)" />
    </svg>
  );
};

/** 6. Apple / Vox 3D Telemetry Stat Stage */
const KineticStatStageModule: React.FC<{
  frame: number;
  fps: number;
  moodColor: string;
  metric?: string;
  metricLabel?: string;
}> = ({ frame, fps, moodColor, metric, metricLabel }) => {
  const t = frame / fps;
  const prog = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const r1 = 156;
  const c1 = 2 * Math.PI * r1;

  return (
    <svg viewBox="0 0 1000 560" style={{ width: '100%', height: '100%' }}>
      <defs>
        <filter id="statGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <circle cx="500" cy="275" r={r1} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="14" />
      <circle
        cx="500"
        cy="275"
        r={r1}
        fill="none"
        stroke={moodColor}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={c1}
        strokeDashoffset={c1 * (1 - prog * 0.82)}
        transform="rotate(-90 500 275)"
        filter="url(#statGlow)"
      />
      <circle
        cx="500"
        cy="275"
        r="192"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="2"
        strokeDasharray="6 10"
        transform={`rotate(${t * 28} 500 275)`}
      />
      <text x="500" y="286" textAnchor="middle" fill="#FFFFFF" fontSize="64" fontWeight="700" fontFamily="'Instrument Sans', sans-serif">
        {metric || '60 FPS'}
      </text>
      <text x="500" y="328" textAnchor="middle" fill="#94A3B8" fontSize="16" fontWeight="600" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.14em">
        {metricLabel || 'VERIFIED TELEMETRY'}
      </text>
    </svg>
  );
};

export const ProceduralVisualModules: React.FC<ModuleProps> = ({
  module,
  moodColor,
  atmosphere,
  metric,
  metricLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  switch (module) {
    case 'india-seasons-map':
      return (
        <IndiaSeasonsMapModule
          frame={frame}
          fps={fps}
          moodColor={moodColor}
          atmosphere={atmosphere}
        />
      );
    case 'nuclear-fission':
      return <NuclearFissionModule frame={frame} fps={fps} />;
    case 'jet-turbine':
      return <JetTurbineModule frame={frame} fps={fps} />;
    case 'orbital-cosmos':
      return <OrbitalCosmosModule frame={frame} fps={fps} moodColor={moodColor} />;
    case 'heartbeat-flow':
      return <HeartbeatFlowModule frame={frame} fps={fps} moodColor={moodColor} />;
    case 'kinetic-stat-stage':
    default:
      return (
        <KineticStatStageModule
          frame={frame}
          fps={fps}
          moodColor={moodColor}
          metric={metric}
          metricLabel={metricLabel}
        />
      );
  }
};
