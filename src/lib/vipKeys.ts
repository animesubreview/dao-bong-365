// ─── VIP Key System ────────────────────────────────────────────────────────
// Admin tạo key (auto random hoặc gõ tay) → gán gói VIP (UVIP/SVIP/SSVIP) +
// thời hạn tùy chỉnh theo phút/giờ/ngày + số lần sử dụng (1 lần hoặc theo số
// lượng). User nhập key ở trang Mua VIP để cộng dồn thời hạn VIP vào tài khoản.

import { doc, getDoc, collection, query, orderBy, runTransaction, arrayUnion } from './firestore-compat';
import { callRpc } from './rpc';
import { db } from './firebase';
import { setDoc, deleteDoc, updateDoc, onSnapshot } from './firestoreGuard';
import { VipTier } from './vip';

const COL = 'vip_keys';

export interface VipKey {
  code: string;              // mã key - cũng là doc id (đã uppercase)
  tier: VipTier;              // gói VIP key này cấp
  durationMinutes: number;    // thời hạn VIP cấp, tính theo phút
  maxUses: number;            // 1 = dùng 1 lần, >1 = theo số lượng
  usedCount: number;
  redeemedBy: string[];       // uid đã đổi (chặn 1 người đổi 1 key nhiều lần)
  active: boolean;
  note?: string;
  createdAt: number;
}

export type DurationUnit = 'minute' | 'hour' | 'day';

export function toMinutes(value: number, unit: DurationUnit): number {
  if (unit === 'minute') return value;
  if (unit === 'hour') return value * 60;
  return value * 60 * 24; // day
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 1440) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
  }
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  return h > 0 ? `${d} ngày ${h} giờ` : `${d} ngày`;
}

/** Sinh mã key ngẫu nhiên dạng DAOPHIM-XXXX-XXXX */
export function generateKeyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm (0,O,1,I)
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `DAOPHIM-${seg()}-${seg()}`;
}

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/** Admin tạo key mới (auto hoặc thủ công) */
export async function createVipKey(params: {
  code: string;
  tier: VipTier;
  durationMinutes: number;
  maxUses: number;
  note?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const code = normalizeCode(params.code);
  if (!code) return { ok: false, error: 'Mã key không được để trống!' };
  if (params.durationMinutes <= 0) return { ok: false, error: 'Thời hạn phải lớn hơn 0!' };
  if (params.maxUses <= 0) return { ok: false, error: 'Số lần sử dụng phải lớn hơn 0!' };

  try {
    const ref = doc(db, COL, code);
    const existing = await getDoc(ref);
    if (existing.exists()) return { ok: false, error: 'Mã key này đã tồn tại, vui lòng chọn mã khác!' };

    const key: VipKey = {
      code,
      tier: params.tier,
      durationMinutes: params.durationMinutes,
      maxUses: params.maxUses,
      usedCount: 0,
      redeemedBy: [],
      active: true,
      note: params.note || '',
      createdAt: Date.now(),
    };
    await setDoc(ref, key);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: 'Lỗi hệ thống: ' + (err.message || '') };
  }
}

/** Admin tạo nhiều key cùng lúc (mã auto ngẫu nhiên, mỗi key 1 mã riêng biệt) */
export async function createVipKeysBulk(params: {
  count: number;
  tier: VipTier;
  durationMinutes: number;
  maxUses: number;
  note?: string;
}): Promise<{ ok: boolean; codes: string[]; error?: string }> {
  const count = Math.max(1, Math.min(200, Math.floor(params.count) || 1));
  if (params.durationMinutes <= 0) return { ok: false, codes: [], error: 'Thời hạn phải lớn hơn 0!' };
  if (params.maxUses <= 0) return { ok: false, codes: [], error: 'Số lần sử dụng phải lớn hơn 0!' };

  const codes: string[] = [];
  try {
    for (let i = 0; i < count; i++) {
      let code = generateKeyCode();
      let attempts = 0;
      // Đảm bảo mã không trùng (rất hiếm khi trùng nhưng vẫn kiểm tra cho chắc)
      while (attempts < 5) {
        const existing = await getDoc(doc(db, COL, code));
        if (!existing.exists()) break;
        code = generateKeyCode();
        attempts++;
      }

      const key: VipKey = {
        code,
        tier: params.tier,
        durationMinutes: params.durationMinutes,
        maxUses: params.maxUses,
        usedCount: 0,
        redeemedBy: [],
        active: true,
        note: params.note || '',
        createdAt: Date.now(),
      };
      await setDoc(doc(db, COL, code), key);
      codes.push(code);
    }
    return { ok: true, codes };
  } catch (err: any) {
    return { ok: false, codes, error: 'Lỗi hệ thống: ' + (err.message || '') };
  }
}

/** Admin bật/tắt key (khóa key mà không cần xóa) */
export async function setVipKeyActive(code: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, COL, normalizeCode(code)), { active });
}

/** Admin xóa key */
export async function deleteVipKey(code: string): Promise<void> {
  await deleteDoc(doc(db, COL, normalizeCode(code)));
}

/** Subscribe realtime danh sách key - dùng trong Admin */
export function subscribeVipKeys(cb: (items: VipKey[]) => void): () => void {
  const q = query(collection(db, COL), orderBy('createdAt', 'desc'));
  return onSnapshot(q, snap => {
    cb(snap.docs.map(d => d.data() as VipKey));
  }, () => cb([]));
}

/**
 * User nhập key để đổi VIP.
 * Dùng transaction để đảm bảo key không bị "vượt" số lần dùng khi nhiều
 * người đổi cùng lúc, và 1 người không đổi trùng 1 key nhiều lần.
 */
export async function redeemVipKey(
  uid: string,
  rawCode: string
): Promise<{ ok: boolean; error?: string; tier?: VipTier; minutesAdded?: number; newExpiry?: number }> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: 'Vui lòng nhập mã key!' };
  if (!uid) return { ok: false, error: 'Bạn cần đăng nhập để nhập key!' };

  // Cách an toàn: đổi mã trên máy chủ (người dùng không còn đọc được danh sách mã VIP)
  try {
    const r = await callRpc<{ tier: VipTier; minutesAdded: number; newExpiry: number }>('dp_redeem_vip_key', { p_code: code });
    if (!r.missing) {
      if (!r.error && r.data) return { ok: true, tier: r.data.tier, minutesAdded: Number(r.data.minutesAdded), newExpiry: Number(r.data.newExpiry) };
      const m = r.error?.message || '';
      const map: [string, string][] = [
        ['KEY_NOT_FOUND', 'Mã key không tồn tại!'],
        ['KEY_INACTIVE', 'Mã key này đã bị khóa hoặc ngừng hoạt động!'],
        ['KEY_USED_UP', 'Mã key này đã được sử dụng hết lượt!'],
        ['KEY_ALREADY_USED', 'Bạn đã sử dụng mã key này rồi!'],
        ['ALREADY_REDEEMED_ONE', 'Tài khoản của bạn đã nhập key VIP rồi, mỗi tài khoản chỉ được nhập 1 lần!'],
        ['NOT_LOGGED_IN', 'Bạn cần đăng nhập để nhập key!'],
        ['USER_NOT_FOUND', 'Không tìm thấy tài khoản!'],
        ['BANNED', 'Tài khoản đã bị khóa!'],
        ['EMPTY_CODE', 'Vui lòng nhập mã key!'],
      ];
      const hit = map.find(([k]) => m.includes(k));
      return { ok: false, error: hit ? hit[1] : (m || 'Lỗi khi đổi key!') };
    }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Lỗi khi đổi key!' };
  }

  // Chưa chạy supabase_security.sql → cách cũ
  const keyRef = doc(db, COL, code);
  const userRef = doc(db, 'users', uid);

  try {
    const result = await runTransaction(db, async (tx) => {
      const keySnap = await tx.get(keyRef);
      if (!keySnap.exists()) throw new Error('Mã key không tồn tại!');
      const key = keySnap.data() as VipKey;

      if (!key.active) throw new Error('Mã key này đã bị khóa hoặc ngừng hoạt động!');
      if (key.usedCount >= key.maxUses) throw new Error('Mã key này đã được sử dụng hết lượt!');
      if ((key.redeemedBy || []).includes(uid)) throw new Error('Bạn đã sử dụng mã key này rồi!');

      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Không tìm thấy tài khoản!');
      const user = userSnap.data();

      // Mỗi tài khoản chỉ được nhập 1 key VIP duy nhất (dù admin tạo bao nhiêu key khác nhau)
      if (user.vipKeyRedeemed) {
        throw new Error('Tài khoản của bạn đã nhập key VIP rồi, mỗi tài khoản chỉ được nhập 1 lần!');
      }

      const nowMs = Date.now();
      const currentExpiry = (user.vipExpiry as number) || 0;
      const base = Math.max(currentExpiry, nowMs);
      const newExpiry = base + key.durationMinutes * 60000;
      const newUsedCount = key.usedCount + 1;

      tx.update(userRef, {
        vipTier: key.tier,
        vipExpiry: newExpiry,
        vipKeyRedeemed: true,
        vipKeyRedeemedCode: key.code,
        vipKeyRedeemedAt: nowMs,
      });

      tx.update(keyRef, {
        usedCount: newUsedCount,
        redeemedBy: arrayUnion(uid),
        active: newUsedCount < key.maxUses,
      });

      return { tier: key.tier, minutesAdded: key.durationMinutes, newExpiry };
    });

    return { ok: true, ...result };
  } catch (err: any) {
    return { ok: false, error: err.message || 'Lỗi khi đổi key!' };
  }
}
