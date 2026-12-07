import React, { useEffect, useState } from 'react';
import { Search, Loader2, Plus, Trash2, ArrowUp, ArrowDown, Save, Pencil, EyeOff } from 'lucide-react';
import { movieApi } from '../../services/api';
import {
  APP_ROWS, AppBanner, AppHome, AppNotice, AppOverride,
  getAppHome, saveAppHome, getAppNotice, saveAppNotice,
  listAppOverrides, saveAppOverride, deleteAppOverride,
  AppDownload, DEFAULT_DOWNLOAD, getAppDownload, saveAppDownload, TV_SHORT_LINK,
} from '../../lib/appConfig';

type Toast = (m: string) => void;

function MovieSearch({ onPick, label }: { onPick: (m: any) => void; label: string }) {
  const [kw, setKw] = useState('');
  const [res, setRes] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const q = kw.trim();
    if (!q) return;
    setBusy(true);
    try { const r = await movieApi.searchMovies(q, 1, 12); setRes(r?.items || []); } catch { setRes([]); }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input value={kw} onChange={e => setKw(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()}
          placeholder="Tìm phim (VD: Conan)..." className="input-field text-sm flex-1" />
        <button onClick={go} className="btn-primary text-sm px-4 flex items-center gap-1.5">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} Tìm
        </button>
      </div>
      {res.map(m => (
        <div key={m.slug} className="flex items-center gap-3 bg-slate-800/60 border border-slate-700/50 rounded-xl p-2.5">
          <img src={movieApi.getImageUrl(m.thumb_url || m.poster_url)} alt="" className="w-10 h-14 rounded-lg object-cover bg-slate-700 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">{m.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{m.origin_name} {m.year ? `· ${m.year}` : ''}</p>
          </div>
          <button onClick={() => onPick(m)} className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-green-500/15 border border-green-500/40 text-green-300">
            {label}
          </button>
        </div>
      ))}
    </div>
  );
}

const card = 'bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3';
const lbl = 'text-xs font-bold text-slate-400 uppercase tracking-wide';

/* ───────── APP · Trang chủ: banner + ẩn/hiện mục ───────── */
export function AppHomeAdmin({ showToast }: { showToast: Toast }) {
  const [h, setH] = useState<AppHome>({ banners: [], hiddenRows: [] });
  const [saving, setSaving] = useState(false);
  useEffect(() => { getAppHome().then(setH).catch(() => {}); }, []);

  const add = (m: any) => {
    if (h.banners.some(b => b.slug === m.slug)) return showToast('Phim đã có trong banner');
    const b: AppBanner = {
      slug: m.slug, name: m.name, originName: m.origin_name || '',
      poster: movieApi.getImageUrl(m.poster_url || m.thumb_url), thumb: movieApi.getImageUrl(m.thumb_url || m.poster_url),
      year: m.year || 0, quality: m.quality || '',
    };
    setH({ ...h, banners: [...h.banners, b] });
  };
  const move = (i: number, d: number) => {
    const a = [...h.banners]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; setH({ ...h, banners: a });
  };
  const toggleRow = (r: string) =>
    setH({ ...h, hiddenRows: h.hiddenRows.includes(r) ? h.hiddenRows.filter(x => x !== r) : [...h.hiddenRows, r] });
  const save = async () => {
    setSaving(true);
    try { await saveAppHome(h); showToast('Đã lưu trang chủ app'); } catch (e: any) { showToast('Lỗi: ' + (e?.message || e)); }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-400">Phần này chỉ áp dụng cho <b className="text-green-400">app Android</b>, website giữ nguyên.</p>
      <div className={card}>
        <p className={lbl}>Banner đầu trang app ({h.banners.length})</p>
        <MovieSearch onPick={add} label="Thêm banner" />
        {h.banners.length === 0 && <p className="text-sm text-slate-500">Chưa chọn phim — app dùng phim ghim + phim mới như mặc định.</p>}
        {h.banners.map((b, i) => (
          <div key={b.slug} className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-xl p-2">
            <img src={b.thumb} alt="" className="w-10 h-14 rounded-lg object-cover bg-slate-700 shrink-0" />
            <p className="text-sm font-bold text-white truncate flex-1">{b.name}</p>
            <button onClick={() => move(i, -1)} className="p-2 text-slate-300"><ArrowUp size={16} /></button>
            <button onClick={() => move(i, 1)} className="p-2 text-slate-300"><ArrowDown size={16} /></button>
            <button onClick={() => setH({ ...h, banners: h.banners.filter(x => x.slug !== b.slug) })} className="p-2 text-red-400"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
      <div className={card}>
        <p className={lbl}>Các mục ở trang chủ app (bật / tắt)</p>
        {APP_ROWS.map(r => {
          const on = !h.hiddenRows.includes(r);
          return (
            <button key={r} onClick={() => toggleRow(r)} className="flex items-center justify-between bg-slate-800/60 border border-slate-700/50 rounded-xl px-3 py-3 text-left">
              <span className="text-sm text-white font-semibold">{r}</span>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${on ? 'bg-green-500/20 text-green-300' : 'bg-slate-700 text-slate-400'}`}>{on ? 'Hiện' : 'Ẩn'}</span>
            </button>
          );
        })}
      </div>
      <button onClick={save} disabled={saving} className="btn-primary flex items-center justify-center gap-2 py-3">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu cho app
      </button>
    </div>
  );
}

/* ───────── APP · Sửa phim riêng cho app ───────── */
export function AppMoviesAdmin({ showToast }: { showToast: Toast }) {
  const [list, setList] = useState<AppOverride[]>([]);
  const [f, setF] = useState<AppOverride | null>(null);
  const [saving, setSaving] = useState(false);
  const reload = () => listAppOverrides().then(setList).catch(() => {});
  useEffect(() => { reload(); }, []);

  const pick = (m: any) => {
    const ex = list.find(x => x.slug === m.slug);
    setF(ex || { slug: m.slug, name: m.name, originName: m.origin_name || '', poster: movieApi.getImageUrl(m.thumb_url || m.poster_url), content: '', hidden: false });
  };
  const save = async () => {
    if (!f) return;
    setSaving(true);
    try { await saveAppOverride(f); showToast('Đã lưu — app sẽ cập nhật sau vài phút'); setF(null); await reload(); }
    catch (e: any) { showToast('Lỗi: ' + (e?.message || e)); }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-400">Sửa thông tin phim <b className="text-green-400">chỉ hiện trong app</b> (tên, ảnh, mô tả, ẩn phim). Trên web phim vẫn như cũ. Để trống mô tả = giữ mô tả gốc.</p>
      <div className={card}>
        <p className={lbl}>Chọn phim cần sửa</p>
        <MovieSearch onPick={pick} label="Sửa" />
        <p className="text-[11px] text-slate-500">Phim up thủ công: nhập slug dạng <code>m-&lt;id&gt;</code> bên dưới.</p>
        <div className="flex gap-2">
          <input id="app-manual-slug" placeholder="m-abc123" className="input-field text-sm flex-1" />
          <button className="btn-primary text-sm px-4" onClick={() => {
            const v = (document.getElementById('app-manual-slug') as HTMLInputElement)?.value.trim();
            if (v) setF(list.find(x => x.slug === v) || { slug: v, name: '', originName: '', poster: '', content: '', hidden: false });
          }}>Mở</button>
        </div>
      </div>

      {f && (
        <div className={card}>
          <p className={lbl}>Đang sửa: {f.slug}</p>
          <input className="input-field text-sm" placeholder="Tên phim trong app" value={f.name || ''} onChange={e => setF({ ...f, name: e.target.value })} />
          <input className="input-field text-sm" placeholder="Tên gốc" value={f.originName || ''} onChange={e => setF({ ...f, originName: e.target.value })} />
          <input className="input-field text-sm" placeholder="Link ảnh poster" value={f.poster || ''} onChange={e => setF({ ...f, poster: e.target.value })} />
          <textarea className="input-field text-sm min-h-[110px]" placeholder="Mô tả (để trống = giữ gốc)" value={f.content || ''} onChange={e => setF({ ...f, content: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" checked={!!f.hidden} onChange={e => setF({ ...f, hidden: e.target.checked })} /> Ẩn phim này khỏi app
          </label>
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 py-2.5">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Lưu cho app
            </button>
            <button onClick={() => setF(null)} className="px-4 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold">Hủy</button>
          </div>
        </div>
      )}

      <div className={card}>
        <p className={lbl}>Đã chỉnh riêng cho app ({list.length})</p>
        {list.length === 0 && <p className="text-sm text-slate-500">Chưa có phim nào.</p>}
        {list.map(o => (
          <div key={o.slug} className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-xl p-2.5">
            {o.poster ? <img src={o.poster} alt="" className="w-10 h-14 rounded-lg object-cover bg-slate-700 shrink-0" /> : <div className="w-10 h-14 rounded-lg bg-slate-700 shrink-0" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">{o.name || o.slug}</p>
              <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">{o.hidden && <EyeOff size={11} />} {o.slug}</p>
            </div>
            <button onClick={() => setF(o)} className="p-2 text-slate-300"><Pencil size={16} /></button>
            <button onClick={async () => { await deleteAppOverride(o.slug); showToast('Đã xóa chỉnh sửa'); reload(); }} className="p-2 text-red-400"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── APP · Thông báo & bảo trì ───────── */
export function AppNoticeAdmin({ showToast }: { showToast: Toast }) {
  const [n, setN] = useState<AppNotice>({ enabled: false, title: '', message: '', maintenance: false, maintenanceMessage: '', minVersion: 0, updateUrl: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => { getAppNotice().then(setN).catch(() => {}); }, []);
  const save = async () => {
    setSaving(true);
    try { await saveAppNotice(n); showToast('Đã lưu thông báo app'); } catch (e: any) { showToast('Lỗi: ' + (e?.message || e)); }
    setSaving(false);
  };
  const sw = (v: boolean, on: () => void, text: string) => (
    <button onClick={on} className="flex items-center justify-between bg-slate-800/60 border border-slate-700/50 rounded-xl px-3 py-3 text-left">
      <span className="text-sm text-white font-semibold">{text}</span>
      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${v ? 'bg-green-500/20 text-green-300' : 'bg-slate-700 text-slate-400'}`}>{v ? 'Bật' : 'Tắt'}</span>
    </button>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className={card}>
        <p className={lbl}>Thông báo hiện khi mở app</p>
        {sw(n.enabled, () => setN({ ...n, enabled: !n.enabled }), 'Hiện thông báo')}
        <input className="input-field text-sm" placeholder="Tiêu đề" value={n.title} onChange={e => setN({ ...n, title: e.target.value })} />
        <textarea className="input-field text-sm min-h-[90px]" placeholder="Nội dung" value={n.message} onChange={e => setN({ ...n, message: e.target.value })} />
      </div>
      <div className={card}>
        <p className={lbl}>Bảo trì app</p>
        {sw(n.maintenance, () => setN({ ...n, maintenance: !n.maintenance }), 'Chế độ bảo trì (chặn dùng app)')}
        <textarea className="input-field text-sm min-h-[70px]" placeholder="Lời nhắn bảo trì" value={n.maintenanceMessage} onChange={e => setN({ ...n, maintenanceMessage: e.target.value })} />
      </div>
      <div className={card}>
        <p className={lbl}>Bắt buộc cập nhật</p>
        <p className="text-[12px] text-slate-400">App có số phiên bản <b>nhỏ hơn</b> số dưới đây sẽ bị chặn và hiện nút "Tải bản mới". Số phiên bản = số trong tag Releases (VD: <code>app-v12</code> → 12). Đặt 0 để tắt.</p>
        <input type="number" min={0} className="input-field text-sm" placeholder="Phiên bản tối thiểu (VD: 12)"
          value={n.minVersion || ''} onChange={e => setN({ ...n, minVersion: Number(e.target.value) || 0 })} />
        <input className="input-field text-sm" placeholder="Link tải APK (để trống = trang Releases mới nhất)"
          value={n.updateUrl} onChange={e => setN({ ...n, updateUrl: e.target.value })} />
      </div>
      <button onClick={save} disabled={saving} className="btn-primary flex items-center justify-center gap-2 py-3">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu cho app
      </button>
    </div>
  );
}

/* ───────── APP · Nút tải app trên website ───────── */
export function AppDownloadAdmin({ showToast }: { showToast: Toast }) {
  const [d, setD] = useState<AppDownload>(DEFAULT_DOWNLOAD);
  const [saving, setSaving] = useState(false);
  useEffect(() => { getAppDownload().then(setD).catch(() => {}); }, []);
  const save = async () => {
    if (d.enabled && !/^https?:\/\//.test(d.url.trim())) return showToast('Link tải phải bắt đầu bằng http:// hoặc https://');
    if (d.tvUrl.trim() && !/^https?:\/\//.test(d.tvUrl.trim())) return showToast('Link tải app TV phải bắt đầu bằng http:// hoặc https://');
    setSaving(true);
    try { await saveAppDownload({ ...d, url: d.url.trim(), tvUrl: d.tvUrl.trim(), tvCode: d.tvCode.trim() }); showToast('Đã lưu nút tải app'); }
    catch (e: any) { showToast('Lỗi: ' + (e?.message || e)); }
    setSaving(false);
  };
  const sw = (v: boolean, on: () => void, text: string) => (
    <button onClick={on} className="flex items-center justify-between bg-slate-800/60 border border-slate-700/50 rounded-xl px-3 py-3 text-left">
      <span className="text-sm text-white font-semibold">{text}</span>
      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${v ? 'bg-green-500/20 text-green-300' : 'bg-slate-700 text-slate-400'}`}>{v ? 'Bật' : 'Tắt'}</span>
    </button>
  );
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-400">Hiện nút <b className="text-green-400">Tải app</b> trên website để người xem tải file APK. Dán link file APK (VD: link trong mục Releases của GitHub, Google Drive, MediaFire...).</p>
      <div className={card}>
        {sw(d.enabled, () => setD({ ...d, enabled: !d.enabled }), 'Hiện nút tải app trên web')}
        <input className="input-field text-sm" placeholder="Link tải APK (https://...)" value={d.url} onChange={e => setD({ ...d, url: e.target.value })} />
        <p className="text-[11px] text-slate-500">Mẹo: dùng <code>https://github.com/animesubreview/dao-bong-365/releases/latest</code> để luôn trỏ tới bản mới nhất.</p>
        <input className="input-field text-sm" placeholder="Tiêu đề" value={d.title} onChange={e => setD({ ...d, title: e.target.value })} />
        <textarea className="input-field text-sm min-h-[70px]" placeholder="Mô tả ngắn" value={d.note} onChange={e => setD({ ...d, note: e.target.value })} />
        <input className="input-field text-sm" placeholder="Số phiên bản hiển thị (VD: 1.0.12) — không bắt buộc" value={d.version} onChange={e => setD({ ...d, version: e.target.value })} />
      </div>
      <div className={card}>
        <p className={lbl}>Vị trí hiển thị</p>
        {sw(d.showHeader, () => setD({ ...d, showHeader: !d.showHeader }), 'Nút nhỏ trên thanh menu (header)')}
        {sw(d.showHome, () => setD({ ...d, showHome: !d.showHome }), 'Thẻ lớn ở trang chủ')}
      </div>
      {d.url && (
        <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-center text-sm text-green-400 underline">Thử mở link tải</a>
      )}

      {/* ── App TV ── */}
      <div className={card}>
        <p className={lbl}>📺 App TV (Android TV / TV box)</p>
        {sw(d.tvEnabled, () => setD({ ...d, tvEnabled: !d.tvEnabled }), 'Hiện link tải app TV trên web')}
        <input className="input-field text-sm" placeholder="Link tải APK app TV — để trống = tự lấy bản TV mới nhất trên GitHub" value={d.tvUrl} onChange={e => setD({ ...d, tvUrl: e.target.value })} />
        <div className="rounded-xl bg-slate-950/60 border border-slate-700/50 px-3 py-2.5">
          <p className="text-[11px] text-slate-400">Link ngắn để gõ trên TV (app Downloader), luôn tải bản mới nhất:</p>
          <p className="text-sm text-sky-300 font-mono break-all mt-0.5">{TV_SHORT_LINK}</p>
        </div>
        <input className="input-field text-sm" placeholder="Mã Downloader (VD: 1234567) — không bắt buộc" value={d.tvCode} onChange={e => setD({ ...d, tvCode: e.target.value })} />
        <p className="text-[11px] text-slate-500">Mã Downloader: vào aftv.news trên máy tính, dán link ngắn ở trên để lấy mã số; người dùng chỉ cần gõ mã này trong app Downloader trên TV.</p>
        <input className="input-field text-sm" placeholder="Tiêu đề" value={d.tvTitle} onChange={e => setD({ ...d, tvTitle: e.target.value })} />
        <textarea className="input-field text-sm min-h-[60px]" placeholder="Mô tả ngắn" value={d.tvNote} onChange={e => setD({ ...d, tvNote: e.target.value })} />
        <input className="input-field text-sm" placeholder="Số phiên bản hiển thị — để trống = tự lấy từ GitHub" value={d.tvVersion} onChange={e => setD({ ...d, tvVersion: e.target.value })} />
        <a href={d.tvUrl.trim() || TV_SHORT_LINK} target="_blank" rel="noopener noreferrer" className="text-center text-sm text-sky-300 underline">Thử mở link tải app TV</a>
      </div>
      <button onClick={save} disabled={saving} className="btn-primary flex items-center justify-center gap-2 py-3">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu
      </button>
    </div>
  );
}
