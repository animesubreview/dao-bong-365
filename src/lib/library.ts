// Kho "Danh sách của tôi" + lịch sử xem dùng chung toàn site.
// Giữ nguyên khóa localStorage cũ ('favorites', 'watchHistory') để không mất dữ liệu người dùng,
// chỉ thêm sự kiện 'dp-library' để mọi nút "+ Danh sách" trên trang tự cập nhật cùng lúc.
import { useEffect, useState } from 'react';
import type { Movie } from '../types';

const FAV_KEY = 'favorites';
const HIS_KEY = 'watchHistory';
const EVT = 'dp-library';

export interface FavItem {
  id?: string;
  name: string;
  slug: string;
  origin_name?: string;
  thumb_url?: string;
  poster_url?: string;
  year?: number;
  quality?: string;
  lang?: string;
  episode_current?: string;
  addedAt?: number;
}

function read<T>(key: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function write(key: string, v: unknown[]) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* đầy bộ nhớ */ }
  window.dispatchEvent(new CustomEvent(EVT, { detail: key }));
}

export const getFavorites = () => read<FavItem>(FAV_KEY);
export const isFavorite = (slug: string) => getFavorites().some(f => f.slug === slug);

/** Thêm/bỏ phim khỏi danh sách. Trả về trạng thái mới (true = đã thêm). */
export function toggleFavorite(m: Partial<Movie> & { slug: string; name: string }): boolean {
  const list = getFavorites();
  if (list.some(f => f.slug === m.slug)) {
    write(FAV_KEY, list.filter(f => f.slug !== m.slug));
    return false;
  }
  list.unshift({
    id: m._id, name: m.name, slug: m.slug, origin_name: m.origin_name,
    thumb_url: m.thumb_url, poster_url: m.poster_url, year: m.year,
    quality: m.quality, lang: m.lang, episode_current: m.episode_current, addedAt: Date.now(),
  });
  write(FAV_KEY, list);
  return true;
}

export function removeFavorite(slug: string) {
  write(FAV_KEY, getFavorites().filter(f => f.slug !== slug));
}

export const getHistory = () => read<any>(HIS_KEY);
export function removeHistory(slug: string) {
  write(HIS_KEY, getHistory().filter((h: any) => h.slug !== slug));
}
export function clearHistory() { write(HIS_KEY, []); }

/** Lần xem gần nhất của 1 phim (để hiện "Tiếp tục tập X") */
export function lastWatched(slug: string): any | null {
  return getHistory().find((h: any) => h.slug === slug) || null;
}

function useLibraryVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const bump = () => setV(x => x + 1);
    const onStorage = (e: StorageEvent) => { if (e.key === FAV_KEY || e.key === HIS_KEY) bump(); };
    window.addEventListener(EVT, bump);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(EVT, bump); window.removeEventListener('storage', onStorage); };
  }, []);
  return v;
}

export function useIsFavorite(slug?: string) {
  useLibraryVersion();
  return slug ? isFavorite(slug) : false;
}
export function useFavorites() {
  useLibraryVersion();
  return getFavorites();
}
export function useHistory() {
  useLibraryVersion();
  return getHistory();
}
