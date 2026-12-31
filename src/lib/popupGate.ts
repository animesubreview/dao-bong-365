/* Hàng chờ popup: khi popup sự kiện / báo trúng thưởng đang (sắp) hiện, các popup khác
   (Đối tác tài trợ, Cộng đồng…) đợi chúng đóng rồi mới hiện — không chồng lên nhau. */
const holders = new Set<string>();
const waiters = new Set<() => void>();

export function holdPopupGate(name: string) { holders.add(name); }

export function releasePopupGate(name: string) {
  if (!holders.delete(name) || holders.size) return;
  const list = [...waiters]; waiters.clear();
  list.forEach(f => { try { f(); } catch { /* bỏ qua */ } });
}

/** Gọi cb ngay nếu không có popup nào giữ chỗ, không thì đợi. Trả về hàm huỷ. */
export function whenPopupGateFree(cb: () => void): () => void {
  if (!holders.size) { cb(); return () => {}; }
  waiters.add(cb);
  return () => { waiters.delete(cb); };
}

export const isPopupGateFree = () => holders.size === 0;
