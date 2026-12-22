/* ════════════════════════════════════════════════════════════════════
   Sự kiện Năm Mới 2027: popup đếm ngược + tặng thẻ cào, dải đếm ngược ở trang chủ,
   pháo hoa lúc giao thừa. Nội dung chỉnh ở Admin → Sự kiện năm mới.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { X, Gift, PartyPopper, Clock, ChevronRight } from 'lucide-react';
import {
  NY_TARGET, NY_FROM, NY_TO, NY_OPEN_EVENT, nyPhase, splitTime, useNow, useNyConfig, openNyEvent,
  type NyConfig, type NyPhase, type NyPrize,
} from '../lib/newYearEvent';
import { holdPopupGate, releasePopupGate } from '../lib/popupGate';
import { isLiteDevice } from '../lib/perf';

const pad = (n: number) => String(n).padStart(2, '0');
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ─── Pháo hoa (canvas nhẹ, tự dừng khi đóng) ─── */
export function Fireworks({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || reduceMotion()) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const lite = isLiteDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 2);
    let w = 0, h = 0, raf = 0, last = 0, nextBurst = 0;
    const COLORS = ['#ffd166', '#ff6b6b', '#4ade80', '#60a5fa', '#f472b6', '#fde68a', '#ffffff'];
    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number };
    const ps: P[] = [];
    const size = () => { const b = cv.getBoundingClientRect(); w = b.width; h = b.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const burst = () => {
      const x = w * (0.15 + Math.random() * 0.7), y = h * (0.12 + Math.random() * 0.35);
      const c = COLORS[(Math.random() * COLORS.length) | 0], n = lite ? 34 : 60;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = 1.2 + Math.random() * 2.6;
        ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 55 + Math.random() * 35, c: Math.random() < .2 ? '#fff' : c, r: 1.2 + Math.random() * 1.4 });
      }
    };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 15) return; last = t;
      if (t > nextBurst) { burst(); nextBurst = t + 450 + Math.random() * 700; }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.life++; p.vy += 0.035; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy;
        const k = 1 - p.life / p.max;
        if (k <= 0) { ps.splice(i, 1); continue; }
        ctx.globalAlpha = k; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + k * 0.6), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} className={`pointer-events-none ${className}`} aria-hidden />;
}

/* ─── Ô số lật ─── */
function Unit({ v, label, size }: { v: number; label: string; size: 'lg' | 'sm' }) {
  return (
    <div className={`ny-box ny-box-${size}`}>
      <div className="ny-num"><span key={v} className="ny-flip">{pad(v)}</span></div>
      <div className="ny-lab">{label}</div>
    </div>
  );
}

export function Countdown({ now, size = 'lg' }: { now: number; size?: 'lg' | 'sm' }) {
  const t = splitTime(NY_TARGET - now);
  return (
    <div className={`ny-count ${t.total <= 60 ? 'is-final' : ''}`} role="timer" aria-label={`Còn ${t.d} ngày ${t.h} giờ ${t.m} phút ${t.s} giây tới năm ${NY_TO}`}>
      <Unit v={t.d} label="Ngày" size={size} />
      <span className="ny-colon" aria-hidden>:</span>
      <Unit v={t.h} label="Giờ" size={size} />
      <span className="ny-colon" aria-hidden>:</span>
      <Unit v={t.m} label="Phút" size={size} />
      <span className="ny-colon" aria-hidden>:</span>
      <Unit v={t.s} label="Giây" size={size} />
    </div>
  );
}

/* ─── Thẻ cào ─── */
function ScratchCard({ p, i }: { p: NyPrize; i: number }) {
  return (
    <div className={`ny-card ny-card-${i % 4}`} style={{ animationDelay: `${0.15 + i * 0.07}s` }}>
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-black tracking-[.18em] opacity-85">THẺ CÀO</span>
        <span className="ny-chip" aria-hidden />
      </div>
      <div className="ny-valrow">
        <div className={`ny-val ${p.value.length > 5 ? 'is-long' : ''}`} title={p.label}>{p.value}</div>
        {p.qty && <span className="ny-qty" title={`${p.qty} giải`}>×{p.qty}</span>}
      </div>
      <div className="ny-scratch"><span>CÀO NGAY</span></div>
    </div>
  );
}

/* ─── Nội dung popup (dùng cả cho xem trước trong Admin) ─── */
export function NewYearCard({ cfg, phase, now, onClose, preview }: {
  cfg: NyConfig; phase: NyPhase; now: number; onClose?: () => void; preview?: boolean;
}) {
  const celebrate = phase === 'celebrate';
  const [showRules, setShowRules] = useState(false);
  return (
    <div className={`ny-pop ${celebrate ? 'is-celebrate' : ''} ${preview ? 'is-preview' : ''}`}>
      <div className="ny-glow" aria-hidden />
      <div className="ny-stars" aria-hidden />
      {celebrate && <Fireworks className="absolute inset-0 w-full h-full" />}
      {onClose && (
        <button onClick={onClose} className="ny-close" aria-label="Đóng"><X size={18} /></button>
      )}

      <div className="relative px-5 sm:px-7 pt-6 pb-5 sm:pb-6 text-center">
        <span className="ny-badge">{celebrate ? <PartyPopper size={13} /> : <Gift size={13} />} {celebrate ? 'CHÚC MỪNG NĂM MỚI' : 'SỰ KIỆN NĂM MỚI'}</span>

        {celebrate ? (
          <div className="ny-years is-celebrate mt-4"><span className="ny-new">{NY_TO}</span></div>
        ) : (
          <div className="ny-years mt-3" aria-label={`${NY_FROM} sang ${NY_TO}`}>
            <span className="ny-old">{NY_FROM}</span>
            <span className="ny-arrow" aria-hidden>→</span>
            <span className="ny-new">{NY_TO}</span>
          </div>
        )}

        <h2 className="ny-title">{celebrate ? `Chúc Mừng Năm Mới ${NY_TO}!` : cfg.title}</h2>
        <p className="ny-sub">
          {celebrate ? 'Cảm ơn bạn đã đồng hành cùng Đảo Phim. Chúc bạn một năm mới thật nhiều niềm vui, sức khoẻ và may mắn!' : cfg.subtitle}
        </p>

        {!celebrate && <div className="mt-4"><Countdown now={now} /></div>}

        {cfg.prizes.length > 0 && (
          <div className="mt-5">
            <div className="ny-sec-title"><Gift size={14} /> {celebrate ? 'Giải thưởng thẻ cào' : 'Quà tặng thẻ cào'}</div>
            <div className={`ny-cards ${cfg.prizes.length <= 3 ? 'is-few' : ''}`}>
              {cfg.prizes.map((p, i) => <ScratchCard key={i} p={p} i={i} />)}
            </div>
          </div>
        )}

        {cfg.rules.length > 0 && !celebrate && (
          <div className="mt-4 text-left">
            <button type="button" onClick={() => setShowRules(v => !v)} className="ny-rules-btn" aria-expanded={showRules}>
              Thể lệ tham gia <ChevronRight size={14} className={`transition-transform ${showRules ? 'rotate-90' : ''}`} />
            </button>
            {showRules && (
              <ol className="ny-rules">{cfg.rules.map((r, i) => <li key={i}><span>{i + 1}</span>{r}</li>)}</ol>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          {cfg.joinUrl && (
            <a href={cfg.joinUrl} target="_blank" rel="noopener noreferrer" className="ny-cta w-full sm:flex-1">
              <Gift size={18} /> {celebrate ? 'Xem kết quả trao thưởng' : cfg.joinLabel}
            </a>
          )}
          {onClose && <button onClick={onClose} className="ny-later">{celebrate ? 'Vào xem phim' : 'Để sau'}</button>}
        </div>

        <p className="ny-foot"><Clock size={12} /> Giao thừa 00:00 · 01/01/{NY_TO} (giờ Việt Nam)</p>
      </div>
    </div>
  );
}

/* ─── Popup: tự hiện 1 lần mỗi phiên khi vào web ─── */
const BLOCKED = /^\/(watch|watch-manual|watch-room|daophim|auth|tin-nhan|shorts)(\/|$)/;
const seenKey = (ph: NyPhase) => `dp_ny${NY_TO}_seen_${ph}`;
const wasSeen = (ph: NyPhase) => { try { return sessionStorage.getItem(seenKey(ph)) === '1'; } catch { return false; } };

export default function NewYearEvent() {
  const { cfg, loaded } = useNyConfig();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const now = useNow(true);
  const phase = nyPhase(cfg, now);

  // Giữ chỗ ngay từ đầu để popup khác không chen lên trước
  const held = useRef(false);
  useState(() => {
    const ph: NyPhase = Date.now() < NY_TARGET ? 'countdown' : 'celebrate';
    if (!BLOCKED.test(location.pathname) && !wasSeen(ph)) { holdPopupGate('ny'); held.current = true; }
    return 0;
  });
  const release = () => { if (held.current) { held.current = false; releasePopupGate('ny'); } };

  // Quyết định hiện khi đã có cấu hình thật
  useEffect(() => {
    if (!loaded || open) return;
    if (phase === 'off' || wasSeen(phase)) { release(); return; }
    if (BLOCKED.test(pathname)) return;           // đang xem phim: đợi sang trang khác
    if (!held.current) { holdPopupGate('ny'); held.current = true; }
    const t = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, phase, pathname]);

  // Mở lại từ dải trang chủ
  useEffect(() => {
    const f = () => { setClosing(false); setOpen(true); };
    window.addEventListener(NY_OPEN_EVENT, f);
    return () => window.removeEventListener(NY_OPEN_EVENT, f);
  }, []);

  useEffect(() => () => release(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    try { sessionStorage.setItem(seenKey(phase), '1'); } catch { /* */ }
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); release(); }, 260);
  };

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || phase === 'off') return null;
  return createPortal(
    <div className={`ny-overlay ${closing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={cfg.title}>
      <div className="absolute inset-0" onClick={close} />
      <div className="ny-dialog">
        <NewYearCard cfg={cfg} phase={phase} now={now} onClose={close} />
      </div>
    </div>,
    document.body,
  );
}

/* ─── Dải đếm ngược ở trang chủ ─── */
export function NewYearBanner() {
  const { cfg } = useNyConfig();
  const now = useNow(true);
  const phase = nyPhase(cfg, now);
  if (phase === 'off') return null;
  const celebrate = phase === 'celebrate';
  return (
    <div role="button" tabIndex={0} onClick={openNyEvent} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNyEvent(); } }}
      className={`ny-banner ${celebrate ? 'is-celebrate' : ''}`} aria-label="Xem sự kiện năm mới">
      <div className="ny-glow" aria-hidden />
      <div className="ny-stars" aria-hidden />
      <div className="ny-banner-head relative flex items-center gap-3 min-w-0 md:flex-1">
        <span className="ny-banner-ico">{celebrate ? <PartyPopper size={22} /> : <Gift size={22} />}</span>
        <div className="min-w-0 text-left">
          <div className="ny-banner-kicker">{celebrate ? 'CHÚC MỪNG NĂM MỚI' : `ĐẾM NGƯỢC ${NY_FROM} → ${NY_TO}`}</div>
          <div className="ny-banner-title">{celebrate ? `Năm mới ${NY_TO} an khang, xem phim thật vui! 🎉` : 'Sự kiện tặng thẻ cào đón năm mới'}</div>
        </div>
      </div>
      {!celebrate && <div className="ny-banner-count relative"><Countdown now={now} size="sm" /></div>}
      <span className="ny-banner-cta relative">{celebrate ? 'Xem kết quả' : 'Xem quà'} <ChevronRight size={16} /></span>
    </div>
  );
}
