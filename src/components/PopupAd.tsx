import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { collection, doc, query, orderBy } from '../lib/firestore-compat';
import { db } from '../lib/firebase';
import { addDoc, updateDoc, deleteDoc } from '../lib/firestoreGuard';
import { useVipStatus } from '../lib/vip';
import { fetchCollectionCached, invalidateCache } from '../lib/publicCache';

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
// Lấy các banner trong mục "Popup quảng cáo" (tối đa 2, hiện cùng lúc cạnh nhau).
// Nếu chưa có popup nào đang bật thì dùng tạm 2 banner ở vị trí "Popup Đối tác tài trợ".
const SEEN_KEY = 'dp_sponsor_popup_seen';
let claimed = false; // chỉ 1 nơi trên trang được hiện popup (Header + trang phim không hiện đôi)

type Item = { id: string; title: string; mediaUrl: string; mediaType: string; linkUrl: string };

export default function PopupAd(_props: { movieKey?: string }) {
  const { isVip, loading: vipLoading } = useVipStatus();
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
    Promise.all([
      fetchCollectionCached<PopupAdData>(COL, COL, [orderBy('createdAt', 'desc')]).catch(() => [] as PopupAdData[]),
      fetchCollectionCached<any>('ad_banners', 'ad_banners', [orderBy('createdAt', 'desc')]).catch(() => [] as any[]),
    ]).then(([pops, banners]) => {
      if (cancelled) return;
      const fromPopups = pops.filter(a => a.active);
      const fromSticky = banners.filter((b: any) => b.active && b.position === 'sticky');
      const list = (fromPopups.length ? fromPopups : fromSticky).slice(0, 2);
      if (!list.length) return;
      setItems(list);
      setTimeout(() => { if (!cancelled) setShow(true); }, 800);
    });
    return () => { cancelled = true; };
  }, [mine]);

  const close = () => {
    setShow(false);
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch {}
  };

  if (!mine || !show || isVip || vipLoading || !items.length) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={close} />
      <div className="relative w-full max-w-[460px] rounded-3xl bg-[#1c1f2b] border border-white/10 shadow-2xl shadow-black/70 overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
          <h3 className="text-white text-lg font-bold">Đối tác tài trợ</h3>
          <button
            onClick={close}
            title="Đóng"
            className="w-10 h-10 shrink-0 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X size={20} className="text-white" />
          </button>
        </div>
        <div className={`grid gap-3 px-5 pb-5 ${items.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {items.map(ad => (
            <a
              key={ad.id}
              href={ad.linkUrl}
              target="_blank"
              rel="noopener"
              title={ad.title}
              onClick={close}
              className="block overflow-hidden rounded-2xl bg-black/30 active:scale-[0.98] transition-transform"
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
  );
}
