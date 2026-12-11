import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Home, Compass, MessageCircle, Users, Palette, History, Heart, Sun, Moon, Dices, Film, Tv, Loader2,
  CornerDownLeft, Clock, X, Sparkles, CalendarDays, Bell,
} from 'lucide-react';
import { movieApi } from '../services/api';
import { Movie } from '../types';
import { getTheme, setTheme } from '../lib/theme';
import { GENRE_LIST } from '../lib/taxonomy';
import { cn } from '../lib/utils';

const RECENT_KEY = 'dp_recent_searches';
const getRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 6); } catch { return []; } };
export const pushRecentSearch = (q: string) => {
  const v = q.trim(); if (!v) return;
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([v, ...getRecent().filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 8))); } catch {}
};
export const openCommandPalette = () => window.dispatchEvent(new Event('open-command-palette'));

interface Item { id: string; label: string; hint?: string; icon: React.ReactNode; run: () => void; thumb?: string }

/** Bảng lệnh nhanh: Ctrl/⌘ + K hoặc phím "/" — tìm phim + điều hướng + đổi giao diện */
export default function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(v => !v); }
      else if (e.key === '/' && !typing && !open) { e.preventDefault(); setOpen(true); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-command-palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('open-command-palette', onOpen); };
  }, [open]);

  useEffect(() => {
    if (open) { setQ(''); setMovies([]); setIdx(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setMovies([]); return; }
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try { const r = await movieApi.searchMovies(q.trim(), 1, 8); if (alive) setMovies(r.items || []); } catch { if (alive) setMovies([]); }
      finally { if (alive) setLoading(false); }
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [q, open]);

  const go = (path: string) => { setOpen(false); navigate(path); };
  const commands: Item[] = useMemo(() => [
    { id: 'home', label: 'Trang chủ', icon: <Home size={17} />, run: () => go('/') },
    { id: 'discover', label: 'Lọc phim nâng cao', hint: 'Thể loại, quốc gia, năm…', icon: <Compass size={17} />, run: () => go('/loc-phim') },
    { id: 'msg', label: 'Đoạn chat', hint: 'Nhắn tin với bạn bè', icon: <MessageCircle size={17} />, run: () => go('/tin-nhan') },
    { id: 'friends', label: 'Bạn bè', icon: <Users size={17} />, run: () => go('/ban-be') },
    { id: 'theme', label: 'Tuỳ chỉnh giao diện', hint: 'Màu, phông chữ, hiệu ứng', icon: <Palette size={17} />, run: () => { setOpen(false); window.dispatchEvent(new Event('open-theme-studio')); } },
    { id: 'mode', label: getTheme() === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng', icon: getTheme() === 'light' ? <Moon size={17} /> : <Sun size={17} />, run: () => { setTheme(getTheme() === 'light' ? 'dark' : 'light'); setOpen(false); } },
    { id: 'random', label: 'Phim ngẫu nhiên', hint: 'Để Đảo Phim chọn giúp bạn', icon: <Dices size={17} />, run: async () => {
      setOpen(false);
      try { const r = await movieApi.getNewUpdates(1 + Math.floor(Math.random() * 30)); const l = r.items || []; const m = l[Math.floor(Math.random() * l.length)]; if (m) navigate(`/phim/${m.slug}`); } catch {}
    } },
    { id: 'series', label: 'Phim bộ', icon: <Film size={17} />, run: () => go('/type/phim-bo') },
    { id: 'movies', label: 'Phim lẻ', icon: <Film size={17} />, run: () => go('/type/phim-le') },
    { id: 'tv', label: 'TV trực tuyến', icon: <Tv size={17} />, run: () => go('/tv-truc-tuyen') },
    { id: 'schedule', label: 'Lịch chiếu', icon: <CalendarDays size={17} />, run: () => go('/lich-chieu') },
    { id: 'history', label: 'Lịch sử xem', icon: <History size={17} />, run: () => go('/history') },
    { id: 'fav', label: 'Phim yêu thích', icon: <Heart size={17} />, run: () => go('/favorites') },
    { id: 'notif', label: 'Thông báo', icon: <Bell size={17} />, run: () => go('/notifications') },
    ...GENRE_LIST.slice(0, 12).map(g => ({ id: `g-${g.value}`, label: `Thể loại: ${g.label}`, icon: <Sparkles size={17} />, run: () => go(`/the-loai/${g.value}`) })),
  ], [open]);

  const term = q.trim().toLowerCase();
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const cmdMatches = term ? commands.filter(c => norm(c.label + ' ' + (c.hint || '')).includes(norm(term))).slice(0, 6) : commands.slice(0, 8);
  const recent = !term ? getRecent() : [];
  const items: Item[] = [
    ...(term ? [{ id: 'search-all', label: `Tìm "${q.trim()}"`, hint: 'Xem tất cả kết quả', icon: <Search size={17} />, run: () => { pushRecentSearch(q); go(`/search?q=${encodeURIComponent(q.trim())}`); } }] : []),
    ...movies.map(m => ({ id: `m-${m.slug}`, label: m.name, hint: [m.origin_name, m.year].filter(Boolean).join(' · '), icon: <Film size={17} />, thumb: movieApi.getImageUrl(m.thumb_url || m.poster_url), run: () => { pushRecentSearch(q); go(`/phim/${m.slug}`); } })),
    ...recent.map(r => ({ id: `r-${r}`, label: r, hint: 'Tìm gần đây', icon: <Clock size={17} />, run: () => go(`/search?q=${encodeURIComponent(r)}`) })),
    ...cmdMatches,
  ];
  useEffect(() => { setIdx(0); }, [q, movies.length]);
  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-i="${idx}"]`)?.scrollIntoView({ block: 'nearest' }); }, [idx]);

  if (!open) return null;
  const movieStart = term ? 1 : 0;

  return (
    <div className="fixed inset-0 z-[10060] flex items-start justify-center px-3 pt-[8vh] md:pt-[12vh]" role="dialog" aria-label="Bảng lệnh nhanh">
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-[640px] rounded-2xl bg-slate-900 border border-white/10 shadow-2xl shadow-black/60 overflow-hidden dp-pop">
        <div className="flex items-center gap-3 px-4 border-b border-white/[0.07]">
          {loading ? <Loader2 size={19} className="animate-spin text-green-400" /> : <Search size={19} className="text-slate-500" />}
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm phim, thể loại hoặc gõ lệnh…"
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(items.length - 1, i + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(0, i - 1)); }
              else if (e.key === 'Enter') { e.preventDefault(); items[idx]?.run(); }
              else if (e.key === 'Escape') setOpen(false);
            }}
            className="flex-1 bg-transparent py-4 text-[16px] text-white placeholder:text-slate-500 focus:outline-none" />
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5"><X size={17} /></button>
        </div>
        <div ref={listRef} className="max-h-[min(60vh,480px)] overflow-y-auto p-2 dp-scroll-thin">
          {items.map((it, i) => (
            <React.Fragment key={it.id}>
              {i === movieStart && movies.length > 0 && <p className="px-3 pt-2 pb-1 text-[11px] font-black uppercase tracking-wider text-slate-500">Phim</p>}
              {i === movieStart + movies.length && recent.length > 0 && <p className="px-3 pt-2 pb-1 text-[11px] font-black uppercase tracking-wider text-slate-500">Gần đây</p>}
              {i === items.length - cmdMatches.length && cmdMatches.length > 0 && <p className="px-3 pt-2 pb-1 text-[11px] font-black uppercase tracking-wider text-slate-500">Lối tắt</p>}
              <button data-i={i} onMouseEnter={() => setIdx(i)} onClick={it.run}
                className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors', idx === i ? 'bg-[rgba(var(--accent-rgb),.14)]' : 'hover:bg-white/[0.04]')}>
                {it.thumb
                  ? <img src={it.thumb} alt="" className="w-9 h-12 rounded-md object-cover bg-slate-800 shrink-0" loading="lazy" />
                  : <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', idx === i ? 'dp-accent-bg' : 'bg-white/[0.06] text-slate-300')}>{it.icon}</span>}
                <span className="flex-1 min-w-0">
                  <span className="block text-[14.5px] font-bold text-white truncate">{it.label}</span>
                  {it.hint && <span className="block text-[12px] text-slate-500 truncate">{it.hint}</span>}
                </span>
                {idx === i && <CornerDownLeft size={15} className="text-slate-500 shrink-0" />}
              </button>
            </React.Fragment>
          ))}
          {term && !loading && movies.length === 0 && cmdMatches.length === 0 && <p className="text-center text-sm text-slate-500 py-6">Không tìm thấy kết quả</p>}
        </div>
        <div className="hidden md:flex items-center gap-4 px-4 py-2.5 border-t border-white/[0.07] text-[11.5px] text-slate-500">
          <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-300">↑↓</kbd> di chuyển</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-300">Enter</kbd> chọn</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-300">Esc</kbd> đóng</span>
          <span className="ml-auto"><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-300">Ctrl K</kbd> mở nhanh</span>
        </div>
      </div>
    </div>
  );
}
