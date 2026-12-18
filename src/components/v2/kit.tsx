/* ════════════════════════════════════════════════════════════════════
   Bộ khung giao diện mới (v2) dùng chung: tiện ích chữ/ảnh, nhãn phim,
   hàng cuộn ngang có mũi tên + kéo chuột, tiêu đề mục, skeleton, toast.
   ════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { movieApi } from '../../services/api';
import type { Movie } from '../../types';

/* ─── chữ ─── */
export const dec = (s?: any) =>
  toStr(s).replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
export const stripHtml = (s?: string) => dec((s || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
export const norm = (s: any) => toStr(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/* ─── ảnh: lấy thẳng CDN gốc phimimg.com (nhanh), PosterImg tự lùi về nguồn khác khi lỗi ─── */
/** Ảnh/chữ từ API đôi khi là mảng, object hoặc số (VD ['a.jpg'], {url:...}) → luôn đổi về chuỗi để không lỗi. */
export const toStr = (v: any): string => {
  if (v == null || v === false) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return toStr(v.find(x => toStr(x)));
  if (typeof v === 'object') return toStr(v.url ?? v.link ?? v.src ?? v.path ?? '');
  return String(v);
};

export const cdn = (raw?: any) => {
  const p = toStr(raw).trim();
  if (!p) return '';
  if (/^(https?:)?\/\/img\.phimapi\.com\//.test(p)) return p.replace(/^(https?:)?\/\/img\.phimapi\.com\//, 'https://phimimg.com/');
  if (/^https?:\/\//.test(p) || p.startsWith('//') || p.startsWith('/assets/')) return movieApi.getImageUrl(p);
  return 'https://phimimg.com/' + p.replace(/^\/+/, '').replace(/.*uploads\/movies\//, 'uploads/movies/');
};
export const vImg = (m: Partial<Movie>) => toStr(m?.poster_url) || toStr(m?.thumb_url);
export const hImg = (m: Partial<Movie>) => toStr(m?.thumb_url) || toStr(m?.poster_url);
export const detailPath = (m: any) => (m?.isManual ? `/manual/${m.manualId}` : `/phim/${m?.slug}`);

/* ─── nhãn ─── */
export function epShort(ep?: string): string {
  if (!ep) return '';
  const done = ep.match(/hoàn tất\s*\((\d+)\/(\d+)\)/i);
  if (done) return `Trọn bộ ${done[2]} tập`;
  const n = ep.match(/tập\s*(\d+)(?:\s*\/\s*(\d+))?/i);
  if (n) return n[2] ? `Tập ${n[1]}/${n[2]}` : `Tập ${n[1]}`;
  if (/^full$/i.test(ep.trim()) || /hoàn tất/i.test(ep)) return 'Full';
  return ep.length <= 14 ? ep : '';
}
export function langChips(lang?: string): { t: string; c: string }[] {
  const l = (lang || '').toLowerCase();
  const out: { t: string; c: string }[] = [];
  if (l.includes('vietsub') || l.includes('phụ đề')) out.push({ t: 'P.Đề', c: 'v2-chip-sub' });
  if (l.includes('thuyết minh')) out.push({ t: 'T.Minh', c: 'v2-chip-tm' });
  if (l.includes('lồng tiếng')) out.push({ t: 'L.Tiếng', c: 'v2-chip-lt' });
  return out;
}

/* ─── Hàng cuộn ngang: mũi tên hiện khi rê chuột, kéo bằng chuột trên PC, mép mờ ─── */
export function Rail({ children, className = '', gap = 'gap-3 md:gap-4' }: { children: React.ReactNode; className?: string; gap?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const check = useCallback(() => {
    const el = ref.current; if (!el) return;
    setEdge({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check); ro.observe(el);
    return () => { el.removeEventListener('scroll', check); ro.disconnect(); };
  }, [check]);

  // Kéo để cuộn bằng chuột (không ảnh hưởng cảm ứng). Chặn click nếu vừa kéo.
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !ref.current) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
  };
  useEffect(() => {
    const move = (e: MouseEvent) => {
      const d = drag.current; const el = ref.current;
      if (!d || !el) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6) { d.moved = true; el.style.scrollSnapType = 'none'; el.classList.add('v2-dragging'); }
      if (d.moved) el.scrollLeft = d.left - dx;
    };
    const up = () => {
      const el = ref.current;
      if (el) { el.style.scrollSnapType = ''; el.classList.remove('v2-dragging'); }
      setTimeout(() => { drag.current = null; }, 0);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
  }, []);
  const onClickCapture = (e: React.MouseEvent) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } };

  const by = (dir: 1 | -1) => {
    const el = ref.current; if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <div className={`relative group/rail ${className}`}>
      <div
        ref={ref}
        onMouseDown={onMouseDown}
        onClickCapture={onClickCapture}
        onDragStart={e => e.preventDefault()}
        className={`v2-rail flex ${gap} overflow-x-auto snap-x snap-mandatory -mx-4 px-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12 py-2`}
        data-edge-l={edge.l || undefined}
        data-edge-r={edge.r || undefined}
      >
        {children}
      </div>
      {edge.l && (
        <button onClick={() => by(-1)} aria-label="Cuộn trái"
          className="v2-rail-btn left-0 md:-left-3 lg:-left-6"><ChevronLeft size={22} /></button>
      )}
      {edge.r && (
        <button onClick={() => by(1)} aria-label="Cuộn phải"
          className="v2-rail-btn right-0 md:-right-3 lg:-right-6"><ChevronRight size={22} /></button>
      )}
    </div>
  );
}

/* ─── Tiêu đề mục ─── */
export function SectionHead({ title, accent, sub, to, icon, color, right }: {
  title: string; accent?: string; sub?: string; to?: string; icon?: React.ReactNode; color?: string; right?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-3 mb-2 md:mb-3">
      <div className="min-w-0 flex items-center gap-3">
        {icon && <span className="v2-sec-icon shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h2 className="text-[19px] md:text-[24px] font-extrabold tracking-tight leading-tight text-white truncate">
            {title}{accent && <> <span className="v2-accent-text" style={color ? { backgroundImage: `linear-gradient(90deg, ${color}, var(--primary-light))` } : undefined}>{accent}</span></>}
          </h2>
          {sub && <p className="text-[12px] md:text-[13px] text-slate-400 mt-0.5 truncate">{sub}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {right}
        {to && (
          <Link to={to} className="v2-see-all group/see">
            <span className="hidden sm:inline">Xem tất cả</span>
            <ChevronRight size={16} className="transition-transform group-hover/see:translate-x-0.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

/* ─── Skeleton ─── */
export function SkeletonRail({ kind = 'poster', n = 8 }: { kind?: 'poster' | 'wide'; n?: number }) {
  return (
    <div className="flex gap-3 md:gap-4 overflow-hidden py-2">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`shrink-0 ${kind === 'poster' ? 'v2-w-poster' : 'v2-w-wide'}`}>
          <div className="dp-skeleton rounded-xl" style={{ aspectRatio: kind === 'poster' ? '2/3' : '16/9' }} />
          <div className="dp-skeleton rounded h-3 mt-2.5 w-4/5" />
          <div className="dp-skeleton rounded h-2.5 mt-1.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/* ─── Toast nhỏ toàn cục ─── */
type ToastMsg = { id: number; text: string; icon?: string };
export function toast(text: string, icon?: string) {
  window.dispatchEvent(new CustomEvent('dp-toast', { detail: { text, icon } }));
}
export function Toaster() {
  const [list, setList] = useState<ToastMsg[]>([]);
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      const id = Date.now() + Math.random();
      setList(l => [...l.slice(-2), { id, text: d.text, icon: d.icon }]);
      setTimeout(() => setList(l => l.filter(t => t.id !== id)), 2400);
    };
    window.addEventListener('dp-toast', h);
    return () => window.removeEventListener('dp-toast', h);
  }, []);
  if (!list.length) return null;
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+96px)] md:bottom-8 z-[10080] flex flex-col items-center gap-2 pointer-events-none">
      {list.map(t => (
        <div key={t.id} className="v2-toast dp-pop">
          {t.icon && <span className="text-base leading-none">{t.icon}</span>}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Long-press (giữ tay) cho cảm ứng ─── */
export function useLongPress(cb: () => void, ms = 450) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fired = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const clear = () => { clearTimeout(timer.current); start.current = null; };
  return {
    onTouchStart: (e: React.TouchEvent) => {
      fired.current = false;
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      timer.current = setTimeout(() => { fired.current = true; try { navigator.vibrate?.(12); } catch {} cb(); }, ms);
    },
    onTouchMove: (e: React.TouchEvent) => {
      const s = start.current; if (!s) return;
      if (Math.abs(e.touches[0].clientX - s.x) > 10 || Math.abs(e.touches[0].clientY - s.y) > 10) clear();
    },
    onTouchEnd: clear,
    onTouchCancel: clear,
    onContextMenu: (e: React.MouseEvent) => { if (fired.current) e.preventDefault(); },
    onClickCapture: (e: React.MouseEvent) => { if (fired.current) { e.preventDefault(); e.stopPropagation(); fired.current = false; } },
  };
}

/* ─── Bộ nhớ đệm chi tiết phim (Hero, Xem nhanh, thẻ… dùng chung, không gọi API lặp) ─── */
const detailCache = new Map<string, Promise<any>>();
export function getDetailCached(slug: string): Promise<{ movie: any; episodes: any[] } | null> {
  if (!slug) return Promise.resolve(null);
  let p = detailCache.get(slug);
  if (!p) {
    p = movieApi.getMovieDetail(slug)
      .then(r => (r && r.movie ? { movie: r.movie, episodes: r.episodes || [] } : null))
      .catch(() => null);
    p.then(v => { if (!v) detailCache.delete(slug); });
    detailCache.set(slug, p);
  }
  return p;
}

/** Link YouTube → link nhúng */
export function youtubeEmbed(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` : null;
}

export async function shareLink(title: string, url = window.location.href) {
  try {
    if (navigator.share) { await navigator.share({ title, url }); return; }
  } catch { return; }
  try { await navigator.clipboard.writeText(url); toast('Đã chép liên kết', '🔗'); } catch { /* bỏ qua */ }
}
