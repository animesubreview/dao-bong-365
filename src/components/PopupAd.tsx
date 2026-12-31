import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { collection, doc, query, orderBy } from '../lib/firestore-compat';
import { db } from '../lib/firebase';
import { addDoc, updateDoc, deleteDoc } from '../lib/firestoreGuard';
import { useVipStatus } from '../lib/vip';
import { fetchCollectionCached, invalidateCache } from '../lib/publicCache';
import { whenPopupGateFree } from '../lib/popupGate';

export interface PopupAdData {
  id: string;
  title: string;
  mediaUrl: string;
  mediaType: 'gif' | 'mp4' | 'image';
  linkUrl: string;
  active: boolean;
  createdAt: number;
}

const COL = 'popup_ads';

// ── Firestore CRUD ────────────────────────────────────────────────────────────
export async function createPopupAd(data: Omit<PopupAdData, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, COL), { ...data, createdAt: Date.now() });
  invalidateCache(COL);
  return ref.id;
}

export async function updatePopupAd(id: string, data: Partial<PopupAdData>) {
  await updateDoc(doc(db, COL, id), data);
  invalidateCache(COL);
}

export async function deletePopupAd(id: string) {
  await deleteDoc(doc(db, COL, id));
  invalidateCache(COL);
}

// ── Popup "Đối tác tài trợ" ──────────────────────────────────────────────────
// Hiện 1 lần mỗi phiên khi mở web, đặt ở Header nên có mặt trên mọi trang.
// Lấy TẤT CẢ banner đang bật trong mục "Popup quảng cáo" (tối đa MAX_ITEMS), xếp lưới 2–3 cột,
// nhiều quá chiều cao màn hình thì cuộn được trong hộp.
const MAX_ITEMS = 12;
const SEEN_KEY = 'dp_sponsor_popup_seen';
let claimed = false; // chỉ 1 nơi trên trang được hiện popup (Header + trang phim không hiện đôi)

type Item = { id: string; title: string; mediaUrl: string; mediaType: string; linkUrl: string };

export default function PopupAd(_props: { movieKey?: string }) {
  const { noAds: isVip, loading: vipLoading } = useVipStatus();
  const [items, setItems] = useState<Item[]>([]);
  const [show, setShow] = useState(false);
  const [mine] = useState(() => {
    if (claimed) return false;
    claimed = true;
    return true;
  });

  useEffect(() => {
    if (!mine) return;
    try { if (sessionStorage.getItem(SEEN_KEY) === '1') return; } catch {}
    let cancelled = false;
    let stopWait = () => {};
    fetchCollectionCached<PopupAdData>(COL, COL, [orderBy('createdAt', 'desc')]).catch(() => [] as PopupAdData[]).then(pops => {
      if (cancelled) return;
      const list = pops.filter(a => a.active && a.mediaUrl).slice(0, MAX_ITEMS);
      if (!list.length) return;
      setItems(list);
      // Popup sự kiện năm mới đang hiện thì đợi nó đóng rồi mới hiện
      setTimeout(() => { if (!cancelled) stopWait = whenPopupGateFree(() => { if (!cancelled) setTimeout(() => { if (!cancelled) setShow(true); }, 400); }); }, 800);
    });
    return () => { cancelled = true; stopWait(); };
  }, [mine]);

  const close = () => {
    setShow(false);
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch {}
  };

  if (!mine || !show || isVip || vipLoading || !items.length) return null;

  const n = items.length;
  const wide = n >= 5;                       // từ 5 banner: PC/tablet xếp 3 cột cho gọn
  const cols = n === 1 ? 'grid-cols-1' : wide ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2';
  // Số lẻ (3, 5…) trên lưới 2 cột: banner cuối nằm giữa thay vì lệch trái
  const lone = n > 1 && n % 2 === 1;

  // Gắn thẳng vào <body> để không bị Header (có hiệu ứng mờ/z-index riêng) giới hạn lớp hiển thị
  return createPortal(
    <div className="fixed inset-0 z-[10090] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={close} />
      <div className={`relative w-full ${wide ? 'max-w-[460px] sm:max-w-[640px]' : 'max-w-[460px]'} max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-[#1c1f2b] border border-white/10 shadow-2xl shadow-black/70 overflow-hidden`}>
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-5 pb-3">
          <h3 className="text-white text-lg font-bold">Đối tác tài trợ</h3>
          <button
            onClick={close}
            title="Đóng"
            className="w-10 h-10 shrink-0 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X size={20} className="text-white" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] px-5 pb-5">
        <div className={`grid gap-3 ${cols}`}>
          {items.map((ad, i) => (
            <a
              key={ad.id}
              href={ad.linkUrl}
              target="_blank"
              rel="noopener"
              title={ad.title}
              onClick={close}
              className={`block overflow-hidden rounded-2xl bg-black/30 active:scale-[0.98] transition-transform ${lone && i === n - 1 ? `col-span-2 w-[calc(50%-0.375rem)] justify-self-center ${wide ? 'sm:col-span-1 sm:w-auto sm:justify-self-stretch' : ''}` : ''}`}
            >
              {ad.mediaType === 'mp4' ? (
                <video src={ad.mediaUrl} autoPlay loop muted playsInline className="w-full aspect-square object-cover" />
              ) : (
                <img
                  src={ad.mediaUrl}
                  alt={ad.title || 'Quảng cáo'}
                  className="w-full aspect-square object-cover"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              )}
            </a>
          ))}
        </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
