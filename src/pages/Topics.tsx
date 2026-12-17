/* ════════════════════════════════════════════════════════════════════
   "Các chủ đề" (/chu-de) + trang một chủ đề (/chu-de/:slug) — kiểu auraflix.
   Thẻ màu bo góc lớn · lưới poster · bộ lọc nhanh (loại / năm) · phân trang.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Filter, X } from 'lucide-react';
import type { Movie } from '../types';
import { movieApi } from '../services/api';
import { TOPIC_DEFS, topicBySlug } from '../lib/afData';
import { YEAR_LIST } from '../lib/taxonomy';
import { PosterTile } from '../components/v2/MovieTile';
import Pagination from '../components/Pagination';
import { useSEO } from '../hooks/useSEO';
import NotFound from './NotFound';

export function TopicsIndex() {
  useSEO({ title: 'Các chủ đề phim', description: 'Khám phá phim theo chủ đề: K-Drama, cổ trang, anime, chiếu rạp, kinh dị, Marvel…', url: '/chu-de' });
  return (
    <div className="af-page max-w-[1180px]">
      <Link to="/" className="af-back"><ArrowLeft size={15} /> Quay lại trang chủ</Link>
      <h1 className="af-page-h">Các chủ đề</h1>
      <div className="af-topic-grid">
        {TOPIC_DEFS.map(t => (
          <Link key={t.slug} to={`/chu-de/${t.slug}`} className="af-topic-card" style={{ ['--c' as any]: t.c }}>
            <span className="af-topic-card-t">{t.title}</span>
            <span className="af-topic-card-d">{t.desc}</span>
            <span className="af-topic-card-go">Xem toàn bộ <ChevronRight size={13} /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

const SUB_TYPES = [
  { v: '', l: 'Tất cả' }, { v: 'phim-bo', l: 'Phim bộ' }, { v: 'phim-le', l: 'Phim lẻ' }, { v: 'hoat-hinh', l: 'Hoạt hình' },
];

export function TopicPage() {
  const { slug } = useParams<{ slug: string }>();
  const topic = topicBySlug(slug);
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const page = Math.max(1, Number(sp.get('page')) || 1);
  const year = sp.get('year') || '';
  const sub = sp.get('type') || '';
  const [open, setOpen] = useState(!!(year || sub));
  const [items, setItems] = useState<Movie[] | null>(null);
  const [total, setTotal] = useState(1);

  useSEO({ title: topic ? `Chủ đề ${topic.title}` : undefined, description: topic?.desc, url: slug ? `/chu-de/${slug}` : undefined });

  useEffect(() => {
    if (!topic) return;
    let off = false;
    setItems(null);
    const q = topic.query;
    const p = q.kind === 'search'
      ? movieApi.searchMovies(q.q, page, 24)
      : movieApi.discover({ ...q, type: q.type || sub, year, page, limit: 24 });
    p.then(r => { if (off) return; setItems(r.items || []); setTotal(r.pagination?.totalPages || 1); })
      .catch(() => { if (!off) { setItems([]); setTotal(1); } });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => { off = true; };
  }, [slug, page, year, sub]);

  if (!topic) return <NotFound />;
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n); };
  const canSub = topic.query.kind === 'filter' && !topic.query.type;

  return (
    <div className="af-page">
      <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/chu-de'))} className="af-back"><ArrowLeft size={15} /> Quay lại</button>
      <h1 className="af-page-h"><span className="text-amber-400">Chủ đề</span> {topic.title}</h1>
      <p className="text-slate-400 text-[14px] -mt-2 mb-4">{topic.desc}</p>
      {topic.query.kind === 'filter' && (
        <div className="mb-5">
          <button onClick={() => setOpen(o => !o)} className="af-filter-btn"><Filter size={15} /> Bộ lọc phim</button>
          {open && (
            <div className="af-filter-box">
              {canSub && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="af-filter-l">Loại</span>
                  {SUB_TYPES.map(t => <button key={t.v} onClick={() => set('type', t.v)} className={`af-fchip ${sub === t.v ? 'is-on' : ''}`}>{t.l}</button>)}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="af-filter-l">Năm</span>
                <button onClick={() => set('year', '')} className={`af-fchip ${!year ? 'is-on' : ''}`}>Tất cả</button>
                {YEAR_LIST.slice(0, 12).map(y => <button key={y.value} onClick={() => set('year', y.value)} className={`af-fchip ${year === y.value ? 'is-on' : ''}`}>{y.label}</button>)}
              </div>
              {(year || sub) && <button onClick={() => setSp(new URLSearchParams())} className="af-fchip"><X size={13} /> Xoá lọc</button>}
            </div>
          )}
        </div>
      )}
      {items && !items.length ? (
        <div className="af-nores">
          <p className="font-bold text-white">Không tìm thấy phim nào</p>
          <p className="text-slate-400 text-sm mt-1">Thử bỏ bớt bộ lọc hoặc xem chủ đề khác.</p>
          <Link to="/chu-de" className="af-nores-btn">Tất cả chủ đề</Link>
        </div>
      ) : (
        <div className="af-grid">
          {(items || Array.from({ length: 16 }).map(() => null)).map((m, i) => m
            ? <PosterTile key={m.slug} m={m} size="grid" />
            : <div key={i} className="dp-skeleton rounded-xl" style={{ aspectRatio: '2/3' }} />)}
        </div>
      )}
      <Pagination className="mt-8" page={page} totalPages={total} onChange={p => { const n = new URLSearchParams(sp); n.set('page', String(p)); setSp(n); }} />
      <div className="mt-10">
        <p className="af-filter-l mb-2">Chủ đề khác</p>
        <div className="flex flex-wrap gap-2">
          {TOPIC_DEFS.filter(t => t.slug !== slug).slice(0, 14).map(t => (
            <Link key={t.slug} to={`/chu-de/${t.slug}`} className="af-fchip" style={{ borderColor: t.c + '66' }}>{t.title}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}
