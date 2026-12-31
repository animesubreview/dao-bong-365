// ═══════════════════════════════════════════════════════════════════════════════
//  KẾT BẠN + NHẮN TIN RIÊNG (kiểu Messenger) — chạy trên các bảng trong supabase_social.sql
//  • Hồ sơ người dùng vẫn đọc từ firestore_docs (collection 'users') như phần còn lại của site
//  • Trạng thái "đang hoạt động" tận dụng ping presence sẵn có (collection 'presence')
//  • Realtime: postgres_changes (được lọc theo RLS) + broadcast cho "đang soạn tin..."
// ═══════════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { getCurrentUser, onAuthChange } from './auth';
import { whenPopupGateFree, isPopupGateFree } from './popupGate';

// ─── Kiểu dữ liệu ──────────────────────────────────────────────────────────────
export interface PublicProfile {
  uid: string;
  username: string;
  avatar: string;
  role?: 'user' | 'admin';
  vipTier?: 'UVIP' | 'SVIP' | 'SSVIP' | null;
  banner?: string;
  bannerTheme?: string;
  createdAt?: number;
  frame?: string;
  nameFx?: string;
  vipExpiry?: number | null;
}

export type FriendStatus = 'pending' | 'accepted' | 'blocked';
export interface Friendship {
  id: string;
  requester: string;
  addressee: string;
  status: FriendStatus;
  created_at: string;
  updated_at: string;
}
export type Relation = 'self' | 'none' | 'friends' | 'outgoing' | 'incoming' | 'blocked' | 'blocked-by';

export interface Conversation {
  id: string;
  user_a: string;
  user_b: string;
  last_message: string | null;
  last_sender: string | null;
  last_kind: string | null;
  last_at: string;
  created_at: string;
}

export type MessageKind = 'text' | 'image' | 'movie' | 'sticker';
export interface DMessage {
  id: string;
  conversation_id: string;
  sender: string;
  recipient: string;
  body: string;
  kind: MessageKind;
  meta: Record<string, any>;
  reactions: Record<string, string[]>;
  reply_to: string | null;
  read_at: string | null;
  deleted: boolean;
  created_at: string;
  _pending?: boolean; // tin đang gửi (hiển thị lạc quan)
  _failed?: boolean;
}

export const SETUP_HINT = 'Chưa cài đặt tính năng nhắn tin: chạy file supabase_social.sql trong Supabase → SQL Editor.';
const isMissingTable = (e: any) => !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message || ''));
function fail(e: any): never {
  if (isMissingTable(e)) throw new Error(SETUP_HINT);
  if (/DP_RATE_LIMIT/.test(e?.message || '')) throw new Error('Bạn gửi tin quá nhanh, đợi một chút rồi thử lại');
  throw new Error(e?.message || 'Có lỗi xảy ra, thử lại sau');
}

/** RLS từ chối gửi tin: đã chặn nhau — hoặc web chưa chạy bản supabase_social.sql mới (vẫn đòi kết bạn) */
export const DM_DENIED = 'Không gửi được tin nhắn: một trong hai người đã chặn người kia. (Nếu chưa ai chặn: quản trị viên cần chạy lại file supabase_social.sql)';
export const isAdminProfile = (p?: { role?: string } | null) => p?.role === 'admin';

export const me = () => getCurrentUser()?.uid || null;
export const convIdOf = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);
export const otherOf = (c: { user_a: string; user_b: string }, uid: string) => (c.user_a === uid ? c.user_b : c.user_a);

// ─── Hồ sơ công khai (có cache) ─────────────────────────────────────────────────
const profileCache = new Map<string, PublicProfile>();
const PROFILE_COLS = 'doc_id, username:data->>username, avatar:data->>avatar, role:data->>role, vipTier:data->>vipTier, banner:data->>banner, bannerTheme:data->>bannerTheme, createdAt:data->>createdAt, frame:data->>frame, nameFx:data->>nameFx, vipExpiry:data->vipExpiry';
const toProfile = (r: any): PublicProfile => ({
  uid: r.doc_id,
  username: r.username || 'Người dùng',
  avatar: r.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(r.doc_id)}`,
  role: r.role === 'admin' ? 'admin' : 'user',
  vipTier: (['UVIP', 'SVIP', 'SSVIP'].includes(r.vipTier) ? r.vipTier : null) as PublicProfile['vipTier'],
  banner: r.banner || undefined,
  bannerTheme: r.bannerTheme || undefined,
  createdAt: r.createdAt ? Number(r.createdAt) : undefined,
  frame: r.frame || undefined,
  nameFx: r.nameFx || undefined,
  vipExpiry: r.vipExpiry != null && r.vipExpiry !== '' ? Number(r.vipExpiry) : null,
});

export async function getProfiles(uids: string[]): Promise<Record<string, PublicProfile>> {
  const out: Record<string, PublicProfile> = {};
  const need = [...new Set(uids.filter(Boolean))].filter(u => { const c = profileCache.get(u); if (c) out[u] = c; return !c; });
  if (need.length) {
    for (let i = 0; i < need.length; i += 80) {
      const chunk = need.slice(i, i + 80);
      const { data } = await supabase.from('firestore_docs').select(PROFILE_COLS).eq('collection_path', 'users').in('doc_id', chunk);
      for (const r of (Array.isArray(data) ? data : []) as any[]) { const p = toProfile(r); profileCache.set(p.uid, p); out[p.uid] = p; }
    }
  }
  return out;
}
export async function getProfile(uid: string): Promise<PublicProfile | null> {
  return (await getProfiles([uid]))[uid] || null;
}

export async function searchUsers(q: string, limit = 20): Promise<PublicProfile[]> {
  const term = q.trim().replace(/[%_,()]/g, '');
  if (term.length < 2) return [];
  const { data, error } = await supabase.from('firestore_docs').select(PROFILE_COLS)
    .eq('collection_path', 'users').ilike('data->>username', `%${term}%`).limit(limit);
  if (error) return [];
  const list = (Array.isArray(data) ? data : []).map(toProfile);
  list.forEach(p => profileCache.set(p.uid, p));
  return list.filter(p => p.uid !== me());
}

// ─── Trạng thái online (dựa trên presence ping sẵn có) ──────────────────────────
export async function getOnline(uids: string[]): Promise<Set<string>> {
  const set = new Set<string>();
  if (!uids.length) return set;
  const { data } = await supabase.from('firestore_docs').select('uid:data->>uid, lastSeen:data->>lastSeen')
    .eq('collection_path', 'presence').in('data->>uid', uids.slice(0, 200));
  const cutoff = Date.now() - 3.5 * 60_000;
  for (const r of (Array.isArray(data) ? data : []) as any[]) {
    const t = Number(r.lastSeen) || Date.parse(r.lastSeen) || 0;
    if (r.uid && t > cutoff) set.add(r.uid);
  }
  return set;
}

// ─── Bạn bè ──────────────────────────────────────────────────────────────────
export async function listFriendships(): Promise<Friendship[]> {
  const uid = me(); if (!uid) return [];
  const { data, error } = await supabase.from('friendships').select('*')
    .or(`requester.eq.${uid},addressee.eq.${uid}`).order('updated_at', { ascending: false }).limit(1000);
  if (error) fail(error);
  return (Array.isArray(data) ? data : []) as Friendship[];
}

export function relationOf(uid: string, list: Friendship[]): { rel: Relation; row?: Friendship } {
  const mine = me();
  if (!mine) return { rel: 'none' };
  if (uid === mine) return { rel: 'self' };
  const row = list.find(f => (f.requester === uid && f.addressee === mine) || (f.addressee === uid && f.requester === mine));
  if (!row) return { rel: 'none' };
  if (row.status === 'accepted') return { rel: 'friends', row };
  if (row.status === 'blocked') return { rel: row.requester === mine ? 'blocked' : 'blocked-by', row };
  return { rel: row.requester === mine ? 'outgoing' : 'incoming', row };
}

export async function sendFriendRequest(uid: string) {
  const mine = me(); if (!mine) throw new Error('Bạn cần đăng nhập');
  // Người kia đã gửi lời mời cho mình → chấp nhận luôn
  const { data: existing } = await supabase.from('friendships').select('*')
    .or(`and(requester.eq.${uid},addressee.eq.${mine}),and(requester.eq.${mine},addressee.eq.${uid})`).maybeSingle();
  if (existing) {
    if (existing.status === 'pending' && existing.addressee === mine) return acceptFriend(existing.id);
    return;
  }
  const { error } = await supabase.from('friendships').insert({ requester: mine, addressee: uid, status: 'pending' });
  if (error) fail(error);
  socialStore.refresh();
}

export async function acceptFriend(id: string) {
  const { error } = await supabase.from('friendships').update({ status: 'accepted', updated_at: new Date().toISOString() }).eq('id', id);
  if (error) fail(error);
  socialStore.refresh();
}

/** Từ chối / hủy lời mời / hủy kết bạn / bỏ chặn */
export async function removeFriendship(id: string) {
  const { error } = await supabase.from('friendships').delete().eq('id', id);
  if (error) fail(error);
  socialStore.refresh();
}

export async function blockUser(uid: string) {
  const mine = me(); if (!mine) throw new Error('Bạn cần đăng nhập');
  await supabase.from('friendships').delete()
    .or(`and(requester.eq.${uid},addressee.eq.${mine}),and(requester.eq.${mine},addressee.eq.${uid})`);
  const { error } = await supabase.from('friendships').insert({ requester: mine, addressee: uid, status: 'blocked' });
  if (error) fail(error);
  socialStore.refresh();
}

// ─── Cuộc trò chuyện & tin nhắn ─────────────────────────────────────────────────
export async function listConversations(): Promise<Conversation[]> {
  const uid = me(); if (!uid) return [];
  const { data, error } = await supabase.from('dm_conversations').select('*')
    .or(`user_a.eq.${uid},user_b.eq.${uid}`).order('last_at', { ascending: false }).limit(100);
  if (error) fail(error);
  return (Array.isArray(data) ? data : []) as Conversation[];
}

/** Số tin chưa đọc theo từng cuộc trò chuyện */
export async function unreadByConversation(): Promise<Record<string, number>> {
  const uid = me(); if (!uid) return {};
  const { data } = await supabase.from('dm_messages').select('conversation_id')
    .eq('recipient', uid).is('read_at', null).eq('deleted', false).limit(1000);
  const out: Record<string, number> = {};
  for (const r of (Array.isArray(data) ? data : []) as any[]) out[r.conversation_id] = (out[r.conversation_id] || 0) + 1;
  return out;
}

export async function ensureConversation(other: string): Promise<string> {
  const mine = me(); if (!mine) throw new Error('Bạn cần đăng nhập');
  const id = convIdOf(mine, other);
  const { data } = await supabase.from('dm_conversations').select('id').eq('id', id).maybeSingle();
  if (data) return id;
  const [a, b] = mine < other ? [mine, other] : [other, mine];
  const { error } = await supabase.from('dm_conversations').insert({ id, user_a: a, user_b: b });
  if (error && error.code !== '23505') {
    if (/row-level security/i.test(error.message)) throw new Error(DM_DENIED);
    fail(error);
  }
  return id;
}

export async function loadMessages(convId: string, before?: string, limit = 40): Promise<DMessage[]> {
  let q = supabase.from('dm_messages').select('*').eq('conversation_id', convId).order('created_at', { ascending: false }).limit(limit);
  if (before) q = q.lt('created_at', before);
  const { data, error } = await q;
  if (error) fail(error);
  return ((Array.isArray(data) ? data : []) as DMessage[]).reverse();
}

export async function sendMessage(other: string, msg: { body?: string; kind?: MessageKind; meta?: Record<string, any>; reply_to?: string | null }): Promise<DMessage> {
  const mine = me(); if (!mine) throw new Error('Bạn cần đăng nhập');
  const conversation_id = await ensureConversation(other);
  const { data, error } = await supabase.from('dm_messages').insert({
    conversation_id, sender: mine, recipient: other,
    body: (msg.body || '').slice(0, 4000), kind: msg.kind || 'text', meta: msg.meta || {}, reply_to: msg.reply_to || null,
  }).select('*').single();
  if (error) {
    if (/row-level security/i.test(error.message)) throw new Error(DM_DENIED);
    fail(error);
  }
  return data as DMessage;
}

export async function markRead(convId: string) {
  const { error } = await supabase.rpc('dm_mark_read', { conv: convId });
  if (!error) socialStore.refreshUnread();
}
export async function toggleReaction(msgId: string, emoji: string) {
  const { data, error } = await supabase.rpc('dm_toggle_reaction', { msg: msgId, emoji });
  if (error) fail(error);
  return (data || {}) as Record<string, string[]>;
}
export async function unsendMessage(msgId: string) {
  const { error } = await supabase.rpc('dm_unsend', { msg: msgId });
  if (error) fail(error);
}

/** Nén ảnh phía trình duyệt (tối đa 1600px, JPEG 85%) rồi tải lên bucket media/dm/<uid>/ */
export async function uploadDmImage(file: File): Promise<{ url: string; w: number; h: number }> {
  const mine = me(); if (!mine) throw new Error('Bạn cần đăng nhập');
  if (!file.type.startsWith('image/')) throw new Error('Chỉ gửi được file ảnh');
  const bmp = await createImageBitmap(file).catch(() => null);
  let blob: Blob = file; let w = 0, h = 0;
  if (bmp) {
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    w = Math.round(bmp.width * k); h = Math.round(bmp.height * k);
    if (file.type !== 'image/gif') {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
      blob = await new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Không xử lý được ảnh'))), 'image/jpeg', 0.85));
    }
  }
  if (blob.size > 5 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa 5MB)');
  const ext = blob.type === 'image/gif' ? 'gif' : 'jpg';
  const path = `dm/${mine}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '31536000' });
  if (error) throw new Error('Tải ảnh lên thất bại: ' + error.message);
  return { url: supabase.storage.from('media').getPublicUrl(path).data.publicUrl, w, h };
}

// ─── Realtime ──────────────────────────────────────────────────────────────────
export function subscribeConversation(convId: string, on: (type: 'INSERT' | 'UPDATE', m: DMessage) => void) {
  const ch = supabase.channel(`dm-conv:${convId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `conversation_id=eq.${convId}` }, p => on('INSERT', p.new as DMessage))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'dm_messages', filter: `conversation_id=eq.${convId}` }, p => on('UPDATE', p.new as DMessage))
    .subscribe();
  return () => { supabase.removeChannel(ch); };
}

/** Kênh "đang soạn tin..." (broadcast, không ghi DB) */
export function typingChannel(convId: string, onTyping: (uid: string) => void) {
  const ch = supabase.channel(`dm-typing:${convId}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'typing' }, ({ payload }) => payload?.uid && onTyping(payload.uid))
    .subscribe();
  let last = 0;
  return {
    ping() {
      const now = Date.now(); if (now - last < 2000) return; last = now;
      ch.send({ type: 'broadcast', event: 'typing', payload: { uid: me() } }).catch(() => {});
    },
    close() { supabase.removeChannel(ch); },
  };
}

// ─── Kho trạng thái chung: số tin chưa đọc, lời mời kết bạn, danh sách bạn ──────
type Listener = () => void;
export interface IncomingToast {
  id: string; kind: 'message' | 'friend'; uid: string; text: string; convId?: string;
  admin?: boolean;   // người gửi là admin web → tích xanh, không tự tắt
  count?: number;    // số tin chưa đọc của cuộc trò chuyện (thông báo lúc vào web)
  entry?: boolean;   // thông báo lúc vào web (tin chưa đọc từ trước)
}
const msgPreview = (m: Pick<DMessage, 'kind' | 'body' | 'meta'>) =>
  m.kind === 'image' ? '📷 Đã gửi một ảnh' : m.kind === 'movie' ? `🎬 Đã chia sẻ phim ${m.meta?.name || ''}` : m.body;
const SEEN_KEY = 'dp_dm_float_seen';
function seenIds(): string[] { try { const a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } }
function markSeen(ids: string[]) { try { localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...seenIds(), ...ids])].slice(-300))); } catch { /* */ } }
const NO_FLOAT_PATHS = /^\/(tin-nhan|admin|auth|xem|watch|player-studio)(\/|$)/;

class SocialStore {
  uid: string | null = null;
  ready = false;
  available = true; // false = chưa chạy supabase_social.sql
  friendships: Friendship[] = [];
  unread = 0;
  toasts: IncomingToast[] = [];
  activeConv: string | null = null; // cuộc trò chuyện đang mở → không bật thông báo
  private ls = new Set<Listener>();
  private chan: ReturnType<typeof supabase.channel> | null = null;
  private version = 0;

  subscribe = (l: Listener) => { this.ls.add(l); return () => { this.ls.delete(l); }; };
  private emit() { this.version++; this.ls.forEach(l => l()); }
  getVersion = () => this.version;

  get incoming() { return this.friendships.filter(f => f.status === 'pending' && f.addressee === this.uid); }
  get friendIds() { return this.friendships.filter(f => f.status === 'accepted').map(f => (f.requester === this.uid ? f.addressee : f.requester)); }

  start() {
    onAuthChange(u => {
      const uid = u?.uid || null;
      if (uid === this.uid) return;
      this.stop();
      this.uid = uid;
      this.friendships = []; this.unread = 0; this.ready = false;
      this.emit();
      if (uid) { this.refresh().then(() => this.floatUnreadOnEntry(uid)); this.listen(uid); }
    });
  }

  stop() { if (this.chan) { supabase.removeChannel(this.chan); this.chan = null; } }

  async refresh() {
    if (!this.uid) return;
    try {
      this.friendships = await listFriendships();
      this.available = true;
    } catch (e: any) {
      if (e?.message === SETUP_HINT) this.available = false;
    }
    this.ready = true;
    await this.refreshUnread();
    this.emit();
  }

  async refreshUnread() {
    if (!this.uid || !this.available) return;
    const { count } = await supabase.from('dm_messages').select('id', { count: 'exact', head: true })
      .eq('recipient', this.uid).is('read_at', null).eq('deleted', false);
    this.unread = count || 0;
    this.emit();
  }

  private listen(uid: string) {
    this.chan = supabase.channel(`inbox:${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `recipient=eq.${uid}` }, p => {
        const m = p.new as DMessage;
        window.dispatchEvent(new CustomEvent('dp-dm', { detail: m }));
        if (this.activeConv === m.conversation_id && document.visibilityState === 'visible') return;
        this.unread++;
        markSeen([m.id]);
        getProfile(m.sender).then(p => {
          this.pushToast({ id: m.id, kind: 'message', uid: m.sender, text: msgPreview(m), convId: m.conversation_id, admin: isAdminProfile(p) });
        }).catch(() => this.pushToast({ id: m.id, kind: 'message', uid: m.sender, text: msgPreview(m), convId: m.conversation_id }));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships', filter: `addressee=eq.${uid}` }, p => {
        const row = p.new as Friendship;
        if (p.eventType === 'INSERT' && row?.status === 'pending') this.pushToast({ id: row.id, kind: 'friend', uid: row.requester, text: 'đã gửi cho bạn lời mời kết bạn' });
        this.refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships', filter: `requester=eq.${uid}` }, p => {
        const row = p.new as Friendship;
        if (p.eventType === 'UPDATE' && row?.status === 'accepted') this.pushToast({ id: row.id + 'a', kind: 'friend', uid: row.addressee, text: 'đã chấp nhận lời mời kết bạn' });
        this.refresh();
      })
      .subscribe();
  }

  /** Vừa vào web: tin chưa đọc từ trước hiện thành thông báo nổi (mỗi tin chỉ nổi 1 lần, tối đa 3 cuộc trò chuyện).
   *  Tin của admin web luôn xếp trước và giữ nguyên tới khi người xem bấm đóng / mở. */
  async floatUnreadOnEntry(uid: string) {
    if (!this.available || this.uid !== uid) return;
    try {
      const { data } = await supabase.from('dm_messages').select('id, conversation_id, sender, body, kind, meta, created_at')
        .eq('recipient', uid).is('read_at', null).eq('deleted', false).order('created_at', { ascending: false }).limit(60);
      const rows = (Array.isArray(data) ? data : []) as DMessage[];
      if (!rows.length) return;
      const seen = new Set(seenIds());
      const byConv = new Map<string, { m: DMessage; n: number; fresh: boolean }>();
      for (const m of rows) {
        const g = byConv.get(m.conversation_id);
        if (g) { g.n++; if (!seen.has(m.id)) g.fresh = true; } else byConv.set(m.conversation_id, { m, n: 1, fresh: !seen.has(m.id) });
      }
      const groups = [...byConv.values()].filter(g => g.fresh);
      if (!groups.length) return;
      const profs = await getProfiles(groups.map(g => g.m.sender));
      groups.sort((a, b) => (+isAdminProfile(profs[b.m.sender]) - +isAdminProfile(profs[a.m.sender])) || Date.parse(b.m.created_at) - Date.parse(a.m.created_at));
      const pick = groups.slice(0, 3);
      // Đợi các popup sự kiện (Năm Mới, quà VIP…) đóng xong rồi mới hiện; không hiện ở trang chat / xem phim / admin
      for (let i = 0; i < 40; i++) { // popup khác có thể giữ chỗ ngay sau khi popup trước đóng → đợi tới khi thật sự trống
        await new Promise<void>(res => { whenPopupGateFree(() => res()); });
        await new Promise(r => setTimeout(r, 1200));
        if (isPopupGateFree()) break;
      }
      if (this.uid !== uid || NO_FLOAT_PATHS.test(location.pathname)) return;
      markSeen(rows.map(m => m.id));
      for (const g of pick) {
        this.pushToast({ id: 'entry-' + g.m.id, kind: 'message', uid: g.m.sender, text: msgPreview(g.m), convId: g.m.conversation_id, admin: isAdminProfile(profs[g.m.sender]), count: g.n, entry: true });
      }
    } catch { /* bỏ qua: không ảnh hưởng web */ }
  }

  pushToast(t: IncomingToast) {
    this.toasts = [...this.toasts.filter(x => x.id !== t.id), t].slice(-4);
    this.emit();
    if (!t.admin) setTimeout(() => this.dismiss(t.id), t.entry ? 15000 : 7000);
  }
  dismissConv(convId: string) {
    const n = this.toasts.filter(t => t.convId !== convId);
    if (n.length !== this.toasts.length) { this.toasts = n; this.emit(); }
  }
  dismiss(id: string) {
    const n = this.toasts.filter(t => t.id !== id);
    if (n.length !== this.toasts.length) { this.toasts = n; this.emit(); }
  }
}

export const socialStore = new SocialStore();

/** Hook React: re-render khi kho thay đổi */
export function useSocial() {
  const [, setV] = useState(0);
  useEffect(() => socialStore.subscribe(() => setV(v => v + 1)), []);
  return socialStore;
}

/** Hook: hồ sơ của nhiều uid (có cache) */
export function useProfiles(uids: string[]) {
  const key = [...new Set(uids)].sort().join(',');
  const [map, setMap] = useState<Record<string, PublicProfile>>({});
  useEffect(() => {
    let alive = true;
    if (!key) return;
    getProfiles(key.split(',')).then(m => alive && setMap(prev => ({ ...prev, ...m })));
    return () => { alive = false; };
  }, [key]);
  return map;
}

/** Hook: tập uid đang online, làm mới mỗi 60 giây */
export function useOnline(uids: string[]) {
  const key = [...new Set(uids)].sort().join(',');
  const [set, setSet] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!key) { setSet(new Set()); return; }
    let alive = true;
    const run = () => getOnline(key.split(',')).then(s => alive && setSet(s)).catch(() => {});
    run();
    const t = setInterval(run, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, [key]);
  return set;
}

export function timeAgo(iso: string | number): string {
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} ngày`;
  const d = new Date(t);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}
