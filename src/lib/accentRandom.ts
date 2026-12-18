/* ════════════════════════════════════════════════════════════════════
   Màu chữ nhấn ngẫu nhiên cho tiêu đề mục (.dp-accent).
   Mỗi tiêu đề nhận 1 cặp màu chuyển sắc ngẫu nhiên (đổi mỗi lần mở trang),
   2 tiêu đề liên tiếp không trùng màu. Tự áp cho tiêu đề mới hiện ra
   (cuộn tải thêm, chuyển trang) nhờ MutationObserver.
   ════════════════════════════════════════════════════════════════════ */
const PALETTE: [string, string][] = [
  ['#fdba74', '#60a5fa'], // cam → xanh dương
  ['#f472b6', '#a78bfa'], // hồng → tím
  ['#fbbf24', '#f472b6'], // vàng → hồng
  ['#34d399', '#60a5fa'], // ngọc → xanh dương
  ['#22d3ee', '#a78bfa'], // xanh lơ → tím
  ['#fb923c', '#facc15'], // cam → vàng
  ['#f87171', '#fbbf24'], // đỏ → vàng
  ['#4ade80', '#22d3ee'], // xanh lá → xanh lơ
  ['#c084fc', '#f472b6'], // tím → hồng
  ['#fda4af', '#93c5fd'], // hồng nhạt → xanh nhạt
  ['#facc15', '#4ade80'], // vàng → xanh lá
  ['#818cf8', '#22d3ee'], // chàm → xanh lơ
];

let last = -1;
function pick(): [string, string] {
  let i = Math.floor(Math.random() * PALETTE.length);
  if (i === last) i = (i + 1 + Math.floor(Math.random() * (PALETTE.length - 1))) % PALETTE.length;
  last = i;
  const [a, b] = PALETTE[i];
  return Math.random() < 0.5 ? [a, b] : [b, a];
}

function paint(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('.dp-accent:not([data-rnd])').forEach(el => {
    const [a, b] = pick();
    el.style.setProperty('--rnd1', a);
    el.style.setProperty('--rnd2', b);
    el.dataset.rnd = '1';
  });
}

export function startAccentRandom(): () => void {
  if (typeof document === 'undefined') return () => {};
  paint(document);
  let raf = 0;
  const mo = new MutationObserver(() => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; paint(document); });
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
