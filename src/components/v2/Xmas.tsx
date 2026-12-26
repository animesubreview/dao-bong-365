/* ════════════════════════════════════════════════════════════════════
   Trang trí Noel: tuyết rơi (canvas nhẹ), nón Noel trên logo, dây đèn nháy,
   nút bật/tắt tuyết. Tự bật trong mùa lễ (1/12 → 25/12), người xem có thể tắt.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { isLiteDevice } from '../../lib/perf';

const KEY = 'dp_xmas_snow';          // 'on' | 'off'
const EVT = 'dp-xmas-change';

/** Mùa Noel: 1/12 → hết 25/12 (giờ VN); từ 26/12 chuyển sang giao diện Năm Mới (NewYear.tsx).
 *  Thêm ?noel=1 vào link để xem thử ngoài mùa. */
export function isXmasSeason(d = new Date()): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('noel') === '1') { sessionStorage.setItem('dp_noel_force', '1'); sessionStorage.removeItem('dp_ny_force'); }
    if (q.get('namMoi') === '1' || q.get('namoi') === '1') sessionStorage.removeItem('dp_noel_force');
  } catch {}
  try { if (sessionStorage.getItem('dp_noel_force') === '1') return true; } catch {}
  try { if (sessionStorage.getItem('dp_ny_force') === '1') return false; } catch {}
  const vn = new Date(d.getTime() + 7 * 3600_000);
  return vn.getUTCMonth() === 11 && vn.getUTCDate() <= 25;
}

function readSnow(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function useXmas() {
  const [season] = useState(isXmasSeason);
  const [snow, setSnowState] = useState(readSnow);
  useEffect(() => {
    const h = () => setSnowState(readSnow());
    window.addEventListener(EVT, h);
    return () => window.removeEventListener(EVT, h);
  }, []);
  const setSnow = (on: boolean) => {
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
    window.dispatchEvent(new Event(EVT));
  };
  return { season, snow: season && snow, setSnow };
}

/* ─── Nón Noel (SVG) ─── */
export function SantaHat({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  // id gradient riêng cho từng nón: nếu trùng id mà bản đầu nằm trong phần tử ẩn (display:none)
  // thì Chrome không tô được màu → nón trong suốt.
  const uid = useId().replace(/:/g, '');
  const red = `sh-red-${uid}`, fur = `sh-fur-${uid}`;
  return (
    <svg viewBox="0 0 64 56" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4d5e" /><stop offset=".55" stopColor="#e11d2e" /><stop offset="1" stopColor="#9f1220" />
        </linearGradient>
        <radialGradient id={fur} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#dbe3ee" />
        </radialGradient>
      </defs>
      {/* thân nón cong về bên phải */}
      <path d="M8 40 C 12 22, 24 8, 40 6 C 50 5, 58 12, 56 22 C 52 18, 46 17, 42 20 C 46 26, 50 33, 54 40 Z" fill={`url(#${red})`} />
      <path d="M14 36 C 18 24, 27 13, 39 10" stroke="#ffffff" strokeOpacity=".25" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* viền lông trắng */}
      <rect x="4" y="36" width="54" height="13" rx="6.5" fill={`url(#${fur})`} />
      <circle cx="12" cy="42" r="1.6" fill="#cbd5e1" /><circle cx="26" cy="44" r="1.4" fill="#cbd5e1" /><circle cx="42" cy="41.5" r="1.5" fill="#cbd5e1" />
      {/* quả bông */}
      <circle cx="56" cy="24" r="6.5" fill={`url(#${fur})`} />
    </svg>
  );
}

/* ─── Dây đèn nháy dưới thanh header ─── */
const BULBS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ef4444', '#facc15', '#22c55e', '#3b82f6'];
export function XmasLights({ className = '', n = 22 }: { className?: string; n?: number }) {
  return (
    <div className={`xmas-lights ${className}`} aria-hidden>
      <svg className="absolute inset-x-0 top-0 w-full h-[14px]" preserveAspectRatio="none" viewBox={`0 0 ${n * 40} 14`}>
        <path d={Array.from({ length: n }, (_, i) => `${i ? '' : 'M0 2 '}Q ${i * 40 + 20} 13 ${i * 40 + 40} 2`).join(' ')} stroke="rgba(148,163,184,.55)" strokeWidth="1.5" fill="none" />
      </svg>
      <div className="absolute inset-x-0 top-0 flex justify-around">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className="xmas-bulb" style={{ '--c': BULBS[i % BULBS.length], animationDelay: `${(i % 4) * 0.45}s`, marginTop: 7 } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}

/* ─── Nút bật/tắt tuyết ─── */
export function SnowToggle({ className = '' }: { className?: string }) {
  const { season, snow, setSnow } = useXmas();
  if (!season) return null;
  return (
    <button type="button" onClick={() => setSnow(!snow)} aria-pressed={snow}
      title={snow ? 'Tắt tuyết rơi' : 'Bật tuyết rơi'} aria-label={snow ? 'Tắt tuyết rơi' : 'Bật tuyết rơi'}
      className={`w-10 h-10 rounded-full flex items-center justify-center border transition active:scale-90 ${snow ? 'border-sky-300/50 bg-sky-400/15 text-sky-100 shadow-[0_0_16px_rgba(125,211,252,.35)]' : 'border-white/15 bg-white/5 text-slate-400'} ${className}`}>
      <Snowflake size={19} className={snow ? 'xmas-spin' : ''} />
    </button>
  );
}

/* ─── Tuyết rơi toàn màn hình (canvas, không chặn thao tác) ─── */
interface Flake { x: number; y: number; r: number; vy: number; vx: number; ph: number; a: number; star: boolean }

export function Snowfall() {
  const { snow, season } = useXmas();
  const ref = useRef<HTMLCanvasElement>(null);

  // Bật trang trí Noel bằng CSS cho toàn web (navbar, poster, tiêu đề, footer…) — xem "html.dp-xmas" trong index.css
  useEffect(() => {
    document.documentElement.classList.toggle('dp-xmas', season);
    return () => document.documentElement.classList.remove('dp-xmas');
  }, [season]);

  useEffect(() => {
    if (!snow) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (document.documentElement.classList.contains('dp-reduce-motion')) return;
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const lite = isLiteDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
    let W = 0, H = 0, flakes: Flake[] = [], raf = 0, last = performance.now(), running = true;

    const make = (top = false): Flake => {
      const star = Math.random() < 0.09;
      const r = star ? 5 + Math.random() * 4 : 0.8 + Math.random() * 2.4;
      return {
        x: Math.random() * W, y: top ? -10 - Math.random() * 40 : Math.random() * H, r,
        vy: (star ? 18 : 22) + r * 9 + Math.random() * 16, vx: -6 + Math.random() * 12,
        ph: Math.random() * Math.PI * 2, a: 0.45 + Math.random() * 0.5, star,
      };
    };
    const resize = () => {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.round(Math.min(lite ? 40 : 110, (W * H) / (lite ? 16000 : 9000)));
      while (flakes.length < want) flakes.push(make());
      flakes.length = want;
    };
    const drawStar = (f: Flake, t: number) => {
      ctx.save();
      ctx.translate(f.x, f.y); ctx.rotate(t / 2400 + f.ph);
      ctx.strokeStyle = `rgba(255,255,255,${f.a})`; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(-f.r, 0); ctx.lineTo(f.r, 0);
        ctx.moveTo(f.r * 0.55, 0); ctx.lineTo(f.r * 0.8, f.r * 0.22); ctx.moveTo(f.r * 0.55, 0); ctx.lineTo(f.r * 0.8, -f.r * 0.22);
        ctx.moveTo(-f.r * 0.55, 0); ctx.lineTo(-f.r * 0.8, f.r * 0.22); ctx.moveTo(-f.r * 0.55, 0); ctx.lineTo(-f.r * 0.8, -f.r * 0.22);
        ctx.stroke();
      }
      ctx.restore();
    };
    const frame = (t: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(t / 1300 + f.ph) * 14) * dt;
        if (f.y > H + 12) Object.assign(f, make(true));
        if (f.x < -12) f.x = W + 10; else if (f.x > W + 12) f.x = -10;
        if (f.star) { drawStar(f, t); continue; }
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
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
  }, [snow]);

  if (!snow) return null;
  return <canvas ref={ref} className="fixed inset-0 z-[70] pointer-events-none" aria-hidden />;
}

/* ─── Mục "Giáng Sinh" dùng chung cho menu, thanh bên, tab, trang chủ ─── */
export const XMAS_TOPIC_PATH = '/chu-de/giang-sinh';

/** Phim Giáng Sinh / Noel: gộp nhiều từ khoá, bỏ trùng; lưu trong bộ nhớ để không gọi lại */
let xmasCache: Promise<any[]> | null = null;
export function fetchXmasMovies(search: (q: string, page: number, limit: number) => Promise<{ items?: any[] }>): Promise<any[]> {
  if (!xmasCache) {
    xmasCache = Promise.all(['Giáng Sinh', 'Noel', 'Christmas'].map(q => search(q, 1, 24).then(r => r.items || []).catch(() => [])))
      .then(lists => {
        const seen = new Set<string>(); const out: any[] = [];
        // xen kẽ kết quả các từ khoá cho hàng phim đa dạng
        for (let i = 0; i < 24; i++) for (const l of lists) { const m = l[i]; if (m?.slug && !seen.has(m.slug)) { seen.add(m.slug); out.push(m); } }
        if (!out.length) xmasCache = null;
        return out;
      });
  }
  return xmasCache;
}
