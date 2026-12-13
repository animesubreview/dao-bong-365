import { useSEO } from '../hooks/useSEO';
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Crown, LayoutGrid, MonitorPlay, History, Heart, ChevronRight, ChevronDown, LogOut, Home, Tv2, Film, Smile, Clapperboard, BookOpen, Globe, Users, Wallet, Flame, Pencil, Play, User, MessageCircle, UserPlus, Palette, Trophy, Sparkles, Mail } from 'lucide-react';
import FramedAvatar, { frameOfProfile } from '../components/v2/FramedAvatar';
import { onAuthChange, getUserProfile, UserProfile, logout } from '../lib/auth';
import { COUNTRIES } from '../components/Header';
import { GENRE_LIST } from '../lib/taxonomy';
import { getUserStats, getProfileExtras, levelOf, levelProgress, titleOf, UserStats, ProfileExtras } from '../lib/userStats';
import { subscribeNotifications, countUnread } from '../lib/notifications';
import { historyWatchLink, episodeLabel, readProgress, formatClock, HistoryItem } from '../lib/watchHistory';
import PosterImg from '../components/PosterImg';

const readList = (key: string): any[] => {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

const fmtWatch = (sec: number) => {
  if (sec < 3600) return `${Math.max(0, Math.round(sec / 60))} phút`;
  return `${(sec / 3600).toFixed(1)} giờ`;
};

type Tone = 'muted' | 'red' | 'amber' | 'green';
const TONE: Record<Tone, string> = {
  muted: 'text-slate-500', red: 'text-rose-400', amber: 'text-amber-300', green: 'text-emerald-400',
};

function Row({
  icon: Icon, label, to, onClick, value, tone = 'muted', badge, iconClass = 'text-slate-400',
}: {
  icon: React.ElementType; label: string; to?: string; onClick?: () => void;
  value?: string; tone?: Tone; badge?: string; iconClass?: string;
}) {
  const content = (
    <div className="flex items-center gap-3 px-1 min-h-[48px]">
      <Icon size={18} strokeWidth={1.7} className={`${iconClass} shrink-0`} />
      <span className="flex-1 min-w-0 text-[14px] text-slate-100 leading-snug">{label}</span>
      {badge && <span className="text-[9px] font-black text-white px-1.5 py-0.5 rounded bg-green-600 shrink-0">{badge}</span>}
      {value && <span className={`text-[12px] shrink-0 ${TONE[tone]}`}>{value}</span>}
      {(to || onClick) && <ChevronRight size={16} className="text-slate-600 shrink-0" />}
    </div>
  );
  const cls = 'block w-full text-left active:bg-white/[0.04] transition-colors rounded-xl';
  if (to) return <Link to={to} className={cls}>{content}</Link>;
  return <button type="button" onClick={onClick} className={cls}>{content}</button>;
}

const Divider = () => <div className="h-px bg-white/[0.07] my-1.5" />;

function MenuPanel({ onClose }: { onClose: () => void }) {
  const [genreOpen, setGenreOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);

  const browseLinks = [
    { to: '/', label: 'Trang Chủ', icon: Home },
    { to: '/loc-phim', label: 'Khám Phá / Lọc Phim', icon: Globe },
    { to: '/quoc-gia/han-quoc', label: 'Phim Hàn Quốc', icon: Tv2 },
    { to: '/quoc-gia/trung-quoc', label: 'Phim Trung Quốc', icon: Film },
    { to: '/type/phim-le', label: 'Phim Lẻ', icon: MonitorPlay },
    { to: '/type/tv-shows', label: 'TV Shows', icon: Tv2 },
    { to: '/type/hoat-hinh', label: 'Hoạt Hình', icon: Smile },
    { to: '/type/phim-chieu-rap', label: 'Chiếu Rạp', icon: Clapperboard },
  ];

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-slate-950">
      <div className="h-14 flex items-center gap-3 px-4 border-b border-slate-800/60 shrink-0">
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 -ml-1.5 rounded-lg hover:bg-slate-800 transition-all rotate-180">
          <ChevronRight size={20} />
        </button>
        <h2 className="text-base font-black text-white">Menu</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1 px-2">Duyệt phim</p>
        <nav className="flex flex-col gap-0.5 mb-2">
          {browseLinks.map((item) => (
            <Link key={item.to + item.label} to={item.to} onClick={onClose}
              className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all">
              <item.icon size={17} className="text-slate-500 shrink-0" />
              <span className="flex-1">{item.label}</span>
            </Link>
          ))}

          <Link to="/truyen-tranh" onClick={onClose}
            className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all">
            <BookOpen size={17} className="text-orange-400 shrink-0" />
            <span className="flex-1">Truyện Tranh</span>
            <span className="text-[9px] font-black text-white px-1.5 py-0.5 rounded bg-orange-500">NEW</span>
          </Link>

          <button onClick={() => setGenreOpen(v => !v)}
            className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all w-full text-left">
            <Globe size={17} className="text-slate-500 shrink-0" />
            <span className="flex-1">Thể Loại</span>
            <ChevronDown size={14} className={`text-slate-500 transition-transform ${genreOpen ? 'rotate-180' : ''}`} />
          </button>
          {genreOpen && (
            <div className="ml-8 flex flex-col gap-0.5">
              {GENRE_LIST.map((g) => (
                <Link key={g.value} to={`/the-loai/${g.value}`} onClick={onClose} className="text-sm text-slate-400 hover:text-white py-2 px-3 rounded-lg hover:bg-slate-800/60 transition-colors">
                  {g.label}
                </Link>
              ))}
            </div>
          )}

          <button onClick={() => setCountryOpen(v => !v)}
            className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all w-full text-left">
            <Globe size={17} className="text-slate-500 shrink-0" />
            <span className="flex-1">Quốc Gia</span>
            <ChevronDown size={14} className={`text-slate-500 transition-transform ${countryOpen ? 'rotate-180' : ''}`} />
          </button>
          {countryOpen && (
            <div className="ml-8 flex flex-col gap-0.5">
              {COUNTRIES.map((c) => (
                <Link key={c.slug} to={`/quoc-gia/${c.slug}`} onClick={onClose} className="text-sm text-slate-400 hover:text-white py-2 px-3 rounded-lg hover:bg-slate-800/60 transition-colors">
                  {c.name}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </div>
    </div>
  );
}

export default function Account() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [extras, setExtras] = useState<ProfileExtras | null>(null);
  const [unread, setUnread] = useState(0);
  const [history] = useState<HistoryItem[]>(() => readList('watchHistory'));
  const [favCount] = useState(() => readList('favorites').length);

  useSEO({ title: 'Tài khoản', description: 'Quản lý tài khoản Đảo Phim của bạn.', url: '/profile', noIndex: true });

  useEffect(() => {
    let alive = true;
    const u = onAuthChange(async (user) => {
      if (user) {
        const p = await getUserProfile(user.uid);
        if (!alive) return;
        setProfile(p);
        const st = await getUserStats(user.uid);
        if (!alive) return;
        setStats(st);
        getProfileExtras(user.uid, st.exp).then((e) => alive && setExtras(e));
      } else { setProfile(null); setStats(null); setExtras(null); }
      if (alive) setAuthChecked(true);
    });
    return () => { alive = false; u(); };
  }, []);

  useEffect(() => subscribeNotifications((list) => setUnread(countUnread(list))), []);

  const openWatchRoom = () => window.dispatchEvent(new Event('open-watch-room-modal'));

  const isAdmin = profile?.role === 'admin';
  const exp = stats?.exp ?? 0;
  const title = titleOf(levelOf(exp), isAdmin);
  const prog = levelProgress(exp);
  const vipActive = !!profile?.vipTier && (profile.vipExpiry ?? 0) > Date.now();

  const resume = useMemo(
    () => history.slice(0, 6).map((h) => ({ item: h, pr: readProgress(h) })),
    [history],
  );

  return (
    <div className="max-w-2xl mx-auto px-4 pt-3 pb-24">
      {/* ── Tiêu đề + chuông ── */}
      <div className="flex items-center justify-between h-10 mb-2">
        <h1 className="text-[15px] font-bold text-white">Trung tâm Tài khoản</h1>
        <Link to="/notifications" aria-label="Thông báo" className="relative w-9 h-9 -mr-2 flex items-center justify-center text-amber-300 active:scale-90 transition">
          <Bell size={19} strokeWidth={1.8} />
          {unread > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-[15px] text-center">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>
      </div>

      {/* ── Khách: nút đăng nhập ── */}
      {authChecked && !profile && (
        <div className="flex gap-3 mb-6">
          <Link to="/auth" className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-black font-black text-sm py-3.5 rounded-2xl transition-colors">
            <User size={16} /> Đăng nhập
          </Link>
          <Link to="/auth" className="flex-1 flex items-center justify-center bg-white hover:bg-slate-100 text-slate-950 font-black text-sm py-3.5 rounded-2xl transition-colors">
            Đăng ký
          </Link>
        </div>
      )}

      {/* ── Thẻ thành viên ── */}
      {profile && (
        <section
          className="rounded-2xl p-3.5 mb-4 border border-white/25 shadow-[0_10px_30px_rgba(0,0,0,.35)]"
          style={{ background: 'linear-gradient(135deg,#f2e4c9 0%,#dfbf88 52%,#c99f66 100%)', color: '#2b1e0d' }}
        >
          <div className="flex items-center gap-3">
            <Link to="/profile/edit" className="shrink-0 -my-2 -ml-1.5" aria-label="Trang trí hồ sơ">
              <FramedAvatar src={profile.avatar} frame={frameOfProfile(profile, levelOf(exp))} size={78} />
            </Link>
            <div className="min-w-0">
              <p className="text-[18px] font-extrabold leading-tight truncate">{profile.username}</p>
              <p className="text-[12px] font-semibold mt-0.5 truncate">{title.icon} {title.name} · Cấp {title.level}</p>
            </div>
          </div>

          <div className="h-px bg-black/15 my-3" />

          <div className="flex items-end gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2 text-[11px] font-bold">
                <span className="flex items-center gap-1">
                  {exp} EXP · <Flame size={12} className="text-orange-700" /> Chuỗi {stats?.streak ?? 0} ngày
                </span>
                <span>{prog.cur}/{prog.max}</span>
              </div>
              <div className="mt-1.5 h-[5px] rounded-full bg-black/20 overflow-hidden">
                <div className="h-full rounded-full bg-[#1c1308]" style={{ width: `${(prog.cur / prog.max) * 100}%` }} />
              </div>
            </div>
            <Link to="/profile/edit" className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-green-600 text-white text-[12px] font-bold px-3 py-2 active:scale-95 transition">
              <Pencil size={12} /> Hồ sơ
            </Link>
          </div>
        </section>
      )}

      {/* ── Số liệu ── */}
      {profile && (
        <div className="grid grid-cols-4 text-center pb-4 mb-1 border-b border-white/[0.07]">
          <Stat value={String(exp)} label="Điểm EXP" color="text-amber-300" />
          <Stat value={fmtWatch(stats?.watchSeconds ?? 0)} label={extras?.rank != null ? `Hạng #${extras.rank}` : 'Giờ xem'} color="text-emerald-400" />
          <Stat value={String(stats?.slugs.length ?? 0)} label="Đã xem" color="text-sky-400" />
          <Stat value={String(favCount)} label="Yêu thích" color="text-rose-400" />
        </div>
      )}

      {/* ── Lối tắt: Xếp hạng / Khung VIP / Tu luyện / Hộp thư ── */}
      {profile && (
        <div className="grid grid-cols-4 gap-2 py-3 border-b border-white/[0.07]">
          {([
            ['rank', 'Xếp hạng', Trophy, 'text-amber-300', 'from-amber-500/20'],
            ['vip', 'Khung VIP', Crown, 'text-yellow-200', 'from-yellow-500/15'],
            ['cultivate', 'Tu luyện', Sparkles, 'text-fuchsia-300', 'from-fuchsia-500/20'],
            ['inbox', 'Hộp thư', Mail, 'text-sky-300', 'from-sky-500/20'],
          ] as const).map(([id, label, Icon, c, bg]) => (
            <Link key={id} to={`/profile/hub?tab=${id}`} className={`relative flex flex-col items-center gap-1.5 rounded-2xl py-3 bg-gradient-to-b ${bg} to-transparent border border-white/[0.06] active:scale-95 transition`}>
              <Icon size={20} className={c} />
              <span className="text-[11.5px] font-bold text-slate-200">{label}</span>
              {id === 'inbox' && unread > 0 && <span className="absolute top-1.5 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-[15px] text-center">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          ))}
        </div>
      )}

      {/* ── Tiếp tục xem ── */}
      {resume.length > 0 && (
        <section className="py-3 border-b border-white/[0.07]">
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[14px] font-bold text-white">Tiếp tục xem ({history.length})</h2>
            <Link to="/history" className="flex items-center text-[12px] text-slate-400">Tất cả <ChevronRight size={14} /></Link>
          </div>
          <div className="flex gap-3 overflow-x-auto snap-x -mx-4 px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {resume.map(({ item, pr }) => (
              <Link key={item.slug + (item.episodeSlug || '')} to={historyWatchLink(item)} className="snap-start shrink-0 w-[200px] flex gap-2.5 items-center">
                <span className="relative w-[44px] h-[60px] shrink-0 rounded-md overflow-hidden bg-slate-800">
                  <PosterImg src={item.thumb_url || item.poster_url || ''} fallbackSrc={item.poster_url} movieSlug={item.slug} alt="" className="w-full h-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25"><Play size={14} className="fill-white text-white" /></span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-white truncate">{item.name}</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5 truncate">
                    {[episodeLabel(item), pr ? formatClock(pr.time) : ''].filter(Boolean).join(' · ')}
                  </span>
                  {pr && pr.pct > 0 && (
                    <span className="block mt-1.5 h-[2px] rounded-full bg-white/10 overflow-hidden">
                      <span className="block h-full bg-emerald-400 rounded-full" style={{ width: `${pr.pct}%` }} />
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Danh sách mục ── */}
      <nav className="pt-2">
        <Row icon={History} label="Tủ phim & Lịch sử xem" to="/history" value={`${history.length} phim`} />
        <Row icon={Heart} label="Thư viện: danh sách & lịch sử xem" to="/thu-vien" value={favCount ? `${favCount} phim` : undefined} />
        <Row icon={Bell} label="Hộp thư & Thông báo" to="/profile/hub?tab=inbox" value={unread ? `${unread} chưa đọc` : undefined} tone="red" />
        <Row icon={Trophy} label="Bảng xếp hạng thời gian xem" to="/profile/hub?tab=rank" iconClass="text-amber-300" badge="NEW" />
        <Row icon={Sparkles} label="Trang trí hồ sơ: avatar, banner, khung" to="/profile/edit" iconClass="text-fuchsia-300" />
        <Divider />
        <Row icon={Crown} label="Nâng cấp VIP · Chặn QC" to="/mua-vip" iconClass="text-amber-400" value={vipActive ? profile?.vipTier ?? undefined : undefined} tone="amber" />
        {profile && (
          <Row icon={Wallet} label="Nạp thẻ" to="/nap-tien" iconClass="text-emerald-400"
            value={`${(profile.balance || 0).toLocaleString('vi-VN')}đ`} tone="green" />
        )}
        <Divider />
        <Row icon={MessageCircle} label="Đoạn chat (tin nhắn riêng)" to="/tin-nhan" iconClass="text-sky-400" badge="NEW" />
        <Row icon={UserPlus} label="Bạn bè & lời mời kết bạn" to="/ban-be" iconClass="text-pink-400" />
        <Row icon={Palette} label="Tuỳ chỉnh giao diện" to="/giao-dien" iconClass="text-violet-400" />
        <Row icon={Clapperboard} label="Phòng Chiếu (Cinema)" to="/cinema" />
        <Row icon={Users} label="Xem chung" onClick={openWatchRoom} badge="NEW" iconClass="text-emerald-400" />
        <Row icon={LayoutGrid} label="Menu duyệt phim" onClick={() => setShowMenu(true)} />
        {profile && (
          <>
            <Divider />
            <button type="button" onClick={() => logout()} className="block w-full text-left active:bg-white/[0.04] rounded-xl">
              <div className="flex items-center gap-3 px-1 min-h-[48px]">
                <LogOut size={18} strokeWidth={1.7} className="text-rose-400 shrink-0" />
                <span className="text-[14px] text-rose-400">Đăng xuất tài khoản</span>
              </div>
            </button>
          </>
        )}
      </nav>

      <p className="text-center text-[11px] tracking-wide text-slate-600 mt-6">ĐẢO PHIM</p>

      {showMenu && <MenuPanel onClose={() => setShowMenu(false)} />}
    </div>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div className="min-w-0 px-1">
      <p className={`text-[18px] font-extrabold leading-none truncate ${color}`}>{value}</p>
      <p className="text-[11px] text-slate-400 mt-1.5 truncate">{label}</p>
    </div>
  );
}
