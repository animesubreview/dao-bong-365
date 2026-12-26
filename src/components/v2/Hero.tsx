/* ════════════════════════════════════════════════════════════════════
   Hero trang chủ v2 — khung chiếu điện ảnh toàn màn hình.
   PC: ảnh nền ngang + hiệu ứng zoom chậm, thông tin bên trái, dải poster
       chọn phim bên phải có thanh đếm thời gian; phím ← → để chuyển.
   Điện thoại: poster dọc tràn màn hình, vuốt trái/phải, chấm tiến độ.
   Tự dừng khi rê chuột / chuyển tab / cuộn khỏi màn hình.
   ════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Info, Plus, Check, Star, Film, Heart } from 'lucide-react';
import type { Movie } from '../../types';
import { movieApi } from '../../services/api';
import PosterImg from '../PosterImg';
import { toggleFavorite, useIsFavorite, lastWatched } from '../../lib/library';
import { episodeLabel, historyWatchLink } from '../../lib/watchHistory';
import { cdn, dec, hImg, vImg, stripHtml, getDetailCached, detailPath, toast } from './kit';
import { openQuickView } from './QuickView';
import { useXmas } from './Xmas';
import { useNySeason } from './NewYear';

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

function FavBtn({ m, plain }: { m: any; plain?: boolean }) {
  const fav = useIsFavorite(m.slug);
  if (m.isManual) return null;
  if (plain) {
    return (
      <button onClick={() => { const on = toggleFavorite(m); toast(on ? 'Đã thêm vào Yêu thích' : 'Đã bỏ khỏi Yêu thích', on ? '❤️' : '🗑️'); }}
        aria-label="Yêu thích" title="Yêu thích" className={fav ? 'is-on' : ''}>
        <Heart size={19} className={fav ? 'fill-current' : ''} />
      </button>
    );
  }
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
  const { season: ny } = useNySeason();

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

      {/* Nội dung (kiểu auraflix): tên phim màu nhấn, ô thông tin viền, thể loại, mô tả, nút play tròn */}
      <div className="relative z-10 h-full v2-container flex flex-col justify-end pb-[clamp(56px,9vh,110px)]">
        <div key={cur.slug} className="max-w-[680px] v2-hero-copy">
          {cur.isManual && <span className="v2-hero-kicker mb-3 inline-flex">★ Độc quyền</span>}
          <HeroTitle m={cur} />
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {cur.year && <span className="af-box">{cur.year}</span>}
            {cur.quality && <span className="af-box">{cur.quality}</span>}
            {lang && <span className="af-box">{lang}</span>}
            {epBox(cur.episode_current) && <span className="af-box">{epBox(cur.episode_current)}</span>}
            {vote > 0 && <span className="af-box !border-amber-300/50 text-amber-300 inline-flex items-center gap-1"><Star size={12} className="fill-current" />{vote.toFixed(1)}</span>}
          </div>
          {genres.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {genres.map(g => <Link key={g.slug} to={`/the-loai/${g.slug}`} className="af-genre">{g.name}</Link>)}
            </div>
          )}
          {synopsis && <p className="text-white/80 text-[15px] leading-relaxed mt-4 line-clamp-3 max-w-[600px]">{synopsis}</p>}

          <div className="flex items-center gap-3 mt-6">
            <Link to={playTo} className={`af-play ${xmas ? 'xmas-cap' : ''} ${ny ? 'ny-cap' : ''}`} aria-label={resume ? `Xem tiếp ${episodeLabel(resume)}` : 'Xem ngay'} title={resume ? `Xem tiếp ${episodeLabel(resume)}` : 'Xem ngay'}>
              <Play size={26} className="fill-current ml-1" />
            </Link>
            <div className="af-pillgroup">
              <FavBtn m={cur} plain />
              {cur.isManual
                ? <Link to={detailPath(cur)} aria-label="Chi tiết" title="Chi tiết"><Info size={19} /></Link>
                : <button onClick={() => openQuickView(cur)} aria-label="Thông tin" title="Thông tin"><Info size={19} /></button>}
              {cur.trailer_url && <button onClick={() => openQuickView(cur)} aria-label="Trailer" title="Xem trailer"><Film size={18} /></button>}
            </div>
            {resume && <span className="text-[13px] text-white/70 font-semibold">Xem tiếp {episodeLabel(resume)}</span>}
          </div>
        </div>

        {/* Chấm tiến độ (máy tính bảng) */}
        <div className="lg:hidden flex items-center gap-1.5 mt-6">
          {items.map((_, i) => (
            <button key={i} onClick={() => go(i)} aria-label={`Phim ${i + 1}`} className={`v2-dot ${i === idx ? 'is-on' : ''}`}>
              {i === idx && <span key={tick} className="v2-dot-fill" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !visible ? 'paused' : 'running' }} />}
            </button>
          ))}
        </div>
      </div>

      {/* Dải ảnh nhỏ chọn phim (góc dưới phải) */}
      <div className="hidden lg:flex absolute z-10 right-[max(2rem,3vw)] bottom-[clamp(56px,9vh,110px)] items-center gap-2.5">
        {items.slice(0, 6).map((m: any, i) => (
          <button key={m.slug} onClick={() => go(i)} aria-label={dec(m.name)} title={dec(m.name)}
            className={`af-thumb ${i === idx ? 'is-on' : ''}`}>
            <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} movieSlug={m.slug} alt="" className="absolute inset-0 w-full h-full object-cover" />
            {i === idx && (
              <span className="absolute left-0 right-0 bottom-0 h-[3px] bg-white/25">
                <span key={tick} className="v2-dot-fill" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused || !visible ? 'paused' : 'running' }} />
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Tên phim trên banner PC: có logo tên phim (phim thủ công) thì hiện logo, ảnh lỗi thì quay về chữ */
function HeroTitle({ m }: { m: any }) {
  const [bad, setBad] = useState(false);
  const logo = typeof m.title_logo === 'string' ? m.title_logo.trim() : '';
  if (logo && !bad) {
    return (
      <>
        <h2 className="af-hero-logo">
          <img src={logo} alt={dec(m.name)} loading="eager" decoding="async" onError={() => setBad(true)} />
        </h2>
        <p className="af-hero-origin">{dec(m.name)}</p>
      </>
    );
  }
  return (
    <>
      <h2 className="af-hero-title">{dec(m.name)}</h2>
      {m.origin_name && m.origin_name !== m.name && <p className="af-hero-origin">{dec(m.origin_name)}</p>}
    </>
  );
}

/** "1087/1221", "Tập 12", "Full" — ô nhỏ trên banner */
function epBox(ep?: string) {
  const e = (ep || '').trim();
  if (!e) return '';
  const f = e.match(/(\d+)\s*\/\s*(\d+)/);
  if (f) return `${f[1]}/${f[2]}`;
  const t = e.match(/tập\s*(\d+)/i);
  if (t) return `Tập ${t[1]}`;
  return /full|hoàn tất/i.test(e) ? 'Full' : (e.length <= 12 ? e : '');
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
  const { season: nySeason } = useNySeason();
  const [drag, setDrag] = useState(0);            // độ lệch khi kéo, tính theo % chiều rộng thẻ
  const st = useRef<{ x: number; y: number; w: number; t?: number; lock?: 'x' | 'y' } | null>(null);
  const moved = useRef(false);
  // Phim vừa rời khỏi giữa → giữ nền của nó bên dưới trong lúc nền mới mờ dần lên
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const lastIdx = useRef(idx);
  useEffect(() => { if (lastIdx.current !== idx) { setPrevIdx(lastIdx.current); lastIdx.current = idx; } }, [idx]);

  const onStart = (e: React.TouchEvent) => {
    const card = (e.currentTarget as HTMLElement).querySelector('.mh-card.is-center') as HTMLElement | null;
    st.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, w: card?.offsetWidth || 260, t: Date.now() };
    moved.current = false; setPaused(true);
  };
  const onMove = (e: React.TouchEvent) => {
    const s = st.current; if (!s) return;
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) s.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (s.lock === 'x') {
      moved.current = true;
      const v = Math.max(-120, Math.min(120, (dx / s.w) * 100));
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => { raf.current = 0; setDrag(v); });
    }
  };
  const raf = useRef(0);
  const onEnd = () => {
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; }
    const s = st.current; st.current = null; setPaused(false);
    if (s?.lock === 'x') {
      const fast = Date.now() - (s.t || 0) < 260;            // vuốt nhanh: kéo ngắn cũng chuyển
      const lim = fast ? 7 : 18;
      if (drag < -lim) go(idx + 1); else if (drag > lim) go(idx - 1);
    }
    setDrag(0);
  };

  const ep = epShortLabel(cur.episode_current);
  const chips = [cur.year, lang && lang.split(/[+,]/)[0].trim(), ep].filter(Boolean) as string[];

  return (
    <section ref={rootRef as any} className="relative overflow-hidden bg-[#05060a] pt-[calc(var(--app-header-h,64px)+60px)] pb-5"
      aria-roledescription="carousel" aria-label="Phim nổi bật">
      {/* Nền mờ theo poster đang chọn */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        {[prevIdx, idx].filter((v, k, a) => v != null && a.indexOf(v) === k).map(i => {
          const m = items[i as number]; if (!m) return null;
          return <div key={m.slug} className={`mh-bg ${i === idx ? 'is-on' : ''}`} style={{ backgroundImage: `url("${cdn(vImg(m))}")` }} />;
        })}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-[var(--bg)]" />
      </div>

      {/* Băng chuyền */}
      <div className={`mh-track relative ${drag ? 'mh-dragging' : ''}`} style={{ height: 'calc(min(52vw, 290px) * 1.5 + 6px)' }}
        onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
        {items.map((m: any, i) => {
          let d = i - idx;
          if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          if (Math.abs(d) > 2) return null;
          const off = d + drag / 82;                           // bám theo ngón tay
          const a = Math.min(Math.abs(off), 2);
          const center = d === 0;
          const style: React.CSSProperties = {
            // poster bên ló ra ~1/4, nhỏ lại, nghiêng nhẹ vào trong (3D) và tối dần
            transform: `translate3d(calc(-50% + ${off * 82}%), ${Math.min(a, 1) * 4}%, 0) scale(${1 - Math.min(a, 1) * 0.15}) rotateY(${Math.max(-1, Math.min(1, off)) * -9}deg)`,
            zIndex: 10 - Math.round(a * 3),
            opacity: a > 1.55 ? 0 : 1,
            filter: `brightness(${1 - Math.min(a, 1) * 0.45}) saturate(${1 - Math.min(a, 1) * 0.15})`,
          };
          return (
            <div key={m.slug} className={`mh-card ${center ? 'is-center' : 'is-side'}`} style={style} aria-hidden={!center}>
              <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt={dec(m.name)}
                loading={Math.abs(d) <= 1 ? 'eager' : 'lazy'} className="absolute inset-0 w-full h-full object-cover" />
              <span className="mh-shine" aria-hidden />
              {m.quality && <span className="mh-badge absolute top-3 left-3 text-[11px] font-black px-2 py-1 rounded-lg bg-black/55 backdrop-blur text-white border border-white/15">{m.quality}</span>}
              {center ? (
                <Link to={detailPath(m)} className="absolute inset-0" onClick={e => { if (moved.current) e.preventDefault(); }} aria-label={dec(m.name)} />
              ) : (
                <button type="button" className="absolute inset-0" tabIndex={-1} onClick={() => !moved.current && go(i)} aria-label={dec(m.name)} />
              )}
            </div>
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
          <Link to={playTo} className={`v2-btn-primary h-[50px] !rounded-2xl text-[16px] ${season ? 'xmas-cap' : ''} ${nySeason ? 'ny-cap' : ''}`}>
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
