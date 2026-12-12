/* ════════════════════════════════════════════════════════════════════
   Hero trang chủ v2 — khung chiếu điện ảnh toàn màn hình.
   PC: ảnh nền ngang + hiệu ứng zoom chậm, thông tin bên trái, dải poster
       chọn phim bên phải có thanh đếm thời gian; phím ← → để chuyển.
   Điện thoại: poster dọc tràn màn hình, vuốt trái/phải, chấm tiến độ.
   Tự dừng khi rê chuột / chuyển tab / cuộn khỏi màn hình.
   ════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Info, Plus, Check, Star, Volume2, Film, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Movie } from '../../types';
import { movieApi } from '../../services/api';
import PosterImg from '../PosterImg';
import { toggleFavorite, useIsFavorite, lastWatched } from '../../lib/library';
import { episodeLabel, historyWatchLink } from '../../lib/watchHistory';
import { cdn, dec, hImg, vImg, stripHtml, getDetailCached, detailPath, toast } from './kit';
import { openQuickView } from './QuickView';

const DURATION = 8000;

function FavBtn({ m }: { m: any }) {
  const fav = useIsFavorite(m.slug);
  if (m.isManual) return null;
  return (
    <button
      onClick={() => { const on = toggleFavorite(m); toast(on ? 'Đã thêm vào Danh sách của tôi' : 'Đã bỏ khỏi danh sách', on ? '✅' : '🗑️'); }}
      className={`v2-round-btn ${fav ? 'is-on' : ''}`} aria-label="Danh sách của tôi" title="Danh sách của tôi">
      {fav ? <Check size={20} strokeWidth={3} /> : <Plus size={21} strokeWidth={2.4} />}
    </button>
  );
}

export default function Hero({ movies }: { movies: Movie[] }) {
  const items = movies.slice(0, 8);
  const [idx, setIdx] = useState(0);
  const [details, setDetails] = useState<Record<string, any>>({});
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0); // reset thanh tiến độ
  const rootRef = useRef<HTMLElement>(null);
  const n = items.length;

  const go = useCallback((i: number) => { if (!n) return; setIdx(((i % n) + n) % n); setTick(t => t + 1); }, [n]);

  // Tải chi tiết (mô tả, thể loại, điểm) cho phim đang chiếu + phim kế tiếp
  useEffect(() => {
    [idx, idx + 1].forEach(i => {
      const m: any = items[i % Math.max(n, 1)];
      if (!m || m.isManual || details[m.slug]) return;
      getDetailCached(m.slug).then(d => { if (d?.movie) setDetails(p => ({ ...p, [m.slug]: d.movie })); });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, n]);

  // Tự chuyển
  useEffect(() => {
    if (n < 2 || paused || !visible) return;
    const t = setTimeout(() => go(idx + 1), DURATION);
    return () => clearTimeout(t);
  }, [idx, n, paused, visible, tick, go]);

  // Dừng khi khuất màn hình / chuyển tab
  useEffect(() => {
    const el = rootRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && !document.hidden), { threshold: 0.35 });
    io.observe(el);
    const vis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, []);

  // Phím mũi tên
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (!visible || t?.closest('input,textarea,[contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') go(idx + 1);
      if (e.key === 'ArrowLeft') go(idx - 1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [idx, visible, go]);

  // Vuốt (cảm ứng)
  const sx = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { sx.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setPaused(true); };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = sx.current; sx.current = null; setPaused(false);
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
  };

  if (!n) {
    return <section className="v2-hero"><div className="absolute inset-0 dp-skeleton" /></section>;
  }

  const cur: any = { ...items[idx], ...(details[items[idx].slug] || {}) };
  const synopsis = stripHtml(cur.content);
  const vote = Number(cur.tmdb?.vote_average) || 0;
  const lang = movieApi.cleanLang(cur.lang || '');
  const resume = !cur.isManual ? lastWatched(cur.slug) : null;
  const playTo = resume ? historyWatchLink(resume) : detailPath(cur);
  const genres: any[] = (cur.category || []).slice(0, 4);

  return (
    <section
      ref={rootRef}
      className="v2-hero group/hero"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
      aria-roledescription="carousel" aria-label="Phim nổi bật"
    >
      {/* Ảnh nền: xếp chồng, chỉ slide đang chọn hiện rõ (crossfade) */}
      <div className="absolute inset-0 overflow-hidden">
        {items.map((m: any, i) => {
          const near = i === idx || i === (idx + 1) % n || i === (idx - 1 + n) % n;
          if (!near) return null;
          return (
            <div key={m.slug} className={`v2-hero-slide ${i === idx ? 'is-active' : ''}`} aria-hidden={i !== idx}>
              <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} movieSlug={m.slug} alt="" loading={i === idx ? 'eager' : 'lazy'}
                className="hidden md:block absolute inset-0 w-full h-full object-cover v2-kenburns" />
              <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt="" loading={i === idx ? 'eager' : 'lazy'}
                className="md:hidden absolute inset-0 w-full h-full object-cover object-top v2-kenburns" />
            </div>
          );
        })}
        <div className="v2-hero-shade" />
      </div>

      {/* Nội dung */}
      <div className="relative z-10 h-full v2-container flex flex-col justify-end pb-[calc(env(safe-area-inset-bottom,0px)+20px)] md:pb-[clamp(56px,9vh,110px)]">
        <div key={cur.slug} className="max-w-[640px] v2-hero-copy">
          <div className="flex items-center gap-2 mb-2.5 md:mb-3">
            <span className="v2-hero-kicker">
              {cur.isManual ? '★ Độc quyền' : idx === 0 ? '🔥 Nổi bật hôm nay' : `#${idx + 1} Thịnh hành`}
            </span>
            {epLabel(cur.episode_current) && <span className="text-[12px] md:text-[13px] text-white/80 font-semibold">{epLabel(cur.episode_current)}</span>}
          </div>
          <h2 className="v2-hero-title">{dec(cur.name)}</h2>
          {cur.origin_name && cur.origin_name !== cur.name && (
            <p className="text-white/70 text-[14px] md:text-lg font-medium mt-1.5 line-clamp-1">{dec(cur.origin_name)}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-3 text-[12.5px] md:text-sm text-white/85">
            {vote > 0 && <span className="inline-flex items-center gap-1 font-bold text-amber-300"><Star size={14} className="fill-current" />{vote.toFixed(1)}</span>}
            {cur.year && <span className="font-semibold">{cur.year}</span>}
            {cur.quality && <span className="px-1.5 py-[1px] rounded border border-white/40 text-[11px] font-bold">{cur.quality}</span>}
            {lang && <span className="inline-flex items-center gap-1"><Volume2 size={13} />{lang}</span>}
            {cur.time && <span>{dec(cur.time)}</span>}
          </div>
          {genres.length > 0 && (
            <div className="hidden md:flex flex-wrap gap-1.5 mt-3">
              {genres.map(g => <Link key={g.slug} to={`/the-loai/${g.slug}`} className="v2-genre-pill">{g.name}</Link>)}
            </div>
          )}
          {synopsis && <p className="hidden md:block text-white/75 text-[15px] leading-relaxed mt-4 line-clamp-3 max-w-[560px]">{synopsis}</p>}

          <div className="flex items-center gap-2.5 md:gap-3 mt-5 md:mt-6">
            <Link to={playTo} className="v2-btn-primary h-12 md:h-[52px] px-6 md:px-8 text-[15px] md:text-base flex-1 md:flex-none">
              <Play size={20} className="fill-current" />
              {resume ? `Xem tiếp ${episodeLabel(resume)}`.trim() : 'Xem ngay'}
            </Link>
            <button onClick={() => (cur.isManual ? null : openQuickView(cur))}
              className={`v2-btn-ghost h-12 md:h-[52px] px-5 md:px-6 text-[15px] ${cur.isManual ? 'hidden' : ''}`}>
              <Info size={19} /> <span className="hidden sm:inline">Thông tin</span>
            </button>
            {cur.isManual && <Link to={detailPath(cur)} className="v2-btn-ghost h-12 px-5"><Info size={19} /> Chi tiết</Link>}
            <FavBtn m={cur} />
            {cur.trailer_url && (
              <button onClick={() => openQuickView(cur)} className="v2-round-btn hidden md:flex" aria-label="Trailer" title="Xem trailer">
                <Film size={19} />
              </button>
            )}
          </div>
        </div>

        {/* Chấm tiến độ (điện thoại, máy tính bảng, laptop nhỏ) */}
        <div className="2xl:hidden flex items-center justify-center md:justify-start gap-1.5 mt-5 md:mt-7">
          {items.map((_, i) => (
            <button key={i} onClick={() => go(i)} aria-label={`Phim ${i + 1}`} className={`v2-dot ${i === idx ? 'is-on' : ''}`}>
              {i === idx && <span key={tick} className="v2-dot-fill" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !visible ? 'paused' : 'running' }} />}
            </button>
          ))}
        </div>
      </div>

      {/* Dải chọn phim (PC) */}
      <div className="hidden 2xl:flex absolute z-10 right-[max(2rem,3vw)] bottom-[clamp(56px,9vh,110px)] items-end gap-2.5">
        <button onClick={() => go(idx - 1)} className="v2-round-btn !w-9 !h-9 opacity-0 group-hover/hero:opacity-100" aria-label="Phim trước"><ChevronLeft size={18} /></button>
        {items.map((m: any, i) => (
          <button key={m.slug} onClick={() => go(i)} aria-label={dec(m.name)} title={dec(m.name)}
            className={`v2-hero-thumb ${i === idx ? 'is-on' : ''}`}>
            <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt="" className="absolute inset-0 w-full h-full object-cover" />
            {i === idx && (
              <span className="absolute left-0 right-0 bottom-0 h-[3px] bg-white/25">
                <span key={tick} className="v2-dot-fill" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !visible ? 'paused' : 'running' }} />
              </span>
            )}
          </button>
        ))}
        <button onClick={() => go(idx + 1)} className="v2-round-btn !w-9 !h-9 opacity-0 group-hover/hero:opacity-100" aria-label="Phim sau"><ChevronRight size={18} /></button>
      </div>
    </section>
  );
}

function epLabel(ep?: string) {
  if (!ep) return '';
  const done = ep.match(/hoàn tất\s*\((\d+)\/(\d+)\)/i);
  if (done) return `Trọn bộ ${done[2]} tập`;
  const t = ep.match(/tập\s*(\d+)/i);
  if (t) return `Đã có tập ${t[1]}`;
  return /full/i.test(ep) ? 'Bản đầy đủ' : '';
}
