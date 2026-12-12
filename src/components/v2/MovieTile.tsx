/* ════════════════════════════════════════════════════════════════════
   Thẻ phim v2: poster dọc, thẻ ngang, thẻ xếp hạng, thẻ "tiếp tục xem".
   - PC: rê chuột → poster nhô lên, hiện nút Xem / + Danh sách / Xem nhanh
   - Điện thoại: giữ tay 0.5s → mở Xem nhanh (bottom sheet)
   ════════════════════════════════════════════════════════════════════ */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Check, ChevronDown, X, Star } from 'lucide-react';
import type { Movie } from '../../types';
import PosterImg from '../PosterImg';
import { toggleFavorite, useIsFavorite } from '../../lib/library';
import { readProgress, historyWatchLink, episodeLabel } from '../../lib/watchHistory';
import { cdn, dec, vImg, hImg, epShort, langChips, detailPath, useLongPress, toast } from './kit';
import { openQuickView } from './QuickView';

type Size = 'auto' | 'grid';

function Img({ src, raw, slug, alt, className = '' }: { src: string; raw: string; slug?: string; alt: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <PosterImg src={src} fallbackSrc={raw} movieSlug={slug} alt={alt} onLoad={() => setOk(true)}
      className={`absolute inset-0 w-full h-full object-cover v2-img ${ok ? 'is-ok' : ''} ${className}`} />
  );
}

export function ListButton({ m, size = 34, className = '' }: { m: Movie; size?: number; className?: string }) {
  const fav = useIsFavorite(m.slug);
  if ((m as any).isManual) return null;
  return (
    <button
      onClick={e => {
        e.preventDefault(); e.stopPropagation();
        const on = toggleFavorite(m);
        toast(on ? 'Đã thêm vào Danh sách của tôi' : 'Đã bỏ khỏi danh sách', on ? '✅' : '🗑️');
      }}
      aria-label={fav ? 'Bỏ khỏi danh sách' : 'Thêm vào danh sách'}
      title={fav ? 'Bỏ khỏi danh sách' : 'Thêm vào danh sách'}
      className={`v2-icon-btn ${fav ? 'is-on' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      {fav ? <Check size={size * 0.5} strokeWidth={3} /> : <Plus size={size * 0.52} strokeWidth={2.6} />}
    </button>
  );
}

/* ─── Poster dọc ─── */
export function PosterTile({ m, size = 'auto', rank, badge }: { m: Movie; size?: Size; rank?: number; badge?: string; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const ep = epShort(m.episode_current);
  const chips = langChips(m.lang);
  return (
    <div className={`v2-tile group/tile ${size === 'grid' ? 'w-full' : 'shrink-0 snap-start v2-w-poster'}`}>
      <Link to={detailPath(m)} className="block" {...lp} draggable={false}>
        <div className="v2-poster" style={{ aspectRatio: '2/3' }}>
          <Img src={cdn(vImg(m))} raw={vImg(m)} slug={m.slug} alt={dec(m.name)} />
          <div className="v2-poster-shade" />
          {m.quality && <span className="v2-q">{m.quality}</span>}
          {badge && <span className="v2-badge-hot">{badge}</span>}
          <div className="absolute left-1.5 bottom-1.5 right-1.5 z-[2] flex flex-wrap gap-1">
            {ep && <span className="v2-chip v2-chip-ep">{ep}</span>}
            {chips.map(c => <span key={c.t} className={`v2-chip ${c.c}`}>{c.t}</span>)}
          </div>
          {/* Nút khi rê chuột (PC) */}
          <div className="v2-hover-actions">
            <span className="v2-play-fab"><Play size={20} className="fill-current ml-0.5" /></span>
            <div className="flex gap-1.5">
              <ListButton m={m} size={32} />
              <button onClick={e => { e.preventDefault(); e.stopPropagation(); openQuickView(m); }}
                className="v2-icon-btn" style={{ width: 32, height: 32 }} aria-label="Xem nhanh" title="Xem nhanh">
                <ChevronDown size={17} strokeWidth={2.6} />
              </button>
            </div>
          </div>
          {rank != null && <span className="v2-rank-num" data-top={rank <= 3 || undefined}>{rank}</span>}
        </div>
        <div className="mt-2 px-0.5">
          <p className="v2-title line-clamp-1 md:line-clamp-2">{dec(m.name)}</p>
          <p className="text-[11px] md:text-[12px] text-slate-500 mt-0.5 flex items-center gap-1.5 min-w-0">
            <span className="truncate">{dec(m.origin_name)}</span>
            {m.year ? <span className="shrink-0 text-slate-400">· {m.year}</span> : null}
          </p>
        </div>
      </Link>
    </div>
  );
}

/* ─── Thẻ ngang 16:9 ─── */
export function WideTile({ m, size = 'auto' }: { m: Movie; size?: Size; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const ep = epShort(m.episode_current);
  const chips = langChips(m.lang);
  return (
    <div className={`v2-tile group/tile ${size === 'grid' ? 'w-full' : 'shrink-0 snap-start v2-w-wide'}`}>
      <Link to={detailPath(m)} className="block" {...lp} draggable={false}>
        <div className="v2-poster" style={{ aspectRatio: '16/9' }}>
          <Img src={cdn(hImg(m))} raw={hImg(m)} slug={m.slug} alt={dec(m.name)} />
          <div className="v2-poster-shade" />
          {ep && <span className="v2-chip v2-chip-ep absolute top-2 left-2 z-[2]">{ep}</span>}
          <div className="absolute right-2 top-2 z-[2] flex gap-1">
            {chips.map(c => <span key={c.t} className={`v2-chip ${c.c}`}>{c.t}</span>)}
          </div>
          <div className="v2-hover-actions !justify-end !items-end p-2.5">
            <div className="flex gap-1.5">
              <ListButton m={m} size={32} />
              <button onClick={e => { e.preventDefault(); e.stopPropagation(); openQuickView(m); }}
                className="v2-icon-btn" style={{ width: 32, height: 32 }} aria-label="Xem nhanh"><ChevronDown size={17} strokeWidth={2.6} /></button>
            </div>
          </div>
          {/* Poster nhỏ chồng góc dưới trái */}
          <div className="absolute left-2.5 bottom-2.5 z-[2] w-[22%] max-w-[64px] rounded-md overflow-hidden ring-1 ring-white/20 shadow-xl hidden min-[420px]:block" style={{ aspectRatio: '2/3' }}>
            <Img src={cdn(vImg(m))} raw={vImg(m)} slug={m.slug} alt="" />
          </div>
        </div>
        <div className="mt-2 px-0.5">
          <p className="v2-title line-clamp-1">{dec(m.name)}</p>
          <p className="text-[11px] md:text-[12px] text-slate-500 mt-0.5 truncate">
            {[dec(m.origin_name), m.year, m.time && dec(m.time)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </Link>
    </div>
  );
}

/* ─── Thẻ Top 10: số to viền nét + poster ─── */
export function RankTile({ m, rank }: { m: Movie; rank: number; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  return (
    <div className="v2-tile group/tile shrink-0 snap-start v2-w-rank">
      <Link to={detailPath(m)} className="flex items-end" {...lp} draggable={false}>
        <span className="v2-rank-big" data-top={rank <= 3 || undefined}>{rank}</span>
        <div className="flex-1 min-w-0 -ml-[7%]">
          <div className="v2-poster" style={{ aspectRatio: '2/3' }}>
            <Img src={cdn(vImg(m))} raw={vImg(m)} slug={m.slug} alt={dec(m.name)} />
            <div className="v2-poster-shade" />
            {epShort(m.episode_current) && <span className="v2-chip v2-chip-ep absolute left-1.5 bottom-1.5 z-[2]">{epShort(m.episode_current)}</span>}
            <div className="v2-hover-actions"><span className="v2-play-fab"><Play size={20} className="fill-current ml-0.5" /></span></div>
          </div>
        </div>
      </Link>
      <p className="v2-title line-clamp-1 mt-2 pl-[36%]">{dec(m.name)}</p>
    </div>
  );
}

/* ─── Thẻ "Tiếp tục xem" có thanh tiến độ + nút xoá ─── */
export function ContinueTile({ item, onRemove }: { item: any; onRemove: (slug: string) => void; key?: string }) {
  const pr = readProgress(item);
  const left = pr && pr.duration > 0 ? Math.max(0, Math.round((pr.duration - pr.time) / 60)) : null;
  return (
    <div className="v2-tile group/tile shrink-0 snap-start v2-w-wide relative">
      <Link to={historyWatchLink(item)} className="block" draggable={false}>
        <div className="v2-poster" style={{ aspectRatio: '16/9' }}>
          <Img src={cdn(item.thumb_url || item.poster_url)} raw={item.thumb_url || item.poster_url || ''} slug={item.slug} alt={item.name} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <span className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/45 backdrop-blur-sm ring-1 ring-white/30 flex items-center justify-center text-white group-hover/tile:scale-110 group-hover/tile:bg-[var(--primary)] group-hover/tile:text-[var(--on-primary)] transition-all">
            <Play size={20} className="fill-current ml-0.5" />
          </span>
          <div className="absolute left-2.5 right-2.5 bottom-2.5 z-[2]">
            <div className="flex items-center justify-between text-[11px] text-white/85 font-semibold mb-1.5">
              <span>{episodeLabel(item) || 'Đang xem'}</span>
              {left != null && <span className="text-white/60">còn {left} phút</span>}
            </div>
            <div className="h-1 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${pr?.pct || 4}%`, background: 'var(--primary)' }} />
            </div>
          </div>
        </div>
        <p className="v2-title line-clamp-1 mt-2 px-0.5">{item.name}</p>
      </Link>
      <button onClick={() => onRemove(item.slug)} aria-label="Xoá khỏi lịch sử" title="Xoá khỏi lịch sử"
        className="absolute top-2 right-2 z-[3] w-7 h-7 rounded-full bg-black/60 text-white/80 hover:text-white hover:bg-black/80 flex items-center justify-center md:opacity-0 md:group-hover/tile:opacity-100 transition-opacity">
        <X size={14} />
      </button>
    </div>
  );
}

export function RatingPill({ value }: { value?: number }) {
  if (!value) return null;
  return <span className="inline-flex items-center gap-1 text-amber-300 font-bold"><Star size={13} className="fill-current" />{value.toFixed(1)}</span>;
}
