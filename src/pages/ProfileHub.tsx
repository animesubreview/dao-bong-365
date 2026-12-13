/* ════════════════════════════════════════════════════════════════════
   /profile/hub — Xếp hạng thời gian xem · Khung VIP · Tu luyện · Hộp thư
   ════════════════════════════════════════════════════════════════════ */
import { useSEO } from '../hooks/useSEO';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Trophy, Crown, Sparkles, Mail, RefreshCw, Clock, Film, Lock, Check, Loader2,
  CalendarCheck, Flame, PlayCircle, Timer, Gift, MessageCircle, UserPlus, Bell, ChevronRight, Star,
} from 'lucide-react';
import { onAuthChange, getUserProfile, updateUserProfile, UserProfile } from '../lib/auth';
import { getUserStats, levelOf, levelProgress, dailyCheckin, UserStats } from '../lib/userStats';
import { fetchLeaderboard, myRank, fmtWatch, PERIOD_LABEL, Period, LeaderRow } from '../lib/leaderboard';
import {
  REALMS, realmOf, reqText, FRAME_ITEMS, NAME_FX, AVATAR_PACKS, canUseFrame, lockReason, nameFxStyle,
} from '../lib/profileStyle';
import FramedAvatar, { perksOf, frameOfProfile } from '../components/v2/FramedAvatar';
import { subscribeNotifications, filterActiveNotifications, getReadIds, markAsRead, SiteNotification } from '../lib/notifications';
import { toast } from '../components/v2/kit';

type Tab = 'rank' | 'vip' | 'cultivate' | 'inbox';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'rank', label: 'Xếp hạng', icon: Trophy },
  { id: 'vip', label: 'Khung VIP', icon: Crown },
  { id: 'cultivate', label: 'Tu luyện', icon: Sparkles },
  { id: 'inbox', label: 'Hộp thư', icon: Mail },
];

/* ════════════════════════ Xếp hạng ════════════════════════ */
const PODIUM = [
  { place: 1, title: 'Vua Cày Phim', color: '#fbbf24', glow: 'rgba(251,191,36,.45)', h: 'h-28 md:h-32', size: 112 },
  { place: 2, title: 'Á Quân', color: '#cbd5e1', glow: 'rgba(203,213,225,.35)', h: 'h-20 md:h-24', size: 88 },
  { place: 3, title: 'Hạng Ba', color: '#fb923c', glow: 'rgba(251,146,60,.35)', h: 'h-14 md:h-16', size: 88 },
];

function NameOf({ r, className = '' }: { r: LeaderRow; className?: string }) {
  const fx = nameFxStyle(r.profile.nameFx);
  return <span className={`truncate ${className}`} style={fx || { color: r.profile.role === 'admin' ? '#fbbf24' : undefined }}>{r.username}</span>;
}

function PodiumSpot({ r, i }: { key?: React.Key; r?: LeaderRow; i: number }) {
  const p = PODIUM[i];
  return (
    <div className={`flex-1 min-w-0 flex flex-col items-center ${i === 0 ? 'order-2' : i === 1 ? 'order-1' : 'order-3'}`}>
      {r ? (
        <Link to={`/u/${r.uid}`} className="flex flex-col items-center min-w-0 max-w-full group">
          <Crown size={i === 0 ? 30 : 22} fill={p.color} color={p.color} className="mb-0.5 drop-shadow" style={{ filter: `drop-shadow(0 0 10px ${p.glow})` }} />
          <span className="relative rounded-full" style={{ boxShadow: `0 0 40px ${p.glow}` }}>
            <FramedAvatar src={r.avatar} frame={frameOfProfile(r.profile, r.level)} size={p.size} />
          </span>
          <NameOf r={r} className="mt-1 text-[13px] md:text-[15px] font-black text-white max-w-full group-hover:underline" />
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] md:text-xs font-black px-2.5 py-1 rounded-full text-slate-950" style={{ background: p.color }}>
            <Clock size={11} /> {fmtWatch(r.seconds)}
          </span>
        </Link>
      ) : (
        <div className="flex flex-col items-center opacity-40">
          <Crown size={22} color={p.color} />
          <span className="rounded-full bg-white/[0.05] border border-dashed border-white/15" style={{ width: p.size * 0.72, height: p.size * 0.72, margin: p.size * 0.14 }} />
          <span className="text-xs text-slate-500">Chưa có ai</span>
        </div>
      )}
      <div className={`mt-2 w-full ${p.h} rounded-t-2xl flex flex-col items-center justify-start pt-2 border-t border-x`}
        style={{ background: `linear-gradient(180deg, ${p.color}33, transparent)`, borderColor: p.color + '44' }}>
        <span className="text-2xl md:text-3xl font-black" style={{ color: p.color }}>{p.place}</span>
        <span className="text-[10px] md:text-[11px] font-black uppercase tracking-wider" style={{ color: p.color }}>{p.title}</span>
      </div>
    </div>
  );
}

function RankTab({ uid }: { uid: string }) {
  const [period, setPeriod] = useState<Period>('month');
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [mine, setMine] = useState<{ rank: number; seconds: number; movies: number } | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (force = false) => {
    setBusy(true); setErr('');
    try {
      const [r, m] = await Promise.all([fetchLeaderboard(period, 50, force), myRank(period, uid).catch(() => null)]);
      setRows(r); setMine(m);
    } catch { setErr('Không tải được bảng xếp hạng. Thử lại sau nhé.'); setRows([]); }
    setBusy(false);
  };
  useEffect(() => { setRows(null); load(); }, [period]);

  const top = rows?.slice(0, 3) || [];
  const rest = rows?.slice(3) || [];
  const meInList = rows?.some(r => r.uid === uid);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="flex-1">
          <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2"><Trophy className="text-amber-400" size={24} /> Bảng Xếp Hạng Thời Gian Xem</h2>
          <p className="text-[13px] text-slate-400 mt-1">Ai cày phim chăm nhất Đảo Phim? Thời gian chỉ tính khi bạn thật sự đang xem.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="v2-segment">
            {(['month', 'week', 'day'] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} className={period === p ? 'is-on' : ''}>{PERIOD_LABEL[p]}</button>
            ))}
          </div>
          <button onClick={() => load(true)} disabled={busy} title="Làm mới" className="w-[46px] h-[46px] rounded-full v2-glass flex items-center justify-center text-slate-300 hover:text-white">
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {rows === null ? (
        <div className="flex flex-col gap-3">
          <div className="h-64 rounded-3xl dp-skeleton" />
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-[72px] rounded-2xl dp-skeleton" />)}
        </div>
      ) : (
        <>
          <div className="relative rounded-3xl overflow-hidden border border-white/[0.07] px-2 md:px-8 pt-6 mb-5"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,.16), transparent 60%), linear-gradient(180deg, rgba(255,255,255,.03), transparent)' }}>
            <div className="flex items-end gap-2 md:gap-6 max-w-2xl mx-auto">
              {[0, 1, 2].map(i => <PodiumSpot key={i} r={top[i]} i={i} />)}
            </div>
          </div>

          {err && <p className="text-sm text-rose-300 text-center mb-4">{err}</p>}
          {!err && rows.length === 0 && (
            <div className="text-center py-10 rounded-3xl v2-glass mb-4">
              <Film className="mx-auto text-slate-600 mb-2" size={34} />
              <p className="text-white font-bold">Chưa có ai trong bảng {PERIOD_LABEL[period].toLowerCase()} này</p>
              <p className="text-sm text-slate-500 mt-1">Xem phim ngay để giành vị trí số 1!</p>
              <Link to="/" className="v2-btn-primary h-10 px-5 text-sm mt-4">Xem phim</Link>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {rest.map(r => {
              const me = r.uid === uid;
              const realm = realmOf(r.level);
              return (
                <Link key={r.uid} to={`/u/${r.uid}`}
                  className={`flex items-center gap-3 md:gap-4 rounded-2xl px-3 md:px-4 py-2.5 border transition ${me ? 'border-[color:var(--primary)] bg-[rgba(var(--accent-rgb),.08)]' : 'border-white/[0.06] bg-white/[0.025] hover:bg-white/[0.05]'}`}>
                  <span className="w-8 text-center text-base md:text-lg font-black text-slate-500">#{r.rank}</span>
                  <FramedAvatar src={r.avatar} frame={frameOfProfile(r.profile, r.level)} size={56} animate={false} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <NameOf r={r} className="text-[14.5px] font-black text-white" />
                      <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md" style={{ color: realm.color, background: realm.color + '1a' }}>{realm.icon} Cấp {r.level}</span>
                      {me && <span className="shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded-md dp-accent-bg text-[color:var(--on-primary,#04130a)]">Bạn</span>}
                    </div>
                    <p className="text-[12px] text-slate-500 mt-0.5">Đã xem {r.movies} phim</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[12px] md:text-[13px] font-black px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-sky-200">
                    <Clock size={12} /> {fmtWatch(r.seconds)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="sticky bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] md:bottom-4 mt-4 z-10">
            <div className="flex items-center gap-3 rounded-2xl px-4 py-3 bg-slate-950/90 backdrop-blur-xl border border-[color:var(--primary)]/40 shadow-2xl">
              <Star size={18} className="text-[color:var(--primary-light)] shrink-0" />
              {mine ? (
                <p className="flex-1 text-[13.5px] text-slate-200">Hạng của bạn {PERIOD_LABEL[period].toLowerCase()}: <b className="text-white text-base">#{mine.rank}</b> · {fmtWatch(mine.seconds)} · {mine.movies} phim{!meInList && mine.rank > 50 ? ' — cố lên để vào Top 50!' : ''}</p>
              ) : (
                <p className="flex-1 text-[13.5px] text-slate-400">Bạn chưa có thời gian xem trong {PERIOD_LABEL[period].toLowerCase()} này.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ════════════════════════ Khung VIP ════════════════════════ */
function VipTab({ profile, level, onEquip }: { profile: UserProfile; level: number; onEquip: (code: string) => Promise<void> }) {
  const perks = perksOf(profile, level);
  const items = useMemo(() => FRAME_ITEMS.filter(f => f.vip).sort((a, b) => (b.code === 'o:supreme' ? 1 : 0) - (a.code === 'o:supreme' ? 1 : 0)), []);
  const [busy, setBusy] = useState('');
  const current = profile.frame ?? 'auto';
  return (
    <div>
      <div className="rounded-3xl p-5 md:p-6 mb-5 border border-amber-400/25 relative overflow-hidden"
        style={{ background: 'radial-gradient(ellipse at 85% 0%, rgba(251,191,36,.25), transparent 55%), linear-gradient(135deg, rgba(120,53,15,.35), rgba(15,23,42,.4))' }}>
        <div className="flex items-center gap-4">
          <FramedAvatar src={profile.avatar} frame="o:supreme" size={92} />
          <div className="flex-1 min-w-0">
            <h2 className="text-lg md:text-xl font-black text-amber-100 flex items-center gap-2"><Crown size={20} className="text-amber-400" /> Bộ sưu tập Khung VIP</h2>
            <p className="text-[13px] text-amber-100/70 mt-1 leading-relaxed">Khung động cao cấp và <b>Quỹ Đạo Tối Thượng</b>. Mở ngay với gói VIP bất kỳ (Quỹ Đạo Tối Thượng cần SSVIP hoặc Cấp 20), hoặc tự mở khi đạt cấp cao.</p>
            {!perks.vip && <Link to="/mua-vip" className="mt-3 inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-black text-slate-950 bg-gradient-to-r from-amber-300 to-orange-400">Mua VIP để mở khoá <ChevronRight size={15} /></Link>}
            {perks.vip && <p className="mt-2 text-[13px] font-bold text-emerald-300 flex items-center gap-1.5"><Check size={14} /> Bạn đang có {profile.vipTier} — đã mở khoá khung VIP</p>}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map(it => {
          const ok = canUseFrame(it.code, perks);
          const on = current === it.code;
          const special = it.code === 'o:supreme';
          return (
            <div key={it.code} className={`rounded-2xl p-3 flex flex-col items-center gap-2 border ${special ? 'sm:col-span-1 border-fuchsia-400/40 bg-gradient-to-b from-fuchsia-500/10 to-transparent' : 'border-white/[0.07] bg-white/[0.03]'}`}>
              <div className="relative">
                <FramedAvatar src={profile.avatar} frame={it.code} size={96} />
                {!ok && <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-slate-900 border border-white/15 flex items-center justify-center"><Lock size={11} className="text-amber-300" /></span>}
              </div>
              <p className="text-[12.5px] font-black text-white text-center leading-tight line-clamp-1">{it.name.replace(' (động)', '')}</p>
              <p className="text-[10.5px] text-amber-300/90 -mt-1">{special ? '✦ Đặc biệt' : it.kind === 'orbit' ? 'Quỹ đạo 3D' : 'Khung động'}</p>
              {on ? (
                <span className="w-full h-9 rounded-xl text-[12.5px] font-black flex items-center justify-center gap-1 bg-emerald-500/15 text-emerald-300"><Check size={13} /> Đang dùng</span>
              ) : ok ? (
                <button disabled={!!busy} onClick={async () => { setBusy(it.code); await onEquip(it.code); setBusy(''); }}
                  className="w-full h-9 rounded-xl text-[12.5px] font-black v2-btn-primary !rounded-xl">{busy === it.code ? <Loader2 size={13} className="animate-spin" /> : 'Trang bị'}</button>
              ) : (
                <span className="w-full min-h-9 py-1.5 rounded-xl text-[10.5px] font-bold flex items-center justify-center text-center bg-white/[0.04] text-slate-400 px-1">{lockReason(it.code, perks)}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ════════════════════════ Tu luyện ════════════════════════ */
function CultivateTab({ profile, stats, setStats }: { profile: UserProfile; stats: UserStats; setStats: (s: UserStats) => void }) {
  const level = levelOf(stats.exp);
  const realm = realmOf(level);
  const prog = levelProgress(stats.exp);
  const next = REALMS.find(r => r.minLevel > level);
  const [busy, setBusy] = useState(false);
  const t = new Date();
  const todayKey = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const checked = stats.checkDay === todayKey;

  const checkin = async () => {
    setBusy(true);
    const r = await dailyCheckin();
    setBusy(false);
    if (r.stats) setStats(r.stats);
    toast(r.gained ? `Điểm danh thành công +${r.gained} EXP` : 'Hôm nay bạn đã điểm danh rồi', r.gained ? '🎁' : 'ℹ️');
  };

  const rewardsAt = (min: number, max: number) => {
    const frames = FRAME_ITEMS.filter(f => !f.vip && f.minLevel >= min && f.minLevel < max).length;
    const fx = NAME_FX.filter(n => n.id && !n.vip && n.minLevel >= min && n.minLevel < max).map(n => n.name);
    const packs = AVATAR_PACKS.filter(p => p.minLevel >= min && p.minLevel < max).map(p => p.name);
    return { frames, fx, packs };
  };

  const WAYS = [
    { icon: CalendarCheck, title: 'Điểm danh mỗi ngày', exp: '+10 EXP', desc: 'Bấm nút điểm danh 1 lần mỗi ngày.' },
    { icon: Flame, title: 'Xem phim mỗi ngày', exp: '+10 EXP', desc: 'Lần xem đầu tiên trong ngày, giữ chuỗi ngày liên tiếp.' },
    { icon: PlayCircle, title: 'Xem một phim mới', exp: '+5 EXP', desc: 'Mỗi bộ phim lần đầu bạn mở xem.' },
    { icon: Timer, title: 'Thời gian xem', exp: '+1 EXP / phút', desc: 'Chỉ tính khi tab đang mở và phát phim.' },
  ];

  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-5 items-start">
      <div className="flex flex-col gap-5">
        <div className="rounded-3xl p-5 md:p-6 border border-white/[0.08] relative overflow-hidden"
          style={{ background: `radial-gradient(ellipse at 90% 0%, ${realm.color}33, transparent 55%), rgba(255,255,255,.03)` }}>
          <div className="flex items-center gap-4">
            <FramedAvatar src={profile.avatar} frame={frameOfProfile(profile, level)} size={96} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[.16em] text-slate-400">Cảnh giới hiện tại</p>
              <p className="text-2xl font-black mt-0.5" style={{ color: realm.color }}>{realm.icon} {realm.name}</p>
              <p className="text-[13px] text-slate-400">Bậc {realm.tier} · Cấp {level} · {stats.exp.toLocaleString('vi-VN')} EXP</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-[11.5px] text-slate-400 mb-1.5"><span>Cấp {level} → {level + 1}</span><span>{prog.cur}/{prog.max} EXP</span></div>
            <div className="h-2.5 rounded-full bg-white/[0.07] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(prog.cur / prog.max) * 100}%`, background: `linear-gradient(90deg, ${realm.color}, #fff)` }} /></div>
            {next && <p className="text-[12px] text-slate-500 mt-2">Còn {Math.max(0, (next.minLevel - 1) * 150 - stats.exp).toLocaleString('vi-VN')} EXP để đạt <b style={{ color: next.color }}>{next.icon} {next.name}</b> (Cấp {next.minLevel}).</p>}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              ['Giờ đã xem', fmtWatch(stats.watchSeconds)],
              ['Phim đã xem', String(stats.slugs.length)],
              ['Chuỗi ngày', `${stats.streak} 🔥`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-black/20 border border-white/[0.06] px-3 py-2.5 text-center">
                <p className="text-base md:text-lg font-black text-white">{v}</p>
                <p className="text-[11px] text-slate-500">{k}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base font-black text-white mb-3">Con đường tu luyện</h3>
          <div className="flex flex-col gap-2.5">
            {REALMS.map((r, i) => {
              const reached = level >= r.minLevel || profile.role === 'admin';
              const nextMin = REALMS[i + 1]?.minLevel ?? 999;
              const rw = rewardsAt(r.minLevel, nextMin);
              const isCur = realm.tier === r.tier;
              return (
                <div key={r.tier} className={`flex gap-3 rounded-2xl px-4 py-3 border ${isCur ? 'bg-white/[0.05]' : 'bg-white/[0.02]'}`} style={{ borderColor: isCur ? r.color + '88' : 'rgba(255,255,255,.06)' }}>
                  <span className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-xl ${reached ? '' : 'grayscale opacity-50'}`} style={{ background: r.color + '22' }}>{r.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[14.5px] font-black" style={{ color: reached ? r.color : '#94a3b8' }}>{r.name}</p>
                      <span className="text-[10.5px] font-bold text-slate-500">{reqText(r.minLevel)}</span>
                      {isCur && <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md text-slate-950" style={{ background: r.color }}>Hiện tại</span>}
                      {!reached && <Lock size={12} className="text-slate-500" />}
                    </div>
                    <p className="text-[12px] text-slate-500 mt-0.5">{r.desc}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {rw.frames > 0 && <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/[0.05] text-slate-300">🖼️ {rw.frames} khung</span>}
                      {rw.fx.map(n => <span key={n} className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/[0.05] text-slate-300">🎨 Màu tên {n}</span>)}
                      {rw.packs.map(n => <span key={n} className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/[0.05] text-slate-300">👤 {n}</span>)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-20">
        <div className="rounded-3xl p-5 border border-emerald-400/25" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,.16), rgba(15,23,42,.3))' }}>
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center"><Gift className="text-emerald-300" /></span>
            <div className="flex-1">
              <p className="text-[15px] font-black text-white">Điểm danh hằng ngày</p>
              <p className="text-[12px] text-emerald-100/70">Nhận +10 EXP mỗi ngày</p>
            </div>
          </div>
          <button onClick={checkin} disabled={busy || checked}
            className={`mt-4 w-full h-11 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 ${checked ? 'bg-white/[0.06] text-slate-400' : 'v2-btn-primary'}`}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : checked ? <><Check size={15} /> Đã điểm danh hôm nay</> : <><CalendarCheck size={15} /> Điểm danh ngay</>}
          </button>
        </div>
        <div className="rounded-3xl p-5 v2-glass">
          <h3 className="text-[15px] font-black text-white mb-3">Cách nhận EXP</h3>
          <div className="flex flex-col gap-3">
            {WAYS.map(w => (
              <div key={w.title} className="flex gap-3">
                <span className="w-9 h-9 shrink-0 rounded-xl bg-white/[0.06] flex items-center justify-center"><w.icon size={16} className="text-[color:var(--primary-light)]" /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-white flex items-center gap-2">{w.title} <span className="text-[11px] font-black text-emerald-300">{w.exp}</span></p>
                  <p className="text-[11.5px] text-slate-500">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/profile/edit" className="mt-4 w-full h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[13px] font-bold text-white inline-flex items-center justify-center gap-1.5">Trang trí hồ sơ <ChevronRight size={14} /></Link>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════ Hộp thư ════════════════════════ */
function InboxTab() {
  const [list, setList] = useState<SiteNotification[] | null>(null);
  const [read, setRead] = useState<string[]>(getReadIds());
  useEffect(() => subscribeNotifications(n => setList(filterActiveNotifications(n))), []);
  const ago = (ts: number) => {
    const m = Math.floor((Date.now() - ts) / 60000);
    if (m < 60) return `${Math.max(1, m)} phút trước`;
    const h = Math.floor(m / 60); if (h < 24) return `${h} giờ trước`;
    return `${Math.floor(h / 24)} ngày trước`;
  };
  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
      <div>
        <h2 className="text-lg font-black text-white mb-3 flex items-center gap-2"><Bell size={18} className="text-sky-300" /> Thư từ Đảo Phim</h2>
        {list === null ? (
          <div className="flex flex-col gap-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-2xl dp-skeleton" />)}</div>
        ) : list.length === 0 ? (
          <div className="text-center py-12 rounded-3xl v2-glass"><Mail className="mx-auto text-slate-600 mb-2" size={32} /><p className="text-slate-400">Hộp thư trống.</p></div>
        ) : (
          <div className="flex flex-col gap-2">
            {list.slice(0, 30).map(n => {
              const unread = !read.includes(n.id);
              const body = (
                <div className={`flex gap-3 rounded-2xl px-4 py-3 border transition ${unread ? 'border-sky-400/30 bg-sky-500/[0.06]' : 'border-white/[0.06] bg-white/[0.025]'} hover:bg-white/[0.05]`}>
                  {n.imageUrl ? <img src={n.imageUrl} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" loading="lazy" /> :
                    <span className="w-10 h-10 shrink-0 rounded-xl bg-white/[0.06] flex items-center justify-center"><Mail size={16} className={unread ? 'text-sky-300' : 'text-slate-500'} /></span>}
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-bold text-white flex items-center gap-2">{unread && <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />}<span className="truncate">{n.title}</span></p>
                    <p className="text-[12.5px] text-slate-400 line-clamp-2 mt-0.5">{n.message}</p>
                    <p className="text-[11px] text-slate-600 mt-1">{ago(n.createdAt)}</p>
                  </div>
                </div>
              );
              const onClick = () => { markAsRead(n.id); setRead(getReadIds()); };
              return n.targetUrl
                ? (/^https?:/.test(n.targetUrl) ? <a key={n.id} href={n.targetUrl} target="_blank" rel="noopener noreferrer" onClick={onClick}>{body}</a> : <Link key={n.id} to={n.targetUrl} onClick={onClick}>{body}</Link>)
                : <button key={n.id} onClick={onClick} className="text-left">{body}</button>;
            })}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2.5">
        {[
          { to: '/tin-nhan', icon: MessageCircle, label: 'Tin nhắn riêng', desc: 'Trò chuyện với bạn bè', c: 'text-emerald-300' },
          { to: '/ban-be', icon: UserPlus, label: 'Lời mời kết bạn', desc: 'Bạn bè & lời mời đang chờ', c: 'text-fuchsia-300' },
          { to: '/notifications', icon: Bell, label: 'Tất cả thông báo', desc: 'Phim mới, cộng đồng', c: 'text-sky-300' },
        ].map(x => (
          <Link key={x.to} to={x.to} className="flex items-center gap-3 rounded-2xl px-4 py-3.5 v2-glass hover:bg-white/[0.06] transition">
            <span className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center"><x.icon size={18} className={x.c} /></span>
            <div className="flex-1 min-w-0"><p className="text-[14px] font-bold text-white">{x.label}</p><p className="text-[12px] text-slate-500">{x.desc}</p></div>
            <ChevronRight size={16} className="text-slate-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════ Trang ════════════════════════ */
export default function ProfileHub() {
  useSEO({ title: 'Bảng xếp hạng & Tu luyện', noIndex: true });
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const tab = (TABS.find(t => t.id === sp.get('tab'))?.id || 'rank') as Tab;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      if (!user) { navigate('/auth', { replace: true }); return; }
      const [p, s] = await Promise.all([getUserProfile(user.uid), getUserStats(user.uid)]);
      setProfile(p); setStats(s);
    });
    return () => unsub();
  }, []);

  const level = levelOf(stats?.exp || 0);
  const equip = async (code: string) => {
    if (!profile) return;
    const r = await updateUserProfile(profile.uid, { frame: code });
    if (r.ok) { setProfile({ ...profile, frame: code }); toast('Đã trang bị khung', '✨'); }
    else toast(r.error || 'Không lưu được', '⚠️');
  };

  return (
    <div className="min-h-screen pb-32 md:pb-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-5 md:pt-8">
        <Link to="/profile" className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm font-semibold mb-4">
          <ArrowLeft size={16} /> Quay lại Tài khoản
        </Link>
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide p-1.5 rounded-2xl v2-glass mb-6 md:w-fit">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setSp({ tab: t.id }, { replace: true })}
              className={`shrink-0 inline-flex items-center gap-2 h-11 px-4 md:px-5 rounded-xl text-[14px] font-black transition ${tab === t.id ? 'bg-white text-slate-900 shadow' : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'}`}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>

        {!profile || !stats ? (
          <div className="flex justify-center py-24"><Loader2 className="animate-spin text-[color:var(--primary)]" size={30} /></div>
        ) : (
          <div key={tab} className="dp-fadein">
            {tab === 'rank' && <RankTab uid={profile.uid} />}
            {tab === 'vip' && <VipTab profile={profile} level={level} onEquip={equip} />}
            {tab === 'cultivate' && <CultivateTab profile={profile} stats={stats} setStats={setStats} />}
            {tab === 'inbox' && <InboxTab />}
          </div>
        )}
      </div>
    </div>
  );
}
