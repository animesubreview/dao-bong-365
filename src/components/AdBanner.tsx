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
  position: 'top' | 'bottom' | 'middle' | 'sticky' | 'header' | 'left' | 'right' | 'under_video';
  active: boolean;
  createdAt: number;
}

const COL = 'ad_banners';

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
  position: 'top' | 'bottom' | 'middle' | 'sticky' | 'header' | 'left' | 'right' | 'under_video';
  className?: string;
  /** Dùng trong thanh header cố định (PC): banner vị trí "top" dính trên cùng khi cuộn */
  inHeader?: boolean;
}

export default function AdBanner({ position, className = '', inHeader = false }: AdBannerProps) {
  const { isVip, loading: vipLoading } = useVipStatus();
  const [banners, setBanners] = useState<AdBannerData[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [allClosed, setAllClosed] = useState(false); // catfish: đóng toàn bộ khối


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
    const first = visible[0];
    if (!first) return null;
    const cols = Math.min(visible.length, 4);
    const media = (banner: AdBannerData, cls: string) =>
      banner.mediaType === 'mp4' ? (
        <video src={banner.mediaUrl} autoPlay loop muted playsInline className={cls} />
      ) : (
        <img
          src={banner.mediaUrl}
          alt={banner.title || 'Quảng cáo'}
          className={cls}
          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      );
    return (
      <div className={`relative w-full bg-black ${className}`}>
        {/* Điện thoại: giữ nguyên 1 dải banner mỏng */}
        <div className="md:hidden relative w-full h-9 overflow-hidden">
          <a href={first.linkUrl} target="_blank" rel="noopener" title={first.title} className="flex items-center justify-center w-full h-full">
            {media(first, 'w-full h-full object-cover cursor-pointer')}
          </a>
          <button
            onClick={() => dismiss(first.id)}
            className="absolute top-1/2 -translate-y-1/2 right-1.5 w-5 h-5 bg-black/70 hover:bg-black rounded-full flex items-center justify-center"
            title="Đóng quảng cáo"
          >
            <X size={11} className="text-white" />
          </button>
        </div>

        {/* PC: tất cả banner header xếp HÀNG NGANG trên cùng web */}
        <div
          className="hidden md:grid gap-1.5 px-1.5 py-1.5 max-w-[1920px] mx-auto"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {visible.slice(0, 4).map(banner => (
            <div key={banner.id} className="relative group overflow-hidden rounded-lg bg-black">
              <a href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title} className="block w-full">
                {media(banner, 'w-full h-auto max-h-[100px] object-contain mx-auto cursor-pointer')}
              </a>
              <button
                onClick={() => dismiss(banner.id)}
                className="absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                title="Đóng quảng cáo"
              >
                <X size={11} className="text-white" />
              </button>
            </div>
          ))}
        </div>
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

  // ── Banner catfish (sticky) dính cuối màn hình — mọi trang, cả PC lẫn Mobile.
  // PC: KHÔNG cuộn — hiện đủ mọi banner. 1 banner: 728px ở giữa; từ 2 banner: xếp 2 cột cạnh nhau.
  // Chiều cao mỗi banner tự co (tối đa 90px) sao cho cả khối ≤ ~30% chiều cao màn hình → không che hết web.
  // Điện thoại: giữ như cũ (xếp dọc, mỗi banner thấp).
  if (position === 'sticky') {
    if (allClosed) return null;
    const cols = visible.length > 1 ? 2 : 1;
    const rows = Math.ceil(visible.length / cols);
    const mediaCls = 'dp-catfish-media block w-full h-auto max-h-16 sm:max-h-20 mx-auto object-contain cursor-pointer';
    return (
      <div className={`fixed inset-x-0 bottom-[64px] md:bottom-0 z-[45] flex justify-center px-2.5 pb-1 md:px-4 md:pb-2 pointer-events-none ${className}`}>
        <div className={`dp-catfish relative w-full pointer-events-auto ${cols === 2 ? 'is-2col' : ''}`}
          style={{ ['--cf-rows' as any]: rows }}>
          <button
            onClick={() => setAllClosed(true)}
            className="absolute -top-3 right-1 md:-top-3.5 md:-right-2 z-10 w-6 h-6 md:w-7 md:h-7 bg-black/85 hover:bg-red-600 rounded-full flex items-center justify-center border border-white/30 shadow-md transition-colors"
            title="Đóng tất cả quảng cáo" aria-label="Đóng quảng cáo"
          >
            <X size={14} className="text-white" />
          </button>
          <div className="dp-catfish-grid border border-slate-700/60 rounded-2xl overflow-hidden shadow-[0_-6px_24px_rgba(0,0,0,0.55)] bg-black">
            {visible.map(banner => (
              <div key={banner.id} className="relative group w-full bg-black/95 md:bg-black overflow-hidden flex items-center justify-center">
                <a href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title} className="flex items-center justify-center w-full">
                  {banner.mediaType === 'mp4' ? (
                    <video src={banner.mediaUrl} autoPlay loop muted playsInline className={mediaCls} />
                  ) : (
                    <img
                      src={banner.mediaUrl}
                      alt={banner.title || 'Quảng cáo'}
                      className={mediaCls}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </a>
                {visible.length > 1 && (
                  <button onClick={() => dismiss(banner.id)} title="Đóng banner này"
                    className="hidden md:flex absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-black rounded-full items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={11} className="text-white" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Banner "top" trên PC: nằm trong thanh header cố định → luôn ở trên cùng web, cuộn vẫn đi theo.
  if (position === 'top' && inHeader) {
    const cols = Math.min(visible.length, 4);
    // Hàng banner trong suốt: không nền đen, không viền, không nút X — ảnh lấp kín ô
    return (
      <div className={`hidden md:grid gap-3 px-3 pt-2 max-w-[1400px] mx-auto ${className}`}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {visible.slice(0, 4).map(banner => (
          <a key={banner.id} href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title}
            className="block w-full overflow-hidden rounded-lg">
            {banner.mediaType === 'mp4' ? (
              <video src={banner.mediaUrl} autoPlay loop muted playsInline className="block w-full h-auto cursor-pointer" />
            ) : (
              <img src={banner.mediaUrl} alt={banner.title || 'Quảng cáo'}
                className="block w-full h-auto cursor-pointer"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            )}
          </a>
        ))}
      </div>
    );
  }

  // ── Banner trong trang (top/middle/bottom/under_video).
  // Điện thoại: xếp dọc như cũ. PC (≥768px): banner "top" đã chuyển lên header nên ẩn ở đây,
  // các vị trí khác: 2 banner nằm ngang cạnh nhau trên 1 hàng.
  const hideOnPc = position === 'top' ? 'md:hidden' : '';
  return (
    <div className={`grid grid-cols-1 gap-2 w-full ${visible.length > 1 ? 'md:grid-cols-2 md:gap-3 md:max-w-[1400px]' : 'md:max-w-[760px]'} md:mx-auto ${className} ${hideOnPc}`}>
      {visible.map(banner => (
        <div key={banner.id} className="relative w-full group overflow-hidden rounded-xl md:border md:border-slate-700/60">
          <a
            href={banner.linkUrl}
            target="_blank"
            rel="noopener"
            className="block w-full"
            title={banner.title}
          >
            {banner.mediaType === 'mp4' ? (
              <video
                src={banner.mediaUrl}
                autoPlay loop muted playsInline
                className="w-full h-auto max-h-20 sm:max-h-24 md:max-h-none object-contain rounded-xl md:rounded-none cursor-pointer bg-black/20"
              />
            ) : (
              <img
                src={banner.mediaUrl}
                alt={banner.title || 'Quảng cáo'}
                className="w-full h-auto max-h-20 sm:max-h-24 md:max-h-none object-contain rounded-xl md:rounded-none cursor-pointer bg-black/20"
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
            className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            title="Đóng quảng cáo"
          >
            <X size={12} className="text-white" />
          </button>
        </div>
      ))}
    </div>
  );
}
