/* Thư viện: Danh sách của tôi + Lịch sử xem trong cùng một trang */
import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, History as HistoryIcon, Search, Trash2, Shuffle } from 'lucide-react';
import { useFavorites, useHistory, removeHistory, clearHistory, removeFavorite } from '../lib/library';
import { PosterTile, ContinueTile } from '../components/v2/MovieTile';
import { openQuickView } from '../components/v2/QuickView';
import { norm, toast } from '../components/v2/kit';
import { useSEO } from '../hooks/useSEO';
import type { Movie } from '../types';

type Tab = 'list' | 'history';
type Sort = 'new' | 'name' | 'year';

export default function Library() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'history' ? 'history' : 'list';
  const favorites = useFavorites();
  const history = useHistory();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('new');
  useSEO({ title: tab === 'list' ? 'Danh sách của tôi' : 'Lịch sử xem', url: '/thu-vien' });

  const favs = useMemo(() => {
    let l = [...favorites];
    if (q.trim()) l = l.filter(f => norm(`${f.name} ${f.origin_name || ''}`).includes(norm(q.trim())));
    if (sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    if (sort === 'year') l.sort((a, b) => (b.year || 0) - (a.year || 0));
    return l;
  }, [favorites, q, sort]);

  const his = useMemo(() => {
    if (!q.trim()) return history;
    return history.filter((h: any) => norm(h.name || '').includes(norm(q.trim())));
  }, [history, q]);

  const setTab = (t: Tab) => { params.set('tab', t); setParams(params, { replace: true }); setQ(''); };

  return (
    <div className="v2-container pt-4 md:pt-8 pb-28 min-h-[70vh]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 md:mb-7">
        <div>
          <h1 className="text-[28px] md:text-[40px] font-black tracking-tight text-white leading-none">Thư viện</h1>
          <p className="text-slate-400 text-sm mt-2">Phim bạn đã lưu và đang xem dở, lưu ngay trên thiết bị này.</p>
        </div>
        <div className="v2-segment self-start">
          <button onClick={() => setTab('list')} className={tab === 'list' ? 'is-on' : ''}><Bookmark size={15} /> Danh sách <b>{favorites.length}</b></button>
          <button onClick={() => setTab('history')} className={tab === 'history' ? 'is-on' : ''}><HistoryIcon size={15} /> Lịch sử <b>{history.length}</b></button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm trong thư viện…" className="v2-input pl-10" />
        </div>
        {tab === 'list' ? (
          <>
            <select value={sort} onChange={e => setSort(e.target.value as Sort)} className="v2-input !w-auto pr-8">
              <option value="new">Mới thêm</option>
              <option value="name">Tên A–Z</option>
              <option value="year">Năm mới nhất</option>
            </select>
            {favorites.length > 0 && (
              <button onClick={() => openQuickView(favorites[Math.floor(Math.random() * favorites.length)] as any)} className="v2-btn-ghost h-11 px-4">
                <Shuffle size={16} /> Chọn ngẫu nhiên
              </button>
            )}
          </>
        ) : history.length > 0 && (
          <button onClick={() => { if (confirm('Xoá toàn bộ lịch sử xem trên thiết bị này?')) { clearHistory(); toast('Đã xoá lịch sử', '🗑️'); } }} className="v2-btn-ghost h-11 px-4 !text-red-300">
            <Trash2 size={16} /> Xoá lịch sử
          </button>
        )}
      </div>

      {tab === 'list' ? (
        favs.length ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-8 gap-x-3 gap-y-6 md:gap-x-4">
            {favs.map(f => (
              <div key={f.slug} className="relative group/lib">
                <PosterTile m={f as unknown as Movie} size="grid" />
                <button onClick={() => { removeFavorite(f.slug); toast('Đã bỏ khỏi danh sách', '🗑️'); }}
                  className="absolute top-1.5 left-1.5 z-[4] w-7 h-7 rounded-full bg-black/65 text-white/80 hover:text-red-300 flex items-center justify-center md:opacity-0 group-hover/lib:opacity-100 transition-opacity" aria-label="Bỏ khỏi danh sách">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        ) : <Empty icon="🎞️" title={q ? 'Không có phim khớp' : 'Danh sách đang trống'} text="Bấm nút + trên bất kỳ phim nào để lưu lại xem sau." />
      ) : (
        his.length ? (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-4 gap-y-6">
            {his.map((h: any) => <div key={h.slug + (h.episodeSlug || '')} className="[&>.v2-tile]:!w-full"><ContinueTile item={h} onRemove={removeHistory} /></div>)}
          </div>
        ) : <Empty icon="⏳" title={q ? 'Không có phim khớp' : 'Chưa xem phim nào'} text="Phim bạn xem sẽ hiện ở đây để tiếp tục đúng đoạn đang xem." />
      )}
    </div>
  );
}

function Empty({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="v2-glass rounded-3xl py-16 px-6 text-center">
      <div className="text-5xl mb-3">{icon}</div>
      <p className="text-white font-bold text-lg">{title}</p>
      <p className="text-slate-400 text-sm mt-1.5">{text}</p>
      <Link to="/" className="v2-btn-primary h-11 px-6 mt-6 inline-flex">Khám phá phim</Link>
    </div>
  );
}
