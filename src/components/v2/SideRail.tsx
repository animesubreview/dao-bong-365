/* ════════════════════════════════════════════════════════════════════
   Thanh icon dọc bên trái (máy tính, ≥1024px) — kiểu auraflix:
   Trang chủ · Phim Hàn · Phim Trung · Duyệt tìm · Xem TV · Xem chung ·
   Thư viện · Shorts · Music · Truyện tranh. Hiện ở mọi trang (trừ trang quản trị).
   Khi hiện, thêm class `has-rail` cho <html> để nội dung chừa lề trái.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MonitorPlay, Clapperboard, LayoutGrid, Tv, Users, Library, Music2, BookOpen, Smartphone, TreePine, PartyPopper } from 'lucide-react';
import { useXmas, SantaHat, XMAS_TOPIC_PATH } from './Xmas';
import { useNySeason, PartyHat, NY_TOPIC_PATH } from './NewYear';

type RailItem = { to: string; label: string; Icon: typeof Home; match?: (p: string) => boolean; xmas?: boolean; ny?: boolean };
const XMAS_ITEM: RailItem = { to: XMAS_TOPIC_PATH, label: 'Giáng Sinh', Icon: TreePine, xmas: true };
const NY_ITEM: RailItem = { to: NY_TOPIC_PATH, label: 'Năm Mới', Icon: PartyPopper, ny: true };

const ITEMS: RailItem[] = [
  { to: '/', label: 'Trang chủ', Icon: Home, match: (p: string) => p === '/' },
  { to: '/quoc-gia/han-quoc', label: 'Phim Hàn', Icon: MonitorPlay },
  { to: '/quoc-gia/trung-quoc', label: 'Phim Trung', Icon: Clapperboard },
  { to: '/loc-phim', label: 'Duyệt Tìm', Icon: LayoutGrid },
  { to: '/tv-truc-tuyen', label: 'Xem TV', Icon: Tv },
  { to: '/xem-chung', label: 'Xem Chung', Icon: Users },
  { to: '/thu-vien', label: 'Thư viện', Icon: Library },
  { to: '/shorts', label: 'Shorts', Icon: Smartphone },
  { to: '/music', label: 'Music', Icon: Music2 },
  { to: '/truyen-tranh', label: 'Truyện Tranh', Icon: BookOpen },
];
const HIDE = ['/daophim/admin']; // chỉ ẩn ở trang quản trị (có khung riêng) — mọi trang khác đều hiện

export default function SideRail() {
  const { pathname } = useLocation();
  const show = !HIDE.some(h => pathname.startsWith(h));
  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();
  // Mùa Noel: thêm mục "Giáng Sinh" ngay dưới Trang chủ
  const items = ny ? [ITEMS[0], NY_ITEM, ...ITEMS.slice(1)] : xmas ? [ITEMS[0], XMAS_ITEM, ...ITEMS.slice(1)] : ITEMS;
  useEffect(() => {
    document.documentElement.classList.toggle('has-rail', show);
    return () => document.documentElement.classList.remove('has-rail');
  }, [show]);
  if (!show) return null;
  return (
    <nav className={`af-rail ${xmas ? 'is-xmas' : ''} ${ny ? 'is-ny' : ''}`} aria-label="Lối tắt">
      {items.map(it => {
        const on = it.match ? it.match(pathname) : pathname.startsWith(it.to);
        return (
          <Link key={it.to} to={it.to} className={`af-rail-item ${on ? 'is-on' : ''} ${it.xmas ? 'is-xmas-item' : ''} ${it.ny ? 'is-ny-item' : ''}`} aria-current={on ? 'page' : undefined} title={it.label}>
            <span className="relative">
              {xmas && on && <SantaHat className="xmas-hat rail-hat" />}
              {ny && on && <PartyHat className="ny-hat rail-hat" />}
              <it.Icon size={20} strokeWidth={on ? 2.3 : 1.9} />
            </span>
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
