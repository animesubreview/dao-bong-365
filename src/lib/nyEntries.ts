/* ════════════════════════════════════════════════════════════════════
   Sự kiện Năm Mới 2027 — danh sách người tham gia & người trúng thưởng.
   Mỗi tài khoản 1 dòng: ny2027_entries/{uid}.
   Không dùng realtime (tiết kiệm quota Supabase): đọc 1 lần, sau giao thừa
   tự kiểm tra lại mỗi 2 phút khi tab đang mở để báo trúng thưởng.
   ════════════════════════════════════════════════════════════════════ */
import { useEffect, useState, useCallback } from 'react';
import { doc, getDoc } from './firestore-compat';
import { supabase } from './supabase';
import { db } from './firebase';
import { setDoc, updateDoc, deleteDoc } from './firestoreGuard';
import { getCurrentUser, onAuthChange, getUserProfile, type User } from './auth';
import { NY_TARGET } from './newYearEvent';

export const NY_ENTRIES = 'ny2027_entries';

export interface NyEntry {
  uid: string;
  name: string;
  avatar?: string;
  joinedAt: number;
  prize?: string;      // tên giải admin trao, vd "Thẻ cào 100K"
  wonAt?: number;
  seenWin?: boolean;   // người trúng đã xem thông báo
}

/* ─── Người dùng đang đăng nhập ─── */
export function useAuthUser(): { user: User | null; ready: boolean } {
  const [user, setUser] = useState<User | null>(() => getCurrentUser());
  const [ready, setReady] = useState(() => !!getCurrentUser());
  useEffect(() => onAuthChange(u => { setUser(u); setReady(true); }), []);
  return { user, ready };
}

/* ─── Dòng tham gia của chính mình (dùng chung cho popup, chuông, trang Thông báo) ─── */
type Store = { uid: string | null; entry: NyEntry | null; loaded: boolean };
let store: Store = { uid: null, entry: null, loaded: false };
const subs = new Set<() => void>();
let inflight: Promise<void> | null = null;
const emit = () => subs.forEach(f => f());

async function loadMine(uid: string, force = false) {
  if (!force && store.uid === uid && store.loaded) return;
  if (inflight && store.uid === uid && !force) return inflight;
  store = { uid, entry: store.uid === uid ? store.entry : null, loaded: store.uid === uid && store.loaded };
  inflight = (async () => {
    try {
      const snap = await getDoc(doc(db, NY_ENTRIES, uid));
      if (store.uid !== uid) return;
      store = { uid, entry: snap.exists() ? (snap.data() as NyEntry) : null, loaded: true };
    } catch {
      if (store.uid === uid) store = { ...store, loaded: true };
    } finally { inflight = null; emit(); }
  })();
  return inflight;
}

export function useMyNyEntry() {
  const { user, ready } = useAuthUser();
  const [, force] = useState(0);
  const uid = user?.uid || null;

  useEffect(() => {
    const f = () => force(x => x + 1);
    subs.add(f);
    return () => { subs.delete(f); };
  }, []);

  useEffect(() => {
    if (!uid) { store = { uid: null, entry: null, loaded: true }; emit(); return; }
    loadMine(uid);
    // Sau giao thừa: kiểm tra định kỳ để biết có trúng thưởng không
    const tick = () => { if (Date.now() >= NY_TARGET && document.visibilityState === 'visible') loadMine(uid, true); };
    const t = setInterval(tick, 120_000);
    const vis = () => tick();
    document.addEventListener('visibilitychange', vis);
    // Đúng lúc giao thừa: tải lại 1 lần (sau 20s cho admin kịp công bố)
    const wait = NY_TARGET - Date.now();
    const atMidnight = wait > 0 && wait < 2_147_000_000 ? setTimeout(() => loadMine(uid, true), wait + 20_000) : undefined;
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); if (atMidnight) clearTimeout(atMidnight); };
  }, [uid]);

  const mine = store.uid === uid ? store : { uid, entry: null, loaded: false };
  return { user, ready, entry: mine.entry, loaded: ready && (mine.loaded || !uid), refresh: useCallback(() => uid ? loadMine(uid, true) : Promise.resolve(), [uid]) };
}

/** Tham gia sự kiện (cần đăng nhập). Đã tham gia thì trả về dòng cũ, không ghi đè giải. */
export async function joinNyEvent(): Promise<NyEntry> {
  const u = getCurrentUser();
  if (!u) throw new Error('NEED_LOGIN');
  if (Date.now() >= NY_TARGET) throw new Error('CLOSED');
  const ref = doc(db, NY_ENTRIES, u.uid);
  const old = await getDoc(ref);
  if (old.exists()) {
    const e = old.data() as NyEntry;
    store = { uid: u.uid, entry: e, loaded: true }; emit();
    return e;
  }
  const p = await getUserProfile(u.uid);
  if (p?.isBanned) throw new Error('BANNED');
  const entry: NyEntry = {
    uid: u.uid,
    name: (p?.username || u.displayName || 'Thành viên').slice(0, 40),
    joinedAt: Date.now(),
  };
  if (p?.avatar) entry.avatar = p.avatar;
  await setDoc(ref, entry);
  store = { uid: u.uid, entry, loaded: true }; emit();
  return entry;
}

/** Người trúng đã xem thông báo */
export async function markNyWinSeen() {
  const u = getCurrentUser(); if (!u || !store.entry?.prize || store.entry.seenWin) return;
  store = { ...store, entry: { ...store.entry, seenWin: true } }; emit();
  try { await updateDoc(doc(db, NY_ENTRIES, u.uid), { seenWin: true }); } catch { /* bỏ qua */ }
}

/* ─── Admin ─── */
/** Tải TẤT CẢ người tham gia (Supabase trả tối đa 1000 dòng/lần → tải theo trang) */
export async function listNyEntries(): Promise<NyEntry[]> {
  const out: NyEntry[] = [];
  const PAGE = 1000;
  for (let from = 0; from < 200_000; from += PAGE) {
    const { data, error } = await supabase.from('firestore_docs').select('data')
      .eq('collection_path', NY_ENTRIES).order('doc_id', { ascending: true }).range(from, from + PAGE - 1);
    if (error) throw error;
    (data || []).forEach((r: any) => { if (r?.data?.uid) out.push(r.data as NyEntry); });
    if (!data || data.length < PAGE) break;
  }
  return out.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
}

export async function setNyWinner(uid: string, prize: string | null) {
  if (prize) await updateDoc(doc(db, NY_ENTRIES, uid), { prize, wonAt: Date.now(), seenWin: false });
  else await updateDoc(doc(db, NY_ENTRIES, uid), { prize: '', wonAt: 0, seenWin: false });
}

export async function removeNyEntry(uid: string) {
  await deleteDoc(doc(db, NY_ENTRIES, uid));
}
