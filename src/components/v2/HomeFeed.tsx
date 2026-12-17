/* ════════════════════════════════════════════════════════════════════
   Các mục phim trang chủ v2 — tự tải khi cuộn tới, nhiều kiểu trình bày:
   poster · ngang · xếp hạng Top · spotlight (1 phim lớn + danh sách)
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import type { Movie } from '../../types';
import PosterImg from '../PosterImg';
import { HOME_SECTIONS_V2, type SectionDef } from '../HomeSectionsV2';
import { Rail, SectionHead, SkeletonRail, cdn, dec, hImg, stripHtml, getDetailCached, epShort } from './kit';
import { PosterTile, WideTile, RankTile, ListButton } from './MovieTile';
import { openQuickView } from './QuickView';

type Kind = 'poster' | 'wide' | 'rank' | 'spotlight';
const kindOf = (v: SectionDef['variant']): Kind =>
  v === 'poster' ? 'poster' : v === 'ranked' ? 'rank' : v === 'spotlight' || v === 'cinema' ? 'spotlight' : 'wide';

/** Tải dữ liệu khi phần tử sắp hiện trên màn hình (cách 600px) */
export function useLazyFetch(fetcher: () => Promise<Movie[]>) {
  const ref = useRef<HTMLElement>(null);
  const [movies, setMovies] = useState<Movie[] | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let done = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || done) return;
      done = true; io.disconnect();
      const run = (retry: boolean) => fetcher()
        .then(list => {
          const seen = new Set<string>();
          const uniq = (list || []).filter(m => m?.slug && !seen.has(m.slug) && seen.add(m.slug));
          if (!uniq.length && retry) setTimeout(() => run(false), 1800); else setMovies(uniq);
        })
        .catch(() => (retry ? setTimeout(() => run(false), 1800) : setMovies([])));
      run(true);
    }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ref, movies };
}

/* ─── Spotlight: 1 phim lớn + 4 phim nhỏ (PC), điện thoại là hàng thẻ ngang ─── */
function Spotlight({ movies }: { movies: Movie[] }) {
  const [pick, setPick] = useState(0);
  const [info, setInfo] = useState<Record<string, any>>({});
  const list = movies.slice(0, 5);
  const cur: any = { ...list[pick], ...(info[list[pick]?.slug] || {}) };
  useEffect(() => {
    const s = list[pick]?.slug;
    if (s && !info[s]) getDetailCached(s).then(d => d?.movie && setInfo(p => ({ ...p, [s]: d.movie })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, movies]);
  if (!list.length) return null;
  return (
    <>
      <div className="md:hidden"><Rail>{movies.slice(0, 10).map(m => <WideTile key={m.slug} m={m} />)}</Rail></div>
      <div className="hidden md:grid grid-cols-[1.9fr_1fr] gap-4 lg:gap-5 py-2">
        <div className="v2-spot group/spot">
          <div key={cur.slug} className="absolute inset-0 v2-fade-in">
            <PosterImg src={cdn(hImg(cur))} fallbackSrc={hImg(cur)} movieSlug={cur.slug} alt={dec(cur.name)}
              className="absolute inset-0 w-full h-full object-cover group-hover/spot:scale-[1.03] transition-transform duration-[1.2s]" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="relative h-full flex flex-col justify-end p-6 lg:p-8 max-w-[560px]">
            {epShort(cur.episode_current) && <span className="v2-chip v2-chip-ep self-start mb-3">{epShort(cur.episode_current)}</span>}
            <h3 className="text-2xl lg:text-[34px] font-black text-white leading-tight line-clamp-2">{dec(cur.name)}</h3>
            <p className="text-white/70 text-sm mt-1 line-clamp-1">{[dec(cur.origin_name), cur.year, cur.time && dec(cur.time)].filter(Boolean).join(' · ')}</p>
            <p className="text-white/75 text-[14px] leading-relaxed mt-3 line-clamp-3 min-h-[3.9em]">{stripHtml(cur.content)}</p>
            <div className="flex items-center gap-2.5 mt-5">
              <Link to={`/phim/${cur.slug}`} className="v2-btn-primary h-11 px-6"><Play size={18} className="fill-current" /> Xem ngay</Link>
              <button onClick={() => openQuickView(cur)} className="v2-btn-ghost h-11 px-5">Xem nhanh</button>
              <ListButton m={cur} size={44} />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 min-w-0">
          {list.map((m, i) => (
            <button key={m.slug} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)}
              className={`v2-spot-item ${i === pick ? 'is-on' : ''}`}>
              <span className="relative w-[38%] max-w-[150px] shrink-0 rounded-lg overflow-hidden bg-white/5" style={{ aspectRatio: '16/9' }}>
                <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} movieSlug={m.slug} alt="" className="absolute inset-0 w-full h-full object-cover" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block text-[14px] font-bold text-white line-clamp-2 leading-snug">{dec(m.name)}</span>
                <span className="block text-[12px] text-slate-400 mt-0.5 truncate">{[m.year, epShort(m.episode_current)].filter(Boolean).join(' · ')}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ─── Một mục ─── */
export function FeedSection({ def, kindOverride }: { def: SectionDef; kindOverride?: Kind; key?: string }) {
  const { ref, movies } = useLazyFetch(def.fetch);
  const kind = kindOverride || kindOf(def.variant);
  if (movies && movies.length === 0) return null;
  return (
    <section ref={ref as any} className="v2-section" style={{ minHeight: movies ? undefined : kind === 'spotlight' ? 420 : 300 }}>
      <SectionHead title={def.title} accent={def.accent} sub={def.sub} to={def.to} color={def.color} />
      {!movies ? (
        <SkeletonRail kind={kind === 'poster' || kind === 'rank' ? 'poster' : 'wide'} />
      ) : kind === 'spotlight' ? (
        <Spotlight movies={movies} />
      ) : (
        <Rail>
          {kind === 'poster' && movies.slice(0, 20).map(m => <PosterTile key={m.slug} m={m} />)}
          {kind === 'wide' && movies.slice(0, 14).map(m => <WideTile key={m.slug} m={m} />)}
          {kind === 'rank' && movies.slice(0, 10).map((m, i) => <RankTile key={m.slug} m={m} rank={i + 1} />)}
        </Rail>
      )}
    </section>
  );
}

export default function HomeFeed({ skip = [] }: { skip?: string[] }) {
  return <>{HOME_SECTIONS_V2.filter(def => !skip.includes(def.to)).map(def => <FeedSection key={def.title + (def.accent || '')} def={def} />)}</>;
}

