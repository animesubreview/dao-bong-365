/* ════════════════════════════════════════════════════════════════════
   Sự kiện Năm Mới 2027 — đếm ngược giao thừa + tặng thẻ cào.
   Cấu hình lưu chung trong config/site_settings (Admin → Sự kiện năm mới),
   giờ giao thừa tính theo GIỜ VIỆT NAM (GMT+7) cho mọi người xem, ở đâu cũng vậy.
   ════════════════════════════════════════════════════════════════════ */
import { useEffect, useState } from 'react';
import { subscribeSiteSettings, type SiteSettings } from './siteSettings';

/** 00:00 ngày 01/01/2027 giờ Việt Nam = 17:00 ngày 31/12/2026 UTC */
export const NY_TARGET = Date.UTC(2026, 11, 31, 17, 0, 0);
export const NY_FROM = 2026;
export const NY_TO = 2027;

/** Giá trị mặc định — Admin sửa được hết */
export const NY_DEFAULTS = {
  nyEnabled: true,
  nyTitle: 'Đón Năm Mới 2027 – Tặng Thẻ Cào',
  nySubtitle: 'Cùng Đảo Phim đếm ngược tới giao thừa, cơ hội nhận thẻ cào điện thoại miễn phí!',
  nyPrizes: 'Thẻ cào 500K | 1\nThẻ cào 200K | 3\nThẻ cào 100K | 5\nThẻ cào 50K | 10',
  nyJoinUrl: '',
  nyJoinLabel: 'Tham gia ngay',
  nyRules: 'Đăng nhập tài khoản Đảo Phim rồi bấm "Tham gia ngay".\nMỗi tài khoản chỉ tham gia 1 lần, nhận đăng ký tới trước giao thừa.\nNgười trúng thưởng được báo trong mục Thông báo sau giao thừa 00:00 ngày 01/01/2027.',
  nyClaimNote: 'Nhắn tin cho fanpage Đảo Phim kèm tên tài khoản của bạn để nhận mã thẻ cào.',
  nyClaimUrl: '',
  nyEndDate: '2027-01-03',
};

export interface NyPrize { label: string; value: string; qty: string }
export interface NyConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  prizes: NyPrize[];
  joinUrl: string;      // link bài đăng sự kiện (tuỳ chọn)
  joinLabel: string;
  claimNote: string;    // hướng dẫn nhận thưởng cho người trúng
  claimUrl: string;     // link liên hệ nhận thưởng
  rules: string[];
  endAt: number;
}

const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);

/** "Thẻ cào 500K | 1" → { label: 'Thẻ cào 500K', value: '500K', qty: '1' } */
export function parsePrizes(text: string): NyPrize[] {
  return text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 8).map(line => {
    const [a, b = ''] = line.split('|').map(s => s.trim());
    const num = a.match(/(\d[\d.,]*\s*(?:k|K|tr|triệu|trieu|đ|000)?)\s*$/i)?.[1];
    const value = num ? num.replace(/\s+/g, '').replace(/triệu|trieu/i, 'TR').toUpperCase() : a.replace(/^thẻ\s*cào\s*/i, '') || a;
    return { label: a, value, qty: b.replace(/^[x×]\s*/i, '') };
  });
}

/** 'YYYY-MM-DD' → hết ngày đó theo giờ VN (24:00 GMT+7) */
function endOfVnDay(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return Date.UTC(2027, 0, 3, 17);
  return Date.UTC(+m[1], +m[2] - 1, +m[3], 17, 0, 0);
}

/** Chuẩn hoá link admin nhập: thiếu https:// thì tự thêm (vd "t.me/daophimads", "zalo.me/0123…"),
 *  link Telegram có "@" (t.me/@ten) → t.me/ten. Chỉ nhận http/https; nhập sai hẳn → '' (dùng link dự phòng). */
export function safeUrl(u: string): string {
  let t = String(u || '').trim();
  if (!t) return '';
  if (!/^https?:\/\//i.test(t)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/i.test(t)) return ''; // scheme lạ (javascript:, tg:…)
    t = t.replace(/^\/+/, '');
    if (!/^[\w-]+(\.[\w-]+)+(:\d+)?(\/|\?|#|$)/i.test(t)) return '';
    t = 'https://' + t;
  }
  t = t.replace(/^(https?:\/\/(?:www\.)?(?:t\.me|telegram\.me))\/@/i, '$1/');
  try { const x = new URL(t); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch { return ''; }
}

export function readNyConfig(s: SiteSettings): NyConfig {
  const join = safeUrl(str(s.nyJoinUrl, ''));
  // Chưa nhập link nhận thưởng → dùng link Facebook/Discord của web (đã hiện ở footer)
  const claim = safeUrl(str(s.nyClaimUrl, '')) || safeUrl(str(s.facebookUrl, '')) || safeUrl(str(s.discordUrl, ''));
  return {
    enabled: s.nyEnabled === undefined ? NY_DEFAULTS.nyEnabled : !!s.nyEnabled,
    title: str(s.nyTitle, NY_DEFAULTS.nyTitle).trim() || NY_DEFAULTS.nyTitle,
    subtitle: str(s.nySubtitle, NY_DEFAULTS.nySubtitle).trim(),
    prizes: parsePrizes(str(s.nyPrizes, NY_DEFAULTS.nyPrizes)),
    joinUrl: join,
    joinLabel: str(s.nyJoinLabel, NY_DEFAULTS.nyJoinLabel).trim() || NY_DEFAULTS.nyJoinLabel,
    claimNote: str(s.nyClaimNote, NY_DEFAULTS.nyClaimNote).trim(),
    claimUrl: claim,
    rules: str(s.nyRules, NY_DEFAULTS.nyRules).split('\n').map(l => l.trim()).filter(Boolean).slice(0, 6),
    endAt: endOfVnDay(str(s.nyEndDate, NY_DEFAULTS.nyEndDate)),
  };
}

export type NyPhase = 'countdown' | 'celebrate' | 'off';
export function nyPhase(cfg: NyConfig, now: number): NyPhase {
  if (!cfg.enabled || now >= cfg.endAt) return 'off';
  return now < NY_TARGET ? 'countdown' : 'celebrate';
}

export function splitTime(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60, total: t };
}

/* ─── Đồng hồ dùng chung: nhảy đúng đầu mỗi giây ─── */
export function useNow(active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => { setNow(Date.now()); t = setTimeout(tick, 1000 - (Date.now() % 1000) + 5); };
    t = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    return () => clearTimeout(t);
  }, [active]);
  return now;
}

/* ─── Cấu hình: 1 kết nối dùng chung cho popup + dải trang chủ ─── */
let shared: SiteSettings = {};
let loaded = false;
let unsub: (() => void) | null = null;
let refs = 0;
const subs = new Set<() => void>();

function attach() {
  if (unsub) return;
  let first = true;
  unsub = subscribeSiteSettings(s => {
    shared = s || {};
    // lần gọi đầu là cache cục bộ: chỉ coi là "đã tải" nếu có dữ liệu thật
    if (!first || Object.keys(shared).length) loaded = true;
    first = false;
    subs.forEach(f => f());
  });
}

export function useNyConfig(): { cfg: NyConfig; loaded: boolean } {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force(x => x + 1);
    subs.add(f); refs++; attach(); f();
    // Không có tài liệu cài đặt / mạng lỗi → sau 2,5s dùng mặc định
    const t = setTimeout(() => { if (!loaded) { loaded = true; subs.forEach(g => g()); } }, 2500);
    return () => {
      clearTimeout(t); subs.delete(f);
      if (--refs === 0 && unsub) { unsub(); unsub = null; }
    };
  }, []);
  return { cfg: readNyConfig(shared), loaded };
}

/** Mở popup sự kiện từ chỗ khác (dải trang chủ…) */
export const NY_OPEN_EVENT = 'dp-ny-open';
export function openNyEvent() { window.dispatchEvent(new Event(NY_OPEN_EVENT)); }
