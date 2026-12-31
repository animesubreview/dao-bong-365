import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, UserPlus, Loader2, Maximize2, Users } from 'lucide-react';
import { useSocial, listConversations, unreadByConversation, Conversation, otherOf, useProfiles, useOnline, timeAgo, isAdminProfile } from '../../lib/social';
import AdminBadge from './AdminBadge';
import { cn } from '../../lib/utils';

/** Nút Messenger trên header: badge tin chưa đọc + lời mời; bấm (PC) mở danh sách đoạn chat gần đây */
export default function MessengerButton() {
  const store = useSocial();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [convs, setConvs] = useState<Conversation[] | null>(null);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const ref = useRef<HTMLDivElement>(null);
  const uid = store.uid;
  const others = (convs || []).slice(0, 8).map(c => otherOf(c, uid || ''));
  const profiles = useProfiles(open ? others : []);
  const online = useOnline(open ? others : []);
  const badge = store.unread + store.incoming.length;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    Promise.all([listConversations(), unreadByConversation()]).then(([c, u]) => { if (alive) { setConvs(c); setUnread(u); } }).catch(() => alive && setConvs([]));
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => { alive = false; document.removeEventListener('mousedown', h); };
  }, [open, store.unread]);

  if (!uid) return null;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => (window.innerWidth < 768 ? navigate('/tin-nhan') : setOpen(v => !v))}
        className={cn('relative p-1.5 transition-colors', open ? 'text-white' : 'text-slate-300 hover:text-white')}
        aria-label="Tin nhắn" title="Tin nhắn (Messenger)">
        <MessageCircle size={19} />
        {badge > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-[3px] rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center leading-none" style={{ color: '#fff' }}>
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-3 w-[360px] rounded-2xl bg-slate-900 border border-white/10 shadow-2xl shadow-black/60 overflow-hidden z-50 dp-pop">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h3 className="text-xl font-black text-white">Đoạn chat</h3>
            <div className="flex items-center gap-1">
              <Link to="/ban-be" onClick={() => setOpen(false)} className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300" title="Bạn bè"><Users size={16} /></Link>
              <Link to="/tin-nhan" onClick={() => setOpen(false)} className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300" title="Mở toàn màn hình"><Maximize2 size={16} /></Link>
            </div>
          </div>

          {!store.available && <p className="px-4 pb-3 text-xs text-amber-400">Quản trị viên chưa bật tính năng nhắn tin (cần chạy supabase_social.sql).</p>}

          {store.incoming.length > 0 && (
            <Link to="/ban-be?tab=requests" onClick={() => setOpen(false)} className="mx-2 mb-1 flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[rgba(var(--accent-rgb),.1)] hover:bg-[rgba(var(--accent-rgb),.16)]">
              <span className="w-10 h-10 rounded-full dp-accent-bg flex items-center justify-center"><UserPlus size={18} /></span>
              <span className="text-sm font-bold text-white">{store.incoming.length} lời mời kết bạn đang chờ</span>
            </Link>
          )}

          <div className="max-h-[420px] overflow-y-auto px-2 pb-2 dp-scroll-thin">
            {convs === null ? (
              <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-slate-500" size={20} /></div>
            ) : convs.length === 0 ? (
              <div className="py-10 text-center px-6">
                <p className="text-sm text-slate-400">Chưa có cuộc trò chuyện nào.</p>
                <Link to="/tin-nhan" onClick={() => setOpen(false)} className="inline-block mt-3 text-sm font-bold text-green-400 hover:underline">Tìm thành viên để nhắn tin →</Link>
              </div>
            ) : convs.slice(0, 8).map(c => {
              const o = otherOf(c, uid); const p = profiles[o]; const n = unread[c.id] || 0;
              return (
                <Link key={c.id} to={`/tin-nhan/${o}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.05]">
                  <span className="relative shrink-0">
                    <img src={p?.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${o}`} alt="" className="w-12 h-12 rounded-full object-cover bg-slate-800" />
                    {online.has(o) && <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-500 border-[2.5px] border-slate-900" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={cn('flex items-center gap-1 text-sm min-w-0', n ? 'font-black text-white' : 'font-semibold text-slate-200')}><span className="truncate">{p?.username || '…'}</span>{isAdminProfile(p) && <AdminBadge size={14} />}</span>
                    <span className={cn('block text-[12.5px] truncate', n ? 'text-white font-bold' : 'text-slate-500')}>
                      {c.last_sender === uid ? 'Bạn: ' : ''}{c.last_message || 'Bắt đầu trò chuyện'} · {timeAgo(c.last_at)}
                    </span>
                  </span>
                  {n > 0 && <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)] shrink-0" />}
                </Link>
              );
            })}
          </div>
          <Link to="/tin-nhan" onClick={() => setOpen(false)} className="block text-center py-3 text-sm font-bold text-green-400 hover:bg-white/[0.03] border-t border-white/[0.06]">Xem tất cả trong Đoạn chat</Link>
        </div>
      )}
    </div>
  );
}
