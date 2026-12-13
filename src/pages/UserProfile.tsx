import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, Film, Flame, MessageSquare, Trophy, Loader2, Crown, ShieldCheck, Pencil } from 'lucide-react';
import { getProfile, PublicProfile, useSocial } from '../lib/social';
import { getUserStats, getProfileExtras, levelOf, levelProgress, titleOf, UserStats, ProfileExtras } from '../lib/userStats';
import FramedAvatar, { frameOfProfile } from '../components/v2/FramedAvatar';
import { nameFxStyle } from '../lib/profileStyle';
import ProfileBanner from '../components/ProfileBanner';
import FriendButton from '../components/social/FriendButton';
import { useSEO } from '../hooks/useSEO';

export default function UserProfile() {
  const { uid = '' } = useParams<{ uid: string }>();
  const store = useSocial();
  const [p, setP] = useState<PublicProfile | null | undefined>(undefined);
  const [s, setS] = useState<UserStats | null>(null);
  const [x, setX] = useState<ProfileExtras | null>(null);
  useSEO({ title: p?.username ? `${p.username} — Trang cá nhân` : 'Trang cá nhân', description: 'Trang cá nhân thành viên Đảo Phim', url: `/u/${uid}`, noIndex: true });

  useEffect(() => {
    let alive = true;
    setP(undefined); setS(null); setX(null);
    getProfile(uid).then(pr => alive && setP(pr));
    getUserStats(uid).then(st => { if (!alive) return; setS(st); getProfileExtras(uid, st.exp).then(e => alive && setX(e)).catch(() => {}); }).catch(() => {});
    return () => { alive = false; };
  }, [uid]);

  if (p === undefined) return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="animate-spin text-slate-500" /></div>;
  if (p === null) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
      <p className="text-2xl font-black text-white">Không tìm thấy người dùng</p>
      <Link to="/ban-be?tab=find" className="mt-4 btn-primary">Tìm bạn khác</Link>
    </div>
  );

  const isAdmin = p.role === 'admin';
  const exp = s?.exp ?? 0;
  const lvl = levelOf(exp);
  const title = titleOf(lvl, isAdmin);
  const prog = levelProgress(exp);
  const isMe = store.uid === uid;
  const stats = [
    { icon: <Clock size={18} />, v: `${((s?.watchSeconds ?? 0) / 3600).toFixed(1)}h`, label: 'Giờ xem', c: 'text-emerald-400' },
    { icon: <Film size={18} />, v: String(s?.slugs.length ?? 0), label: 'Phim đã xem', c: 'text-purple-300' },
    { icon: <MessageSquare size={18} />, v: x ? String(x.comments) : '–', label: 'Bình luận', c: 'text-sky-300' },
    { icon: <Flame size={18} />, v: String(s?.streak ?? 0), label: 'Chuỗi ngày', c: 'text-orange-400' },
    { icon: <Trophy size={18} />, v: x?.rank != null ? `#${x.rank}` : '–', label: 'Xếp hạng', c: 'text-amber-300' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-0 md:px-6 pb-12 md:pt-6">
      <div className="relative md:rounded-3xl overflow-hidden border-white/[0.06] md:border bg-slate-900/60">
        <div className="relative h-[180px] md:h-[260px]" data-keep-dark>
          <ProfileBanner theme={p.bannerTheme || (isAdmin ? 'cosmic' : 'aurora')} image={p.banner} className="absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-900 to-transparent" />
        </div>
        <div className="relative px-5 md:px-8 -mt-16 md:-mt-20 pb-6">
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <span className="relative shrink-0 self-start md:self-auto -ml-4 -mb-3 md:-ml-5 md:-mb-4 flex">
              <span className="md:hidden"><FramedAvatar src={p.avatar} frame={frameOfProfile(p, lvl)} size={140} /></span>
              <span className="hidden md:inline-block"><FramedAvatar src={p.avatar} frame={frameOfProfile(p, lvl)} size={176} /></span>
              {x?.online && <span className="absolute bottom-[26px] right-[26px] md:bottom-[34px] md:right-[34px] w-5 h-5 rounded-full bg-green-500 border-4 border-slate-900 z-10" />}
            </span>
            <div className="flex-1 min-w-0 md:pb-3">
              <h1 className="text-3xl md:text-4xl font-black text-white flex items-center gap-2 flex-wrap">
                <span style={nameFxStyle(p.nameFx)}>{p.username}</span>
                {isAdmin && <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-slate-900 rounded-full px-2.5 py-1" style={{ background: 'linear-gradient(110deg,#f59e0b,#fde68a)', color: '#1c1917' }}><ShieldCheck size={12} />Admin</span>}
                {p.vipTier && <span className="inline-flex items-center gap-1 text-[11px] font-black rounded-full px-2.5 py-1 bg-amber-400/15 text-amber-300 border border-amber-400/40"><Crown size={12} />{p.vipTier}</span>}
              </h1>
              <p className="mt-1 font-bold text-amber-200">{title.icon} {title.name} · Cấp {title.level}</p>
              <p className="mt-1 text-sm text-slate-400 flex items-center gap-1.5 flex-wrap">
                {x?.online ? <span className="text-green-400 font-semibold">● Đang hoạt động</span> : <span>Ngoại tuyến</span>}
                {p.createdAt && <><span>·</span><Calendar size={13} />Tham gia {new Date(p.createdAt).toLocaleDateString('vi-VN')}</>}
              </p>
            </div>
            <div className="md:pb-3">
              {isMe
                ? <Link to="/profile/edit" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-bold text-slate-100"><Pencil size={15} />Chỉnh sửa hồ sơ</Link>
                : <FriendButton uid={uid} />}
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between text-xs font-bold text-slate-400 mb-1.5"><span>{exp} EXP</span><span>{prog.cur}/{prog.max} lên cấp {lvl + 1}</span></div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(prog.cur / prog.max) * 100}%`, background: 'linear-gradient(90deg,#d946ef,#38bdf8,#facc15)' }} /></div>
          </div>

          <div className="mt-6 grid grid-cols-3 md:grid-cols-5 gap-2.5">
            {stats.map(st => (
              <div key={st.label} className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-3.5 text-center">
                <span className={`inline-flex ${st.c}`}>{st.icon}</span>
                <p className="mt-1 text-xl font-black text-white">{st.v}</p>
                <p className="text-[11px] text-slate-500 font-semibold">{st.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
