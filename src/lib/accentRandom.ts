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

// Mùa Noel: bảng màu đỏ – xanh lá – vàng kim – trắng tuyết
const XMAS_PALETTE: [string, string][] = [
  ['#f87171', '#4ade80'], // đỏ → xanh lá
  ['#fbbf24', '#ef4444'], // vàng kim → đỏ
  ['#4ade80', '#fde68a'], // xanh lá → vàng
  ['#ef4444', '#fecaca'], // kẹo gậy đỏ trắng
  ['#22c55e', '#bbf7d0'], // xanh thông
  ['#facc15', '#fef9c3'], // ánh sao vàng
  ['#93c5fd', '#f0f9ff'], // băng tuyết
  ['#fb7185', '#facc15'], // hồng đỏ → vàng
];

// Mùa Năm Mới: vàng kim – tím hoàng gia – hồng pháo hoa – xanh lơ ánh bạc
const NY_PALETTE: [string, string][] = [
  ['#ffd166', '#f472b6'], // vàng kim → hồng
  ['#fde68a', '#c084fc'], // champagne → tím
  ['#fbbf24', '#fff7d6'], // vàng → ánh kim
  ['#f472b6', '#a78bfa'], // hồng → tím
  ['#67e8f9', '#ffd166'], // ánh bạc xanh → vàng
  ['#fb923c', '#fde047'], // pháo hoa cam → vàng
  ['#e879f9', '#ffd166'], // tím hồng → vàng
  ['#ffe4a8', '#fb7185'], // champagne → hồng đỏ
];

let last = -1;
function pick(): [string, string] {
  const cl = document.documentElement.classList;
  const list = cl.contains('dp-ny') ? NY_PALETTE : cl.contains('dp-xmas') ? XMAS_PALETTE : PALETTE;
  let i = Math.floor(Math.random() * list.length);
  if (i === last) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
  last = i;
  const [a, b] = list[i];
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
