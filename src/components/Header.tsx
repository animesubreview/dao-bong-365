import { SITE_ORIGIN } from '../lib/siteOrigin';
import { useNyBellCount } from './NewYearEvent';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, History, Heart, X, Loader2, LogIn, LogOut,
  ChevronDown, UserCog,
  Bell, Users, Check, Copy, Palette, Gift, LayoutGrid,
} from 'lucide-react';
import SideDrawer, { openSideDrawer } from './v2/SideDrawer';
import MessengerButton from './social/MessengerButton';
import { openThemeStudio } from './ThemeStudio';
import { GENRE_LIST } from '../lib/taxonomy';
import { cn } from '../lib/utils';
import { movieApi } from '../services/api';
import { Movie } from '../types';
import AccountMenu from './AccountMenu';
import LanguagePicker from './LanguagePicker';
import { useLang } from '../lib/i18n';
import { XmasLights, SnowToggle, useXmas, XMAS_TOPIC_PATH } from './v2/Xmas';
import { useNySeason, NyLogo, NyGarland, NyFxToggle, NyHeaderCountdown, NY_TOPIC_PATH } from './v2/NewYear';
import { logout, onAuthChange, getUserProfile, UserProfile } from '../lib/auth';
import { createWatchRoom } from '../lib/watchRoom';
import { useCommunityConfig } from '../lib/communityRoom';
import { subscribeNotifications, countUnread, SiteNotification } from '../lib/notifications';
import { subscribeSiteSettings } from '../lib/siteSettings';
import AdBanner from './AdBanner';
import PopupAd from './PopupAd';
import { AppDownloadHeaderButton } from './AppDownloadButton';

function useSiteSettings() {
  const [settings, setSettings] = useState<Record<string, any>>({ logoType: 'text', siteName: 'ĐẢO PHIM' });
  useEffect(() => {
    const unsub = subscribeSiteSettings((data) => {
      setSettings((prev) => ({ ...prev, ...data }));
    });
    return unsub;
  }, []);
  return settings;
}

// ── Logo Đảo Phim — ảnh local duy nhất, nền trong suốt (icon + chữ + tagline) ──
const SITE_LOGO_URL = '/assets/logo-daophim.png';
// Logo Noel (đã có sẵn nón Noel, tuyết, dây đèn) — tự dùng trong mùa Noel (1/12 → 10/1)
export const NOEL_LOGO_PNG = '/assets/logo-daophim-noel.png';
export const NOEL_LOGO_WEBP = '/assets/logo-daophim-noel.webp';

function Logo({ settings }: { settings: any }) {
  const name: string = settings.siteName || 'ĐẢO PHIM';
  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();

  if (ny) return <NyLogo alt={name} className="h-8 min-[380px]:h-10 md:h-12" />;
  if (xmas) {
    return (
      <picture className="relative flex items-center">
        <source srcSet={NOEL_LOGO_WEBP} type="image/webp" />
        <img src={NOEL_LOGO_PNG} alt={name} width={788} height={220} decoding="async"
          className="h-10 md:h-12 w-auto object-contain shrink-0" />
      </picture>
    );
  }
  return (
    <div className="relative flex items-center">
      <img
        src={SITE_LOGO_URL}
        alt={name}
        className="h-9 w-auto object-contain shrink-0"
      />
    </div>
  );
}

export const GENRES = ['Hành Động','Lịch Sử','Viễn Tưởng','Bí Ẩn','Thể Thao','Gia Đình','Hình Sự','Thần Thoại','Cổ Trang','Kinh Dị','Tình Cảm','Phiêu Lưu','Học Đường','Võ Thuật','Chính Kịch','Chiến Tranh','Tâm Lý','Âm Nhạc','Hài Hước'];
export const COUNTRIES = [
  { name: 'Hàn Quốc', slug: 'han-quoc' },
  { name: 'Trung Quốc', slug: 'trung-quoc' },
  { name: 'Âu Mỹ', slug: 'au-my' },
  { name: 'Nhật Bản', slug: 'nhat-ban' },
  { name: 'Thái Lan', slug: 'thai-lan' },
  { name: 'Việt Nam', slug: 'viet-nam' },
  { name: 'Đài Loan', slug: 'dai-loan' },
  { name: 'Hồng Kông', slug: 'hong-kong' },
];

export default function Header() {
  const { season: xmasSeason } = useXmas();
  const { season: nySeason } = useNySeason();
  const [session, setSession] = useState<UserProfile | null>(null);
  const communityCfg = useCommunityConfig();
  const communityCfgRef = React.useRef(communityCfg);
  communityCfgRef.current = communityCfg;
  const sessionRef = React.useRef<UserProfile | null>(null);
  sessionRef.current = session;
  const [showUserMenu, setShowUserMenu] = useState(false);
  // Watch Room quick-create modal
  const [showWatchRoomModal, setShowWatchRoomModal] = useState(false);
  const [watchRoomMax, setWatchRoomMax] = useState<number>(2);
  const [watchRoomMaxInput, setWatchRoomMaxInput] = useState('2');
  const [creatingRoom, setCreatingRoom] = useState(false);
  // ── Nạp thẻ menu ──
  const [createdRoomId, setCreatedRoomId] = useState<string | null>(null);
  const [roomLinkCopied, setRoomLinkCopied] = useState(false);
  // Movie search inside modal
  const [modalSearch, setModalSearch] = useState('');
  const [modalMovies, setModalMovies] = useState<Movie[]>([]);
  const [modalSearching, setModalSearching] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [modalStep, setModalStep] = useState<'search' | 'confirm' | 'done'>('search');
  // ── Dropdown "Thể Loại / Quốc Gia / Thêm" trên nav desktop ──
  const [openNavMenu, setOpenNavMenu] = useState<'genre' | 'country' | 'more' | null>(null);
  const { t } = useLang();
  const navMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (navMenuRef.current && !navMenuRef.current.contains(e.target as Node)) setOpenNavMenu(null);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const settings = useSiteSettings();

  // ── Banner mỏng dính trên cùng, phía trên thanh header (mọi trang) ──
  // Đo chiều cao thực tế của cả khối [banner + header] để chừa đúng khoảng
  // trống cho nội dung trang bên dưới, không bị banner đè lên.
  const headerWrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = headerWrapRef.current;
    if (!el) return;
    const setVar = () => {
      document.documentElement.style.setProperty('--app-header-h', `${el.offsetHeight}px`);
    };
    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Chuông thông báo: đếm số chưa đọc, cập nhật realtime + khi đổi trang ──
  const [allNotifs, setAllNotifs] = useState<SiteNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const unsub = subscribeNotifications(setAllNotifs);
    return unsub;
  }, []);

  const nyBell = useNyBellCount(); // +1 khi trúng thưởng sự kiện năm mới mà chưa xem
  useEffect(() => {
    setUnreadCount(countUnread(allNotifs) + nyBell);
  }, [allNotifs, location.pathname, nyBell]);

  useEffect(() => {
    const u = onAuthChange(async user => {
      if (user) { const p = await getUserProfile(user.uid); setSession(p); } else setSession(null);
    });
    return () => u();
  }, []);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Header scroll effect
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Modal movie search debounce
  useEffect(() => {
    if (!showWatchRoomModal) return;
    if (modalSearch.trim().length < 2) { setModalMovies([]); return; }
    const t = setTimeout(async () => {
      setModalSearching(true);
      try {
        const r = await movieApi.searchMovies(modalSearch, 1, 12);
        setModalMovies(r.items);
      } catch {} finally { setModalSearching(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [modalSearch, showWatchRoomModal]);

  const openWatchRoomModal = () => {
    setShowWatchRoomModal(true);
    setCreatedRoomId(null);
    setRoomLinkCopied(false);
    setModalSearch('');
    setModalMovies([]);
    setSelectedMovie(null);
    setModalStep('search');
    setWatchRoomMax(2);
    setWatchRoomMaxInput('2');
  };

  // Cho phép các trang khác (vd. trang Tài khoản) mở modal Xem Chung qua custom event
  useEffect(() => {
    const handler = () => openWatchRoomModal();
    window.addEventListener('open-watch-room-modal', handler);
    return () => window.removeEventListener('open-watch-room-modal', handler);
  }, []);

  return (
    <>
      {/* ── Wrapper fixed chung: banner QC trên cùng (nếu có) + thanh header ── */}
      <div ref={headerWrapRef} className="fixed top-0 left-0 right-0 z-50">
        <AdBanner position="header" />
        <AdBanner position="top" inHeader />
        <PopupAd />
        {/* ── HEADER BAR (v2): trong suốt trên banner, kính mờ khi cuộn ── */}
        <header id="main-header" className={cn('v2-header relative', (scrolled || !(location.pathname === '/' || location.pathname.startsWith('/phim/'))) && 'is-solid')}>
        <div className="v2-container h-[64px] md:h-[72px] flex items-center gap-2 md:gap-3">

          <Link to="/" className="shrink-0 transition-transform hover:scale-[1.03] active:scale-95" aria-label="Trang chủ"><Logo settings={settings} /></Link>

          <div className="flex-1" />

          {/* Menu chính (PC) */}
          <nav ref={navMenuRef} className="hidden lg:flex items-center gap-0.5 xl:gap-1 ml-2 xl:ml-4 shrink-0" aria-label="Menu chính">
            {nySeason && (
              <Link to={NY_TOPIC_PATH} aria-current={location.pathname.startsWith(NY_TOPIC_PATH) ? 'page' : undefined}
                className={cn('v2-nav-link v2-nav-ny relative', location.pathname.startsWith(NY_TOPIC_PATH) && 'is-on')}>
                <span aria-hidden>🎆</span> Năm Mới
              </Link>
            )}
            {xmasSeason && (
              <Link to={XMAS_TOPIC_PATH} aria-current={location.pathname.startsWith(XMAS_TOPIC_PATH) ? 'page' : undefined}
                className={cn('v2-nav-link v2-nav-xmas relative', location.pathname.startsWith(XMAS_TOPIC_PATH) && 'is-on')}>
                <span aria-hidden>🎄</span> Giáng Sinh
              </Link>
            )}
            {[
              { to: '/type/phim-le', label: 'Phim Lẻ' },
              { to: '/type/phim-bo', label: 'Phim Bộ' },
              { to: '/type/tv-shows', label: 'TV Shows', xl: true },
              { to: '/type/song-ngu', label: 'Song Ngữ', isNew: true, xxl: true },
            ].map((l: { to: string; label: string; wide?: boolean; xl?: boolean; xxl?: boolean; isNew?: boolean }) => {
              const on = location.pathname.startsWith(l.to);
              return (
                <Link key={l.to} to={l.to} aria-current={on ? 'page' : undefined}
                  className={cn('v2-nav-link relative', on && 'is-on', l.wide && 'hidden min-[1760px]:inline-flex', l.xxl && (nySeason || xmasSeason ? 'hidden min-[1760px]:inline-flex' : 'hidden min-[1600px]:inline-flex'), l.xl && 'hidden xl:inline-flex')}>
                  {l.label}
                  {l.isNew && <span className="bh-new bh-new-nav">MỚI</span>}
                </Link>
              );
            })}

            {/* Thể loại ▾ */}
            <div className="relative">
              <button onClick={() => setOpenNavMenu(v => v === 'genre' ? null : 'genre')} aria-expanded={openNavMenu === 'genre'}
                className={cn('v2-nav-link gap-1', openNavMenu === 'genre' && 'is-on')}>
                Thể Loại <ChevronDown size={15} className={cn('transition-transform', openNavMenu === 'genre' && 'rotate-180')} />
              </button>
              {openNavMenu === 'genre' && (
                <div className="v2-mega dp-pop !w-[520px]">
                  <div className="grid grid-cols-4 gap-x-1">
                    {GENRE_LIST.map(g => (
                      <Link key={g.value} to={`/the-loai/${g.value}`} onClick={() => setOpenNavMenu(null)} className="v2-mega-link truncate">{g.label}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quốc gia ▾ */}
            <div className="relative hidden min-[1440px]:block">
              <button onClick={() => setOpenNavMenu(v => v === 'country' ? null : 'country')} aria-expanded={openNavMenu === 'country'}
                className={cn('v2-nav-link gap-1', openNavMenu === 'country' && 'is-on')}>
                Quốc Gia <ChevronDown size={15} className={cn('transition-transform', openNavMenu === 'country' && 'rotate-180')} />
              </button>
              {openNavMenu === 'country' && (
                <div className="v2-mega dp-pop !w-[340px]">
                  <div className="grid grid-cols-2 gap-x-1">
                    {COUNTRIES.map(c => (
                      <Link key={c.slug} to={`/quoc-gia/${c.slug}`} onClick={() => setOpenNavMenu(null)} className="v2-mega-link">{c.name}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Menu "Thêm": thể loại, quốc gia, tính năng */}
            <div className="relative">
              <button onClick={() => setOpenNavMenu(v => v === 'more' ? null : 'more')} aria-label="Xem thêm" aria-expanded={openNavMenu === 'more'}
                className={cn('v2-nav-link gap-1', openNavMenu === 'more' && 'is-on')}>
                Thêm <ChevronDown size={15} className={cn('transition-transform', openNavMenu === 'more' && 'rotate-180')} />
              </button>
              {openNavMenu === 'more' && (
                <div className="v2-mega dp-pop">
                  <div className="grid grid-cols-[1.1fr_1.6fr_1fr] gap-6">
                    <div>
                      <p className="v2-mega-h">Tính năng</p>
                      <div className="flex flex-col">
                        {[
                          { to: '/type/phim-chieu-rap', label: t('cinema'), e: '🍿' },
                          { to: '/tv-truc-tuyen', label: t('tv'), e: '📡' },
                          { to: '/type/song-ngu', label: t('bilingual'), e: '🌐' },
                          { to: '/chu-de', label: 'Chủ đề', e: '🎯' },
                          { to: '/tron-bo', label: 'Trọn bộ', e: '🧩' },
                          { to: '/dien-vien', label: 'Diễn viên', e: '⭐' },
                          { to: '/shorts', label: 'Shorts trailer', e: '📱' },
                          { to: '/music', label: 'Music', e: '🎵' },
                          { to: '/lich-chieu', label: 'Lịch chiếu', e: '🗓️' },
                          { to: '/thu-vien', label: 'Thư viện của tôi', e: '📚' },
                          { to: '/chat', label: 'Chat cộng đồng', e: '💬' },
                          { to: '/tin-nhan', label: 'Tin nhắn', e: '✉️' },
                          { to: '/ban-be', label: 'Bạn bè', e: '🫂' },
                          { to: '/truyen-tranh', label: 'Truyện tranh', e: '📖' },
                          { to: '/giao-dien', label: 'Giao diện', e: '🎨' },
                        ].map(l => (
                          <Link key={l.to} to={l.to} onClick={() => setOpenNavMenu(null)} className="v2-mega-link"><span aria-hidden>{l.e}</span>{l.label}</Link>
                        ))}
                        <button onClick={() => { setOpenNavMenu(null); openWatchRoomModal(); }} className="v2-mega-link text-left"><span aria-hidden>👥</span>Tạo phòng xem chung</button>
                      </div>
                    </div>
                    <div>
                      <p className="v2-mega-h">{t('genres')}</p>
                      <div className="grid grid-cols-3 gap-x-1">
                        {GENRE_LIST.map(g => (
                          <Link key={g.value} to={`/the-loai/${g.value}`} onClick={() => setOpenNavMenu(null)} className="v2-mega-link truncate">{g.label}</Link>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="v2-mega-h">{t('countries')}</p>
                      <div className="flex flex-col">
                        {COUNTRIES.map(c => (
                          <Link key={c.slug} to={`/quoc-gia/${c.slug}`} onClick={() => setOpenNavMenu(null)} className="v2-mega-link">{c.name}</Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Ô tìm kiếm (PC) */}
          <button onClick={() => window.dispatchEvent(new Event('open-command-palette'))} className="af-hsearch hidden lg:flex" aria-label="Tìm kiếm phim, diễn viên">
            <Search size={17} className="shrink-0 text-slate-400" />
            <span className="truncate">Tìm kiếm phim, diễn viên</span>
          </button>

          <div className="flex items-center gap-1 md:gap-1.5">
            <span className="hidden md:contents"><AppDownloadHeaderButton /></span>
            <span className="hidden 2xl:contents"><LanguagePicker /></span>

            {/* Mùa lễ có thêm mục trên menu → nút này lùi tới màn hình ≥1760px cho khỏi tràn header */}
            <button onClick={openThemeStudio} className={cn('v2-hbtn hidden', nySeason || xmasSeason ? 'min-[1760px]:flex' : '2xl:flex')} aria-label="Tuỳ chỉnh giao diện" title="Tuỳ chỉnh giao diện">
              <Palette size={19} />
            </button>

            {/* Quà mỗi ngày (điểm danh) */}
            <Link to="/profile/hub?tab=cultivate" className="bh-gift" aria-label="Quà mỗi ngày" title="Quà mỗi ngày · Điểm danh">
              <Gift size={18} />
            </Link>

            {nySeason && <NyHeaderCountdown className="hidden min-[1920px]:inline-flex" />}
            <SnowToggle className="!w-9 !h-9 md:!w-10 md:!h-10" />
            <NyFxToggle className="!w-9 !h-9 md:!w-10 md:!h-10" />

            <span className="v2-hbtn-wrap hidden md:contents"><MessengerButton /></span>

            <Link to="/notifications" className="v2-hbtn relative !w-9 !h-9 md:!w-10 md:!h-10" aria-label="Thông báo" title="Thông báo">
              <Bell size={19} />
              {unreadCount > 0 && <span className="v2-hbadge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </Link>

            <button onClick={() => window.dispatchEvent(new Event('open-command-palette'))} className="v2-hbtn lg:hidden !w-9 !h-9" aria-label="Tìm kiếm phim" title="Tìm kiếm">
              <Search size={20} />
            </button>

            {session ? (
              <div className="shrink-0 hidden md:block ml-1">
                <AccountMenu username={session.username} email={session.email} avatar={session.avatar} onLogout={logout} />
              </div>
            ) : (
              <Link to="/auth" className="af-login hidden md:inline-flex ml-1">
                <LogIn size={15} /> Đăng nhập
              </Link>
            )}

            {/* Nút lưới mở menu (điện thoại + máy tính bảng) */}
            <button onClick={openSideDrawer} className="v2-hbtn lg:hidden !w-9 !h-9 -mr-1" aria-label="Mở menu" title="Menu">
              <LayoutGrid size={20} />
            </button>
          </div>
        </div>
        {xmasSeason && <XmasLights className="absolute left-0 right-0 top-full" />}
        {nySeason && <NyGarland className="absolute left-0 right-0 top-full" />}
      </header>
      </div>

      <SideDrawer />

      {/* ── WATCH ROOM MODAL ── */}
      {showWatchRoomModal && (
        <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center sm:px-4" onClick={() => setShowWatchRoomModal(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
          <div
            className="relative w-full sm:max-w-lg bg-gradient-to-b from-[#161616] to-[#0c0c0c] border border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-black/70 flex flex-col overflow-hidden"
            style={{ maxHeight: '88vh' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Đầu khung: tiêu đề + 3 bước */}
            <div className="px-5 pt-5 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shrink-0 shadow-lg shadow-green-500/30">
                  <Users size={19} className="text-slate-950" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-black text-base leading-tight">Tạo phòng xem chung</h3>
                  <p className="text-slate-400 text-xs truncate">
                    {modalStep === 'search' && 'Chọn bộ phim muốn xem cùng bạn bè'}
                    {modalStep === 'confirm' && selectedMovie?.name}
                    {modalStep === 'done' && 'Phòng đã sẵn sàng 🎉'}
                  </p>
                </div>
                <button onClick={() => setShowWatchRoomModal(false)} aria-label="Đóng"
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors shrink-0">
                  <X size={16} />
                </button>
              </div>
              <div className="flex items-center gap-1.5 mt-4">
                {(['search', 'confirm', 'done'] as const).map((st, i) => {
                  const cur = ['search', 'confirm', 'done'].indexOf(modalStep);
                  return <span key={st} className={cn('h-1 flex-1 rounded-full transition-all duration-300', i <= cur ? 'bg-green-500' : 'bg-white/10')} />;
                })}
              </div>
            </div>

            {/* Bước 1: chọn phim */}
            {modalStep === 'search' && (
              <div className="flex flex-col flex-1 overflow-hidden">
                <div className="px-5 pb-3 shrink-0">
                  <div className="relative">
                    <input
                      autoFocus
                      type="text"
                      placeholder="Tìm tên phim..."
                      value={modalSearch}
                      onChange={e => setModalSearch(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-green-500/60 focus:bg-white/[0.07] transition-colors"
                    />
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                      {modalSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 pb-5 glass-scroll" style={{ minHeight: 180 }}>
                  {modalSearch.trim().length < 2 ? (
                    <div className="text-center py-10">
                      <div className="text-4xl mb-2">🎬</div>
                      <p className="text-slate-400 text-sm font-semibold">Gõ ít nhất 2 chữ để tìm phim</p>
                      <p className="text-slate-600 text-xs mt-1">Bạn sẽ chọn tập sau khi vào phòng</p>
                    </div>
                  ) : modalMovies.length === 0 && !modalSearching ? (
                    <p className="text-center text-slate-500 text-sm py-10">Không tìm thấy phim nào</p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {modalMovies.map(movie => (
                        <button
                          key={movie._id}
                          onClick={() => { setSelectedMovie(movie); setModalStep('confirm'); }}
                          className="group text-left rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-green-500/60 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-green-500/10 transition-all duration-200"
                        >
                          <div className="relative w-full bg-slate-800" style={{ aspectRatio: '2/3' }}>
                            <img
                              src={movieApi.getImageUrl(movie.thumb_url)}
                              alt={movie.name}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                            {movie.year ? <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold bg-black/60 text-white px-1.5 py-0.5 rounded">{movie.year}</span> : null}
                          </div>
                          <p className="text-white text-[10px] font-bold line-clamp-2 leading-tight p-1.5">{movie.name}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bước 2: cài đặt phòng */}
            {modalStep === 'confirm' && selectedMovie && (
              <div className="flex flex-col overflow-y-auto px-5 pb-5 gap-4 glass-scroll">
                <div className="flex gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="w-14 rounded-lg overflow-hidden shrink-0 bg-slate-800" style={{ aspectRatio: '2/3' }}>
                    <img src={movieApi.getImageUrl(selectedMovie.thumb_url)} alt={selectedMovie.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <p className="text-white text-sm font-bold line-clamp-2 leading-snug">{selectedMovie.name}</p>
                    <p className="text-slate-500 text-xs mt-0.5 truncate">{selectedMovie.origin_name} · {selectedMovie.year}</p>
                    <button onClick={() => { setModalStep('search'); setSelectedMovie(null); }}
                      className="mt-1.5 text-[11px] text-green-400 hover:text-green-300 font-semibold text-left">
                      ← Đổi phim khác
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-2">Số người tối đa</p>
                  <div className="flex flex-wrap gap-2">
                    {[2, 3, 4, 5, 6, 8, 10, 20, ...(communityCfg.roomUnlimited ? [0] : [])].map(n => (
                      <button key={n}
                        onClick={() => { setWatchRoomMax(n); setWatchRoomMaxInput(String(n)); }}
                        className={cn('min-w-[44px] h-10 px-3 rounded-xl text-sm font-black border transition-all active:scale-95',
                          watchRoomMax === n
                            ? 'bg-green-500 border-green-400 text-slate-950 shadow-lg shadow-green-500/25'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30')}>
                        {n === 0 ? '∞' : n}
                      </button>
                    ))}
                  </div>
                  <p className="text-slate-600 text-[11px] mt-2">Có chat trực tiếp và mic trò chuyện trong phòng. Phòng tự đóng sau 2 giờ.</p>
                </div>

                {!session && (
                  <div className="px-3 py-2.5 bg-yellow-500/10 border border-yellow-500/25 rounded-xl">
                    <p className="text-yellow-300 text-xs font-medium">⚠️ Bạn cần đăng nhập để tạo phòng.</p>
                  </div>
                )}

                <button
                  disabled={!session || creatingRoom}
                  onClick={async () => {
                    if (!session || !selectedMovie) return;
                    setCreatingRoom(true);
                    try {
                      const roomId = await createWatchRoom({
                        movieSlug: selectedMovie.slug,
                        movieName: selectedMovie.name,
                        movieThumb: selectedMovie.thumb_url || '',
                        episodeSlug: '',
                        episodeName: '',
                        embedUrl: '',
                        m3u8Url: '',
                        serverName: '',
                        hostUid: session.uid,
                        hostName: session.username,
                        hostAvatar: session.avatar,
                        maxMembers: watchRoomMax,
                      });
                      setCreatedRoomId(roomId);
                      setModalStep('done');
                    } catch (e: any) {
                      alert(e?.message || 'Không tạo được phòng, thử lại sau.');
                    } finally { setCreatingRoom(false); }
                  }}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 text-slate-950 font-black text-sm hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-500/25"
                >
                  {creatingRoom ? <Loader2 size={17} className="animate-spin" /> : <Users size={17} />}
                  {creatingRoom ? 'Đang tạo phòng...' : `Tạo phòng · ${watchRoomMax === 0 ? 'không giới hạn' : watchRoomMax + ' người'}`}
                </button>
              </div>
            )}

            {/* Bước 3: xong */}
            {modalStep === 'done' && createdRoomId && (
              <div className="px-5 pb-5 flex flex-col gap-4">
                <div className="text-center">
                  <div className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center mx-auto mb-2">
                    <Check size={26} className="text-green-400" />
                  </div>
                  <h3 className="text-white font-bold text-base">Phòng đã được tạo!</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Gửi link cho bạn bè · {watchRoomMax === 0 ? 'không giới hạn người' : `tối đa ${watchRoomMax} người`}</p>
                </div>

                <div className="rounded-2xl bg-white/5 border border-green-500/25 p-2.5 flex items-center gap-2">
                  <p className="flex-1 min-w-0 text-green-300 text-xs font-mono truncate pl-1">
                    {SITE_ORIGIN}/watch-room/{createdRoomId}
                  </p>
                  <button onClick={() => {
                    navigator.clipboard?.writeText(`${SITE_ORIGIN}/watch-room/${createdRoomId}`).catch(() => {});
                    setRoomLinkCopied(true);
                    setTimeout(() => setRoomLinkCopied(false), 2000);
                  }}
                    className={cn('shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold transition-all',
                      roomLinkCopied ? 'bg-green-500 text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/15')}>
                    {roomLinkCopied ? <Check size={13} /> : <Copy size={13} />}
                    {roomLinkCopied ? 'Đã copy' : 'Copy'}
                  </button>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setShowWatchRoomModal(false)}
                    className="flex-1 h-11 rounded-2xl bg-white/5 border border-white/10 text-slate-300 font-bold text-sm hover:bg-white/10 transition-colors">
                    Đóng
                  </button>
                  <button onClick={() => { navigate(`/watch-room/${createdRoomId}`); setShowWatchRoomModal(false); }}
                    className="flex-[1.4] h-11 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 text-slate-950 font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/25">
                    <Users size={15} /> Vào phòng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
