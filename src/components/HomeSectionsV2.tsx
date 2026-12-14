import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Heart, Info, Play } from 'lucide-react';
import { movieApi } from '../services/api';
import { Movie } from '../types';
import PosterImg from './PosterImg';
import { toStr } from './v2/kit';

/* ════════════════════════════════════════════════════════════════════
   Giao diện mục phim mới cho trang chủ:
   tiêu đề 2 màu + dòng phụ + nút "Tất cả" tròn, nhiều kiểu thẻ:
   poster (3 thẻ dọc) · landscape (2 thẻ ngang) · feature (ảnh lớn + poster nhỏ)
   cinema (ảnh lớn + tên đè) · ranked (poster nghiêng có số) · franchise (tab + lưới)
   ════════════════════════════════════════════════════════════════════ */

type Variant = 'poster' | 'landscape' | 'feature' | 'cinema' | 'ranked' | 'franchise' | 'spotlight';

export interface SectionDef {
  title: string;      // phần đầu tiêu đề (màu trắng)
  accent?: string;    // phần sau tiêu đề (màu nhấn)
  color: string;      // màu nhấn (hex)
  sub: string;        // dòng phụ
  to: string;         // link "Tất cả"
  variant: Variant;
  fetch: () => Promise<Movie[]>;
}

const dec = (s?: any) =>
  toStr(s).replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const vImg = (m: Movie) => toStr(m.poster_url) || toStr(m.thumb_url);   // ảnh dọc
const hImg = (m: Movie) => toStr(m.thumb_url) || toStr(m.poster_url);   // ảnh ngang
// Ảnh lấy thẳng từ CDN gốc phimimg.com (nhanh, không giới hạn như img.phimapi.com).
// Lỗi thì PosterImg tự thử lại link cũ → wsrv.nl → ảnh TMDB.
const cdn = (raw?: any) => {
  const p = toStr(raw).trim();
  if (!p) return '';
  if (/^(https?:)?\/\/img\.phimapi\.com\//.test(p)) return p.replace(/^(https?:)?\/\/img\.phimapi\.com\//, 'https://phimimg.com/');
  if (/^https?:\/\//.test(p) || p.startsWith('//')) return movieApi.getImageUrl(p);
  return 'https://phimimg.com/' + p.replace(/^\/+/, '').replace(/.*uploads\/movies\//, 'uploads/movies/');
};
const link = (m: Movie) => `/phim/${m.slug}`;

/* ─── Nhãn ─── */
function epText(ep?: string): string {
  const e = (ep || '').trim();
  if (!e) return '';
  if (/full/i.test(e)) return 'Full';
  const frac = e.match(/(\d+)\s*\/\s*(\d+)/);
  if (frac) return `Tập ${frac[1]}/${frac[2]}`;
  const n = e.match(/(\d+)(?!.*\d)/);
  if (/hoàn tất/i.test(e) && !n) return 'Full';
  return n ? `Tập ${n[1]}` : e;
}

function langTags(lang?: string): { t: string; cls: string }[] {
  const l = (lang || '').toLowerCase();
  const out: { t: string; cls: string }[] = [];
  if (l.includes('vietsub') || l.includes('phụ đề')) out.push({ t: 'P.Đề', cls: 'bg-slate-700/90 text-white' });
  if (l.includes('thuyết')) out.push({ t: 'T.Minh', cls: 'bg-green-600/95 text-white' });
  if (l.includes('lồng')) out.push({ t: 'L.Tiếng', cls: 'bg-blue-600/95 text-white' });
  return out;
}

function EpTag({ m }: { m: Movie }) {
  const t = epText(m.episode_current);
  if (!t) return null;
  return (
    <span className="absolute top-2 left-2 z-[2] text-[11px] md:text-xs font-bold text-white bg-slate-800/85 border border-white/10 backdrop-blur-sm px-2 py-1 rounded-lg">
      {t}
    </span>
  );
}

function LangTags({ m, className = 'absolute bottom-2 left-2' }: { m: Movie; className?: string }) {
  const tags = langTags(m.lang);
  if (!tags.length) return null;
  return (
    <div className={`${className} z-[2] flex gap-1.5`}>
      {tags.map(x => (
        <span key={x.t} className={`text-[11px] md:text-xs font-bold px-2 py-1 rounded-lg ${x.cls}`}>{x.t}</span>
      ))}
    </div>
  );
}

/* ─── Tiêu đề mục ─── */
export function SectionHeaderV2({ def, extra }: { def: SectionDef; extra?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-3">
      <div className="min-w-0">
        <h2 className="text-[22px] md:text-[28px] font-black tracking-tight leading-tight text-white">
          {def.title}
          {def.accent && (
            <>
              {' '}
              <span style={{ color: def.color }}>{def.accent}</span>
            </>
          )}
        </h2>
        <p className="text-[13px] md:text-sm text-slate-400 mt-0.5 truncate">{def.sub}</p>
      </div>
      {extra}
      <Link to={def.to} className="shrink-0 flex items-center gap-2 text-[13px] md:text-sm font-semibold text-slate-300 hover:text-white mt-1">
        Tất cả
        <span className="w-8 h-8 md:w-9 md:h-9 rounded-full border border-white/15 bg-white/5 flex items-center justify-center">
          <ChevronRight size={16} />
        </span>
      </Link>
    </div>
  );
}

/* ─── Hàng cuộn ngang ─── */
function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-1" style={{ scrollbarWidth: 'none' }}>
      {children}
    </div>
  );
}

/* ─── Kiểu thẻ ─── */
function PosterCard({ m, color }: { m: Movie; color: string }) {
  return (
    <Link to={link(m)} className="group shrink-0 snap-start w-[calc((100%-24px)/3)] md:w-[calc((100%-60px)/6)] xl:w-[calc((100%-84px)/8)]">
      <div className="relative rounded-2xl overflow-hidden bg-slate-800 border border-white/5" style={{ aspectRatio: '2/3' }}>
        <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <EpTag m={m} />
        <LangTags m={m} />
      </div>
      <p className="mt-2 font-bold text-[13px] md:text-[15px] text-slate-100 line-clamp-2 leading-snug group-hover:text-green-400 transition-colors">{dec(m.name)}</p>
      <div className="flex items-center justify-between gap-2 text-[11px] md:text-[13px] mt-0.5">
        <span className="text-slate-500 truncate">{dec(m.origin_name)}</span>
        {m.year ? <span className="shrink-0 font-semibold" style={{ color: 'var(--primary-light)' }}>{m.year}</span> : null}
      </div>
    </Link>
  );
}

function LandscapeCard({ m }: { m: Movie }) {
  return (
    <Link to={link(m)} className="group shrink-0 snap-start w-[calc((100%-12px)/2)] md:w-[calc((100%-24px)/3)] xl:w-[calc((100%-36px)/4)]">
      <div className="relative rounded-2xl overflow-hidden bg-slate-800 border border-white/5" style={{ aspectRatio: '16/9' }}>
        <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <EpTag m={m} />
        <LangTags m={m} />
      </div>
      <p className="mt-2 font-bold text-[13px] md:text-[15px] text-slate-100 line-clamp-2 leading-snug group-hover:text-green-400 transition-colors">{dec(m.name)}</p>
      <p className="text-[11px] md:text-[13px] text-slate-500 truncate">{dec(m.origin_name)}</p>
    </Link>
  );
}

function FeatureCard({ m }: { m: Movie }) {
  const meta = [dec(m.episode_current), m.year ? String(m.year) : '', m.time].filter(Boolean);
  return (
    <Link to={link(m)} className="group shrink-0 snap-start w-[92%] md:w-[calc((100%-12px)/2)] xl:w-[calc((100%-24px)/3)] block">
      <div className="relative rounded-2xl overflow-hidden bg-slate-800 border border-white/5" style={{ aspectRatio: '16/9' }}>
        <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
      </div>
      <div className="flex gap-3 -mt-[22%] md:-mt-24 pl-1 relative">
        <div className="relative w-[22%] md:w-[120px] shrink-0 rounded-xl overflow-hidden border-2 border-slate-900 shadow-xl bg-slate-800" style={{ aspectRatio: '2/3' }}>
          <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} alt="" movieSlug={m.slug} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="min-w-0 self-end pb-1 pt-[24%] md:pt-28">
          <p className="font-bold text-[15px] md:text-lg text-white line-clamp-1 group-hover:text-green-400 transition-colors">{dec(m.name)}</p>
          <p className="text-[12px] md:text-sm text-slate-400 truncate">{dec(m.origin_name)}</p>
          <p className="text-[11px] md:text-[13px] text-slate-300 mt-1 truncate">{meta.join('  •  ')}</p>
        </div>
      </div>
    </Link>
  );
}

function CinemaCard({ m }: { m: Movie }) {
  return (
    <Link to={link(m)} className="group shrink-0 snap-start w-[92%] md:w-[calc((100%-12px)/2)] xl:w-[calc((100%-24px)/3)] block">
      <div className="relative rounded-2xl overflow-hidden bg-slate-800 border border-white/5" style={{ aspectRatio: '16/9' }}>
        <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <EpTag m={m} />
        <div className="absolute left-4 right-4 bottom-3 md:left-6 md:bottom-5">
          <p className="font-black text-xl md:text-3xl text-white line-clamp-1 drop-shadow">{dec(m.name)}</p>
          <p className="text-[12px] md:text-sm text-slate-300 truncate">{dec(m.origin_name)}{m.year ? ` · ${m.year}` : ''}</p>
        </div>
      </div>
    </Link>
  );
}

function RankedCard({ m, rank, color }: { m: Movie; rank: number; color: string }) {
  const tilt = rank % 2 === 1 ? 'polygon(0 6%, 100% 0, 100% 100%, 0 100%)' : 'polygon(0 0, 100% 6%, 100% 100%, 0 100%)';
  return (
    <Link to={link(m)} className="group shrink-0 snap-start w-[calc((100%-12px)/2)] md:w-[calc((100%-36px)/4)] xl:w-[calc((100%-60px)/6)]">
      <div className="relative rounded-2xl overflow-hidden bg-slate-800" style={{ aspectRatio: '2/3', clipPath: tilt, borderRadius: 18 }}>
        <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <LangTags m={m} />
      </div>
      <div className="flex gap-2 mt-2">
        <span className="text-4xl md:text-5xl font-black italic leading-none" style={{ color }}>{rank}</span>
        <div className="min-w-0">
          <p className="font-bold text-[14px] md:text-base text-white line-clamp-1 group-hover:text-green-400 transition-colors">{dec(m.name)}</p>
          <p className="text-[12px] text-slate-500 truncate">{dec(m.origin_name)}</p>
          <p className="text-[12px] text-slate-400 mt-0.5">{[m.year, m.quality].filter(Boolean).join('  •  ')}</p>
        </div>
      </div>
    </Link>
  );
}

/* ─── Kiểu "franchise": tab Mới cập nhật / Bản Movie / Bản Bộ + 1 ảnh lớn + lưới 2 cột ─── */
function FranchiseTile({ m, big }: { m: Movie; big?: boolean }) {
  const tags = langTags(m.lang);
  const ep = epText(m.episode_current);
  return (
    <Link to={link(m)} className={`group relative block rounded-2xl overflow-hidden bg-slate-800 border border-white/5 ${big ? 'col-span-2' : ''}`}
      style={{ aspectRatio: big ? '16/9' : '16/9' }}>
      <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} alt={dec(m.name)} movieSlug={m.slug}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
      <div className="absolute top-2 left-2 md:top-3 md:left-3 flex flex-wrap gap-1.5">
        {ep && <span className="text-[11px] md:text-xs font-bold px-2 py-1 rounded-lg bg-amber-200 text-slate-900">{ep}</span>}
        {tags.length === 0 && m.lang && <span className="text-[11px] md:text-xs font-bold px-2 py-1 rounded-lg bg-emerald-200 text-slate-900">{m.lang}</span>}
        {tags.map(x => (
          <span key={x.t} className={`text-[11px] md:text-xs font-bold px-2 py-1 rounded-lg ${x.t === 'L.Tiếng' ? 'bg-blue-200' : 'bg-emerald-200'} text-slate-900`}>{x.t}</span>
        ))}
      </div>
      <div className={`absolute left-3 right-3 ${big ? 'bottom-3 md:bottom-5 md:left-5' : 'bottom-2'}`}>
        <p className={`font-black text-white line-clamp-1 drop-shadow ${big ? 'text-xl md:text-3xl' : 'text-[13px] md:text-base'}`}>{dec(m.name)}</p>
        <p className={`text-slate-300 truncate ${big ? 'text-[13px] md:text-base' : 'text-[11px] md:text-[13px]'}`}>{dec(m.origin_name)}</p>
      </div>
    </Link>
  );
}

function Franchise({ def, movies }: { def: SectionDef; movies: Movie[] }) {
  const [tab, setTab] = useState(0);
  const list = useMemo(() => {
    if (tab === 1) return movies.filter(m => m.type === 'single');
    if (tab === 2) return movies.filter(m => m.type !== 'single');
    return [...movies].sort((a, b) => (b.modified?.time || '').localeCompare(a.modified?.time || ''));
  }, [movies, tab]);
  const tabs = ['Mới cập nhật', 'Bản Movie', 'Bản Bộ'];
  return (
    <>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-[22px] md:text-[28px] font-black tracking-tight text-white shrink-0">{def.title}{def.accent ? ' ' + def.accent : ''}</h2>
        <div className="flex gap-1.5 overflow-x-auto min-w-0 flex-1" style={{ scrollbarWidth: 'none' }}>
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`shrink-0 text-[12px] md:text-sm font-bold px-3 py-1.5 rounded-full transition-colors ${tab === i ? 'bg-amber-200 text-slate-900' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>
              {t}
            </button>
          ))}
        </div>
        <Link to={def.to} className="shrink-0 flex items-center gap-1 text-[12px] md:text-sm font-semibold text-white bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl">
          Xem tất cả <ChevronRight size={14} />
        </Link>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">Chưa có phim ở mục này</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {list.slice(0, 11).map((m, i) => <FranchiseTile key={m._id || m.slug} m={m} big={i === 0} />)}
        </div>
      )}
    </>
  );
}


/* ─── Spotlight: 1 phim lớn (ảnh nền, tag, thể loại, mô tả, nút phát) + dải poster để đổi phim ─── */
const stripHtml = (s?: string) => dec((s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')).replace(/\s+/g, ' ').trim();

function readFavs(): any[] { try { return JSON.parse(localStorage.getItem('favorites') || '[]'); } catch { return []; } }

function Spotlight({ def, movies }: { def: SectionDef; movies: Movie[] }) {
  const list = movies.slice(0, 10);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [info, setInfo] = useState<{ slug: string; content: string; cats: string[]; ep?: string } | null>(null);
  const [fav, setFav] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const m = list[Math.min(i, list.length - 1)];

  // Lấy mô tả + thể loại + tập đầu của phim đang chọn
  useEffect(() => {
    if (!m) return;
    let alive = true;
    setFav(readFavs().some((f: any) => f.slug === m.slug));
    movieApi.getMovieDetail(m.slug).then(r => {
      if (!alive) return;
      const first = r.episodes?.find(e => e.server_data?.length)?.server_data[0]?.slug;
      setInfo({
        slug: m.slug,
        content: stripHtml(r.movie?.content),
        cats: (r.movie?.category || m.category || []).map(c => c.name).slice(0, 3),
        ep: first,
      });
    }).catch(() => {});
    return () => { alive = false; };
  }, [m?.slug]);

  // Tự đổi phim mỗi 8 giây khi đang nhìn thấy và chưa bấm chọn
  useEffect(() => {
    if (paused || list.length < 2) return;
    let visible = false;
    const obs = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 });
    if (boxRef.current) obs.observe(boxRef.current);
    const t = setInterval(() => {
      if (visible && document.visibilityState === 'visible') setI(x => (x + 1) % list.length);
    }, 8000);
    return () => { clearInterval(t); obs.disconnect(); };
  }, [paused, list.length]);

  // Cuộn dải poster tới phim đang chọn (chỉ cuộn ngang, không kéo trang)
  useEffect(() => {
    const box = stripRef.current;
    const el = box?.children[i] as HTMLElement | undefined;
    if (box && el) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [i]);

  if (!m) return null;
  const detail = info && info.slug === m.slug ? info : null;
  const playTo = detail?.ep ? `/watch/${m.slug}/${detail.ep}` : link(m);
  const cats = detail?.cats.length ? detail.cats : (m.category || []).map(c => c.name).slice(0, 3);
  const ep = epText(m.episode_current);

  const toggleFav = () => {
    const favs = readFavs();
    if (fav) localStorage.setItem('favorites', JSON.stringify(favs.filter((f: any) => f.slug !== m.slug)));
    else {
      favs.push({ id: m._id, name: m.name, slug: m.slug, thumb_url: m.thumb_url, poster_url: m.poster_url, year: m.year, quality: m.quality, lang: m.lang });
      localStorage.setItem('favorites', JSON.stringify(favs));
    }
    setFav(!fav);
  };

  return (
    <div ref={boxRef} className="relative rounded-[26px] md:rounded-[32px] overflow-hidden border border-white/10 bg-[#0a0b11] isolate">
      {/* Ảnh nền */}
      <div className="relative md:absolute md:inset-y-0 md:right-0 md:w-[66%] aspect-[16/11] md:aspect-auto">
        <PosterImg key={m.slug} src={cdn(hImg(m))} fallbackSrc={hImg(m)} alt={dec(m.name)} movieSlug={m.slug}
          className="dp-fadein absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0b11] via-[#0a0b11]/30 to-transparent md:hidden" />
        <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-[#0a0b11] via-[#0a0b11]/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 hidden md:block bg-gradient-to-t from-[#0a0b11] to-transparent" />
      </div>

      {/* Thông tin */}
      <div key={m.slug} className="dp-fadein relative z-[1] px-5 md:px-10 -mt-20 md:mt-0 md:pt-12 md:w-[52%] md:min-h-[400px] lg:min-h-[440px] flex flex-col justify-end">
        <h3 className="text-[30px] md:text-5xl font-black text-white leading-[1.1] tracking-tight line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,.6)]">{dec(m.name)}</h3>
        {m.origin_name && <p className="mt-1.5 text-[17px] md:text-xl font-medium line-clamp-1" style={{ color: def.color }}>{dec(m.origin_name)}</p>}

        <div className="flex flex-wrap items-center gap-2 mt-4">
          {m.quality && <span className="px-3 py-1 rounded-lg bg-white text-black text-[14px] md:text-[15px] font-black">{m.quality}</span>}
          {m.year ? <span className="px-3 py-1 rounded-lg border border-white/35 text-white text-[14px] md:text-[15px] font-semibold">{m.year}</span> : null}
          {ep && <span className="px-3 py-1 rounded-lg border border-white/35 text-white text-[14px] md:text-[15px] font-semibold">{ep}</span>}
          {langTags(m.lang).map(x => <span key={x.t} className={`px-2.5 py-1 rounded-lg text-[12px] font-bold ${x.cls}`}>{x.t}</span>)}
        </div>

        {cats.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {cats.map(c => <span key={c} className="px-4 py-1.5 rounded-xl bg-white/[0.08] text-slate-200 text-[14px] md:text-[15px]">{c}</span>)}
          </div>
        )}

        <p className="mt-4 text-[15px] md:text-base leading-relaxed text-slate-300 line-clamp-3 min-h-[4.5em]">
          {detail?.content || (detail ? 'Đang cập nhật nội dung phim.' : ' ')}
        </p>

        <div className="flex items-center gap-3 md:gap-4 mt-5">
          <Link to={playTo} aria-label="Xem phim"
            className="w-[64px] h-[64px] md:w-[72px] md:h-[72px] rounded-full flex items-center justify-center text-black hover:scale-105 active:scale-95 transition-transform"
            style={{ background: def.color, boxShadow: `0 10px 34px ${def.color}66` }}>
            <Play size={28} fill="currentColor" className="ml-1" />
          </Link>
          <div className="flex items-center h-[52px] md:h-[56px] rounded-full border border-white/25 bg-black/20 backdrop-blur-sm">
            <button onClick={toggleFav} aria-label="Yêu thích" className="h-full px-5 flex items-center text-white hover:text-pink-300 transition-colors">
              <Heart size={22} fill={fav ? '#f472b6' : 'none'} className={fav ? 'text-pink-400' : ''} />
            </button>
            <span className="w-px h-1/2 bg-white/25" />
            <Link to={link(m)} aria-label="Thông tin phim" className="h-full px-5 flex items-center text-white hover:text-sky-300 transition-colors">
              <Info size={22} />
            </Link>
          </div>
        </div>
      </div>

      {/* Dải poster chọn phim */}
      <div ref={stripRef} className="relative z-[1] flex gap-3 overflow-x-auto px-5 md:px-10 pt-6 pb-5 md:pb-8 scroll-smooth" style={{ scrollbarWidth: 'none' }}>
        {list.map((x, k) => (
          <button key={x.slug} onClick={() => { setI(k); setPaused(true); }} aria-label={dec(x.name)}
            className={`relative shrink-0 w-[68px] md:w-[92px] rounded-xl overflow-hidden transition-all duration-300 ${k === i ? 'ring-2 ring-white scale-[1.04] opacity-100' : 'opacity-55 hover:opacity-90'}`}
            style={{ aspectRatio: '2/3' }}>
            <PosterImg src={cdn(vImg(x))} fallbackSrc={vImg(x)} alt={dec(x.name)} movieSlug={x.slug}
              className="absolute inset-0 w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Một mục: tự tải khi cuộn tới ─── */
export function SectionV2({ def }: { def: SectionDef }) {
  const [movies, setMovies] = useState<Movie[] | null>(null);
  const ref = useRef<HTMLElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started.current) return;
      started.current = true;
      obs.disconnect();
      const run = (retry: boolean) =>
        def.fetch()
          .then(list => {
            const seen = new Set<string>();
            const uniq = (list || []).filter(m => m && m.slug && !seen.has(m.slug) && seen.add(m.slug));
            if (!uniq.length && retry) setTimeout(() => run(false), 2000);
            else setMovies(uniq);
          })
          .catch(() => (retry ? setTimeout(() => run(false), 2000) : setMovies([])));
      setTimeout(() => run(true), 300);
    }, { rootMargin: '500px' });
    obs.observe(el);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (movies !== null && movies.length === 0) return null;

  const skeleton = (
    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="shrink-0 rounded-2xl bg-slate-800/50 animate-pulse w-[calc((100%-24px)/3)] md:w-[calc((100%-60px)/6)] xl:w-[calc((100%-84px)/8)]" style={{ aspectRatio: '2/3' }} />
      ))}
    </div>
  );

  return (
    <section ref={ref} className="pt-2" style={{ minHeight: 260 }}>
      <div className="h-px mb-5 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      {def.variant === 'franchise' ? (
        movies ? <Franchise def={def} movies={movies} /> : <><SectionHeaderV2 def={def} />{skeleton}</>
      ) : def.variant === 'spotlight' ? (
        <>
          <SectionHeaderV2 def={def} />
          {movies ? <Spotlight def={def} movies={movies} />
            : <div className="rounded-[26px] md:rounded-[32px] bg-slate-800/40 animate-pulse h-[520px] md:h-[480px]" />}
        </>
      ) : (
        <>
          <SectionHeaderV2 def={def} />
          {!movies ? skeleton : (
            <Row>
              {def.variant === 'poster' && movies.slice(0, 18).map(m => <PosterCard key={m.slug} m={m} color={def.color} />)}
              {def.variant === 'landscape' && movies.slice(0, 14).map(m => <LandscapeCard key={m.slug} m={m} />)}
              {def.variant === 'feature' && movies.slice(0, 8).map(m => <FeatureCard key={m.slug} m={m} />)}
              {def.variant === 'cinema' && movies.slice(0, 8).map(m => <CinemaCard key={m.slug} m={m} />)}
              {def.variant === 'ranked' && movies.slice(0, 10).map((m, i) => <RankedCard key={m.slug} m={m} rank={i + 1} color={def.color} />)}
            </Row>
          )}
        </>
      )}
    </section>
  );
}

/* ─── Danh sách mục ─── */
const byFilter = (type: string, country = '', category = '', limit = 24, sort?: string) =>
  () => movieApi.filterMovies({ type, country, category, page: 1, limit, ...(sort ? { sort } : {}) }).then(r => r.items);
const bySearch = (q: string) => () => movieApi.searchMovies(q, 1, 24).then(r => r.items);
const byType = (t: string, page = 1) => () => movieApi.getMoviesByType(t, page, 24).then(r => r.items);
const q = (s: string) => '/search?q=' + encodeURIComponent(s);

export const HOME_SECTIONS_V2: SectionDef[] = [
  { title: 'Thám Tử', accent: 'Lừng Danh Conan', color: '#bbf7d0', sub: 'Series & Movie · Chọn lọc', to: q('Thám Tử Lừng Danh Conan'), variant: 'feature', fetch: bySearch('Thám Tử Lừng Danh Conan') },
  { title: 'Hoạt Hình', accent: 'Trung Quốc', color: '#fde68a', sub: 'Hoạt hình 3D · Cập nhật nhanh', to: '/type/hoat-hinh?country=trung-quoc', variant: 'landscape', fetch: byFilter('hoat-hinh', 'trung-quoc') },
  { title: 'Phim', accent: 'Hàn Quốc', color: '#fbcfe8', sub: 'K-Drama · Tuyển chọn mới nhất', to: '/type/phim-bo?country=han-quoc', variant: 'landscape', fetch: byFilter('phim-bo', 'han-quoc') },
  { title: 'Phim', accent: 'Trung Quốc', color: '#fde68a', sub: 'C-Drama · Cổ trang & Hiện đại', to: '/type/phim-bo?country=trung-quoc', variant: 'landscape', fetch: byFilter('phim-bo', 'trung-quoc') },
  { title: 'Phim', accent: 'Thái Lan', color: '#bfdbfe', sub: 'T-Drama · Tâm lý & Tình cảm', to: '/type/phim-bo?country=thai-lan', variant: 'poster', fetch: byFilter('phim-bo', 'thai-lan') },
  { title: 'Phim', accent: 'Việt Nam', color: '#bbf7d0', sub: 'Điện ảnh & Phim bộ Việt', to: '/type/phim-bo?country=viet-nam', variant: 'poster', fetch: byFilter('phim-bo', 'viet-nam') },
  { title: 'Phim Chiếu Rạp', accent: 'Mới Nhất', color: '#a5b4fc', sub: 'Rạp chiếu · Bom tấn chọn lọc', to: '/type/phim-chieu-rap', variant: 'spotlight', fetch: byType('phim-chieu-rap') },
  { title: 'Naruto', color: '#fef3c7', sub: 'Anime · Tuyển tập kinh điển', to: q('Naruto'), variant: 'feature', fetch: bySearch('Naruto') },
  { title: 'Doraemon', color: '#e9d5ff', sub: 'Hoạt hình · Tuổi thơ & Phiêu lưu', to: q('Doraemon'), variant: 'poster', fetch: bySearch('Doraemon') },
  { title: 'One', accent: 'Piece', color: '#fecdd3', sub: 'Hành trình Đại Hải Trình', to: q('One Piece'), variant: 'ranked', fetch: bySearch('One Piece') },
  { title: 'Jujutsu Kaisen', color: '#fde68a', sub: 'Chú Thuật Hồi Chiến', to: q('Jujutsu Kaisen'), variant: 'franchise', fetch: bySearch('Chú Thuật Hồi Chiến') },
  { title: 'Kimetsu no Yaiba', color: '#fde68a', sub: 'Thanh Gươm Diệt Quỷ', to: q('Kimetsu no Yaiba'), variant: 'franchise', fetch: bySearch('Thanh Gươm Diệt Quỷ') },
  { title: 'Phim', accent: 'Âu Mỹ', color: '#c7d2fe', sub: 'Hollywood · Bom tấn', to: '/type/phim-le?country=au-my', variant: 'poster', fetch: byFilter('phim-le', 'au-my') },
  { title: 'Anime', accent: 'Nhật Bản', color: '#fbcfe8', sub: 'Anime · Mới & Hay', to: '/type/hoat-hinh?country=nhat-ban', variant: 'landscape', fetch: byFilter('hoat-hinh', 'nhat-ban') },
  { title: 'Cổ Trang', accent: 'Hot', color: '#fdba74', sub: 'Kiếm hiệp & Cung đấu', to: '/type/phim-bo?category=co-trang', variant: 'ranked', fetch: byFilter('phim-bo', '', 'co-trang') },
  { title: 'Phim', accent: 'Hồng Kông', color: '#fca5a5', sub: 'TVB · Hành động & Hài hước', to: '/type/phim-bo?country=hong-kong', variant: 'poster', fetch: byFilter('phim-bo', 'hong-kong') },
  { title: 'Kinh Dị', accent: 'Rùng Rợn', color: '#fca5a5', sub: 'Xem ban đêm nếu dám', to: '/type/phim-le?category=kinh-di', variant: 'cinema', fetch: byFilter('phim-le', '', 'kinh-di') },
  { title: 'Hành', accent: 'Động', color: '#fdba74', sub: 'Cháy nổ · Đấm đá mãn nhãn', to: '/type/phim-le?category=hanh-dong', variant: 'poster', fetch: byFilter('phim-le', '', 'hanh-dong') },
  { title: 'Tình Cảm', accent: 'Lãng Mạn', color: '#fbcfe8', sub: 'Ngọt ngào & Cảm động', to: '/type/phim-bo?category=tinh-cam', variant: 'landscape', fetch: byFilter('phim-bo', '', 'tinh-cam') },
  { title: 'Dragon', accent: 'Ball', color: '#fdba74', sub: 'Bảy viên ngọc rồng', to: q('Dragon Ball'), variant: 'poster', fetch: bySearch('Dragon Ball') },
  { title: 'Pokémon', color: '#fde68a', sub: 'Hành trình bắt Pokémon', to: q('Pokemon'), variant: 'poster', fetch: bySearch('Pokemon') },
  { title: 'Viễn', accent: 'Tưởng', color: '#a5f3fc', sub: 'Khoa học & Vũ trụ', to: '/type/phim-le?category=vien-tuong', variant: 'landscape', fetch: byFilter('phim-le', '', 'vien-tuong') },
  { title: 'Hài', accent: 'Hước', color: '#fef08a', sub: 'Cười thả ga', to: '/type/phim-le?category=hai-huoc', variant: 'poster', fetch: byFilter('phim-le', '', 'hai-huoc') },
  { title: 'Hình Sự', accent: 'Tội Phạm', color: '#cbd5e1', sub: 'Phá án & Truy đuổi', to: '/type/phim-bo?category=hinh-su', variant: 'landscape', fetch: byFilter('phim-bo', '', 'hinh-su') },
  { title: 'TV', accent: 'Shows', color: '#c4b5fd', sub: 'Gameshow & Truyền hình thực tế', to: '/type/tv-shows', variant: 'landscape', fetch: byType('tv-shows') },
  { title: 'Hoạt', accent: 'Hình', color: '#99f6e4', sub: 'Cho cả gia đình', to: '/type/hoat-hinh', variant: 'poster', fetch: byType('hoat-hinh') },
];

export default function HomeSectionsV2() {
  return (
    <>
      {HOME_SECTIONS_V2.map(def => <SectionV2 key={def.title + (def.accent || '')} def={def} />)}
    </>
  );
}
