/* ════════════════════════════════════════════════════════════════════
   Menu trượt bên trái (điện thoại) — mở bằng nút ☰ trên header.
   Đóng Menu · Đăng nhập/tài khoản · Loại phim / Quốc gia / Thể loại (xổ ra)
   · ô tính năng có nhãn "MỚI" · thẻ tải ứng dụng
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronDown, User, Users, Tv, CalendarDays, BookOpen, Library, MessagesSquare, Smartphone, Clapperboard, Languages, Mail, Trophy, Target, Layers, Star, Music2 } from 'lucide-react';
import { GENRE_LIST } from '../../lib/taxonomy';
import { onAuthChange, getUserProfile, type UserProfile } from '../../lib/auth';
import { loadAppDownloadCached, type AppDownload } from '../../lib/appConfig';

export const openSideDrawer = () => window.dispatchEvent(new Event('dp-open-drawer'));

const TYPES = [
  { label: 'Phim Bộ', to: '/type/phim-bo' }, { label: 'Phim Lẻ', to: '/type/phim-le' },
  { label: 'Hoạt Hình', to: '/type/hoat-hinh' }, { label: 'Chiếu Rạp', to: '/type/phim-chieu-rap' },
  { label: 'TV Shows', to: '/type/tv-shows' }, { label: 'Song Ngữ', to: '/type/song-ngu' },
  { label: 'Thuyết Minh', to: '/type/phim-thuyet-minh' }, { label: 'Lọc phim', to: '/loc-phim' },
];
const COUNTRIES = [
  ['Hàn Quốc', 'han-quoc'], ['Trung Quốc', 'trung-quoc'], ['Âu Mỹ', 'au-my'], ['Nhật Bản', 'nhat-ban'],
  ['Thái Lan', 'thai-lan'], ['Việt Nam', 'viet-nam'], ['Đài Loan', 'dai-loan'], ['Hồng Kông', 'hong-kong'],
  ['Ấn Độ', 'an-do'], ['Anh', 'anh'], ['Pháp', 'phap'], ['Canada', 'canada'],
];
const TILES = [
  { label: 'Xem Chung', to: '/xem-chung', icon: Users, isNew: true },
  { label: 'Xem TV', to: '/tv-truc-tuyen', icon: Tv, isNew: true },
  { label: 'Shorts', to: '/shorts', icon: Smartphone, isNew: true },
  { label: 'Chủ Đề', to: '/chu-de', icon: Target, isNew: true },
  { label: 'Trọn Bộ', to: '/tron-bo', icon: Layers },
  { label: 'Diễn Viên', to: '/dien-vien', icon: Star },
  { label: 'Music', to: '/music', icon: Music2 },
  { label: 'Lịch Chiếu', to: '/lich-chieu', icon: CalendarDays },
  { label: 'Song Ngữ', to: '/type/song-ngu', icon: Languages, isNew: true },
  { label: 'Chiếu Rạp', to: '/type/phim-chieu-rap', icon: Clapperboard },
  { label: 'Truyện Tranh', to: '/truyen-tranh', icon: BookOpen },
  { label: 'Thư Viện', to: '/thu-vien', icon: Library },
  { label: 'Chat Cộng Đồng', to: '/chat', icon: MessagesSquare },
  { label: 'Tin Nhắn', to: '/tin-nhan', icon: Mail },
  { label: 'Bảng Xếp Hạng', to: '/profile/hub', icon: Trophy },
];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/[0.07]">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center justify-between py-3.5 text-[15px] font-semibold text-slate-100">
        {title}
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="grid grid-cols-2 gap-1 pb-3 dp-fadein">{children}</div>}
    </div>
  );
}

export default function SideDrawer() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [app, setApp] = useState<AppDownload | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener('dp-open-drawer', h);
    return () => window.removeEventListener('dp-open-drawer', h);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => onAuthChange(async u => setUser(u ? await getUserProfile(u.uid).catch(() => null) : null)), []);
  useEffect(() => { if (open && !app) loadAppDownloadCached().then(setApp).catch(() => {}); }, [open, app]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [open]);

  if (!open) return null;
  const sub = 'px-2.5 py-2 rounded-lg text-[13.5px] text-slate-300 hover:text-white hover:bg-white/[0.06] truncate';
  const appUrl = app?.enabled && app.url ? app.url : '/app-tv';

  return createPortal(
    <div className="fixed inset-0 z-[10060]" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm dp-fadein" onClick={() => setOpen(false)} />
      <aside className="bh-drawer">
        <div className="flex items-center justify-between gap-2 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-3">
          <button onClick={() => setOpen(false)} className="h-10 pl-2.5 pr-4 rounded-full bg-white/[0.08] border border-white/10 text-[14px] font-semibold text-white inline-flex items-center gap-1.5">
            <ChevronLeft size={18} /> Đóng Menu
          </button>
          {user ? (
            <Link to="/profile" className="flex items-center gap-2 min-w-0">
              {user.avatar ? <img src={user.avatar} alt="" className="w-9 h-9 rounded-full object-cover" /> : <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><User size={17} /></span>}
              <span className="text-[14px] font-semibold text-white truncate max-w-[110px]">{user.username}</span>
            </Link>
          ) : (
            <Link to="/auth" className="h-10 px-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-white"><User size={17} /> Đăng nhập</Link>
          )}
        </div>

        <div className="flex-1 overflow-y-auto -mx-4 px-4 pb-6 glass-scroll">
          <Group title="Loại Phim">{TYPES.map(t => <Link key={t.to} to={t.to} className={sub}>{t.label}</Link>)}</Group>
          <Group title="Quốc Gia">{COUNTRIES.map(([n, s]) => <Link key={s} to={`/quoc-gia/${s}`} className={sub}>{n}</Link>)}</Group>
          <Group title="Thể Loại">{GENRE_LIST.map(g => <Link key={g.value} to={`/the-loai/${g.value}`} className={sub}>{g.label}</Link>)}</Group>

          <div className="grid grid-cols-2 gap-2.5 mt-4">
            {TILES.map(t => (
              <Link key={t.to} to={t.to} className="bh-dtile">
                <t.icon size={20} className="text-[var(--primary-light)]" />
                <span className="text-[13.5px] font-semibold text-white">{t.label}</span>
                {t.isNew && <span className="bh-new !static">MỚI</span>}
              </Link>
            ))}
          </div>

          <a href={appUrl} target={appUrl.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
            className="mt-4 flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 hover:bg-white/[0.08] transition-colors">
            <span className="w-11 h-11 rounded-xl dp-accent-bg flex items-center justify-center text-[var(--on-primary)] shrink-0"><Smartphone size={20} /></span>
            <span className="min-w-0">
              <span className="block text-[12px] text-slate-400">Tải ứng dụng</span>
              <span className="block text-[15px] font-extrabold text-white">Đảo Phim</span>
            </span>
          </a>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
