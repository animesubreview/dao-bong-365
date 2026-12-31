import AdminBannerPins from '../components/AdminBannerPins';
import { PRESETS as THEME_PRESETS } from '../lib/themeEngine';
import { AppHomeAdmin, AppMoviesAdmin, AppNoticeAdmin, AppDownloadAdmin } from './admin/AdminApp';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, Upload, Film, Globe, Image, Type, Save, Eye, EyeOff, 
  Plus, Trash2, Edit3, Check, X, AlertCircle, ChevronDown, ChevronUp,
  Facebook, Youtube, Phone, Mail, User, Palette, Layout, Shield,
  RefreshCw, Link as LinkIcon, Info, Lock, LogOut, KeyRound,
  Bell, BellPlus, Users, Ban, UserCheck, Clock, Megaphone, MonitorPlay,
  Wallet, PlusCircle, MinusCircle, CreditCard, Wrench, Crown,
  History, Search, Radio, Trash, Pin, ArrowUp, ArrowDown, Copy, Shuffle, Power, Languages, Tv, Mic, Clapperboard, PartyPopper, ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';
import { getAdBanners, createAdBanner, updateAdBanner, deleteAdBanner, AdBannerData } from '../components/AdBanner';
import { createPopupAd, updatePopupAd, deletePopupAd, PopupAdData } from '../components/PopupAd';
import { subscribeTVChannels, saveTVChannel, deleteTVChannel, TVChannel, TV_CATEGORIES } from '../lib/liveTV';
import { getClickAdConfig, saveClickAdConfig, ClickAdConfig, DEFAULT_CLICK_AD } from '../lib/clickAd';
import { getPopunderConfig, savePopunderConfig, PopunderConfig, DEFAULT_POPUNDER } from '../lib/popunder';
import { getVipGiftConfig, saveVipGiftConfig, VipGiftConfig, DEFAULT_VIP_GIFT, toVnInput, fromVnInput, giftPhase, fmtVn } from '../lib/vipGift';
import { getVipPrices, saveVipPrices, VipPrices, DEFAULT_VIP_PRICES, VIP_META, VIP_DAYS, VipTier } from '../lib/vip';
import { collection, query, orderBy, deleteField } from '../lib/firestore-compat';
import { fetchSiteSettings, saveSiteSettings as saveSiteSettingsFirestore } from '../lib/siteSettings';
import { describeFirebaseError, resizeImageToDataUrl } from '../lib/firebaseUtils';
import { db, storage } from '../lib/firebase';
import { ref as storageRef, uploadBytes, getDownloadURL } from '../lib/storage-compat';
import { onSnapshot } from '../lib/firestoreGuard';
import { onAuthChange, getUserProfile, getCurrentUser, login as webLogin, logout as webLogout, getAllUsers, banUser as apiBanUser, unbanUser as apiUnbanUser, deleteUserProfile, setUserRole, addUserBalance, UserProfile } from '../lib/auth';
import {
  subscribeNotifications, createNotification, deleteNotification, updateNotification,
  SiteNotification,
} from '../lib/notifications';
import { formatVND } from '../lib/topup';
import {
  subscribeManualTopupRequests,
  approveManualTopup,
  rejectManualTopup,
  formatVND as fmtVND,
  getStatusInfo as getTopupStatusInfo,
  CARD_TELCOS as MANUAL_TELCOS,
  ManualTopupRequest,
} from '../lib/manualTopup';
import {
  createManualMovie, updateManualMovie, deleteManualMovie, subscribeManualMovies, ManualMovie, ManualEpisode,
} from '../lib/manualMovies';
import {
  createUpcomingMovie, updateUpcomingMovie, deleteUpcomingMovie, subscribeUpcomingMovies, UpcomingMovie,
} from '../lib/upcomingMovies';
import {
  subscribeLiveConfig, updateLiveConfig, LiveConfig, DEFAULT_LIVE_CONFIG,
  subscribeLiveChat, deleteLiveChatMessage, clearLiveChat,
  subscribeRegistrations, decideRegistration, removeRegistration, RoomRegistration,
  subscribeRoomViewerCount,
} from '../lib/livestream';
import { cn } from '../lib/utils';
import { notifyManualMovie } from '../lib/telegramNotify';
import {
  getMovieOverride, saveMovieOverride, deleteMovieOverride,
  subscribeOverrides, MovieOverride,
} from '../lib/movieOverrides';
import {
  savePinnedMovie, deletePinnedMovie, subscribePinnedMovies, PinnedMovie,
} from '../lib/pinnedMovies';
import {
  saveBilingualMovie, deleteBilingualMovie, subscribeBilingualMovies, BilingualMovie,
} from '../lib/bilingualMovies';
import {
  createVipKey, createVipKeysBulk, setVipKeyActive, deleteVipKey, subscribeVipKeys,
  generateKeyCode, toMinutes, formatDuration, VipKey, DurationUnit,
} from '../lib/vipKeys';
import { linkToEpisodeFields, buildEmbedUrl } from '../lib/embedUrl';
import {
  saveMaintenanceConfig, subscribeMaintenanceConfig,
  MaintenanceConfig, DEFAULT_MAINTENANCE,
} from '../lib/maintenance';
import { CommunityConfig, DEFAULT_COMMUNITY, saveCommunityConfig, subscribeCommunityConfig, MovieRequest, subscribeMovieRequests, setMovieRequestStatus, deleteMovieRequest } from '../lib/communityRoom';
import { subscribeCommunityChat, deleteCommunityChatMessage, LiveChatMessage } from '../lib/livestream';
import { saveLiveNotice, subscribeLiveNotice, LiveNoticeConfig, DEFAULT_LIVE_NOTICE, detectLivePlatform, safeLiveUrl, PLATFORM_LABEL } from '../lib/liveNotice';
import {
  saveGeoblockConfig, subscribeGeoblockConfig,
  GeoblockConfig, DEFAULT_GEOBLOCK,
} from '../lib/geoblock';

import { AdminShell, NAV_SECTIONS, ADMIN_BASE, adminPathFor, sectionFromPath } from './admin/AdminShell';
import { useLocation, useNavigate } from 'react-router-dom';
import { NY_DEFAULTS, readNyConfig, NY_TARGET, safeUrl } from '../lib/newYearEvent';
import NyWinnersPanel from './admin/NyWinnersPanel';
import { NewYearCard } from '../components/NewYearEvent';
import { Dashboard } from './admin/Dashboard';


const DEFAULT_SETTINGS = {
  siteName: 'ĐẢO PHIM',
  siteDescription: 'Website xem phim miễn phí với kho phim khổng lồ, cập nhật liên tục mỗi ngày.',
  logoType: 'icon' as 'icon' | 'image' | 'text',
  logoText: 'ĐẢO PHIM',
  logoImage: '',
  facebookUrl: 'https://web.facebook.com/tai.uc.251170',
  youtubeUrl: '',
  phone: '09 4601 7826',
  email: '',
  adsEmail: 'adsdaophim@gmail.com',
  adsTelegram: '',
  manualCopyWarning: 'Video thuộc bản quyền độc quyền của Đảo Phim. Nghiêm cấm sao chép, re-upload dưới mọi hình thức khi chưa được cho phép.',
  manualCopyWarningEnabled: true,
  apiBaseUrl: '',
  themePreset: '',
  authorName: 'Đức Tài',
  accentColor: 'indigo',
  adminPassword: '',
  isLocked: false,
  // Các trường tuỳ chọn (có thể chưa có trong dữ liệu đã lưu)
  instagramUrl: '' as string | undefined,
  discordUrl: '' as string | undefined,
  discordBannerText: '' as string | undefined,
  discordBannerImage: '' as string | undefined,
  videoAdUrl: '' as string | undefined,
  videoAdSkipSeconds: 5 as number | undefined,
  videoAdLink: '' as string | undefined,
  // Dòng chữ đối tác ở cuối footer (để trống = ẩn), link tuỳ chọn
  footerPartnerText: 'Đối tác Hi88 QQ88 PATRICK - BOOK SITE- Cỏ Mực - THÁNG 10' as string | undefined,
  footerPartnerLink: '' as string | undefined,
  // Sự kiện năm mới 2027 (đếm ngược + tặng thẻ cào)
  ...NY_DEFAULTS,
};

const DEFAULT_MOVIES = (): ManualMovie[] => [];

// ManualMovie type imported from '../lib/manualMovies'

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, type === 'error' ? 9000 : 3000); return () => clearTimeout(t); }, [onClose, type]);
  return (
    <div className={`fixed bottom-6 right-6 max-w-[calc(100vw-3rem)] z-[999] flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border text-sm font-semibold transition-all ${type === 'success' ? 'bg-emerald-950 border-emerald-500/40 text-emerald-300' : 'bg-red-950 border-red-500/40 text-red-300'}`}>
      {type === 'success' ? <Check size={16} className="text-emerald-400" /> : <AlertCircle size={16} className="text-red-400" />}
      {message}
      <button onClick={onClose} className="ml-2 text-current/60 hover:text-current"><X size={14} /></button>
    </div>
  );
}

function SectionCard({ id, title, icon: Icon, children, color = 'indigo' }: any) {
  const [open, setOpen] = useState(true);
  const accents: Record<string, string> = {
    indigo: 'from-indigo-500 to-purple-500 shadow-indigo-500/20',
    emerald: 'from-emerald-500 to-teal-500 shadow-emerald-500/20',
    orange: 'from-orange-500 to-amber-500 shadow-orange-500/20',
    pink: 'from-pink-500 to-rose-500 shadow-pink-500/20',
    green: 'from-green-500 to-emerald-500 shadow-green-500/20',
    blue: 'from-blue-500 to-indigo-500 shadow-blue-500/20',
    cyan: 'from-cyan-500 to-blue-500 shadow-cyan-500/20',
    red: 'from-red-500 to-orange-500 shadow-red-500/20',
    amber: 'from-amber-500 to-yellow-500 shadow-amber-500/20',
  };
  const accent = accents[color] || accents.indigo;
  return (
    <div id={id} className="bg-slate-900/70 border border-slate-800/60 rounded-2xl overflow-hidden shadow-xl scroll-mt-6">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 group hover:bg-slate-800/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center shadow-lg`}>
            <Icon size={17} className="text-white" />
          </div>
          <h2 className="text-white font-black text-base tracking-wide" style={{ fontFamily: 'Bebas Neue, sans-serif', letterSpacing: '0.06em' }}>
            {title}
          </h2>
        </div>
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${open ? 'bg-slate-700/80 text-slate-300' : 'bg-slate-800 text-slate-500'} group-hover:bg-slate-700 group-hover:text-white`}>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>
      {open && (
        <div className="px-5 pb-5 pt-1 border-t border-slate-800/50">
          {children}
        </div>
      )}
    </div>
  );
}

/* Mục Thành viên: cộng/trừ tiền, khoá, cấp quyền chạy bằng TÀI KHOẢN đang đăng nhập web →
   báo rõ đang đăng nhập ai, có quyền admin không */
function AdminAccountNotice() {
  const [st, setSt] = useState<{ loading: boolean; name?: string; admin?: boolean }>({ loading: true });
  useEffect(() => onAuthChange(async u => {
    if (!u) { setSt({ loading: false }); return; }
    const p = await getUserProfile(u.uid);
    setSt({ loading: false, name: p?.username || u.email || 'tài khoản', admin: p?.role === 'admin' && !p?.isBanned });
  }), []);
  if (st.loading) return null;
  if (st.admin) return (
    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
      <ShieldCheck size={15} /> Đang đăng nhập web bằng <b className="text-white">{st.name}</b> (Admin) — cộng/trừ tiền, khoá, cấp quyền hoạt động bình thường.
    </div>
  );
  return (
    <div className="flex items-start gap-2 text-xs font-semibold text-amber-200 bg-amber-500/10 border border-amber-500/40 rounded-xl px-3 py-2.5">
      <AlertTriangle size={15} className="shrink-0 mt-0.5" />
      <span>
        {st.name ? <>Bạn đang đăng nhập web bằng <b className="text-white">{st.name}</b> — tài khoản này <b>không có quyền admin</b>.</> : <>Bạn <b>chưa đăng nhập web</b>.</>}
        {' '}Để cộng/trừ tiền, khoá hoặc cấp quyền thành viên, hãy <a href="/auth" className="underline text-white">đăng nhập</a> bằng tài khoản có quyền Admin
        (và chạy file <code className="text-white">supabase_security.sql</code> trên Supabase 1 lần).
      </span>
    </div>
  );
}

function NyPreview({ settings }: { settings: Record<string, any> }) {
  const [ph, setPh] = useState<'countdown' | 'celebrate'>('countdown');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const cfg = readNyConfig(settings);
  return (
    <div className="bg-slate-900/70 border border-slate-800/60 rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm font-bold text-slate-200">Xem trước (chưa lưu cũng thấy)</p>
        <div className="flex p-1 rounded-xl bg-slate-800/80 text-xs font-bold">
          {([['countdown', 'Đang đếm ngược'], ['celebrate', 'Sau giao thừa']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setPh(k)} className={`px-3 py-1.5 rounded-lg transition ${ph === k ? 'bg-amber-500 text-slate-900' : 'text-slate-400'}`}>{l}</button>
          ))}
        </div>
      </div>
      {!cfg.enabled && <p className="mb-3 text-xs text-amber-300">Sự kiện đang TẮT — người xem sẽ không thấy.</p>}
      <NewYearCard key={ph} cfg={cfg} phase={ph} now={ph === 'countdown' ? Math.min(now, NY_TARGET - 1000) : NY_TARGET} preview />
    </div>
  );
}

function InputRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
      <div className="sm:w-44 shrink-0 pt-1">
        <label className="text-sm font-semibold text-slate-300">{label}</label>
        {hint && <p className="text-[11px] text-slate-600 mt-0.5">{hint}</p>}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

// ─── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen({ onLogin, current }: { onLogin: () => void; current: string | null }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('')
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [shake, setShake] = useState(false);

  const [checking, setChecking] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    if (!username.trim() || !password) { setError('Nhập tên đăng nhập (hoặc email) và mật khẩu.'); return; }
    setChecking(true);
    const fail = (msg: string) => { setChecking(false); setError(msg); setShake(true); setTimeout(() => setShake(false), 600); };
    const r = await webLogin(username.trim(), password);
    if (!r.ok) return fail(r.error || 'Tên đăng nhập hoặc mật khẩu không đúng!');
    const u = getCurrentUser();
    const p = u ? await getUserProfile(u.uid).catch(() => null) : null;
    if (!(p?.role === 'admin' && !p?.isBanned)) return fail(`Tài khoản ${p?.username || ''} không có quyền Admin.`);
    setChecking(false);
    sessionStorage.setItem('admin_auth', '1');
    onLogin();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-green-600/8 rounded-full blur-3xl" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-yellow-500/6 rounded-full blur-3xl" />
      </div>

      <div className={`relative w-full max-w-sm ${shake ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}>
        <style>{`
          @keyframes shake {
            0%,100%{transform:translateX(0)}
            20%{transform:translateX(-8px)}
            40%{transform:translateX(8px)}
            60%{transform:translateX(-6px)}
            80%{transform:translateX(6px)}
          }
        `}</style>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-yellow-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-green-500/30">
            <Shield size={28} className="text-slate-950" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-wider" style={{ fontFamily: 'Bebas Neue, sans-serif', letterSpacing: '0.08em' }}>
            ĐẢO PHIM <span className="text-green-400">ADMIN</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">Đăng nhập bằng tài khoản web có quyền Admin</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-slate-900/80 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
          {current && !error && (
            <div className="flex items-start gap-2 text-amber-200 text-xs font-semibold bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>Bạn đang đăng nhập web bằng <b className="text-white">{current}</b> — tài khoản này không có quyền Admin. Đăng nhập tài khoản Admin bên dưới.</span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} className="shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-400 mb-1.5 block uppercase tracking-wider">Tên đăng nhập hoặc email</label>
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                className="w-full bg-slate-800/60 border border-slate-700/60 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/40 transition-all"
                placeholder="Tài khoản Admin trên web"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 mb-1.5 block uppercase tracking-wider">Mật khẩu</label>
            <div className="relative">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                className="w-full bg-slate-800/60 border border-slate-700/60 rounded-xl py-3 pl-10 pr-10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/40 transition-all"
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={checking}
            className="w-full mt-2 bg-green-500 hover:bg-green-400 active:scale-95 disabled:opacity-60 text-slate-950 font-black py-3.5 rounded-xl transition-all shadow-lg shadow-green-500/25 flex items-center justify-center gap-2"
          >
            {checking ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
            {checking ? 'Đang kiểm tra…' : 'Đăng nhập'}
          </button>
        </form>

        <p className="text-center text-slate-700 text-xs mt-4">
          Trang quản trị chỉ dành cho tài khoản có quyền Admin
        </p>
      </div>
    </div>
  );
}

// ─── Main Admin Panel ────────────────────────────────────────────────────────

// ─── Members Section ──────────────────────────────────────────────────────────
function MembersSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');

  // ─── Balance modal state ────────────────────────────────────────────────────
  const [balanceModal, setBalanceModal] = useState<{ uid: string; username: string; balance: number } | null>(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceNote, setBalanceNote] = useState('');
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceType, setBalanceType] = useState<'add' | 'deduct'>('add');

  const refresh = async () => {
    const users = await getAllUsers();
    setUsers(users);
  };
  useEffect(() => { refresh(); }, []);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const filtered = users.filter(u =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const handleSearch = (val: string) => { setSearch(val); setPage(1); };

  const handleRole = async (u: UserProfile) => {
    const newRole = u.role === 'admin' ? 'user' : 'admin';
    const label = newRole === 'admin' ? 'cấp quyền Admin' : 'thu hồi quyền Admin';
    if (!confirm(`Bạn muốn ${label} cho ${u.username}?`)) return;
    try { await setUserRole(u.uid, newRole); onToast(`Đã ${label} cho ${u.username}`, 'success'); }
    catch (e: any) { onToast('Lỗi: ' + (e?.message || 'không đổi được quyền'), 'error'); }
    refresh();
  };
  const handleBan = async (u: UserProfile) => {
    try {
      if (u.isBanned) { await apiUnbanUser(u.uid); onToast(`Đã mở khóa ${u.username}`, 'success'); }
      else { await apiBanUser(u.uid); onToast(`Đã khóa ${u.username}`, 'success'); }
    } catch (e: any) { onToast('Lỗi: ' + (e?.message || 'không khoá/mở khoá được'), 'error'); }
    refresh();
  };
  const handleDelete = async (u: UserProfile) => {
    if (!confirm(`Xóa tài khoản ${u.username}?`)) return;
    try { await deleteUserProfile(u.uid); onToast(`Đã xóa ${u.username}`, 'success'); }
    catch (e: any) { onToast('Lỗi: ' + (e?.message || 'không xoá được'), 'error'); }
    refresh();
  };

  const openBalanceModal = (u: UserProfile) => {
    setBalanceModal({ uid: u.uid, username: u.username, balance: u.balance || 0 });
    setBalanceAmount('');
    setBalanceNote('');
    setBalanceType('add');
  };

  const handleBalanceSubmit = async () => {
    if (!balanceModal) return;
    const amt = parseInt(balanceAmount.replace(/\D/g, ''), 10);
    if (!amt || amt <= 0) { onToast('Số tiền không hợp lệ!', 'error'); return; }

    setBalanceLoading(true);
    try {
      const finalAmt = balanceType === 'add' ? amt : -amt;
      const newBal = await addUserBalance(
        balanceModal.uid,
        finalAmt,
        balanceNote || (balanceType === 'add' ? 'Admin cộng tiền' : 'Admin trừ tiền')
      );
      onToast(
        `${balanceType === 'add' ? '✅ Đã cộng' : '✅ Đã trừ'} ${formatVND(amt)} cho ${balanceModal.username}. Số dư mới: ${formatVND(newBal)}`,
        'success'
      );
      setBalanceModal(null);
      refresh();
    } catch (e: any) {
      onToast('Lỗi: ' + (e.message || 'Không thể cập nhật số dư'), 'error');
    }
    setBalanceLoading(false);
  };

  return (
    <SectionCard title="Quản lý thành viên" icon={Users} color="indigo">
      <div className="flex flex-col gap-4">
        <AdminAccountNotice />
        <div className="flex items-center justify-between flex-wrap gap-2">
          <p className="text-sm text-slate-400">
            Tổng: <span className="text-white font-bold">{users.length}</span> thành viên
            {users.filter(u => u.role === 'admin').length > 0 && (
              <span className="ml-2 text-green-400">· {users.filter(u => u.role === 'admin').length} admin</span>
            )}
            {users.filter(u => u.isBanned).length > 0 && (
              <span className="ml-2 text-red-400">· {users.filter(u => u.isBanned).length} bị khóa</span>
            )}
          </p>
          <input
            type="text"
            placeholder="Tìm theo tên / email..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
            className="input-field text-sm max-w-[220px] py-2"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-10 text-slate-600">
            <Users size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">{users.length === 0 ? 'Chưa có thành viên nào đăng ký.' : 'Không tìm thấy thành viên.'}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {paginated.map(u => (
              <div key={u.uid} className={`flex items-center gap-3 p-3 border rounded-xl transition-all ${u.isBanned ? 'bg-red-950/20 border-red-500/20' : 'bg-slate-800/40 border-slate-700/30'}`}>
                <img src={u.avatar} alt={u.username} className="w-10 h-10 rounded-full bg-slate-700 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white truncate">{u.username}</span>
                    {u.isBanned && <span className="text-[10px] font-black bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded">KHÓA</span>}
                    {u.role === 'admin' && <span className="text-[10px] font-black bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">ADMIN</span>}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{u.email}</div>
                  <div className="text-[10px] mt-0.5 flex items-center gap-2">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Clock size={9} />
                      {new Date(u.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                    {/* Số dư */}
                    <span className="flex items-center gap-1 text-green-400 font-bold">
                      <Wallet size={9} />
                      {formatVND(u.balance || 0)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {/* Cộng / Trừ tiền */}
                  <button
                    onClick={() => openBalanceModal(u)}
                    className="btn-icon p-2.5 text-xs hover:border-green-500/40 hover:text-green-400"
                    title="Cộng / Trừ số dư"
                  >
                    <Wallet size={14} />
                  </button>
                  {/* Cấp / Thu hồi Admin */}
                  <button
                    onClick={() => handleRole(u)}
                    className={`btn-icon p-2.5 text-xs ${u.role === 'admin' ? 'border-green-500/40 text-green-400 hover:border-red-500/40 hover:text-red-400' : 'hover:border-green-500/40 hover:text-green-400'}`}
                    title={u.role === 'admin' ? 'Thu hồi Admin' : 'Cấp quyền Admin'}
                  >
                    <Shield size={14} />
                  </button>
                  {/* Khóa / Mở khóa */}
                  <button
                    onClick={() => handleBan(u)}
                    className={`btn-icon p-2.5 text-xs ${u.isBanned ? 'hover:border-emerald-500/40 hover:text-emerald-400' : 'hover:border-orange-500/40 hover:text-orange-400'}`}
                    title={u.isBanned ? 'Mở khóa' : 'Khóa tài khoản'}
                  >
                    {u.isBanned ? <UserCheck size={14} /> : <Ban size={14} />}
                  </button>
                  {/* Xóa */}
                  <button
                    onClick={() => handleDelete(u)}
                    className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400"
                    title="Xóa tài khoản"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── Phân trang ──────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-icon px-3 py-1.5 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ‹ Trước
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, idx) =>
                p === '...'
                  ? <span key={`e${idx}`} className="text-slate-600 px-1">…</span>
                  : <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={`btn-icon w-8 h-8 text-sm font-bold ${page === p ? 'border-green-500/60 text-green-400' : ''}`}
                    >{p}</button>
              )
            }
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-icon px-3 py-1.5 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Sau ›
            </button>
            <span className="text-xs text-slate-500 ml-1">
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
            </span>
          </div>
        )}
      </div>

      {/* ─── Modal cộng/trừ tiền ──────────────────────────────────────────────── */}
      {balanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wallet size={18} className="text-green-400" />
                <span className="text-white font-black">Cập nhật số dư</span>
              </div>
              <button onClick={() => setBalanceModal(null)} className="text-slate-500 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
              {/* User info */}
              <div className="bg-slate-800/60 rounded-xl px-4 py-3">
                <p className="text-xs text-slate-500 mb-0.5">Tài khoản</p>
                <p className="text-white font-bold">{balanceModal.username}</p>
                <p className="text-green-400 text-sm font-black mt-1">
                  Số dư hiện tại: {formatVND(balanceModal.balance)}
                </p>
              </div>

              {/* Add / Deduct toggle */}
              <div className="flex gap-2">
                <button
                  onClick={() => setBalanceType('add')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    balanceType === 'add'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-slate-800/60 border-slate-700/40 text-slate-500 hover:border-slate-600'
                  }`}
                >
                  <PlusCircle size={15} /> Cộng tiền
                </button>
                <button
                  onClick={() => setBalanceType('deduct')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    balanceType === 'deduct'
                      ? 'bg-red-500/20 border-red-500/50 text-red-400'
                      : 'bg-slate-800/60 border-slate-700/40 text-slate-500 hover:border-slate-600'
                  }`}
                >
                  <MinusCircle size={15} /> Trừ tiền
                </button>
              </div>

              {/* Quick amounts */}
              <div>
                <p className="text-xs text-slate-500 mb-2">Chọn nhanh</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[10000, 50000, 100000, 200000, 500000, 1000000, 2000000, 5000000].map(a => (
                    <button
                      key={a}
                      onClick={() => setBalanceAmount(String(a))}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        balanceAmount === String(a)
                          ? 'bg-green-500 text-slate-950 border-green-500'
                          : 'bg-slate-800/60 text-slate-400 border-slate-700/40 hover:border-green-500/30'
                      }`}
                    >
                      {a >= 1000000 ? `${a / 1000000}M` : `${a / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount input */}
              <div>
                <p className="text-xs text-slate-500 mb-1.5">Số tiền (VNĐ)</p>
                <input
                  type="number"
                  value={balanceAmount}
                  onChange={e => setBalanceAmount(e.target.value)}
                  placeholder="Nhập số tiền..."
                  min={1}
                  className="w-full bg-slate-800/80 border border-slate-700/50 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-green-500/50 transition-colors"
                />
                {balanceAmount && parseInt(balanceAmount) > 0 && (
                  <p className={`text-xs mt-1 font-bold ${balanceType === 'add' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {balanceType === 'add' ? '+ ' : '- '}
                    {formatVND(parseInt(balanceAmount))}
                    {' → '}
                    {formatVND((balanceModal.balance || 0) + (balanceType === 'add' ? 1 : -1) * parseInt(balanceAmount))}
                  </p>
                )}
              </div>

              {/* Note */}
              <div>
                <p className="text-xs text-slate-500 mb-1.5">Ghi chú (tuỳ chọn)</p>
                <input
                  type="text"
                  value={balanceNote}
                  onChange={e => setBalanceNote(e.target.value)}
                  placeholder="Lý do cộng/trừ tiền..."
                  className="w-full bg-slate-800/80 border border-slate-700/50 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-green-500/50 transition-colors"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-2 mt-1">
                <button
                  onClick={() => setBalanceModal(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl text-sm border border-slate-700/50 transition-all"
                >
                  Huỷ
                </button>
                <button
                  onClick={handleBalanceSubmit}
                  disabled={balanceLoading || !balanceAmount || parseInt(balanceAmount) <= 0}
                  className={`flex-1 font-black py-3 rounded-xl text-sm transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 ${
                    balanceType === 'add'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/20'
                      : 'bg-red-500 hover:bg-red-400 text-white shadow-red-500/20'
                  }`}
                >
                  {balanceLoading ? (
                    <><RefreshCw size={14} className="animate-spin" /> Đang xử lý...</>
                  ) : (
                    balanceType === 'add' ? <><PlusCircle size={14} /> Cộng tiền</> : <><MinusCircle size={14} /> Trừ tiền</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

// ─── Notifications Section ────────────────────────────────────────────────────
const NOTIF_DEFAULTS = {
  title: '',
  message: '',
  type: 'info' as SiteNotification['type'],
  category: 'phim' as NonNullable<SiteNotification['category']>,
  active: true,
  showAsPopup: true,
  targetUrl: '',
  imageUrl: '',
  displayStyle: 'default' as 'default' | 'image_link',
  expiresAt: undefined as number | undefined,
};

function NotificationsSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [notifs, setNotifs] = useState<SiteNotification[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...NOTIF_DEFAULTS });
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Subscribe realtime từ Firebase
  useEffect(() => {
    const unsub = subscribeNotifications((all: SiteNotification[]) => setNotifs(all));
    return unsub;
  }, []);

  const handleSubmit = async () => {
    if (!form.title.trim()) { onToast('Vui lòng nhập tiêu đề thông báo', 'error'); return; }
    if (!form.message.trim()) { onToast('Vui lòng nhập nội dung thông báo', 'error'); return; }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        category: form.category,
        active: form.active,
        showAsPopup: form.displayStyle === 'image_link' ? true : form.showAsPopup,
        targetUrl: form.targetUrl.trim() || undefined,
        imageUrl: form.displayStyle === 'image_link' ? (form.imageUrl.trim() || undefined) : undefined,
        displayStyle: form.displayStyle,
        expiresAt: form.expiresAt,
      };
      if (editingId) {
        await updateNotification(editingId, payload);
        onToast('Đã cập nhật thông báo!', 'success');
      } else {
        await createNotification(payload);
        onToast('Đã gửi thông báo thành công! Tất cả người dùng sẽ thấy ngay.', 'success');
      }
      setForm({ ...NOTIF_DEFAULTS });
      setEditingId(null);
      setShowForm(false);
    } catch { onToast(editingId ? 'Lỗi khi cập nhật thông báo' : 'Lỗi khi gửi thông báo', 'error'); }
    finally { setSaving(false); }
  };

  const startEdit = (n: SiteNotification) => {
    setForm({
      title: n.title,
      message: n.message,
      type: n.type,
      category: n.category || 'phim',
      active: n.active,
      showAsPopup: n.showAsPopup ?? true,
      targetUrl: n.targetUrl || '',
      imageUrl: n.imageUrl || '',
      displayStyle: n.displayStyle || 'default',
      expiresAt: n.expiresAt,
    });
    setEditingId(n.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setForm({ ...NOTIF_DEFAULTS });
    setEditingId(null);
    setShowForm(false);
  };

  const toggleActive = async (id: string, active: boolean) => {
    await updateNotification(id, { active: !active });
    onToast(active ? 'Đã tắt thông báo' : 'Đã bật thông báo', 'success');
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id);
    onToast('Đã xóa thông báo', 'success');
  };

  const TYPE_LABELS = { info: '📘 Thông tin', warning: '⚠️ Cảnh báo', success: '✅ Thành công', error: '🚨 Khẩn cấp' };
  const TYPE_COLORS: Record<string, string> = {
    info: 'text-blue-400 bg-blue-500/10',
    warning: 'text-green-400 bg-green-600/10',
    success: 'text-emerald-400 bg-emerald-500/10',
    error: 'text-red-400 bg-red-500/10',
  };

  return (
    <SectionCard title="Gửi thông báo" icon={Bell} color="pink">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">
            Tổng: <span className="text-white font-bold">{notifs.length}</span> thông báo
            {' · '}<span className="text-emerald-400">{notifs.filter(n => n.active).length} đang bật</span>
          </p>
          <button
            onClick={() => (showForm ? cancelEdit() : setShowForm(true))}
            className="btn-primary flex items-center gap-2 text-sm py-2"
          >
            {showForm ? <X size={15} /> : <BellPlus size={15} />}
            {showForm ? 'Đóng' : 'Tạo thông báo mới'}
          </button>
        </div>

        {showForm && (
          <div className="bg-slate-800/40 border border-pink-500/20 rounded-2xl p-5 flex flex-col gap-4">
            <h3 className="font-bold text-white text-base">
              {editingId ? '✏️ Chỉnh sửa thông báo' : '🔔 Tạo thông báo mới'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Loại thông báo</label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value as SiteNotification['type'] }))}
                  className="input-field text-sm"
                >
                  <option value="info">📘 Thông tin</option>
                  <option value="warning">⚠️ Cảnh báo</option>
                  <option value="success">✅ Thành công / Tin vui</option>
                  <option value="error">🚨 Khẩn cấp</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Danh mục (trang Thông báo)</label>
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value as NonNullable<SiteNotification['category']> }))}
                  className="input-field text-sm"
                >
                  <option value="phim">🎬 Phim</option>
                  <option value="cong_dong">👥 Cộng đồng</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Kiểu hiển thị</label>
                <select
                  value={form.displayStyle === 'image_link' ? 'image_link' : (form.showAsPopup ? 'popup' : 'banner')}
                  onChange={e => {
                    const val = e.target.value;
                    if (val === 'image_link') {
                      setForm(f => ({ ...f, displayStyle: 'image_link' as const, showAsPopup: true }));
                    } else {
                      setForm(f => ({ ...f, displayStyle: 'default' as const, showAsPopup: val === 'popup' }));
                    }
                  }}
                  className="input-field text-sm"
                >
                  <option value="popup">🪟 Popup (hộp thoại giữa màn hình)</option>
                  <option value="banner">📢 Banner (dải trên đầu trang)</option>
                  <option value="image_link">🖼️ Image Link (hình ảnh có link)</option>
                </select>
              </div>
            </div>

            {/* ── Trường bổ sung cho Image Link ── */}
            {form.displayStyle === 'image_link' && (
              <div className="flex flex-col gap-3 p-4 rounded-xl border border-violet-500/30 bg-violet-950/20">
                <p className="text-violet-400 text-xs font-black uppercase tracking-widest">🖼️ Cài đặt Image Link Popup</p>
                <div>
                  <label className="text-xs text-slate-400 font-semibold mb-1 block">URL hình ảnh <span className="text-red-400">*</span></label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="https://i.imgur.com/abc123.jpg"
                  />
                  {form.imageUrl && (
                    <img
                      src={form.imageUrl}
                      alt="preview"
                      className="mt-2 w-full max-h-44 object-cover rounded-lg border border-slate-700"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-semibold mb-1 block">Link đích khi nhấn vào ảnh</label>
                  <input
                    type="url"
                    value={form.targetUrl}
                    onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="https://daophim.online/phim/ten-phim"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Tiêu đề *</label>
              <input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                className="input-field text-sm"
                placeholder="VD: Bảo trì hệ thống, Phim mới ra mắt..."
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Nội dung *</label>
              <textarea
                rows={3}
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                className="input-field text-sm resize-none"
                placeholder="Nội dung chi tiết của thông báo..."
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Link đính kèm (không bắt buộc)</label>
              <input
                value={form.targetUrl}
                onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))}
                className="input-field text-sm"
                placeholder="https://... (sẽ hiện nút Xem thêm)"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center disabled:opacity-60">
                <Bell size={15} /> {saving ? 'Đang lưu...' : editingId ? 'Cập nhật thông báo' : 'Gửi thông báo'}
              </button>
              <button onClick={cancelEdit} className="btn-icon px-4 text-sm text-slate-400">
                Hủy
              </button>
            </div>
          </div>
        )}

        {notifs.length > 0 ? (
          <div className="flex flex-col gap-2">
            {notifs.map(n => (
              <div key={n.id} className={`flex items-start gap-3 p-3 border rounded-xl transition-all ${n.active ? 'bg-slate-800/40 border-slate-700/30' : 'bg-slate-900/40 border-slate-800/30 opacity-60'}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${TYPE_COLORS[n.type]}`}>{TYPE_LABELS[n.type]}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-700/50 text-slate-300">
                      {n.category === 'cong_dong' ? '👥 Cộng đồng' : '🎬 Phim'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {n.displayStyle === 'image_link' ? '🖼️ Image Link' : n.showAsPopup ? '🪟 Popup' : '📢 Banner'}
                    </span>
                    {!n.active && <span className="text-[10px] font-black text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded">TẮT</span>}
                  </div>
                  <p className="text-sm font-bold text-white mt-1">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-slate-600 mt-1">{new Date(n.createdAt).toLocaleString('vi-VN')}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => startEdit(n)}
                    className="btn-icon p-2.5 hover:border-indigo-500/40 hover:text-indigo-400"
                    title="Chỉnh sửa"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => toggleActive(n.id, n.active)}
                    className={`btn-icon p-2.5 ${n.active ? 'hover:border-slate-500/40 text-emerald-400' : 'hover:border-emerald-500/40 text-slate-500'}`}
                    title={n.active ? 'Tắt thông báo' : 'Bật thông báo'}
                  >
                    {n.active ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    onClick={() => handleDelete(n.id)}
                    className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400"
                    title="Xóa"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-600">
            <Bell size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Chưa có thông báo nào.</p>
            <p className="text-xs mt-1">Nhấn "Tạo thông báo mới" để bắt đầu.</p>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

// ─── Ads Management Section ───────────────────────────────────────────────────
const BANNER_DEFAULTS: Omit<AdBannerData, 'id' | 'createdAt'> = {
  title: '',
  mediaUrl: '',
  mediaType: 'image',
  linkUrl: 'https://',
  position: 'top',
  active: true,
};

const POPUP_DEFAULTS: Omit<PopupAdData, 'id' | 'createdAt'> = {
  title: '',
  mediaUrl: '',
  mediaType: 'image',
  linkUrl: 'https://',
  active: true,
};

// ── TVChannelsAdminSection ──────────────────────────────────────────────────
function emptyChannelForm(category: string): Omit<TVChannel, 'updatedAt'> {
  return { id: '', name: '', logoUrl: '', category, embedUrls: [''], active: true, order: 0 };
}

function TVChannelsAdminSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [channels, setChannels] = useState<TVChannel[]>([]);
  const [category, setCategory] = useState(TV_CATEGORIES[0].value);
  const [form, setForm] = useState<Omit<TVChannel, 'updatedAt'>>(emptyChannelForm(TV_CATEGORIES[0].value));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { const unsub = subscribeTVChannels(setChannels); return unsub; }, []);

  const resetForm = () => { setForm(emptyChannelForm(category)); setEditingId(null); };

  const startEdit = (ch: TVChannel) => {
    setEditingId(ch.id);
    setForm({ ...ch, embedUrls: ch.embedUrls.length ? [...ch.embedUrls] : [''] });
    setCategory(ch.category);
  };

  const save = async () => {
    const id = form.id.trim() || form.name.trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!id || !form.name.trim()) { onToast('Vui lòng nhập tên kênh!', 'error'); return; }
    const embedUrls = form.embedUrls.map(u => u.trim()).filter(Boolean);
    if (!embedUrls.length) { onToast('Vui lòng nhập ít nhất 1 link phát!', 'error'); return; }
    setSaving(true);
    try {
      await saveTVChannel({ ...form, id, embedUrls, category });
      onToast(editingId ? 'Đã cập nhật kênh!' : 'Đã thêm kênh mới!', 'success');
      resetForm();
    } catch { onToast('Lỗi khi lưu kênh!', 'error'); }
    setSaving(false);
  };

  const remove = async (id: string) => {
    if (!confirm('Xoá kênh này?')) return;
    try { await deleteTVChannel(id); onToast('Đã xoá kênh!', 'success'); }
    catch { onToast('Lỗi khi xoá!', 'error'); }
  };

  const channelsInCat = channels.filter(c => c.category === category).sort((a, b) => a.order - b.order);

  return (
    <SectionCard title="TV Trực Tuyến" icon={Tv} color="green">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-slate-400">
          Quản lý kênh truyền hình trực tuyến hiển thị ở trang <code className="text-green-400">/tv-truc-tuyen</code>. Mỗi kênh thuộc 1 danh mục, có thể thêm tối đa 3 link phát (LINK 1/2/3) để dự phòng khi link chính bị lỗi.
        </p>

        {/* Chọn danh mục đang thao tác */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {TV_CATEGORIES.map(c => (
            <button key={c.value} onClick={() => { setCategory(c.value); resetForm(); }}
              className={cn('shrink-0 text-xs font-bold px-3.5 py-2 rounded-full border transition-all',
                category === c.value ? 'bg-green-500 border-green-500 text-slate-950' : 'border-slate-700 text-slate-400 hover:text-white')}>
              {c.label}
            </button>
          ))}
        </div>

        {/* Form thêm/sửa kênh */}
        <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4 flex flex-col gap-3">
          <p className="text-xs font-bold text-slate-400">{editingId ? `Đang sửa: ${editingId}` : `Thêm kênh mới vào "${TV_CATEGORIES.find(c=>c.value===category)?.label}"`}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="text" placeholder="Tên kênh (VD: Cartoon Network)" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="admin-input" />
            <input type="text" placeholder="Link logo (ảnh vuông, không bắt buộc)" value={form.logoUrl}
              onChange={e => setForm(f => ({ ...f, logoUrl: e.target.value }))} className="admin-input" />
          </div>
          {form.embedUrls.map((url, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="text" placeholder={`Link phát ${i + 1} (m3u8 / youtube / iframe...)`} value={url}
                onChange={e => setForm(f => ({ ...f, embedUrls: f.embedUrls.map((u, idx) => idx === i ? e.target.value : u) }))}
                className="admin-input flex-1" />
              {form.embedUrls.length > 1 && (
                <button onClick={() => setForm(f => ({ ...f, embedUrls: f.embedUrls.filter((_, idx) => idx !== i) }))}
                  className="shrink-0 w-9 h-9 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
          {form.embedUrls.length < 3 && (
            <button onClick={() => setForm(f => ({ ...f, embedUrls: [...f.embedUrls, ''] }))}
              className="self-start flex items-center gap-1.5 text-xs font-bold text-green-400 hover:text-green-300">
              <Plus size={13} /> Thêm link dự phòng
            </button>
          )}
          <div className="flex items-center gap-3">
            <button onClick={save} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-slate-950 font-bold rounded-xl transition-colors">
              <Save size={15} /> {saving ? 'Đang lưu...' : editingId ? 'Cập nhật kênh' : 'Thêm kênh'}
            </button>
            {editingId && (
              <button onClick={resetForm} className="text-xs font-bold text-slate-400 hover:text-white">Huỷ sửa</button>
            )}
          </div>
        </div>

        {/* Danh sách kênh trong danh mục */}
        <div className="flex flex-col gap-2">
          {channelsInCat.map(ch => (
            <div key={ch.id} className="flex items-center gap-3 bg-slate-800/40 border border-slate-700/30 rounded-xl px-3 py-2.5">
              <div className="w-10 h-10 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                {ch.logoUrl ? <img src={ch.logoUrl} alt="" className="w-full h-full object-contain" /> : <Tv size={16} className="text-slate-600" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{ch.name}</p>
                <p className="text-[11px] text-slate-500">{ch.embedUrls.length} link · {ch.active ? 'Đang bật' : 'Đang tắt'}</p>
              </div>
              <button onClick={() => saveTVChannel({ ...ch, active: !ch.active })}
                className={cn('shrink-0 w-8 h-8 rounded-lg flex items-center justify-center', ch.active ? 'bg-green-500/15 text-green-400' : 'bg-slate-700/40 text-slate-500')}
                title={ch.active ? 'Đang bật - bấm để tắt' : 'Đang tắt - bấm để bật'}>
                <Power size={14} />
              </button>
              <button onClick={() => startEdit(ch)} className="shrink-0 w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
                <Edit3 size={14} />
              </button>
              <button onClick={() => remove(ch.id)} className="shrink-0 w-8 h-8 rounded-lg bg-red-500/15 text-red-400 flex items-center justify-center">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {!channelsInCat.length && (
            <p className="text-sm text-slate-500 text-center py-6">Chưa có kênh nào trong danh mục này.</p>
          )}
        </div>
      </div>
    </SectionCard>
  );
}


function VipGiftPanel({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [cfg, setCfg] = useState<VipGiftConfig>({ ...DEFAULT_VIP_GIFT });
  const [saving, setSaving] = useState(false);
  useEffect(() => { getVipGiftConfig().then(setCfg); }, []);
  const set = (p: Partial<VipGiftConfig>) => setCfg(c => ({ ...c, ...p }));
  const ph = giftPhase(cfg);
  const save = async () => {
    if (cfg.endAt <= cfg.startAt) { onToast('Giờ kết thúc phải sau giờ bắt đầu', 'error'); return; }
    setSaving(true);
    try { await saveVipGiftConfig(cfg); onToast('Đã lưu quà tặng VIP!', 'success'); }
    catch { onToast('Lỗi khi lưu! (cần đăng nhập tài khoản admin)', 'error'); }
    setSaving(false);
  };
  const dt = (k: 'announceFrom' | 'startAt' | 'endAt', label: string, hint: string) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-slate-300">{label}</label>
      <input type="datetime-local" value={toVnInput(cfg[k])} onChange={e => { const v = fromVnInput(e.target.value); if (Number.isFinite(v)) set({ [k]: v } as any); }} className="admin-input w-full" />
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
  const statusText = !cfg.enabled ? 'Đang tắt' : ph === 'live' ? `Đang tặng — tới ${fmtVn(cfg.endAt)}` : ph === 'soon' ? `Đang báo trước — bắt đầu ${fmtVn(cfg.startAt)}` : Date.now() >= cfg.endAt ? 'Đợt này đã kết thúc' : `Chưa tới giờ báo trước (${fmtVn(cfg.announceFrom)})`;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-slate-400">
        Trong khung giờ dưới đây, web <b className="text-slate-200">không hiện quảng cáo</b> (banner, popup, Click QC, Popunder, QC trong video) cho người được tặng,
        và hiện thông báo <b className="text-amber-300">&ldquo;Admin Đảo Phim tặng VIP chặn quảng cáo&rdquo;</b> khi vào web (mỗi người tối đa 1 lần/ngày).
        Quà chỉ chặn quảng cáo — không đổi gói VIP, huy hiệu hay số dư của ai, hết giờ tự trở lại bình thường.
      </p>
      <div className={`text-sm font-bold rounded-xl px-4 py-3 border ${ph === 'live' && cfg.enabled ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-300'}`}>
        Trạng thái: {statusText}
      </div>
      <PuToggle on={cfg.enabled} onClick={() => set({ enabled: !cfg.enabled })} label="Bật quà tặng VIP chặn QC" hint="Tắt để dừng ngay (quảng cáo hiện lại, thông báo ẩn)" />
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-slate-300">Tiêu đề thông báo</label>
        <input value={cfg.title} maxLength={120} onChange={e => set({ title: e.target.value })} className="admin-input w-full" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-slate-300">Lời nhắn</label>
        <textarea rows={3} value={cfg.message} maxLength={600} onChange={e => set({ message: e.target.value })} className="admin-input w-full" />
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        {dt('announceFrom', 'Báo trước từ (giờ VN)', 'Từ lúc này hiện thông báo kèm đếm ngược tới giờ bắt đầu.')}
        {dt('startAt', 'Bắt đầu miễn QC (giờ VN)', 'Quảng cáo tắt từ lúc này.')}
        {dt('endAt', 'Kết thúc (giờ VN)', 'Quảng cáo hiện lại từ lúc này.')}
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-slate-300">Tặng cho</label>
        <div className="grid sm:grid-cols-2 gap-2">
          {([['members', '👥 Mọi thành viên đã đăng nhập', 'Khách được mời đăng nhập để nhận'], ['everyone', '🌍 Tất cả mọi người', 'Cả khách chưa đăng nhập cũng không thấy QC']] as const).map(([v, l, h]) => (
            <button key={v} type="button" onClick={() => set({ audience: v })}
              className={`text-left px-4 py-3 rounded-xl border transition-all ${cfg.audience === v ? 'bg-orange-500/15 border-orange-500/60' : 'bg-slate-800/60 border-slate-700/40 hover:border-slate-600'}`}>
              <span className={`block text-sm font-bold ${cfg.audience === v ? 'text-orange-300' : 'text-slate-300'}`}>{l}</span>
              <span className="block text-xs text-slate-500 mt-0.5">{h}</span>
            </button>
          ))}
        </div>
      </div>
      <PuToggle on={cfg.showPopup} onClick={() => set({ showPopup: !cfg.showPopup })} label="Hiện thông báo khi vào web" hint="Tắt thì vẫn tặng miễn QC nhưng không hiện popup" />
      <div className="flex flex-wrap gap-3 items-center">
        <button onClick={save} disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-bold rounded-xl transition-colors w-fit">
          <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu quà tặng VIP'}
        </button>
        <span className="text-xs text-slate-500">Xem thử đúng như người xem: mở web bằng tài khoản thành viên thường hoặc cửa sổ ẩn danh.</span>
      </div>
    </div>
  );
}

function PuToggle({ on, onClick, label, hint }: { on: boolean; onClick: () => void; label: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-slate-800/60 border border-slate-700/40 rounded-xl px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-white">{label}</p>
        {hint && <p className="text-xs text-slate-500 mt-0.5">{hint}</p>}
      </div>
      <button type="button" onClick={onClick} aria-pressed={on} aria-label={label}
        className={`relative w-12 h-6 shrink-0 rounded-full transition-colors ${on ? 'bg-orange-500' : 'bg-slate-600'}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-6' : ''}`} />
      </button>
    </div>
  );
}

function PopunderPanel({ cfg, setCfg, links, setLinks, saving, onSave, onReset }: {
  cfg: PopunderConfig; setCfg: React.Dispatch<React.SetStateAction<PopunderConfig>>;
  links: string; setLinks: (v: string) => void; saving: boolean; onSave: () => void; onReset: () => void;
}) {
  const set = (p: Partial<PopunderConfig>) => setCfg(c => ({ ...c, ...p }));
  const numIn = (k: 'delaySec' | 'cooldownMin' | 'maxPerDay', min: number, max: number) => (
    <input type="number" min={min} max={max} value={cfg[k]}
      onChange={e => set({ [k]: Math.min(max, Math.max(min, parseInt(e.target.value) || 0)) } as any)}
      className="admin-input w-32" />
  );
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-slate-400">
        Quảng cáo mở trong <b className="text-slate-200">tab riêng</b>, người xem vẫn ở lại xem phim.
        Luôn miễn cho <span className="text-orange-400 font-bold">Admin</span> và tài khoản <span className="text-amber-300 font-bold">VIP</span> còn hạn.
      </p>
      <div className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 leading-relaxed">
        Trình duyệt mới không cho web đẩy tab mới ra sau, nên kiểu <b>&ldquo;Tab QC nằm phía sau&rdquo;</b> làm như các mạng QC: khi người xem bấm vào 1 liên kết trong web (phim, thể loại…),
        trang họ muốn xem mở ở <b>tab mới ngay trước mặt</b>, còn tab cũ (phía sau) chuyển sang QC. Bấm vào chỗ trống hay vào video thì không bật QC.
        Bật cùng lúc Click QC và Popunder thì mỗi cú bấm chỉ mở tối đa 1 tab.
      </div>

      <PuToggle on={cfg.enabled} onClick={() => set({ enabled: !cfg.enabled })} label="Trạng thái Popunder" hint="Bật để chạy popunder trên web" />

      <div className="flex gap-2">
        {([['link', '🔗 Link QC'], ['script', '🧩 Mã mạng QC']] as const).map(([m, l]) => (
          <button key={m} type="button" onClick={() => set({ mode: m })}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${cfg.mode === m ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}>{l}</button>
        ))}
      </div>

      {cfg.mode === 'link' && (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-slate-300">Kiểu mở</label>
          <div className="grid sm:grid-cols-2 gap-2">
            {([['under', '⬇️ Tab QC nằm phía sau', 'Popunder thật — khi bấm liên kết trong web'], ['front', '⬆️ Tab QC mở phía trước', 'Bấm bất kỳ đâu — giống Click QC']] as const).map(([v, l, h]) => (
              <button key={v} type="button" onClick={() => set({ openStyle: v })}
                className={`text-left px-4 py-3 rounded-xl border transition-all ${cfg.openStyle === v ? 'bg-orange-500/15 border-orange-500/60' : 'bg-slate-800/60 border-slate-700/40 hover:border-slate-600'}`}>
                <span className={`block text-sm font-bold ${cfg.openStyle === v ? 'text-orange-300' : 'text-slate-300'}`}>{l}</span>
                <span className="block text-xs text-slate-500 mt-0.5">{h}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {cfg.mode === 'link' ? (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-slate-300">Link QC (mỗi dòng 1 link)</label>
          <p className="text-xs text-slate-500">Có nhiều link thì mỗi lần mở chọn ngẫu nhiên 1 link.</p>
          <textarea rows={4} value={links} onChange={e => setLinks(e.target.value)} placeholder={'https://...\nhttps://...'} className="admin-input w-full font-mono text-xs" />
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-slate-300">Mã popunder của mạng QC</label>
          <p className="text-xs text-slate-500">
            Dán nguyên đoạn mã (có thẻ &lt;script&gt;) mà mạng QC đưa cho bạn. Mã chỉ chạy 1 lần mỗi lượt vào web, sau thời gian chờ bên dưới, không chạy ở các trang loại trừ và với tài khoản được miễn.
            Tần suất mở do mạng QC quyết định (chỉnh trong bảng điều khiển của họ); một khi mã đã chạy, nó có thể vẫn hoạt động khi người xem chuyển sang trang loại trừ cho tới khi tải lại trang.
            Chỉ dán mã từ mạng QC bạn tin tưởng.
          </p>
          <textarea rows={6} value={cfg.script} onChange={e => set({ script: e.target.value })} placeholder={'<script type="text/javascript" src="//..."></script>'} className="admin-input w-full font-mono text-xs" />
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-slate-300">Chờ khi vào web (giây)</label>
          {numIn('delaySec', 0, 3600)}
          <p className="text-xs text-slate-500">Người xem vào web bao lâu mới bắt đầu.</p>
        </div>
        {cfg.mode === 'link' && <>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-300">Cách nhau (phút)</label>
            {numIn('cooldownMin', 1, 1440)}
            <p className="text-xs text-slate-500">Tối thiểu giữa 2 lần mở.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-300">Tối đa mỗi ngày</label>
            {numIn('maxPerDay', 0, 100)}
            <p className="text-xs text-slate-500">Mỗi trình duyệt. 0 = không giới hạn.</p>
          </div>
        </>}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <PuToggle on={cfg.desktop} onClick={() => set({ desktop: !cfg.desktop })} label="Chạy trên máy tính" />
        <PuToggle on={cfg.mobile} onClick={() => set({ mobile: !cfg.mobile })} label="Chạy trên điện thoại" />
        <PuToggle on={cfg.skipLoggedIn} onClick={() => set({ skipLoggedIn: !cfg.skipLoggedIn })} label="Miễn cho thành viên đã đăng nhập" hint="Chỉ khách chưa đăng nhập mới thấy" />
        {cfg.mode === 'link' && cfg.openStyle === 'front' && <PuToggle on={cfg.skipPlayer} onClick={() => set({ skipPlayer: !cfg.skipPlayer })} label="Không mở khi bấm vào video" hint="Bấm play / tua không bật QC" />}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-slate-300">Trang không chạy popunder (mỗi dòng 1 đường dẫn)</label>
        <p className="text-xs text-slate-500">Đường dẫn bắt đầu bằng… Ví dụ <code>/mua-vip</code>, <code>/watch</code> (mọi trang xem phim), <code>/</code> (chỉ trang chủ).</p>
        <textarea rows={6} value={cfg.excludePaths} onChange={e => set({ excludePaths: e.target.value })} className="admin-input w-full font-mono text-xs" />
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={onSave} disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-bold rounded-xl transition-colors w-fit">
          <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu cài đặt Popunder'}
        </button>
        <button onClick={onReset} type="button" className="px-4 py-2.5 rounded-xl border border-slate-600 text-slate-300 text-sm font-semibold hover:border-slate-500">
          Xoá bộ đếm trên máy này
        </button>
      </div>
      <p className="text-xs text-slate-500 -mt-2">Muốn tự thử: đăng xuất (vì Admin được miễn) hoặc mở cửa sổ ẩn danh, rồi bấm vào trang sau thời gian chờ.</p>
    </div>
  );
}

function AdsSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [banners, setBanners] = useState<AdBannerData[]>([]);
  const [popups, setPopups] = useState<PopupAdData[]>([]);
  const [tab, setTab] = useState<'banner' | 'popup' | 'click' | 'popunder' | 'gift'>('banner');

  // Click-ad config
  const [clickCfg, setClickCfg] = useState<ClickAdConfig>({ ...DEFAULT_CLICK_AD });
  const [clickSaving, setClickSaving] = useState(false);

  useEffect(() => {
    getClickAdConfig().then(setClickCfg);
  }, []);

  const saveClickCfg = async () => {
    setClickSaving(true);
    try {
      await saveClickAdConfig(clickCfg);
      onToast('Đã lưu cài đặt Click QC!', 'success');
    } catch { onToast('Lỗi khi lưu!', 'error'); }
    setClickSaving(false);
  };

  // Popunder config
  const [puCfg, setPuCfg] = useState<PopunderConfig>({ ...DEFAULT_POPUNDER });
  const [puLinks, setPuLinks] = useState('');
  const [puSaving, setPuSaving] = useState(false);
  useEffect(() => { getPopunderConfig().then(c => { setPuCfg(c); setPuLinks(c.links.join('\n')); }); }, []);
  const savePu = async () => {
    const links = puLinks.split(/\s+/).map(s => s.trim()).filter(Boolean);
    const bad = links.filter(l => !/^https?:\/\//i.test(l));
    if (bad.length) { onToast('Link không hợp lệ (phải bắt đầu bằng https://): ' + bad[0], 'error'); return; }
    if (puCfg.enabled && puCfg.mode === 'link' && !links.length) { onToast('Nhập ít nhất 1 link QC', 'error'); return; }
    if (puCfg.enabled && puCfg.mode === 'script' && !/<script/i.test(puCfg.script)) { onToast('Mã của mạng QC phải có thẻ <script>', 'error'); return; }
    setPuSaving(true);
    try { await savePopunderConfig({ ...puCfg, links }); onToast('Đã lưu cài đặt Popunder!', 'success'); }
    catch { onToast('Lỗi khi lưu! (cần đăng nhập tài khoản admin)', 'error'); }
    setPuSaving(false);
  };
  const resetPuCounter = () => {
    try { localStorage.removeItem('dp_pu_last'); localStorage.removeItem('dp_pu_day'); sessionStorage.removeItem('dp_pu_start'); } catch {}
    onToast('Đã xoá bộ đếm trên trình duyệt này', 'success');
  };

  // Banner form
  const [showBannerForm, setShowBannerForm] = useState(false);
  const [bannerForm, setBannerForm] = useState({ ...BANNER_DEFAULTS });
  const [editBannerId, setEditBannerId] = useState<string | null>(null);

  // Popup form
  const [showPopupForm, setShowPopupForm] = useState(false);
  const [popupForm, setPopupForm] = useState({ ...POPUP_DEFAULTS });
  const [editPopupId, setEditPopupId] = useState<string | null>(null);

  // Realtime listeners từ Firestore
  useEffect(() => {
    const qB = query(collection(db, 'ad_banners'), orderBy('createdAt', 'desc'));
    const unsubB = onSnapshot(qB, snap => {
      setBanners(snap.docs.map(d => ({ id: d.id, ...d.data() } as AdBannerData)));
    });
    const qP = query(collection(db, 'popup_ads'), orderBy('createdAt', 'desc'));
    const unsubP = onSnapshot(qP, snap => {
      setPopups(snap.docs.map(d => ({ id: d.id, ...d.data() } as PopupAdData)));
    });
    return () => { unsubB(); unsubP(); };
  }, []);

  // ── Banner handlers ──────────────────────────────────────────────────────────
  const submitBanner = async () => {
    if (!bannerForm.mediaUrl.trim()) { onToast('Vui lòng nhập URL media (GIF/MP4)', 'error'); return; }
    if (!bannerForm.linkUrl.trim()) { onToast('Vui lòng nhập link chuyển trang', 'error'); return; }
    try {
      if (editBannerId) {
        await updateAdBanner(editBannerId, bannerForm);
        onToast('Đã cập nhật banner QC!', 'success');
      } else {
        await createAdBanner({ ...bannerForm, createdAt: Date.now() });
        onToast('Đã thêm banner QC!', 'success');
      }
      setBannerForm({ ...BANNER_DEFAULTS });
      setEditBannerId(null);
      setShowBannerForm(false);
    } catch { onToast('Lỗi khi lưu banner!', 'error'); }
  };

  const deleteBanner = async (id: string) => {
    if (!confirm('Xóa banner QC này?')) return;
    try { await deleteAdBanner(id); onToast('Đã xóa banner QC!', 'success'); }
    catch { onToast('Lỗi khi xóa!', 'error'); }
  };

  const toggleBanner = async (b: AdBannerData) => {
    try { await updateAdBanner(b.id, { active: !b.active }); } catch {}
  };

  const editBanner = (b: AdBannerData) => {
    setBannerForm({ title: b.title, mediaUrl: b.mediaUrl, mediaType: b.mediaType, linkUrl: b.linkUrl, position: b.position, active: b.active });
    setEditBannerId(b.id);
    setShowBannerForm(true);
  };

  // ── Popup handlers ────────────────────────────────────────────────────────────
  const submitPopup = async () => {
    if (!popupForm.mediaUrl.trim()) { onToast('Vui lòng nhập URL media (GIF/MP4)', 'error'); return; }
    if (!popupForm.linkUrl.trim()) { onToast('Vui lòng nhập link chuyển trang', 'error'); return; }
    try {
      if (editPopupId) {
        await updatePopupAd(editPopupId, popupForm);
        onToast('Đã cập nhật popup QC!', 'success');
      } else {
        await createPopupAd({ ...popupForm, createdAt: Date.now() });
        onToast('Đã thêm popup QC!', 'success');
      }
      setPopupForm({ ...POPUP_DEFAULTS });
      setEditPopupId(null);
      setShowPopupForm(false);
    } catch { onToast('Lỗi khi lưu popup!', 'error'); }
  };

  const deletePopup = async (id: string) => {
    if (!confirm('Xóa popup QC này?')) return;
    try { await deletePopupAd(id); onToast('Đã xóa popup QC!', 'success'); }
    catch { onToast('Lỗi khi xóa!', 'error'); }
  };

  const togglePopup = async (p: PopupAdData) => {
    try { await updatePopupAd(p.id, { active: !p.active }); } catch {}
  };

  const editPopup = (p: PopupAdData) => {
    setPopupForm({ title: p.title, mediaUrl: p.mediaUrl, mediaType: p.mediaType, linkUrl: p.linkUrl, active: p.active });
    setEditPopupId(p.id);
    setShowPopupForm(true);
  };

  const POSITION_LABELS: Record<string, string> = {
    top: '⬆️ Trên trang',
    bottom: '⬇️ Dưới trang',
    middle: '↕️ Giữa trang',
    sticky: '📌 Catfish cố định cuối màn hình (PC & Mobile)',
    under_video: '🎬 Dưới video (trang xem phim)',
    header: '🔝 Trên cùng (dính Header)',
    left: '◀️ Sidebar trái',
    right: '▶️ Sidebar phải',
  };

  return (
    <SectionCard title="Quản lý Quảng cáo (QC)" icon={Megaphone} color="orange">

      {/* Tab switcher */}
      <div className="flex gap-2 mb-5">
        <button
          onClick={() => setTab('banner')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${tab === 'banner' ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
        >
          🖼️ Banner QC ({banners.length})
        </button>
        <button
          onClick={() => setTab('popup')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${tab === 'popup' ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
        >
          🪟 Popup QC ({popups.length})
        </button>
        <button
          onClick={() => setTab('click')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${tab === 'click' ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
        >
          👆 Click QC
        </button>
        <button
          onClick={() => setTab('popunder')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${tab === 'popunder' ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
        >
          🗂️ Popunder
        </button>
        <button
          onClick={() => setTab('gift')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${tab === 'gift' ? 'bg-orange-500/20 border-orange-500/60 text-orange-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
        >
          🎁 Tặng VIP
        </button>
      </div>

      {tab === 'gift' && <VipGiftPanel onToast={onToast} />}

      {/* ── POPUNDER TAB ──────────────────────────────────────────────────────── */}
      {tab === 'popunder' && (
        <PopunderPanel cfg={puCfg} setCfg={setPuCfg} links={puLinks} setLinks={setPuLinks} saving={puSaving} onSave={savePu} onReset={resetPuCounter} />
      )}

      {/* ── CLICK AD TAB ──────────────────────────────────────────────────────── */}
      {tab === 'click' && (
        <div className="flex flex-col gap-5">
          <p className="text-sm text-slate-400">
            Khi user click vào bất kỳ đâu trên trang sẽ mở link QC trong tab mới. Tài khoản <span className="text-orange-400 font-bold">Admin</span> không bị ảnh hưởng.
          </p>

          {/* Bật/tắt */}
          <div className="flex items-center justify-between bg-slate-800/60 border border-slate-700/40 rounded-xl px-4 py-3">
            <div>
              <p className="text-sm font-bold text-white">Trạng thái Click QC</p>
              <p className="text-xs text-slate-500 mt-0.5">Bật để kích hoạt quảng cáo ẩn khi click</p>
            </div>
            <button
              onClick={() => setClickCfg(c => ({ ...c, enabled: !c.enabled }))}
              className={`relative w-12 h-6 rounded-full transition-colors ${clickCfg.enabled ? 'bg-orange-500' : 'bg-slate-600'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${clickCfg.enabled ? 'translate-x-6' : ''}`} />
            </button>
          </div>

          {/* Link QC 1 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-300">Link QC 1 (URL mở khi click)</label>
            <p className="text-xs text-slate-500">Ví dụ: https://omg10.com/4/10101260</p>
            <input
              type="url"
              value={clickCfg.link}
              onChange={e => setClickCfg(c => ({ ...c, link: e.target.value }))}
              placeholder="https://..."
              className="admin-input w-full"
            />
          </div>

          {/* Cooldown link 1 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-300">Thời gian chờ Link QC 1 (giây)</label>
            <p className="text-xs text-slate-500">Sau khi hiện QC, phải chờ bao lâu trước khi hiện lại. Mặc định: 60 giây</p>
            <input
              type="number"
              min={5}
              max={3600}
              value={clickCfg.cooldown}
              onChange={e => setClickCfg(c => ({ ...c, cooldown: Math.max(5, parseInt(e.target.value) || 60) }))}
              className="admin-input w-40"
            />
          </div>

          {/* Link QC 2 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-300">Link QC 2 (tùy chọn)</label>
            <p className="text-xs text-slate-500">Chạy độc lập với Link QC 1, có thời gian chờ riêng bên dưới. Để trống nếu chỉ dùng 1 link.</p>
            <input
              type="url"
              value={clickCfg.link2 || ''}
              onChange={e => setClickCfg(c => ({ ...c, link2: e.target.value }))}
              placeholder="https://..."
              className="admin-input w-full"
            />
          </div>

          {/* Cooldown link 2 */}
          {!!clickCfg.link2?.trim() && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-300">Thời gian chờ Link QC 2 (giây)</label>
              <p className="text-xs text-slate-500">Riêng cho Link QC 2, không liên quan đến thời gian chờ của Link QC 1.</p>
              <input
                type="number"
                min={5}
                max={3600}
                value={clickCfg.cooldown2 ?? 60}
                onChange={e => setClickCfg(c => ({ ...c, cooldown2: Math.max(5, parseInt(e.target.value) || 60) }))}
                className="admin-input w-40"
              />
            </div>
          )}

          {/* Lưu */}
          <button
            onClick={saveClickCfg}
            disabled={clickSaving}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white font-bold rounded-xl transition-colors w-fit"
          >
            <Save size={15} />
            {clickSaving ? 'Đang lưu...' : 'Lưu cài đặt Click QC'}
          </button>

          {/* Preview */}
          {(clickCfg.link || clickCfg.link2) && (
            <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4 text-sm flex flex-col gap-2">
              {clickCfg.link && (
                <div>
                  <p className="text-slate-400 mb-1">🔗 Link QC 1:</p>
                  <a href={clickCfg.link} target="_blank" rel="noopener" className="text-orange-400 hover:text-orange-300 break-all font-mono text-xs">
                    {clickCfg.link}
                  </a>
                </div>
              )}
              {clickCfg.link2 && (
                <div>
                  <p className="text-slate-400 mb-1">🔗 Link QC 2:</p>
                  <a href={clickCfg.link2} target="_blank" rel="noopener" className="text-orange-400 hover:text-orange-300 break-all font-mono text-xs">
                    {clickCfg.link2}
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── BANNER TAB ────────────────────────────────────────────────────────── */}
      {tab === 'banner' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-slate-400">
              Banner GIF/MP4 tích hợp link, hiển thị trong trang. &nbsp;
              <span className="text-emerald-400">{banners.filter(b => b.active).length} đang bật</span>
            </p>
            <button
              onClick={() => { setBannerForm({ ...BANNER_DEFAULTS }); setEditBannerId(null); setShowBannerForm(v => !v); }}
              className="btn-primary flex items-center gap-2 text-sm py-2"
            >
              {showBannerForm ? <X size={15} /> : <Plus size={15} />}
              {showBannerForm ? 'Đóng' : 'Thêm banner'}
            </button>
          </div>

          <div className="bg-orange-600/5 border border-orange-600/20 rounded-xl px-4 py-3 text-[12px] text-orange-300/80">
            🪟 Popup <strong>"Đối tác tài trợ"</strong> hiện khi mở web (1 lần/phiên), lấy <strong>tất cả banner đang bật</strong> (tối đa 12) trong mục <strong>Popup quảng cáo</strong> bên dưới, xếp lưới 2 cột (PC 3 cột khi từ 5 banner), nhiều thì cuộn được. Nên dùng <strong>ảnh vuông 1:1</strong> (VD 600×600). Banner ở vị trí <strong>Catfish</strong> vẫn dính cuối màn hình như cũ.
          </div>
          <div className="bg-orange-600/5 border border-orange-600/20 rounded-xl px-4 py-3 text-[12px] text-orange-300/80">
            🔝 Vị trí <strong>"Trên cùng, dính phía trên Header"</strong> là 1 thanh mỏng (~36–44px) nằm ngay phía trên logo/menu, hiện trên <strong>mọi trang</strong>. Chỉ hiện <strong>1 banner</strong> ở vị trí này (nếu bật nhiều cái cùng lúc, cái mới nhất được ưu tiên). Nên dùng ảnh dạng thanh ngang dài, chữ to rõ vì chiều cao rất mỏng.
          </div>

          {showBannerForm && (
            <div className="bg-slate-800/40 border border-orange-500/20 rounded-2xl p-5 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">{editBannerId ? '✏️ Sửa banner QC' : '➕ Thêm banner QC mới'}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 font-semibold mb-1 block">Loại media</label>
                  <select
                    value={bannerForm.mediaType}
                    onChange={e => setBannerForm(f => ({ ...f, mediaType: e.target.value as 'gif' | 'mp4' | 'image' }))}
                    className="input-field text-sm"
                  >
                    <option value="image">🖼️ Ảnh (JPG/PNG/WEBP)</option>
                    <option value="gif">✨ GIF (ảnh động)</option>
                    <option value="mp4">🎬 MP4 (video)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-semibold mb-1 block">Vị trí hiển thị</label>
                  <select
                    value={bannerForm.position}
                    onChange={e => setBannerForm(f => ({ ...f, position: e.target.value as AdBannerData['position'] }))}
                    className="input-field text-sm"
                  >
                    <option value="header">🔝 Trên cùng, dính phía trên Header (mọi trang, PC & Mobile)</option>
                    <option value="top">⬆️ Trên trang (mọi trang: ngay dưới logo/header, trước cả nội dung phim)</option>
                    <option value="middle">↕️ Giữa trang (giữa các section)</option>
                    <option value="bottom">⬇️ Dưới trang (Trang chủ: sau danh sách phim · Chi tiết phim & Xem phim: cuối trang)</option>
                    <option value="under_video">🎬 Dưới video (trang xem phim, ngay dưới khung phát)</option>
                    <option value="sticky">📌 Catfish cố định cuối màn hình (PC &amp; Mobile)</option>
                    <option value="left">◀️ Sidebar TRÁI (cố định hai bên màn hình, cả Mobile & PC)</option>
                    <option value="right">▶️ Sidebar PHẢI (cố định hai bên màn hình, cả Mobile & PC)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên banner (để nhận diện)</label>
                <input
                  value={bannerForm.title}
                  onChange={e => setBannerForm(f => ({ ...f, title: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="VD: Banner tháng 4, QC game..."
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  URL media ({bannerForm.mediaType === 'mp4' ? 'link .mp4' : 'link .gif'})
                  <span className="text-[10px] text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">Bắt buộc</span>
                </label>
                <input
                  value={bannerForm.mediaUrl}
                  onChange={e => setBannerForm(f => ({ ...f, mediaUrl: e.target.value }))}
                  className="input-field text-sm"
                  placeholder={bannerForm.mediaType === 'mp4' ? 'https://example.com/ad.mp4' : bannerForm.mediaType === 'gif' ? 'https://example.com/ad.gif' : 'https://example.com/banner.jpg'}
                />
                <p className="text-[11px] text-slate-600 mt-1">Dán link trực tiếp tới file GIF hoặc MP4 (CDN, hosting, v.v.)</p>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  Link chuyển trang khi ấn vào
                  <span className="text-[10px] text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">Bắt buộc</span>
                </label>
                <input
                  value={bannerForm.linkUrl}
                  onChange={e => setBannerForm(f => ({ ...f, linkUrl: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="https://example.com/..."
                />
              </div>

              {/* Preview */}
              {bannerForm.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700/40 bg-slate-900">
                  <p className="text-[10px] text-slate-500 px-3 pt-2 pb-1">👁️ Xem trước:</p>
                  {bannerForm.mediaType === 'mp4' ? (
                    <video src={bannerForm.mediaUrl} autoPlay loop muted playsInline className="w-full max-h-40 object-contain" />
                  ) : (
                    <img src={bannerForm.mediaUrl} alt="preview" className="w-full max-h-40 object-contain" />
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button onClick={submitBanner} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
                  <Check size={16} /> {editBannerId ? 'Cập nhật banner' : 'Thêm banner'}
                </button>
                <button onClick={() => { setShowBannerForm(false); setBannerForm({ ...BANNER_DEFAULTS }); setEditBannerId(null); }} className="btn-icon px-4 text-sm text-slate-400">
                  Hủy
                </button>
              </div>
            </div>
          )}

          {banners.length > 0 ? (
            <div className="flex flex-col gap-2">
              {banners.map(b => (
                <div key={b.id} className={`flex items-center gap-3 p-3 border rounded-xl transition-all ${b.active ? 'bg-slate-800/40 border-slate-700/30' : 'bg-slate-900/40 border-slate-800/30 opacity-60'}`}>
                  {/* Thumbnail */}
                  <div className="w-16 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-slate-700/40">
                    {b.mediaUrl ? (
                      b.mediaType === 'mp4'
                        ? <video src={b.mediaUrl} muted className="w-full h-full object-cover" />
                        : <img src={b.mediaUrl} alt={b.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600"><MonitorPlay size={14} /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white truncate">{b.title || 'Banner QC'}</span>
                      <span className="text-[10px] font-bold bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded">{b.mediaType.toUpperCase()}</span>
                      <span className="text-[10px] text-slate-500">{POSITION_LABELS[b.position]}</span>
                      {!b.active && <span className="text-[10px] font-black text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded">TẮT</span>}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">🔗 {b.linkUrl}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => editBanner(b)} className="btn-icon p-2.5 hover:border-orange-500/40 hover:text-orange-400" title="Sửa"><Edit3 size={14} /></button>
                    <button onClick={() => toggleBanner(b)} className={`btn-icon p-2.5 ${b.active ? 'text-emerald-400' : 'text-slate-500 hover:text-emerald-400'}`} title={b.active ? 'Tắt' : 'Bật'}>{b.active ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                    <button onClick={() => deleteBanner(b.id)} className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400" title="Xóa"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-600">
              <Megaphone size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Chưa có banner QC nào.</p>
              <p className="text-xs mt-1">Nhấn "Thêm banner" để bắt đầu.</p>
            </div>
          )}
        </div>
      )}

      {/* ── POPUP TAB ─────────────────────────────────────────────────────────── */}
      {tab === 'popup' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-slate-400">
              Popup xuất hiện <span className="text-green-400 font-bold">1 lần</span> khi người dùng bấm vào phim muốn xem. &nbsp;
              <span className="text-emerald-400">{popups.filter(p => p.active).length} đang bật</span>
            </p>
            <button
              onClick={() => { setPopupForm({ ...POPUP_DEFAULTS }); setEditPopupId(null); setShowPopupForm(v => !v); }}
              className="btn-primary flex items-center gap-2 text-sm py-2"
            >
              {showPopupForm ? <X size={15} /> : <Plus size={15} />}
              {showPopupForm ? 'Đóng' : 'Thêm popup'}
            </button>
          </div>

          <div className="bg-green-600/5 border border-green-600/20 rounded-xl px-4 py-3 text-[12px] text-green-300/80">
            ℹ️ Popup <strong>"Đối tác tài trợ"</strong> hiện <strong>1 lần mỗi phiên</strong> khi mở web. Hiện <strong>tất cả popup đang bật</strong> (tối đa 12) cùng lúc trong 1 hộp, xếp lưới, mới thêm hiện trước. Muốn ẩn bớt thì tắt popup đó.
          </div>

          {showPopupForm && (
            <div className="bg-slate-800/40 border border-orange-500/20 rounded-2xl p-5 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">{editPopupId ? '✏️ Sửa popup QC' : '➕ Thêm popup QC mới'}</h3>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Loại media</label>
                <select
                  value={popupForm.mediaType}
                  onChange={e => setPopupForm(f => ({ ...f, mediaType: e.target.value as 'gif' | 'mp4' | 'image' }))}
                  className="input-field text-sm"
                >
                  <option value="image">🖼️ Ảnh (JPG/PNG/WEBP)</option>
                  <option value="gif">✨ GIF (ảnh động)</option>
                  <option value="mp4">🎬 MP4 (video)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên popup (để nhận diện)</label>
                <input
                  value={popupForm.title}
                  onChange={e => setPopupForm(f => ({ ...f, title: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="VD: QC tháng 4, Quảng cáo game..."
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  URL media ({popupForm.mediaType === 'mp4' ? 'link .mp4' : 'link .gif'})
                  <span className="text-[10px] text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">Bắt buộc</span>
                </label>
                <input
                  value={popupForm.mediaUrl}
                  onChange={e => setPopupForm(f => ({ ...f, mediaUrl: e.target.value }))}
                  className="input-field text-sm"
                  placeholder={popupForm.mediaType === 'mp4' ? 'https://example.com/popup.mp4' : popupForm.mediaType === 'gif' ? 'https://example.com/popup.gif' : 'https://example.com/popup.jpg'}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  Link chuyển trang khi ấn vào popup
                  <span className="text-[10px] text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">Bắt buộc</span>
                </label>
                <input
                  value={popupForm.linkUrl}
                  onChange={e => setPopupForm(f => ({ ...f, linkUrl: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="https://example.com/..."
                />
              </div>

              {/* Preview */}
              {popupForm.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700/40 bg-slate-900">
                  <p className="text-[10px] text-slate-500 px-3 pt-2 pb-1">👁️ Xem trước:</p>
                  {popupForm.mediaType === 'mp4' ? (
                    <video src={popupForm.mediaUrl} autoPlay loop muted playsInline className="w-full max-h-48 object-contain" />
                  ) : (
                    <img src={popupForm.mediaUrl} alt="preview" className="w-full max-h-48 object-contain" />
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button onClick={submitPopup} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
                  <Check size={16} /> {editPopupId ? 'Cập nhật popup' : 'Thêm popup'}
                </button>
                <button onClick={() => { setShowPopupForm(false); setPopupForm({ ...POPUP_DEFAULTS }); setEditPopupId(null); }} className="btn-icon px-4 text-sm text-slate-400">
                  Hủy
                </button>
              </div>
            </div>
          )}

          {popups.length > 0 ? (
            <div className="flex flex-col gap-2">
              {popups.map((p, idx) => (
                <div key={p.id} className={`flex items-center gap-3 p-3 border rounded-xl transition-all ${p.active ? 'bg-slate-800/40 border-slate-700/30' : 'bg-slate-900/40 border-slate-800/30 opacity-60'}`}>
                  {/* Thumbnail */}
                  <div className="w-16 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-slate-700/40">
                    {p.mediaUrl ? (
                      p.mediaType === 'mp4'
                        ? <video src={p.mediaUrl} muted className="w-full h-full object-cover" />
                        : <img src={p.mediaUrl} alt={p.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600"><MonitorPlay size={14} /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {idx === 0 && p.active && <span className="text-[10px] font-black bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">ĐANG DÙNG</span>}
                      <span className="text-sm font-bold text-white truncate">{p.title || 'Popup QC'}</span>
                      <span className="text-[10px] font-bold bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded">{p.mediaType.toUpperCase()}</span>
                      {!p.active && <span className="text-[10px] font-black text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded">TẮT</span>}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">🔗 {p.linkUrl}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => editPopup(p)} className="btn-icon p-2.5 hover:border-orange-500/40 hover:text-orange-400" title="Sửa"><Edit3 size={14} /></button>
                    <button onClick={() => togglePopup(p)} className={`btn-icon p-2.5 ${p.active ? 'text-emerald-400' : 'text-slate-500 hover:text-emerald-400'}`} title={p.active ? 'Tắt' : 'Bật'}>{p.active ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                    <button onClick={() => deletePopup(p.id)} className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400" title="Xóa"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-600">
              <MonitorPlay size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Chưa có popup QC nào.</p>
              <p className="text-xs mt-1">Nhấn "Thêm popup" để bắt đầu.</p>
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}



// ── VipSection ────────────────────────────────────────────────────────────────
function VipSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [prices, setPrices] = useState<VipPrices>({ ...DEFAULT_VIP_PRICES });
  const [saving, setSaving] = useState(false);

  useEffect(() => { getVipPrices().then(setPrices); }, []);

  const save = async () => {
    setSaving(true);
    try {
      await saveVipPrices(prices);
      onToast('Đã lưu giá VIP!', 'success');
    } catch (e) { onToast(describeFirebaseError(e), 'error'); }
    setSaving(false);
  };

  return (
    <SectionCard title="Gói VIP · Chặn Quảng Cáo" icon={Crown} color="orange">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-slate-400">
          User mua VIP bằng số dư tài khoản sẽ được <span className="text-amber-400 font-bold">tắt hoàn toàn quảng cáo</span> trong thời hạn gói.
          Admin luôn miễn QC. Thay đổi giá có hiệu lực ngay.
        </p>

        <div className="grid grid-cols-1 gap-3">
          {(['UVIP', 'SVIP', 'SSVIP'] as const).map(tier => {
            const meta = VIP_META[tier];
            return (
              <div key={tier} className="flex items-center gap-4 bg-slate-800/60 border border-slate-700/40 rounded-xl px-4 py-3">
                <div className="flex-1">
                  <p className={`text-sm font-black ${meta.color} flex items-center gap-2`}>
                    <span>{meta.icon}</span> {tier}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Chặn QC · {meta.days} ngày</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={prices[tier]}
                    onChange={e => setPrices(p => ({ ...p, [tier]: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="admin-input w-32 text-right"
                  />
                  <span className="text-xs text-slate-500">₫</span>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-white font-bold rounded-xl transition-colors w-fit"
        >
          <Save size={15} />
          {saving ? 'Đang lưu...' : 'Lưu giá VIP'}
        </button>

        <div className="bg-slate-800/40 border border-amber-500/20 rounded-xl p-4 text-xs text-slate-500 flex flex-col gap-1">
          <p className="font-bold text-amber-400 mb-1">📌 Lưu ý</p>
          <p>• Giá VIP tính bằng VNĐ, trừ từ số dư tài khoản người dùng.</p>
          <p>• Người dùng nạp tiền qua thẻ cào, sau đó dùng số dư để mua gói.</p>
          <p>• Gói VIP cộng dồn thời gian nếu user còn VIP hạn cũ.</p>
          <p>• Admin luôn được miễn QC, không cần mua VIP.</p>
        </div>
      </div>
    </SectionCard>
  );
}

// ── VipKeysSection ────────────────────────────────────────────────────────
function VipKeysSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [keys, setKeys] = useState<VipKey[]>([]);
  const [code, setCode] = useState('');
  const [tier, setTier] = useState<VipTier>('UVIP');
  const [durationValue, setDurationValue] = useState(1);
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('day');
  const [usageMode, setUsageMode] = useState<'single' | 'limit'>('single');
  const [usageLimit, setUsageLimit] = useState(10);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'used'>('all');

  useEffect(() => {
    const unsub = subscribeVipKeys(setKeys);
    return unsub;
  }, []);

  const autoFillCode = () => setCode(generateKeyCode());

  const resetForm = () => {
    setCode(''); setTier('UVIP'); setDurationValue(1); setDurationUnit('day');
    setUsageMode('single'); setUsageLimit(10); setQuantity(1); setNote('');
  };

  const handleCreate = async () => {
    const durationMinutes = toMinutes(durationValue, durationUnit);
    const maxUses = usageMode === 'single' ? 1 : Math.max(1, usageLimit);
    const qty = Math.max(1, quantity);

    setCreating(true);

    // Tạo nhiều key cùng lúc (mỗi key 1 mã auto riêng biệt)
    if (qty > 1) {
      const res = await createVipKeysBulk({ count: qty, tier, durationMinutes, maxUses, note });
      setCreating(false);
      if (res.ok) {
        onToast(`✅ Đã tạo ${res.codes.length} key mới!`, 'success');
        resetForm();
      } else {
        onToast(res.error || 'Lỗi khi tạo key!', 'error');
      }
      return;
    }

    // Tạo 1 key (mã auto hoặc gõ tay)
    const finalCode = code.trim() || generateKeyCode();
    const res = await createVipKey({ code: finalCode, tier, durationMinutes, maxUses, note });
    setCreating(false);

    if (res.ok) {
      onToast(`✅ Đã tạo key ${finalCode}!`, 'success');
      resetForm();
    } else {
      onToast(res.error || 'Lỗi khi tạo key!', 'error');
    }
  };

  const copyCode = (c: string) => {
    navigator.clipboard?.writeText(c);
    onToast('Đã copy mã key!', 'success');
  };

  const toggleActive = async (k: VipKey) => {
    try {
      await setVipKeyActive(k.code, !k.active);
    } catch { onToast('Lỗi khi cập nhật key!', 'error'); }
  };

  const removeKey = async (c: string) => {
    if (!confirm(`Xóa key ${c}? Hành động này không thể hoàn tác.`)) return;
    try {
      await deleteVipKey(c);
      onToast('Đã xóa key.', 'success');
    } catch { onToast('Lỗi khi xóa key!', 'error'); }
  };

  const filteredKeys = keys.filter(k => {
    if (filter === 'active') return k.active && k.usedCount < k.maxUses;
    if (filter === 'used') return !k.active || k.usedCount >= k.maxUses;
    return true;
  });

  return (
    <SectionCard title="Key VIP · Chặn Quảng Cáo" icon={KeyRound} color="violet">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-slate-400">
          Tạo key để tặng VIP cho user (không cần trừ tiền). User nhập key ở trang <span className="text-violet-400 font-semibold">Mua VIP</span> để nhận thời hạn chặn QC.
          Có thể tạo key auto ngẫu nhiên hoặc gõ mã tùy ý, giới hạn dùng 1 lần hoặc theo số lượng lượt đổi.
        </p>

        {/* Form tạo key */}
        <div className="bg-slate-800/40 border border-violet-500/20 rounded-2xl p-4 flex flex-col gap-4">
          {/* Mã key */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Mã Key</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                disabled={quantity > 1}
                placeholder={quantity > 1 ? 'Tạo nhiều key → mã sẽ tự động random' : 'Để trống = tự động tạo mã ngẫu nhiên'}
                className="admin-input flex-1 font-mono tracking-wide disabled:opacity-40"
              />
              <button
                type="button"
                onClick={autoFillCode}
                disabled={quantity > 1}
                className="btn-icon px-3 flex items-center gap-1.5 text-xs font-bold hover:border-violet-500/40 hover:text-violet-400 whitespace-nowrap disabled:opacity-40"
              >
                <Shuffle size={13} /> Tạo mã auto
              </button>
            </div>
          </div>

          {/* Số lượng key muốn tạo */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Số lượng key muốn tạo cùng lúc</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={e => setQuantity(Math.min(200, Math.max(1, parseInt(e.target.value) || 1)))}
                className="admin-input w-24 text-center"
              />
              <span className="text-[11px] text-slate-500">
                {quantity > 1
                  ? `→ sẽ tạo ${quantity} mã key khác nhau, mỗi mã random riêng biệt`
                  : 'Nhập > 1 để tạo nhiều key khác nhau cùng lúc (mã auto random)'}
              </span>
            </div>
          </div>

          {/* Gói VIP */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Gói VIP cấp cho user</label>
            <div className="grid grid-cols-3 gap-2">
              {(['UVIP', 'SVIP', 'SSVIP'] as VipTier[]).map(t => {
                const meta = VIP_META[t];
                const active = tier === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTier(t)}
                    className={cn(
                      'flex flex-col items-center gap-0.5 py-2.5 rounded-xl border text-xs font-bold transition-all',
                      active ? `bg-gradient-to-r ${meta.gradient} text-white border-transparent` : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'
                    )}
                  >
                    <span>{meta.icon}</span> {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Thời hạn tùy chỉnh */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Thời hạn VIP (tùy chỉnh)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={durationValue}
                onChange={e => setDurationValue(Math.max(1, parseInt(e.target.value) || 1))}
                className="admin-input w-24 text-center"
              />
              <div className="flex flex-1 gap-1.5">
                {([
                  { v: 'minute', l: 'Phút' },
                  { v: 'hour', l: 'Giờ' },
                  { v: 'day', l: 'Ngày' },
                ] as { v: DurationUnit; l: string }[]).map(u => (
                  <button
                    key={u.v}
                    type="button"
                    onClick={() => setDurationUnit(u.v)}
                    className={cn(
                      'flex-1 text-xs font-bold py-2 rounded-lg border transition-all',
                      durationUnit === u.v ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-500 hover:border-slate-600'
                    )}
                  >
                    {u.l}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">≈ {formatDuration(toMinutes(durationValue, durationUnit))} chặn quảng cáo mỗi lượt đổi key.</p>
          </div>

          {/* Số lần sử dụng */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Số lần key được sử dụng</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUsageMode('single')}
                className={cn(
                  'py-2.5 rounded-xl border text-xs font-bold transition-all',
                  usageMode === 'single' ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'
                )}
              >
                🔒 Dùng 1 lần
              </button>
              <button
                type="button"
                onClick={() => setUsageMode('limit')}
                className={cn(
                  'py-2.5 rounded-xl border text-xs font-bold transition-all',
                  usageMode === 'limit' ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'
                )}
              >
                🔁 Theo số lượng
              </button>
            </div>
            {usageMode === 'limit' && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-slate-500">Giới hạn:</span>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={e => setUsageLimit(Math.max(1, parseInt(e.target.value) || 1))}
                  className="admin-input w-24 text-center"
                />
                <span className="text-xs text-slate-500">lượt đổi (nhiều user khác nhau có thể cùng dùng)</span>
              </div>
            )}
          </div>

          {/* Ghi chú */}
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Ghi chú (tùy chọn, chỉ admin thấy)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="VD: Tặng fanpage Facebook, sự kiện 20/10..."
              className="admin-input w-full"
            />
          </div>

          <button
            onClick={handleCreate}
            disabled={creating}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-white font-bold rounded-xl transition-colors"
          >
            <Plus size={16} />
            {creating ? 'Đang tạo...' : 'Tạo Key VIP'}
          </button>
        </div>

        {/* Danh sách key */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Danh sách key ({filteredKeys.length})</p>
            <div className="flex gap-1.5">
              {([
                { v: 'all', l: 'Tất cả' },
                { v: 'active', l: 'Còn dùng được' },
                { v: 'used', l: 'Hết lượt/Khóa' },
              ] as { v: 'all' | 'active' | 'used'; l: string }[]).map(f => (
                <button
                  key={f.v}
                  onClick={() => setFilter(f.v)}
                  className={cn(
                    'text-[11px] font-bold px-2.5 py-1.5 rounded-full border transition-all',
                    filter === f.v ? 'bg-slate-700 border-slate-600 text-white' : 'border-transparent text-slate-500 hover:text-slate-300'
                  )}
                >
                  {f.l}
                </button>
              ))}
            </div>
          </div>

          {filteredKeys.length > 0 ? (
            <div className="flex flex-col gap-2">
              {filteredKeys.map(k => {
                const meta = VIP_META[k.tier];
                const exhausted = k.usedCount >= k.maxUses;
                const usable = k.active && !exhausted;
                return (
                  <div key={k.code} className={cn(
                    'flex items-center gap-3 p-3 rounded-xl border transition-all',
                    usable ? 'bg-slate-800/40 border-violet-500/20' : 'bg-slate-800/20 border-slate-700/30 opacity-60'
                  )}>
                    <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${meta.gradient} flex items-center justify-center shrink-0 text-sm`}>
                      {meta.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-black text-white font-mono tracking-wide truncate">{k.code}</p>
                        <button onClick={() => copyCode(k.code)} className="text-slate-500 hover:text-violet-400 shrink-0"><Copy size={12} /></button>
                      </div>
                      <div className="flex gap-1.5 flex-wrap mt-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${meta.color} bg-white/5 border border-white/10`}>{meta.label}</span>
                        <span className="text-[9px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-1.5 py-0.5 rounded">{formatDuration(k.durationMinutes)}</span>
                        <span className="text-[9px] bg-slate-700/40 text-slate-400 border border-slate-600/30 px-1.5 py-0.5 rounded">
                          {k.usedCount}/{k.maxUses} lượt
                        </span>
                        {!k.active && <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded">Đã khóa</span>}
                        {exhausted && k.active && <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded">Hết lượt</span>}
                      </div>
                      {k.note && <p className="text-[10px] text-slate-600 mt-1 italic truncate">📝 {k.note}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleActive(k)}
                        disabled={exhausted}
                        title={k.active ? 'Khóa key' : 'Mở khóa key'}
                        className={cn('btn-icon p-2 disabled:opacity-30', k.active ? 'hover:border-amber-500/40 hover:text-amber-400' : 'hover:border-emerald-500/40 hover:text-emerald-400')}
                      >
                        <Power size={14} />
                      </button>
                      <button onClick={() => removeKey(k.code)} className="btn-icon p-2 hover:border-red-500/40 hover:text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-600">
              <KeyRound size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Chưa có key nào.</p>
            </div>
          )}
        </div>

        <div className="bg-slate-800/40 border border-violet-500/20 rounded-xl p-4 text-xs text-slate-500 flex flex-col gap-1">
          <p className="font-bold text-violet-400 mb-1">📌 Lưu ý</p>
          <p>• Key "Dùng 1 lần" chỉ 1 người đổi được, sau đó tự động hết hiệu lực.</p>
          <p>• Key "Theo số lượng" cho phép nhiều user khác nhau cùng dùng chung 1 mã, tối đa theo số lượt bạn đặt.</p>
          <p>• Mỗi user chỉ đổi được 1 lần cho cùng 1 mã key, kể cả key dùng theo số lượng.</p>
          <p>• Thời hạn VIP cộng dồn nếu user đang còn VIP hạn cũ.</p>
          <p>• Có thể khóa key tạm thời (🔌) mà không cần xóa hẳn.</p>
        </div>
      </div>
    </SectionCard>
  );
}

// ── CommunityAdminSection ─────────────────────────────────────────────────────
function CommunityAdminSection() {
  const [cfg, setCfg] = useState<CommunityConfig>(DEFAULT_COMMUNITY);
  const [msgs, setMsgs] = useState<LiveChatMessage[]>([]);
  const [reqs, setReqs] = useState<MovieRequest[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const loaded = useRef(false);

  useEffect(() => subscribeCommunityConfig(c => { if (!loaded.current) { loaded.current = true; setCfg(c); } }), []);
  useEffect(() => subscribeCommunityChat(setMsgs), []);
  useEffect(() => subscribeMovieRequests(setReqs, 100), []);

  const save = async () => {
    setSaving(true);
    try { await saveCommunityConfig(cfg); setSaved(true); setTimeout(() => setSaved(false), 2000); }
    catch (e: any) { alert(describeFirebaseError(e)); }
    finally { setSaving(false); }
  };
  const Toggle = ({ label, desc, k }: { label: string; desc: string; k: 'chatEnabled' | 'micEnabled' | 'requestsEnabled' | 'pinEnabled' | 'micUnlimited' | 'roomUnlimited' }) => (
    <div className="flex items-center justify-between p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/40">
      <div><p className="text-sm font-black text-white">{label}</p><p className="text-xs text-slate-500 mt-0.5">{desc}</p></div>
      <button onClick={() => setCfg(c => ({ ...c, [k]: !c[k] }))} aria-label={label}
        className={`relative w-14 h-7 rounded-full border transition-all ${cfg[k] ? 'bg-green-500 border-green-400' : 'bg-slate-700 border-slate-600'}`}>
        <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${cfg[k] ? 'left-7' : 'left-0.5'}`} />
      </button>
    </div>
  );
  const statusBtn = (r: MovieRequest, st: 'pending' | 'done' | 'rejected', label: string, cls: string) => (
    <button onClick={() => setMovieRequestStatus(r.id, st).catch(e => alert(describeFirebaseError(e)))}
      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${r.status === st ? cls : 'border-slate-700 text-slate-400 hover:text-white'}`}>{label}</button>
  );

  return (
    <SectionCard title="Chat cộng đồng · Mic · Yêu cầu phim" icon={Mic} color="green">
      <div className="flex flex-col gap-3 mb-5">
        <Toggle k="chatEnabled" label="Cho phép chat" desc="Tắt: người dùng chỉ xem, không gửi được tin nhắn" />
        <Toggle k="micEnabled" label="Cho phép bật mic (phòng thoại)" desc="Người dùng đăng nhập có thể vào phòng thoại và nói chuyện" />
        <Toggle k="requestsEnabled" label="Cho phép yêu cầu phim" desc="Hiện tab Yêu cầu phim trong trang chat cộng đồng" />
        <Toggle k="pinEnabled" label="Popup phòng cộng đồng nổi ở trang chủ" desc="Bật: hiện popup nổi (có poster) trên màn hình trang chủ để mọi người dễ thấy. Tắt: ẩn" />
        {cfg.pinEnabled && (
          <div className="flex flex-col gap-2 p-3.5 bg-slate-800/40 rounded-2xl border border-green-500/20">
            <label className="text-xs text-slate-400 font-semibold">Tiêu đề popup</label>
            <input value={cfg.pinTitle} onChange={e => setCfg(c => ({ ...c, pinTitle: e.target.value }))} maxLength={60} className="input-field text-sm" placeholder="Phòng cộng đồng" />
            <label className="text-xs text-slate-400 font-semibold">Mô tả (nếu có "Thông báo ghim" bên dưới thì ưu tiên hiện thông báo đó)</label>
            <input value={cfg.pinDesc} onChange={e => setCfg(c => ({ ...c, pinDesc: e.target.value }))} maxLength={120} className="input-field text-sm" placeholder="Vào trò chuyện, nói chuyện bằng mic và yêu cầu phim" />
            <label className="text-xs text-slate-400 font-semibold">Poster popup (ảnh dọc 4:5 đẹp nhất — để trống dùng hình mặc định)</label>
            <div className="flex gap-2">
              <input value={cfg.pinPoster?.startsWith('data:') ? '(ảnh đã tải lên)' : (cfg.pinPoster || '')}
                onChange={e => setCfg(c => ({ ...c, pinPoster: e.target.value }))} className="input-field text-sm flex-1" placeholder="Dán link ảnh hoặc bấm Tải ảnh" />
              <label className="shrink-0 px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold cursor-pointer flex items-center">
                Tải ảnh<input type="file" accept="image/*" className="hidden" onChange={async e => {
                  const file = e.target.files?.[0]; if (!file) return;
                  try {
                    const url = await resizeImageToDataUrl(file, 800, 0.8);
                    if (url.length > 700 * 1024) { alert('Ảnh còn quá nặng, hãy chọn ảnh nhỏ hơn hoặc dán link ảnh.'); return; }
                    setCfg(c => ({ ...c, pinPoster: url }));
                  } catch { alert('Không đọc được ảnh này!'); }
                  finally { e.target.value = ''; }
                }} />
              </label>
              {cfg.pinPoster && <button onClick={() => setCfg(c => ({ ...c, pinPoster: '' }))} className="shrink-0 px-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-sm">Xóa</button>}
            </div>
            {cfg.pinPoster && <img src={cfg.pinPoster} alt="Xem trước poster" className="w-32 rounded-xl border border-slate-700 object-cover aspect-[4/5]" />}
          </div>
        )}
        <Toggle k="roomUnlimited" label="Phòng xem chung không giới hạn người" desc="Bật: khi tạo phòng xem chung có thêm lựa chọn ∞ (không giới hạn)" />
        <Toggle k="micUnlimited" label="Phòng thoại không giới hạn người" desc="Bật: bỏ giới hạn số người trong phòng thoại (nhiều người có thể bị lag)" />
        <div className={cfg.micUnlimited ? 'opacity-40' : ''}>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Số người tối đa trong phòng thoại (2–12)</label>
          <input type="number" min={2} max={12} disabled={cfg.micUnlimited} value={cfg.micMax} onChange={e => setCfg(c => ({ ...c, micMax: Number(e.target.value) }))} className="input-field text-sm w-28" />
          <p className="text-[11px] text-slate-600 mt-1">Mic dùng kết nối trực tiếp giữa các máy, nên giữ từ 8 người trở xuống để âm thanh mượt.</p>
        </div>
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Thông báo ghim đầu phòng chat</label>
          <input value={cfg.notice} onChange={e => setCfg(c => ({ ...c, notice: e.target.value }))} maxLength={200} className="input-field text-sm" placeholder="VD: Tối nay 20h live xem phim chung!" />
        </div>
        <button onClick={save} disabled={saving} className="self-start px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-black text-sm">
          {saving ? 'Đang lưu...' : saved ? '✓ Đã lưu' : 'Lưu cài đặt'}
        </button>
      </div>

      <h3 className="text-sm font-black text-white mb-2 flex items-center gap-2"><Clapperboard size={15} /> Yêu cầu phim ({reqs.length})</h3>
      <div className="flex flex-col gap-2 max-h-80 overflow-y-auto mb-5">
        {reqs.length === 0 && <p className="text-xs text-slate-500">Chưa có yêu cầu nào.</p>}
        {reqs.map(r => (
          <div key={r.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/40">
            <p className="text-sm font-bold text-white break-words">{r.title}</p>
            {r.note && <p className="text-xs text-slate-400 break-words">{r.note}</p>}
            <p className="text-[10px] text-slate-600 mt-0.5">{r.username} · {new Date(r.createdAt).toLocaleString('vi-VN')}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {statusBtn(r, 'pending', 'Chờ xử lý', 'border-amber-500/40 bg-amber-500/15 text-amber-400')}
              {statusBtn(r, 'done', 'Đã thêm', 'border-green-500/40 bg-green-500/15 text-green-400')}
              {statusBtn(r, 'rejected', 'Từ chối', 'border-red-500/40 bg-red-500/15 text-red-400')}
              <button onClick={() => { if (confirm('Xóa yêu cầu này?')) deleteMovieRequest(r.id).catch(e => alert(describeFirebaseError(e))); }}
                className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-red-400"><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-black text-white">Tin nhắn gần đây ({msgs.length})</h3>
        {msgs.length > 0 && (
          <button onClick={async () => { if (confirm(`Xóa toàn bộ ${msgs.length} tin nhắn?`)) { for (const m of msgs) { try { await deleteCommunityChatMessage(m.id); } catch {} } } }}
            className="text-xs font-bold text-red-400 hover:text-red-300">Xóa tất cả</button>
        )}
      </div>
      <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto">
        {msgs.length === 0 && <p className="text-xs text-slate-500">Chưa có tin nhắn.</p>}
        {[...msgs].reverse().map(m => (
          <div key={m.id} className="flex items-start gap-2 p-2 rounded-lg bg-slate-800/40">
            <div className="min-w-0 flex-1">
              <span className={`text-xs font-bold ${m.isAdmin ? 'text-amber-400' : 'text-slate-300'}`}>{m.username}</span>
              <span className="text-[10px] text-slate-600 ml-2">{new Date(m.createdAt).toLocaleTimeString('vi-VN')}</span>
              <p className="text-xs text-slate-400 break-words">{m.text}</p>
            </div>
            <button onClick={() => deleteCommunityChatMessage(m.id).catch(e => alert(describeFirebaseError(e)))} aria-label="Xóa tin nhắn" className="text-slate-500 hover:text-red-400 shrink-0"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

// ── LiveNoticeSection ─────────────────────────────────────────────────────────
function LiveNoticeSection() {
  const [cfg, setCfg] = useState<LiveNoticeConfig>(DEFAULT_LIVE_NOTICE);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const loaded = useRef(false);

  useEffect(() => subscribeLiveNotice(c => { if (!loaded.current) { loaded.current = true; setCfg(c); } }), []);

  const platform = cfg.url ? detectLivePlatform(cfg.url) : 'other';
  const urlOk = !cfg.url || !!safeLiveUrl(cfg.url);

  const save = async () => {
    if (cfg.enabled && !safeLiveUrl(cfg.url)) { alert('Hãy nhập link live hợp lệ (bắt đầu bằng https://) trước khi bật.'); return; }
    setSaving(true);
    try {
      await saveLiveNotice({ ...cfg, platform });
      setSaved(true); setTimeout(() => setSaved(false), 2000);
    } catch (e: any) { alert(describeFirebaseError(e)); }
    finally { setSaving(false); }
  };

  const handlePoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const url = await resizeImageToDataUrl(file, 960, 0.8);
      if (url.length > 800 * 1024) { alert('Ảnh còn quá nặng, hãy chọn ảnh nhỏ hơn hoặc dán link ảnh.'); return; }
      setCfg(c => ({ ...c, posterUrl: url }));
    } catch { alert('Không đọc được ảnh này!'); }
    finally { e.target.value = ''; }
  };

  return (
    <SectionCard title="Thông báo Live" icon={Radio} color="red">
      <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/40 mb-5">
        <div>
          <p className="text-sm font-black text-white">Hiện thông báo live</p>
          <p className="text-xs text-slate-500 mt-0.5">{cfg.enabled ? 'Đang BẬT — người dùng thấy thẻ "Xem live ngay"' : 'Đang TẮT — không hiển thị gì'}</p>
        </div>
        <button onClick={() => setCfg(c => ({ ...c, enabled: !c.enabled }))} aria-label="Bật/tắt thông báo live"
          className={`relative w-14 h-7 rounded-full border transition-all duration-300 ${cfg.enabled ? 'bg-red-500 border-red-400' : 'bg-slate-700 border-slate-600'}`}>
          <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all duration-300 ${cfg.enabled ? 'left-7' : 'left-0.5'}`} />
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Link phát live {cfg.url && <span className="text-red-400 font-black">· {PLATFORM_LABEL[platform]}</span>}</label>
          <input value={cfg.url} onChange={e => setCfg(c => ({ ...c, url: e.target.value }))}
            className="input-field text-sm" placeholder="https://www.tiktok.com/@kenh/live  hoặc  https://youtube.com/live/...  hoặc  https://fb.watch/..." />
          {!urlOk && <p className="text-xs text-red-400 mt-1">Link không hợp lệ — cần bắt đầu bằng https://</p>}
        </div>
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Tiêu đề</label>
          <input value={cfg.title} onChange={e => setCfg(c => ({ ...c, title: e.target.value }))} className="input-field text-sm" placeholder="Đang phát trực tiếp!" />
        </div>
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Nội dung ngắn</label>
          <input value={cfg.message} onChange={e => setCfg(c => ({ ...c, message: e.target.value }))} className="input-field text-sm" placeholder="Vào xem live cùng Đảo Phim ngay nào." />
        </div>
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Chữ trên nút</label>
          <input value={cfg.buttonText} onChange={e => setCfg(c => ({ ...c, buttonText: e.target.value }))} className="input-field text-sm" placeholder="Xem live ngay" />
        </div>
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Poster live (ảnh ngang 16:9)</label>
          <div className="flex gap-2">
            <input value={cfg.posterUrl.startsWith('data:') ? '(ảnh đã tải lên)' : cfg.posterUrl}
              onChange={e => setCfg(c => ({ ...c, posterUrl: e.target.value }))} className="input-field text-sm flex-1" placeholder="Dán link ảnh hoặc bấm Tải ảnh" />
            <label className="shrink-0 px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold cursor-pointer flex items-center">
              Tải ảnh<input type="file" accept="image/*" className="hidden" onChange={handlePoster} />
            </label>
            {cfg.posterUrl && <button onClick={() => setCfg(c => ({ ...c, posterUrl: '' }))} className="shrink-0 px-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-sm">Xóa</button>}
          </div>
        </div>

        {/* Xem trước */}
        <div>
          <p className="text-xs text-slate-400 font-semibold mb-2">Xem trước</p>
          <div className="w-[280px] max-w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-700/70">
            <div className="relative aspect-video bg-gradient-to-br from-red-700 to-slate-900">
              {cfg.posterUrl ? <img src={cfg.posterUrl} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Radio size={40} className="text-white/80" /></div>}
              <span className="absolute top-2 left-2 bg-red-600 text-white text-[11px] font-black px-2 py-1 rounded-md">● LIVE · {PLATFORM_LABEL[platform]}</span>
            </div>
            <div className="p-3">
              <p className="text-sm font-black text-white">{cfg.title || 'Đang phát trực tiếp!'}</p>
              {cfg.message && <p className="text-xs text-slate-400 mt-1">{cfg.message}</p>}
              <div className="mt-3 text-center bg-red-600 text-white text-sm font-black py-2.5 rounded-xl">{cfg.buttonText || 'Xem live ngay'}</div>
            </div>
          </div>
        </div>

        <button onClick={save} disabled={saving}
          className="self-start px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-black text-sm transition-colors">
          {saving ? 'Đang lưu...' : saved ? '✓ Đã lưu' : 'Lưu thông báo'}
        </button>
      </div>
    </SectionCard>
  );
}

// ── MaintenanceSection ────────────────────────────────────────────────────────

function MaintenanceSection() {
  const [cfg, setCfg] = useState<MaintenanceConfig>(DEFAULT_MAINTENANCE);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return subscribeMaintenanceConfig(setCfg);
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await saveMaintenanceConfig(cfg);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      console.error('Save maintenance error:', e);
      alert(describeFirebaseError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      if (file.type.startsWith('image/') && file.type !== 'image/gif') {
        // Thu nhỏ ảnh để vừa giới hạn 1MB/tài liệu của Firestore
        const url = await resizeImageToDataUrl(file, 1280, 0.75);
        if (url.length > 800 * 1024) { alert('Ảnh vẫn quá nặng, hãy chọn ảnh nhỏ hơn hoặc dán link ảnh.'); return; }
        setCfg(c => ({ ...c, mediaUrl: url }));
      } else {
        if (file.size > 600 * 1024) { alert('Video/GIF lớn không lưu trực tiếp được (Firestore giới hạn 1MB). Hãy tải lên nơi khác và dán link vào ô đường dẫn.'); return; }
        const reader = new FileReader();
        reader.onload = ev => setCfg(c => ({ ...c, mediaUrl: ev.target?.result as string }));
        reader.readAsDataURL(file);
      }
    } catch { alert('Không đọc được file này!'); }
    finally { e.target.value = ''; }
  };

  return (
    <SectionCard title="Bảo Trì Website" icon={Wrench} color="red">
      {/* Toggle on/off */}
      <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/40 mb-5">
        <div>
          <p className="text-sm font-black text-white">Chế độ Bảo Trì</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {cfg.enabled ? '🔴 Đang bật — người dùng thấy trang bảo trì' : '🟢 Đang tắt — website hoạt động bình thường'}
          </p>
        </div>
        <button
          onClick={() => setCfg(c => ({ ...c, enabled: !c.enabled }))}
          className={`relative w-14 h-7 rounded-full border transition-all duration-300 ${cfg.enabled ? 'bg-red-500 border-red-400' : 'bg-slate-700 border-slate-600'}`}
        >
          <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all duration-300 ${cfg.enabled ? 'left-7' : 'left-0.5'}`} />
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {/* Tiêu đề */}
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Tiêu đề bảo trì</label>
          <input value={cfg.title} onChange={e => setCfg(c => ({ ...c, title: e.target.value }))}
            className="input-field text-sm" placeholder="Website Đang Bảo Trì" />
        </div>

        {/* Nội dung */}
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block">Thông báo</label>
          <textarea rows={3} value={cfg.message} onChange={e => setCfg(c => ({ ...c, message: e.target.value }))}
            className="input-field text-sm resize-none" placeholder="Chúng tôi đang nâng cấp hệ thống..." />
        </div>

        {/* Thời gian kết thúc */}
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-1 block flex items-center gap-1">
            <Clock size={11} /> Thời gian kết thúc bảo trì (đếm ngược)
          </label>
          <input type="datetime-local" value={cfg.endTime ? cfg.endTime.slice(0,16) : ''}
            onChange={e => setCfg(c => ({ ...c, endTime: e.target.value ? new Date(e.target.value).toISOString() : '' }))}
            className="input-field text-sm" />
          {cfg.endTime && <p className="text-[11px] text-green-400 mt-1">⏱ Sẽ đếm ngược đến: {new Date(cfg.endTime).toLocaleString('vi-VN')}</p>}
        </div>

        {/* Media type */}
        <div>
          <label className="text-xs text-slate-400 font-semibold mb-2 block">Hiển thị khi bảo trì</label>
          <div className="grid grid-cols-3 gap-2">
            {(['none','image','video'] as const).map(type => (
              <button key={type} onClick={() => setCfg(c => ({ ...c, mediaType: type }))}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${cfg.mediaType === type ? 'bg-green-600/20 border-green-600/60 text-green-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}>
                {type === 'none' ? '🚫 Không có' : type === 'image' ? '🖼 Ảnh' : '🎬 Video'}
              </button>
            ))}
          </div>
        </div>

        {/* Media upload/URL */}
        {cfg.mediaType !== 'none' && (
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold block">
              URL {cfg.mediaType === 'image' ? 'Ảnh' : 'Video'} (hoặc tải lên)
            </label>
            <input value={cfg.mediaUrl} onChange={e => setCfg(c => ({ ...c, mediaUrl: e.target.value }))}
              className="input-field text-sm" placeholder={cfg.mediaType === 'image' ? 'https://... hoặc tải lên bên dưới' : 'https://... link video mp4'} />
            {cfg.mediaType === 'image' && (
              <>
                <button onClick={() => fileRef.current?.click()}
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 hover:border-green-600/40 transition-all">
                  📁 Tải ảnh từ máy
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </>
            )}
            {/* Preview */}
            {cfg.mediaUrl && cfg.mediaType === 'image' && (
              <div className="rounded-xl overflow-hidden border border-slate-700/40 max-h-40">
                <img src={cfg.mediaUrl} alt="preview" className="w-full max-h-40 object-cover" />
              </div>
            )}
            {cfg.mediaUrl && cfg.mediaType === 'video' && (
              <div className="rounded-xl overflow-hidden border border-slate-700/40">
                <video src={cfg.mediaUrl} controls muted className="w-full max-h-40" />
              </div>
            )}
          </div>
        )}

        {/* Save button */}
        <button onClick={save} disabled={saving}
          className={`w-full py-3 rounded-2xl font-black text-sm transition-all ${saved ? 'bg-green-500 text-white' : 'bg-green-600 hover:bg-green-500 text-slate-950'} disabled:opacity-60`}>
          {saving ? '⏳ Đang lưu...' : saved ? '✅ Đã lưu!' : '💾 Lưu cài đặt bảo trì'}
        </button>
      </div>
    </SectionCard>
  );
}



// ── GeoblockSection ───────────────────────────────────────────────────────────
function GeoblockSection() {
  const [cfg, setCfg] = useState<GeoblockConfig>(DEFAULT_GEOBLOCK);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    return subscribeGeoblockConfig(setCfg);
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await saveGeoblockConfig(cfg);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      console.error('Save geoblock error:', e);
      alert(describeFirebaseError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard title="Chặn IP Nước Ngoài" icon={Globe} color="cyan">
      {/* Toggle on/off */}
      <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-2xl border border-slate-700/40 mb-5">
        <div>
          <p className="text-sm font-black text-white">Chặn IP Nước Ngoài</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {cfg.enabled
              ? '🔴 Đang bật — chỉ IP Việt Nam mới xem được'
              : '🟢 Đang tắt — tất cả IP đều truy cập được'}
          </p>
        </div>
        <button
          onClick={() => setCfg(c => ({ ...c, enabled: !c.enabled }))}
          className={`relative w-14 h-7 rounded-full border transition-all duration-300 ${cfg.enabled ? 'bg-cyan-500 border-cyan-400' : 'bg-slate-700 border-slate-600'}`}
        >
          <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all duration-300 ${cfg.enabled ? 'left-7' : 'left-0.5'}`} />
        </button>
      </div>

      {/* Info box */}
      <div className="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl mb-5 text-xs text-cyan-300 leading-relaxed">
        <p className="font-bold mb-1">ℹ️ Thông tin</p>
        <p>Khi bật, người dùng có IP ngoài Việt Nam sẽ thấy trang thông báo không thể truy cập. Tính năng áp dụng ngay lập tức cho mọi người dùng mới.</p>
      </div>

      {/* Save button */}
      <button
        onClick={save}
        disabled={saving}
        className={`w-full py-3 rounded-2xl font-black text-sm transition-all ${saved ? 'bg-green-500 text-white' : 'bg-cyan-600 hover:bg-cyan-500 text-slate-950'} disabled:opacity-60`}
      >
        {saving ? '⏳ Đang lưu...' : saved ? '✅ Đã lưu!' : '💾 Lưu cài đặt'}
      </button>
    </SectionCard>
  );
}


// ─── Navigation sections map ─────────────────────────────────────────────────

// ─── Livestream Section (bật/tắt phát trực tiếp + chat realtime) ─────────────
function LivestreamAdminSection({ onToast }: { onToast: (msg: string, t?: 'success' | 'error') => void }) {
  const [config, setConfig] = useState<LiveConfig>(DEFAULT_LIVE_CONFIG);
  const [form, setForm] = useState<LiveConfig>(DEFAULT_LIVE_CONFIG);
  const [saving, setSaving] = useState(false);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [registrations, setRegistrations] = useState<RoomRegistration[]>([]);
  const [viewerCount, setViewerCount] = useState(0);

  useEffect(() => {
    const unsub = subscribeLiveConfig(cfg => { setConfig(cfg); setForm(cfg); });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribeLiveChat(setMessages);
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribeRegistrations(setRegistrations);
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribeRoomViewerCount(setViewerCount);
    return unsub;
  }, []);

  const pendingRegs = registrations.filter(r => r.status === 'pending');
  const approvedRegs = registrations.filter(r => r.status === 'approved');

  const handleDecide = async (uid: string, status: 'approved' | 'rejected') => {
    await decideRegistration(uid, status);
    onToast(status === 'approved' ? '✅ Đã duyệt vào phòng chiếu!' : '⛔ Đã từ chối yêu cầu', status === 'approved' ? 'success' : 'error');
  };

  const handleRevoke = async (uid: string) => {
    if (!confirm('Thu hồi quyền xem phòng chiếu của người này?')) return;
    await removeRegistration(uid);
    onToast('🗑️ Đã thu hồi quyền xem');
  };

  // Chuyển giá trị input[type=datetime-local] <-> timestamp (ms)
  const scheduledInputValue = form.scheduledAt
    ? new Date(form.scheduledAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : '';

  const handleToggle = async () => {
    const next = !config.enabled;
    await updateLiveConfig({ ...form, enabled: next });
    onToast(next ? '🔴 Đã BẬT phát trực tiếp!' : '⚪ Đã TẮT phát trực tiếp', next ? 'success' : 'error');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateLiveConfig(form);
      onToast('✅ Đã lưu cấu hình livestream!');
    } catch (e) {
      onToast(describeFirebaseError(e), 'error');
    }
    setSaving(false);
  };

  const handleDeleteMsg = async (id: string) => {
    await deleteLiveChatMessage(id);
  };

  const handleClearChat = async () => {
    if (!confirm('Xóa toàn bộ tin nhắn chat của phòng livestream?')) return;
    await clearLiveChat();
    onToast('🧹 Đã xóa toàn bộ chat!');
  };

  return (
    <SectionCard title="Phát Trực Tiếp (Livestream)" icon={Radio} color="red">
      <div className="flex flex-col gap-4">

        {/* Trạng thái + nút bật/tắt */}
        <div className="flex items-center justify-between bg-slate-800/40 border border-slate-700/40 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <span className={`w-2.5 h-2.5 rounded-full ${config.enabled ? 'bg-red-500 animate-pulse' : 'bg-slate-600'}`} />
            <div>
              <p className="text-white font-bold text-sm">
                {config.enabled ? 'Đang phát trực tiếp' : 'Livestream đang tắt'}
              </p>
              <p className="text-slate-500 text-xs mt-0.5">
                {config.enabled ? 'Người xem sẽ thấy banner nổi bật ở trang chủ' : 'Bật lên để hiện banner + trang xem trực tiếp'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300 bg-slate-900/60 border border-slate-700/60 px-2.5 py-1.5 rounded-full">
              <Eye size={13} /> {viewerCount} đang xem
            </span>
            <button
              onClick={handleToggle}
              className={cn('w-14 h-8 rounded-full transition-colors relative shrink-0', config.enabled ? 'bg-red-500' : 'bg-slate-700')}
            >
              <span className={cn('absolute top-1 w-6 h-6 rounded-full bg-white transition-transform shadow', config.enabled ? 'translate-x-7' : 'translate-x-1')} />
            </button>
          </div>
        </div>

        {/* Đăng ký & duyệt phòng chiếu + hẹn giờ chiếu */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between bg-slate-800/40 border border-slate-700/40 rounded-2xl p-4">
            <div>
              <p className="text-white font-bold text-sm">Yêu cầu đăng ký & duyệt</p>
              <p className="text-slate-500 text-xs mt-0.5">Bật lên: chỉ ai được admin duyệt mới xem được phòng</p>
            </div>
            <button
              onClick={() => setForm(f => ({ ...f, requireApproval: !f.requireApproval }))}
              className={cn('w-14 h-8 rounded-full transition-colors relative shrink-0', form.requireApproval ? 'bg-green-500' : 'bg-slate-700')}
            >
              <span className={cn('absolute top-1 w-6 h-6 rounded-full bg-white transition-transform shadow', form.requireApproval ? 'translate-x-7' : 'translate-x-1')} />
            </button>
          </div>
          <div className="bg-slate-800/40 border border-slate-700/40 rounded-2xl p-4">
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Hẹn giờ chiếu (tùy chọn)</label>
            <input
              type="datetime-local"
              value={scheduledInputValue}
              onChange={e => {
                const v = e.target.value;
                setForm(f => ({ ...f, scheduledAt: v ? new Date(v).getTime() : 0 }));
              }}
              className="input-field text-sm"
            />
            <p className="text-[11px] text-slate-600 mt-1">
              Để trống = chiếu ngay khi bật. Có giờ = người xem thấy đếm ngược, phòng tự mở đúng giờ.
            </p>
          </div>
        </div>

        {/* Form cấu hình */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Link nhúng (embed) *</label>
            <input
              value={form.embedUrl}
              onChange={e => setForm(f => ({ ...f, embedUrl: e.target.value }))}
              className="input-field text-sm"
              placeholder="Playback ID Mux, VD: KTdOXrie8H1tHMEjEhsOpILRF0000stnBwDhDGM7lcly4 — hoặc link YouTube/Facebook Live/nhúng khác"
            />
            <p className="text-[11px] text-slate-600 mt-1">
              Hỗ trợ <span className="text-violet-400 font-semibold">Mux Live</span> (dán thẳng Playback ID lấy từ dashboard.mux.com, hệ thống tự dựng link phát HLS — có nút toàn màn hình lớn khi xem), YouTube (chặn tua đầy đủ nhất, ẩn cả thanh tua gốc), Facebook Live, hoặc link nhúng khác (VD: abyssplayer...) sẽ bị khóa vùng thanh tua ở đáy video bằng lớp phủ.
            </p>
          </div>
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Tiêu đề</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input-field text-sm" placeholder="VD: Trực tiếp sự kiện ra mắt phim" />
          </div>
          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">URL Poster (banner trang chủ)</label>
            <input value={form.posterUrl} onChange={e => setForm(f => ({ ...f, posterUrl: e.target.value }))} className="input-field text-sm" placeholder="https://example.com/poster.jpg" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Mô tả</label>
            <textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field text-sm resize-none" placeholder="Nội dung ngắn gọn về buổi phát trực tiếp..." />
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center disabled:opacity-50">
            <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>

        {/* Duyệt đăng ký vào phòng chiếu */}
        {form.requireApproval && (
          <div className="border-t border-slate-800/60 pt-4">
            <p className="text-sm font-bold text-white flex items-center gap-2 mb-2">
              <UserCheck size={15} className="text-amber-400" /> Yêu cầu chờ duyệt
              <span className="text-slate-500 text-xs font-normal">({pendingRegs.length} đang chờ · {approvedRegs.length} đã duyệt)</span>
            </p>
            <div className="max-h-72 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {pendingRegs.length === 0 && approvedRegs.length === 0 ? (
                <p className="text-slate-600 text-xs text-center py-4">Chưa có ai đăng ký vào phòng chiếu</p>
              ) : (
                <>
                  {pendingRegs.map(r => (
                    <div key={r.uid} className="flex items-center gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-2">
                      <img src={r.avatar} className="w-6 h-6 rounded-full bg-slate-700 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-white">{r.username}</span>
                        <span className="block text-[10px] text-amber-400">Đang chờ duyệt</span>
                      </div>
                      <button onClick={() => handleDecide(r.uid, 'approved')} className="w-7 h-7 rounded-full bg-green-500/20 hover:bg-green-500/30 text-green-400 flex items-center justify-center shrink-0" title="Duyệt">
                        <Check size={13} />
                      </button>
                      <button onClick={() => handleDecide(r.uid, 'rejected')} className="w-7 h-7 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center shrink-0" title="Từ chối">
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                  {approvedRegs.map(r => (
                    <div key={r.uid} className="flex items-center gap-2 bg-slate-800/40 border border-slate-700/30 rounded-lg px-3 py-2">
                      <img src={r.avatar} className="w-6 h-6 rounded-full bg-slate-700 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-green-400">{r.username}</span>
                        <span className="block text-[10px] text-slate-500">Đã duyệt — có thể xem</span>
                      </div>
                      <button onClick={() => handleRevoke(r.uid)} className="text-slate-600 hover:text-red-400 shrink-0" title="Thu hồi quyền xem">
                        <Ban size={13} />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {/* Chat moderation */}
        <div className="border-t border-slate-800/60 pt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-bold text-white flex items-center gap-2">
              Chat realtime <span className="text-slate-500 text-xs font-normal">({messages.length} tin nhắn)</span>
            </p>
            {messages.length > 0 && (
              <button onClick={handleClearChat} className="text-[11px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1">
                <Trash size={12} /> Xóa toàn bộ
              </button>
            )}
          </div>
          <div className="max-h-64 overflow-y-auto flex flex-col gap-1.5 pr-1">
            {messages.length === 0 ? (
              <p className="text-slate-600 text-xs text-center py-4">Chưa có tin nhắn nào</p>
            ) : (
              [...messages].reverse().map(m => (
                <div key={m.id} className="flex items-center gap-2 bg-slate-800/40 border border-slate-700/30 rounded-lg px-3 py-2">
                  <img src={m.avatar} className="w-6 h-6 rounded-full bg-slate-700 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-green-400 mr-1.5">{m.username}</span>
                    <span className="text-xs text-slate-300 break-words">{m.text}</span>
                  </div>
                  <button onClick={() => handleDeleteMsg(m.id)} className="text-slate-600 hover:text-red-400 shrink-0" title="Xóa tin nhắn">
                    <X size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

// ─── Manual Topup Section ─────────────────────────────────────────────────────
function ManualTopupSection({ onToast }: { onToast: (msg: string, t: 'success' | 'error') => void }) {
  const [requests, setRequests] = useState<ManualTopupRequest[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [approveAmounts, setApproveAmounts] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsub = subscribeManualTopupRequests(setRequests);
    return () => unsub();
  }, []);

  const handleApprove = async (req: ManualTopupRequest) => {
    const actualAmount = approveAmounts[req.id] ?? req.amount;
    const note = notes[req.id] || 'Admin đã duyệt';
    setLoading(prev => ({ ...prev, [req.id]: true }));
    const result = await approveManualTopup(req.id, actualAmount, note);
    setLoading(prev => ({ ...prev, [req.id]: false }));
    if (result.ok) onToast(`✅ Đã duyệt & cộng ${fmtVND(actualAmount)} cho @${req.username}`, 'success');
    else onToast(`❌ ${result.error}`, 'error');
  };

  const handleReject = async (req: ManualTopupRequest) => {
    const note = notes[req.id] || 'Thẻ không hợp lệ';
    setLoading(prev => ({ ...prev, [req.id]: true }));
    const result = await rejectManualTopup(req.id, note);
    setLoading(prev => ({ ...prev, [req.id]: false }));
    if (result.ok) onToast(`🚫 Đã từ chối yêu cầu của @${req.username}`, 'error');
    else onToast(`❌ ${result.error}`, 'error');
  };

  const filtered = requests.filter(r => filter === 'all' || r.status === filter);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <SectionCard title="Quản lý nạp thẻ thủ công" icon={CreditCard} color="emerald">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Chờ duyệt', count: requests.filter(r => r.status === 'pending').length,  color: 'text-yellow-400' },
          { label: 'Đã duyệt',  count: requests.filter(r => r.status === 'approved').length, color: 'text-emerald-400' },
          { label: 'Từ chối',   count: requests.filter(r => r.status === 'rejected').length, color: 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-3 text-center">
            <p className={`text-xl font-black ${stat.color}`}>{stat.count}</p>
            <p className="text-slate-500 text-[11px]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {(['pending', 'all', 'approved', 'rejected'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              filter === f
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'bg-slate-800/40 text-slate-400 border-slate-700/40 hover:border-slate-600'
            }`}
          >
            {f === 'all' ? 'Tất cả' : f === 'pending' ? `Chờ duyệt${pendingCount > 0 ? ` (${pendingCount})` : ''}` : f === 'approved' ? 'Đã duyệt' : 'Từ chối'}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {filtered.map(req => {
          const telcoInfo = MANUAL_TELCOS.find(t => t.value === req.telco);
          const statusInfo = getTopupStatusInfo(req.status);
          const isLoading = loading[req.id];
          return (
            <div key={req.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-3">
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${telcoInfo?.color || 'bg-slate-500'}`} />
                  <span className="text-white font-bold text-sm">{telcoInfo?.label || req.telco}</span>
                  <span className="text-emerald-400 font-bold text-sm">{fmtVND(req.amount)}</span>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusInfo.bg} ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              {/* User */}
              <div className="bg-slate-800/50 rounded-lg px-3 py-2 text-xs flex items-center gap-2">
                <span className="text-slate-500">User:</span>
                <span className="text-white font-bold">@{req.username}</span>
                <span className="text-slate-600 text-[10px] ml-auto font-mono">{req.uid.slice(0, 14)}…</span>
              </div>

              {/* Card info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-800/40 rounded-lg px-3 py-2">
                  <p className="text-slate-600 mb-0.5">Serial</p>
                  <p className="text-white font-mono font-bold break-all">{req.serial}</p>
                </div>
                <div className="bg-slate-800/40 rounded-lg px-3 py-2">
                  <p className="text-slate-600 mb-0.5">Mã thẻ (PIN)</p>
                  <p className="text-white font-mono font-bold break-all">{req.code}</p>
                </div>
              </div>

              <p className="text-[10px] text-slate-600">Gửi: {new Date(req.createdAt).toLocaleString('vi-VN')}</p>

              {/* Admin actions - chỉ khi pending */}
              {req.status === 'pending' && (
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-700/40">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 flex-shrink-0 w-28">Cộng tiền (VNĐ):</label>
                    <input
                      type="number"
                      value={approveAmounts[req.id] ?? req.amount}
                      onChange={e => setApproveAmounts(prev => ({ ...prev, [req.id]: Number(e.target.value) }))}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500/50"
                      min={0}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Ghi chú cho user (tuỳ chọn)..."
                    value={notes[req.id] || ''}
                    onChange={e => setNotes(prev => ({ ...prev, [req.id]: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/50"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(req)}
                      disabled={isLoading}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-bold transition-colors"
                    >
                      {isLoading
                        ? <span className="animate-spin w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full" />
                        : '✅'
                      }
                      Duyệt & cộng tiền
                    </button>
                    <button
                      onClick={() => handleReject(req)}
                      disabled={isLoading}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-red-900/50 hover:bg-red-800/60 border border-red-500/30 disabled:opacity-50 text-red-300 text-sm font-bold transition-colors"
                    >
                      🚫 Từ chối
                    </button>
                  </div>
                </div>
              )}

              {/* Note khi đã xử lý */}
              {req.status !== 'pending' && req.note && (
                <div className={`text-xs px-3 py-2 rounded-lg border ${statusInfo.bg} ${statusInfo.color}`}>
                  <span className="opacity-70">Ghi chú: </span>{req.note}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-10 text-slate-600 text-sm">
            {filter === 'pending' ? '🎉 Không có yêu cầu nào đang chờ duyệt.' : 'Không có yêu cầu nào.'}
          </div>
        )}
      </div>
    </SectionCard>
  );
}

// ─── Admin Sidebar ────────────────────────────────────────────────────────────

// Vào trang quản trị: BẮT BUỘC đang đăng nhập web bằng tài khoản có role = 'admin' (không bị khoá).
// Quyền thật nằm ở máy chủ Supabase (supabase_security.sql): tài khoản không phải admin dù vào được giao diện
// cũng không đọc/ghi được dữ liệu quản trị.
export default function Admin() {
  const [st, setSt] = useState<'checking' | 'in' | 'out'>('checking');
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => onAuthChange(async u => {
    if (!u) { sessionStorage.removeItem('admin_auth'); setCurrent(null); setSt('out'); return; }
    const p = await getUserProfile(u.uid).catch(() => null);
    if (p?.role === 'admin' && !p?.isBanned) { sessionStorage.setItem('admin_auth', '1'); setCurrent(p.username); setSt('in'); }
    else { sessionStorage.removeItem('admin_auth'); setCurrent(p?.username || u.email || 'tài khoản khác'); setSt('out'); }
  }), []);

  if (st === 'checking') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm gap-2">
        <Loader2 size={18} className="animate-spin text-green-400" /> Đang kiểm tra quyền Admin…
      </div>
    );
  }
  if (st === 'out') return <LoginScreen current={current} onLogin={() => setSt('in')} />;

  return <AdminPanel onLogout={async () => { sessionStorage.removeItem('admin_auth'); await webLogout().catch(() => {}); setSt('out'); }} />;
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const [settings, setSettings] = useState<typeof DEFAULT_SETTINGS>(() => {
    try { const v = localStorage.getItem('site_settings'); return v ? { ...DEFAULT_SETTINGS, ...JSON.parse(v) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; }
  });

  // Lấy cấu hình thật từ Firestore khi vào trang Admin (localStorage chỉ là cache hiển thị tạm)
  useEffect(() => {
    fetchSiteSettings().then((data) => {
      if (data && Object.keys(data).length > 0) {
        setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...data }));
      }
    });
  }, []);

  const [movies, setMovies] = useState<ManualMovie[]>([]);
  const [upcomingMovies, setUpcomingMovies] = useState<UpcomingMovie[]>([]);

  // Load phim từ Firestore realtime — mọi người dùng đều thấy ngay
  useEffect(() => {
    const unsub = subscribeManualMovies(setMovies);
    return unsub;
  }, []);

  // Load phim sắp chiếu từ collection riêng
  useEffect(() => {
    const unsub = subscribeUpcomingMovies(setUpcomingMovies);
    return unsub;
  }, []);

  // Subscribe yêu cầu nạp thẻ thủ công realtime
  useEffect(() => {
    const unsub = subscribeManualTopupRequests(() => {}); // handled inside component
    return () => unsub();
  }, []);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [movieForm, setMovieForm] = useState<Partial<ManualMovie>>({});
  const [movieEpisodes, setMovieEpisodes] = useState<ManualEpisode[]>([{ label: 'Full', embedUrl: '' }]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showMovieForm, setShowMovieForm] = useState(false);

  // State cho form phim sắp chiếu riêng
  const [upcomingForm, setUpcomingForm] = useState<Partial<UpcomingMovie>>({});
  const [editingUpcomingId, setEditingUpcomingId] = useState<string | null>(null);
  const [showUpcomingForm, setShowUpcomingForm] = useState(false);

  // State cho movie overrides
  const [overrides, setOverrides] = useState<MovieOverride[]>([]);
  const [overrideForm, setOverrideForm] = useState<Partial<MovieOverride>>({});
  const [overrideSearchSlug, setOverrideSearchSlug] = useState('');
  const [overrideSearching, setOverrideSearching] = useState(false);
  const [overrideApiMovie, setOverrideApiMovie] = useState<any>(null);
  const [showOverrideForm, setShowOverrideForm] = useState(false);

  useEffect(() => {
    const unsub = subscribeOverrides(setOverrides);
    return unsub;
  }, []);

  const searchMovieForOverride = async () => {
    if (!overrideSearchSlug.trim()) return;
    setOverrideSearching(true);
    try {
      const { movieApi } = await import('../services/api');
      const res = await movieApi.getMovieDetail(overrideSearchSlug.trim());
      if (res.movie) {
        setOverrideApiMovie(res.movie);
        // Load existing override if any
        const existing = await getMovieOverride(overrideSearchSlug.trim());

        // Chuyển server/tập THẬT của phim (từ API) thành customServers để admin thấy ngay
        // và chỉ cần sửa link, không cần tự gõ tên server/slug.
        const realServers = (res.episodes || []).map((srv: any) => ({
          server_name: srv.server_name,
          server_data: (srv.server_data || []).map((ep: any) => {
            const currentLink = ep.link_m3u8 || ep.link_embed || '';
            return {
              name: ep.name,
              slug: ep.slug,
              link_embed: ep.link_embed || '',
              link_m3u8: ep.link_m3u8 || '',
              _rawLink: currentLink,
            };
          }),
        }));

        setOverrideForm(existing && existing.customServers?.length ? existing : {
          slug: overrideSearchSlug.trim(),
          name: res.movie.name || '',
          origin_name: res.movie.origin_name || '',
          content: res.movie.content || '',
          year: String(res.movie.year || ''),
          quality: res.movie.quality || '',
          lang: res.movie.lang || '',
          time: res.movie.time || '',
          status: res.movie.status || '',
          actor: res.movie.actor || [],
          director: res.movie.director || [],
          ...(existing || {}),
          customServers: realServers,
        });
        setShowOverrideForm(true);
      } else {
        showToast('Không tìm thấy phim!', 'error');
      }
    } catch {
      showToast('Lỗi khi tìm phim!', 'error');
    }
    setOverrideSearching(false);
  };

  const saveOverride = async () => {
    if (!overrideForm.slug) return;
    try {
      await saveMovieOverride({
        ...overrideForm,
        slug: overrideForm.slug,
        updatedAt: Date.now(),
      } as MovieOverride);
      showToast('✅ Đã lưu chỉnh sửa phim!');
      setShowOverrideForm(false);
      setOverrideApiMovie(null);
      setOverrideSearchSlug('');
    } catch {
      showToast('Lỗi khi lưu!', 'error');
    }
  };

  // ─── Ghim phim KKPhim lên đầu trang chủ ───────────────────────────────────
  const [pinnedMovies, setPinnedMovies] = useState<PinnedMovie[]>([]);
  const [pinSearchSlug, setPinSearchSlug] = useState('');
  const [pinSearching, setPinSearching] = useState(false);
  const [pinPreview, setPinPreview] = useState<any>(null);

  useEffect(() => {
    const unsub = subscribePinnedMovies(setPinnedMovies);
    return unsub;
  }, []);

  const searchMovieForPin = async () => {
    if (!pinSearchSlug.trim()) return;
    setPinSearching(true);
    try {
      const { movieApi } = await import('../services/api');
      const res = await movieApi.getMovieDetail(pinSearchSlug.trim());
      if (res.movie) {
        setPinPreview(res.movie);
      } else {
        showToast('Không tìm thấy phim!', 'error');
        setPinPreview(null);
      }
    } catch {
      showToast('Lỗi khi tìm phim!', 'error');
      setPinPreview(null);
    }
    setPinSearching(false);
  };

  const pinCurrentPreview = async () => {
    if (!pinPreview?.slug) return;
    try {
      const nextOrder = pinnedMovies.length
        ? Math.min(...pinnedMovies.map(p => p.order)) - 1
        : 0;
      await savePinnedMovie({
        slug: pinPreview.slug,
        name: pinPreview.name || '',
        origin_name: pinPreview.origin_name || '',
        thumb_url: pinPreview.thumb_url || '',
        poster_url: pinPreview.poster_url || '',
        year: pinPreview.year || 0,
        quality: pinPreview.quality || '',
        lang: pinPreview.lang || '',
        type: pinPreview.type || '',
        status: pinPreview.status || '',
        episode_current: pinPreview.episode_current || '',
        order: nextOrder,
      });
      showToast('📌 Đã ghim phim lên đầu trang chủ!');
      setPinPreview(null);
      setPinSearchSlug('');
    } catch {
      showToast('Lỗi khi ghim phim!', 'error');
    }
  };

  const unpinMovie = async (slug: string) => {
    if (!confirm('Bỏ ghim phim này khỏi đầu trang chủ?')) return;
    try {
      await deletePinnedMovie(slug);
      showToast('Đã bỏ ghim phim.');
    } catch {
      showToast('Lỗi khi bỏ ghim!', 'error');
    }
  };

  // Đổi thứ tự ghim: số order nhỏ hơn = lên trước. Đổi order giữa 2 phim liền kề.
  const movePinnedOrder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= pinnedMovies.length) return;
    const a = pinnedMovies[index];
    const b = pinnedMovies[targetIndex];
    try {
      await Promise.all([
        savePinnedMovie({ ...a, order: b.order }),
        savePinnedMovie({ ...b, order: a.order }),
      ]);
    } catch {
      showToast('Lỗi khi đổi thứ tự!', 'error');
    }
  };

  // ─── Phim Song Ngữ — admin tự tìm & thêm phim vào mục "Phim Song Ngữ" ────
  const [bilingualMovies, setBilingualMovies] = useState<BilingualMovie[]>([]);
  const [bilSearchSlug, setBilSearchSlug] = useState('');
  const [bilSearching, setBilSearching] = useState(false);
  const [bilPreview, setBilPreview] = useState<any>(null);

  useEffect(() => {
    const unsub = subscribeBilingualMovies(setBilingualMovies);
    return unsub;
  }, []);

  const searchMovieForBilingual = async () => {
    if (!bilSearchSlug.trim()) return;
    setBilSearching(true);
    try {
      const { movieApi } = await import('../services/api');
      const res = await movieApi.getMovieDetail(bilSearchSlug.trim());
      if (res.movie) {
        setBilPreview(res.movie);
      } else {
        showToast('Không tìm thấy phim!', 'error');
        setBilPreview(null);
      }
    } catch {
      showToast('Lỗi khi tìm phim!', 'error');
      setBilPreview(null);
    }
    setBilSearching(false);
  };

  const addBilingualPreview = async () => {
    if (!bilPreview?.slug) return;
    try {
      const nextOrder = bilingualMovies.length
        ? Math.min(...bilingualMovies.map(p => p.order)) - 1
        : 0;
      await saveBilingualMovie({
        slug: bilPreview.slug,
        name: bilPreview.name || '',
        origin_name: bilPreview.origin_name || '',
        thumb_url: bilPreview.thumb_url || '',
        poster_url: bilPreview.poster_url || '',
        year: bilPreview.year || 0,
        quality: bilPreview.quality || '',
        lang: bilPreview.lang || '',
        type: bilPreview.type || '',
        status: bilPreview.status || '',
        episode_current: bilPreview.episode_current || '',
        order: nextOrder,
      });
      showToast('🌐 Đã thêm phim vào mục "Phim Song Ngữ"!');
      setBilPreview(null);
      setBilSearchSlug('');
    } catch {
      showToast('Lỗi khi thêm phim!', 'error');
    }
  };

  const removeBilingualMovie = async (slug: string) => {
    if (!confirm('Xoá phim này khỏi mục "Phim Song Ngữ"?')) return;
    try {
      await deleteBilingualMovie(slug);
      showToast('Đã xoá phim khỏi mục Song Ngữ.');
    } catch {
      showToast('Lỗi khi xoá!', 'error');
    }
  };

  const moveBilingualOrder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= bilingualMovies.length) return;
    const a = bilingualMovies[index];
    const b = bilingualMovies[targetIndex];
    try {
      await Promise.all([
        saveBilingualMovie({ ...a, order: b.order }),
        saveBilingualMovie({ ...b, order: a.order }),
      ]);
    } catch {
      showToast('Lỗi khi đổi thứ tự!', 'error');
    }
  };

  // ─── Quản lý Server tùy chỉnh (ghi đè/thêm link embed & m3u8) ────────────
  const addCustomServer = () => {
    setOverrideForm(f => {
      const list = f.customServers || [];
      const n = list.length + 1;
      return { ...f, customServers: [...list, { server_name: `Server ${n}`, server_data: [] }] };
    });
  };

  const removeCustomServer = (idx: number) => {
    setOverrideForm(f => ({ ...f, customServers: (f.customServers || []).filter((_, i) => i !== idx) }));
  };

  const updateCustomServerName = (idx: number, name: string) => {
    setOverrideForm(f => ({
      ...f,
      customServers: (f.customServers || []).map((s, i) => i === idx ? { ...s, server_name: name } : s),
    }));
  };

  const addCustomEpisode = (serverIdx: number) => {
    setOverrideForm(f => ({
      ...f,
      customServers: (f.customServers || []).map((s, i) => {
        if (i !== serverIdx) return s;
        const n = s.server_data.length + 1;
        return { ...s, server_data: [...s.server_data, { name: `Tập ${n}`, slug: `tap-${n}`, link_embed: '', link_m3u8: '' }] };
      }),
    }));
  };

  const removeCustomEpisode = (serverIdx: number, epIdx: number) => {
    setOverrideForm(f => ({
      ...f,
      customServers: (f.customServers || []).map((s, i) => {
        if (i !== serverIdx) return s;
        return { ...s, server_data: s.server_data.filter((_, j) => j !== epIdx) };
      }),
    }));
  };

  const updateCustomEpisode = (serverIdx: number, epIdx: number, field: 'name' | 'slug' | 'link_embed' | 'link_m3u8', value: string) => {
    setOverrideForm(f => ({
      ...f,
      customServers: (f.customServers || []).map((s, i) => {
        if (i !== serverIdx) return s;
        return { ...s, server_data: s.server_data.map((ep, j) => j === epIdx ? { ...ep, [field]: value } : ep) };
      }),
    }));
  };

  // Ô "Link video" duy nhất — tự nhận diện Google Drive / m3u8 / embed thường,
  // giống hệt cách nhập link cho phim up thủ công (chỉ cần dán 1 link).
  const updateCustomEpisodeLink = (serverIdx: number, epIdx: number, rawLink: string) => {
    setOverrideForm(f => ({
      ...f,
      customServers: (f.customServers || []).map((s, i) => {
        if (i !== serverIdx) return s;
        return {
          ...s,
          server_data: s.server_data.map((ep, j) => j === epIdx ? { ...ep, ...linkToEpisodeFields(rawLink), _rawLink: rawLink } : ep),
        };
      }),
    }));
  };

  const deleteOverride = async (slug: string) => {
    if (!confirm('Xóa chỉnh sửa? Phim sẽ về data gốc từ API.')) return;
    try {
      await deleteMovieOverride(slug);
      showToast('Đã xóa, phim về data gốc!');
    } catch {
      showToast('Lỗi!', 'error');
    }
  };

  const logoInputRef = useRef<HTMLInputElement>(null);

  // ── Sidebar navigation state ──────────────────────────────────────────────
  // Mục đang mở lấy từ URL (/daophim/admin/up-phim-thu-cong …) → nút Quay lại của trình duyệt/điện thoại
  // chuyển về mục trước đó trong Admin, tải lại trang vẫn giữ đúng mục.
  const location = useLocation();
  const navigate = useNavigate();
  const activeSection = sectionFromPath(location.pathname) ?? 'section-realtime';
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Gõ sai đường dẫn (vd /daophim/admin/abc) → đưa về trang Tổng quan, không tạo thêm lịch sử
  useEffect(() => {
    if (sectionFromPath(location.pathname) === null) navigate(ADMIN_BASE, { replace: true });
  }, [location.pathname, navigate]);

  // Tiêu đề tab theo mục đang mở
  useEffect(() => {
    const label = NAV_SECTIONS.find(s => s.id === activeSection)?.label || 'Tổng quan';
    document.title = `Admin · ${label} | Đảo Phim`;
  }, [activeSection]);

  const scrollToSection = (id: string) => {
    setDrawerOpen(false);
    const to = adminPathFor(id);
    if (to !== location.pathname.replace(/\/+$/, '')) navigate(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => setToast({ message, type });

  const saveSettings = async () => {
    try {
      await saveSiteSettingsFirestore(settings);
      showToast('Đã lưu cài đặt thành công! (áp dụng cho mọi người dùng)');
    } catch (e) {
      console.error(e);
      showToast(describeFirebaseError(e), 'error');
    }
  };

  // saveMovies không còn dùng localStorage — Firestore subscription tự cập nhật state

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('File quá lớn! Tối đa 5MB', 'error'); return; }
    try {
      // Firestore giới hạn 1MB/tài liệu → thu nhỏ logo về tối đa 400px (thường < 100KB)
      const dataUrl = await resizeImageToDataUrl(file, 400);
      if (dataUrl.length > 400 * 1024) { showToast('Logo vẫn quá nặng, hãy chọn ảnh đơn giản hơn hoặc nhỏ hơn.', 'error'); return; }
      setSettings(s => ({ ...s, logoImage: dataUrl, logoType: 'image' }));
      showToast('Đã tải logo lên! Nhớ bấm Lưu cài đặt.');
    } catch {
      showToast('Không đọc được file ảnh này!', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Logo tên phim (PNG nền trong suốt) cho banner PC: ưu tiên tải lên Storage, lỗi thì lưu dạng ảnh nhúng (đã thu nhỏ)
  const titleLogoInputRef = useRef<HTMLInputElement>(null);
  const [titleLogoBusy, setTitleLogoBusy] = useState(false);
  const handleTitleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { showToast('Chỉ nhận file ảnh (PNG/WebP/SVG)', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('File quá lớn! Tối đa 5MB', 'error'); return; }
    setTitleLogoBusy(true);
    try {
      let url = '';
      try {
        const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
        const r = storageRef(storage, `title-logos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
        await uploadBytes(r, file, { contentType: file.type });
        url = await getDownloadURL(r);
      } catch {
        url = await resizeImageToDataUrl(file, 720);
        if (url.length > 600 * 1024) { showToast('Logo quá nặng, hãy dùng ảnh nhỏ hơn hoặc dán link ảnh.', 'error'); return; }
      }
      setMovieForm(f => ({ ...f, titleLogoUrl: url }));
      showToast('Đã tải logo tên phim! Nhớ bấm Lưu phim.');
    } catch {
      showToast('Không đọc được file ảnh này!', 'error');
    } finally {
      setTitleLogoBusy(false);
    }
  };

  const submitMovie = async () => {
    const validEpisodes = movieEpisodes.filter(e => e.embedUrl.trim());
    const firstEpisodeUrl = validEpisodes[0]?.embedUrl || movieForm.embedUrl || '';
    if (!movieForm.name || !firstEpisodeUrl) { showToast('Vui lòng điền tên phim và ít nhất 1 link nhúng!', 'error'); return; }
    try {
      // Helper: strip undefined values so Firestore doesn't reject
      const clean = <T extends object>(obj: T): T =>
        Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;

      if (editingId) {
        const updateData = clean({
          name: movieForm.name || '',
          originName: movieForm.originName || '',
          year: movieForm.year || new Date().getFullYear().toString(),
          quality: movieForm.quality || 'HD',
          lang: movieForm.lang || 'Vietsub',
          type: movieForm.type || 'phim-le',
          status: movieForm.status || 'Hoàn thành',
          posterUrl: movieForm.posterUrl || '',
          embedUrl: firstEpisodeUrl,
          // Sửa phim từ nhiều tập về 1 tập: phải XÓA field cũ, nếu chỉ bỏ qua thì Firestore vẫn giữ danh sách tập cũ
          episodes: (validEpisodes.length > 1 ? validEpisodes : deleteField()) as any,
          description: movieForm.description || '',
          isUpcoming: movieForm.isUpcoming || false,
          pinBanner: movieForm.pinBanner || false,
          bannerImageUrl: movieForm.bannerImageUrl || '',
          titleLogoUrl: movieForm.titleLogoUrl || '',
          releaseDate: movieForm.releaseDate || '',
          upcomingType: movieForm.upcomingType || 'movie',
          airingDay: movieForm.airingDay || '',
          airingTime: movieForm.airingTime || '',
          watermarkEnabled: movieForm.watermarkEnabled || false,
          watermarkType: movieForm.watermarkType || 'marquee',
          watermarkText: movieForm.watermarkText || '',
          watermarkLogoUrl: movieForm.watermarkLogoUrl || '',
          watermarkPosition: movieForm.watermarkPosition || 'bottom',
        });
        await updateManualMovie(editingId, updateData as Partial<ManualMovie>);
        showToast('Đã cập nhật phim!');
      } else {
        const newMovie = clean({
          name: movieForm.name || '',
          originName: movieForm.originName || '',
          year: movieForm.year || new Date().getFullYear().toString(),
          quality: movieForm.quality || 'HD',
          lang: movieForm.lang || 'Vietsub',
          type: movieForm.type || 'phim-le',
          status: movieForm.status || 'Hoàn thành',
          posterUrl: movieForm.posterUrl || '',
          embedUrl: firstEpisodeUrl,
          episodes: validEpisodes.length > 1 ? validEpisodes : undefined,
          description: movieForm.description || '',
          isUpcoming: movieForm.isUpcoming || false,
          pinBanner: movieForm.pinBanner || false,
          bannerImageUrl: movieForm.bannerImageUrl || '',
          titleLogoUrl: movieForm.titleLogoUrl || '',
          releaseDate: movieForm.releaseDate || '',
          upcomingType: movieForm.upcomingType || 'movie',
          airingDay: movieForm.airingDay || '',
          airingTime: movieForm.airingTime || '',
          watermarkEnabled: movieForm.watermarkEnabled || false,
          watermarkType: movieForm.watermarkType || 'marquee',
          watermarkText: movieForm.watermarkText || '',
          watermarkLogoUrl: movieForm.watermarkLogoUrl || '',
          watermarkPosition: movieForm.watermarkPosition || 'bottom',
          createdAt: Date.now(),
        });
        const newId = await createManualMovie(newMovie as Omit<ManualMovie, 'id'>);
        showToast('Đã thêm phim mới! 🎬');
        notifyManualMovie({ ...newMovie, id: newId || '' } as ManualMovie);
      }
    } catch (err) {
      console.error('[submitMovie] Lỗi:', err);
      showToast('Lỗi khi lưu phim: ' + (err instanceof Error ? err.message : String(err)), 'error');
      return;
    }
    setMovieForm({});
    setMovieEpisodes([{ label: 'Full', embedUrl: '' }]);
    setEditingId(null);
    setShowMovieForm(false);
  };

  const deleteMovie = async (id: string) => {
    if (!confirm('Xóa phim này?')) return;
    try {
      await deleteManualMovie(id);
      showToast('Đã xóa phim!');
    } catch { showToast('Lỗi khi xóa phim!', 'error'); }
  };

  const editMovie = (movie: ManualMovie) => {
    setMovieForm(movie);
    // Restore episodes: use existing episodes array, or create from embedUrl fallback
    if (movie.episodes && movie.episodes.length > 0) {
      setMovieEpisodes(movie.episodes);
    } else {
      setMovieEpisodes([{ label: 'Full', embedUrl: movie.embedUrl || '' }]);
    }
    setEditingId(movie.id);
    setShowMovieForm(true);
    setTimeout(() => { const el = document.getElementById("movie-form-section"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
  };

  // ── CRUD phim sắp chiếu (collection riêng) ──
  const submitUpcoming = async () => {
    if (!upcomingForm.name) { showToast('Vui lòng điền tên phim!', 'error'); return; }
    try {
      if (editingUpcomingId) {
        await updateUpcomingMovie(editingUpcomingId, upcomingForm as Partial<UpcomingMovie>);
        showToast('Đã cập nhật phim sắp chiếu!');
      } else {
        await createUpcomingMovie({
          name: upcomingForm.name || '',
          originName: upcomingForm.originName || '',
          year: upcomingForm.year || new Date().getFullYear().toString(),
          posterUrl: upcomingForm.posterUrl || '',
          description: upcomingForm.description || '',
          releaseDate: upcomingForm.releaseDate || '',
          upcomingType: upcomingForm.upcomingType || 'movie',
          trailerUrl: upcomingForm.trailerUrl || '',
          genres: upcomingForm.genres || [],
          createdAt: Date.now(),
        });
        showToast('Đã thêm phim sắp chiếu!');
      }
    } catch { showToast('Lỗi khi lưu!', 'error'); return; }
    setUpcomingForm({});
    setEditingUpcomingId(null);
    setShowUpcomingForm(false);
  };

  const deleteUpcomingItem = async (id: string) => {
    if (!confirm('Xóa phim sắp chiếu này?')) return;
    try {
      await deleteUpcomingMovie(id);
      showToast('Đã xóa!');
    } catch { showToast('Lỗi khi xóa!', 'error'); }
  };

  const editUpcoming = (movie: UpcomingMovie) => {
    setUpcomingForm(movie);
    setEditingUpcomingId(movie.id);
    setShowUpcomingForm(true);
    setTimeout(() => { const el = document.getElementById("upcoming-form-section"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
  };

  const resetSettings = async () => {
    if (!confirm('Khôi phục cài đặt mặc định?')) return;
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem('site_settings');
    try { await saveSiteSettingsFirestore(DEFAULT_SETTINGS); } catch (e) { console.error(e); }
    window.dispatchEvent(new Event('site_settings_updated'));
    showToast('Đã khôi phục cài đặt mặc định!');
  };

  return (
    <AdminShell
      active={activeSection}
      onNavigate={scrollToSection}
      onLogout={onLogout}
      headerRight={
        <button onClick={saveSettings}
          className="h-10 px-4 rounded-xl bg-green-500 hover:bg-green-400 active:scale-95 text-slate-950 font-bold text-sm flex items-center gap-1.5 transition-all shadow-lg shadow-green-500/20">
          <Save size={15} /> <span className="hidden sm:inline">Lưu tất cả</span>
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        {/* TỔNG QUAN */}
        {activeSection === 'section-realtime' && (
        <div id="section-realtime">
          <Dashboard
            movieCount={movies.length}
            upcomingCount={upcomingMovies.length}
            onNavigate={scrollToSection}
            onQuickAddMovie={() => { scrollToSection('section-movies'); setMovieForm({}); setMovieEpisodes([{ label: 'Full', embedUrl: '' }]); setEditingId(null); setShowMovieForm(true); }}
          />
        </div>
        )}

          {/* LOGO & THƯƠNG HIỆU */}
          {activeSection === 'section-brand' && (
          <div id="section-brand">
            <SectionCard title="Logo & Thương hiệu" icon={Palette} color="indigo">
              <div className="flex flex-col gap-5 pt-4">
                <InputRow label="Kiểu Logo" hint="Chọn cách hiển thị logo">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'icon', label: '🎬 Icon mặc định' },
                    { value: 'image', label: '🖼️ Hình ảnh' },
                    { value: 'text', label: '✏️ Chỉ chữ' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setSettings(s => ({ ...s, logoType: opt.value as any }))}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${settings.logoType === opt.value ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-300' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:border-slate-600'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </InputRow>

              {settings.logoType === 'image' && (
                <InputRow label="Upload Logo" hint="PNG/SVG, tối đa 2MB">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <button onClick={() => logoInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-slate-700/60 rounded-xl text-sm text-slate-300 hover:bg-slate-700 transition-all">
                        <Upload size={16} /> Chọn ảnh logo
                      </button>
                      {settings.logoImage && (
                        <button onClick={() => setSettings(s => ({ ...s, logoImage: '' }))} className="text-red-400 hover:text-red-300 text-xs flex items-center gap-1">
                          <X size={14} /> Xóa
                        </button>
                      )}
                    </div>
                    <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                    {settings.logoImage && (
                      <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/40 w-fit">
                        <img src={settings.logoImage} alt="Logo preview" className="h-10 object-contain" />
                      </div>
                    )}
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Hoặc nhập URL ảnh</label>
                      <input type="url" placeholder="https://example.com/logo.png" value={settings.logoImage} onChange={e => setSettings(s => ({ ...s, logoImage: e.target.value }))} className="input-field text-sm" />
                    </div>
                  </div>
                </InputRow>
              )}

              {settings.logoType === 'text' && (
                <InputRow label="Chữ Logo">
                  <input type="text" value={settings.logoText} onChange={e => setSettings(s => ({ ...s, logoText: e.target.value }))} className="input-field" placeholder="ĐẢO PHIM" />
                </InputRow>
              )}

              <InputRow label="Tên Website">
                <input type="text" value={settings.siteName} onChange={e => setSettings(s => ({ ...s, siteName: e.target.value }))} className="input-field" placeholder="ĐẢO PHIM" />
              </InputRow>

              <InputRow label="Mô tả Website" hint="Hiển thị ở footer">
                <textarea rows={3} value={settings.siteDescription} onChange={e => setSettings(s => ({ ...s, siteDescription: e.target.value }))} className="input-field resize-none" placeholder="Website xem phim..." />
              </InputRow>

              <InputRow label="Dòng chữ đối tác (cuối footer)" hint="Hiện ở dòng cuối cùng của trang, cạnh © bản quyền. Để trống thì ẨN dòng này.">
                <input type="text" value={settings.footerPartnerText ?? ''} onChange={e => setSettings(s => ({ ...s, footerPartnerText: e.target.value }))} className="input-field" placeholder="Đối tác ... - THÁNG 12" />
                {settings.footerPartnerText?.trim() && (
                  <p className="mt-2 px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-500 text-[11.5px] text-center">Xem trước: {settings.footerPartnerText}</p>
                )}
              </InputRow>

              <InputRow label="Link khi bấm vào dòng đối tác (tuỳ chọn)" hint="Có link thì dòng chữ đối tác bấm được, mở ở tab mới. Để trống = chỉ hiện chữ.">
                <input type="url" value={settings.footerPartnerLink || ''} onChange={e => setSettings(s => ({ ...s, footerPartnerLink: e.target.value }))} className="input-field" placeholder="https://..." />
              </InputRow>

              <InputRow label="Email đặt quảng cáo" hint="Hiển thị ở phần liên hệ đặt ads cuối trang">
                <input type="email" value={settings.adsEmail} onChange={e => setSettings(s => ({ ...s, adsEmail: e.target.value }))} className="input-field" placeholder="adsdaophim@gmail.com" />
              </InputRow>

              <InputRow label="Telegram đặt quảng cáo" hint="Username Telegram (không cần @), hiển thị thêm nút Telegram cạnh email ở footer. Để trống nếu không muốn hiện.">
                <input type="text" value={settings.adsTelegram || ''} onChange={e => setSettings(s => ({ ...s, adsTelegram: e.target.value.replace(/^@/, '') }))} className="input-field" placeholder="daophim_ads" />
              </InputRow>

              <InputRow label="Link nhóm Discord" hint="Hiển thị banner mời vào nhóm Discord ở trang Chi tiết phim & trang Xem phim. Để trống thì ẨN banner này.">
                <input type="text" value={settings.discordUrl || ''} onChange={e => setSettings(s => ({ ...s, discordUrl: e.target.value }))} className="input-field" placeholder="https://discord.gg/xxxxxxx" />
              </InputRow>

              <InputRow label="Hotline" hint="Hiển thị ở mục Liên hệ cuối trang. Để trống nếu không muốn hiện.">
                <input type="text" value={settings.phone || ''} onChange={e => setSettings(s => ({ ...s, phone: e.target.value }))} className="input-field" placeholder="0909 xxx xxx" />
              </InputRow>

              <InputRow label="Email liên hệ chung" hint="Hiển thị ở mục Liên hệ cuối trang. Để trống thì dùng chung email đặt quảng cáo ở trên.">
                <input type="email" value={settings.email || ''} onChange={e => setSettings(s => ({ ...s, email: e.target.value }))} className="input-field" placeholder="support@daophim.online" />
              </InputRow>

              <InputRow label="Link Facebook" hint="Để trống thì ẨN icon Facebook ở footer.">
                <input type="text" value={settings.facebookUrl || ''} onChange={e => setSettings(s => ({ ...s, facebookUrl: e.target.value }))} className="input-field" placeholder="https://facebook.com/..." />
              </InputRow>

              <InputRow label="Link Instagram" hint="Để trống thì ẨN icon Instagram ở footer.">
                <input type="text" value={settings.instagramUrl || ''} onChange={e => setSettings(s => ({ ...s, instagramUrl: e.target.value }))} className="input-field" placeholder="https://instagram.com/..." />
              </InputRow>

              <InputRow label="Link Youtube" hint="Để trống thì ẨN icon Youtube ở footer.">
                <input type="text" value={settings.youtubeUrl || ''} onChange={e => setSettings(s => ({ ...s, youtubeUrl: e.target.value }))} className="input-field" placeholder="https://youtube.com/@..." />
              </InputRow>

              <InputRow label="Chữ trên banner Discord" hint="Để trống dùng chữ mặc định.">
                <input type="text" value={settings.discordBannerText || ''} onChange={e => setSettings(s => ({ ...s, discordBannerText: e.target.value }))} className="input-field" placeholder="THAM GIA NHÓM DISCORD - CẬP NHẬT PHIM MỚI MỖI NGÀY" />
              </InputRow>

              <InputRow label="Ảnh banner Discord (tuỳ chọn)" hint="Dán link ảnh nếu muốn dùng banner tự thiết kế thay vì banner mặc định.">
                <input type="text" value={settings.discordBannerImage || ''} onChange={e => setSettings(s => ({ ...s, discordBannerImage: e.target.value }))} className="input-field" placeholder="https://..." />
              </InputRow>

              <InputRow label="Link video quảng cáo (pre-roll)" hint="Link file .mp4 hoặc .m3u8. Video này sẽ tự phát đè lên player trước khi vào phim (mỗi tập hiện 1 lần). Để trống ô này = tắt quảng cáo, không cần công tắc riêng.">
                <input type="text" value={settings.videoAdUrl || ''} onChange={e => setSettings(s => ({ ...s, videoAdUrl: e.target.value }))} className="input-field" placeholder="https://.../quang-cao.mp4" />
              </InputRow>

              <InputRow label="Số giây trước khi cho Bỏ qua" hint="Người xem phải xem tối thiểu bấy nhiêu giây mới hiện nút 'Bỏ qua quảng cáo'. Để 0 = cho bỏ qua ngay.">
                <input type="number" min={0} max={60} value={settings.videoAdSkipSeconds ?? 5} onChange={e => setSettings(s => ({ ...s, videoAdSkipSeconds: Math.max(0, parseInt(e.target.value) || 0) }))} className="input-field" placeholder="5" />
              </InputRow>

              <InputRow label="Link đích khi bấm vào quảng cáo (tuỳ chọn)" hint="Người xem bấm vào video quảng cáo sẽ mở link này ở tab mới. Để trống nếu chỉ muốn phát video, không cần link đích.">
                <input type="text" value={settings.videoAdLink || ''} onChange={e => setSettings(s => ({ ...s, videoAdLink: e.target.value }))} className="input-field" placeholder="https://doi-tac-quang-cao.com" />
              </InputRow>

              <InputRow label="Cảnh báo copy (trang Up phim thủ công)" hint="Hiển thị dưới video ở trang xem phim up thủ công.">
                <div className="flex items-center gap-3 mb-2">
                  <button
                    type="button"
                    onClick={() => setSettings(s => ({ ...s, manualCopyWarningEnabled: !s.manualCopyWarningEnabled }))}
                    className={cn(
                      'relative w-11 h-6 rounded-full transition-colors shrink-0',
                      settings.manualCopyWarningEnabled ? 'bg-green-500' : 'bg-slate-700'
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform',
                        settings.manualCopyWarningEnabled ? 'translate-x-5' : 'translate-x-0'
                      )}
                    />
                  </button>
                  <span className="text-sm text-slate-300">
                    {settings.manualCopyWarningEnabled ? 'Đang bật — hiện trên trang xem phim' : 'Đang tắt — ẩn hoàn toàn'}
                  </span>
                </div>
                <textarea rows={2} value={settings.manualCopyWarning || ''} onChange={e => setSettings(s => ({ ...s, manualCopyWarning: e.target.value }))} className="input-field resize-none" placeholder="Video thuộc bản quyền độc quyền..." disabled={!settings.manualCopyWarningEnabled} />
              </InputRow>

              <InputRow label="Domain API phim (nâng cao)" hint="Domain gốc lấy dữ liệu phim (KKPhim/phimapi.com). Chỉ đổi khi domain gốc bị sập, cần chuyển sang domain mirror khác. Để trống = dùng mặc định phimapi.com.">
                <input
                  type="text"
                  value={settings.apiBaseUrl || ''}
                  onChange={e => setSettings(s => ({ ...s, apiBaseUrl: e.target.value }))}
                  className="input-field font-mono text-sm"
                  placeholder="https://phimapi.com"
                />
              </InputRow>

              <InputRow label="Giao diện mặc định của website" hint="Áp dụng cho khách chưa tự chỉnh giao diện. Người xem vẫn đổi được trong nút bảng màu trên thanh menu (hoặc trang /giao-dien).">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[{ id: '', name: 'Đảo Phim (gốc)', accent: '#22c55e' }, ...THEME_PRESETS.filter(p => p.id !== 'dao-phim').map(p => ({ id: p.id, name: p.name, accent: p.prefs.accent || '#22c55e' }))].map(p => (
                    <button key={p.id || 'default'} type="button" onClick={() => setSettings(s => ({ ...s, themePreset: p.id }))}
                      className={cn('flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-sm font-bold transition-all',
                        (settings.themePreset || '') === p.id ? 'border-[var(--primary)] bg-[rgba(var(--accent-rgb),.12)] text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500')}>
                      <span className="w-4 h-4 rounded-full shrink-0" style={{ background: p.accent }} />{p.name}
                    </button>
                  ))}
                </div>
              </InputRow>
            </div>
            </SectionCard>
          </div>
          )}

          {/* QUẢN LÝ PHIM THỦ CÔNG */}
          {activeSection === 'section-movies' && (
          <div id="section-movies" className="flex flex-col gap-6">
            <SectionCard title="Ghim phim API lên banner trang chủ" icon={Film} color="orange">
              <AdminBannerPins showToast={showToast} />
            </SectionCard>
            <SectionCard title="Quản lý phim thủ công" icon={Film} color="orange">
              <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Tổng: <span className="text-white font-bold">{movies.length}</span> phim thủ công
                </p>
                <button onClick={() => { setMovieForm({}); setMovieEpisodes([{ label: 'Full', embedUrl: '' }]); setEditingId(null); setShowMovieForm(v => !v); }} className="btn-primary flex items-center gap-2 text-sm py-2">
                  {showMovieForm ? <X size={16} /> : <Plus size={16} />}
                  {showMovieForm ? 'Đóng form' : 'Thêm phim mới'}
                </button>
              </div>

              {showMovieForm && (
                <div id="movie-form-section" className="bg-slate-800/40 border border-indigo-500/30 rounded-2xl p-5 flex flex-col gap-4">
                  <h3 className="font-bold text-white text-base">{editingId ? '✏️ Chỉnh sửa phim' : '➕ Thêm phim mới'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên phim *</label>
                      <input value={movieForm.name || ''} onChange={e => setMovieForm(f => ({ ...f, name: e.target.value }))} className="input-field text-sm" placeholder="Tên tiếng Việt" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên gốc</label>
                      <input value={movieForm.originName || ''} onChange={e => setMovieForm(f => ({ ...f, originName: e.target.value }))} className="input-field text-sm" placeholder="Original title" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Năm</label>
                      <input value={movieForm.year || ''} onChange={e => setMovieForm(f => ({ ...f, year: e.target.value }))} className="input-field text-sm" placeholder="2025" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Chất lượng</label>
                      <select value={movieForm.quality || 'HD'} onChange={e => setMovieForm(f => ({ ...f, quality: e.target.value }))} className="input-field text-sm">
                        <option>HD</option><option>FHD</option><option>4K</option><option>CAM</option><option>SD</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Ngôn ngữ</label>
                      <select value={movieForm.lang || 'Vietsub'} onChange={e => setMovieForm(f => ({ ...f, lang: e.target.value }))} className="input-field text-sm">
                        <option>Vietsub</option><option>Lồng Tiếng</option><option>Thuyết Minh</option><option>Nguyên bản</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Loại phim</label>
                      <select value={movieForm.type || 'phim-le'} onChange={e => setMovieForm(f => ({ ...f, type: e.target.value }))} className="input-field text-sm">
                        <option value="phim-le">Phim lẻ</option>
                        <option value="phim-bo">Phim bộ</option>
                        <option value="hoat-hinh">Hoạt hình</option>
                        <option value="phim-chieu-rap">Chiếu rạp</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 flex items-center gap-1">
                      URL Poster / Thumbnail
                    </label>
                    <input value={movieForm.posterUrl || ''} onChange={e => setMovieForm(f => ({ ...f, posterUrl: e.target.value }))} className="input-field text-sm" placeholder="https://example.com/poster.jpg" />
                  </div>
                  {/* ── Multi-episode editor ── */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                        Danh sách tập *
                        <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">Bắt buộc</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setMovieEpisodes(eps => [...eps, { label: `Tập ${eps.length + 1}`, embedUrl: '' }])}
                        className="text-[11px] bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors"
                      >
                        + Thêm tập
                      </button>
                    </div>
                    <div className="flex flex-col gap-2">
                      {movieEpisodes.map((ep, idx) => {
                        const isM3u8 = /\.m3u8($|\?)/i.test(ep.embedUrl.trim());
                        return (
                        <div key={idx} className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/60 rounded-xl p-2.5">
                          <input
                            value={ep.label}
                            onChange={e => setMovieEpisodes(eps => eps.map((ep2, i) => i === idx ? { ...ep2, label: e.target.value } : ep2))}
                            className="input-field text-sm w-24 shrink-0"
                            placeholder="Tập 1"
                          />
                          <div className="flex-1 min-w-0 relative">
                            <input
                              value={ep.embedUrl}
                              onChange={e => setMovieEpisodes(eps => eps.map((ep2, i) => i === idx ? { ...ep2, embedUrl: e.target.value } : ep2))}
                              className={`input-field text-sm w-full ${isM3u8 ? 'pr-16' : ''}`}
                              placeholder="https://player.phim.vn/embed/... hoặc https://cdn.example.com/video.m3u8"
                            />
                            {isM3u8 && (
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1.5 py-0.5 rounded-full font-bold pointer-events-none select-none">M3U8</span>
                            )}
                          </div>
                          {movieEpisodes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setMovieEpisodes(eps => eps.filter((_, i) => i !== idx))}
                              className="text-red-400 hover:text-red-300 shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors text-base font-bold"
                              title="Xóa tập"
                            >×</button>
                          )}
                        </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">Phim lẻ: 1 tập "Full". Phim bộ: thêm từng tập (Tập 1, Tập 2...). Hỗ trợ link embed và link M3U8 (.m3u8).</p>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">Mô tả</label>
                    <textarea rows={3} value={movieForm.description || ''} onChange={e => setMovieForm(f => ({ ...f, description: e.target.value }))} className="input-field text-sm resize-none" placeholder="Nội dung phim..." />
                  </div>

                  {/* ── Ghim lên banner trang chủ ── */}
                  <div className="border border-indigo-500/30 rounded-xl p-4 bg-indigo-500/5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-indigo-300 text-sm font-black">📌 Ghim lên banner trang chủ</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Phim hiện đầu tiên ở banner poster lớn ngay đầu trang chủ</p>
                      </div>
                      <button
                        onClick={() => setMovieForm(f => ({ ...f, pinBanner: !f.pinBanner }))}
                        className={`w-11 h-6 shrink-0 rounded-full border transition-all relative ${movieForm.pinBanner ? 'bg-indigo-600 border-indigo-500' : 'bg-slate-700 border-slate-600'}`}>
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${movieForm.pinBanner ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    {movieForm.pinBanner && (
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1 block">Ảnh ngang cho banner PC (tuỳ chọn)</label>
                        <input value={movieForm.bannerImageUrl || ''} onChange={e => setMovieForm(f => ({ ...f, bannerImageUrl: e.target.value }))}
                          className="input-field text-sm" placeholder="https://... (tỉ lệ 16:9). Bỏ trống = dùng poster" />
                      </div>
                    )}
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Logo tên phim trên banner PC (tuỳ chọn)</label>
                      <div className="flex gap-2">
                        <input value={(movieForm.titleLogoUrl || '').startsWith('data:') ? '(ảnh đã tải lên)' : (movieForm.titleLogoUrl || '')}
                          onChange={e => setMovieForm(f => ({ ...f, titleLogoUrl: e.target.value }))}
                          className="input-field text-sm flex-1 min-w-0" placeholder="Dán link PNG nền trong suốt hoặc bấm Tải lên" />
                        <button type="button" disabled={titleLogoBusy} onClick={() => titleLogoInputRef.current?.click()}
                          className="shrink-0 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-1.5">
                          <Upload size={14} /> {titleLogoBusy ? 'Đang tải…' : 'Tải lên'}
                        </button>
                        {movieForm.titleLogoUrl && (
                          <button type="button" onClick={() => setMovieForm(f => ({ ...f, titleLogoUrl: '' }))}
                            className="shrink-0 px-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-sm">Xóa</button>
                        )}
                        <input ref={titleLogoInputRef} type="file" accept="image/png,image/webp,image/svg+xml,image/*" className="hidden" onChange={handleTitleLogoUpload} />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">Hiện thay chữ tên phim ở banner lớn trên máy tính (điện thoại vẫn hiện chữ). Nên dùng PNG/WebP nền trong suốt, ngang khoảng 800px.</p>
                      {movieForm.titleLogoUrl && (
                        <div className="mt-2 rounded-xl border border-slate-700 p-3 bg-[linear-gradient(135deg,#0b1020,#1e293b)]">
                          <img src={movieForm.titleLogoUrl} alt="Xem trước logo" className="max-h-24 max-w-full object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,.6)]"
                            onError={e => { (e.currentTarget as HTMLImageElement).style.opacity = '.25'; }} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── Phim sắp chiếu ── */}
                  <div className="border border-green-600/30 rounded-xl p-4 bg-green-600/5 flex flex-col gap-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-green-400 text-sm font-black">🎬 Phim Sắp Chiếu</span>
                      <span className="text-[10px] text-slate-500">(Hiển thị vào section "Anime/Phim Sắp Chiếu")</span>
                    </div>
                    {/* Toggle sắp chiếu */}
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-slate-400 font-semibold">Đánh dấu là Sắp Chiếu</label>
                      <button
                        onClick={() => setMovieForm(f => ({ ...f, isUpcoming: !f.isUpcoming }))}
                        className={`w-11 h-6 rounded-full border transition-all relative ${movieForm.isUpcoming ? 'bg-green-600 border-green-500' : 'bg-slate-700 border-slate-600'}`}>
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${movieForm.isUpcoming ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    {movieForm.isUpcoming && (
                      <>
                        {/* Ngày ra mắt */}
                        <div>
                          <label className="text-xs text-slate-400 font-semibold mb-1 block">Ngày / Thời gian ra mắt</label>
                          <input value={movieForm.releaseDate || ''} onChange={e => setMovieForm(f => ({ ...f, releaseDate: e.target.value }))}
                            className="input-field text-sm" placeholder="VD: 15/06/2025 hoặc Quý 3 2025" />
                        </div>
                        {/* Loại sắp chiếu */}
                        <div>
                          <label className="text-xs text-slate-400 font-semibold mb-1 block">Phân loại</label>
                          <select value={movieForm.upcomingType || 'anime'} onChange={e => setMovieForm(f => ({ ...f, upcomingType: e.target.value as any }))} className="input-field text-sm">
                            <option value="anime">Anime Sắp Chiếu</option>
                            <option value="movie">Phim Lẻ Sắp Chiếu</option>
                            <option value="series">Phim Bộ Sắp Chiếu</option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                  {/* ── Lịch chiếu ── */}
                  <div className="border border-blue-600/30 rounded-xl p-4 bg-blue-600/5 flex flex-col gap-3">
                    <span className="text-blue-400 text-sm font-black">📅 Lịch Chiếu (tùy chọn)</span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1 block">Ngày chiếu</label>
                        <select value={movieForm.airingDay || ''} onChange={e => setMovieForm(f => ({ ...f, airingDay: e.target.value }))} className="input-field text-sm">
                          <option value="">-- Không có --</option>
                          <option value="Thứ 2">Thứ 2</option>
                          <option value="Thứ 3">Thứ 3</option>
                          <option value="Thứ 4">Thứ 4</option>
                          <option value="Thứ 5">Thứ 5</option>
                          <option value="Thứ 6">Thứ 6</option>
                          <option value="Thứ 7">Thứ 7</option>
                          <option value="Chủ nhật">Chủ nhật</option>
                          <option value="Hàng ngày">Hàng ngày</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1 block">Giờ chiếu</label>
                        <input value={movieForm.airingTime || ''} onChange={e => setMovieForm(f => ({ ...f, airingTime: e.target.value }))} className="input-field text-sm" placeholder="VD: 9:30 Tối" />
                      </div>
                    </div>
                  </div>

                  {/* ── Bảo vệ phim (Watermark) ── */}
                  <div className="border border-orange-500/30 rounded-xl p-4 bg-orange-500/5 flex flex-col gap-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield size={14} className="text-orange-400" />
                      <span className="text-orange-400 text-sm font-black">🛡️ Bảo Vệ Phim (Watermark)</span>
                    </div>
                    {/* Toggle bật/tắt */}
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-slate-400 font-semibold">Bật watermark cho phim này</label>
                      <button
                        onClick={() => setMovieForm(f => ({ ...f, watermarkEnabled: !f.watermarkEnabled }))}
                        className={`w-11 h-6 rounded-full border transition-all relative ${movieForm.watermarkEnabled ? 'bg-orange-500 border-orange-400' : 'bg-slate-700 border-slate-600'}`}>
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${movieForm.watermarkEnabled ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    {movieForm.watermarkEnabled && (
                      <>
                        {/* Loại watermark */}
                        <div>
                          <label className="text-xs text-slate-400 font-semibold mb-1 block">Kiểu bảo vệ</label>
                          <select
                            value={movieForm.watermarkType || 'marquee'}
                            onChange={e => setMovieForm(f => ({ ...f, watermarkType: e.target.value as any }))}
                            className="input-field text-sm"
                          >
                            <option value="marquee">📜 Dòng chữ chạy ngang</option>
                            <option value="logo">🏷️ Logo cố định góc</option>
                            <option value="both">✨ Cả hai (chữ chạy + logo)</option>
                          </select>
                        </div>
                        {/* Nội dung chữ chạy */}
                        {(movieForm.watermarkType === 'marquee' || movieForm.watermarkType === 'both' || !movieForm.watermarkType) && (
                          <>
                            <div>
                              <label className="text-xs text-slate-400 font-semibold mb-1 block">Nội dung chữ chạy</label>
                              <input
                                value={movieForm.watermarkText || ''}
                                onChange={e => setMovieForm(f => ({ ...f, watermarkText: e.target.value }))}
                                className="input-field text-sm"
                                placeholder="VD: Chỉ xem tại ĐảoPhim.com • Không reup!"
                              />
                              <p className="text-[10px] text-slate-600 mt-1">Để trống = dùng tên phim + tên site tự động</p>
                            </div>
                            <div>
                              <label className="text-xs text-slate-400 font-semibold mb-1 block">Vị trí chữ chạy</label>
                              <select
                                value={movieForm.watermarkPosition || 'bottom'}
                                onChange={e => setMovieForm(f => ({ ...f, watermarkPosition: e.target.value as any }))}
                                className="input-field text-sm"
                              >
                                <option value="top">Trên cùng</option>
                                <option value="bottom">Dưới cùng</option>
                                <option value="random">Ngẫu nhiên (khó xóa hơn)</option>
                              </select>
                            </div>
                          </>
                        )}
                        {/* Logo URL riêng */}
                        {(movieForm.watermarkType === 'logo' || movieForm.watermarkType === 'both') && (
                          <div>
                            <label className="text-xs text-slate-400 font-semibold mb-1 block">URL Logo riêng (tùy chọn)</label>
                            <input
                              value={movieForm.watermarkLogoUrl || ''}
                              onChange={e => setMovieForm(f => ({ ...f, watermarkLogoUrl: e.target.value }))}
                              className="input-field text-sm"
                              placeholder="Để trống = dùng logo site mặc định"
                            />
                          </div>
                        )}
                        <div className="flex items-start gap-2 bg-orange-500/10 border border-orange-500/20 rounded-lg px-3 py-2">
                          <AlertCircle size={13} className="text-orange-400 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-orange-300 leading-relaxed">
                            Watermark hiện đè lên player, giúp bảo vệ nguồn phim khỏi bị reup lên nơi khác.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button onClick={submitMovie} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
                      <Check size={16} /> {editingId ? 'Cập nhật phim' : 'Thêm phim'}
                    </button>
                    <button onClick={() => { setShowMovieForm(false); setMovieForm({}); setMovieEpisodes([{ label: 'Full', embedUrl: '' }]); setEditingId(null); }} className="btn-icon px-4 text-sm text-slate-400">
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              {movies.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {movies.map(movie => (
                    <div
                      key={movie.id}
                      onClick={() => editMovie(movie)}
                      className={`flex items-center gap-3 p-3 border rounded-xl transition-all cursor-pointer active:scale-[0.98] ${editingId === movie.id ? 'bg-indigo-500/10 border-indigo-500/50' : 'bg-slate-800/40 border-slate-700/30 hover:border-indigo-500/40 hover:bg-slate-800/70'}`}
                    >
                      {movie.posterUrl ? (
                        <img src={movie.posterUrl} alt={movie.name} className="w-10 h-14 object-cover rounded-lg shrink-0" />
                      ) : (
                        <div className="w-10 h-14 bg-slate-700 rounded-lg flex items-center justify-center shrink-0">
                          <Film size={16} className="text-slate-500" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-white truncate">{movie.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
                          <span>{movie.year}</span>
                          <span className="text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded text-[10px] font-bold">{movie.quality}</span>
                          <span>{movie.lang}</span>
                        </div>
                        <div className="text-[10px] text-indigo-400 mt-1 font-bold">
                          {editingId === movie.id ? '✏️ Đang chỉnh sửa...' : 'Nhấn để sửa'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={e => { e.stopPropagation(); editMovie(movie); }}
                          className="btn-icon p-2.5 hover:border-indigo-500/40 hover:text-indigo-400"
                          title="Sửa"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); deleteMovie(movie.id); }}
                          className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400"
                          title="Xóa"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-600">
                  <Film size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Chưa có phim thủ công nào.</p>
                  <p className="text-xs mt-1">Nhấn "Thêm phim mới" để bắt đầu.</p>
                </div>
              )}
            </div>

            </SectionCard>
          </div>
          )}

          {/* LIVESTREAM — tách riêng, độc lập hoàn toàn với Phim thủ công */}
          {activeSection === 'section-livestream' && (
          <div id="section-livestream">
            <LivestreamAdminSection onToast={showToast} />
          </div>
          )}

          {/* PHIM SẮP CHIẾU RẠP */}
          {activeSection === 'section-upcoming' && (
          <div id="section-upcoming">
            <SectionCard title="Phim Sắp Chiếu Rạp" icon={Film} color="green">
              <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Tổng: <span className="text-white font-bold">{upcomingMovies.length}</span> phim sắp chiếu
                  <span className="text-xs text-green-400 ml-2">• Hiển thị trên trang chủ cho mọi người</span>
                </p>
                <button onClick={() => { setUpcomingForm({ upcomingType: 'movie' }); setEditingUpcomingId(null); setShowUpcomingForm(v => !v); }} className="btn-primary flex items-center gap-2 text-sm py-2">
                  {showUpcomingForm ? <X size={16} /> : <Plus size={16} />}
                  {showUpcomingForm ? 'Đóng form' : 'Thêm phim sắp chiếu'}
                </button>
              </div>

              {showUpcomingForm && (
                <div id="upcoming-form-section" className="bg-slate-800/40 border border-green-500/30 rounded-2xl p-5 flex flex-col gap-4">
                  <h3 className="font-bold text-white text-base">{editingUpcomingId ? '✏️ Chỉnh sửa' : '🎬 Thêm phim sắp chiếu'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên phim *</label>
                      <input value={upcomingForm.name || ''} onChange={e => setUpcomingForm(f => ({ ...f, name: e.target.value }))} className="input-field text-sm" placeholder="Tên tiếng Việt" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên gốc</label>
                      <input value={upcomingForm.originName || ''} onChange={e => setUpcomingForm(f => ({ ...f, originName: e.target.value }))} className="input-field text-sm" placeholder="Original title" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Năm</label>
                      <input value={upcomingForm.year || ''} onChange={e => setUpcomingForm(f => ({ ...f, year: e.target.value }))} className="input-field text-sm" placeholder="2026" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Loại</label>
                      <select value={upcomingForm.upcomingType || 'movie'} onChange={e => setUpcomingForm(f => ({ ...f, upcomingType: e.target.value as any }))} className="input-field text-sm">
                        <option value="movie">🎬 Phim Lẻ Sắp Chiếu Rạp</option>
                        <option value="anime">🌸 Anime Sắp Chiếu</option>
                        <option value="series">📺 Phim Bộ Sắp Chiếu</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">📅 Ngày ra mắt</label>
                      <input value={upcomingForm.releaseDate || ''} onChange={e => setUpcomingForm(f => ({ ...f, releaseDate: e.target.value }))} className="input-field text-sm" placeholder="VD: 22/5/2026 hoặc Quý 3 2026" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">🔗 Trailer URL</label>
                      <input value={upcomingForm.trailerUrl || ''} onChange={e => setUpcomingForm(f => ({ ...f, trailerUrl: e.target.value }))} className="input-field text-sm" placeholder="https://youtube.com/..." />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">URL Poster</label>
                    <input value={upcomingForm.posterUrl || ''} onChange={e => setUpcomingForm(f => ({ ...f, posterUrl: e.target.value }))} className="input-field text-sm" placeholder="https://example.com/poster.jpg" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">Mô tả</label>
                    <textarea rows={3} value={upcomingForm.description || ''} onChange={e => setUpcomingForm(f => ({ ...f, description: e.target.value }))} className="input-field text-sm resize-none" placeholder="Nội dung phim..." />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button onClick={submitUpcoming} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
                      <Check size={16} /> {editingUpcomingId ? 'Cập nhật' : 'Thêm phim'}
                    </button>
                    <button onClick={() => { setShowUpcomingForm(false); setUpcomingForm({}); setEditingUpcomingId(null); }} className="btn-icon px-4 text-sm text-slate-400">
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              {upcomingMovies.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {upcomingMovies.map(movie => (
                    <div key={movie.id} onClick={() => editUpcoming(movie)}
                      className={`flex items-center gap-3 p-3 border rounded-xl transition-all cursor-pointer active:scale-[0.98] ${editingUpcomingId === movie.id ? 'bg-green-500/10 border-green-500/50' : 'bg-slate-800/40 border-slate-700/30 hover:border-green-500/40 hover:bg-slate-800/70'}`}>
                      {movie.posterUrl ? (
                        <img src={movie.posterUrl} alt={movie.name} className="w-10 h-14 object-cover rounded-lg shrink-0" />
                      ) : (
                        <div className="w-10 h-14 bg-slate-700 rounded-lg flex items-center justify-center shrink-0">
                          <Film size={16} className="text-slate-500" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-white truncate">{movie.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
                          {movie.releaseDate && <span className="text-green-400 font-bold">📅 {movie.releaseDate}</span>}
                          <span className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-1.5 py-0.5 rounded font-bold">
                            {movie.upcomingType === 'movie' ? '🎬 Chiếu rạp' : movie.upcomingType === 'anime' ? '🌸 Anime' : '📺 Phim bộ'}
                          </span>
                        </div>
                        <div className="text-[10px] text-green-400 mt-1 font-bold">
                          {editingUpcomingId === movie.id ? '✏️ Đang chỉnh sửa...' : 'Nhấn để sửa'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={e => { e.stopPropagation(); editUpcoming(movie); }} className="btn-icon p-2.5 hover:border-green-500/40 hover:text-green-400"><Edit3 size={15} /></button>
                        <button onClick={e => { e.stopPropagation(); deleteUpcomingItem(movie.id); }} className="btn-icon p-2.5 hover:border-red-500/40 hover:text-red-400"><Trash2 size={15} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-600">
                  <Film size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Chưa có phim sắp chiếu nào.</p>
                  <p className="text-xs mt-1 text-slate-500">Thêm phim để hiển thị section "Phim Sắp Chiếu Rạp" trên trang chủ cho mọi người xem.</p>
                </div>
              )}
            </div>

            </SectionCard>
          </div>
          )}

          {/* CHỈNH SỬA PHIM API */}
          {activeSection === 'section-override' && (
          <div id="section-override">
            <SectionCard title="Chỉnh sửa thông tin phim API" icon={Film} color="blue">
              <div className="flex flex-col gap-4">
              <p className="text-sm text-slate-400">
                Tìm phim theo slug → chỉnh sửa tên, mô tả, diễn viên... → lưu lên Firestore. Web sẽ hiển thị thông tin đã chỉnh thay vì data gốc từ KKPhim.
              </p>

              {/* Search box */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={overrideSearchSlug}
                  onChange={e => setOverrideSearchSlug(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && searchMovieForOverride()}
                  className="input-field flex-1 text-sm"
                  placeholder="Nhập slug phim, VD: cu-soc, doraemon-movie-45..."
                />
                <button
                  onClick={searchMovieForOverride}
                  disabled={overrideSearching}
                  className="btn-primary px-4 text-sm whitespace-nowrap"
                >
                  {overrideSearching ? '...' : '🔍 Tìm'}
                </button>
              </div>

              {/* Edit form */}
              {showOverrideForm && overrideApiMovie && (
                <div className="bg-slate-800/40 border border-blue-500/30 rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    {overrideApiMovie.thumb_url && (
                      <img src={overrideApiMovie.thumb_url.startsWith('http') ? overrideApiMovie.thumb_url : `https://phimimg.com/${overrideApiMovie.thumb_url}`}
                        alt="" className="w-12 h-16 object-cover rounded-lg" />
                    )}
                    <div>
                      <p className="font-bold text-white text-sm">{overrideApiMovie.name}</p>
                      <p className="text-xs text-slate-500">slug: {overrideForm.slug}</p>
                      <p className="text-[10px] text-blue-400 mt-1">✏️ Đang chỉnh sửa — data gốc từ KKPhim API</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên tiếng Việt</label>
                      <input type="text" value={overrideForm.name || ''} onChange={e => setOverrideForm(f => ({ ...f, name: e.target.value }))} className="input-field text-sm" placeholder={overrideApiMovie.name} />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Tên gốc</label>
                      <input type="text" value={overrideForm.origin_name || ''} onChange={e => setOverrideForm(f => ({ ...f, origin_name: e.target.value }))} className="input-field text-sm" placeholder={overrideApiMovie.origin_name} />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Năm</label>
                      <input type="text" value={overrideForm.year || ''} onChange={e => setOverrideForm(f => ({ ...f, year: e.target.value }))} className="input-field text-sm" placeholder={String(overrideApiMovie.year)} />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Chất lượng</label>
                      <select value={overrideForm.quality || ''} onChange={e => setOverrideForm(f => ({ ...f, quality: e.target.value }))} className="input-field text-sm">
                        <option value="">-- Giữ nguyên ({overrideApiMovie.quality}) --</option>
                        <option value="HD">HD</option>
                        <option value="FHD">FHD</option>
                        <option value="4K">4K</option>
                        <option value="CAM">CAM</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Ngôn ngữ</label>
                      <select value={overrideForm.lang || ''} onChange={e => setOverrideForm(f => ({ ...f, lang: e.target.value }))} className="input-field text-sm">
                        <option value="">-- Giữ nguyên ({overrideApiMovie.lang}) --</option>
                        <option value="Vietsub">Vietsub</option>
                        <option value="Lồng Tiếng">Lồng Tiếng</option>
                        <option value="Thuyết Minh">Thuyết Minh</option>
                        <option value="Nguyên Bản">Nguyên Bản</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Thời lượng</label>
                      <input type="text" value={overrideForm.time || ''} onChange={e => setOverrideForm(f => ({ ...f, time: e.target.value }))} className="input-field text-sm" placeholder={overrideApiMovie.time || 'VD: 45 phút/tập'} />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">Trạng thái</label>
                      <select value={overrideForm.status || ''} onChange={e => setOverrideForm(f => ({ ...f, status: e.target.value }))} className="input-field text-sm">
                        <option value="">-- Giữ nguyên --</option>
                        <option value="completed">Hoàn thành</option>
                        <option value="ongoing">Đang chiếu</option>
                        <option value="trailer">Trailer</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold mb-1 block">URL Poster</label>
                      <input type="url" value={overrideForm.poster_url || ''} onChange={e => setOverrideForm(f => ({ ...f, poster_url: e.target.value }))} className="input-field text-sm" placeholder="https://..." />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">Mô tả / Nội dung phim</label>
                    <textarea rows={4} value={overrideForm.content || ''} onChange={e => setOverrideForm(f => ({ ...f, content: e.target.value }))}
                      className="input-field text-sm resize-none w-full" placeholder="Nhập mô tả phim bằng tiếng Việt..." />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">Diễn viên (mỗi tên 1 dòng)</label>
                    <textarea rows={3} value={(overrideForm.actor || []).join('\n')} onChange={e => setOverrideForm(f => ({ ...f, actor: e.target.value.split('\n').filter(Boolean) }))}
                      className="input-field text-sm resize-none w-full font-mono" placeholder={overrideApiMovie.actor?.join('\n') || 'Tên diễn viên...'} />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-semibold mb-1 block">Đạo diễn (mỗi tên 1 dòng)</label>
                    <textarea rows={2} value={(overrideForm.director || []).join('\n')} onChange={e => setOverrideForm(f => ({ ...f, director: e.target.value.split('\n').filter(Boolean) }))}
                      className="input-field text-sm resize-none w-full font-mono" placeholder={overrideApiMovie.director?.join('\n') || 'Tên đạo diễn...'} />
                  </div>

                  {/* ── Server tùy chỉnh: ghi đè hoặc thêm link embed/m3u8 ── */}
                  <div className="border-t border-slate-700/50 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <label className="text-xs text-slate-300 font-bold block">🔗 Server & Link phim (đã tự điền từ API)</label>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Danh sách server/tập <b>thật của phim</b> đã tự hiện sẵn bên dưới — chỉ cần sửa lại ô link của tập nào bị lỗi rồi lưu. Muốn thêm nguồn phát mới thì bấm "Thêm Server".
                        </p>
                      </div>
                      <button onClick={addCustomServer} type="button" className="btn-icon px-3 py-1.5 text-xs shrink-0 flex items-center gap-1 hover:border-green-500/40 hover:text-green-400">
                        <Plus size={13} /> Thêm Server
                      </button>
                    </div>

                    <div className="flex flex-col gap-3">
                      {(overrideForm.customServers || []).map((srv, sIdx) => (
                        <div key={sIdx} className="bg-slate-900/50 border border-slate-700/40 rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <input
                              type="text"
                              value={srv.server_name}
                              onChange={e => updateCustomServerName(sIdx, e.target.value)}
                              className="input-field text-sm flex-1 font-semibold"
                              placeholder="Tên server, VD: Server 1"
                            />
                            <button onClick={() => removeCustomServer(sIdx)} type="button" className="btn-icon p-2 hover:border-red-500/40 hover:text-red-400 shrink-0">
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div className="flex flex-col gap-2">
                            {srv.server_data.map((ep, eIdx) => {
                              const preview = buildEmbedUrl(ep._rawLink ?? (ep.link_m3u8 || ep.link_embed || ''));
                              return (
                                <div key={eIdx} className="grid grid-cols-1 sm:grid-cols-[90px_90px_1fr_auto] gap-1.5 items-center bg-slate-800/40 rounded-lg p-2">
                                  <input type="text" value={ep.name} onChange={e => updateCustomEpisode(sIdx, eIdx, 'name', e.target.value)}
                                    className="input-field text-xs" placeholder="Tên tập" />
                                  <input type="text" value={ep.slug} onChange={e => updateCustomEpisode(sIdx, eIdx, 'slug', e.target.value)}
                                    className="input-field text-xs font-mono" placeholder="slug" />
                                  <div className="flex flex-col gap-1">
                                    <input
                                      type="text"
                                      value={ep._rawLink ?? (ep.link_m3u8 || ep.link_embed || '')}
                                      onChange={e => updateCustomEpisodeLink(sIdx, eIdx, e.target.value)}
                                      className="input-field text-xs"
                                      placeholder="Dán link video: Google Drive / .m3u8 / embed bất kỳ"
                                    />
                                    {(ep._rawLink || ep.link_embed || ep.link_m3u8) && (
                                      <span className={cn(
                                        'text-[9px] font-bold w-fit px-1.5 py-0.5 rounded',
                                        preview.isM3u8 ? 'bg-green-500/15 text-green-400' :
                                        preview.isDrive ? 'bg-sky-500/15 text-sky-400' :
                                        'bg-slate-600/30 text-slate-400'
                                      )}>
                                        {preview.isM3u8 ? '✓ M3U8' : preview.isDrive ? '✓ Google Drive' : '✓ Embed thường'}
                                      </span>
                                    )}
                                  </div>
                                  <button onClick={() => removeCustomEpisode(sIdx, eIdx)} type="button" className="btn-icon p-1.5 hover:border-red-500/40 hover:text-red-400 justify-self-end">
                                    <X size={13} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          <button onClick={() => addCustomEpisode(sIdx)} type="button" className="mt-2 text-xs text-green-400 hover:text-green-300 font-semibold flex items-center gap-1">
                            <Plus size={12} /> Thêm tập
                          </button>
                        </div>
                      ))}

                      {(!overrideForm.customServers || overrideForm.customServers.length === 0) && (
                        <p className="text-xs text-slate-600 italic text-center py-2">Chưa có server tùy chỉnh nào.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button onClick={saveOverride} className="btn-primary flex items-center gap-2 text-sm flex-1 justify-center">
                      <Check size={16} /> Lưu chỉnh sửa
                    </button>
                    <button onClick={() => { setShowOverrideForm(false); setOverrideApiMovie(null); }} className="btn-icon px-4 text-sm text-slate-400">
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              {/* Override list */}
              {overrides.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Phim đã chỉnh sửa ({overrides.length})</p>
                  {overrides.map(ov => (
                    <div key={ov.slug} className="flex items-center gap-3 p-3 bg-slate-800/40 border border-slate-700/30 rounded-xl hover:border-blue-500/30 transition-all">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{ov.name || ov.slug}</p>
                        <p className="text-[10px] text-slate-500 font-mono truncate">{ov.slug}</p>
                        <div className="flex gap-1.5 flex-wrap mt-1">
                          {ov.name && <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">Tên</span>}
                          {ov.content && <span className="text-[9px] bg-green-500/10 text-green-400 border border-green-500/20 px-1.5 py-0.5 rounded">Mô tả</span>}
                          {ov.actor?.length && <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded">Diễn viên</span>}
                          {ov.quality && <span className="text-[9px] bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-1.5 py-0.5 rounded">{ov.quality}</span>}
                          {ov.lang && <span className="text-[9px] bg-orange-500/10 text-orange-400 border border-orange-500/20 px-1.5 py-0.5 rounded">{ov.lang}</span>}
                          {ov.customServers?.length ? <span className="text-[9px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-1.5 py-0.5 rounded">🔗 {ov.customServers.length} server</span> : null}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setOverrideSearchSlug(ov.slug); setOverrideForm(ov); setShowOverrideForm(true); setOverrideApiMovie({ name: ov.name, slug: ov.slug, thumb_url: ov.thumb_url || '' }); }}
                          className="btn-icon p-2 hover:border-blue-500/40 hover:text-blue-400"><Edit3 size={14} /></button>
                        <button onClick={() => deleteOverride(ov.slug)}
                          className="btn-icon p-2 hover:border-red-500/40 hover:text-red-400"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            </SectionCard>
          </div>
          )}

          {/* Player Studio link — shown within override section */}
          {activeSection === 'section-override' && (
          <div className="flex justify-center">
            <a href="/daophim/player-studio" target="_blank"
              className="flex items-center gap-2 px-6 py-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 font-bold text-sm hover:bg-green-500/20 transition-all">
              🎬 Mở Player Studio — Chỉnh logo & giao diện player
            </a>
          </div>
          )}

          {/* GHIM PHIM KKPHIM LÊN ĐẦU TRANG CHỦ */}
          {activeSection === 'section-pinned' && (
          <div id="section-pinned">
            <SectionCard title="Ghim phim KKPhim lên đầu trang chủ" icon={Pin} color="blue">
              <div className="flex flex-col gap-4">
                <p className="text-sm text-slate-400">
                  Tìm phim theo slug (data gốc từ nguồn KKPhim/phimapi.com) → ghim lên đầu mục "Phim Mới Cập Nhật" ở trang chủ để mọi người dễ thấy ngay. Không cần chỉnh sửa nội dung phim — chỉ đơn giản là đưa lên top.
                </p>

                {/* Search box */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pinSearchSlug}
                    onChange={e => setPinSearchSlug(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && searchMovieForPin()}
                    className="input-field flex-1 text-sm"
                    placeholder="Nhập slug phim, VD: cu-soc, doraemon-movie-45..."
                  />
                  <button
                    onClick={searchMovieForPin}
                    disabled={pinSearching}
                    className="btn-primary px-4 text-sm whitespace-nowrap"
                  >
                    {pinSearching ? '...' : '🔍 Tìm'}
                  </button>
                </div>

                {/* Preview + confirm pin */}
                {pinPreview && (
                  <div className="bg-slate-800/40 border border-blue-500/30 rounded-2xl p-4 flex items-center gap-3">
                    {pinPreview.thumb_url && (
                      <img src={pinPreview.thumb_url.startsWith('http') ? pinPreview.thumb_url : `https://phimimg.com/${pinPreview.thumb_url}`}
                        alt="" className="w-12 h-16 object-cover rounded-lg shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white text-sm truncate">{pinPreview.name}</p>
                      <p className="text-xs text-slate-500 font-mono truncate">slug: {pinPreview.slug}</p>
                      <p className="text-[10px] text-blue-400 mt-1">
                        {pinnedMovies.some(p => p.slug === pinPreview.slug) ? '📌 Phim này đang được ghim' : 'Chưa được ghim'}
                      </p>
                    </div>
                    <button
                      onClick={pinCurrentPreview}
                      disabled={pinnedMovies.some(p => p.slug === pinPreview.slug)}
                      className="btn-primary px-4 text-sm whitespace-nowrap flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <Pin size={14} /> Ghim lên đầu
                    </button>
                  </div>
                )}

                {/* Pinned list */}
                {pinnedMovies.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Đang ghim ({pinnedMovies.length}) — trên cùng hiện trước tiên</p>
                    {pinnedMovies.map((p, idx) => (
                      <div key={p.slug} className="flex items-center gap-3 p-3 bg-slate-800/40 border border-blue-500/20 rounded-xl">
                        <span className="text-[11px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full w-6 h-6 flex items-center justify-center shrink-0">{idx + 1}</span>
                        {p.thumb_url ? (
                          <img src={p.thumb_url.startsWith('http') ? p.thumb_url : `https://phimimg.com/${p.thumb_url}`}
                            alt="" className="w-10 h-14 object-cover rounded-lg shrink-0" />
                        ) : (
                          <div className="w-10 h-14 bg-slate-700 rounded-lg flex items-center justify-center shrink-0">
                            <Film size={16} className="text-slate-500" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono truncate">{p.slug}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => movePinnedOrder(idx, -1)} disabled={idx === 0}
                            className="btn-icon p-2 hover:border-blue-500/40 hover:text-blue-400 disabled:opacity-30"><ArrowUp size={14} /></button>
                          <button onClick={() => movePinnedOrder(idx, 1)} disabled={idx === pinnedMovies.length - 1}
                            className="btn-icon p-2 hover:border-blue-500/40 hover:text-blue-400 disabled:opacity-30"><ArrowDown size={14} /></button>
                          <button onClick={() => unpinMovie(p.slug)}
                            className="btn-icon p-2 hover:border-red-500/40 hover:text-red-400"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 text-slate-600">
                    <Pin size={40} className="mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Chưa ghim phim nào.</p>
                    <p className="text-xs mt-1 text-slate-500">Tìm phim theo slug ở trên rồi nhấn "Ghim lên đầu" để đưa phim lên top trang chủ.</p>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
          )}

          {/* PHIM SONG NGỮ — admin tự thêm phim vào trang chủ */}
          {activeSection === 'section-bilingual' && (
          <div id="section-bilingual">
            <SectionCard title="Phim Song Ngữ (trang chủ)" icon={Languages} color="blue">
              <div className="flex flex-col gap-4">
                <p className="text-sm text-slate-400">
                  Tìm phim theo slug (data gốc từ nguồn KKPhim/phimapi.com) → thêm vào mục "Phim Song Ngữ" ở trang chủ. Danh sách này do bạn tự chọn 100%, không phụ thuộc vào ngôn ngữ có sẵn của phim.
                </p>

                {/* Search box */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bilSearchSlug}
                    onChange={e => setBilSearchSlug(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && searchMovieForBilingual()}
                    className="input-field flex-1 text-sm"
                    placeholder="Nhập slug phim, VD: cu-soc, doraemon-movie-45..."
                  />
                  <button
                    onClick={searchMovieForBilingual}
                    disabled={bilSearching}
                    className="btn-primary px-4 text-sm whitespace-nowrap"
                  >
                    {bilSearching ? '...' : '🔍 Tìm'}
                  </button>
                </div>

                {/* Preview + confirm add */}
                {bilPreview && (
                  <div className="bg-slate-800/40 border border-blue-500/30 rounded-2xl p-4 flex items-center gap-3">
                    {bilPreview.thumb_url && (
                      <img src={bilPreview.thumb_url.startsWith('http') ? bilPreview.thumb_url : `https://phimimg.com/${bilPreview.thumb_url}`}
                        alt="" className="w-12 h-16 object-cover rounded-lg shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white text-sm truncate">{bilPreview.name}</p>
                      <p className="text-xs text-slate-500 font-mono truncate">slug: {bilPreview.slug}</p>
                      <p className="text-[10px] text-blue-400 mt-1">
                        {bilingualMovies.some(p => p.slug === bilPreview.slug) ? '🌐 Phim này đã có trong mục Song Ngữ' : 'Chưa có trong mục Song Ngữ'}
                      </p>
                    </div>
                    <button
                      onClick={addBilingualPreview}
                      disabled={bilingualMovies.some(p => p.slug === bilPreview.slug)}
                      className="btn-primary px-4 text-sm whitespace-nowrap flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <Languages size={14} /> Thêm vào
                    </button>
                  </div>
                )}

                {/* Bilingual list */}
                {bilingualMovies.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Đang hiển thị ({bilingualMovies.length}) trong mục "Phim Song Ngữ"</p>
                    {bilingualMovies.map((p, idx) => (
                      <div key={p.slug} className="flex items-center gap-3 p-3 bg-slate-800/40 border border-blue-500/20 rounded-xl">
                        <span className="text-[11px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full w-6 h-6 flex items-center justify-center shrink-0">{idx + 1}</span>
                        {p.thumb_url ? (
                          <img src={p.thumb_url.startsWith('http') ? p.thumb_url : `https://phimimg.com/${p.thumb_url}`}
                            alt="" className="w-10 h-14 object-cover rounded-lg shrink-0" />
                        ) : (
                          <div className="w-10 h-14 bg-slate-700 rounded-lg flex items-center justify-center shrink-0">
                            <Film size={16} className="text-slate-500" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono truncate">{p.slug}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => moveBilingualOrder(idx, -1)} disabled={idx === 0}
                            className="btn-icon p-2 hover:border-blue-500/40 hover:text-blue-400 disabled:opacity-30"><ArrowUp size={14} /></button>
                          <button onClick={() => moveBilingualOrder(idx, 1)} disabled={idx === bilingualMovies.length - 1}
                            className="btn-icon p-2 hover:border-blue-500/40 hover:text-blue-400 disabled:opacity-30"><ArrowDown size={14} /></button>
                          <button onClick={() => removeBilingualMovie(p.slug)}
                            className="btn-icon p-2 hover:border-red-500/40 hover:text-red-400"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 text-slate-600">
                    <Languages size={40} className="mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Chưa có phim nào trong mục Song Ngữ.</p>
                    <p className="text-xs mt-1 text-slate-500">Tìm phim theo slug ở trên rồi nhấn "Thêm vào" để hiện lên trang chủ.</p>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
          )}

          {/* TV TRỰC TUYẾN */}
          {activeSection === 'section-tv' && (
          <div id="section-tv">
            <TVChannelsAdminSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {/* QUẢNG CÁO */}
          {activeSection === 'section-ads' && (
          <div id="section-ads">
            <AdsSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {/* THÀNH VIÊN */}
          {activeSection === 'section-members' && (
          <div id="section-members">
            <MembersSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {/* THÔNG BÁO */}
          {activeSection === 'section-notifications' && (
          <div id="section-notifications">
            <NotificationsSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {/* GÓI VIP */}
          {activeSection === 'section-vip' && (
          <div id="section-vip">
            <VipSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {activeSection === 'section-vipkeys' && (
          <div id="section-vipkeys">
            <VipKeysSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {/* CHẶN IP */}
          {activeSection === 'section-geoblock' && (
          <div id="section-geoblock">
            <GeoblockSection />
          </div>
          )}

          {/* BẢO TRÌ */}
          {activeSection === 'section-community' && (
          <div id="section-community">
            <CommunityAdminSection />
          </div>
          )}

          {activeSection === 'section-live-notice' && (
          <div id="section-live-notice">
            <LiveNoticeSection />
          </div>
          )}

          {activeSection === 'section-maintenance' && (
          <div id="section-maintenance">
            <MaintenanceSection />
          </div>
          )}

          {/* ── APP ANDROID ── */}
          {activeSection === 'app-home' && <AppHomeAdmin showToast={(m) => showToast(m)} />}
          {activeSection === 'app-movies' && <AppMoviesAdmin showToast={(m) => showToast(m)} />}
          {activeSection === 'app-notice' && <AppNoticeAdmin showToast={(m) => showToast(m)} />}
          {activeSection === 'app-download' && <AppDownloadAdmin showToast={(m) => showToast(m)} />}

          {/* HƯỚNG DẪN */}
          {activeSection === 'section-manual-topup' && (
          <div id="section-manual-topup">
            <ManualTopupSection onToast={(msg, t) => setToast({ message: msg, type: t })} />
          </div>
          )}

          {activeSection === 'section-guide' && (
          <div id="section-guide">
            <SectionCard title="Hướng dẫn & Thông tin" icon={Info} color="pink">
              <div className="flex flex-col gap-4 text-sm text-slate-400">
              <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4">
                <h4 className="text-indigo-300 font-bold mb-2">🎬 Về logo</h4>
                <ul className="flex flex-col gap-1.5 text-slate-500 text-[13px]">
                  <li>• <strong className="text-slate-400">Icon mặc định</strong>: Dùng icon clapperboard có gradient đẹp</li>
                  <li>• <strong className="text-slate-400">Hình ảnh</strong>: Upload ảnh PNG/SVG hoặc dán URL (max 2MB)</li>
                  <li>• <strong className="text-slate-400">Chỉ chữ</strong>: Hiển thị text với hiệu ứng gradient</li>
                </ul>
              </div>
              <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4">
                <h4 className="text-orange-300 font-bold mb-2">📹 Về phim thủ công</h4>
                <ul className="flex flex-col gap-1.5 text-slate-500 text-[13px]">
                  <li>• Phim thủ công được lưu trên trình duyệt (localStorage)</li>
                  <li>• Embed URL hỗ trợ: YouTube, Google Drive, phim lậu, v.v.</li>
                  <li>• Phim thủ công hiển thị trong mục "Phim mới cập nhật" và các section trên trang chủ</li>
                </ul>
              </div>
              <div className="bg-slate-800/40 border border-slate-700/30 rounded-xl p-4">
                <h4 className="text-slate-300 font-bold mb-2">💾 Lưu ý</h4>
                <p className="text-slate-500 text-[13px]">Cài đặt được lưu trực tiếp lên Firebase — mọi người truy cập site đều thấy ngay, không phụ thuộc trình duyệt hay thiết bị. Nếu bấm Lưu mà báo lỗi, vào mục "Tổng quan" để kiểm tra kết nối Firebase.</p>
              </div>
            </div>

            </SectionCard>
          </div>
          )}

          {/* SỰ KIỆN NĂM MỚI */}
          {activeSection === 'section-ny-event' && (
          <div id="section-ny-event" className="flex flex-col gap-5">
            <SectionCard title="Sự kiện năm mới 2027 – Tặng thẻ cào" icon={PartyPopper} color="amber">
              <div className="flex flex-col gap-5 pt-4">
                <InputRow label="Bật sự kiện" hint="Tắt thì ẩn cả popup lẫn dải đếm ngược ở trang chủ.">
                  <button type="button" onClick={() => setSettings(s => ({ ...s, nyEnabled: !s.nyEnabled }))}
                    className={`relative w-12 h-7 rounded-full transition-colors ${settings.nyEnabled ? 'bg-amber-500' : 'bg-slate-700'}`} aria-pressed={!!settings.nyEnabled}>
                    <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${settings.nyEnabled ? 'translate-x-5' : ''}`} />
                  </button>
                </InputRow>
                <InputRow label="Tiêu đề">
                  <input type="text" value={settings.nyTitle ?? ''} onChange={e => setSettings(s => ({ ...s, nyTitle: e.target.value }))} className="input-field" placeholder={NY_DEFAULTS.nyTitle} />
                </InputRow>
                <InputRow label="Mô tả ngắn">
                  <textarea rows={2} value={settings.nySubtitle ?? ''} onChange={e => setSettings(s => ({ ...s, nySubtitle: e.target.value }))} className="input-field resize-none" />
                </InputRow>
                <InputRow label="Quà thẻ cào" hint={'Mỗi dòng 1 giải: "Tên giải | số lượng". Ví dụ: Thẻ cào 100K | 5. Tối đa 8 dòng. Để trống = không hiện mục quà.'}>
                  <textarea rows={5} value={settings.nyPrizes ?? ''} onChange={e => setSettings(s => ({ ...s, nyPrizes: e.target.value }))} className="input-field font-mono text-sm" placeholder={NY_DEFAULTS.nyPrizes} />
                </InputRow>
                <InputRow label="Link bài đăng sự kiện (tuỳ chọn)" hint="Người xem tham gia ngay trên web bằng tài khoản Đảo Phim. Nếu có bài đăng Facebook/Discord… dán vào đây để hiện thêm dòng 'Xem bài đăng sự kiện'.">
                  <input type="url" value={settings.nyJoinUrl ?? ''} onChange={e => setSettings(s => ({ ...s, nyJoinUrl: e.target.value }))} className="input-field" placeholder="https://facebook.com/..." />
                </InputRow>
                <InputRow label="Chữ trên nút">
                  <input type="text" value={settings.nyJoinLabel ?? ''} onChange={e => setSettings(s => ({ ...s, nyJoinLabel: e.target.value }))} className="input-field" placeholder={NY_DEFAULTS.nyJoinLabel} />
                </InputRow>
                <InputRow label="Hướng dẫn nhận thưởng" hint="Người trúng thấy dòng này trong popup chúc mừng và trang Thông báo.">
                  <textarea rows={2} value={settings.nyClaimNote ?? ''} onChange={e => setSettings(s => ({ ...s, nyClaimNote: e.target.value }))} className="input-field resize-none text-sm" placeholder={NY_DEFAULTS.nyClaimNote} />
                </InputRow>
                <InputRow label="Link liên hệ nhận thưởng" hint="Nút 'Liên hệ nhận thưởng' cho người trúng (Messenger, Zalo, Telegram…). Để trống thì dùng link Facebook/Discord ở mục Logo & thương hiệu.">
                  <input type="text" inputMode="url" autoCapitalize="off" spellCheck={false} value={settings.nyClaimUrl ?? ''} onChange={e => setSettings(s => ({ ...s, nyClaimUrl: e.target.value }))} className="input-field" placeholder="https://t.me/ten-cua-ban" />
                  {(() => {
                    const own = safeUrl(String(settings.nyClaimUrl ?? ''));
                    const fb = safeUrl(String(settings.facebookUrl ?? '')) || safeUrl(String(settings.discordUrl ?? ''));
                    const typed = String(settings.nyClaimUrl ?? '').trim();
                    return own
                      ? <p className="text-xs text-emerald-400 mt-1.5 break-all">✓ Nút sẽ mở: {own}</p>
                      : <p className="text-xs text-amber-400 mt-1.5 break-all">{typed ? '⚠ Link chưa hợp lệ — ' : ''}Đang dùng link dự phòng: {fb || '(chưa có — nút sẽ ẩn)'}</p>;
                  })()}
                </InputRow>
                <InputRow label="Thể lệ" hint="Mỗi dòng 1 ý, tối đa 6 dòng. Người xem bấm 'Thể lệ tham gia' để mở.">
                  <textarea rows={4} value={settings.nyRules ?? ''} onChange={e => setSettings(s => ({ ...s, nyRules: e.target.value }))} className="input-field text-sm" />
                </InputRow>
                <InputRow label="Ẩn sự kiện sau ngày" hint="Sau giao thừa popup đổi sang 'Chúc mừng năm mới' + pháo hoa, rồi tự ẩn hẳn khi hết ngày này (giờ VN).">
                  <input type="date" value={settings.nyEndDate ?? ''} min="2027-01-01" onChange={e => setSettings(s => ({ ...s, nyEndDate: e.target.value }))} className="input-field" />
                </InputRow>
                <div className="flex justify-end">
                  <button onClick={saveSettings} className="btn-primary flex items-center gap-2 px-8"><Save size={18} /> Lưu sự kiện</button>
                </div>
              </div>
            </SectionCard>
            <NyWinnersPanel prizesText={String(settings.nyPrizes ?? NY_DEFAULTS.nyPrizes)} />
            <NyPreview settings={settings} />
          </div>
          )}

          {/* Footer save buttons — only for brand/settings section */}
          {activeSection === 'section-brand' && (
          <div className="flex justify-end gap-3 pt-2 pb-4">
            <button onClick={resetSettings} className="btn-icon flex items-center gap-2 text-sm text-slate-400 px-4 py-2.5">
              <RefreshCw size={16} /> Khôi phục mặc định
            </button>
            <button onClick={saveSettings} className="btn-primary flex items-center gap-2 px-8">
              <Save size={18} /> Lưu cài đặt
            </button>
          </div>
          )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </AdminShell>
  );
}
