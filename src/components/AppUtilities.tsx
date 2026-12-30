import React, { useEffect, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { ArrowUp, WifiOff, Wifi } from 'lucide-react';
import { cn } from '../lib/utils';

/** Thanh tiến trình mảnh ở đỉnh màn hình khi đang tải trang (dùng làm fallback của Suspense) */
export function RouteFallback() {
  return (
    <>
      <div className="dp-route-progress" />
      <div className="min-h-[60vh]" />
    </>
  );
}

/** Nút về đầu trang + báo mất mạng + cuộn lên đầu khi đổi trang */
export default function AppUtilities() {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const [show, setShow] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [backOnline, setBackOnline] = useState(false);

  // Đổi trang → lên đầu (trừ khi điều hướng bằng nút Back: trình duyệt tự khôi phục)
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    let ticking = false;
    const on = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { setShow(window.scrollY > 900); ticking = false; });
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    const up = () => { setOnline(true); setBackOnline(true); setTimeout(() => setBackOnline(false), 2500); };
    const down = () => setOnline(false);
    window.addEventListener('online', up); window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const hidden = pathname.startsWith('/watch') || pathname.startsWith('/tin-nhan') || pathname.startsWith('/daophim/admin');

  return (
    <>
      {!hidden && (
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Về đầu trang"
          className={cn('dp-totop fixed z-[44] right-4 md:right-6 bottom-[calc(env(safe-area-inset-bottom)+150px)] md:bottom-24 w-11 h-11 rounded-full bg-slate-800/90 border border-white/10 text-white shadow-xl backdrop-blur flex items-center justify-center transition-all duration-300 hover:bg-[var(--primary)] hover:text-[var(--on-primary)]',
            show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none')}>
          <ArrowUp size={19} />
        </button>
      )}
      {(!online || backOnline) && (
        <div className={cn('fixed left-1/2 -translate-x-1/2 z-[10070] top-3 px-4 py-2 rounded-full text-sm font-bold shadow-2xl flex items-center gap-2 dp-pop',
          online ? 'bg-green-600 text-white' : 'bg-slate-800 text-amber-300 border border-amber-500/40')} style={online ? { color: '#fff' } : undefined} role="status">
          {online ? <><Wifi size={15} />Đã kết nối lại</> : <><WifiOff size={15} />Mất kết nối mạng — đang dùng dữ liệu đã tải</>}
        </div>
      )}
    </>
  );
}
