/* ════════════════════════════════════════════════════════════════════
   Avatar có khung: khung tĩnh / khung động (SVG) và quỹ đạo 3D (CSS).
   Dùng chung cho hồ sơ, thẻ thành viên, bảng xếp hạng.
   ════════════════════════════════════════════════════════════════════ */
import React, { useId } from 'react';
import { designOf, orbitOf, FrameDesign, OrnKind, resolveFrame, Perks } from '../../lib/profileStyle';
import type { UserProfile } from '../../lib/auth';
import { isVipActive } from '../../lib/vip';

const R_AVATAR = 100 / 1.4 / 2;       // bán kính ảnh trong hệ toạ độ 0..100
const R_RING = R_AVATAR + 2.6;
const R_ORN = R_AVATAR + 7.5;

/* ─── Hình trang trí (đơn vị ~10, tâm 0,0) ─── */
function Glyph({ kind, fill, fill2 }: { kind: OrnKind; fill: string; fill2: string }) {
  switch (kind) {
    case 'petal':
      return (
        <g>
          {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx={0} cy={-3.3} rx={2.3} ry={3.6} transform={`rotate(${a})`} fill={fill} />)}
          <circle r={1.5} fill={fill2} />
        </g>
      );
    case 'star': return <path d="M0-5L1.5-1.6 5.2-1.5 2.3.8 3.3 4.4 0 2.3-3.3 4.4-2.3.8-5.2-1.5-1.5-1.6Z" fill={fill} stroke={fill2} strokeWidth={0.4} />;
    case 'heart': return <path d="M0 4.2C-6.2-.8-3.4-6.4 0-2.6 3.4-6.4 6.2-.8 0 4.2Z" fill={fill} stroke={fill2} strokeWidth={0.4} />;
    case 'snow':
      return (
        <g stroke={fill} strokeWidth={0.9} strokeLinecap="round">
          {[0, 60, 120].map(a => <line key={a} x1={0} y1={-5} x2={0} y2={5} transform={`rotate(${a})`} />)}
          <circle r={1.1} fill={fill2} stroke="none" />
        </g>
      );
    case 'leaf': return <path d="M0-5.4C3.6-2.2 3.6 2.2 0 5.4-3.6 2.2-3.6-2.2 0-5.4Z M0-4.6V4.6" fill={fill} stroke={fill2} strokeWidth={0.5} />;
    case 'flame':
      return (
        <g>
          <path d="M0-6.5C3.2-2.6 4.4.8 0 5.2-4.4.8-3.2-2.6 0-6.5Z" fill={fill2} />
          <path d="M0-3.2C1.7-1 2.3 1.2 0 3.8-2.3 1.2-1.7-1 0-3.2Z" fill={fill} />
        </g>
      );
    case 'bubble':
      return (
        <g>
          <circle r={3.6} fill={fill} fillOpacity={0.18} stroke={fill2} strokeWidth={0.7} />
          <circle cx={-1.2} cy={-1.3} r={0.9} fill="#fff" fillOpacity={0.85} />
        </g>
      );
    case 'bolt': return <path d="M1.2-6.2L-3.4 1H-.2L-1.4 6.2 3.4-1.1H.3Z" fill={fill} stroke={fill2} strokeWidth={0.4} strokeLinejoin="round" />;
    case 'diamond': return <path d="M0-5L4 0 0 5-4 0Z" fill={fill} stroke={fill2} strokeWidth={0.5} />;
    case 'note':
      return (
        <g fill={fill}>
          <ellipse cx={-1.3} cy={3.2} rx={2.2} ry={1.6} transform="rotate(-20 -1.3 3.2)" />
          <rect x={0.5} y={-5} width={0.9} height={8.4} />
          <path d="M1.4-5C3.8-4 4.4-2.2 3.4-.6 3.4-2.4 2.6-3 1.4-3.2Z" fill={fill2} />
        </g>
      );
    case 'sparkle': return <path d="M0-5.5Q.9-.9 5.5 0 .9.9 0 5.5-.9.9-5.5 0-.9-.9 0-5.5Z" fill={fill} stroke={fill2} strokeWidth={0.3} />;
  }
}

function angles(n: number, spread: string = 'full'): number[] {
  const arc = (a: number, b: number, k: number) => Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k);
  switch (spread) {
    case 'bottom': return arc(25, 155, n);
    case 'top': return arc(205, 335, n);
    case 'sides': { const h = Math.ceil(n / 2); return [...arc(100, 230, h), ...arc(-50, 80, n - h)]; }
    default: return Array.from({ length: n }, (_, i) => (360 / n) * i - 70);
  }
}

function Top({ d }: { d: NonNullable<FrameDesign['top']> }) {
  const c = d.color, k = d.inner || d.color;
  switch (d.kind) {
    case 'cat':
      return (
        <g>
          <path d="M22 27L19 3 41 15Z" fill={c} /><path d="M24 22L22.5 9 35 16Z" fill={k} />
          <path d="M78 27L81 3 59 15Z" fill={c} /><path d="M76 22L77.5 9 65 16Z" fill={k} />
        </g>
      );
    case 'bunny':
      return (
        <g>
          <ellipse cx={38} cy={7} rx={5.5} ry={14} transform="rotate(-14 38 7)" fill={c} />
          <ellipse cx={38} cy={8} rx={2.6} ry={10} transform="rotate(-14 38 8)" fill={k} />
          <ellipse cx={62} cy={7} rx={5.5} ry={14} transform="rotate(14 62 7)" fill={c} />
          <ellipse cx={62} cy={8} rx={2.6} ry={10} transform="rotate(14 62 8)" fill={k} />
        </g>
      );
    case 'crown':
      return (
        <g>
          <path d="M33 17L35 3 42.5 10.5 50 1 57.5 10.5 65 3 67 17Z" fill={c} stroke="#00000033" strokeWidth={0.6} strokeLinejoin="round" />
          <circle cx={50} cy={12} r={2} fill={k} /><circle cx={41} cy={13.5} r={1.4} fill={k} /><circle cx={59} cy={13.5} r={1.4} fill={k} />
        </g>
      );
    case 'halo':
      return <ellipse cx={50} cy={6} rx={17} ry={4.2} fill="none" stroke={c} strokeWidth={2.6} style={{ filter: `drop-shadow(0 0 2px ${c})` }} />;
    case 'horns':
      return (
        <g fill={c}>
          <path d="M31 21C23 14 23 5 29 0 29 7 33 13 39 16Z" />
          <path d="M69 21C77 14 77 5 71 0 71 7 67 13 61 16Z" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(73 19) rotate(28)">
          <path d="M0 0L-9-5-9 5Z" fill={c} /><path d="M0 0L9-5 9 5Z" fill={c} />
          <path d="M0 0L-6-2.6-6 2.6Z" fill={k} /><path d="M0 0L6-2.6 6 2.6Z" fill={k} />
          <circle r={2.2} fill={k} stroke={c} strokeWidth={0.8} />
        </g>
      );
  }
}

/** Khung tĩnh / động vẽ bằng SVG. */
function DesignSvg({ d, anim }: { d: FrameDesign; anim: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ring = d.ring, orn = d.orn;
  const ringW = ring?.width ?? 3;
  const dash = ring?.style === 'dashed' ? '7 4' : ring?.style === 'dots' ? '0.1 4.2' : undefined;
  const ornAng = orn ? angles(orn.n, orn.spread) : [];
  const spinOrn = anim && orn && (orn.spread ?? 'full') === 'full';
  const twinkle = anim && orn && !spinOrn;
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" aria-hidden>
      <defs>
        {ring && (
          <linearGradient id={`r${uid}`} x1="0" y1="0" x2="1" y2="1">
            {ring.colors.map((c, i) => <stop key={i} offset={`${(i / Math.max(1, ring.colors.length - 1)) * 100}%`} stopColor={c} />)}
          </linearGradient>
        )}
      </defs>
      {ring && (
        <g className={anim ? 'fa-spin' : undefined} style={ring.style === 'glow' ? { filter: `drop-shadow(0 0 2.5px ${ring.colors[1] || ring.colors[0]})` } : undefined}>
          {ring.style === 'double' ? (
            <>
              <circle cx={50} cy={50} r={R_RING - 0.6} fill="none" stroke={`url(#r${uid})`} strokeWidth={ringW * 0.62} />
              <circle cx={50} cy={50} r={R_RING + ringW * 0.75} fill="none" stroke={`url(#r${uid})`} strokeWidth={ringW * 0.28} />
            </>
          ) : (
            <circle cx={50} cy={50} r={R_RING} fill="none" stroke={`url(#r${uid})`} strokeWidth={ring.style === 'dots' ? ringW * 1.6 : ringW}
              strokeDasharray={dash} strokeLinecap={ring.style === 'dots' ? 'round' : undefined} />
          )}
        </g>
      )}
      {orn && (
        <g className={spinOrn ? 'fa-spin-slow' : undefined}>
          {ornAng.map((a, i) => {
            const rad = (a * Math.PI) / 180;
            const x = 50 + Math.cos(rad) * R_ORN, y = 50 + Math.sin(rad) * R_ORN;
            const sc = ((orn.size ?? 7) / 10) * (i % 3 === 1 ? 0.8 : 1);
            const rot = orn.kind === 'leaf' || orn.kind === 'flame' ? a + 90 : (i * 37) % 360;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
                <g className={twinkle ? (orn.kind === 'flame' ? 'fa-flicker' : 'fa-twinkle') : anim && orn.kind === 'flame' ? 'fa-flicker' : undefined}
                  style={anim ? { animationDelay: `${(i % 6) * 0.35}s` } : undefined}>
                  <Glyph kind={orn.kind} fill={orn.colors[0]} fill2={orn.colors[1] || orn.colors[0]} />
                </g>
              </g>
            );
          })}
        </g>
      )}
      {d.top && <g className={anim ? 'fa-bob' : undefined}><Top d={d.top} /></g>}
    </svg>
  );
}

/** Quỹ đạo 3D: 2 vành nghiêng quay quanh avatar, nửa sau nằm dưới ảnh, nửa trước nằm trên. */
function Orbit({ colors, front, anim }: { colors: string[]; front: boolean; anim: boolean }) {
  const c1 = colors[0], c2 = colors[1] || colors[0], c3 = colors[2] || c1, c4 = colors[3] || c2;
  const ring = (cA: string, cB: string, tilt: number, dur: number, rev = false, scale = 1.3) => (
    <div className="fo-tilt" style={{ transform: `rotate(${tilt}deg)` }}>
      <div className={`fo-plane ${front ? 'fo-front' : ''}`} style={{ width: `${scale * 100}%`, height: `${scale * 100}%` }}>
        <div className="fo-ring" style={{ background: `conic-gradient(from 0deg, ${cA}, ${cB}, transparent 55%, ${cA})`, boxShadow: `0 0 10px ${cA}66` }} />
        <div className={anim ? 'fo-spin' : 'fo-spin fo-still'} style={{ animationDuration: `${dur}s`, animationDirection: rev ? 'reverse' : 'normal' }}>
          <i className="fo-dot" style={{ background: cA, boxShadow: `0 0 8px 2px ${cA}` }} />
        </div>
      </div>
    </div>
  );
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: front ? 2 : 0 }} aria-hidden>
      {ring(c1, c2, -28, 5.5)}
      {ring(c3 === c1 ? c2 : c3, c4, 32, 7.5, true, 1.22)}
      {!front && (
        <>
          <i className={`fo-spark ${anim ? 'fa-twinkle' : ''}`} style={{ left: '84%', top: '10%', background: c1, boxShadow: `0 0 6px ${c1}` }} />
          <i className={`fo-spark ${anim ? 'fa-twinkle' : ''}`} style={{ left: '10%', top: '82%', background: c2, boxShadow: `0 0 6px ${c2}`, animationDelay: '.8s' }} />
        </>
      )}
    </div>
  );
}

export interface FramedAvatarProps {
  src?: string;
  frame?: string;          // mã khung đã resolve (dùng resolveFrame / frameOfProfile)
  size?: number;           // px, kích thước ô ngoài (đã gồm khung)
  animate?: boolean;
  alt?: string;
  className?: string;
}

/** Avatar + khung. Ảnh chiếm 1/1.4 kích thước, phần còn lại dành cho khung. */
export default function FramedAvatar({ src, frame = '', size = 56, animate = true, alt = '', className = '' }: FramedAvatarProps) {
  const [kind, id] = frame.includes(':') ? frame.split(':') : ['', ''];
  const design = kind === 's' || kind === 'a' ? designOf(id) : undefined;
  const orbit = kind === 'o' ? orbitOf(id) : undefined;
  const inner = Math.round(size / 1.4);
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      {orbit && <Orbit colors={orbit.colors} front={false} anim={animate} />}
      <span className="absolute rounded-full overflow-hidden bg-slate-800" style={{ width: inner, height: inner, left: (size - inner) / 2, top: (size - inner) / 2, zIndex: 1 }}>
        {src ? <img src={src} alt={alt} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : null}
      </span>
      {orbit && <Orbit colors={orbit.colors} front anim={animate} />}
      {design && <span className="absolute inset-0" style={{ zIndex: 2 }}><DesignSvg d={design} anim={kind === 'a' && animate} /></span>}
    </span>
  );
}

/** Quyền của 1 hồ sơ (để biết khung nào dùng được). */
export function perksOf(p: Partial<UserProfile> | null | undefined, level: number): Perks {
  return {
    level,
    vip: !!p?.vipTier && isVipActive(p?.vipExpiry),
    vipTier: p?.vipTier ?? null,
    admin: p?.role === 'admin',
  };
}

/** Khung thực tế của 1 hồ sơ (đã kiểm tra quyền, mặc định quỹ đạo theo cấp). */
export function frameOfProfile(p: Partial<UserProfile> | null | undefined, level: number): string {
  return resolveFrame((p as any)?.frame, perksOf(p, level));
}
