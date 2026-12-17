/* ════════════════════════════════════════════════════════════════════
   Shorts (/shorts) — lướt dọc trailer phim như video ngắn.
   Lấy phim mới + top 10, đọc trailer YouTube từ chi tiết phim, mỗi lần chỉ
   phát 1 trailer (cái đang nằm giữa màn hình). Vuốt / cuộn / phím ↑↓.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Heart, Share2, Info, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import type { Movie } from '../types';
import { movieApi } from '../services/api';
import { cdn, dec, hImg, vImg, detailPath, getDetailCached, shareLink, toast } from '../components/v2/kit';
import { toggleFavorite, useIsFavorite } from '../lib/library';
import { useSEO } from '../hooks/useSEO';

type Short = { m: Movie; yt: string; content: string };
const ytId = (u?: string) => (u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] || '';
const uniq = (l: Movie[]) => { const s = new Set<string>(); return l.filter(m => m?.slug && !s.has(m.slug) && s.add(m.slug)); };

export default function Shorts() {
  useSEO({ title: 'Shorts - Lướt trailer phim', description: 'Lướt dọc trailer phim mới, xem nhanh trước khi chọn phim.', url: '/shorts' });
  const navigate = useNavigate();
  const [list, setList] = useState<Short[]>([]);
  const [done, setDone] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const pageRef = useRef(1);
  const busy = useRef(false);

  const loadMore = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const pg = pageRef.current++;
      const [a, b] = await Promise.all([
        movieApi.getNewUpdates(pg).then(r => r.items || []).catch(() => [] as Movie[]),
        pg === 1 ? movieApi.getTop10KK().catch(() => [] as Movie[]) : Promise.resolve([] as Movie[]),
      ]);
      const cands = uniq([...b, ...a]).filter(m => !list.some(s => s.m.slug === m.slug)).slice(0, 18);
      const got = await Promise.all(cands.map(m => getDetailCached(m.slug).then(d => {
        const id = ytId(d?.movie?.trailer_url);
        return id ? { m: { ...m, ...(d?.movie || {}) } as Movie, yt: id, content: String(d?.movie?.content || '').replace(/<[^>]*>/g, '').trim() } : null;
      })));
      const add = got.filter(Boolean) as Short[];
      setList(l => { const have = new Set(l.map(s => s.m.slug)); return [...l, ...add.filter(s => !have.has(s.m.slug))]; });
      if (pg >= 6) setDone(true);
    } finally { busy.current = false; }
  };
  useEffect(() => { loadMore(); }, []);

  // Ô nào ở giữa màn hình → phát ô đó
  useEffect(() => {
    const root = wrap.current; if (!root) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
    }), { root, threshold: 0.6 });
    root.querySelectorAll('[data-i]').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [list.length]);
  useEffect(() => { if (!done && list.length && active >= list.length - 3) loadMore(); }, [active, list.length]);

  const go = (d: 1 | -1) => {
    const root = wrap.current; if (!root) return;
    root.scrollTo({ top: (active + d) * root.clientHeight, behavior: 'smooth' });
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea')) return;
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="af-shorts">
      <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="af-shorts-back"><ArrowLeft size={16} /> Shorts</button>
      <div ref={wrap} className="af-shorts-scroll">
        {list.map((s, i) => <ShortItem key={s.m.slug} s={s} i={i} on={i === active} near={Math.abs(i - active) <= 1} />)}
        {!done && (
          <div className="af-short grid place-items-center text-slate-400" data-i={list.length}>
            <span className="inline-flex items-center gap-2"><Loader2 size={18} className="animate-spin" /> Đang tải trailer…</span>
          </div>
        )}
        {done && !list.length && <div className="af-short grid place-items-center text-slate-400">Chưa có trailer nào.</div>}
      </div>
      <div className="af-shorts-nav">
        <button onClick={() => go(-1)} disabled={active <= 0} aria-label="Trailer trước"><ChevronUp size={20} /></button>
        <button onClick={() => go(1)} disabled={active >= list.length - 1 && done} aria-label="Trailer sau"><ChevronDown size={20} /></button>
      </div>
    </div>
  );
}

function ShortItem({ s, i, on, near }: { s: Short; i: number; on: boolean; near: boolean; key?: string }) {
  const fav = useIsFavorite(s.m.slug);
  const [more, setMore] = useState(false);
  const m = s.m;
  return (
    <section className="af-short" data-i={i}>
      <div className="af-short-bg" style={{ backgroundImage: `url(${cdn(hImg(m) || vImg(m))})` }} />
      <div className="af-short-frame">
        {on ? (
          <iframe key={s.yt} src={`https://www.youtube-nocookie.com/embed/${s.yt}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=${s.yt}`}
            title={`Trailer ${dec(m.name)}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 w-full h-full" />
        ) : near ? (
          <img src={cdn(hImg(m) || vImg(m))} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
        ) : null}
      </div>
      <div className="af-short-info">
        <Link to={detailPath(m)} className="text-[19px] md:text-[22px] font-black text-white leading-tight line-clamp-2 hover:underline">{dec(m.name)}</Link>
        <p className="text-[12.5px] text-slate-300/80 truncate">{dec(m.origin_name)}</p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[m.year, m.quality, movieApi.cleanLang(m.lang || ''), m.episode_current].filter(Boolean).map((t, k) => <span key={k} className="af-tag">{t}</span>)}
        </div>
        {s.content && <p onClick={() => setMore(v => !v)} className={`text-[13px] text-slate-300 mt-2 cursor-pointer ${more ? '' : 'line-clamp-2'}`}>{s.content}</p>}
        <Link to={detailPath(m)} className="af-short-play"><Play size={15} className="fill-current" /> Xem phim</Link>
      </div>
      <div className="af-short-actions">
        <button onClick={() => { const v = toggleFavorite(m); toast(v ? 'Đã thêm vào danh sách' : 'Đã bỏ khỏi danh sách', v ? '❤️' : '🗑️'); }} className={fav ? 'is-on' : ''} aria-label="Yêu thích">
          <Heart size={22} className={fav ? 'fill-current' : ''} /><span>{fav ? 'Đã thích' : 'Thích'}</span>
        </button>
        <button onClick={() => shareLink(dec(m.name), `${window.location.origin}${detailPath(m)}`)} aria-label="Chia sẻ"><Share2 size={22} /><span>Chia sẻ</span></button>
        <Link to={detailPath(m)} aria-label="Chi tiết"><Info size={22} /><span>Chi tiết</span></Link>
      </div>
    </section>
  );
}
