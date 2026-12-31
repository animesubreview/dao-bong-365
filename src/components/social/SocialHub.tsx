import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, MessageCircle, UserPlus, Reply } from 'lucide-react';
import { socialStore, useSocial, useProfiles, isAdminProfile } from '../../lib/social';
import AdminBadge, { VerifiedTick } from './AdminBadge';
import { cn } from '../../lib/utils';

let started = false;

/** Khởi động kho mạng xã hội + hiện thông báo nổi khi có tin nhắn / lời mời kết bạn mới */
export default function SocialHub() {
  const store = useSocial();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const profiles = useProfiles(store.toasts.map(t => t.uid));

  useEffect(() => { if (!started) { started = true; socialStore.start(); } }, []);

  // Số tin chưa đọc hiện trên tiêu đề tab: "(3) Đảo Phim ..."
  useEffect(() => {
    const total = store.unread + store.incoming.length;
    const apply = () => {
      const base = document.title.replace(/^\(\d+\+?\)\s*/, '');
      const next = total > 0 ? `(${total > 99 ? '99+' : total}) ${base}` : base;
      if (document.title !== next) document.title = next;
    };
    apply();
    const titleEl = document.querySelector('title');
    if (!titleEl) return;
    const mo = new MutationObserver(apply);
    mo.observe(titleEl, { childList: true });
    return () => mo.disconnect();
  }, [store.unread, store.incoming.length]);

  const visible = store.toasts.filter(t => !(t.kind === 'message' && pathname.startsWith(`/tin-nhan/${t.uid}`)));
  if (!visible.length) return null;

  return (
    <div className="fixed z-[10030] left-3 right-3 top-[calc(var(--app-header-h,64px)+8px)] md:left-auto md:right-5 md:top-auto md:bottom-6 md:w-[370px] flex flex-col gap-2 pointer-events-none">
      {visible.map(t => {
        const p = profiles[t.uid];
        const admin = !!t.admin || isAdminProfile(p);
        const go = () => { socialStore.dismiss(t.id); navigate(t.kind === 'message' ? `/tin-nhan/${t.uid}` : '/ban-be?tab=requests'); };
        const kicker = t.kind !== 'message' ? 'Lời mời kết bạn'
          : admin ? 'Tin nhắn từ Admin Đảo Phim'
          : t.entry ? (t.count && t.count > 1 ? `${t.count} tin nhắn chưa đọc` : 'Tin nhắn chưa đọc') : 'Tin nhắn mới';
        return (
          <div key={t.id} className={cn('dp-dm-toast pointer-events-auto dp-pop flex items-center gap-3 p-3 rounded-2xl bg-slate-900/95 border border-white/10 shadow-2xl shadow-black/50 backdrop-blur-xl cursor-pointer hover:border-[rgba(var(--accent-rgb),.5)] transition-colors', admin && 'dp-dm-toast-admin')} onClick={go} role="alert">
            <span className="relative shrink-0">
              <img src={p?.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${t.uid}`} alt="" className="w-12 h-12 rounded-full object-cover bg-slate-800" />
              {admin ? (
                <span className="absolute -bottom-1 -right-1 rounded-full bg-slate-900 p-[2px]"><VerifiedTick size={18} /></span>
              ) : (
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full dp-accent-bg flex items-center justify-center border-2 border-slate-900">
                  {t.kind === 'message' ? <MessageCircle size={10} /> : <UserPlus size={10} />}
                </span>
              )}
            </span>
            <div className="flex-1 min-w-0">
              <p className="dp-dm-toast-k text-[10.5px] font-black uppercase tracking-wide text-slate-400 truncate">{kicker}</p>
              <p className="text-sm font-black text-white flex items-center gap-1.5 min-w-0">
                <span className="truncate">{p?.username || 'Người dùng'}</span>
                {admin && <AdminBadge size={14} />}
              </p>
              <p className="text-[13px] text-slate-300 line-clamp-2 break-words">{t.text}</p>
              {t.kind === 'message' && (
                <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-black text-[var(--primary)]"><Reply size={13} />Trả lời</span>
              )}
            </div>
            <button onClick={e => { e.stopPropagation(); socialStore.dismiss(t.id); }} className="self-start p-1.5 rounded-full text-slate-500 hover:text-white hover:bg-white/10 shrink-0" aria-label="Đóng"><X size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}
