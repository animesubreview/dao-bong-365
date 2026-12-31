// ─── Quà tặng "VIP chặn quảng cáo" theo đợt (vd: mừng Năm Mới 2027) ──────────────────
// Không ghi VIP vào từng tài khoản: trong khung giờ của đợt, web coi mọi thành viên đã đăng nhập
// (hoặc mọi người, tuỳ cài đặt) là "miễn quảng cáo" → banner, popup, Click QC, Popunder, QC trong video đều tắt.
// Chỉ chặn quảng cáo, KHÔNG đổi gói VIP / huy hiệu / số dư của ai.
// Cấu hình: site_config/vip_gift (chỉ admin ghi được). Chưa có cấu hình → dùng đợt mặc định Năm Mới 2027.

import { doc, getDoc } from './firestore-compat';
import { db } from './firebase';
import { onSnapshot } from './firestoreGuard';
import { saveDoc } from './firebaseUtils';

export type GiftAudience = 'members' | 'everyone';

export interface VipGiftConfig {
  enabled: boolean;
  title: string;
  message: string;
  announceFrom: number; // từ lúc này bắt đầu hiện thông báo báo trước (ms)
  startAt: number;      // bắt đầu miễn QC (ms)
  endAt: number;        // hết miễn QC (ms)
  audience: GiftAudience;
  showPopup: boolean;
}

const vn = (s: string) => Date.parse(s + '+07:00');

export const DEFAULT_VIP_GIFT: VipGiftConfig = {
  enabled: true,
  title: 'Quà mừng Năm Mới 2027',
  message: 'Admin Đảo Phim tặng VIP chặn quảng cáo 1 ngày cho tất cả thành viên. Chúc mọi người năm mới an khang thịnh vượng, xem phim thả ga không quảng cáo!',
  announceFrom: vn('2026-12-31T00:00:00'),
  startAt: vn('2027-01-01T00:00:00'),
  endAt: vn('2027-01-02T00:00:00'),
  audience: 'members',
  showPopup: true,
};

export function normalizeVipGift(raw: any): VipGiftConfig {
  const d = { ...DEFAULT_VIP_GIFT, ...(raw && typeof raw === 'object' ? raw : {}) };
  const t = (v: any, def: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : def; };
  const startAt = t(d.startAt, DEFAULT_VIP_GIFT.startAt);
  const endAt = Math.max(startAt + 60000, t(d.endAt, DEFAULT_VIP_GIFT.endAt));
  return {
    enabled: d.enabled !== false,
    title: String(d.title || DEFAULT_VIP_GIFT.title).slice(0, 120),
    message: String(d.message ?? DEFAULT_VIP_GIFT.message).slice(0, 600),
    announceFrom: Math.min(startAt, t(d.announceFrom, startAt)),
    startAt, endAt,
    audience: d.audience === 'everyone' ? 'everyone' : 'members',
    showPopup: d.showPopup !== false,
  };
}

export type GiftPhase = 'off' | 'soon' | 'live';
export function giftPhase(c: VipGiftConfig, now = Date.now()): GiftPhase {
  if (!c.enabled || now >= c.endAt) return 'off';
  if (now >= c.startAt) return 'live';
  if (now >= c.announceFrom) return 'soon';
  return 'off';
}
export function giftActiveFor(c: VipGiftConfig, loggedIn: boolean, now = Date.now()): boolean {
  return giftPhase(c, now) === 'live' && (c.audience === 'everyone' || loggedIn);
}

// ── Store dùng chung (1 lượt đọc / trang) ──
let state: { cfg: VipGiftConfig; loaded: boolean } = { cfg: DEFAULT_VIP_GIFT, loaded: false };
const listeners = new Set<() => void>();
let started = false;
export function giftState() { return state; }
export function subscribeGift(fn: () => void): () => void {
  listeners.add(fn);
  if (!started) {
    started = true;
    try {
      onSnapshot(doc(db, 'site_config', 'vip_gift'),
        snap => { state = { cfg: normalizeVipGift(snap.exists() ? snap.data() : null), loaded: true }; listeners.forEach(f => f()); },
        () => { state = { ...state, loaded: true }; listeners.forEach(f => f()); });
    } catch { state = { ...state, loaded: true }; }
  }
  return () => { listeners.delete(fn); };
}

export async function getVipGiftConfig(): Promise<VipGiftConfig> {
  try { const s = await getDoc(doc(db, 'site_config', 'vip_gift')); return normalizeVipGift(s.exists() ? s.data() : null); }
  catch { return { ...DEFAULT_VIP_GIFT }; }
}
export async function saveVipGiftConfig(c: VipGiftConfig) {
  await saveDoc(doc(db, 'site_config', 'vip_gift'), normalizeVipGift(c));
}

/** Mốc thời gian kế tiếp mà trạng thái quà thay đổi (để hẹn giờ cập nhật giao diện) */
export function nextGiftBoundary(c: VipGiftConfig, now = Date.now()): number | null {
  const ts = [c.announceFrom, c.startAt, c.endAt].filter(x => x > now).sort((a, b) => a - b);
  return ts.length ? ts[0] : null;
}

/** Định dạng giờ Việt Nam: 00:00 · 01/01/2027 */
export function fmtVn(ms: number): string {
  const d = new Date(ms + 7 * 3600000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} · ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
/** ms ↔ giá trị ô datetime-local theo giờ Việt Nam */
export const toVnInput = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16);
export const fromVnInput = (v: string) => Date.parse(v + ':00+07:00');
