import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Search, Send, Image as ImageIcon, Film, Smile, X, Loader2, Info, Users, PenSquare, CornerUpLeft,
  Trash2, Copy, MessageCircle, Check, CheckCheck, Play, AlertCircle, RotateCw, UserRound, ChevronDown,
} from 'lucide-react';
import {
  socialStore, useSocial, listConversations, unreadByConversation, loadMessages, sendMessage, markRead,
  toggleReaction, unsendMessage, uploadDmImage, subscribeConversation, typingChannel, relationOf, convIdOf, otherOf,
  useProfiles, useOnline, timeAgo, Conversation, DMessage, PublicProfile, SETUP_HINT, getProfile,
  isAdminProfile, searchUsers,
} from '../lib/social';
import AdminBadge, { VerifiedTick } from '../components/social/AdminBadge';
import { movieApi } from '../services/api';
import { Movie } from '../types';
import EmojiPicker from '../components/EmojiPicker';
import FriendButton from '../components/social/FriendButton';
import { cn } from '../lib/utils';
import { useSEO } from '../hooks/useSEO';

const QUICK = ['❤️', '😆', '😮', '😢', '😡', '👍'];
const avatarOf = (p: PublicProfile | undefined, uid: string) => p?.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${uid}`;
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s){1,12}$/u;

function dayLabel(d: Date) {
  const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Hôm nay';
  if (same(d, y)) return 'Hôm qua';
  return d.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
}
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

function Linkify({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return <>{parts.map((p, i) => /^https?:\/\//.test(p)
    ? <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 break-all">{p}</a>
    : <React.Fragment key={i}>{p}</React.Fragment>)}</>;
}

function Avatar({ p, uid, size = 40, online }: { p?: PublicProfile; uid: string; size?: number; online?: boolean }) {
  return (
    <span className="relative shrink-0 inline-block" style={{ width: size, height: size }}>
      <img src={avatarOf(p, uid)} alt="" loading="lazy" className="w-full h-full rounded-full object-cover bg-slate-800" />
      {online && <span className="absolute bottom-0 right-0 rounded-full bg-green-500 border-slate-900" style={{ width: size * 0.3, height: size * 0.3, borderWidth: Math.max(2, size * 0.06) }} />}
    </span>
  );
}

// ═══ Khung chọn phim để chia sẻ ══════════════════════════════════════════════════
function MoviePicker({ onPick, onClose }: { onPick: (m: Movie) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = q.trim().length >= 2 ? await movieApi.searchMovies(q.trim(), 1, 18) : await movieApi.getNewUpdates(1);
        if (alive) setList((r.items || []).slice(0, 18));
      } catch { if (alive) setList([]); } finally { if (alive) setLoading(false); }
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);
  return (
    <div className="fixed inset-0 z-[10045] flex items-end sm:items-center justify-center bg-black/60 sm:p-4" onClick={onClose}>
      <div className="w-full sm:max-w-lg max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-white/10 shadow-2xl dp-pop" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.06]">
          <Film size={18} className="text-green-400" />
          <h3 className="flex-1 font-black text-white">Chia sẻ phim</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên phim..." className="input-field !pl-10" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3 grid grid-cols-3 gap-2.5 dp-scroll-thin">
          {loading && !list.length ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="dp-skeleton rounded-xl" style={{ aspectRatio: '2/3' }} />)
            : list.map(m => (
              <button key={m._id || m.slug} onClick={() => onPick(m)} className="text-left group">
                <div className="rounded-xl overflow-hidden bg-slate-800 relative" style={{ aspectRatio: '2/3' }}>
                  <img src={movieApi.getImageUrl(m.thumb_url || m.poster_url)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center transition-colors"><Send size={20} className="text-white opacity-0 group-hover:opacity-100" /></span>
                </div>
                <p className="mt-1 text-[12px] font-bold text-slate-200 line-clamp-2 leading-tight">{m.name}</p>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

// ═══ Gửi phim cho nhiều bạn (từ trang chi tiết phim: /tin-nhan?share=slug) ═════════
function ShareToFriends({ movie, onClose }: { movie: { slug: string; name: string; poster: string; year?: string }; onClose: () => void }) {
  const store = useSocial();
  const ids = store.friendIds;
  const profiles = useProfiles(ids);
  const [sel, setSel] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [q, setQ] = useState('');
  const list = ids.filter(id => (profiles[id]?.username || '').toLowerCase().includes(q.toLowerCase()));
  const send = async () => {
    setState('sending');
    await Promise.all(sel.map(async uid => {
      await sendMessage(uid, { kind: 'movie', body: '', meta: movie }).catch(() => {});
      if (note.trim()) await sendMessage(uid, { body: note.trim() }).catch(() => {});
    }));
    setState('done');
    setTimeout(onClose, 1200);
  };
  return (
    <div className="fixed inset-0 z-[10045] flex items-end sm:items-center justify-center bg-black/60 sm:p-4" onClick={onClose}>
      <div className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-white/10 shadow-2xl dp-pop" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.06]">
          <h3 className="flex-1 font-black text-white">Gửi cho bạn bè</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-4 flex gap-3 items-center">
          <img src={movie.poster} alt="" className="w-14 rounded-lg object-cover bg-slate-800" style={{ aspectRatio: '2/3' }} />
          <div className="min-w-0"><p className="font-black text-white line-clamp-2">{movie.name}</p>{movie.year && <p className="text-xs text-slate-400">{movie.year}</p>}</div>
        </div>
        <div className="px-4"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm bạn..." className="input-field !py-2.5" /></div>
        <div className="flex-1 overflow-y-auto p-2 dp-scroll-thin min-h-[120px]">
          {!ids.length && <p className="text-center text-sm text-slate-500 py-8">Bạn chưa có bạn bè nào. <Link to="/ban-be?tab=find" className="text-green-400 font-bold">Tìm bạn</Link></p>}
          {list.map(id => {
            const on = sel.includes(id);
            return (
              <button key={id} onClick={() => setSel(s => on ? s.filter(x => x !== id) : [...s, id])} className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.05]">
                <Avatar p={profiles[id]} uid={id} size={40} />
                <span className="flex-1 text-left text-sm font-bold text-white truncate">{profiles[id]?.username || '…'}</span>
                <span className={cn('w-6 h-6 rounded-full border-2 flex items-center justify-center', on ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]' : 'border-slate-600')}>{on && <Check size={14} strokeWidth={3} />}</span>
              </button>
            );
          })}
        </div>
        <div className="p-4 border-t border-white/[0.06] space-y-2.5">
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Viết lời nhắn (không bắt buộc)" className="input-field !py-2.5" />
          <button disabled={!sel.length || state !== 'idle'} onClick={send} className="w-full btn-primary justify-center disabled:opacity-50">
            {state === 'sending' ? <Loader2 size={16} className="animate-spin" /> : state === 'done' ? <><Check size={16} className="mr-1.5" />Đã gửi</> : <><Send size={16} className="mr-1.5" />Gửi{sel.length ? ` (${sel.length})` : ''}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══ Một bong bóng tin nhắn ═══════════════════════════════════════════════════════
function Bubble({ m, mine, first, last, other, replyMsg, onReact, onReply, onUnsend, onImage, onRetry, activeId, setActiveId, uid }: {
  m: DMessage; mine: boolean; first: boolean; last: boolean; other?: PublicProfile; replyMsg?: DMessage; uid: string;
  onReact: (e: string) => void; onReply: () => void; onUnsend: () => void; onImage: (u: string) => void; onRetry: () => void;
  activeId: string | null; setActiveId: (id: string | null) => void;
}) {
  const [picker, setPicker] = useState(false);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showBar = activeId === m.id;
  const reactions = Object.entries(m.reactions || {}).filter(([, a]) => a.length);
  const big = m.kind === 'sticker' || (m.kind === 'text' && !m.deleted && m.body.length <= 24 && EMOJI_ONLY.test(m.body));

  const radius = mine
    ? cn('rounded-[20px]', !first && 'rounded-tr-[6px]', !last && 'rounded-br-[6px]')
    : cn('rounded-[20px]', !first && 'rounded-tl-[6px]', !last && 'rounded-bl-[6px]');

  let content: React.ReactNode;
  if (m.deleted) {
    content = <div className={cn(radius, 'px-3.5 py-2 text-[14px] italic text-slate-500 border border-white/10')}>Tin nhắn đã được thu hồi</div>;
  } else if (big) {
    content = <div className="text-[42px] leading-none py-1 select-none">{m.body}</div>;
  } else if (m.kind === 'image') {
    content = (
      <button onClick={() => onImage(m.meta.url)} className={cn(radius, 'overflow-hidden block bg-slate-800 max-w-[260px]')}>
        <img src={m.meta.url} alt="Ảnh" loading="lazy" className="block max-h-[320px] w-auto object-cover"
          style={m.meta.w && m.meta.h ? { aspectRatio: `${m.meta.w}/${m.meta.h}`, width: Math.min(260, m.meta.w) } : undefined} />
      </button>
    );
  } else if (m.kind === 'movie') {
    content = (
      <Link to={`/phim/${m.meta.slug}`} className={cn(radius, 'block w-[240px] overflow-hidden bg-slate-800 border border-white/10 hover:border-[rgba(var(--accent-rgb),.5)] transition-colors')}>
        <div className="relative h-[130px] bg-slate-900">
          <img src={m.meta.poster} alt="" loading="lazy" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <span className="absolute left-3 bottom-2.5 right-3 text-white font-black text-[14px] leading-tight line-clamp-2" style={{ color: '#fff' }}>{m.meta.name}</span>
        </div>
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="text-[11.5px] text-slate-400 truncate">{[m.meta.year, m.meta.quality].filter(Boolean).join(' · ') || 'Đảo Phim'}</span>
          <span className="inline-flex items-center gap-1 text-[12px] font-black text-green-400"><Play size={12} fill="currentColor" />Xem ngay</span>
        </div>
      </Link>
    );
  } else {
    content = (
      <div className={cn(radius, 'px-3.5 py-2 text-[14.5px] leading-[1.4] whitespace-pre-wrap break-words max-w-full',
        mine ? 'dp-accent-bg' : 'bg-slate-800 text-slate-100', m._failed && 'opacity-60')}>
        <Linkify text={m.body} />
      </div>
    );
  }

  return (
    <div className={cn('group relative flex items-end gap-2', mine ? 'justify-end' : 'justify-start', reactions.length ? 'mb-3' : '')}
      onTouchStart={() => { press.current = setTimeout(() => setActiveId(m.id), 420); }}
      onTouchEnd={() => { if (press.current) clearTimeout(press.current); }}
      onTouchMove={() => { if (press.current) clearTimeout(press.current); }}>
      {!mine && <span className="w-7 shrink-0">{last && <Avatar p={other} uid={m.sender} size={28} />}</span>}

      <div className={cn('relative flex flex-col min-w-0 max-w-[75%] md:max-w-[62%]', mine ? 'items-end' : 'items-start')}>
        {replyMsg && (
          <div className={cn('mb-[-10px] pb-3 px-3 pt-1.5 rounded-2xl text-[12.5px] text-slate-400 bg-white/[0.04] border border-white/[0.06] max-w-full truncate', mine ? 'mr-1' : 'ml-1')}>
            <CornerUpLeft size={11} className="inline mr-1 -mt-0.5" />
            {replyMsg.deleted ? 'Tin nhắn đã thu hồi' : replyMsg.kind === 'image' ? '📷 Ảnh' : replyMsg.kind === 'movie' ? `🎬 ${replyMsg.meta?.name}` : replyMsg.body}
          </div>
        )}
        <div className="relative" title={hhmm(m.created_at)}>
          {content}
          {reactions.length > 0 && (
            <button onClick={() => onReact(reactions[0][0])} className={cn('absolute -bottom-3 flex items-center gap-0.5 px-1.5 py-[1px] rounded-full bg-slate-900 border border-white/10 text-[12px] shadow', mine ? 'right-2' : 'left-2')}>
              {reactions.slice(0, 3).map(([e]) => <span key={e}>{e}</span>)}
              {reactions.reduce((s, [, a]) => s + a.length, 0) > 1 && <span className="text-[11px] text-slate-400 ml-0.5">{reactions.reduce((s, [, a]) => s + a.length, 0)}</span>}
              {reactions.some(([, a]) => a.includes(uid)) && <span className="sr-only">(bạn đã thả)</span>}
            </button>
          )}
        </div>
        {m._pending && <span className="text-[10.5px] text-slate-500 mt-0.5">Đang gửi…</span>}
        {m._failed && <button onClick={onRetry} className="text-[11px] text-red-400 mt-0.5 inline-flex items-center gap-1"><AlertCircle size={11} />Gửi lỗi · Thử lại</button>}
      </div>

      {/* Thanh thao tác (hover trên PC, nhấn giữ trên điện thoại) */}
      {!m.deleted && !m._pending && !m._failed && (
        <div className={cn('flex items-center gap-0.5 self-center transition-opacity', mine ? 'order-first' : '',
          showBar ? 'opacity-100' : 'opacity-0 pointer-events-none md:group-hover:opacity-100 md:group-hover:pointer-events-auto')}>
          <div className="relative">
            <button onClick={() => setPicker(v => !v)} className="p-1.5 rounded-full text-slate-500 hover:text-white hover:bg-white/10" aria-label="Thả cảm xúc"><Smile size={16} /></button>
            {(picker || showBar) && (
              <div className={cn('absolute bottom-full mb-1.5 z-20 flex items-center gap-0.5 p-1 rounded-full bg-slate-900 border border-white/10 shadow-2xl dp-pop', mine ? 'right-0' : 'left-0')}
                onMouseLeave={() => setPicker(false)}>
                {QUICK.map(e => (
                  <button key={e} onClick={() => { onReact(e); setPicker(false); setActiveId(null); }}
                    className={cn('w-9 h-9 rounded-full text-[22px] leading-none hover:scale-125 transition-transform', m.reactions?.[e]?.includes(uid) && 'bg-white/10')}>{e}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => { onReply(); setActiveId(null); }} className="p-1.5 rounded-full text-slate-500 hover:text-white hover:bg-white/10" aria-label="Trả lời"><CornerUpLeft size={16} /></button>
          {m.kind === 'text' && (
            <button onClick={() => { navigator.clipboard?.writeText(m.body); setActiveId(null); }} className="p-1.5 rounded-full text-slate-500 hover:text-white hover:bg-white/10 hidden md:block" aria-label="Sao chép"><Copy size={15} /></button>
          )}
          {mine && (
            <button onClick={() => { if (confirm('Thu hồi tin nhắn này với mọi người?')) onUnsend(); setActiveId(null); }} className="p-1.5 rounded-full text-slate-500 hover:text-red-400 hover:bg-red-500/10" aria-label="Thu hồi"><Trash2 size={15} /></button>
          )}
        </div>
      )}
    </div>
  );
}

// ═══ TRANG ĐOẠN CHAT ════════════════════════════════════════════════════════════
export default function Messages() {
  useSEO({ title: 'Đoạn chat', description: 'Nhắn tin với thành viên Đảo Phim', url: '/tin-nhan', noIndex: true });
  const { uid: otherParam } = useParams<{ uid?: string }>();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const store = useSocial();
  const uid = store.uid;
  const other = otherParam || null;
  const convId = uid && other ? convIdOf(uid, other) : null;

  // ── Danh sách cuộc trò chuyện ──
  const [convs, setConvs] = useState<Conversation[] | null>(null);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reloadConvs = useCallback(async () => {
    if (!uid) return;
    try {
      const [c, u] = await Promise.all([listConversations(), unreadByConversation()]);
      setConvs(c); setUnread(u); setError(null);
    } catch (e: any) { setConvs([]); setError(e.message); }
  }, [uid]);
  useEffect(() => { reloadConvs(); }, [reloadConvs]);
  useEffect(() => {
    const on = () => reloadConvs();
    window.addEventListener('dp-dm', on);
    return () => window.removeEventListener('dp-dm', on);
  }, [reloadConvs]);

  // Tìm bất kỳ thành viên nào để nhắn tin (không cần kết bạn)
  const [people, setPeople] = useState<PublicProfile[]>([]);
  useEffect(() => {
    const q = filter.trim();
    if (q.length < 2) { setPeople([]); return; }
    let alive = true;
    const t = setTimeout(() => { searchUsers(q, 12).then(r => alive && setPeople(r)).catch(() => {}); }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [filter]);
  // Mở cuộc trò chuyện → tắt thông báo nổi của nó
  useEffect(() => { if (convId) socialStore.dismissConv(convId); }, [convId]);

  const convUids = useMemo(() => (convs || []).map(c => otherOf(c, uid || '')), [convs, uid]);
  const allUids = useMemo(() => [...new Set([...convUids, ...store.friendIds, ...(other ? [other] : [])])], [convUids, store.friendIds, other]);
  const profiles = useProfiles(allUids);
  const online = useOnline(allUids);
  const [otherProfile, setOtherProfile] = useState<PublicProfile | null>(null);
  useEffect(() => { if (other) getProfile(other).then(setOtherProfile); else setOtherProfile(null); }, [other]);
  const op = (other && profiles[other]) || otherProfile || undefined;

  // ── Tin nhắn của cuộc trò chuyện đang mở ──
  const [msgs, setMsgs] = useState<DMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [typingUntil, setTypingUntil] = useState(0);
  const [, force] = useState(0);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<DMessage | null>(null);
  const [emoji, setEmoji] = useState(false);
  const [moviePick, setMoviePick] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingRef = useRef<ReturnType<typeof typingChannel> | null>(null);
  const stickBottom = useRef(true);

  const scrollToBottom = (smooth = false) => {
    const el = scroller.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    socialStore.activeConv = convId;
    return () => { if (socialStore.activeConv === convId) socialStore.activeConv = null; };
  }, [convId]);

  useEffect(() => {
    if (!convId || !other) { setMsgs([]); return; }
    let alive = true;
    setLoadingMsgs(true); setMsgs([]); setReplyTo(null); setText(''); stickBottom.current = true;
    loadMessages(convId).then(list => {
      if (!alive) return;
      setMsgs(list); setHasMore(list.length >= 40);
      if (list.some(m => m.recipient === uid && !m.read_at)) markRead(convId).then(reloadConvs);
    }).catch(e => alive && setError(e.message)).finally(() => alive && setLoadingMsgs(false));

    const unsub = subscribeConversation(convId, (type, m) => {
      setMsgs(prev => {
        if (type === 'INSERT') {
          if (prev.some(x => x.id === m.id)) return prev;
          return [...prev, m];
        }
        return prev.map(x => (x.id === m.id ? { ...x, ...m } : x));
      });
      if (type === 'INSERT' && m.sender === other) {
        setTypingUntil(0);
        if (document.visibilityState === 'visible') markRead(convId);
      }
    });
    typingRef.current = typingChannel(convId, (who) => { if (who === other) setTypingUntil(Date.now() + 3500); });
    const onVis = () => { if (document.visibilityState === 'visible') markRead(convId); };
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; unsub(); typingRef.current?.close(); typingRef.current = null; document.removeEventListener('visibilitychange', onVis); };
  }, [convId, other, uid, reloadConvs]);

  // Ẩn "đang soạn tin" khi hết hạn
  useEffect(() => {
    if (!typingUntil) return;
    const t = setTimeout(() => force(x => x + 1), typingUntil - Date.now() + 50);
    return () => clearTimeout(t);
  }, [typingUntil]);
  const isTyping = typingUntil > Date.now();

  // Giữ cuộn ở cuối khi có tin mới (nếu người dùng đang ở cuối)
  useLayoutEffect(() => { if (stickBottom.current) scrollToBottom(); }, [msgs.length, isTyping, loadingMsgs]);

  const onScroll = () => {
    const el = scroller.current; if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    stickBottom.current = bottom; setAtBottom(bottom);
    if (el.scrollTop < 80 && hasMore && !loadingOlder && msgs.length && convId) {
      setLoadingOlder(true);
      const h = el.scrollHeight;
      loadMessages(convId, msgs[0].created_at).then(older => {
        setHasMore(older.length >= 40);
        setMsgs(prev => [...older.filter(o => !prev.some(p => p.id === o.id)), ...prev]);
        requestAnimationFrame(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight - h; });
      }).finally(() => setLoadingOlder(false));
    }
  };

  // ── Gửi tin ──
  const doSend = async (payload: { body?: string; kind?: DMessage['kind']; meta?: any }, retryOf?: DMessage) => {
    if (!uid || !other || !convId) return;
    const temp: DMessage = retryOf ? { ...retryOf, _failed: false, _pending: true } : {
      id: `tmp-${Date.now()}-${Math.random()}`, conversation_id: convId, sender: uid, recipient: other,
      body: payload.body || '', kind: payload.kind || 'text', meta: payload.meta || {}, reactions: {}, reply_to: replyTo?.id || null,
      read_at: null, deleted: false, created_at: new Date().toISOString(), _pending: true,
    };
    stickBottom.current = true;
    setMsgs(prev => retryOf ? prev.map(x => (x.id === retryOf.id ? temp : x)) : [...prev, temp]);
    setReplyTo(null);
    try {
      const saved = await sendMessage(other, { body: temp.body, kind: temp.kind, meta: temp.meta, reply_to: temp.reply_to });
      setMsgs(prev => {
        const without = prev.filter(x => x.id !== saved.id);
        return without.map(x => (x.id === temp.id ? saved : x));
      });
      reloadConvs();
    } catch (e: any) {
      setMsgs(prev => prev.map(x => (x.id === temp.id ? { ...x, _pending: false, _failed: true } : x)));
      setError(e.message);
      setTimeout(() => setError(null), 5000);
    }
  };

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    if (inputRef.current) inputRef.current.style.height = '';
    doSend({ body });
  };

  const onPickFile = async (f?: File | null) => {
    if (!f) return;
    setUploading(true);
    try { const img = await uploadDmImage(f); await doSend({ kind: 'image', meta: img }); }
    catch (e: any) { setError(e.message); setTimeout(() => setError(null), 5000); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const onReact = async (m: DMessage, e: string) => {
    // Cập nhật lạc quan
    setMsgs(prev => prev.map(x => {
      if (x.id !== m.id) return x;
      const r = { ...(x.reactions || {}) }; const a = r[e] || [];
      r[e] = a.includes(uid!) ? a.filter(u => u !== uid) : [...a, uid!];
      if (!r[e].length) delete r[e];
      return { ...x, reactions: r };
    }));
    try { await toggleReaction(m.id, e); } catch {}
  };

  // Chia sẻ phim từ trang chi tiết: /tin-nhan?share=slug&name=...&poster=...
  const shareMovie = sp.get('share') ? { slug: sp.get('share')!, name: sp.get('name') || 'Phim hay', poster: sp.get('poster') || '', year: sp.get('year') || undefined } : null;

  // ── Chưa đăng nhập ──
  if (!uid) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 mx-auto rounded-3xl dp-accent-bg flex items-center justify-center shadow-2xl"><MessageCircle size={36} /></div>
          <h1 className="mt-5 text-2xl font-black text-white">Nhắn tin với bạn bè</h1>
          <p className="mt-2 text-slate-400">Đăng nhập để kết bạn, trò chuyện và chia sẻ những bộ phim hay cùng nhau.</p>
          <Link to="/auth" className="btn-primary inline-flex justify-center mt-6">Đăng nhập / Đăng ký</Link>
        </div>
      </div>
    );
  }

  const { rel } = other ? relationOf(other, store.friendships) : { rel: 'none' as const };
  const canChat = rel !== 'blocked' && rel !== 'blocked-by' && rel !== 'self';
  const otherIsAdmin = isAdminProfile(op);
  const lastMineRead = [...msgs].reverse().find(m => m.sender === uid && m.read_at && !m._pending);
  const lastMine = [...msgs].reverse().find(m => m.sender === uid && !m._pending && !m._failed);
  const sharedImages = msgs.filter(m => m.kind === 'image' && !m.deleted).slice(-9).reverse();
  const sharedMovies = msgs.filter(m => m.kind === 'movie' && !m.deleted).slice(-6).reverse();
  const onlineFriends = store.friendIds.filter(id => online.has(id));
  const f = filter.trim().toLowerCase();
  const shownConvs = (convs || []).filter(c => !f || (profiles[otherOf(c, uid)]?.username || '').toLowerCase().includes(f));
  const friendMatches = f ? store.friendIds.filter(id => (profiles[id]?.username || '').toLowerCase().includes(f) && !convUids.includes(id)) : [];
  const peopleMatches = f ? people.filter(p => p.uid !== uid && !convUids.includes(p.uid) && !friendMatches.includes(p.uid)) : [];

  return (
    <div className="dp-msg-shell fixed inset-x-0 z-30 flex bg-slate-950 md:bg-transparent md:px-4 md:pb-4 bottom-[calc(env(safe-area-inset-bottom)+76px)] md:bottom-0"
      style={{ top: 'var(--app-header-h, 64px)' }}>
      <div className="flex-1 flex min-w-0 md:rounded-3xl md:border md:border-white/[0.07] md:bg-slate-900/60 overflow-hidden md:shadow-2xl md:shadow-black/30 max-w-[1600px] mx-auto">

        {/* ═══ CỘT TRÁI: danh sách đoạn chat ═══ */}
        <aside className={cn('w-full md:w-[340px] lg:w-[360px] shrink-0 flex-col border-r border-white/[0.06]', other ? 'hidden md:flex' : 'flex')}>
          <div className="px-4 pt-4 pb-2 flex items-center justify-between">
            <h1 className="text-2xl font-black text-white">Đoạn chat</h1>
            <div className="flex gap-1.5">
              <Link to="/ban-be" className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center text-slate-200 relative" title="Bạn bè">
                <Users size={17} />
                {store.incoming.length > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-[9px] font-black flex items-center justify-center" style={{ color: '#fff' }}>{store.incoming.length}</span>}
              </Link>
              <Link to="/ban-be?tab=friends" className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center text-slate-200" title="Tin nhắn mới"><PenSquare size={16} /></Link>
            </div>
          </div>
          <div className="px-4 pb-3">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Tìm đoạn chat hoặc tên thành viên"
                className="w-full bg-white/[0.06] rounded-full py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),.45)]" />
            </div>
          </div>

          {/* Bạn bè đang hoạt động */}
          {onlineFriends.length > 0 && !f && (
            <div className="px-3 pb-2">
              <div className="flex gap-1 overflow-x-auto scrollbar-hide">
                {onlineFriends.map(id => (
                  <Link key={id} to={`/tin-nhan/${id}`} className="w-[64px] shrink-0 flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-white/[0.04]">
                    <Avatar p={profiles[id]} uid={id} size={50} online />
                    <span className="text-[11px] text-slate-300 truncate w-full text-center">{(profiles[id]?.username || '').split(' ')[0]}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-2 pb-3 dp-scroll-thin">
            {(error === SETUP_HINT || !store.available) && (
              <div className="m-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">{SETUP_HINT}</div>
            )}
            {convs === null ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-2 py-2.5"><div className="w-14 h-14 rounded-full dp-skeleton" /><div className="flex-1 space-y-2"><div className="h-3 w-1/2 rounded dp-skeleton" /><div className="h-3 w-3/4 rounded dp-skeleton" /></div></div>
            )) : shownConvs.map(c => {
              const o = otherOf(c, uid); const p = profiles[o]; const n = unread[c.id] || 0; const act = o === other;
              return (
                <Link key={c.id} to={`/tin-nhan/${o}`} className={cn('flex items-center gap-3 px-2 py-2 rounded-xl transition-colors', act ? 'bg-[rgba(var(--accent-rgb),.12)]' : 'hover:bg-white/[0.04]')}>
                  <Avatar p={p} uid={o} size={56} online={online.has(o)} />
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-[15px] flex items-center gap-1 min-w-0', n ? 'font-black text-white' : 'font-semibold text-slate-100')}><span className="truncate">{p?.username || '…'}</span>{isAdminProfile(p) && <AdminBadge size={15} />}</p>
                    <p className={cn('text-[13px] truncate flex gap-1', n ? 'font-bold text-white' : 'text-slate-500')}>
                      <span className="truncate">{c.last_sender === uid ? 'Bạn: ' : ''}{c.last_message || 'Hãy gửi lời chào 👋'}</span>
                      <span className="shrink-0">· {timeAgo(c.last_at)}</span>
                    </p>
                  </div>
                  {n > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-[11px] font-black flex items-center justify-center">{n}</span>}
                </Link>
              );
            })}
            {friendMatches.length > 0 && <p className="px-3 pt-3 pb-1 text-[11px] font-black uppercase text-slate-500">Bạn bè</p>}
            {friendMatches.map(id => (
              <Link key={id} to={`/tin-nhan/${id}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.04]">
                <Avatar p={profiles[id]} uid={id} size={44} online={online.has(id)} />
                <span className="text-sm font-bold text-white truncate">{profiles[id]?.username}</span>
                {isAdminProfile(profiles[id]) && <AdminBadge size={14} />}
              </Link>
            ))}
            {peopleMatches.length > 0 && <p className="px-3 pt-3 pb-1 text-[11px] font-black uppercase text-slate-500">Thành viên Đảo Phim</p>}
            {peopleMatches.map(p => (
              <Link key={p.uid} to={`/tin-nhan/${p.uid}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.04]">
                <Avatar p={p} uid={p.uid} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-sm font-bold text-white"><span className="truncate">{p.username}</span>{isAdminProfile(p) && <AdminBadge size={14} />}</span>
                  <span className="block text-[12px] text-slate-500">Nhắn tin ngay, không cần kết bạn</span>
                </span>
              </Link>
            ))}
            {f.length >= 2 && !shownConvs.length && !friendMatches.length && !peopleMatches.length && (
              <p className="px-4 py-6 text-center text-sm text-slate-500">Không tìm thấy thành viên nào</p>
            )}
            {convs && convs.length === 0 && !f && store.available && (
              <div className="text-center px-6 py-12">
                <MessageCircle size={40} className="mx-auto text-slate-600" />
                <p className="mt-3 text-sm text-slate-400">Chưa có cuộc trò chuyện nào</p>
                <p className="mt-1 text-xs text-slate-500">Gõ tên thành viên vào ô tìm kiếm để nhắn tin — không cần kết bạn.</p>
              </div>
            )}
          </div>
        </aside>

        {/* ═══ CỘT GIỮA: khung chat ═══ */}
        <section className={cn('flex-1 min-w-0 flex-col', other ? 'flex' : 'hidden md:flex')}>
          {!other ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
              <div className="w-24 h-24 rounded-[32px] dp-accent-bg flex items-center justify-center shadow-2xl shadow-[rgba(var(--accent-rgb),.3)]"><MessageCircle size={44} /></div>
              <h2 className="mt-6 text-2xl font-black text-white">Đoạn chat của bạn</h2>
              <p className="mt-2 text-slate-400 max-w-sm">Chọn một cuộc trò chuyện, hoặc tìm tên bất kỳ thành viên nào để nhắn tin (không cần kết bạn). Bạn có thể gửi ảnh, thả cảm xúc và chia sẻ phim hay.</p>
              <Link to="/ban-be" className="mt-6 btn-primary">Tìm bạn bè</Link>
            </div>
          ) : (
            <>
              {/* Đầu khung chat */}
              <header className="h-16 shrink-0 flex items-center gap-2 px-2 md:px-4 border-b border-white/[0.06] bg-slate-950/40 md:bg-transparent">
                <button onClick={() => navigate('/tin-nhan')} className="md:hidden p-2 rounded-full text-green-400 hover:bg-white/5" aria-label="Quay lại"><ArrowLeft size={22} /></button>
                <Link to={`/u/${other}`} className="flex items-center gap-3 min-w-0 flex-1 rounded-xl px-1 py-1 hover:bg-white/[0.04]">
                  <Avatar p={op} uid={other} size={42} online={online.has(other)} />
                  <div className="min-w-0">
                    <p className="font-black text-white flex items-center gap-1.5 min-w-0"><span className="truncate">{op?.username || '…'}</span>{otherIsAdmin && <><VerifiedTick size={16} /><span className="dp-admin-badge-pill hidden sm:inline">Admin web</span></>}</p>
                    <p className="text-[12px] text-slate-400 truncate">{isTyping ? <span className="text-green-400 font-bold">Đang soạn tin…</span> : otherIsAdmin ? <span className="text-sky-300 font-bold">Admin web · Quản trị viên Đảo Phim{online.has(other) ? ' · Đang hoạt động' : ''}</span> : online.has(other) ? 'Đang hoạt động' : rel === 'friends' ? 'Bạn bè trên Đảo Phim' : 'Người dùng Đảo Phim'}</p>
                  </div>
                </Link>
                <button onClick={() => setMoviePick(true)} disabled={!canChat} className="p-2.5 rounded-full text-green-400 hover:bg-white/5 disabled:opacity-40" title="Chia sẻ phim"><Film size={20} /></button>
                <button onClick={() => setShowInfo(v => !v)} className={cn('p-2.5 rounded-full hover:bg-white/5', showInfo ? 'text-white bg-white/5' : 'text-green-400')} title="Thông tin"><Info size={20} /></button>
              </header>

              {/* Danh sách tin */}
              <div className="relative flex-1 min-h-0">
              <div ref={scroller} onScroll={onScroll} onClick={() => activeId && setActiveId(null)} className="absolute inset-0 overflow-y-auto px-3 md:px-5 py-4 dp-scroll-thin">
                {loadingOlder && <div className="flex justify-center py-2"><Loader2 size={18} className="animate-spin text-slate-500" /></div>}
                {!hasMore && !loadingMsgs && (
                  <div className="flex flex-col items-center text-center py-6">
                    <Avatar p={op} uid={other} size={84} />
                    <p className="mt-3 text-xl font-black text-white flex items-center justify-center gap-1.5">{op?.username}{otherIsAdmin && <VerifiedTick size={20} />}</p>
                    <p className="text-sm text-slate-400">{otherIsAdmin ? 'Quản trị viên Đảo Phim' : rel === 'friends' ? 'Các bạn là bạn bè trên Đảo Phim' : 'Hai bạn chưa là bạn bè · vẫn nhắn tin được'}</p>
                    {otherIsAdmin && (
                      <div className="dp-admin-note mt-3"><VerifiedTick size={18} className="mt-px" /><span><b className="text-white">Tài khoản Admin chính thức của Đảo Phim.</b> Tích xanh chỉ có ở tài khoản quản trị web — người khác không thể giả mạo. Admin không bao giờ hỏi mật khẩu của bạn.</span></div>
                    )}
                    <Link to={`/u/${other}`} className="mt-3 px-4 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-sm font-bold text-slate-200">Xem trang cá nhân</Link>
                  </div>
                )}
                {loadingMsgs && <div className="space-y-3 py-4">{[60, 40, 70, 30, 55].map((w, i) => <div key={i} className={cn('h-9 rounded-2xl dp-skeleton', i % 2 ? 'ml-auto' : '')} style={{ width: `${w}%` }} />)}</div>}

                <div className="space-y-[3px]">
                  {msgs.map((m, i) => {
                    const prev = msgs[i - 1]; const next = msgs[i + 1];
                    const t = Date.parse(m.created_at);
                    const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString();
                    const gap = prev && t - Date.parse(prev.created_at) > 20 * 60_000;
                    const first = !prev || prev.sender !== m.sender || newDay || !!gap || t - Date.parse(prev.created_at) > 3 * 60_000;
                    const last = !next || next.sender !== m.sender || Date.parse(next.created_at) - t > 3 * 60_000 || new Date(next.created_at).toDateString() !== new Date(m.created_at).toDateString();
                    const mine = m.sender === uid;
                    return (
                      <React.Fragment key={m.id}>
                        {(newDay || gap) && (
                          <div className="text-center text-[11.5px] font-bold text-slate-500 py-3">{newDay ? `${dayLabel(new Date(m.created_at))}, ${hhmm(m.created_at)}` : hhmm(m.created_at)}</div>
                        )}
                        <div className={first && i > 0 && !newDay && !gap ? 'pt-2' : ''}>
                          <Bubble m={m} mine={mine} first={first} last={last} other={op} uid={uid}
                            replyMsg={m.reply_to ? msgs.find(x => x.id === m.reply_to) : undefined}
                            onReact={e => onReact(m, e)} onReply={() => { setReplyTo(m); inputRef.current?.focus(); }}
                            onUnsend={() => { setMsgs(p => p.map(x => x.id === m.id ? { ...x, deleted: true, body: '' } : x)); unsendMessage(m.id).catch(() => {}); }}
                            onImage={setLightbox} onRetry={() => doSend({ body: m.body, kind: m.kind, meta: m.meta }, m)}
                            activeId={activeId} setActiveId={setActiveId} />
                        </div>
                        {mine && lastMineRead?.id === m.id && (
                          <div className="flex justify-end pr-1 pt-0.5" title={`Đã xem lúc ${hhmm(m.read_at!)}`}><img src={avatarOf(op, other)} alt="Đã xem" className="w-3.5 h-3.5 rounded-full object-cover" /></div>
                        )}
                        {mine && lastMine?.id === m.id && lastMineRead?.id !== m.id && (
                          <div className="flex justify-end pr-1 pt-0.5 text-[10.5px] text-slate-500 items-center gap-1">
                            {lastMineRead && Date.parse(lastMineRead.created_at) >= t ? <CheckCheck size={12} /> : <Check size={12} />}Đã gửi
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {isTyping && (
                    <div className="flex items-end gap-2 pt-2">
                      <Avatar p={op} uid={other} size={28} />
                      <div className="px-4 py-3 rounded-[20px] bg-slate-800 text-slate-400 dp-typing"><i /><i /><i /></div>
                    </div>
                  )}
                </div>
              </div>
              {!atBottom && msgs.length > 0 && (
                <button onClick={() => { stickBottom.current = true; scrollToBottom(true); }} aria-label="Cuộn xuống tin mới nhất"
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-9 h-9 rounded-full bg-slate-800 border border-white/10 shadow-xl flex items-center justify-center text-green-400 dp-pop">
                  <ChevronDown size={18} />
                </button>
              )}
              </div>

              {error && error !== SETUP_HINT && <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2"><AlertCircle size={14} />{error}</div>}

              {/* Ô soạn tin */}
              {canChat ? (
                <div className="shrink-0 px-2 md:px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+10px)] border-t border-white/[0.04]">
                  {replyTo && (
                    <div className="mb-2 mx-1 flex items-start gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border-l-2 border-[var(--primary)]">
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-slate-200">Đang trả lời {replyTo.sender === uid ? 'chính bạn' : op?.username}</p>
                        <p className="text-[12px] text-slate-400 truncate">{replyTo.kind === 'image' ? '📷 Ảnh' : replyTo.kind === 'movie' ? `🎬 ${replyTo.meta?.name}` : replyTo.body}</p>
                      </div>
                      <button onClick={() => setReplyTo(null)} className="p-1 text-slate-500 hover:text-white"><X size={15} /></button>
                    </div>
                  )}
                  <div className="flex items-end gap-1">
                    <button onClick={() => fileRef.current?.click()} disabled={uploading} className="p-2.5 rounded-full text-green-400 hover:bg-white/5 shrink-0" title="Gửi ảnh">
                      {uploading ? <Loader2 size={21} className="animate-spin" /> : <ImageIcon size={21} />}
                    </button>
                    <button onClick={() => setMoviePick(true)} className="p-2.5 rounded-full text-green-400 hover:bg-white/5 shrink-0 hidden sm:block" title="Chia sẻ phim"><Film size={21} /></button>
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => onPickFile(e.target.files?.[0])} />
                    <div className="relative flex-1 min-w-0 flex items-end bg-white/[0.07] rounded-[22px] pl-4 pr-1">
                      <textarea ref={inputRef} value={text} rows={1} maxLength={4000}
                        onChange={e => { setText(e.target.value); typingRef.current?.ping(); const el = e.currentTarget; el.style.height = 'auto'; el.style.height = Math.min(140, el.scrollHeight) + 'px'; }}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
                        onPaste={e => { const f = (Array.from(e.clipboardData.files) as File[]).find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); onPickFile(f); } }}
                        placeholder="Aa" className="flex-1 bg-transparent resize-none py-2.5 text-[15px] text-white placeholder:text-slate-500 focus:outline-none max-h-[140px]" />
                      <button onClick={() => setEmoji(v => !v)} className="p-2 rounded-full text-green-400 hover:bg-white/5 shrink-0" title="Biểu tượng cảm xúc"><Smile size={20} /></button>
                      {emoji && (
                        <div className="absolute bottom-full right-0 mb-2 z-30 rounded-2xl bg-slate-900 border border-white/10 shadow-2xl p-1">
                          <EmojiPicker onPick={e => { setText(t => t + e); inputRef.current?.focus(); }} onClose={() => setEmoji(false)} />
                        </div>
                      )}
                    </div>
                    {text.trim() ? (
                      <button onClick={submit} className="p-2.5 rounded-full text-green-400 hover:bg-white/5 shrink-0" aria-label="Gửi"><Send size={21} /></button>
                    ) : (
                      <button onClick={() => doSend({ kind: 'sticker', body: '👍' })} className="p-1.5 rounded-full hover:bg-white/5 shrink-0 text-[26px] leading-none" aria-label="Thích">👍</button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="shrink-0 p-4 border-t border-white/[0.06] text-center pb-[calc(env(safe-area-inset-bottom)+16px)]">
                  <p className="text-sm text-slate-400 mb-3">
                    {rel === 'blocked' ? 'Bạn đã chặn người này.' : 'Bạn không thể trả lời cuộc trò chuyện này.'}
                  </p>
                  {rel !== 'blocked-by' && <div className="flex justify-center"><FriendButton uid={other} showMessage={false} /></div>}
                </div>
              )}
            </>
          )}
        </section>

        {/* ═══ CỘT PHẢI: thông tin cuộc trò chuyện ═══ */}
        {other && showInfo && (
          <aside className="fixed inset-0 z-40 md:static md:z-auto md:w-[320px] shrink-0 border-l border-white/[0.06] bg-slate-950 md:bg-transparent overflow-y-auto dp-scroll-thin">
            <div className="md:hidden h-14 flex items-center px-2 border-b border-white/[0.06]"><button onClick={() => setShowInfo(false)} className="p-2 text-green-400"><ArrowLeft size={22} /></button></div>
            <div className="flex flex-col items-center text-center px-5 pt-8 pb-5">
              <Avatar p={op} uid={other} size={88} online={online.has(other)} />
              <p className="mt-3 text-lg font-black text-white flex items-center gap-1.5">{op?.username}{otherIsAdmin && <VerifiedTick size={18} />}</p>
              {otherIsAdmin && <span className="dp-admin-badge-pill mt-1.5 mb-0.5">Admin web</span>}
              <p className="text-xs text-slate-500">{online.has(other) ? 'Đang hoạt động' : 'Ngoại tuyến'}</p>
              <div className="mt-4 flex gap-4">
                <Link to={`/u/${other}`} className="flex flex-col items-center gap-1 text-[11px] text-slate-300"><span className="w-10 h-10 rounded-full bg-white/[0.07] flex items-center justify-center"><UserRound size={18} /></span>Trang cá nhân</Link>
                <button onClick={() => setMoviePick(true)} disabled={!canChat} className="flex flex-col items-center gap-1 text-[11px] text-slate-300 disabled:opacity-40"><span className="w-10 h-10 rounded-full bg-white/[0.07] flex items-center justify-center"><Film size={18} /></span>Gửi phim</button>
                <button onClick={() => { stickBottom.current = false; scroller.current?.scrollTo({ top: 0, behavior: 'smooth' }); }} className="flex flex-col items-center gap-1 text-[11px] text-slate-300"><span className="w-10 h-10 rounded-full bg-white/[0.07] flex items-center justify-center"><RotateCw size={18} /></span>Tin cũ</button>
              </div>
              <div className="mt-5"><FriendButton uid={other} size="sm" showMessage={false} /></div>
            </div>
            {sharedMovies.length > 0 && (
              <div className="px-4 pb-4">
                <p className="text-[12px] font-black uppercase text-slate-500 mb-2">Phim đã chia sẻ</p>
                <div className="space-y-2">
                  {sharedMovies.map(m => (
                    <Link key={m.id} to={`/phim/${m.meta.slug}`} className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-white/[0.04]">
                      <img src={m.meta.poster} alt="" className="w-10 h-14 rounded-lg object-cover bg-slate-800" />
                      <span className="text-sm font-bold text-slate-200 line-clamp-2">{m.meta.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {sharedImages.length > 0 && (
              <div className="px-4 pb-6">
                <p className="text-[12px] font-black uppercase text-slate-500 mb-2">File phương tiện</p>
                <div className="grid grid-cols-3 gap-1">
                  {sharedImages.map(m => <button key={m.id} onClick={() => setLightbox(m.meta.url)} className="aspect-square rounded-lg overflow-hidden bg-slate-800"><img src={m.meta.url} alt="" loading="lazy" className="w-full h-full object-cover" /></button>)}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {moviePick && <MoviePicker onClose={() => setMoviePick(false)} onPick={m => {
        setMoviePick(false);
        doSend({ kind: 'movie', meta: { slug: m.slug, name: m.name, poster: movieApi.getImageUrl(m.poster_url || m.thumb_url), year: m.year ? String(m.year) : undefined, quality: m.quality } });
      }} />}
      {shareMovie && <ShareToFriends movie={shareMovie} onClose={() => { sp.delete('share'); sp.delete('name'); sp.delete('poster'); sp.delete('year'); setSp(sp, { replace: true }); }} />}
      {lightbox && (
        <div className="fixed inset-0 z-[10050] bg-black/95 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white" aria-label="Đóng"><X size={22} /></button>
          <img src={lightbox} alt="" className="max-w-full max-h-full object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}
