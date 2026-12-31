import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import { AppTvPage } from './components/AppDownloadButton';
import MobileBottomNav from './components/MobileBottomNav';
import SideRail from './components/v2/SideRail';
import LiveNotice from './components/LiveNotice';
import NewYearEvent, { NyRewardNotice } from './components/NewYearEvent';
import NotificationDisplay from './components/NotificationDisplay';
import Home from './pages/Home';
// Trang chi tiết & xem phim nạp lười: hls.js + trình phát (~600KB) không còn nằm trong gói khởi động
const MovieDetail = lazy(() => import('./pages/MovieDetail'));
const Watch = lazy(() => import('./pages/Watch'));
const Messages = lazy(() => import('./pages/Messages'));
const Friends = lazy(() => import('./pages/Friends'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const Discover = lazy(() => import('./pages/Discover'));
const Appearance = lazy(() => import('./pages/Appearance'));
const Library = lazy(() => import('./pages/Library'));
const PlayerStudio = lazy(() => import('./pages/PlayerStudio'));
const Search = lazy(() => import('./pages/Search'));
const History = lazy(() => import('./pages/History'));
const Favorites = lazy(() => import('./pages/Favorites'));
const MovieList = lazy(() => import('./pages/MovieList'));
const Admin = lazy(() => import('./pages/Admin'));
const WatchManual = lazy(() => import('./pages/WatchManual'));
const ManualMovieDetail = lazy(() => import('./pages/ManualMovieDetail'));
const Auth = lazy(() => import('./pages/Auth'));
const Profile = lazy(() => import('./pages/Profile'));
const Account = lazy(() => import('./pages/Account'));
const ProfileHub = lazy(() => import('./pages/ProfileHub'));
const SchedulePage = lazy(() => import('./pages/Schedule'));
const WatchRoomPage = lazy(() => import('./pages/WatchRoom'));
const XemChung = lazy(() => import('./pages/XemChung'));
const TruyenTranh = lazy(() => import('./pages/TruyenTranh'));
const ChatPage = lazy(() => import('./pages/Chat'));
const NapThe = lazy(() => import('./pages/NapThe'));
const MuaVip = lazy(() => import('./pages/MuaVip'));
const Notifications = lazy(() => import('./pages/Notifications'));
const LiveStreamPage = lazy(() => import('./pages/LiveStream'));
const TVTrucTuyen = lazy(() => import('./pages/TVTrucTuyen'));
const NotFound = lazy(() => import('./pages/NotFound'));
const HtmlSitemap = lazy(() => import('./pages/HtmlSitemap'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const TopicsIndex = lazy(() => import('./pages/Topics').then(m => ({ default: m.TopicsIndex })));
const TopicPage = lazy(() => import('./pages/Topics').then(m => ({ default: m.TopicPage })));
const TronBoIndex = lazy(() => import('./pages/TronBo').then(m => ({ default: m.TronBoIndex })));
const TronBoPage = lazy(() => import('./pages/TronBo').then(m => ({ default: m.TronBoPage })));
const ActorsIndex = lazy(() => import('./pages/Actors').then(m => ({ default: m.ActorsIndex })));
const ActorPage = lazy(() => import('./pages/Actors').then(m => ({ default: m.ActorPage })));
const Shorts = lazy(() => import('./pages/Shorts'));
const Music = lazy(() => import('./pages/Music'));
const MovieAssistant = lazy(() => import('./components/v2/MovieAssistant'));
import MaintenancePage from './components/MaintenancePage';
import { PageBoundary, SafeZone } from './components/ErrorBoundary';
import GeoBlockPage from './components/GeoBlockPage';
import TVOptimizer from './components/TVOptimizer';
import { subscribeMaintenanceConfig, MaintenanceConfig, DEFAULT_MAINTENANCE } from './lib/maintenance';
import { getGeoResult, getGeoblockEnabled, GeoResult } from './lib/geoblock';
import ClickAd from './components/ClickAd';
import Popunder from './components/Popunder';
import VipGiftNotice from './components/VipGiftNotice';
import AdBanner from './components/AdBanner';
import { startPresence } from './lib/presence';
const ChatTong = lazy(() => import('./components/ChatTong'));
import ThemeStudioDrawer from './components/ThemeStudio';
import CommandPalette from './components/CommandPalette';
import SocialHub from './components/social/SocialHub';
import AppUtilities, { RouteFallback } from './components/AppUtilities';
import { startThemeSync } from './lib/themeSync';
import { startAccentRandom } from './lib/accentRandom';
import QuickView from './components/v2/QuickView';
import { Toaster } from './components/v2/kit';
import { Snowfall } from './components/v2/Xmas';
import { NewYearFx } from './components/v2/NewYear';

// Màn hình chờ giờ là HTML/CSS tĩnh trong index.html (#dp-splash) → hiện ngay từ byte đầu tiên,
// tự biến mất khi React vẽ xong. Không còn bắt người xem chờ cố định 2,95 giây như trước.
function hideSplash() {
  const el = document.getElementById('dp-splash');
  if (!el) return;
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 400);
}

const GEO_FLAG = 'dp_geo_enabled';
const GEO_RESULT = 'dp_geo_result';

export default function App() {
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>(DEFAULT_MAINTENANCE);
  const [maintenanceLoaded, setMaintenanceLoaded] = useState(false);
  // ── Geo-blocking ──────────────────────────────────────────────────────
  // Nhớ kết quả lần trước: nếu admin đang TẮT chặn IP (hoặc IP đã được xác nhận VN trong phiên này)
  // thì vào web ngay, kiểm tra lại ở nền — không bắt người xem chờ 1 lượt gọi Supabase mỗi lần mở web.
  const [geoResult, setGeoResult] = useState<GeoResult>(() => {
    try {
      if (localStorage.getItem(GEO_FLAG) === '0') return 'vn';
      const r = sessionStorage.getItem(GEO_RESULT);
      if (r === 'vn' || r === 'error') return r as GeoResult;
    } catch {}
    return 'loading';
  });
  const [geoblockEnabled, setGeoblockEnabled] = useState<boolean | null>(null);
  void geoblockEnabled;

  useEffect(() => {
    getGeoblockEnabled().then(enabled => {
      setGeoblockEnabled(enabled);
      try { localStorage.setItem(GEO_FLAG, enabled ? '1' : '0'); } catch {}
      if (enabled) {
        getGeoResult().then(r => { setGeoResult(r); try { sessionStorage.setItem(GEO_RESULT, r); } catch {} });
      } else {
        setGeoResult('vn');
      }
    });
  }, []);

  // Chốt chặn cuối: sau 15 giây vẫn chưa có kết quả (mạng/Supabase treo) thì cho vào web luôn.
  useEffect(() => {
    const t = setTimeout(() => setGeoResult(prev => (prev === 'loading' ? 'error' : prev)), 15000);
    return () => clearTimeout(t);
  }, []);

  // Đồng bộ giao diện theo tài khoản + giao diện mặc định do admin chọn
  useEffect(() => startThemeSync(), []);
  // Màu chữ nhấn của tiêu đề mục: ngẫu nhiên mỗi tiêu đề
  useEffect(() => startAccentRandom(), []);

  // Ẩn splash khi đã có thứ để hiển thị
  useEffect(() => { if (geoResult !== 'loading') hideSplash(); }, [geoResult]);

  // Theo doi presence realtime
  useEffect(() => {
    const stop = startPresence();
    return stop;
  }, []);

  // Vẫn đang kiểm tra IP → giữ nguyên splash tĩnh của index.html
  if (geoResult === 'loading') return null;

  // IP nước ngoài → chặn hoàn toàn
  // geoResult === 'error' → cho qua, tránh chặn nhầm khi API lỗi
  if (geoResult === 'foreign') {
    return <GeoBlockPage />;
  }

  return (
    <Router>
      <AppInner maintenance={maintenance} maintenanceLoaded={maintenanceLoaded} />
    </Router>
  );
}

function AppInner({ maintenance, maintenanceLoaded }: { maintenance: MaintenanceConfig; maintenanceLoaded: boolean }) {
  const location = useLocation();
  const isAdminPage = location.pathname === '/daophim/admin' || location.pathname.startsWith('/daophim/admin/');
  const isMessenger = location.pathname.startsWith('/tin-nhan');
  const pageRef = React.useRef<HTMLDivElement>(null);
  const firstPaint = React.useRef(true);

  // Chuyển trang mượt: nội dung mới hiện dần + trượt nhẹ lên (không remount, không áp cho trang xem phim/chat)
  useEffect(() => {
    if (firstPaint.current) { firstPaint.current = false; return; }
    const el = pageRef.current;
    if (!el || !el.animate || isMessenger || location.pathname.startsWith('/watch')) return;
    if (document.documentElement.classList.contains('dp-reduce-motion')) return;
    el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }, [location.pathname]);

  // Hiển thị trang bảo trì nếu đang bật và không phải trang admin
  if (maintenanceLoaded && maintenance.enabled && !isAdminPage) {
    return <MaintenancePage config={maintenance} />;
  }

  // Trang Admin có khung riêng (sidebar/topbar/bottom-nav riêng) — không hiển thị
  // Header/Footer/MobileBottomNav/quảng cáo của website chính đè lên nữa.
  if (isAdminPage) {
    return (
      <PageBoundary resetKey={location.pathname}>
      <Suspense fallback={<RouteFallback />}>
<Routes>
        <Route path="/daophim/admin/*" element={<Admin />} />
      </Routes>
</Suspense>
      </PageBoundary>
    );
  }

  return (
      <div className="min-h-screen bg-slate-950 flex flex-col">
        <SafeZone name="ClickAd"><ClickAd /></SafeZone>
        <SafeZone name="Popunder"><Popunder /></SafeZone>
        <SafeZone name="TVOptimizer"><TVOptimizer /></SafeZone>
        <SafeZone name="Header" resetKey={location.pathname}><Header /></SafeZone>
        <SafeZone name="SideRail" resetKey={location.pathname}><SideRail /></SafeZone>
        <SafeZone name="NotificationDisplay"><NotificationDisplay /></SafeZone>
        <div ref={pageRef} className="dp-page flex-1 pb-20 md:pb-0" style={{ paddingTop: 'var(--app-header-h, 4rem)' }}>
          <PageBoundary resetKey={location.pathname}>
          <Suspense fallback={<RouteFallback />}>
<Routes>
            <Route path="/" element={<Home />} />
            <Route path="/phim/:slug" element={<MovieDetail />} />
            <Route path="/watch/:slug/:episodeSlug" element={<Watch />} />
            <Route path="/search" element={<Search />} />
            <Route path="/history" element={<History />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/type/:type" element={<MovieList />} />
            <Route path="/daophim/admin/*" element={<Admin />} />
            <Route path="/daophim/player-studio" element={<PlayerStudio />} />
            <Route path="/watch-manual/:id" element={<WatchManual />} />
            <Route path="/watch-manual/:id/:ep" element={<WatchManual />} />
            <Route path="/manual/:id" element={<ManualMovieDetail />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Account />} />
            <Route path="/profile/edit" element={<Profile />} />
            <Route path="/profile/hub" element={<ProfileHub />} />
            <Route path="/cinema" element={<SchedulePage />} />
            <Route path="/lich-chieu" element={<SchedulePage />} />
            <Route path="/xem-chung" element={<XemChung />} />
            <Route path="/watch-room/:roomId" element={<WatchRoomPage />} />
            <Route path="/truyen-tranh" element={<TruyenTranh />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/nap-tien" element={<NapThe />} />
            <Route path="/mua-vip" element={<MuaVip />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/truc-tiep" element={<LiveStreamPage />} />
            <Route path="/tv-truc-tuyen" element={<TVTrucTuyen />} />
            <Route path="/site-map" element={<HtmlSitemap />} />
            <Route path="/info/:type" element={<InfoPage />} />
            <Route path="/app-tv" element={<AppTvPage />} />
            <Route path="/tin-nhan" element={<Messages />} />
            <Route path="/tin-nhan/:uid" element={<Messages />} />
            <Route path="/ban-be" element={<Friends />} />
            <Route path="/u/:uid" element={<UserProfile />} />
            <Route path="/loc-phim" element={<Discover />} />
            <Route path="/the-loai/:genre" element={<Discover />} />
            <Route path="/quoc-gia/:country" element={<Discover />} />
            <Route path="/giao-dien" element={<Appearance />} />
            <Route path="/thu-vien" element={<Library />} />
            <Route path="/chu-de" element={<TopicsIndex />} />
            <Route path="/topics" element={<TopicsIndex />} />
            <Route path="/chu-de/:slug" element={<TopicPage />} />
            <Route path="/tron-bo" element={<TronBoIndex />} />
            <Route path="/tron-bo/:slug" element={<TronBoPage />} />
            <Route path="/dien-vien" element={<ActorsIndex />} />
            <Route path="/dien-vien/:slug" element={<ActorPage />} />
            <Route path="/shorts" element={<Shorts />} />
            <Route path="/music" element={<Music />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
</Suspense>
          </PageBoundary>
        </div>
        {!isMessenger && !location.pathname.startsWith('/shorts') && <SafeZone name="Footer"><Footer /></SafeZone>}
        <SafeZone name="MobileBottomNav" resetKey={location.pathname}><MobileBottomNav /></SafeZone>
        <SafeZone name="LiveNotice"><LiveNotice /></SafeZone>
        <SafeZone name="NewYearEvent"><NewYearEvent /></SafeZone>
        {!isAdminPage && <SafeZone name="VipGiftNotice"><VipGiftNotice /></SafeZone>}
        <SafeZone name="NyRewardNotice"><NyRewardNotice /></SafeZone>
        <SafeZone name="ThemeStudio"><ThemeStudioDrawer /></SafeZone>
        <SafeZone name="CommandPalette"><CommandPalette /></SafeZone>
        <SafeZone name="QuickView"><QuickView /></SafeZone>
        <SafeZone name="Toaster"><Toaster /></SafeZone>
        <SafeZone name="Snowfall"><Snowfall /></SafeZone>
        <SafeZone name="NewYearFx"><NewYearFx /></SafeZone>
        <SafeZone name="SocialHub"><SocialHub /></SafeZone>
        <SafeZone name="AppUtilities"><AppUtilities /></SafeZone>
        <SafeZone name="MovieAssistant"><Suspense fallback={null}><MovieAssistant /></Suspense></SafeZone>
        {/* Kênh Chat Tổng: quả cầu nổi + khung chat (ẩn ở trang admin, Đoạn chat) */}
        {!isAdminPage && !isMessenger && <SafeZone name="ChatTong"><Suspense fallback={null}><ChatTong /></Suspense></SafeZone>}
        {/* Banner QC cố định cuối màn hình — hiển thị mọi trang (PC & Mobile),
            trừ trang admin và trang xem phim (tránh che player) */}
        {!isAdminPage && !isMessenger && !location.pathname.startsWith('/watch') && (
          <SafeZone name="AdBanner"><AdBanner position="sticky" /></SafeZone>
        )}
        {/* Banner 2 bên sidebar trái/phải — hiện cả mobile & PC, trừ trang admin */}
        {!isAdminPage && (
          <SafeZone name="AdBannerSide">
            <AdBanner position="left" />
            <AdBanner position="right" />
          </SafeZone>
        )}
      </div>
  );
}
