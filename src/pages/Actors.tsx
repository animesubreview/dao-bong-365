/* ════════════════════════════════════════════════════════════════════
   "Diễn viên nổi bật & tuyển tập phim" (/dien-vien) + trang một diễn viên
   (/dien-vien/:slug) — kiểu auraflix: lọc theo quốc gia, ô tìm tên, thẻ
   chữ cái đầu (không dùng ảnh người thật), tác phẩm tiêu biểu tra trực tiếp
   trên nguồn phim của Đảo Phim.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Sparkles, Film, ChevronRight } from 'lucide-react';
import type { Movie } from '../types';
import { movieApi } from '../services/api';
import { ACTORS, ACTOR_COUNTRIES, actorBySlug } from '../lib/afData';
import { PosterTile } from '../components/v2/MovieTile';
import { useSEO } from '../hooks/useSEO';
import NotFound from './NotFound';

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const initial = (n: string) => n.trim().split(/\s+/)[0]?.[0]?.toUpperCase() || '?';
const HUES = [220, 265, 330, 160, 25, 190, 290, 0];
const hueOf = (s: string) => HUES[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % HUES.length];

export function ActorsIndex() {
  useSEO({ title: 'Diễn viên nổi bật & tuyển tập phim', description: 'Tìm diễn viên yêu thích và xem toàn bộ phim Vietsub, Thuyết Minh, Lồng Tiếng đang phát trên Đảo Phim.', url: '/dien-vien' });
  const [country, setCountry] = useState('');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const f = fold(q.trim());
    return ACTORS.filter(a => (!country || a.country === country) && (!f || fold(`${a.name} ${a.latin} ${a.works.join(' ')}`).includes(f)));
  }, [country, q]);
  return (
    <div className="af-page">
      <nav className="text-[12.5px] text-slate-500 mb-3"><Link to="/" className="hover:text-white">Trang chủ</Link> <span className="mx-1">›</span> <span className="text-slate-300">Diễn viên</span></nav>
      <div className="flex flex-col lg:flex-row lg:items-end gap-4 mb-5">
        <div className="flex-1">
          <p className="text-[12px] font-bold text-[var(--primary-light)] inline-flex items-center gap-1.5"><Sparkles size={13} /> Khám phá theo ngôi sao điện ảnh</p>
          <h1 className="af-page-h !my-1">Diễn Viên Nổi Bật & Tuyển Tập Phim</h1>
          <p className="text-slate-400 text-[14px]">Chọn hoặc tìm kiếm tên diễn viên để xem toàn bộ phim Vietsub, Thuyết Minh, Lồng Tiếng đang phát trên Đảo Phim.</p>
        </div>
        <label className="af-input lg:w-[340px]">
          <Search size={16} className="text-slate-500 shrink-0" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên diễn viên (VD: Triệu Lộ Tư, Tom Cruise)…" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {['', ...ACTOR_COUNTRIES].map(c => (
          <button key={c || 'all'} onClick={() => setCountry(c)} className={`af-fchip ${country === c ? 'is-on' : ''}`}>{c || 'Tất cả'}</button>
        ))}
      </div>
      {!list.length ? (
        <div className="af-nores"><p className="font-bold text-white">Không có diễn viên phù hợp</p>
          {q && <Link to={`/search?q=${encodeURIComponent(q)}`} className="af-nores-btn">Tìm phim “{q}”</Link>}</div>
      ) : (
        <div className="af-actor-grid">
          {list.map(a => (
            <Link key={a.slug} to={`/dien-vien/${a.slug}`} className="af-actor" style={{ ['--h' as any]: hueOf(a.slug) }}>
              <span className="af-actor-top">
                <span className="af-actor-country">{a.country}</span>
                <span className="af-actor-ini">{initial(a.latin)}</span>
              </span>
              <span className="block px-3 pt-2.5 pb-3">
                <span className="block font-bold text-white text-[14.5px] truncate">{a.name}</span>
                <span className="block text-[12px] text-slate-500 truncate">{a.latin}</span>
                <span className="mt-1.5 flex items-center gap-1 text-[11.5px] text-slate-400 truncate"><Film size={12} className="shrink-0" /> {a.works[0]}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ActorPage() {
  const { slug } = useParams<{ slug: string }>();
  const a = actorBySlug(slug);
  const [works, setWorks] = useState<{ title: string; items: Movie[] }[] | null>(null);
  useSEO({ title: a ? `${a.name} (${a.latin}) - Tuyển tập phim` : undefined, description: a ? `Xem các phim của ${a.name}: ${a.works.join(', ')}.` : undefined, url: slug ? `/dien-vien/${slug}` : undefined });
  useEffect(() => {
    if (!a) return;
    let off = false;
    setWorks(null);
    Promise.all(a.works.map(w => movieApi.searchMovies(w, 1, 12).then(r => ({ title: w, items: r.items || [] })).catch(() => ({ title: w, items: [] as Movie[] }))))
      .then(r => !off && setWorks(r));
    return () => { off = true; };
  }, [slug]);
  if (!a) return <NotFound />;
  const others = ACTORS.filter(x => x.country === a.country && x.slug !== a.slug).slice(0, 12);
  const found = (works || []).reduce((n, w) => n + w.items.length, 0);
  return (
    <div className="af-page">
      <Link to="/dien-vien" className="af-back"><ArrowLeft size={15} /> Tất cả diễn viên</Link>
      <div className="af-actor-head" style={{ ['--h' as any]: hueOf(a.slug) }}>
        <span className="af-actor-big">{initial(a.latin)}</span>
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-slate-400">{a.country}</p>
          <h1 className="text-2xl md:text-4xl font-black text-white leading-tight">{a.name}</h1>
          <p className="text-slate-400">{a.latin}</p>
          <p className="text-[13px] text-slate-400 mt-2">Tác phẩm tiêu biểu: <span className="text-slate-200">{a.works.join(' · ')}</span></p>
        </div>
      </div>
      {works && !found && (
        <div className="af-nores"><p className="font-bold text-white">Chưa tìm thấy phim của {a.name} trên nguồn hiện tại</p>
          <Link to={`/search?q=${encodeURIComponent(a.works[0])}`} className="af-nores-btn">Tìm “{a.works[0]}”</Link></div>
      )}
      {(works || a.works.map(w => ({ title: w, items: null as any }))).map(w => (w.items === null || w.items.length > 0) && (
        <section key={w.title} className="mb-8">
          <h2 className="af-h !text-[17px] mb-3">{w.title} <Link to={`/search?q=${encodeURIComponent(w.title)}`} className="ml-2 text-[12px] font-semibold text-slate-400 hover:text-white normal-case">Xem thêm ›</Link></h2>
          <div className="af-grid">
            {w.items ? w.items.slice(0, 8).map((m: Movie) => <PosterTile key={m.slug} m={m} size="grid" />)
              : Array.from({ length: 6 }).map((_, i) => <div key={i} className="dp-skeleton rounded-xl" style={{ aspectRatio: '2/3' }} />)}
          </div>
        </section>
      ))}
      {others.length > 0 && (
        <div className="mt-6">
          <p className="af-filter-l mb-2">Diễn viên {a.country} khác</p>
          <div className="flex flex-wrap gap-2">
            {others.map(x => <Link key={x.slug} to={`/dien-vien/${x.slug}`} className="af-fchip">{x.name} <ChevronRight size={13} /></Link>)}
          </div>
        </div>
      )}
    </div>
  );
}
