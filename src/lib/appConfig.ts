import { collection, doc, getDoc, getDocs } from './firestore-compat';
import { db } from './firebase';
import { setDoc, deleteDoc } from './firestoreGuard';

/**
 * Cấu hình RIÊNG cho app Android (không ảnh hưởng giao diện web).
 *  - app_config/home      : banner đầu trang + các mục trang chủ bị ẩn
 *  - app_config/notice    : thông báo bật khi mở app + chế độ bảo trì
 *  - app_overrides/<slug> : sửa tên / ảnh / nội dung / ẩn phim CHỈ trong app
 */
export const APP_ROWS = [
  'Phim Đảo Phim', 'Phim Hot Tuần', 'Mới cập nhật', 'Phim Việt Mới Nhất', 'Phim Lẻ',
  'Phim Hồng Kông Cực Đã', 'Hành động', 'Phim Nhật Gây Cấn', 'Phim Bộ', 'Hoạt Hình Trung Quốc',
  'Phim Hàn Quốc', 'Phim Trung Quốc', 'Phim Âu Mỹ', 'Anime Nhật Bản', 'Tình Cảm Lãng Mạn', 'Kinh Dị Rùng Rợn', 'Hài Hước', 'Cổ Trang', 'Viễn Tưởng', 'Phim Thái Lan', 'Hình Sự - Tội Phạm', 'Phiêu Lưu', 'Chiến Tranh', 'Học Đường', 'Võ Thuật', 'Hoạt Hình', 'TV Shows',
];

export interface AppBanner {
  slug: string; name: string; originName?: string; poster?: string; thumb?: string; year?: number; quality?: string;
}
export interface AppHome { banners: AppBanner[]; hiddenRows: string[] }
export interface AppNotice { enabled: boolean; title: string; message: string; maintenance: boolean; maintenanceMessage: string; minVersion: number; updateUrl: string }
export interface AppOverride { slug: string; name?: string; originName?: string; poster?: string; content?: string; hidden?: boolean; updatedAt?: number }

export async function getAppHome(): Promise<AppHome> {
  const s = await getDoc(doc(db, 'app_config', 'home'));
  const d: any = s.exists() ? s.data() : {};
  return { banners: d.banners || [], hiddenRows: d.hiddenRows || [] };
}
export async function saveAppHome(h: AppHome) {
  await setDoc(doc(db, 'app_config', 'home'), { banners: h.banners, hiddenRows: h.hiddenRows, updatedAt: Date.now() });
}

export async function getAppNotice(): Promise<AppNotice> {
  const s = await getDoc(doc(db, 'app_config', 'notice'));
  const d: any = s.exists() ? s.data() : {};
  return {
    enabled: !!d.enabled, title: d.title || '', message: d.message || '',
    maintenance: !!d.maintenance, maintenanceMessage: d.maintenanceMessage || '',
    minVersion: Number(d.minVersion) || 0, updateUrl: d.updateUrl || '',
  };
}
export async function saveAppNotice(n: AppNotice) {
  await setDoc(doc(db, 'app_config', 'notice'), { ...n, updatedAt: Date.now() });
}

export async function listAppOverrides(): Promise<AppOverride[]> {
  const snap = await getDocs(collection(db, 'app_overrides'));
  return snap.docs.map((d: any) => ({ slug: d.id, ...d.data() } as AppOverride))
    .sort((a: AppOverride, b: AppOverride) => (b.updatedAt || 0) - (a.updatedAt || 0));
}
export async function saveAppOverride(o: AppOverride) {
  await setDoc(doc(db, 'app_overrides', o.slug), { ...o, updatedAt: Date.now() });
}
export async function deleteAppOverride(slug: string) {
  await deleteDoc(doc(db, 'app_overrides', slug));
}

/* ───────── Nút "Tải app" hiện trên website (app_config/download) ───────── */
export interface AppDownload {
  enabled: boolean; url: string; title: string; note: string; version: string; showHeader: boolean; showHome: boolean;
  // App TV (Android TV / TV box) — để trống tvUrl = tự lấy bản TV mới nhất trên GitHub
  tvEnabled: boolean; tvUrl: string; tvTitle: string; tvNote: string; tvVersion: string; tvCode: string;
}
export const DEFAULT_DOWNLOAD: AppDownload = {
  enabled: false, url: '', title: 'Tải app Đảo Phim cho Android',
  note: 'Xem phim mượt hơn, không quảng cáo chuyển trang, nhận thông báo tập mới.', version: '',
  showHeader: true, showHome: true,
  tvEnabled: false, tvUrl: '', tvTitle: 'Tải app Đảo Phim TV cho TV box',
  tvNote: 'Giao diện riêng cho TV, điều khiển bằng remote, xem phim màn hình lớn.', tvVersion: '', tvCode: '',
};

/** Link ngắn để gõ trên TV (app Downloader): tự chuyển tới file APK TV mới nhất. */
export const TV_SHORT_LINK = 'https://www.daophim.online/app-tv';
const RELEASES_API = 'https://api.github.com/repos/animesubreview/dao-bong-365/releases?per_page=30';

/** Tìm file APK của bản TV mới nhất (tag tv-v…) trên GitHub Releases. */
export async function latestTvApk(): Promise<{ url: string; version: string } | null> {
  try {
    const r = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const arr: any[] = await r.json();
    let best: { url: string; version: string; n: number } | null = null;
    for (const rel of arr) {
      const tag = String(rel?.tag_name || '');
      if (!tag.startsWith('tv-v')) continue;
      const n = parseInt(tag.replace(/\D/g, ''), 10) || 0;
      const apk = (rel.assets || []).find((a: any) => String(a?.name || '').endsWith('.apk'));
      if (apk && (!best || n > best.n)) best = { url: apk.browser_download_url, version: `1.0.${n}`, n };
    }
    return best ? { url: best.url, version: best.version } : null;
  } catch { return null; }
}

export async function getAppDownload(): Promise<AppDownload> {
  const s = await getDoc(doc(db, 'app_config', 'download'));
  const d: any = s.exists() ? s.data() : {};
  return { ...DEFAULT_DOWNLOAD, ...d, enabled: !!d.enabled, tvEnabled: !!d.tvEnabled };
}
export async function saveAppDownload(d: AppDownload) {
  await setDoc(doc(db, 'app_config', 'download'), { ...d, updatedAt: Date.now() });
  _dlCache = null;
}

// Cache cho trang web (chỉ đọc 1 lần mỗi phiên)
let _dlCache: Promise<AppDownload> | null = null;
export function loadAppDownloadCached(): Promise<AppDownload> {
  if (!_dlCache) _dlCache = getAppDownload().catch(() => DEFAULT_DOWNLOAD);
  return _dlCache;
}
