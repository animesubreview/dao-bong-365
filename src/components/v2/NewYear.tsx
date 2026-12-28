/* ════════════════════════════════════════════════════════════════════
   Giao diện mùa Năm Mới & Tết 2027 (tự bật 26/12 → hết 20/2, giờ Việt Nam):
   hoa mai rơi (canvas nhẹ, có pháo hoa dịp giao thừa dương lịch và Tết),
   logo Tết hoa mai, dây sao lấp lánh dưới header, đồng hồ đếm
   ngược trên header, mục "Năm Mới 2027". Người xem tắt được hiệu ứng.
   Xem thử ngoài mùa: thêm ?namMoi=1 vào link.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Sparkles, PartyPopper } from 'lucide-react';
import { isLiteDevice } from '../../lib/perf';
import { NY_TARGET, NY_TO, splitTime, useNow, openNyEvent } from '../../lib/newYearEvent';

const KEY = 'dp_ny_fx';           // 'on' | 'off'
const EVT = 'dp-ny-fx-change';
const pad = (n: number) => String(n).padStart(2, '0');

/** Ngày/tháng theo giờ Việt Nam (GMT+7), dù người xem ở đâu */
export function vnDate(t = Date.now()) {
  const d = new Date(t + 7 * 3600_000);
  return { m: d.getUTCMonth(), day: d.getUTCDate() };
}

/** Mùa Năm Mới & Tết: 26/12 → hết 20/2 (Rằm tháng Giêng 2027, giờ VN). ?namMoi=1 để xem thử. */
export function isNySeason(t = Date.now()): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('namMoi') === '1' || q.get('namoi') === '1') { sessionStorage.setItem('dp_ny_force', '1'); sessionStorage.removeItem('dp_noel_force'); }
    if (q.get('noel') === '1') sessionStorage.removeItem('dp_ny_force');
    if (sessionStorage.getItem('dp_ny_force') === '1') return true;
    if (sessionStorage.getItem('dp_noel_force') === '1') return false;
  } catch { /* bỏ qua */ }
  const { m, day } = vnDate(t);
  return (m === 11 && day >= 26) || m === 0 || (m === 1 && day <= 20);
}

function readFx(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function useNySeason() {
  const [season] = useState(() => isNySeason());
  const [fx, setFxState] = useState(readFx);
  useEffect(() => {
    const h = () => setFxState(readFx());
    window.addEventListener(EVT, h);
    return () => window.removeEventListener(EVT, h);
  }, []);
  const setFx = (on: boolean) => {
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* bỏ qua */ }
    window.dispatchEvent(new Event(EVT));
  };
  return { season, fx: season && fx, setFx };
}

/* ─── Mũ tiệc vàng kim (SVG) ─── */
export function PartyHat({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  const uid = useId().replace(/:/g, '');
  const g = `ph-g-${uid}`, s = `ph-s-${uid}`;
  return (
    <svg viewBox="0 0 48 60" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" /><stop offset=".45" stopColor="#ffc93c" /><stop offset="1" stopColor="#e08a00" />
        </linearGradient>
        <linearGradient id={s} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c026d3" /><stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <path d="M24 6 L42 52 Q24 58 6 52 Z" fill={`url(#${g})`} />
      <path d="M17 24 L31 24 L33.6 30.5 L14.4 30.5 Z" fill={`url(#${s})`} opacity=".92" />
      <path d="M11.6 38 L36.4 38 L39 44.5 L9 44.5 Z" fill={`url(#${s})`} opacity=".92" />
      <circle cx="19" cy="17" r="1.6" fill="#fff" opacity=".85" /><circle cx="28" cy="35" r="1.4" fill="#fff" opacity=".8" /><circle cx="21" cy="48" r="1.5" fill="#fff" opacity=".8" />
      <path d="M6 52 Q24 58 42 52 Q43 56 40 57.5 Q24 62 8 57.5 Q5 56 6 52 Z" fill="#fff7d6" />
      {/* tua rua trên đỉnh */}
      <g transform="translate(24 6)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
          <rect key={a} x="-1.1" y="-7" width="2.2" height="6" rx="1.1" fill={a % 90 ? '#f472b6' : '#ffd166'} transform={`rotate(${a})`} />
        ))}
        <circle r="2.6" fill="#fff" />
      </g>
    </svg>
  );
}

/* ─── Logo mùa Tết: hoa mai, bao lì xì, pháo hoa (ảnh nền trong suốt) ─── */
export const TET_LOGO_PNG = '/assets/logo-daophim-tet.png';
export const TET_LOGO_WEBP = '/assets/logo-daophim-tet.webp';
export function NyLogo({ alt, className = 'h-10 md:h-12', big = false }: { src?: string; alt: string; className?: string; big?: boolean }) {
  return (
    <picture className={`ny-logo ${big ? 'is-big' : ''}`}>
      <source srcSet={TET_LOGO_WEBP} type="image/webp" />
      <img src={TET_LOGO_PNG} alt={alt} width={1200} height={328} decoding="async" className={`${className} w-auto object-contain shrink-0`} />
    </picture>
  );
}

/* ─── Dây sao lấp lánh dưới header ─── */
const STAR_C = ['#ffd166', '#f472b6', '#67e8f9', '#ffd166', '#c4b5fd', '#ffffff'];
export function NyGarland({ className = '', n = 24 }: { className?: string; n?: number }) {
  return (
    <div className={`ny-garland ${className}`} aria-hidden>
      <svg className="absolute inset-x-0 top-0 w-full h-[14px]" preserveAspectRatio="none" viewBox={`0 0 ${n * 40} 14`}>
        <path d={Array.from({ length: n }, (_, i) => `${i ? '' : 'M0 2 '}Q ${i * 40 + 20} 12 ${i * 40 + 40} 2`).join(' ')} stroke="rgba(255,209,102,.55)" strokeWidth="1.3" fill="none" />
      </svg>
      <div className="absolute inset-x-0 top-0 flex justify-around">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className={`ny-gstar ${i % 3 === 1 ? 'is-sm' : ''}`}
            style={{ '--c': STAR_C[i % STAR_C.length], animationDelay: `${(i % 5) * 0.38}s`, marginTop: i % 2 ? 6 : 8 } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}

/* ─── Nút bật/tắt pháo giấy ─── */
export function NyFxToggle({ className = '' }: { className?: string }) {
  const { season, fx, setFx } = useNySeason();
  if (!season) return null;
  return (
    <button type="button" onClick={() => setFx(!fx)} aria-pressed={fx}
      title={fx ? 'Tắt hoa mai rơi' : 'Bật hoa mai rơi'} aria-label={fx ? 'Tắt hoa mai rơi' : 'Bật hoa mai rơi'}
      className={`ny-fx-btn ${fx ? 'is-on' : ''} ${className}`}>
      <Sparkles size={18} />
    </button>
  );
}

/* ─── Đồng hồ đếm ngược nhỏ trên header (bấm mở popup sự kiện) ─── */
export function NyHeaderCountdown({ className = '' }: { className?: string }) {
  const now = useNow();
  const left = NY_TARGET - now;
  const t = splitTime(Math.max(0, left));
  const after = left <= 0;
  if (left < -15 * 86400_000) return null; // qua 15/1 thì thôi hiện "Happy 2027"
  return (
    <button type="button" onClick={openNyEvent} className={`ny-hcount ${after ? 'is-after' : ''} ${left > 0 && left <= 60_000 ? 'is-final' : ''} ${className}`}
      title={after ? `Chúc mừng năm mới ${NY_TO}!` : `Đếm ngược tới giao thừa ${NY_TO}`}>
      {after ? (
        <><PartyPopper size={15} /> <b>Happy {NY_TO}</b></>
      ) : (
        <>
          <span className="ny-hcount-lbl">{NY_TO}</span>
          <span className="ny-hcount-time">
            {t.d > 0 && <><b>{t.d}</b><i>N</i></>}
            <b>{pad(t.h)}</b><i>:</i><b>{pad(t.m)}</b><i>:</i><b>{pad(t.s)}</b>
          </span>
        </>
      )}
    </button>
  );
}

/* ─── Hoa mai rơi toàn màn hình (canvas, không chặn thao tác) ───
   Bông mai 5 cánh + cánh mai lẻ xoay lật như đang bay + vài ánh sao vàng.
   Hình bông/cánh vẽ sẵn 1 lần ra ảnh nhỏ rồi chỉ việc dán → nhẹ máy.
   Giao thừa dương lịch (1–3/1) và Tết Nguyên Đán (6–8/2/2027): thêm pháo hoa nổ thưa. */
interface Bit { x: number; y: number; s: number; vy: number; vx: number; rot: number; vr: number; ph: number; fl: number; kind: 0 | 1 | 2; spr: number; a: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string }
const FW = ['#ffd166', '#f472b6', '#ff5a5a', '#fde047', '#4ade80', '#fb923c'];

/** Vẽ sẵn bông mai (5 cánh vàng, nhuỵ cam đỏ) — size px, 2 tông màu cho đỡ đơn điệu */
function makeBlossom(size: number, tone: 0 | 1): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  g.translate(r, r);
  for (let i = 0; i < 5; i++) {
    g.save(); g.rotate((i / 5) * Math.PI * 2);
    const pg = g.createRadialGradient(0, -r * 0.5, r * 0.05, 0, -r * 0.45, r * 0.6);
    pg.addColorStop(0, tone ? '#fff6b0' : '#fff3a0'); pg.addColorStop(0.55, tone ? '#ffd23f' : '#ffc61a'); pg.addColorStop(1, tone ? '#f2a900' : '#e89a00');
    g.fillStyle = pg;
    g.beginPath();
    g.moveTo(0, -r * 0.08);
    g.bezierCurveTo(r * 0.42, -r * 0.3, r * 0.4, -r * 0.92, 0, -r * 0.94);
    g.bezierCurveTo(-r * 0.4, -r * 0.92, -r * 0.42, -r * 0.3, 0, -r * 0.08);
    g.fill();
    g.strokeStyle = 'rgba(214,128,0,.35)'; g.lineWidth = Math.max(0.6, size / 70);
    g.beginPath(); g.moveTo(0, -r * 0.2); g.lineTo(0, -r * 0.7); g.stroke();
    g.restore();
  }
  // nhuỵ
  const cg = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.26);
  cg.addColorStop(0, '#ffef8a'); cg.addColorStop(0.5, '#f59e0b'); cg.addColorStop(1, '#c2410c');
  g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b45309';
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * Math.PI * 2;
    g.strokeStyle = 'rgba(180,83,9,.85)'; g.lineWidth = Math.max(0.5, size / 90);
    g.beginPath(); g.moveTo(Math.cos(t) * r * 0.12, Math.sin(t) * r * 0.12); g.lineTo(Math.cos(t) * r * 0.36, Math.sin(t) * r * 0.36); g.stroke();
    g.beginPath(); g.arc(Math.cos(t) * r * 0.38, Math.sin(t) * r * 0.38, Math.max(0.8, size / 48), 0, Math.PI * 2); g.fill();
  }
  return c;
}
/** Vẽ sẵn 1 cánh mai lẻ */
function makePetal(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  g.translate(r, r);
  const pg = g.createLinearGradient(0, -r, 0, r);
  pg.addColorStop(0, '#fff1a0'); pg.addColorStop(0.6, '#ffc61a'); pg.addColorStop(1, '#e08a00');
  g.fillStyle = pg;
  g.beginPath(); g.moveTo(0, r * 0.9);
  g.bezierCurveTo(r * 0.75, r * 0.3, r * 0.6, -r * 0.85, 0, -r * 0.9);
  g.bezierCurveTo(-r * 0.6, -r * 0.85, -r * 0.75, r * 0.3, 0, r * 0.9);
  g.fill();
  return c;
}

export function NewYearFx() {
  const { fx, season } = useNySeason();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dp-ny', season);
    return () => document.documentElement.classList.remove('dp-ny');
  }, [season]);

  useEffect(() => {
    if (!fx) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (document.documentElement.classList.contains('dp-reduce-motion')) return;
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const lite = isLiteDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
    const SP = Math.round(64 * dpr);
    const sprites = [makeBlossom(SP, 0), makeBlossom(SP, 1), makePetal(Math.round(40 * dpr))];
    let W = 0, H = 0, bits: Bit[] = [], sparks: Spark[] = [], raf = 0, last = performance.now(), running = true, nextFw = 0;

    const make = (top = false): Bit => {
      const r = Math.random();
      const kind: 0 | 1 | 2 = r < 0.55 ? 0 : r < 0.88 ? 1 : 2; // 0 bông mai · 1 cánh lẻ · 2 ánh sao
      const s = kind === 0 ? 13 + Math.random() * 13 : kind === 1 ? 7 + Math.random() * 6 : 2.5 + Math.random() * 2.5;
      return {
        x: Math.random() * W, y: top ? -30 - Math.random() * 80 : Math.random() * H, s,
        vy: kind === 2 ? 12 + Math.random() * 10 : 26 + Math.random() * 26 + s * 0.6, vx: -8 + Math.random() * 18,
        rot: Math.random() * 6.28, vr: (-1.4 + Math.random() * 2.8), ph: Math.random() * 6.28, fl: 0.6 + Math.random() * 1.2,
        kind, spr: kind === 0 ? (Math.random() < 0.5 ? 0 : 1) : 2, a: kind === 2 ? 0.7 : 0.82 + Math.random() * 0.18,
      };
    };
    const resize = () => {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.round(Math.min(lite ? 22 : 52, (W * H) / (lite ? 22000 : 15000)));
      while (bits.length < want) bits.push(make());
      bits.length = want;
    };
    const fwDays = () => {
      const now = Date.now(); const { m, day } = vnDate(now);
      return (now >= NY_TARGET - 60_000 && m === 0 && day <= 3) || (m === 1 && day >= 6 && day <= 8)
        || (m === 1 && day === 5 && new Date(now + 7 * 3600_000).getUTCHours() >= 23);
    };
    const burst = () => {
      const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.3);
      const c = FW[(Math.random() * FW.length) | 0], n = lite ? 26 : 46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = 70 + Math.random() * 90;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 1 + Math.random() * 0.5, c: Math.random() < 0.25 ? '#fff' : c });
      }
    };
    const drawStar = (b: Bit, t: number) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 420 + b.ph));
      ctx.globalAlpha = b.a * tw;
      ctx.save(); ctx.translate(b.x, b.y);
      const r = b.s;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.8); ctx.quadraticCurveTo(0, 0, r * 1.8, 0); ctx.quadraticCurveTo(0, 0, 0, r * 1.8); ctx.quadraticCurveTo(0, 0, -r * 1.8, 0); ctx.quadraticCurveTo(0, 0, 0, -r * 1.8);
      ctx.fillStyle = '#ffe7a3'; ctx.fill();
      ctx.restore();
    };
    const frame = (t: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.y += b.vy * dt;
        b.x += (b.vx + Math.sin(t / 1100 + b.ph) * 22) * dt;
        b.rot += b.vr * dt;
        if (b.y > H + 30) Object.assign(b, make(true));
        if (b.x < -30) b.x = W + 24; else if (b.x > W + 30) b.x = -24;
        if (b.kind === 2) { drawStar(b, t); continue; }
        const img = sprites[b.spr];
        ctx.globalAlpha = b.a;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        // lật nhẹ như đang chao trong gió (bông mai lật ít hơn cánh lẻ)
        const flip = Math.cos(t / (b.kind === 0 ? 900 : 420) * b.fl + b.ph);
        ctx.scale(b.kind === 0 ? 0.55 + 0.45 * Math.abs(flip) : flip, 1);
        const sz = b.s * 2;
        ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      if (fwDays()) {
        if (t > nextFw) { burst(); nextFw = t + (lite ? 2600 : 1500) + Math.random() * 1400; }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life += dt; if (s.life > s.max) { sparks.splice(i, 1); continue; }
          s.vx *= 0.985; s.vy = s.vy * 0.985 + 48 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
          ctx.globalAlpha = Math.max(0, 1 - s.life / s.max) * 0.85;
          ctx.fillStyle = s.c;
          ctx.beginPath(); ctx.arc(s.x, s.y, 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    const vis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', vis);
    return () => {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [fx]);

  if (!fx) return null;
  return <canvas ref={ref} className="fixed inset-0 z-[70] pointer-events-none" aria-hidden />;
}

/* ─── Mục "Năm Mới" dùng chung cho menu, thanh bên, tab, trang chủ ─── */
export const NY_TOPIC_PATH = '/chu-de/nam-moi';

/** Phim chủ đề năm mới / giao thừa / Tết: gộp nhiều từ khoá, bỏ trùng; lưu trong bộ nhớ */
let nyCache: Promise<any[]> | null = null;
export function fetchNyMovies(search: (q: string, page: number, limit: number) => Promise<{ items?: any[] }>): Promise<any[]> {
  if (!nyCache) {
    nyCache = Promise.all(['Năm Mới', 'New Year', 'Giao Thừa', 'Tết'].map(q => search(q, 1, 24).then(r => r.items || []).catch(() => [])))
      .then(lists => {
        const seen = new Set<string>(); const out: any[] = [];
        for (let i = 0; i < 24; i++) for (const l of lists) { const m = l[i]; if (m?.slug && !seen.has(m.slug)) { seen.add(m.slug); out.push(m); } }
        if (!out.length) nyCache = null;
        return out;
      });
  }
  return nyCache;
}
