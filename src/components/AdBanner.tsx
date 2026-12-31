import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  const { noAds: isVip, loading: vipLoading } = useVipStatus();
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
    return (
      <div className={`relative w-full bg-black ${className}`}>
        {/* Điện thoại: 1 dải banner mỏng, nhiều banner thì lần lượt chuyển */}
        <div className="md:hidden">
          <BannerRotator banners={visible} variant="header-m" onDismiss={dismiss} />
        </div>
        {/* PC: tất cả banner header, 4 banner/hàng, nhiều thì tự chuyển lượt */}
        <div className="hidden md:block">
          <BannerRotator banners={visible} variant="header" onDismiss={dismiss} />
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

  // ── Banner catfish (sticky) dính cuối màn hình — mọi trang, cả PC lẫn Mobile. Xem <Catfish/> bên dưới.
  if (position === 'sticky') {
    if (allClosed) return null;
    return <Catfish banners={visible} onDismiss={dismiss} onCloseAll={() => setAllClosed(true)} className={className} />;
  }

  // ── Banner "top" trên PC: nằm trong thanh header cố định → luôn ở trên cùng web, cuộn vẫn đi theo.
  if (position === 'top' && inHeader) {
    return (
      <div className={`hidden md:block ${className}`}>
        <BannerRotator banners={visible} variant="top" onDismiss={dismiss} />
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


// ═══ Catfish ═════════════════════════════════════════════════════════════════
// ĐIỆN THOẠI: giữ nguyên kiểu cũ (xếp chồng dọc, hiện tất cả). Phần dưới đây chỉ áp dụng cho MÁY TÍNH.
// Mọi banner cùng 1 ô tỉ lệ 728×90 (ảnh khác cỡ thì nằm giữa ô) → thẳng hàng, không lệch.
// Tự chọn số cột (máy tính tối đa 4, điện thoại 1–2) sao cho:
//   · mỗi banner không nhỏ hơn mức đọc được (máy tính ≥ 40px; điện thoại 1 cột ≥ 40px, 2 cột ≥ 17px)
//   · cả khối không cao quá ~24% màn hình (máy tính) / ~34% (điện thoại) → không che hết web
//   · điện thoại ưu tiên hiện đủ mọi banner cùng lúc (chuyển 2 cột trước khi phải chuyển lượt)
// Nhiều banner hơn số ô vừa khung → tự chuyển lượt mỗi 6 giây (rê chuột vào thì dừng),
// nên banner nào cũng được hiện, không cái nào bị cắt/khuất.
// Chiều cao khối được ghi vào biến CSS --dp-catfish-h → cuối trang chừa đủ chỗ, nội dung không bị che.
const CF_RATIO = 90 / 728;

function catfishLayout(n: number, vw: number, vh: number) {
  const mobile = vw < 768;
  const avail = Math.max(240, (mobile ? vw - 20 : Math.min(vw - 32, 1480)) - 2);
  // Điện thoại: hiện ĐỦ mọi banner cùng lúc — ít thì 1 cột, nhiều thì 2 cột (khối tối đa ~1/3 màn hình)
  const cap = vh * (mobile ? 0.34 : 0.24);
  const maxCols = mobile ? Math.min(2, n) : Math.min(4, n);
  let best: { cols: number; rows: number; per: number; pages: number; cellW: number; cellH: number } | null = null;
  for (let cols = 1; cols <= Math.max(1, maxCols); cols++) {
    const cellW = Math.min(728, (avail - (cols - 1)) / cols);
    const cellH = cellW * CF_RATIO;
    const minH = mobile ? (cols === 1 ? 40 : 17) : 40;
    if (cellH < minH && cols > 1) continue;
    const rows = Math.max(1, Math.min(Math.ceil(n / cols), Math.floor(cap / cellH)));
    const per = rows * cols, pages = Math.ceil(n / per);
    // ưu tiên: ít lượt chuyển nhất → banner to hơn
    if (!best || pages < best.pages || (pages === best.pages && cellH > best.cellH)) best = { cols, rows, per, pages, cellW, cellH };
  }
  return best!;
}

function useViewport() {
  const get = () => ({ w: typeof window === 'undefined' ? 1280 : window.innerWidth, h: typeof window === 'undefined' ? 800 : window.innerHeight });
  const [vp, setVp] = useState(get);
  useEffect(() => {
    let t = 0;
    const on = () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => setVp(get())); };
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('resize', on); cancelAnimationFrame(t); };
  }, []);
  return vp;
}

function Catfish({ banners, onDismiss, onCloseAll, className = '' }: {
  banners: AdBannerData[]; onDismiss: (id: string) => void; onCloseAll: () => void; className?: string;
}) {
  const { w, h } = useViewport();
  const mobile = w < 768;
  const L = catfishLayout(banners.length, w, h);
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const cur = page % L.pages;

  // Tự chuyển lượt khi không vừa 1 khung
  useEffect(() => {
    if (L.pages < 2 || hover) return;
    const t = setInterval(() => setPage(p => p + 1), 6000);
    return () => clearInterval(t);
  }, [L.pages, hover]);

  // Báo chiều cao khối cho trang chừa chỗ (+ nút về đầu trang đẩy lên trên)
  useLayoutEffect(() => {
    const el = boxRef.current; if (!el) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty('--dp-catfish-h', Math.ceil(el.getBoundingClientRect().height + 12) + 'px');
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => { ro?.disconnect(); root.style.removeProperty('--dp-catfish-h'); };
  }, [mobile]);

  // ── Điện thoại: giữ NGUYÊN kiểu cũ — mọi banner xếp chồng dọc, mỗi banner rộng hết màn hình, không chuyển lượt
  if (mobile) {
    const mediaCls = 'dp-catfish-media block w-full h-auto max-h-16 sm:max-h-20 mx-auto object-contain cursor-pointer';
    return (
      <div className={`fixed inset-x-0 bottom-[64px] z-[45] flex justify-center px-2.5 pb-1 pointer-events-none ${className}`}>
        <div ref={boxRef} className="dp-catfish relative w-full pointer-events-auto">
          <button
            onClick={onCloseAll}
            className="absolute -top-3 right-1 z-10 w-6 h-6 bg-black/85 hover:bg-red-600 rounded-full flex items-center justify-center border border-white/30 shadow-md transition-colors"
            title="Đóng tất cả quảng cáo" aria-label="Đóng quảng cáo"
          >
            <X size={14} className="text-white" />
          </button>
          <div className="dp-catfish-m border border-slate-700/60 rounded-2xl overflow-hidden shadow-[0_-6px_24px_rgba(0,0,0,0.55)] bg-black">
            {banners.map(banner => (
              <div key={banner.id} className="relative w-full bg-black/95 overflow-hidden flex items-center justify-center">
                <a href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title} className="flex items-center justify-center w-full">
                  {banner.mediaType === 'mp4' ? (
                    <video src={banner.mediaUrl} autoPlay loop muted playsInline className={mediaCls} />
                  ) : (
                    <img src={banner.mediaUrl} alt={banner.title || 'Quảng cáo'} className={mediaCls}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  )}
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const shown = banners.slice(cur * L.per, cur * L.per + L.per);
  // Số banner lẻ (không chia hết số cột) → mấy banner dư nằm giữa ở HÀNG TRÊN CÙNG, các hàng đầy xếp bên dưới
  const lead = shown.length > L.cols ? shown.length % L.cols : 0;
  const width = Math.ceil(L.cols * L.cellW + (L.cols - 1) + 2);

  return (
    <div className={`fixed inset-x-0 bottom-[64px] md:bottom-0 z-[45] flex justify-center px-2.5 pb-1 md:px-4 md:pb-2 pointer-events-none ${className}`}>
      <div ref={boxRef} className="dp-catfish relative pointer-events-auto max-w-full" style={{ width }}
        data-pages={L.pages} data-cols={L.cols}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <button
          onClick={onCloseAll}
          className="absolute -top-3 right-1 md:-top-3.5 md:-right-2 z-10 w-6 h-6 md:w-7 md:h-7 bg-black/85 hover:bg-red-600 rounded-full flex items-center justify-center border border-white/30 shadow-md transition-colors"
          title="Đóng tất cả quảng cáo" aria-label="Đóng quảng cáo"
        >
          <X size={14} className="text-white" />
        </button>
        <div key={cur} className="dp-catfish-grid border border-slate-700/60 rounded-2xl overflow-hidden shadow-[0_-6px_24px_rgba(0,0,0,0.55)] bg-black">
          {shown.map((banner, i) => (
            <React.Fragment key={banner.id}>
            {lead > 0 && i === lead && <div aria-hidden className="basis-full h-0 -mt-px" />}
            <div data-cf-cell="" className="dp-catfish-cell relative group bg-black overflow-hidden"
              style={{ width: `calc((100% - ${L.cols - 1}px) / ${L.cols})`, aspectRatio: '728 / 90' }}>
              <a href={banner.linkUrl} target="_blank" rel="noopener" title={banner.title} className="block w-full h-full">
                {banner.mediaType === 'mp4' ? (
                  <video src={banner.mediaUrl} autoPlay loop muted playsInline className="dp-catfish-media w-full h-full object-contain" />
                ) : (
                  <img src={banner.mediaUrl} alt={banner.title || 'Quảng cáo'} className="dp-catfish-media w-full h-full object-contain cursor-pointer"
                    onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />
                )}
              </a>
              {banners.length > 1 && (
                <button onClick={() => onDismiss(banner.id)} title="Đóng banner này" aria-label="Đóng banner này"
                  className="hidden md:flex absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-black rounded-full items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <X size={11} className="text-white" />
                </button>
              )}
            </div>
            </React.Fragment>
          ))}
        </div>
        {L.pages > 1 && (
          <div className="absolute -top-2.5 left-3 flex gap-1 px-1.5 py-1 rounded-full bg-black/80 border border-white/15" aria-hidden>
            {Array.from({ length: L.pages }).map((_, i) => (
              <button key={i} onClick={() => setPage(i)} tabIndex={-1}
                className={`h-1.5 rounded-full transition-all ${i === cur ? 'w-4 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


// ═══ Hàng banner trên cùng (header / top) ═══════════════════════════════════════
// Hiện HẾT banner trên 1 hàng ngang: banner tự thu nhỏ cho vừa (mỗi cái rộng ≥ ~190px, màn 1280px chứa được 6 banner).
// Nhiều hơn số ô → tự chuyển lượt mỗi 6 giây (rê chuột vào thì dừng, có chấm chỉ lượt).
// Lượt cuối thiếu banner thì lấy thêm từ đầu danh sách → luôn đầy ô, thanh header không đổi chiều cao.
// Điện thoại (header-m): dải mỏng 1 banner, lần lượt chuyển qua từng banner.
function BannerRotator({ banners, variant, onDismiss }: {
  banners: AdBannerData[]; variant: 'header' | 'top' | 'header-m'; onDismiss: (id: string) => void;
}) {
  const { w } = useViewport();
  const n = banners.length;
  // Máy tính: 1 hàng ngang, banner tự thu nhỏ để chen vừa hết (mỗi banner rộng ít nhất ~190px);
  // quá số đó mới chuyển lượt.
  const avail = variant === 'top' ? Math.min(w, 1400) - 24 : Math.min(w, 1920) - 12;
  const fit = Math.max(1, Math.floor((avail + 8) / (190 + 8)));
  const cols = variant === 'header-m' ? 1 : Math.min(n, fit);
  const rows = 1;
  const per = cols * rows, pages = Math.max(1, Math.ceil(n / per));
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState(false);
  const cur = page % pages;
  useEffect(() => {
    if (pages < 2 || hover) return;
    const t = setInterval(() => setPage(p => p + 1), 6000);
    return () => clearInterval(t);
  }, [pages, hover]);
  if (!n) return null;

  // Lượt cuối thiếu banner → lấy thêm từ đầu danh sách cho đủ ô (luôn đầy, thanh header không đổi chiều cao)
  const shown: AdBannerData[] = pages > 1
    ? Array.from({ length: per }, (_, i) => banners[(cur * per + i) % n])
    : banners;

  const media = (b: AdBannerData, cls: string) => b.mediaType === 'mp4'
    ? <video src={b.mediaUrl} autoPlay loop muted playsInline className={cls} />
    : <img src={b.mediaUrl} alt={b.title || 'Quảng cáo'} className={cls}
        onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />;

  const dots = pages > 1 && (
    <div className={`absolute z-[2] flex gap-1 px-1.5 py-1 rounded-full bg-black/75 border border-white/15 ${variant === 'header-m' ? 'left-1.5 top-1/2 -translate-y-1/2' : 'right-2 bottom-1'}`} aria-hidden>
      {Array.from({ length: pages }).map((_, i) => (
        <button key={i} tabIndex={-1} onClick={() => setPage(i)}
          className={`h-1.5 rounded-full transition-all ${i === cur ? 'w-4 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'}`} />
      ))}
    </div>
  );

  if (variant === 'header-m') {
    const b = shown[0];
    return (
      <div className="relative w-full h-9 overflow-hidden" data-pages={pages}>
        <a key={b.id} href={b.linkUrl} target="_blank" rel="noopener" title={b.title} className="dp-banner-fade flex items-center justify-center w-full h-full">
          {media(b, 'w-full h-full object-cover cursor-pointer')}
        </a>
        {dots}
        <button onClick={() => onDismiss(b.id)} title="Đóng quảng cáo" aria-label="Đóng quảng cáo"
          className="absolute top-1/2 -translate-y-1/2 right-1.5 w-5 h-5 bg-black/70 hover:bg-black rounded-full flex items-center justify-center">
          <X size={11} className="text-white" />
        </button>
      </div>
    );
  }

  const isTop = variant === 'top';
  return (
    <div className={`relative mx-auto ${isTop ? 'max-w-[1400px] px-3 pt-2' : 'max-w-[1920px] px-1.5 py-1.5'}`}
      data-pages={pages} data-rows={rows}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div key={cur} className={`dp-banner-fade grid ${isTop ? 'gap-2' : 'gap-1.5'}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {shown.map((b, i) => (
          <div key={b.id + '-' + i} data-top-cell="" className={`relative group overflow-hidden rounded-lg ${isTop ? '' : 'bg-black'}`} style={{ aspectRatio: '728 / 90' }}>
            <a href={b.linkUrl} target="_blank" rel="noopener" title={b.title} className="block w-full h-full">
              {media(b, `block w-full h-full object-contain cursor-pointer`)}
            </a>
            {!isTop && (
              <button onClick={() => onDismiss(b.id)} title="Đóng quảng cáo" aria-label="Đóng quảng cáo"
                className="absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={11} className="text-white" />
              </button>
            )}
          </div>
        ))}
      </div>
      {dots}
    </div>
  );
}
