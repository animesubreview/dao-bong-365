// ─── Popunder ────────────────────────────────────────────────────────────────
// Cấu hình ở src/lib/popunder.ts. Miễn QC: admin, VIP còn hạn (và mọi tài khoản đăng nhập nếu admin bật).
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { usePopunderConfig, canOpenNow, markOpened, isExcludedPath, isMobileDevice, sessionStart, PopunderConfig } from '../lib/popunder';
import { isVipActive, useVipStatus } from '../lib/vip';

/** Mở link QC ở tab mới rồi cố đưa trang phim lên lại phía trước */
function openUnder(url: string): boolean {
  let w: Window | null = null;
  try { w = window.open(url, '_blank'); } catch { w = null; }
  if (!w) return false;               // bị trình chặn popup chặn → không tính lượt
  try { w.opener = null; } catch {}   // trang QC không điều khiển ngược được tab của mình
  try { w.blur(); window.focus(); } catch {}
  return true;
}

/** Liên kết nội bộ dùng được cho kiểu "tab QC nằm sau": cùng web, mở trong tab hiện tại, không phải tải file */
function internalLink(t: Element | null, e: MouseEvent): HTMLAnchorElement | null {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null; // người xem tự mở tab mới → để yên
  const a = t?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || a.hasAttribute('download')) return null;
  const tg = (a.getAttribute('target') || '').toLowerCase();
  if (tg && tg !== '_self') return null;
  let u: URL; try { u = new URL(a.href, location.href); } catch { return null; }
  if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return null;
  if (u.pathname === location.pathname && u.search === location.search) return null; // chỉ đổi #hash
  return a;
}

/** Chèn mã popunder của mạng QC (chạy được cả <script src> lẫn script viết sẵn) */
function injectNetworkScript(html: string) {
  if ((window as any).__dpPopunderInjected) return;
  (window as any).__dpPopunderInjected = true;
  const tpl = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  tpl.body.querySelectorAll('script').forEach(old => {
    const s = document.createElement('script');
    for (const a of Array.from(old.attributes)) s.setAttribute(a.name, a.value);
    s.text = old.textContent || '';
    s.setAttribute('data-dp-popunder', '');
    document.body.appendChild(s);
  });
}

function deviceAllowed(cfg: PopunderConfig) {
  const mobile = isMobileDevice();
  return mobile ? cfg.mobile : cfg.desktop;
}

export default function Popunder() {
  const cfg = usePopunderConfig();
  const { profile, loading, noAds } = useVipStatus();
  const { pathname } = useLocation();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  useEffect(() => { sessionStart(); }, []);

  const exempt = noAds || (!!profile && (profile.role === 'admin' || isVipActive(profile.vipExpiry) || !!cfg?.skipLoggedIn));
  const ready = !!cfg && cfg.enabled && !loading && !exempt && deviceAllowed(cfg);

  // ── Chế độ link: tự mở khi người xem bấm ──
  useEffect(() => {
    if (!ready || !cfg || cfg.mode !== 'link' || !cfg.links.length) return;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (isExcludedPath(cfg, pathRef.current)) return;
      const t = e.target as Element | null;
      if (cfg.skipPlayer && t?.closest?.('[data-dp-player], video, iframe, .plyr')) return;
      if (t?.closest?.('[data-no-popunder]')) return;
      const url = cfg.links[Math.floor(Math.random() * cfg.links.length)];
      if (cfg.openStyle === 'under') {
        // Popunder thật: trang người xem muốn tới mở ở tab mới (hiện ngay trước mặt), tab này chuyển sang QC (nằm phía sau)
        const a = internalLink(t, e);
        if (!a || !canOpenNow(cfg)) return;
        let w: Window | null = null;
        try { w = window.open(a.href, '_blank'); } catch { w = null; }
        if (!w) return;                 // bị chặn popup → để liên kết chạy bình thường, không QC
        e.preventDefault(); e.stopPropagation(); // không để router chuyển trang ở tab cũ
        try { w.opener = null; } catch {}
        markOpened();
        setTimeout(() => { location.href = url; }, 60);
        return;
      }
      if (!canOpenNow(cfg)) return;
      if (openUnder(url)) markOpened();
    };
    document.addEventListener('click', onClick, true); // capture: chạy trước ClickAd
    return () => document.removeEventListener('click', onClick, true);
  }, [ready, cfg]);

  // ── Chế độ script: chèn mã mạng QC 1 lần, sau thời gian chờ, ngoài các trang loại trừ ──
  useEffect(() => {
    if (!ready || !cfg || cfg.mode !== 'script' || !cfg.script.trim()) return;
    if (isExcludedPath(cfg, pathname)) return;
    const wait = Math.max(0, cfg.delaySec * 1000 - (Date.now() - sessionStart()));
    const t = setTimeout(() => { try { injectNetworkScript(cfg.script); } catch {} }, wait);
    return () => clearTimeout(t);
  }, [ready, cfg, pathname]);

  return null;
}
