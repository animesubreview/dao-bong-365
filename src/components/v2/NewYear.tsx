/* ════════════════════════════════════════════════════════════════════
   Giao diện mùa Năm Mới 2027 (tự bật 26/12 → hết 15/1, giờ Việt Nam):
   pháo giấy vàng kim rơi (canvas nhẹ, có pháo hoa trong 3 ngày đầu năm),
   mũ tiệc + nhãn 2027 trên logo, dây sao lấp lánh dưới header, đồng hồ đếm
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

/** Mùa Năm Mới: 26/12 → hết 15/1 (giờ VN). ?namMoi=1 để xem thử. */
export function isNySeason(t = Date.now()): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('namMoi') === '1' || q.get('namoi') === '1') { sessionStorage.setItem('dp_ny_force', '1'); sessionStorage.removeItem('dp_noel_force'); }
    if (q.get('noel') === '1') sessionStorage.removeItem('dp_ny_force');
    if (sessionStorage.getItem('dp_ny_force') === '1') return true;
    if (sessionStorage.getItem('dp_noel_force') === '1') return false;
  } catch { /* bỏ qua */ }
  const { m, day } = vnDate(t);
  return (m === 11 && day >= 26) || (m === 0 && day <= 15);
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

/* ─── Logo mùa năm mới: logo gốc + mũ tiệc trên biểu tượng + nhãn "2027" ─── */
export function NyLogo({ src, alt, className = 'h-9', big = false }: { src: string; alt: string; className?: string; big?: boolean }) {
  return (
    <span className={`ny-logo ${big ? 'is-big' : ''}`}>
      <img src={src} alt={alt} className={`${className} w-auto object-contain shrink-0`} />
      <PartyHat className="ny-logo-hat" />
      <span className="ny-logo-year" aria-hidden>{NY_TO}</span>
    </span>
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
      title={fx ? 'Tắt pháo giấy' : 'Bật pháo giấy'} aria-label={fx ? 'Tắt pháo giấy' : 'Bật pháo giấy'}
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

/* ─── Pháo giấy + lấp lánh toàn màn hình (canvas, không chặn thao tác) ───
   1–3/1: thêm pháo hoa nổ thưa ở nửa trên màn hình. */
interface Bit { x: number; y: number; w: number; h: number; vy: number; vx: number; rot: number; vr: number; ph: number; c: string; kind: 0 | 1 | 2; a: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string }
const CONFETTI = ['#ffd166', '#fbbf24', '#fde68a', '#f472b6', '#c084fc', '#67e8f9', '#ffffff', '#fb7185'];
const FW = ['#ffd166', '#f472b6', '#67e8f9', '#a78bfa', '#4ade80', '#fb923c'];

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
    let W = 0, H = 0, bits: Bit[] = [], sparks: Spark[] = [], raf = 0, last = performance.now(), running = true, nextFw = 0;

    const make = (top = false): Bit => {
      const r = Math.random();
      const kind: 0 | 1 | 2 = r < 0.62 ? 0 : r < 0.84 ? 1 : 2; // 0 giấy chữ nhật · 1 dải xoắn · 2 sao lấp lánh
      const w = kind === 2 ? 3 + Math.random() * 3 : kind === 1 ? 2.2 + Math.random() * 1.5 : 5 + Math.random() * 4;
      return {
        x: Math.random() * W, y: top ? -12 - Math.random() * 60 : Math.random() * H, w,
        h: kind === 1 ? 10 + Math.random() * 6 : 3 + Math.random() * 3,
        vy: kind === 2 ? 14 + Math.random() * 14 : 34 + Math.random() * 38, vx: -10 + Math.random() * 20,
        rot: Math.random() * 6.28, vr: (-3 + Math.random() * 6), ph: Math.random() * 6.28,
        c: kind === 2 ? (Math.random() < 0.7 ? '#ffe7a3' : '#ffffff') : CONFETTI[(Math.random() * CONFETTI.length) | 0],
        kind, a: 0.55 + Math.random() * 0.4,
      };
    };
    const resize = () => {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.round(Math.min(lite ? 34 : 80, (W * H) / (lite ? 17000 : 11000)));
      while (bits.length < want) bits.push(make());
      bits.length = want;
    };
    const fwDays = () => { const { m, day } = vnDate(); return (m === 0 && day <= 3) || Date.now() >= NY_TARGET - 60_000 && Date.now() < NY_TARGET + 3 * 86400_000; };
    const burst = () => {
      const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.3);
      const c = FW[(Math.random() * FW.length) | 0], n = lite ? 26 : 46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = 70 + Math.random() * 90;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 1 + Math.random() * 0.5, c: Math.random() < 0.25 ? '#fff' : c });
      }
    };
    const drawStar = (b: Bit, t: number) => {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 420 + b.ph));
      ctx.globalAlpha = b.a * tw;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot * 0.2);
      const r = b.w;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.8); ctx.quadraticCurveTo(0, 0, r * 1.8, 0); ctx.quadraticCurveTo(0, 0, 0, r * 1.8); ctx.quadraticCurveTo(0, 0, -r * 1.8, 0); ctx.quadraticCurveTo(0, 0, 0, -r * 1.8);
      ctx.fillStyle = b.c; ctx.fill();
      ctx.restore();
    };
    const frame = (t: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.y += b.vy * dt;
        b.x += (b.vx + Math.sin(t / 900 + b.ph) * 18) * dt;
        b.rot += b.vr * dt;
        if (b.y > H + 16) Object.assign(b, make(true));
        if (b.x < -16) b.x = W + 12; else if (b.x > W + 16) b.x = -12;
        if (b.kind === 2) { drawStar(b, t); continue; }
        ctx.globalAlpha = b.a;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.scale(1, Math.cos(t / 260 + b.ph)); // lật như giấy bay
        ctx.fillStyle = b.c;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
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
