// ─── Popunder ────────────────────────────────────────────────────────────────
// Quảng cáo mở trong tab mới khi người xem bấm vào trang; trang phim được kéo lại lên trước.
// Hai cách chạy (admin chọn trong Admin → Quảng cáo → Popunder):
//   · 'link'   : tự mở link QC (xoay vòng ngẫu nhiên nếu có nhiều link), có giới hạn tần suất.
//   · 'script' : dán mã popunder do mạng quảng cáo cung cấp (Adsterra, Monetag, PropellerAds…).
//                Mạng QC tự lo việc mở tab & giới hạn tần suất của họ.
// Lưu ở site_config/popunder — theo supabase_security.sql chỉ admin ghi được.

import { doc, getDoc } from './firestore-compat';
import { saveDoc } from './firebaseUtils';
import { db } from './firebase';
import { onSnapshot } from './firestoreGuard';
import { useEffect, useState } from 'react';

export type PopunderMode = 'link' | 'script';
/** under: tab QC nằm phía sau (trang muốn xem mở ở tab mới, tab cũ chuyển sang QC) · front: mở tab QC mới (trình duyệt thường đưa lên trước) */
export type PopunderStyle = 'under' | 'front';

export interface PopunderConfig {
  enabled: boolean;
  mode: PopunderMode;
  openStyle: PopunderStyle; // chế độ link: kiểu mở
  links: string[];         // chế độ link: mỗi lần chọn ngẫu nhiên 1 link
  script: string;          // chế độ script: mã HTML/<script> của mạng QC
  delaySec: number;        // vào web bao lâu mới bắt đầu tính (giây)
  cooldownMin: number;     // khoảng cách tối thiểu giữa 2 lần mở (phút)
  maxPerDay: number;       // tối đa mỗi ngày / 1 trình duyệt (0 = không giới hạn)
  desktop: boolean;        // chạy trên máy tính
  mobile: boolean;         // chạy trên điện thoại / máy tính bảng
  skipLoggedIn: boolean;   // miễn cho mọi tài khoản đã đăng nhập (VIP & admin luôn được miễn)
  skipPlayer: boolean;     // bấm vào trình phát video thì không mở
  excludePaths: string;    // mỗi dòng 1 đường dẫn bắt đầu bằng… (vd /mua-vip)
}

export const DEFAULT_POPUNDER: PopunderConfig = {
  enabled: false,
  mode: 'link',
  openStyle: 'under',
  links: [],
  script: '',
  delaySec: 10,
  cooldownMin: 30,
  maxPerDay: 3,
  desktop: true,
  mobile: true,
  skipLoggedIn: false,
  skipPlayer: true,
  excludePaths: '/daophim/admin\n/daophim/player-studio\n/mua-vip\n/nap-tien\n/auth',
};

/** Ghép cấu hình đã lưu với mặc định, chuẩn hoá kiểu dữ liệu (dữ liệu cũ / nhập tay vẫn an toàn) */
export function normalizePopunder(raw: any): PopunderConfig {
  const d = { ...DEFAULT_POPUNDER, ...(raw && typeof raw === 'object' ? raw : {}) };
  const num = (v: any, def: number, min: number, max: number) => {
    const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  return {
    enabled: !!d.enabled,
    mode: d.mode === 'script' ? 'script' : 'link',
    openStyle: d.openStyle === 'front' ? 'front' : 'under',
    links: (Array.isArray(d.links) ? d.links : String(d.links || '').split(/\s+/))
      .map((s: any) => String(s || '').trim()).filter((s: string) => /^https?:\/\//i.test(s)),
    script: String(d.script || ''),
    delaySec: num(d.delaySec, 10, 0, 3600),
    cooldownMin: num(d.cooldownMin, 30, 1, 1440),
    maxPerDay: num(d.maxPerDay, 3, 0, 100),
    desktop: d.desktop !== false,
    mobile: d.mobile !== false,
    skipLoggedIn: !!d.skipLoggedIn,
    skipPlayer: d.skipPlayer !== false,
    excludePaths: String(d.excludePaths ?? ''),
  };
}

export async function getPopunderConfig(): Promise<PopunderConfig> {
  try {
    const snap = await getDoc(doc(db, 'site_config', 'popunder'));
    return normalizePopunder(snap.exists() ? snap.data() : null);
  } catch { return { ...DEFAULT_POPUNDER }; }
}

export async function savePopunderConfig(cfg: PopunderConfig): Promise<void> {
  await saveDoc(doc(db, 'site_config', 'popunder'), normalizePopunder(cfg));
}

export function usePopunderConfig(): PopunderConfig | null {
  const [cfg, setCfg] = useState<PopunderConfig | null>(null);
  useEffect(() => onSnapshot(
    doc(db, 'site_config', 'popunder'),
    snap => setCfg(normalizePopunder(snap.exists() ? snap.data() : null)),
    () => setCfg(null),
  ), []);
  return cfg;
}

// ── Giới hạn tần suất (localStorage, theo trình duyệt) ──────────────────────
const K_LAST = 'dp_pu_last';
const K_DAY = 'dp_pu_day';
const K_START = 'dp_pu_start';

const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); // ngày theo giờ VN

/** Mốc vào web của phiên này (để tính "chờ X giây mới bắt đầu") */
export function sessionStart(): number {
  try {
    const v = Number(sessionStorage.getItem(K_START));
    if (v > 0) return v;
    const now = Date.now(); sessionStorage.setItem(K_START, String(now)); return now;
  } catch { return Date.now(); }
}

export function canOpenNow(cfg: PopunderConfig, now = Date.now()): boolean {
  try {
    if (now - sessionStart() < cfg.delaySec * 1000) return false;
    const last = Number(localStorage.getItem(K_LAST)) || 0;
    if (now - last < cfg.cooldownMin * 60000) return false;
    if (cfg.maxPerDay > 0) {
      const d = JSON.parse(localStorage.getItem(K_DAY) || '{}');
      if (d.date === today() && (d.n || 0) >= cfg.maxPerDay) return false;
    }
    return true;
  } catch { return true; }
}

export function markOpened(now = Date.now()) {
  try {
    localStorage.setItem(K_LAST, String(now));
    const d = JSON.parse(localStorage.getItem(K_DAY) || '{}');
    localStorage.setItem(K_DAY, JSON.stringify({ date: today(), n: d.date === today() ? (d.n || 0) + 1 : 1 }));
  } catch { /* bỏ qua */ }
  (window as any).__dpAdOpenedAt = now; // để ClickAd không mở thêm tab trong cùng cú bấm
}

export function isExcludedPath(cfg: PopunderConfig, path = location.pathname): boolean {
  return cfg.excludePaths.split(/\n|,/).map(s => s.trim()).filter(Boolean)
    .some(p => (p === '/' ? path === '/' : path.startsWith(p)));
}

export function isMobileDevice(): boolean {
  try { return matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); }
  catch { return false; }
}
