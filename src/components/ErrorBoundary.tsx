/* ════════════════════════════════════════════════════════════════════
   Chặn lỗi theo vùng — người xem không bao giờ thấy mã lỗi thô.
   · PageBoundary: bọc nội dung trang. Trang lỗi → thẻ thông báo thân thiện,
     header / thanh điều hướng vẫn còn để đi trang khác. Đổi trang tự hết lỗi.
   · SafeZone: bọc widget phụ (chat nổi, quảng cáo, thông báo…). Widget lỗi →
     ẩn riêng widget đó, phần còn lại của web vẫn chạy.
   Lỗi vẫn được ghi console + window.__dpErrors (xem chi tiết bằng ?debug=1).
   ════════════════════════════════════════════════════════════════════ */
import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Home } from 'lucide-react';

function report(where: string, error: unknown, info?: React.ErrorInfo) {
  const msg = `[${where}] ${(error as any)?.message || String(error)}\n${(error as any)?.stack || ''}${info?.componentStack ? '\nComponent:' + info.componentStack.split('\n').slice(0, 6).join('\n') : ''}`;
  try { console.error('[Đảo Phim]', msg); } catch { /* bỏ qua */ }
  try {
    const w = window as any;
    (w.__dpErrors = w.__dpErrors || []).push({ t: Date.now(), msg: msg.slice(0, 2000), url: location.pathname });
    if (localStorage.getItem('dp_debug') === '1' && typeof w.__dpReportError === 'function') w.__dpReportError(msg);
  } catch { /* bỏ qua */ }
}

/** Lỗi tải trang con (mất mạng / vừa deploy bản mới) → tự tải lại 1 lần là hết. */
const isChunkError = (e: unknown) => /dynamically imported module|importing a module script failed|failed to fetch dynamically|unable to preload|error loading dynamically/i.test(String((e as any)?.message || e));

type PageState = { error: unknown };
export class PageBoundary extends React.Component<{ children: React.ReactNode; resetKey?: string }, PageState> {
  state: PageState = { error: null };
  static getDerivedStateFromError(error: unknown): PageState { return { error }; }
  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    report('Trang', error, info);
    if (isChunkError(error)) {
      try {
        const k = '__chunk_reload_' + location.pathname;
        if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); location.reload(); }
      } catch { /* bỏ qua */ }
    }
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    const chunk = isChunkError(this.state.error);
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full text-center rounded-3xl p-8 bg-white/[0.03] border border-white/[0.08]">
          <div className="text-5xl mb-3" aria-hidden>🎬</div>
          <h1 className="text-xl font-black text-white">{chunk ? 'Web vừa được cập nhật' : 'Trang này đang gặp trục trặc'}</h1>
          <p className="text-slate-400 text-sm mt-2">
            {chunk ? 'Bấm Tải lại để dùng bản mới nhất.' : 'Bạn thử tải lại hoặc quay về trang chủ nhé. Các trang khác vẫn dùng bình thường.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            <button onClick={() => (chunk ? location.reload() : this.setState({ error: null }))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm bg-[var(--primary)] text-[var(--on-primary)]">
              <RefreshCw size={15} /> {chunk ? 'Tải lại' : 'Thử lại'}
            </button>
            <Link to="/" onClick={() => this.setState({ error: null })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm bg-white/[0.07] text-white hover:bg-white/[0.12]">
              <Home size={15} /> Trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }
}

type ZoneState = { failed: boolean };
export class SafeZone extends React.Component<{ children: React.ReactNode; name: string; resetKey?: string }, ZoneState> {
  state: ZoneState = { failed: false };
  static getDerivedStateFromError(): ZoneState { return { failed: true }; }
  componentDidCatch(error: unknown, info: React.ErrorInfo) { report(this.props.name, error, info); }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() { return this.state.failed ? null : this.props.children; }
}
