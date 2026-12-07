import React, { useEffect, useState } from 'react';
import { Smartphone, Download, Tv, Copy, Check, Loader2 } from 'lucide-react';
import { AppDownload, loadAppDownloadCached, latestTvApk, TV_SHORT_LINK } from '../lib/appConfig';

function useAppDownload(): AppDownload | null {
  const [d, setD] = useState<AppDownload | null>(null);
  useEffect(() => {
    let alive = true;
    loadAppDownloadCached().then(v => { if (alive) setD(v); });
    return () => { alive = false; };
  }, []);
  return d;
}

const phoneOn = (d: AppDownload | null) => !!d && d.enabled && !!d.url;
const tvOn = (d: AppDownload | null) => !!d && d.tvEnabled;

/** Nút nhỏ trên thanh header: "Tải app" (điện thoại) và "App TV". */
export function AppDownloadHeaderButton() {
  const d = useAppDownload();
  if (!d || !d.showHeader || (!phoneOn(d) && !tvOn(d))) return null;
  return (
    <>
      {phoneOn(d) && (
        <a href={d.url} target="_blank" rel="noopener noreferrer" title={d.title}
          className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-green-500 hover:bg-green-400 text-slate-950 text-xs font-bold shrink-0 transition-colors">
          <Smartphone size={15} />
          <span className="hidden sm:inline">Tải app</span>
        </a>
      )}
      {tvOn(d) && (
        <a href="/app-tv" title={d.tvTitle}
          className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-bold shrink-0 transition-colors">
          <Tv size={15} />
          <span className="hidden lg:inline">App TV</span>
        </a>
      )}
    </>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => {}); }}
      className="shrink-0 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200" aria-label="Chép">
      {ok ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
    </button>
  );
}

/** Thẻ tải app ở trang chủ: điện thoại + TV (cạnh nhau trên PC). */
export function AppDownloadBanner() {
  const d = useAppDownload();
  if (!d || !d.showHome) return null;
  const phone = phoneOn(d), tv = tvOn(d);
  if (!phone && !tv) return null;
  const tvShort = TV_SHORT_LINK.replace(/^https?:\/\//, '');
  return (
    <div className={`grid gap-3 ${phone && tv ? 'md:grid-cols-2' : ''}`}>
      {phone && (
        <section className="relative overflow-hidden rounded-2xl border border-green-500/25 bg-gradient-to-br from-green-500/15 via-slate-900/60 to-slate-900/40 p-4 md:p-5 flex items-center gap-4">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-green-500/20 flex items-center justify-center shrink-0">
            <Smartphone className="text-green-400" size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white font-extrabold text-[15px] md:text-lg leading-tight">{d.title}</p>
            {d.note && <p className="text-slate-400 text-xs md:text-sm mt-1 line-clamp-2">{d.note}</p>}
            {d.version && <p className="text-green-400/80 text-[11px] mt-1 font-semibold">Phiên bản {d.version}</p>}
          </div>
          <a href={d.url} target="_blank" rel="noopener noreferrer"
            className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-500 hover:bg-green-400 active:scale-95 text-slate-950 text-sm font-bold transition-all">
            <Download size={16} /> Tải APK
          </a>
        </section>
      )}
      {tv && (
        <section className="relative overflow-hidden rounded-2xl border border-sky-400/25 bg-gradient-to-br from-sky-500/15 via-slate-900/60 to-slate-900/40 p-4 md:p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-sky-500/20 flex items-center justify-center shrink-0">
              <Tv className="text-sky-300" size={26} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white font-extrabold text-[15px] md:text-lg leading-tight">{d.tvTitle}</p>
              {d.tvNote && <p className="text-slate-400 text-xs md:text-sm mt-1 line-clamp-2">{d.tvNote}</p>}
              {d.tvVersion && <p className="text-sky-300/80 text-[11px] mt-1 font-semibold">Phiên bản {d.tvVersion}</p>}
            </div>
            <a href="/app-tv"
              className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 active:scale-95 text-slate-950 text-sm font-bold transition-all">
              <Download size={16} /> Tải APK
            </a>
          </div>
          <div className="mt-3 rounded-xl bg-black/30 border border-white/10 px-3 py-2.5 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-400">Trên TV: mở app <b className="text-slate-200">Downloader</b> rồi nhập</p>
              <p className="text-sky-200 font-mono text-sm md:text-[15px] font-bold truncate">
                {d.tvCode ? <>Mã <span className="text-white">{d.tvCode}</span> <span className="text-slate-500 font-normal">hoặc</span> {tvShort}</> : tvShort}
              </p>
            </div>
            <CopyBtn text={d.tvCode || TV_SHORT_LINK} />
          </div>
        </section>
      )}
    </div>
  );
}

/** Trang /app-tv: tự chuyển tới file APK app TV (link admin nhập, hoặc bản mới nhất trên GitHub). */
export function AppTvPage() {
  const [state, setState] = useState<{ url: string; version: string } | null | 'fail'>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const d = await loadAppDownloadCached();
      let target: { url: string; version: string } | null = d.tvUrl ? { url: d.tvUrl, version: d.tvVersion } : await latestTvApk();
      if (!alive) return;
      if (!target) { setState('fail'); return; }
      if (d.tvVersion) target = { ...target, version: d.tvVersion };
      setState(target);
      window.location.replace(target.url);
    })();
    return () => { alive = false; };
  }, []);
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center rounded-3xl border border-sky-400/25 bg-slate-900/70 p-7">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-500/20 flex items-center justify-center"><Tv className="text-sky-300" size={32} /></div>
        <h1 className="text-white text-xl font-black mt-4">Đảo Phim TV</h1>
        {state === null && <p className="text-slate-400 text-sm mt-2 flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> Đang chuẩn bị file tải…</p>}
        {state && state !== 'fail' && (
          <>
            <p className="text-slate-400 text-sm mt-2">File APK đang được tải{state.version ? ` (phiên bản ${state.version})` : ''}. Nếu chưa tự tải, bấm nút bên dưới.</p>
            <a href={state.url} className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-400 text-slate-950 font-bold"><Download size={18} /> Tải DaoPhim-TV.apk</a>
          </>
        )}
        {state === 'fail' && <p className="text-red-300 text-sm mt-2">Chưa có bản app TV để tải. Vui lòng quay lại sau.</p>}
        <p className="text-[12px] text-slate-500 mt-5 leading-relaxed">Cài xong, mở app <b>Đảo Phim TV</b> trên màn hình chính TV. Nếu TV chặn cài đặt, vào Cài đặt → Bảo mật → cho phép cài app từ nguồn không xác định (cho app Downloader).</p>
      </div>
    </div>
  );
}
