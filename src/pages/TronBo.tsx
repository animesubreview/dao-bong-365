/* ════════════════════════════════════════════════════════════════════
   "Trọn bộ" — thứ tự xem đầy đủ các phần của một loạt phim (kiểu auraflix).
   /tron-bo          → danh sách các loạt phim
   /tron-bo/:slug    → các phần xếp theo năm phát hành, đánh số 1..n
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Layers, ChevronRight } from 'lucide-react';
import type { Movie } from '../types';
import { movieApi } from '../services/api';
import { COLLECTIONS, collectionBySlug, type CollectionDef } from '../lib/afData';
import PosterImg from '../components/PosterImg';
import { cdn, dec, vImg, detailPath, getDetailCached } from '../components/v2/kit';
import { useSEO } from '../hooks/useSEO';
import NotFound from './NotFound';

const uniq = (l: Movie[]) => { const s = new Set<string>(); return (l || []).filter(m => m?.slug && !s.has(m.slug) && s.add(m.slug)); };

/** Tìm các phần của loạt phim (2 trang kết quả), lọc đúng tên, sắp xếp theo năm. */
const cache = new Map<string, Promise<Movie[]>>();
export function loadCollection(c: CollectionDef): Promise<Movie[]> {
  let p = cache.get(c.slug);
  if (!p) {
    const re = new RegExp(c.key, 'i');
    p = Promise.all([1, 2].map(pg => movieApi.searchMovies(c.q, pg, 40).then(r => r.items || []).catch(() => [] as Movie[])))
      .then(all => uniq(all.flat()).filter(m => re.test(`${m.name} ${m.origin_name}`))
        .sort((a, b) => (Number(a.year) || 9999) - (Number(b.year) || 9999)));
    cache.set(c.slug, p);
  }
  return p;
}

export function TronBoIndex() {
  useSEO({ title: 'Trọn bộ - Xem đủ các phần theo thứ tự', description: 'Thứ tự xem đầy đủ các loạt phim nhiều phần: Conan, Harry Potter, Quá Nhanh Quá Nguy Hiểm, Marvel…', url: '/tron-bo' });
  return (
    <div className="af-page max-w-[1180px]">
      <Link to="/" className="af-back"><ArrowLeft size={15} /> Quay lại trang chủ</Link>
      <h1 className="af-page-h">Trọn bộ <span className="text-[var(--primary-light)]">theo thứ tự</span></h1>
      <p className="text-slate-400 text-[14px] -mt-2 mb-6">Chọn một loạt phim để xem đủ các phần theo năm phát hành.</p>
      <div className="af-tb-grid">
        {COLLECTIONS.map((c, i) => <CollectionCard key={c.slug} c={c} i={i} />)}
      </div>
    </div>
  );
}
function CollectionCard({ c, i }: { c: CollectionDef; i: number; key?: string }) {
  const [list, setList] = useState<Movie[] | null>(null);
  useEffect(() => { let off = false; loadCollection(c).then(l => !off && setList(l)); return () => { off = true; }; }, [c.slug]);
  const yrs = (list || []).map(m => Number(m.year)).filter(Boolean);
  return (
    <Link to={`/tron-bo/${c.slug}`} className="af-tb-card group" style={{ animationDelay: `${i * 40}ms` }}>
      <span className="af-tb-cover">
        {list?.[0] ? <PosterImg src={cdn(vImg(list[0]))} fallbackSrc={vImg(list[0])} movieSlug={list[0].slug} alt={c.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          : <span className="absolute inset-0 dp-skeleton" />}
        <span className="af-parts"><Layers size={12} /> {list ? `${list.length} phần` : '…'}</span>
      </span>
      <span className="block mt-3 font-bold text-white text-[15px] line-clamp-1 group-hover:text-[var(--primary-light)]">{c.name}</span>
      <span className="block text-[12.5px] text-slate-500">{yrs.length ? `${Math.min(...yrs)} – ${Math.max(...yrs)}` : ' '}</span>
    </Link>
  );
}

export function TronBoPage() {
  const { slug } = useParams<{ slug: string }>();
  const c = collectionBySlug(slug);
  const [list, setList] = useState<Movie[] | null>(null);
  useEffect(() => { if (!c) return; let off = false; setList(null); loadCollection(c).then(l => !off && setList(l)); return () => { off = true; }; }, [slug]);
  const yrs = useMemo(() => (list || []).map(m => Number(m.year)).filter(Boolean), [list]);
  useSEO({ title: c ? `${c.name}: thứ tự xem đầy đủ` : undefined, description: c ? `Trọn bộ ${c.name} xếp theo năm phát hành.` : undefined, url: slug ? `/tron-bo/${slug}` : undefined });
  if (!c) return <NotFound />;
  return (
    <div className="af-page max-w-[1080px] relative">
      <div className="af-stars" aria-hidden />
      <Link to="/tron-bo" className="af-back"><ArrowLeft size={15} /> Tất cả trọn bộ</Link>
      <p className="text-[12px] font-black tracking-[.14em] uppercase text-[var(--primary-light)]">Trọn bộ · {list ? `${list.length} phần` : '…'}</p>
      <h1 className="af-page-h !mt-1">{c.name}: thứ tự xem đầy đủ</h1>
      {list && list.length > 0 && (
        <p className="text-slate-400 text-[14px] leading-relaxed max-w-2xl -mt-2 mb-7">
          Trọn bộ {c.name} gồm {list.length} phần{yrs.length ? `, ra mắt từ năm ${Math.min(...yrs)} đến năm ${Math.max(...yrs)}` : ''}.
          Dưới đây là thứ tự xem theo năm phát hành, giúp bạn theo dõi câu chuyện liền mạch từ phần đầu đến phần mới nhất.
        </p>
      )}
      {list && !list.length && <div className="af-nores"><p className="font-bold text-white">Chưa tìm thấy phần nào</p><Link to={`/search?q=${encodeURIComponent(c.q)}`} className="af-nores-btn">Tìm “{c.q}”</Link></div>}
      <ol className="flex flex-col gap-4">
        {(list || Array.from({ length: 4 }).map(() => null)).map((m, i) => m ? <PartRow key={m.slug} m={m} n={i + 1} series={c.name} /> : <li key={i} className="af-part dp-skeleton h-[170px]" />)}
      </ol>
      <div className="mt-10">
        <p className="af-filter-l mb-2">Trọn bộ khác</p>
        <div className="flex flex-wrap gap-2">
          {COLLECTIONS.filter(x => x.slug !== slug).map(x => <Link key={x.slug} to={`/tron-bo/${x.slug}`} className="af-fchip">{x.name} <ChevronRight size={13} /></Link>)}
        </div>
      </div>
    </div>
  );
}

function PartRow({ m, n, series }: { m: Movie; n: number; series: string; key?: string }) {
  const [desc, setDesc] = useState('');
  useEffect(() => {
    let off = false;
    if (n > 24) return;
    getDetailCached(m.slug).then(d => { if (!off && d?.movie?.content) setDesc(String(d.movie.content).replace(/<[^>]*>/g, '').trim()); });
    return () => { off = true; };
  }, [m.slug]);
  const lang = movieApi.cleanLang(m.lang || '');
  return (
    <li className="af-part">
      <span className="af-part-n">{n}</span>
      <Link to={detailPath(m)} className="af-part-poster">
        <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt={dec(m.name)} className="absolute inset-0 w-full h-full object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] text-slate-400 font-semibold">Phần {n}{m.year ? ` · ${m.year}` : ''}{m.episode_current ? ` · ${m.episode_current}` : ''}</p>
        <Link to={detailPath(m)} className="block text-[16px] md:text-[18px] font-extrabold text-white leading-snug hover:text-[var(--primary-light)] line-clamp-2">{dec(m.name)}</Link>
        <p className="text-[12.5px] text-slate-500 truncate">{dec(m.origin_name)}</p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {m.quality && <span className="af-tag">{m.quality}</span>}
          {lang && <span className="af-tag">{lang}</span>}
        </div>
        <p className="text-[13px] text-slate-400 mt-2 line-clamp-2">
          {desc || `${dec(m.name)}${m.origin_name ? ` (${dec(m.origin_name)})` : ''} — phần ${n}${m.year ? ` phát hành năm ${m.year}` : ''} trong loạt phim ${series}.`}
        </p>
        <Link to={detailPath(m)} className="af-part-play"><Play size={14} className="fill-current" /> Xem phần {n}</Link>
      </div>
    </li>
  );
}
