import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, MessageCircle, UserPlus } from 'lucide-react';
import { socialStore, useSocial, useProfiles } from '../../lib/social';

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
    <div className="fixed z-[10030] left-3 right-3 top-[calc(var(--app-header-h,64px)+8px)] md:left-auto md:right-5 md:top-auto md:bottom-6 md:w-[360px] flex flex-col gap-2 pointer-events-none">
      {visible.map(t => {
        const p = profiles[t.uid];
        const go = () => { socialStore.dismiss(t.id); navigate(t.kind === 'message' ? `/tin-nhan/${t.uid}` : '/ban-be?tab=requests'); };
        return (
          <div key={t.id} className="pointer-events-auto dp-pop flex items-center gap-3 p-3 rounded-2xl bg-slate-900/95 border border-white/10 shadow-2xl shadow-black/50 backdrop-blur-xl cursor-pointer hover:border-[rgba(var(--accent-rgb),.5)] transition-colors" onClick={go} role="alert">
            <span className="relative shrink-0">
              <img src={p?.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${t.uid}`} alt="" className="w-11 h-11 rounded-full object-cover bg-slate-800" />
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full dp-accent-bg flex items-center justify-center border-2 border-slate-900">
                {t.kind === 'message' ? <MessageCircle size={10} /> : <UserPlus size={10} />}
              </span>
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-white truncate">{p?.username || 'Người dùng'}</p>
              <p className="text-[13px] text-slate-300 truncate">{t.text}</p>
            </div>
            <button onClick={e => { e.stopPropagation(); socialStore.dismiss(t.id); }} className="p-1.5 rounded-full text-slate-500 hover:text-white hover:bg-white/10 shrink-0" aria-label="Đóng"><X size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}
