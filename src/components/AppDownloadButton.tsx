import React, { useEffect, useState } from 'react';
import { Smartphone, Download } from 'lucide-react';
import { AppDownload, loadAppDownloadCached } from '../lib/appConfig';

function useAppDownload(): AppDownload | null {
  const [d, setD] = useState<AppDownload | null>(null);
  useEffect(() => {
    let alive = true;
    loadAppDownloadCached().then(v => { if (alive) setD(v); });
    return () => { alive = false; };
  }, []);
  return d;
}

/** Nút nhỏ trên thanh header: chỉ hiện khi admin bật + có link. */
export function AppDownloadHeaderButton() {
  const d = useAppDownload();
  if (!d || !d.enabled || !d.url || !d.showHeader) return null;
  return (
    <a href={d.url} target="_blank" rel="noopener noreferrer" title={d.title}
      className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-green-500 hover:bg-green-400 text-slate-950 text-xs font-bold shrink-0 transition-colors">
      <Smartphone size={15} />
      <span className="hidden sm:inline">Tải app</span>
    </a>
  );
}

/** Thẻ lớn ở trang chủ mời tải app. */
export function AppDownloadBanner() {
  const d = useAppDownload();
  if (!d || !d.enabled || !d.url || !d.showHome) return null;
  return (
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
  );
}
