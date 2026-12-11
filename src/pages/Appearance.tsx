import React from 'react';
import { Palette, Play, Star, Heart, Bell, Search, MessageCircle } from 'lucide-react';
import { ThemeStudioPanel, useThemePrefs } from '../components/ThemeStudio';
import { PRESETS, FONTS, SURFACES, resolvedMode } from '../lib/themeEngine';
import { useSEO } from '../hooks/useSEO';

/** Bản xem trước trực tiếp — dùng chính các class của site nên phản ánh đúng giao diện thật */
function LivePreview() {
  const p = useThemePrefs();
  const preset = PRESETS.find(x => x.id === p.preset);
  const mode = resolvedMode(p);
  return (
    <div className="rounded-3xl border border-white/[0.08] overflow-hidden bg-slate-950 shadow-2xl">
      {/* Thanh điều hướng giả */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.06] bg-slate-900/60">
        <span className="w-8 h-8 rounded-xl dp-accent-bg flex items-center justify-center font-black text-sm">Đ</span>
        <span className="font-black text-white">Đảo Phim</span>
        <span className="hidden sm:flex gap-3 ml-4 text-sm font-bold"><span className="text-green-400">Trang chủ</span><span className="text-slate-400">Phim bộ</span><span className="text-slate-400">Phim lẻ</span></span>
        <span className="ml-auto flex items-center gap-3 text-slate-300"><Search size={17} /><MessageCircle size={17} /><Bell size={17} /></span>
      </div>
      {/* Banner giả */}
      <div className="relative h-[190px] overflow-hidden" data-keep-dark>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(400px 200px at 75% 30%, rgba(var(--accent-rgb),.45), transparent 70%), linear-gradient(120deg,#0b1020,#1b1030 60%,#05070d)' }} />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
        <div className="relative p-5 h-full flex flex-col justify-end max-w-[70%]">
          <span className="text-[11px] font-black uppercase tracking-widest text-green-400">#1 Thịnh hành</span>
          <h3 className="banner-title text-3xl text-white mt-1" style={{ color: '#fff' }}>Hành Tinh Cát</h3>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-300" style={{ color: '#cbd5e1' }}><Star size={12} className="text-amber-400" fill="currentColor" />9.1 · 2026 · 4K</div>
          <div className="flex gap-2 mt-3">
            <span className="btn-primary !px-4 !py-2 text-sm"><Play size={14} fill="currentColor" className="mr-1.5" />Xem ngay</span>
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-white" style={{ color: '#fff' }}><Heart size={16} /></span>
          </div>
        </div>
      </div>
      {/* Hàng poster giả */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3"><h4 className="section-title !text-base">Phim mới cập nhật</h4><span className="text-xs font-bold text-green-400">Xem tất cả</span></div>
        <div className="flex gap-3 overflow-hidden">
          {['#7c3aed', '#0ea5e9', '#f97316', '#e11d48', '#14b8a6'].map((c, i) => (
            <div key={i} style={{ width: 'var(--cw)' }} className="shrink-0">
              <div className="rounded-2xl overflow-hidden border border-white/[0.06] relative" style={{ aspectRatio: '2/3', background: `linear-gradient(160deg, ${c}, #0b0b12)` }}>
                <span className="absolute bottom-1.5 left-1.5 movie-card-badge bg-[var(--primary)]" style={{ color: 'var(--on-primary)' }}>Tập {i + 3}</span>
              </div>
              <div className="h-2.5 mt-2 rounded bg-slate-700 w-4/5" /><div className="h-2 mt-1.5 rounded bg-slate-800 w-1/2" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[rgba(var(--accent-rgb),.14)] text-green-400 border border-[rgba(var(--accent-rgb),.5)]">Hành động</span>
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800">Tình cảm</span>
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800">Kinh dị</span>
          <input className="input-field !py-1.5 !w-40 !text-xs" placeholder="Ô nhập liệu" readOnly />
        </div>
      </div>
      <div className="px-4 py-3 border-t border-white/[0.06] text-[11.5px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
        <span>Mẫu: <b className="text-slate-300">{preset?.name || 'Tuỳ chỉnh'}</b></span>
        <span>Chế độ: <b className="text-slate-300">{mode === 'amoled' ? 'OLED' : mode === 'light' ? 'Sáng' : 'Tối'}</b></span>
        <span>Nền: <b className="text-slate-300">{SURFACES[p.surface].name}</b></span>
        <span>Phông: <b className="text-slate-300">{FONTS[p.font].name}</b></span>
      </div>
    </div>
  );
}

export default function Appearance() {
  useSEO({ title: 'Tuỳ chỉnh giao diện', description: 'Đổi màu, phông chữ, chế độ sáng tối và toàn bộ giao diện Đảo Phim theo ý bạn.', url: '/giao-dien', noIndex: true });
  return (
    <div className="px-3 md:px-[4.5%] py-6 md:py-10">
      <div className="mb-6">
        <p className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-widest text-green-400"><Palette size={14} />Giao diện</p>
        <h1 className="text-3xl md:text-[40px] font-black text-white leading-tight mt-1">Tuỳ chỉnh giao diện</h1>
        <p className="text-slate-400 mt-1 max-w-2xl">Chọn mẫu có sẵn hoặc tự phối màu nhấn, tông nền, phông chữ, độ bo góc, kích thước poster và hiệu ứng. Mọi thay đổi áp dụng ngay cho toàn bộ website.</p>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_460px] gap-6 items-start">
        <div className="lg:sticky lg:top-[calc(var(--app-header-h,64px)+16px)]"><LivePreview /></div>
        <div className="rounded-3xl bg-slate-900/70 border border-white/[0.07] px-5 pb-5"><ThemeStudioPanel /></div>
      </div>
    </div>
  );
}
