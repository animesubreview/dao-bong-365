/* Hàng chờ popup: khi popup sự kiện đang (sắp) hiện, các popup khác
   (Đối tác tài trợ, Cộng đồng…) đợi nó đóng rồi mới hiện — không chồng lên nhau. */
let holder: string | null = null;
const waiters = new Set<() => void>();

export function holdPopupGate(name: string) { holder = name; }

export function releasePopupGate(name: string) {
  if (holder !== name) return;
  holder = null;
  const list = [...waiters]; waiters.clear();
  list.forEach(f => { try { f(); } catch { /* bỏ qua */ } });
}

/** Gọi cb ngay nếu không có popup nào giữ chỗ, không thì đợi. Trả về hàm huỷ. */
export function whenPopupGateFree(cb: () => void): () => void {
  if (!holder) { cb(); return () => {}; }
  waiters.add(cb);
  return () => { waiters.delete(cb); };
}
