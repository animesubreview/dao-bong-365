/* ════════════════════════════════════════════════════════════════════
   Thanh điều hướng dưới (điện thoại) v2 — "dock" kính mờ nổi:
   Trang chủ · Xem TV · Thư viện · Truyện · Tài khoản (thanh phẳng kiểu auraflix)
   - Tự ẩn khi cuộn xuống, hiện lại khi cuộn lên (đọc thoáng hơn)
   - Ô sáng trượt theo mục đang chọn, rung nhẹ khi chạm (máy hỗ trợ)
   - Chấm đỏ ở "Tôi" khi có tin nhắn / lời mời kết bạn mới
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Tv, Library, BookOpen, CircleUserRound } from 'lucide-react';
import { useSocial } from '../lib/social';

type Item = { to: string; label: string; Icon: typeof Home; match: (p: string) => boolean; center?: boolean };

const ITEMS: Item[] = [
  { to: '/', label: 'Trang chủ', Icon: Home, match: p => p === '/' },
  { to: '/tv-truc-tuyen', label: 'Xem TV', Icon: Tv, match: p => p.startsWith('/tv-truc-tuyen') || p.startsWith('/truc-tiep') },
  { to: '/thu-vien', label: 'Thư viện', Icon: Library, match: p => p.startsWith('/thu-vien') || p === '/favorites' || p === '/history' },
  { to: '/truyen-tranh', label: 'Truyện', Icon: BookOpen, match: p => p.startsWith('/truyen-tranh') },
  { to: '/profile', label: 'Tài khoản', Icon: CircleUserRound, match: p => p === '/profile' || p === '/auth' || p.startsWith('/account') || p.startsWith('/ban-be') || p.startsWith('/profile/') },
];

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const social = useSocial();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const dy = y - lastY.current;
        if (Math.abs(dy) > 6) { setHidden(dy > 0 && y > 140); lastY.current = y; }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => { setHidden(false); lastY.current = window.scrollY; }, [pathname]);

  if (pathname.startsWith('/tin-nhan/') || pathname.startsWith('/watch')) return null;

  const active = ITEMS.findIndex(i => i.match(pathname));
  const badge = (social.unread || 0) + (social.incoming?.length || 0);

  const go = (it: Item) => {
    try { navigator.vibrate?.(8); } catch { /* bỏ qua */ }
    if (it.match(pathname)) window.scrollTo({ top: 0, behavior: 'smooth' });
    else navigate(it.to);
  };

  return (
    <nav
      aria-label="Điều hướng chính"
      className={`v2-dock-wrap af-dock md:hidden ${hidden ? 'is-hidden' : ''}`}
    >
      <div className="v2-dock">
        {active >= 0 && !ITEMS[active].center && (
          <span className="v2-dock-glow" style={{ transform: `translateX(${active * 100}%)` }} aria-hidden />
        )}
        {ITEMS.map((it, i) => {
          const on = i === active;
          if (it.center) {
            return (
              <button key={it.to} onClick={() => go(it)} aria-label={it.label} className="v2-dock-item">
                <span className={`v2-dock-fab ${on ? 'is-on' : ''}`}><it.Icon size={22} strokeWidth={2.4} /></span>
              </button>
            );
          }
          return (
            <button key={it.to} onClick={() => go(it)} aria-label={it.label} aria-current={on ? 'page' : undefined}
              className={`v2-dock-item ${on ? 'is-on' : ''}`}>
              <span className="relative">
                <it.Icon size={21} strokeWidth={on ? 2.5 : 2} />
                {it.to === '/profile' && badge > 0 && <span className="v2-dock-badge">{badge > 9 ? '9+' : badge}</span>}
              </span>
              <span className="v2-dock-label">{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
