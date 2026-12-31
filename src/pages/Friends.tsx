import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, UserPlus, Search, Ban, MessageCircle, Loader2, Check, X, Sparkles, Clock } from 'lucide-react';
import {
  useSocial, useProfiles, useOnline, searchUsers, acceptFriend, removeFriendship, PublicProfile, getProfiles, SETUP_HINT, timeAgo,
} from '../lib/social';
import AdminBadge from '../components/social/AdminBadge';
import { loadRecentMessages } from '../lib/chatTong';
import FriendButton from '../components/social/FriendButton';
import { cn } from '../lib/utils';
import { useSEO } from '../hooks/useSEO';

type Tab = 'friends' | 'requests' | 'find' | 'blocked';
const av = (p: PublicProfile | undefined, uid: string) => p?.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${uid}`;

function PersonRow({ uid, p, online, right, sub }: { key?: string; uid: string; p?: PublicProfile; online?: boolean; right: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900/70 border border-white/[0.06] hover:border-white/[0.12] transition-colors">
      <Link to={`/u/${uid}`} className="relative shrink-0">
        <img src={av(p, uid)} alt="" loading="lazy" className="w-14 h-14 rounded-full object-cover bg-slate-800" />
        {online && <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-[2.5px] border-slate-900" />}
      </Link>
      <div className="flex-1 min-w-0">
        <Link to={`/u/${uid}`} className="flex items-center gap-1 font-black text-white hover:underline min-w-0"><span className="truncate">{p?.username || '…'}</span>{p?.role === 'admin' && <AdminBadge size={14} />}</Link>
        <div className="text-xs text-slate-500 truncate">{sub}</div>
      </div>
      <div className="shrink-0">{right}</div>
    </div>
  );
}

export default function Friends() {
  useSEO({ title: 'Bạn bè', description: 'Kết bạn và trò chuyện cùng cộng đồng Đảo Phim', url: '/ban-be', noIndex: true });
  const store = useSocial();
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') as Tab) || 'friends';
  const setTab = (t: Tab) => { sp.set('tab', t); setSp(sp, { replace: true }); };
  const uid = store.uid;

  const friends = store.friendIds;
  const incoming = store.incoming;
  const outgoing = store.friendships.filter(f => f.status === 'pending' && f.requester === uid);
  const blocked = store.friendships.filter(f => f.status === 'blocked' && f.requester === uid);
  const ids = useMemo(() => [...friends, ...incoming.map(f => f.requester), ...outgoing.map(f => f.addressee), ...blocked.map(f => f.addressee)], [store.friendships]);
  const profiles = useProfiles(ids);
  const online = useOnline(friends);
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  // Tìm bạn
  const [q, setQ] = useState('');
  const [results, setResults] = useState<PublicProfile[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [suggest, setSuggest] = useState<PublicProfile[]>([]);
  useEffect(() => {
    if (tab !== 'find') return;
    const t = setTimeout(async () => {
      if (q.trim().length < 2) { setResults(null); return; }
      setSearching(true); setResults(await searchUsers(q)); setSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [q, tab]);
  // Gợi ý: thành viên đang sôi nổi ở Kênh Chat Tổng
  useEffect(() => {
    if (tab !== 'find' || suggest.length) return;
    loadRecentMessages().then(async list => {
      const u = [...new Set(list.filter(m => m.uid && m.kind !== 'reaction').map(m => m.uid).reverse())].filter(x => x !== uid).slice(0, 12);
      const map = await getProfiles(u);
      setSuggest(u.map(x => map[x]).filter(Boolean));
    }).catch(() => {});
  }, [tab, uid, suggest.length]);

  if (!uid) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 text-center">
        <div className="max-w-sm">
          <div className="w-20 h-20 mx-auto rounded-3xl dp-accent-bg flex items-center justify-center shadow-2xl"><Users size={36} /></div>
          <h1 className="mt-5 text-2xl font-black text-white">Bạn bè trên Đảo Phim</h1>
          <p className="mt-2 text-slate-400">Đăng nhập để kết bạn, xem ai đang online và nhắn tin cho nhau.</p>
          <Link to="/auth" className="btn-primary inline-flex justify-center mt-6">Đăng nhập</Link>
        </div>
      </div>
    );
  }

  const f = filter.trim().toLowerCase();
  const shownFriends = friends
    .filter(id => !f || (profiles[id]?.username || '').toLowerCase().includes(f))
    .sort((a, b) => Number(online.has(b)) - Number(online.has(a)));

  const TABS: { id: Tab; label: string; icon: React.ReactNode; n?: number }[] = [
    { id: 'friends', label: 'Bạn bè', icon: <Users size={16} />, n: friends.length },
    { id: 'requests', label: 'Lời mời', icon: <UserPlus size={16} />, n: incoming.length },
    { id: 'find', label: 'Tìm bạn', icon: <Search size={16} /> },
    { id: 'blocked', label: 'Đã chặn', icon: <Ban size={16} />, n: blocked.length || undefined },
  ];

  const act = async (id: string, fn: () => Promise<any>) => { setBusy(id); try { await fn(); } catch (e: any) { alert(e.message); } setBusy(null); };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-10">
      <div className="flex flex-col md:flex-row md:items-end gap-4 md:justify-between mb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-white">Bạn bè</h1>
          <p className="text-slate-400 mt-1">{friends.length} bạn · {online.size} đang hoạt động</p>
        </div>
        <Link to="/tin-nhan" className="btn-primary self-start md:self-auto"><MessageCircle size={17} className="mr-2" />Mở Đoạn chat{store.unread ? ` (${store.unread})` : ''}</Link>
      </div>

      {!store.available && <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-300">{SETUP_HINT}</div>}

      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 p-1 rounded-2xl bg-slate-900/70 border border-white/[0.06] w-full md:w-fit">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn('flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all',
              tab === t.id ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/[0.05]')}>
            {t.icon}{t.label}
            {!!t.n && <span className={cn('min-w-[20px] h-5 px-1.5 rounded-full text-[11px] flex items-center justify-center', tab === t.id ? 'bg-black/20' : t.id === 'requests' ? 'bg-red-500 text-white' : 'bg-white/10')}>{t.n}</span>}
          </button>
        ))}
      </div>

      {tab === 'friends' && (
        <>
          {friends.length > 0 && (
            <div className="relative mb-4 max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Tìm trong danh sách bạn bè" className="input-field !pl-10" />
            </div>
          )}
          {!store.ready ? <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-slate-500" /></div>
            : friends.length === 0 ? (
              <div className="text-center py-16">
                <Users size={44} className="mx-auto text-slate-600" />
                <p className="mt-3 text-slate-400">Bạn chưa có người bạn nào.</p>
                <button onClick={() => setTab('find')} className="mt-4 btn-primary inline-flex">Tìm bạn ngay</button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {shownFriends.map(id => (
                  <PersonRow key={id} uid={id} p={profiles[id]} online={online.has(id)}
                    sub={online.has(id) ? <span className="text-green-400 font-semibold">Đang hoạt động</span> : 'Bạn bè'}
                    right={<Link to={`/tin-nhan/${id}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-bold text-slate-100"><MessageCircle size={15} />Nhắn tin</Link>} />
                ))}
              </div>
            )}
        </>
      )}

      {tab === 'requests' && (
        <div className="space-y-8">
          <div>
            <h2 className="text-lg font-black text-white mb-3">Lời mời đã nhận <span className="text-slate-500">({incoming.length})</span></h2>
            {incoming.length === 0 ? <p className="text-slate-500 text-sm">Không có lời mời nào.</p> : (
              <div className="grid sm:grid-cols-2 gap-3">
                {incoming.map(r => (
                  <PersonRow key={r.id} uid={r.requester} p={profiles[r.requester]} sub={<span className="inline-flex items-center gap-1"><Clock size={11} />{timeAgo(r.created_at)} trước</span>}
                    right={<div className="flex gap-1.5">
                      <button disabled={busy === r.id} onClick={() => act(r.id, () => acceptFriend(r.id))} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-sm font-bold">{busy === r.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={15} />}Đồng ý</button>
                      <button disabled={busy === r.id} onClick={() => act(r.id, () => removeFriendship(r.id))} className="p-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-slate-300" aria-label="Từ chối"><X size={16} /></button>
                    </div>} />
                ))}
              </div>
            )}
          </div>
          <div>
            <h2 className="text-lg font-black text-white mb-3">Lời mời đã gửi <span className="text-slate-500">({outgoing.length})</span></h2>
            {outgoing.length === 0 ? <p className="text-slate-500 text-sm">Bạn chưa gửi lời mời nào.</p> : (
              <div className="grid sm:grid-cols-2 gap-3">
                {outgoing.map(r => (
                  <PersonRow key={r.id} uid={r.addressee} p={profiles[r.addressee]} sub={`Đã gửi ${timeAgo(r.created_at)} trước`}
                    right={<button disabled={busy === r.id} onClick={() => act(r.id, () => removeFriendship(r.id))} className="px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-bold text-slate-200">Hủy lời mời</button>} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'find' && (
        <div>
          <div className="relative max-w-xl mb-6">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Nhập tên tài khoản (ít nhất 2 ký tự)..." className="input-field !pl-11 !py-3.5 !text-base" />
            {searching && <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-slate-500" />}
          </div>
          {results !== null ? (
            results.length === 0 ? <p className="text-slate-500">Không tìm thấy ai tên "{q}".</p> : (
              <div className="grid sm:grid-cols-2 gap-3">
                {results.map(p => <PersonRow key={p.uid} uid={p.uid} p={p} sub={p.vipTier ? `⭐ ${p.vipTier}` : 'Thành viên'} right={<FriendButton uid={p.uid} size="sm" showMessage={false} />} />)}
              </div>
            )
          ) : suggest.length > 0 && (
            <>
              <h2 className="flex items-center gap-2 text-lg font-black text-white mb-3"><Sparkles size={18} className="text-amber-400" />Thành viên đang sôi nổi</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {suggest.map(p => <PersonRow key={p.uid} uid={p.uid} p={p} sub="Hoạt động ở Kênh Chat Tổng" right={<FriendButton uid={p.uid} size="sm" showMessage={false} />} />)}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'blocked' && (
        blocked.length === 0 ? <p className="text-slate-500">Bạn chưa chặn ai.</p> : (
          <div className="grid sm:grid-cols-2 gap-3">
            {blocked.map(r => (
              <PersonRow key={r.id} uid={r.addressee} p={profiles[r.addressee]} sub="Đã chặn"
                right={<button disabled={busy === r.id} onClick={() => act(r.id, () => removeFriendship(r.id))} className="px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm font-bold text-slate-200">Bỏ chặn</button>} />
            ))}
          </div>
        )
      )}
    </div>
  );
}
