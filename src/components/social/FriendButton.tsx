import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, UserCheck, Clock, MessageCircle, Check, X, Loader2, Ban, UserMinus, MoreHorizontal } from 'lucide-react';
import { useSocial, relationOf, sendFriendRequest, acceptFriend, removeFriendship, blockUser } from '../../lib/social';
import { cn } from '../../lib/utils';

/** Nút hành động kết bạn tự thay đổi theo quan hệ hiện tại với người dùng `uid` */
export default function FriendButton({ uid, size = 'md', showMessage = true, className }: { uid: string; size?: 'sm' | 'md'; showMessage?: boolean; className?: string }) {
  const store = useSocial();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const { rel, row } = relationOf(uid, store.friendships);

  if (!store.uid) {
    return (
      <button onClick={() => navigate('/auth')} className={cn(btn(size, 'primary'), className)}>
        <UserPlus size={size === 'sm' ? 14 : 16} />Đăng nhập để kết bạn
      </button>
    );
  }
  if (rel === 'self') return null;

  const run = async (fn: () => Promise<any>) => {
    setBusy(true); setErr(null);
    try { await fn(); } catch (e: any) { setErr(e.message); setTimeout(() => setErr(null), 4000); } finally { setBusy(false); setMenu(false); }
  };
  const ic = size === 'sm' ? 14 : 16;
  const spin = <Loader2 size={ic} className="animate-spin" />;

  return (
    <div className={cn('relative flex flex-wrap items-center gap-2', className)}>
      {showMessage && (rel === 'none' || rel === 'outgoing' || rel === 'incoming') && (
        <button onClick={() => navigate(`/tin-nhan/${uid}`)} className={btn(size, 'ghost')}>
          <MessageCircle size={ic} />Nhắn tin
        </button>
      )}
      {rel === 'none' && (
        <button disabled={busy} onClick={() => run(() => sendFriendRequest(uid))} className={btn(size, 'primary')}>
          {busy ? spin : <UserPlus size={ic} />}Kết bạn
        </button>
      )}
      {rel === 'outgoing' && (
        <button disabled={busy} onClick={() => run(() => removeFriendship(row!.id))} className={btn(size, 'ghost')} title="Bấm để hủy lời mời">
          {busy ? spin : <Clock size={ic} />}Đã gửi lời mời
        </button>
      )}
      {rel === 'incoming' && (
        <>
          <button disabled={busy} onClick={() => run(() => acceptFriend(row!.id))} className={btn(size, 'primary')}>
            {busy ? spin : <Check size={ic} />}Chấp nhận
          </button>
          <button disabled={busy} onClick={() => run(() => removeFriendship(row!.id))} className={btn(size, 'ghost')}>
            <X size={ic} />Từ chối
          </button>
        </>
      )}
      {rel === 'friends' && (
        <>
          {showMessage && (
            <button onClick={() => navigate(`/tin-nhan/${uid}`)} className={btn(size, 'primary')}>
              <MessageCircle size={ic} />Nhắn tin
            </button>
          )}
          <span className={cn(btn(size, 'ghost'), 'cursor-default')}><UserCheck size={ic} className="text-green-400" />Bạn bè</span>
        </>
      )}
      {rel === 'blocked' && (
        <button disabled={busy} onClick={() => run(() => removeFriendship(row!.id))} className={btn(size, 'ghost')}>
          {busy ? spin : <Ban size={ic} />}Bỏ chặn
        </button>
      )}
      {rel === 'blocked-by' && <span className={cn(btn(size, 'ghost'), 'cursor-default opacity-60')}><Ban size={ic} />Không khả dụng</span>}

      {(rel === 'friends' || rel === 'none' || rel === 'outgoing' || rel === 'incoming') && (
        <div className="relative">
          <button onClick={() => setMenu(v => !v)} className={cn(btn(size, 'ghost'), '!px-2')} aria-label="Tuỳ chọn khác"><MoreHorizontal size={ic} /></button>
          {menu && (
            <div className="absolute right-0 top-full mt-1.5 z-50 w-48 p-1 rounded-xl bg-slate-900 border border-white/10 shadow-2xl dp-pop" onMouseLeave={() => setMenu(false)}>
              {rel === 'friends' && (
                <button onClick={() => { if (confirm('Hủy kết bạn với người này?')) run(() => removeFriendship(row!.id)); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5"><UserMinus size={15} />Hủy kết bạn</button>
              )}
              <button onClick={() => { if (confirm('Chặn người này? Hai bạn sẽ không thể nhắn tin hay kết bạn với nhau.')) run(() => blockUser(uid)); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10"><Ban size={15} />Chặn</button>
            </div>
          )}
        </div>
      )}
      {err && <p className="w-full text-xs text-red-400">{err}</p>}
    </div>
  );
}

function btn(size: 'sm' | 'md', kind: 'primary' | 'ghost') {
  return cn(
    'inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-60 whitespace-nowrap',
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
    kind === 'primary'
      ? 'bg-[var(--primary)] text-[var(--on-primary)] hover:brightness-110 shadow-lg shadow-[rgba(var(--accent-rgb),.25)]'
      : 'bg-white/[0.07] text-slate-200 hover:bg-white/[0.12] border border-white/10',
  );
}
