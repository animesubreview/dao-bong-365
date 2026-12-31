// ─── VIP System ───────────────────────────────────────────────────────────────
// 3 gói: UVIP (3 ngày) / SVIP (7 ngày) / SSVIP (30 ngày)
// Mua bằng số dư tài khoản. Admin được miễn QC tự động.
// Config giá được lưu trong Firestore: site_config/vip_prices

import { doc, getDoc, collection } from './firestore-compat';
import { db } from './firebase';
import { setDoc, updateDoc, onSnapshot } from './firestoreGuard';
import { saveDoc } from './firebaseUtils';
import { useEffect, useState } from 'react';
import { onAuthChange, getUserProfile, UserProfile } from './auth';
import { callRpc } from './rpc';
import { giftState, subscribeGift, giftActiveFor, nextGiftBoundary } from './vipGift';

// ─── Types ────────────────────────────────────────────────────────────────────

export type VipTier = 'UVIP' | 'SVIP' | 'SSVIP';

export interface VipPrices {
  UVIP: number;   // giá VNĐ
  SVIP: number;
  SSVIP: number;
}

export const DEFAULT_VIP_PRICES: VipPrices = {
  UVIP:  9000,
  SVIP:  19000,
  SSVIP: 49000,
};

/** Chuẩn hoá giá VIP đã lưu: thiếu gói / sai kiểu / số âm → dùng giá mặc định của gói đó. */
export function normalizeVipPrices(raw: any): VipPrices {
  const out = { ...DEFAULT_VIP_PRICES };
  if (raw && typeof raw === 'object') {
    (Object.keys(out) as VipTier[]).forEach(k => {
      const n = Number(raw[k]);
      if (Number.isFinite(n) && n >= 0) out[k] = n;
    });
  }
  return out;
}

export const VIP_DAYS: Record<VipTier, number> = {
  UVIP:  3,
  SVIP:  7,
  SSVIP: 30,
};

export const VIP_META: Record<VipTier, { label: string; color: string; gradient: string; days: number; icon: string }> = {
  UVIP: {
    label: 'UVIP',
    color: 'text-sky-300',
    gradient: 'from-sky-500 to-blue-600',
    days: 3,
    icon: '🔵',
  },
  SVIP: {
    label: 'SVIP',
    color: 'text-violet-300',
    gradient: 'from-violet-500 to-purple-600',
    days: 7,
    icon: '💜',
  },
  SSVIP: {
    label: 'SSVIP',
    color: 'text-amber-300',
    gradient: 'from-amber-400 to-orange-500',
    days: 30,
    icon: '👑',
  },
};

// ─── Firestore helpers ────────────────────────────────────────────────────────

export async function getVipPrices(): Promise<VipPrices> {
  try {
    const snap = await getDoc(doc(db, 'site_config', 'vip_prices'));
    return snap.exists() ? normalizeVipPrices(snap.data()) : { ...DEFAULT_VIP_PRICES };
  } catch { return { ...DEFAULT_VIP_PRICES }; }
}

export async function saveVipPrices(prices: VipPrices): Promise<void> {
  await saveDoc(doc(db, 'site_config', 'vip_prices'), prices);
}

// Realtime hook giá VIP
export function useVipPrices(): VipPrices {
  const [prices, setPrices] = useState<VipPrices>({ ...DEFAULT_VIP_PRICES });
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'site_config', 'vip_prices'),
      snap => { setPrices(snap.exists() ? normalizeVipPrices(snap.data()) : { ...DEFAULT_VIP_PRICES }); },
      () => {}
    );
    return unsub;
  }, []);
  return prices;
}

// ─── Check VIP còn hạn ───────────────────────────────────────────────────────

export function isVipActive(vipExpiry?: number | null): boolean {
  if (!vipExpiry) return false;
  return Date.now() < vipExpiry;
}

// ─── Hook dùng chung: trạng thái VIP của user hiện tại ─────────────────────────
// isVip = true nếu là admin HOẶC VIP còn hạn → dùng để ẩn quảng cáo / bỏ qua check
export interface VipStatus {
  profile: UserProfile | null;
  isVip: boolean;
  loading: boolean;
  /** Đang được tặng miễn quảng cáo theo đợt (vd: Năm Mới 2027) — xem lib/vipGift.ts */
  giftActive: boolean;
  /** Không hiện quảng cáo: VIP thật / admin / đang được tặng */
  noAds: boolean;
}

// Store dùng chung: chỉ 1 lần đăng ký auth + 1 lần đọc profile cho TOÀN BỘ web
// (tránh mỗi banner/popup tự đọc lại hồ sơ → tốn egress).
let vipState: { profile: UserProfile | null; loading: boolean } = { profile: null, loading: true };
const vipListeners = new Set<() => void>();
let vipInit = false;
let vipUid: string | null = null;

function emitVip() { vipListeners.forEach(fn => fn()); }

function initVipStore() {
  if (vipInit) return;
  vipInit = true;
  onAuthChange(async (user) => {
    vipUid = user ? user.uid : null;
    if (user) {
      try { vipState = { profile: await getUserProfile(user.uid), loading: false }; }
      catch { vipState = { profile: null, loading: false }; }
    } else {
      vipState = { profile: null, loading: false };
    }
    emitVip();
  });
}

/** Gọi sau khi mua VIP / admin cộng VIP để cập nhật ngay (xoá QC không cần tải lại trang) */
export async function refreshVipStatus() {
  if (!vipUid) return;
  try { vipState = { profile: await getUserProfile(vipUid), loading: false }; emitVip(); } catch {}
}

export function useVipStatus(): VipStatus {
  const [, force] = useState(0);
  useEffect(() => {
    initVipStore();
    const fn = () => force(n => n + 1);
    vipListeners.add(fn);
    const unGift = subscribeGift(fn);
    fn();
    return () => { vipListeners.delete(fn); unGift(); };
  }, []);
  // Hẹn giờ cập nhật đúng lúc đợt quà bắt đầu / kết thúc (không cần tải lại trang)
  const gift = giftState();
  const boundary = nextGiftBoundary(gift.cfg);
  useEffect(() => {
    if (!boundary) return;
    const ms = boundary - Date.now();
    if (ms > 2 ** 31 - 1) return;
    const t = setTimeout(() => force(n => n + 1), Math.max(0, ms) + 50);
    return () => clearTimeout(t);
  }, [boundary]);
  const { profile, loading } = vipState;
  const isVip = !loading && (profile?.role === 'admin' || isVipActive(profile?.vipExpiry));
  const giftActive = !loading && giftActiveFor(gift.cfg, !!profile);
  return { profile, isVip, loading, giftActive, noAds: isVip || giftActive };
}

export function getVipTierFromExpiry(
  vipTier?: VipTier | null,
  vipExpiry?: number | null
): VipTier | null {
  if (!isVipActive(vipExpiry)) return null;
  return vipTier || null;
}

export function vipExpiryText(vipExpiry?: number | null): string {
  if (!vipExpiry || Date.now() >= vipExpiry) return 'Hết hạn';
  const diffMs = vipExpiry - Date.now();
  const diffDays = Math.floor(diffMs / 86400000);
  const diffHours = Math.floor((diffMs % 86400000) / 3600000);
  if (diffDays > 0) return `Còn ${diffDays} ngày ${diffHours} giờ`;
  return `Còn ${diffHours} giờ`;
}

// ─── Mua VIP ─────────────────────────────────────────────────────────────────

export async function purchaseVip(
  uid: string,
  tier: VipTier,
): Promise<{ ok: boolean; error?: string }> {
  // Cách an toàn: trừ tiền + bật VIP + ghi giao dịch trên máy chủ (không ai tự bật VIP được)
  try {
    const r = await callRpc<{ balance: number; vipTier: VipTier; vipExpiry: number }>('dp_buy_vip', { p_tier: tier });
    if (!r.missing) {
      if (!r.error) { refreshVipStatus(); return { ok: true }; }
      const m = r.error.message || '';
      if (m.includes('NOT_ENOUGH')) {
        const [price, bal] = String(r.error.details || '').split('|').map(Number);
        return { ok: false, error: Number.isFinite(price) && Number.isFinite(bal)
          ? `Số dư không đủ! Cần ${price.toLocaleString('vi-VN')}₫, hiện có ${bal.toLocaleString('vi-VN')}₫`
          : 'Số dư không đủ!' };
      }
      if (m.includes('NOT_LOGGED_IN')) return { ok: false, error: 'Bạn cần đăng nhập để mua VIP!' };
      if (m.includes('BANNED')) return { ok: false, error: 'Tài khoản đã bị khóa!' };
      if (m.includes('USER_NOT_FOUND')) return { ok: false, error: 'Không tìm thấy tài khoản!' };
      if (m.includes('BAD_TIER')) return { ok: false, error: 'Gói VIP không hợp lệ!' };
      return { ok: false, error: 'Lỗi hệ thống: ' + m };
    }
  } catch (err: any) {
    return { ok: false, error: 'Lỗi hệ thống: ' + (err?.message || '') };
  }
  // Chưa chạy supabase_security.sql → cách cũ
  try {
    const [userSnap, pricesSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'site_config', 'vip_prices')),
    ]);

    if (!userSnap.exists()) return { ok: false, error: 'Không tìm thấy tài khoản!' };
    const user = userSnap.data();
    const prices: VipPrices = pricesSnap.exists()
      ? normalizeVipPrices(pricesSnap.data())
      : { ...DEFAULT_VIP_PRICES };

    const price = prices[tier];
    const balance = (user.balance as number) || 0;

    if (balance < price) {
      return { ok: false, error: `Số dư không đủ! Cần ${price.toLocaleString('vi-VN')}₫, hiện có ${balance.toLocaleString('vi-VN')}₫` };
    }

    // Tính thời hạn mới (cộng dồn nếu còn VIP)
    const nowMs = Date.now();
    const currentExpiry = (user.vipExpiry as number) || 0;
    const base = Math.max(currentExpiry, nowMs);
    const newExpiry = base + VIP_DAYS[tier] * 86400000;
    const newBalance = balance - price;

    // Update user
    await updateDoc(doc(db, 'users', uid), {
      balance: newBalance,
      vipTier: tier,
      vipExpiry: newExpiry,
    });

    // Ghi giao dịch
    const txRef = doc(collection(db, 'transactions'));
    await setDoc(txRef, {
      id: txRef.id,
      uid,
      type: 'vip_purchase',
      amount: -price,
      balanceBefore: balance,
      balanceAfter: newBalance,
      note: `Mua gói ${tier} (${VIP_DAYS[tier]} ngày)`,
      createdAt: nowMs,
      status: 'success',
      vipTier: tier,
      vipExpiry: newExpiry,
    });

    refreshVipStatus();
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: 'Lỗi hệ thống: ' + (err.message || '') };
  }
}
