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
import { useXmas } from './Xmas';

const DURATION = 8000;

function useIsMobile() {
  const q = '(max-width: 767px)';
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const h = () => setM(mq.matches);
    mq.addEventListener?.('change', h);
    return () => mq.removeEventListener?.('change', h);
  }, []);
  return m;
}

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
  const isMobile = useIsMobile();
  const { season: xmas } = useXmas();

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
  }, [isMobile, n > 0]);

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

  if (isMobile) {
    return <MobileHero rootRef={rootRef} items={items} idx={idx} go={go} cur={cur} synopsis={synopsis} lang={lang}
      playTo={playTo} resume={resume} paused={paused} visible={visible} tick={tick} setPaused={setPaused} />;
  }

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
            <Link to={playTo} className={`v2-btn-primary h-12 md:h-[52px] px-6 md:px-8 text-[15px] md:text-base flex-1 md:flex-none ${xmas ? 'xmas-cap' : ''}`}>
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

/* ════════════════════════════════════════════════════════════════════
   Điện thoại: băng chuyền poster lớn ở giữa, 2 poster hai bên ló ra,
   kéo/vuốt theo tay, chạm poster bên để chuyển, chạm poster giữa để mở phim.
   ════════════════════════════════════════════════════════════════════ */
function MobileHero({ rootRef, items, idx, go, cur, synopsis, lang, playTo, resume, paused, visible, tick, setPaused }: {
  rootRef: React.RefObject<HTMLElement>; items: Movie[]; idx: number; go: (i: number) => void; cur: any; synopsis: string; lang: string;
  playTo: string; resume: any; paused: boolean; visible: boolean; tick: number; setPaused: (b: boolean) => void;
}) {
  const n = items.length;
  const { season } = useXmas();
  const [drag, setDrag] = useState(0);            // độ lệch khi kéo, tính theo % chiều rộng thẻ
  const st = useRef<{ x: number; y: number; w: number; lock?: 'x' | 'y' } | null>(null);
  const moved = useRef(false);

  const onStart = (e: React.TouchEvent) => {
    const card = (e.currentTarget as HTMLElement).querySelector('.mh-card.is-center') as HTMLElement | null;
    st.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, w: card?.offsetWidth || 260 };
    moved.current = false; setPaused(true);
  };
  const onMove = (e: React.TouchEvent) => {
    const s = st.current; if (!s) return;
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) s.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (s.lock === 'x') { moved.current = true; setDrag(Math.max(-120, Math.min(120, (dx / s.w) * 100))); }
  };
  const onEnd = () => {
    const s = st.current; st.current = null; setPaused(false);
    if (s?.lock === 'x') {
      if (drag < -18) go(idx + 1); else if (drag > 18) go(idx - 1);
    }
    setDrag(0);
  };

  const ep = epShortLabel(cur.episode_current);
  const chips = [cur.year, lang && lang.split(/[+,]/)[0].trim(), ep].filter(Boolean) as string[];

  return (
    <section ref={rootRef as any} className="relative overflow-hidden bg-[#05060a] pt-[calc(env(safe-area-inset-top,0px)+80px)] pb-5"
      aria-roledescription="carousel" aria-label="Phim nổi bật">
      {/* Nền mờ theo poster đang chọn */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        {items.map((m, i) => i === idx && <div key={m.slug} className="mh-bg dp-fadein" style={{ backgroundImage: `url("${cdn(vImg(m))}")` }} />)}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-[var(--bg)]" />
      </div>

      {/* Băng chuyền */}
      <div className={`relative ${drag ? 'mh-dragging' : ''}`} style={{ height: 'calc(min(58vw, 300px) * 1.5 + 6px)' }}
        onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
        {items.map((m: any, i) => {
          let d = i - idx;
          if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          const off = d + drag / 82;                           // bám theo ngón tay
          const a = Math.abs(off);
          if (Math.abs(d) > 2) return null;
          const scale = 1 - Math.min(a, 1) * 0.14;
          const x = off * 82;                                   // poster bên ló ra ~ 1/4
          const center = d === 0;
          const inner = <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt={dec(m.name)}
            loading={Math.abs(d) <= 1 ? 'eager' : 'lazy'} className="absolute inset-0 w-full h-full object-cover" />;
          const style: React.CSSProperties = {
            transform: `translateX(calc(-50% + ${x}%)) scale(${scale})`,
            zIndex: 10 - Math.round(a * 3), opacity: a > 1.6 ? 0 : 1,
          };
          return center ? (
            <Link key={m.slug} to={detailPath(m)} className="mh-card is-center" style={style}
              onClick={e => { if (moved.current) e.preventDefault(); }} aria-label={dec(m.name)}>
              {inner}
              {m.quality && <span className="absolute top-3 left-3 text-[11px] font-black px-2 py-1 rounded-lg bg-black/55 backdrop-blur text-white border border-white/15">{m.quality}</span>}
            </Link>
          ) : (
            <button key={m.slug} type="button" className="mh-card is-side" style={style} onClick={() => !moved.current && go(i)} aria-label={dec(m.name)}>
              {inner}
            </button>
          );
        })}
      </div>

      {/* Thông tin phim đang chọn */}
      <div key={cur.slug} className="relative mh-copy px-6 mt-4 text-center">
        <h2 className="text-[26px] leading-tight font-black text-white line-clamp-2 drop-shadow">{dec(cur.name)}</h2>
        {cur.origin_name && cur.origin_name !== cur.name && (
          <p className="text-[14.5px] text-white/55 font-semibold mt-1 line-clamp-1">{dec(cur.origin_name)}</p>
        )}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Link to={playTo} className={`v2-btn-primary h-[50px] !rounded-2xl text-[16px] ${season ? 'xmas-cap' : ''}`}>
            <Play size={19} className="fill-current" /> {resume ? 'Xem tiếp' : 'Xem phim'}
          </Link>
          {cur.isManual ? (
            <Link to={detailPath(cur)} className="h-[50px] rounded-2xl bg-white text-slate-900 font-extrabold text-[16px] inline-flex items-center justify-center gap-2 active:scale-[.97] transition">
              <Info size={19} /> Thông tin
            </Link>
          ) : (
            <button onClick={() => openQuickView(cur)} className="h-[50px] rounded-2xl bg-white text-slate-900 font-extrabold text-[16px] inline-flex items-center justify-center gap-2 active:scale-[.97] transition">
              <Info size={19} /> Thông tin
            </button>
          )}
        </div>
        {chips.length > 0 && (
          <div className="flex justify-center flex-wrap gap-2 mt-4">
            {chips.map(c => <span key={c} className="h-8 px-3 inline-flex items-center rounded-lg border border-white/25 text-[13px] font-semibold text-white/90">{c}</span>)}
          </div>
        )}
        {synopsis && <p className="text-[14px] leading-relaxed text-white/65 mt-3.5 line-clamp-3">{synopsis}</p>}
      </div>

      {/* Chấm tiến độ */}
      <div className="relative flex items-center justify-center gap-1.5 mt-4">
        {items.map((_, i) => (
          <button key={i} onClick={() => go(i)} aria-label={`Phim ${i + 1}`} className={`v2-dot ${i === idx ? 'is-on' : ''}`}>
            {i === idx && <span key={tick} className="v2-dot-fill" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !visible ? 'paused' : 'running' }} />}
          </button>
        ))}
      </div>
    </section>
  );
}

function epShortLabel(ep?: string) {
  if (!ep) return '';
  const done = ep.match(/hoàn tất\s*\((\d+)\/(\d+)\)/i);
  if (done) return `Trọn bộ ${done[2]} tập`;
  const t = ep.match(/tập\s*(\d+)/i);
  if (t) return `Tập ${t[1]}`;
  return /full/i.test(ep) ? 'Full' : ep.length <= 12 ? ep : '';
}
