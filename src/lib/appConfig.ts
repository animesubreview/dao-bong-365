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
