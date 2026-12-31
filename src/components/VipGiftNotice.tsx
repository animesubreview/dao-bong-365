// ─── Thông báo "Admin Đảo Phim tặng VIP chặn quảng cáo" (theo đợt, vd: Năm Mới 2027) ───
// · Trước giờ bắt đầu (từ announceFrom): báo trước, có đếm ngược tới lúc bắt đầu.
// · Trong đợt: thành viên → "đã kích hoạt", đếm ngược tới lúc hết; khách → mời đăng nhập để nhận.
// · Mỗi trạng thái hiện tối đa 1 lần / ngày / trình duyệt; đợi popup sự kiện Năm Mới đóng rồi mới hiện.
// · Trong đợt, thành viên có nút nhỏ góc màn hình "Miễn QC · còn …" để mở lại thông báo.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Gift, Crown, ShieldCheck, X, Sparkles, LogIn, Clock } from 'lucide-react';
import { giftState, subscribeGift, giftPhase, fmtVn, VipGiftConfig } from '../lib/vipGift';
import { useVipStatus, isVipActive } from '../lib/vip';
import { holdPopupGate, releasePopupGate, whenPopupGateFree } from '../lib/popupGate';

export const VIP_GIFT_OPEN_EVENT = 'dp:open-vip-gift';
const BLOCKED = /^\/(watch|watch-manual|watch-room|daophim|auth|tin-nhan|shorts)(\/|$)/;
const vnDay = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

function useGift(): VipGiftConfig {
  const [, f] = useState(0);
  useEffect(() => subscribeGift(() => f(n => n + 1)), []);
  return giftState().cfg;
}
function useTick(on: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!on) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [on]);
  return now;
}
function hms(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000)), p = (n: number) => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return (d ? d + ' ngày ' : '') + `${p(h)}:${p(m)}:${p(s % 60)}`;
}
function durationText(c: VipGiftConfig) {
  const h = Math.round((c.endAt - c.startAt) / 3600000);
  return h % 24 === 0 ? `${h / 24} ngày` : `${h} giờ`;
}

export default function VipGiftNotice() {
  const cfg = useGift();
  const { profile, loading, giftActive } = useVipStatus();
  const { pathname } = useLocation();
  const now = useTick(true);
  const phase = giftPhase(cfg, now);
  const realVip = !!profile && (profile.role === 'admin' || isVipActive(profile.vipExpiry));
  const kind = phase === 'soon' ? 'soon' : phase === 'live' ? (giftActive ? (realVip ? 'live-vip' : 'live-ok') : 'live-guest') : 'off';
  const key = `dp_vipgift_${cfg.startAt}_${kind}_${vnDay()}`;
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const held = useRef(false);

  // Tự hiện (1 lần/ngày cho mỗi trạng thái)
  useEffect(() => {
    if (loading || kind === 'off' || !cfg.showPopup || open || BLOCKED.test(pathname)) return;
    try { if (localStorage.getItem(key) === '1') return; } catch { /* */ }
    let t = 0 as any, cancelled = false;
    const stop = whenPopupGateFree(() => {
      t = setTimeout(() => { if (cancelled) return; holdPopupGate('vip-gift'); held.current = true; setOpen(true); }, 900);
    });
    return () => { cancelled = true; stop(); clearTimeout(t); };
  }, [loading, kind, key, cfg.showPopup, pathname, open]);

  // Mở lại từ nút nhỏ
  useEffect(() => {
    const f = () => { setClosing(false); setOpen(true); };
    window.addEventListener(VIP_GIFT_OPEN_EVENT, f);
    return () => window.removeEventListener(VIP_GIFT_OPEN_EVENT, f);
  }, []);

  const release = () => { if (held.current) { held.current = false; releasePopupGate('vip-gift'); } };
  useEffect(() => () => release(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    try { localStorage.setItem(key, '1'); } catch { /* */ }
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); release(); }, 260);
  };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key]);

  const name = profile?.username || '';
  const chip = phase === 'live' && giftActive && !realVip && !open && !BLOCKED.test(pathname) ? (
    <button type="button" className="vg-chip" onClick={() => setOpen(true)} aria-label="Quà VIP chặn quảng cáo">
      <Gift size={15} /> <span className="vg-chip-t">Miễn QC</span> <b>{hms(cfg.endAt - now)}</b>
    </button>
  ) : null;

  if (!open || kind === 'off') return chip ? createPortal(chip, document.body) : null;

  return createPortal(
    <div className={`ny-overlay ${closing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={cfg.title}>
      <div className="absolute inset-0" onClick={close} />
      <div className="ny-dialog">
        <div className="ny-pop vg-pop">
          <div className="ny-glow" aria-hidden />
          <div className="ny-stars" aria-hidden />
          <button type="button" onClick={close} className="vg-x" aria-label="Đóng"><X size={18} /></button>
          <div className="relative px-6 pt-7 pb-6 text-center">
            <div className="vg-kicker"><Sparkles size={13} /> Quà tặng từ Admin Đảo Phim</div>
            <div className="vg-badge" aria-hidden>
              <span className="vg-badge-ring" />
              <Crown size={34} className="vg-crown" />
              <span className="vg-badge-vip">VIP</span>
            </div>
            <h2 className="vg-title">{cfg.title}</h2>
            <div className="vg-sub"><ShieldCheck size={15} /> Chặn quảng cáo {durationText(cfg)}</div>
            {cfg.message && <p className="vg-msg">{cfg.message}</p>}

            <div className="vg-box">
              {kind === 'soon' && <>
                <div className="vg-box-k"><Clock size={14} /> Bắt đầu lúc {fmtVn(cfg.startAt)}</div>
                <div className="vg-count">{hms(cfg.startAt - now)}</div>
                <div className="vg-box-n">Kéo dài tới {fmtVn(cfg.endAt)} · {cfg.audience === 'everyone' ? 'áp dụng cho mọi người' : 'áp dụng cho mọi thành viên đã đăng nhập'}</div>
              </>}
              {kind === 'live-ok' && <>
                <div className="vg-box-k is-ok"><ShieldCheck size={14} /> Đã kích hoạt{name ? <> cho <b>{name}</b></> : ''}</div>
                <div className="vg-box-n">Xem phim không quảng cáo tới {fmtVn(cfg.endAt)}</div>
                <div className="vg-count">{hms(cfg.endAt - now)}</div>
              </>}
              {kind === 'live-vip' && <>
                <div className="vg-box-k is-ok"><Crown size={14} /> Bạn đang là VIP — vốn đã không có quảng cáo</div>
                <div className="vg-box-n">Cảm ơn bạn đã ủng hộ Đảo Phim, chúc bạn năm mới thật vui!</div>
              </>}
              {kind === 'live-guest' && <>
                <div className="vg-box-k"><Gift size={14} /> Đăng nhập để nhận quà</div>
                <div className="vg-box-n">Quà áp dụng cho mọi thành viên tới {fmtVn(cfg.endAt)} · còn {hms(cfg.endAt - now)}</div>
              </>}
            </div>

            {kind === 'live-guest' ? (
              <div className="flex gap-2.5 mt-5">
                <Link to="/auth" onClick={close} className="vg-btn flex-1"><LogIn size={17} /> Đăng nhập nhận quà</Link>
                <button type="button" onClick={close} className="vg-btn is-ghost">Để sau</button>
              </div>
            ) : (
              <button type="button" onClick={close} className="vg-btn w-full mt-5">
                {kind === 'soon' ? 'Đã hiểu, hẹn gặp năm mới!' : 'Xem phim ngay 🎉'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
