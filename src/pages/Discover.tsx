import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, LayoutGrid, List, Dices, ArrowDownWideNarrow, ArrowUpWideNarrow, ChevronDown, Play, Loader2, Compass } from 'lucide-react';
import { movieApi } from '../services/api';
import { Movie } from '../types';
import MovieCard from '../components/MovieCard';
import PosterImg from '../components/PosterImg';
import Pagination from '../components/Pagination';
import { TYPES, GENRE_LIST, COUNTRY_LIST, YEAR_LIST, LANGS, SORTS, labelOf, Opt } from '../lib/taxonomy';
import { cn } from '../lib/utils';
import { useSEO } from '../hooks/useSEO';

type Key = 'type' | 'genre' | 'country' | 'year' | 'lang';
const ROWS: { key: Key; label: string; opts: Opt[] }[] = [
  { key: 'type', label: 'Loại phim', opts: TYPES },
  { key: 'genre', label: 'Thể loại', opts: GENRE_LIST },
  { key: 'country', label: 'Quốc gia', opts: COUNTRY_LIST },
  { key: 'year', label: 'Năm', opts: YEAR_LIST },
  { key: 'lang', label: 'Ngôn ngữ', opts: LANGS },
];

function ChipRow({ label, opts, value, onChange, collapsible }: { key?: string; label: string; opts: Opt[]; value: string; onChange: (v: string) => void; collapsible?: boolean }) {
  const [more, setMore] = useState(false);
  const shown = collapsible && !more ? opts.slice(0, 12) : opts;
  return (
    <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-4 py-3 border-b border-white/[0.05] last:border-0">
      <span className="md:w-24 shrink-0 text-[12px] md:text-[13px] font-black uppercase md:normal-case tracking-wide md:tracking-normal text-slate-500 md:text-slate-400 md:pt-1.5">{label}</span>
      <div className="flex flex-wrap gap-1.5 flex-1">
        <button onClick={() => onChange('')} className={chip(!value)}>Tất cả</button>
        {shown.map(o => <button key={o.value} onClick={() => onChange(o.value === value ? '' : o.value)} className={chip(o.value === value)}>{o.label}</button>)}
        {collapsible && opts.length > 12 && (
          <button onClick={() => setMore(v => !v)} className="px-3 py-1.5 rounded-lg text-[13px] font-bold text-green-400 hover:bg-white/[0.04] inline-flex items-center gap-1">
            {more ? 'Thu gọn' : `+${opts.length - 12}`}<ChevronDown size={14} className={cn('transition-transform', more && 'rotate-180')} />
          </button>
        )}
      </div>
    </div>
  );
}
const chip = (on: boolean) => cn('px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-all border',
  on ? 'bg-[rgba(var(--accent-rgb),.14)] text-green-400 border-[rgba(var(--accent-rgb),.55)]' : 'text-slate-300 border-transparent hover:bg-white/[0.05] hover:text-white');

function ListItem({ m }: { key?: string; m: Movie }) {
  return (
    <Link to={`/phim/${m.slug}`} className="group flex gap-4 p-3 rounded-2xl bg-slate-900/60 border border-white/[0.06] hover:border-[rgba(var(--accent-rgb),.4)] transition-colors">
      <div className="relative w-[92px] shrink-0 rounded-xl overflow-hidden bg-slate-800" style={{ aspectRatio: '2/3' }}>
        <PosterImg src={movieApi.getImageUrl(m.poster_url || m.thumb_url)} fallbackSrc={m.poster_url || m.thumb_url} movieSlug={m.slug} alt={m.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      </div>
      <div className="flex-1 min-w-0 py-1">
        <h3 className="font-black text-white text-[16px] leading-tight line-clamp-2 group-hover:text-green-400 transition-colors">{m.name}</h3>
        <p className="text-sm text-slate-500 truncate mt-0.5">{m.origin_name}</p>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {[m.year, m.quality, movieApi.cleanLang(m.lang || ''), m.episode_current, m.time].filter(Boolean).map((t, i) => (
            <span key={i} className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11.5px] font-semibold text-slate-300">{t}</span>
          ))}
        </div>
        {m.category?.length ? <p className="text-[12px] text-slate-500 mt-2 truncate">{m.category.map(c => c.name).join(' · ')}</p> : null}
      </div>
      <span className="self-center hidden sm:flex w-11 h-11 rounded-full dp-accent-bg items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Play size={18} fill="currentColor" /></span>
    </Link>
  );
}

export default function Discover() {
  const params = useParams<{ genre?: string; country?: string }>();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const get = (k: string) => sp.get(k) || '';

  // /the-loai/:genre và /quoc-gia/:country dùng chung trang này
  const f = {
    type: get('loai'),
    genre: params.genre || get('the-loai'),
    country: params.country || get('quoc-gia'),
    year: get('nam'),
    lang: get('ngon-ngu'),
  };
  const sort = get('sap-xep') || 'modified.time';
  const dir = (get('thu-tu') as 'asc' | 'desc') || 'desc';
  const page = Math.max(1, parseInt(get('trang') || '1'));
  const [view, setView] = useState<'grid' | 'list'>(() => (localStorage.getItem('dp_discover_view') as any) || 'grid');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Movie[]>([]);
  const [total, setTotal] = useState({ items: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [rolling, setRolling] = useState(false);

  const titleParts = [f.type && labelOf(TYPES, f.type), f.genre && labelOf(GENRE_LIST, f.genre), f.country && labelOf(COUNTRY_LIST, f.country), f.year].filter(Boolean);
  const title = titleParts.length ? `Phim ${titleParts.join(' · ')}` : 'Khám phá phim';
  useSEO({
    title: `${title} Vietsub HD`,
    description: titleParts.length
      ? `Xem ${title} Vietsub, thuyết minh, lồng tiếng Full HD miễn phí tại Đảo Phim. Tuyển chọn ${title} mới và hay nhất, cập nhật mỗi ngày.`
      : 'Lọc phim theo thể loại, quốc gia, năm phát hành và ngôn ngữ. Hàng nghìn phim Vietsub, thuyết minh Full HD miễn phí tại Đảo Phim.',
    url: params.genre ? `/the-loai/${params.genre}` : params.country ? `/quoc-gia/${params.country}` : '/loc-phim',
  });

  const update = (patch: Partial<Record<Key | 'sort' | 'dir' | 'page', string>>) => {
    const next = { ...f, sort, dir, page: '1', ...patch };
    const q = new URLSearchParams();
    if (next.type) q.set('loai', next.type);
    if (next.genre) q.set('the-loai', next.genre);
    if (next.country) q.set('quoc-gia', next.country);
    if (next.year) q.set('nam', next.year);
    if (next.lang) q.set('ngon-ngu', next.lang);
    if (next.sort !== 'modified.time') q.set('sap-xep', next.sort);
    if (next.dir !== 'desc') q.set('thu-tu', next.dir);
    if (next.page && next.page !== '1') q.set('trang', next.page);
    // Rời khỏi đường dẫn /the-loai/... khi người dùng đổi bộ lọc → về /loc-phim?...
    navigate(`/loc-phim${q.toString() ? `?${q}` : ''}`, { replace: !('page' in patch) });
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    movieApi.discover({ type: f.type, category: f.genre, country: f.country, year: f.year, lang: f.lang, sortField: sort, sortType: dir, page, limit: 24 })
      .then(r => { if (!alive) return; setItems(r.items || []); setTotal({ items: r.pagination?.totalItems || 0, pages: r.pagination?.totalPages || 1 }); })
      .finally(() => alive && setLoading(false));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => { alive = false; };
  }, [f.type, f.genre, f.country, f.year, f.lang, sort, dir, page]);

  useEffect(() => { try { localStorage.setItem('dp_discover_view', view); } catch {} }, [view]);

  const activeCount = (Object.values(f).filter(Boolean).length);
  const pills = ROWS.filter(r => f[r.key]).map(r => ({ key: r.key, label: labelOf(r.opts, f[r.key]) }));

  // 🎲 Phim ngẫu nhiên theo bộ lọc hiện tại
  const random = async () => {
    setRolling(true);
    try {
      const p = Math.max(1, Math.floor(Math.random() * Math.min(total.pages || 1, 40)) + 1);
      const r = p === page ? { items } : await movieApi.discover({ type: f.type, category: f.genre, country: f.country, year: f.year, lang: f.lang, page: p, limit: 24 });
      const pool = (r.items || []).length ? r.items : items;
      const m = pool[Math.floor(Math.random() * pool.length)];
      if (m) navigate(`/phim/${m.slug}`);
    } finally { setRolling(false); }
  };

  const filters = useMemo(() => ROWS.map(r => (
    <ChipRow key={r.key} label={r.label} opts={r.opts} value={f[r.key]} collapsible={r.key !== 'type' && r.key !== 'lang'} onChange={v => update({ [r.key]: v })} />
  )), [f.type, f.genre, f.country, f.year, f.lang, sort, dir]);

  return (
    <div className="px-3 md:px-[4.5%] pt-4 md:pt-8 pb-12">
      {/* Tiêu đề */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-5">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-widest text-green-400"><Compass size={14} />Bộ lọc phim</p>
          <h1 className="text-3xl md:text-[40px] font-black text-white leading-tight mt-1">{title}</h1>
          <p className="text-slate-400 text-sm mt-1">{loading ? 'Đang tải…' : `${total.items.toLocaleString('vi-VN')} phim · trang ${page}/${total.pages}`}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={random} disabled={rolling || loading} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-sm font-bold text-white disabled:opacity-50">
            {rolling ? <Loader2 size={16} className="animate-spin" /> : <Dices size={16} />}Phim ngẫu nhiên
          </button>
          <div className="flex p-1 rounded-xl bg-white/[0.06] border border-white/10">
            <button onClick={() => setView('grid')} className={cn('p-2 rounded-lg', view === 'grid' ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-slate-400 hover:text-white')} aria-label="Dạng lưới"><LayoutGrid size={16} /></button>
            <button onClick={() => setView('list')} className={cn('p-2 rounded-lg', view === 'list' ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-slate-400 hover:text-white')} aria-label="Dạng danh sách"><List size={16} /></button>
          </div>
        </div>
      </div>

      {/* Bảng lọc */}
      <div className="rounded-2xl bg-slate-900/70 border border-white/[0.07] mb-5 overflow-hidden">
        <button onClick={() => setOpen(v => !v)} className="md:hidden w-full flex items-center justify-between px-4 py-3.5">
          <span className="flex items-center gap-2 font-black text-white"><SlidersHorizontal size={17} className="text-green-400" />Bộ lọc{activeCount ? <span className="ml-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-[11px] flex items-center justify-center">{activeCount}</span> : null}</span>
          <ChevronDown size={18} className={cn('text-slate-400 transition-transform', open && 'rotate-180')} />
        </button>
        <div className={cn('px-4 md:px-5 md:py-2', open ? 'block' : 'hidden md:block')}>
          {filters}
          <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 py-3">
            <span className="md:w-24 shrink-0 text-[12px] md:text-[13px] font-black uppercase md:normal-case text-slate-500 md:text-slate-400">Sắp xếp</span>
            <div className="flex flex-wrap gap-1.5 items-center">
              {SORTS.map(o => <button key={o.value} onClick={() => update({ sort: o.value })} className={chip(sort === o.value)}>{o.label}</button>)}
              <button onClick={() => update({ dir: dir === 'desc' ? 'asc' : 'desc' })} className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold text-slate-300 hover:bg-white/[0.05] border border-white/10">
                {dir === 'desc' ? <ArrowDownWideNarrow size={14} /> : <ArrowUpWideNarrow size={14} />}{dir === 'desc' ? 'Giảm dần' : 'Tăng dần'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bộ lọc đang chọn */}
      {pills.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {pills.map(p => (
            <button key={p.key} onClick={() => update({ [p.key]: '' })} className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full bg-[rgba(var(--accent-rgb),.12)] border border-[rgba(var(--accent-rgb),.4)] text-[13px] font-bold text-green-400">
              {p.label}<X size={13} />
            </button>
          ))}
          <button onClick={() => navigate('/loc-phim')} className="text-[13px] font-bold text-slate-400 hover:text-white px-2">Xóa tất cả</button>
        </div>
      )}

      {/* Kết quả */}
      {loading ? (
        view === 'grid' ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-3 gap-y-5">
            {Array.from({ length: 16 }).map((_, i) => <div key={i}><div className="rounded-2xl dp-skeleton" style={{ aspectRatio: '2/3' }} /><div className="h-3 mt-2 rounded dp-skeleton w-4/5" /></div>)}
          </div>
        ) : <div className="grid lg:grid-cols-2 gap-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[162px] rounded-2xl dp-skeleton" />)}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <Compass size={48} className="mx-auto text-slate-600" />
          <p className="mt-4 text-lg font-bold text-white">Không có phim phù hợp</p>
          <p className="text-slate-400 text-sm mt-1">Thử bỏ bớt một vài bộ lọc nhé.</p>
          <button onClick={() => navigate('/loc-phim')} className="mt-5 btn-primary inline-flex">Xóa bộ lọc</button>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-3 gap-y-5">
          {items.map(m => <MovieCard key={m._id || m.slug} movie={m} />)}
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-3">{items.map(m => <ListItem key={m._id || m.slug} m={m} />)}</div>
      )}

      {total.pages > 1 && !loading && (
        <div className="mt-10 flex justify-center"><Pagination page={page} totalPages={total.pages} onChange={p => update({ page: String(p) })} /></div>
      )}
    </div>
  );
}
