/**
 * Chống soi mã nguồn (F12) trên máy tính — chỉ chạy ở bản build thật, không chạy khi code trên máy (localhost).
 *  - Chặn chuột phải (trừ ô nhập chữ), F12, Ctrl+Shift+I/J/C/K, Ctrl+U (xem nguồn), Ctrl+S (lưu trang), Cmd+Opt+I/J/C/U (Mac).
 *  - Phát hiện công cụ nhà phát triển đang mở → che màn hình + dừng video, đóng lại là xem tiếp.
 *  - In cảnh báo "Dừng lại!" trong Console để chống lừa đảo dán mã (self-XSS).
 * Lưu ý: đây là lớp RÀO CẢN. Trình duyệt bắt buộc phải tải code về mới chạy được web, nên người rành kỹ thuật
 * vẫn có cách xem. Bí mật thật (mật khẩu, khoá máy chủ) tuyệt đối không để trong code web.
 * Đã đăng nhập trang quản trị trong tab này → không chặn, để chủ web vẫn dùng F12 được.
 */
const LOCAL = /^(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.|\[::1\])/.test(location.hostname);
const ON = import.meta.env.PROD && !LOCAL;

const isAdmin = () => { try { return sessionStorage.getItem('admin_auth') === '1'; } catch { return false; } };

let toastEl: HTMLDivElement | null = null, toastT = 0;
function toast(msg: string) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.setAttribute('role', 'status');
    toastEl.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483646;padding:10px 18px;border-radius:999px;background:rgba(10,12,18,.92);color:#fff;font:600 14px/1.3 system-ui,sans-serif;border:1px solid rgba(74,222,128,.45);box-shadow:0 8px 30px rgba(0,0,0,.5);pointer-events:none;transition:opacity .25s;opacity:0';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  clearTimeout(toastT);
  toastT = window.setTimeout(() => { if (toastEl) toastEl.style.opacity = '0'; }, 1800);
}

let cover: HTMLDivElement | null = null;
function showCover(on: boolean) {
  if (on && !cover) {
    cover = document.createElement('div');
    cover.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(5,6,10,.97);backdrop-filter:blur(14px);color:#fff;text-align:center;font-family:system-ui,sans-serif';
    cover.innerHTML = '<div style="max-width:460px"><div style="font-size:54px;line-height:1">🔒</div>'
      + '<div style="margin-top:14px;font:900 24px/1.25 system-ui,sans-serif;color:#4ade80">Đảo Phim</div>'
      + '<div style="margin-top:10px;font:600 16px/1.5 system-ui,sans-serif">Đã phát hiện công cụ nhà phát triển (F12).</div>'
      + '<div style="margin-top:6px;font:400 14px/1.5 system-ui,sans-serif;color:#cbd5e1">Vui lòng đóng lại để tiếp tục xem phim.</div></div>';
    document.body.appendChild(cover);
    document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch { /* bỏ qua */ } });
  } else if (!on && cover) {
    cover.remove(); cover = null;
  }
}

function warnConsole() {
  const c = console; // gọi qua biến để bản build không lược bỏ
  c.log('%cDừng lại!', 'color:#ef4444;font:900 46px system-ui,sans-serif;-webkit-text-stroke:1px #000');
  c.log('%cĐây là công cụ dành cho lập trình viên. Nếu ai đó bảo bạn dán mã vào đây để "hack VIP", "nhận xu miễn phí"… thì đó là LỪA ĐẢO — họ sẽ chiếm tài khoản của bạn.',
    'color:#e2e8f0;font:600 15px/1.5 system-ui,sans-serif');
}

export function installAntiInspect() {
  if (!ON || (window as any).__dpAntiInspect) return;
  (window as any).__dpAntiInspect = true;
  // Chỉ áp dụng cho máy tính có chuột/bàn phím (điện thoại không có F12, khỏi chặn giữ-tay để lưu ảnh…)
  const desktop = window.matchMedia?.('(pointer: fine)').matches ?? true;

  warnConsole();

  document.addEventListener('keydown', e => {
    if (isAdmin()) return;
    const c = e.code, ctrl = e.ctrlKey || e.metaKey;
    const block =
      e.key === 'F12' || c === 'F12' ||
      (ctrl && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE', 'KeyM'].includes(c)) ||
      (e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].includes(c)) ||
      (ctrl && !e.shiftKey && !e.altKey && (c === 'KeyU' || c === 'KeyS'));
    if (block) { e.preventDefault(); e.stopPropagation(); toast('🔒 Chức năng này đã bị tắt trên Đảo Phim'); }
  }, true);

  if (desktop) {
    document.addEventListener('contextmenu', e => {
      if (isAdmin()) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('input, textarea, [contenteditable="true"], [contenteditable=""]')) return; // vẫn cho dán chữ
      e.preventDefault();
    }, true);
  }

  // Phát hiện F12 đang mở: lệnh `debugger` chỉ làm trình duyệt DỪNG LẠI khi công cụ nhà phát triển đang mở;
  // đóng thì nó không làm gì (gần như không tốn máy). Đo thời gian quanh nó: dừng lâu = đang mở.
  let hits = 0, clean = 0;
  const probe = () => {
    if (document.hidden) return;
    if (isAdmin()) { showCover(false); return; }
    const t = performance.now();
    (function dp() { debugger; })(); // eslint-disable-line no-debugger
    const opened = performance.now() - t > 100;
    if (opened) { clean = 0; if (++hits >= 1) showCover(true); }
    else { hits = 0; if (++clean >= 2) showCover(false); }
  };
  window.setInterval(probe, 1200);
}
