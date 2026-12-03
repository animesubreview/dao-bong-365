import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { collection, doc, query, orderBy } from '../lib/firestore-compat';
import { db } from '../lib/firebase';
import { addDoc, updateDoc, deleteDoc } from '../lib/firestoreGuard';
import { useVipStatus } from '../lib/vip';
import { fetchCollectionCached, invalidateCache } from '../lib/publicCache';

export interface AdBannerData {
  id: string;
  title: string;
  mediaUrl: string;
  mediaType: 'gif' | 'mp4' | 'image';
  linkUrl: string;
  // 'sticky' = banner cố định (fixed) ở cuối màn hình, hiển thị trên mọi trang, cả PC lẫn Mobile
  // 'left' / 'right' = banner dọc cố định ở 2 bên sidebar trái/phải, hiện cả mobile (thanh hẹp) lẫn PC (rộng ≥1660px)
  // 'header' = banner mỏng dính ngay trên cùng, phía trên thanh header, hiển thị trên MỌI trang
  position: 'top' | 'bottom' | 'middle' | 'sticky' | 'header' | 'left' | 'right';
  active: boolean;
  createdAt: number;
}

const COL = 'ad_banners';
const POPUP_SEEN_KEY = 'dp_sponsor_popup_seen';

// ── Firestore CRUD ────────────────────────────────────────────────────────────
export async function getAdBanners(): Promise<AdBannerData[]> {
  try {
    const { getDocs } = await import('../lib/firestore-compat');
    const snap = await getDocs(query(collection(db, COL), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as AdBannerData));
  } catch (e) {
    console.error('[AdBanner] getAdBanners error:', e);
    return [];
  }
}

export async function createAdBanner(data: Omit<AdBannerData, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), { ...data, createdAt: Date.now() });
  invalidateCache(COL);
  return ref.id;
}

export async function updateAdBanner(id: string, data: Partial<AdBannerData>) {
  await updateDoc(doc(db, COL, id), data);
  invalidateCache(COL);
}

export async function deleteAdBanner(id: string) {
  await deleteDoc(doc(db, COL, id));
  invalidateCache(COL);
}

// ── Component ─────────────────────────────────────────────────────────────────
interface AdBannerProps {
  position: 'top' | 'bottom' | 'middle' | 'sticky' | 'header' | 'left' | 'right';
  className?: string;
}

export default function AdBanner({ position, className = '' }: AdBannerProps) {
  const { isVip, loading: vipLoading } = useVipStatus();
  const [banners, setBanners] = useState<AdBannerData[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  // position="sticky" giờ là popup "Đối tác tài trợ": đã đóng trong phiên này thì không hiện lại
  const [allClosed, setAllClosed] = useState(() => {
    if (position !== 'sticky') return false;
    try { return sessionStorage.getItem(POPUP_SEEN_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    let cancelled = false;
    setError(false);
    // Đọc có cache (3 phút) thay vì onSnapshot — mọi <AdBanner/> trên trang chia sẻ
    // chung 1 lượt đọc, không phải mỗi vị trí (top/bottom/sticky...) tự đọc riêng.
    fetchCollectionCached<AdBannerData>(COL, COL, [orderBy('createdAt', 'desc')])
      .then(all => {
        if (cancelled) return;
        setBanners(all.filter(b => b.active && b.position === position));
      })
      .catch(e => { console.error('[AdBanner] fetch error:', e); if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [position]);

  const visible = banners.filter(b => !dismissed.has(b.id));
  if (isVip || vipLoading) return null; // VIP: ẩn toàn bộ banner quảng cáo
  if (!visible.length) return null;

  const dismiss = (id: string) => {
    setDismissed(prev => new Set(prev).add(id));
  };

  // ── Banner cố định (sticky) ở cuối màn hình — hiển thị trên mọi trang,
  // cả PC lẫn Mobile. Hiện TẤT CẢ banner đang active, xếp chồng theo chiều dọc
  // (giống nhiều site quảng cáo: nhiều banner nhỏ xếp lên nhau ở đáy màn hình).
  // ── Banner mỏng dính TRÊN CÙNG, phía trên thanh header — hiển thị trên MỌI trang.
  // Được nhúng bên trong wrapper `fixed` của Header (xem Header.tsx), nên ở đây
  // KHÔNG tự set `fixed` — chỉ là 1 thanh ngang chiều cao cố định để Header đo
  // và chừa khoảng trống tương ứng cho nội dung trang bên dưới.
  if (position === 'header') {
    const banner = visible[0]; // chỉ hiện 1 banner đầu ở vị trí này cho gọn
    if (!banner) return null;
    return (
      <div className={`relative w-full h-9 md:h-11 bg-black overflow-hidden ${className}`}>
        <a
          href={banner.linkUrl}
          target="_blank"
          rel="noopener"
          title={banner.title}
          className="flex items-center justify-center w-full h-full"
        >
          {banner.mediaType === 'mp4' ? (
            <video src={banner.mediaUrl} autoPlay loop muted playsInline className="w-full h-full object-cover cursor-pointer" />
          ) : (
            <img
              src={banner.mediaUrl}
              alt={banner.title || 'Quảng cáo'}
              className="w-full h-full object-cover cursor-pointer"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
        </a>
        <button
          onClick={() => dismiss(banner.id)}
          className="absolute top-1/2 -translate-y-1/2 right-1.5 w-5 h-5 md:w-6 md:h-6 bg-black/70 hover:bg-black rounded-full flex items-center justify-center"
          title="Đóng quảng cáo"
        >
          <X size={11} className="text-white" />
        </button>
      </div>
    );
  }

  // ── Banner 2 bên (sidebar trái / phải) — cố định dọc theo màn hình, chỉ hiện khi
  // màn hình đủ rộng (≥1660px) để không đè lên nội dung (nội dung tối đa 1400px).
  // Nhiều banner cùng vị trí thì xếp chồng theo chiều dọc.
  if (position === 'left' || position === 'right') {
    return (
      <div
        className={`flex flex-col gap-2 fixed z-[40] top-[calc(var(--app-header-h,72px)+130px)] lg:top-[calc(var(--app-header-h,72px)+16px)] bottom-[200px] lg:bottom-auto w-[68px] sm:w-[96px] md:w-[120px] lg:w-[150px] min-[1800px]:w-[190px] lg:max-h-[calc(100vh-var(--app-header-h,72px)-32px)] overflow-hidden lg:overflow-y-auto ${position === 'left' ? 'left-1 sm:left-2 lg:left-3' : 'right-1 sm:right-2 lg:right-3'} ${className}`}
        style={{ scrollbarWidth: 'none' }}
      >
        {visible.map(banner => (
          <div key={banner.id} className="relative group w-full flex-1 min-h-0 lg:flex-none overflow-hidden rounded-lg sm:rounded-xl border border-slate-700/60 bg-black shadow-lg shadow-black/40">
            <a href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title} className="block w-full h-full lg:h-auto">
              {banner.mediaType === 'mp4' ? (
                <video src={banner.mediaUrl} autoPlay loop muted playsInline className="w-full h-full object-fill lg:h-auto lg:object-contain block cursor-pointer" />
              ) : (
                <img src={banner.mediaUrl} alt={banner.title || 'Quảng cáo'} loading="lazy" className="w-full h-full object-fill lg:h-auto lg:object-contain block cursor-pointer"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              )}
            </a>
            <button onClick={() => dismiss(banner.id)} title="Đóng quảng cáo"
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/70 hover:bg-black rounded-full flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              <X size={10} className="text-white" />
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (position === 'sticky') {
    if (allClosed) return null;
    const closeAll = () => {
      setAllClosed(true);
      try { sessionStorage.setItem(POPUP_SEEN_KEY, '1'); } catch {}
    };
    return (
      <div className={`fixed inset-0 z-[9998] flex items-center justify-center p-4 ${className}`}>
        <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={closeAll} />
        <div className="relative w-full max-w-[460px] max-h-[86vh] flex flex-col rounded-3xl bg-[#1c1f2b] border border-white/10 shadow-2xl shadow-black/70 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h3 className="text-white text-lg font-bold">Đối tác tài trợ</h3>
            <button
              onClick={closeAll}
              title="Đóng"
              className="w-10 h-10 shrink-0 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X size={20} className="text-white" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 px-5 pb-5 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
            {visible.map(banner => (
              <a
                key={banner.id}
                href={banner.linkUrl}
                target="_blank"
                rel="noopener"
                title={banner.title}
                onClick={closeAll}
                className={`block overflow-hidden rounded-2xl bg-black/30 active:scale-[0.98] transition-transform ${visible.length === 1 ? 'col-span-2' : ''}`}
              >
                {banner.mediaType === 'mp4' ? (
                  <video src={banner.mediaUrl} autoPlay loop muted playsInline className="w-full h-full aspect-square object-cover" />
                ) : (
                  <img
                    src={banner.mediaUrl}
                    alt={banner.title || 'Quảng cáo'}
                    className="w-full h-full aspect-square object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                )}
              </a>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Banner trong trang (top/middle/bottom): xếp HÀNG NGANG.
  // PC: chia đều các cột cạnh nhau. Mobile: một hàng vuốt ngang, mỗi banner ~88% màn hình.
  const cols = Math.min(visible.length, 3);
  return (
    <div className={`w-full md:max-w-[1400px] md:mx-auto ${className}`}>
      <div
        className={`flex md:grid gap-2 md:gap-3 overflow-x-auto md:overflow-visible snap-x snap-mandatory ${cols === 1 ? 'md:grid-cols-1 md:max-w-[760px] md:mx-auto' : cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}
        style={{ scrollbarWidth: 'none' }}
      >
        {visible.map(banner => (
          <div
            key={banner.id}
            className={`relative group shrink-0 snap-start overflow-hidden rounded-xl border border-slate-700/50 bg-black/20 ${visible.length > 1 ? 'w-[88%] md:w-auto' : 'w-full'}`}
          >
            <a href={banner.linkUrl} target="_blank" rel="noopener" className="block w-full" title={banner.title}>
              {banner.mediaType === 'mp4' ? (
                <video src={banner.mediaUrl} autoPlay loop muted playsInline className="w-full h-auto object-contain block cursor-pointer" />
              ) : (
                <img
                  src={banner.mediaUrl}
                  alt={banner.title || 'Quảng cáo'}
                  loading="lazy"
                  className="w-full h-auto object-contain block cursor-pointer"
                  onError={e => {
                    const t = e.target as HTMLImageElement;
                    t.style.display = 'none';
                    console.error('[AdBanner] Image failed to load:', banner.mediaUrl);
                  }}
                />
              )}
            </a>
            <button
              onClick={() => dismiss(banner.id)}
              className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 transition-opacity"
              title="Đóng quảng cáo"
            >
              <X size={12} className="text-white" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
