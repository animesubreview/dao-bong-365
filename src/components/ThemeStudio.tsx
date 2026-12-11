import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X, Moon, Sun, Monitor, Smartphone, Check, RotateCcw, Copy, ClipboardPaste, Sparkles,
  Palette, Type, Square, Image as ImageIcon, Wand2, Droplets, Zap, ExternalLink,
} from 'lucide-react';
import {
  ThemePrefs, PRESETS, ACCENTS, SURFACES, FONTS, getPrefs, setPrefs, subscribePrefs, applyPreset,
  resetPrefs, exportPrefs, importPrefs, resolvedMode, isValidHex, SurfaceTone, FontChoice, ThemeMode,
  RadiusChoice, PosterSize, Ambient, buildScale,
} from '../lib/themeEngine';
import { cn } from '../lib/utils';

export function useThemePrefs(): ThemePrefs {
  const [p, setP] = useState<ThemePrefs>(getPrefs());
  useEffect(() => subscribePrefs(setP), []);
  return p;
}

/** Mở bảng tuỳ chỉnh từ bất kỳ đâu: window.dispatchEvent(new Event('open-theme-studio')) */
export const openThemeStudio = () => window.dispatchEvent(new Event('open-theme-studio'));

function Section({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="py-4 border-b border-white/[0.06] last:border-0">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-7 h-7 rounded-lg bg-[rgba(var(--accent-rgb),.14)] text-[var(--primary-light)] flex items-center justify-center">{icon}</span>
        <h4 className="text-[13px] font-black text-white uppercase tracking-wide">{title}</h4>
        {hint && <span className="ml-auto text-[11px] text-slate-500">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string; icon?: React.ReactNode }[] }) {
  return (
    <div className="grid gap-1.5 p-1 rounded-2xl bg-slate-950/60 border border-white/[0.06]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map(o => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)}
          className={cn('flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11.5px] font-bold transition-all',
            value === o.v ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-lg shadow-[rgba(var(--accent-rgb),.3)]' : 'text-slate-400 hover:text-white hover:bg-white/[0.05]')}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label, desc, icon }: { on: boolean; onChange: (v: boolean) => void; label: string; desc: string; icon: React.ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="w-full flex items-center gap-3 py-2.5 text-left group">
      <span className="w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center text-slate-300 shrink-0">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-white">{label}</span>
        <span className="block text-[11.5px] text-slate-500 leading-snug">{desc}</span>
      </span>
      <span role="switch" aria-checked={on} className={cn('relative w-11 h-6 rounded-full transition-colors shrink-0', on ? 'bg-[var(--primary)]' : 'bg-slate-700')}>
        <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[22px]' : 'translate-x-0.5')} style={{ background: '#fff' }} />
      </span>
    </button>
  );
}

/** Thẻ xem trước nhỏ của 1 preset */
function PresetCard({ id, name, desc, prefs, active, onClick }: { key?: string; id: string; name: string; desc: string; prefs: Partial<ThemePrefs>; active: boolean; onClick: () => void }) {
  const light = prefs.mode === 'light';
  const surf = prefs.mode === 'amoled' ? ['#000', '#0a0a0a', '#141414'] : light ? ['#f4f2ee', '#ffffff', '#ece9e3'] : SURFACES[(prefs.surface || 'navy') as SurfaceTone].c;
  const acc = prefs.accent || '#22c55e';
  const sc = buildScale(acc);
  return (
    <button type="button" onClick={onClick} data-keep-dark
      className={cn('relative text-left rounded-2xl overflow-hidden border transition-all hover:-translate-y-0.5',
        active ? 'border-[var(--primary)] ring-2 ring-[rgba(var(--accent-rgb),.35)]' : 'border-white/10 hover:border-white/25')}>
      <div className="h-[74px] p-2 relative" style={{ background: `radial-gradient(120px 60px at 20% 0%, ${acc}33, transparent 70%), ${surf[0]}` }}>
        <div className="flex items-center gap-1 mb-1.5">
          <span className="w-2 h-2 rounded-full" style={{ background: acc }} />
          <span className="h-1.5 w-8 rounded-full" style={{ background: light ? '#16151b33' : '#ffffff33' }} />
          <span className="ml-auto h-3 w-6 rounded-full" style={{ background: acc }} />
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3].map(i => (
            <span key={i} className="flex-1 h-[38px] rounded-md" style={{ background: i === 0 ? `linear-gradient(160deg, ${sc[400]}, ${sc[800]})` : surf[2] }} />
          ))}
        </div>
      </div>
      <div className="px-2.5 py-2" style={{ background: surf[1] }}>
        <p className="text-[12.5px] font-black truncate" style={{ color: light ? '#16151b' : '#fff' }}>{name}</p>
        <p className="text-[10.5px] truncate" style={{ color: light ? '#57535f' : '#94a3b8' }}>{desc}</p>
      </div>
      {active && <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: acc, color: '#fff' }}><Check size={12} strokeWidth={3} /></span>}
      <span className="sr-only">{id}</span>
    </button>
  );
}

export function ThemeStudioPanel({ compact = false }: { compact?: boolean }) {
  const p = useThemePrefs();
  const mode = resolvedMode(p);
  const [hex, setHex] = useState(p.accent);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setHex(p.accent), [p.accent]);

  // Nạp trước các phông để phần chọn phông hiển thị đúng mặt chữ
  useEffect(() => {
    const fams = Object.values(FONTS).map(f => f.gf).filter(Boolean).filter(g => !/^Nunito|^Inter/.test(g!));
    const id = 'dp-font-preview';
    if (document.getElementById(id)) return;
    const l = document.createElement('link');
    l.id = id; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?${fams.map(f => `family=${f}`).join('&')}&display=swap`;
    document.head.appendChild(l);
  }, []);

  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(null), 2200); };
  const set = (patch: Partial<ThemePrefs>) => setPrefs(patch);

  return (
    <div className={cn('text-slate-300', compact ? '' : '')}>
      <Section icon={<Sparkles size={15} />} title="Giao diện có sẵn" hint={`${PRESETS.length} mẫu`}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PRESETS.map(pr => <PresetCard key={pr.id} {...pr} active={p.preset === pr.id} onClick={() => applyPreset(pr.id)} />)}
        </div>
      </Section>

      <Section icon={<Moon size={15} />} title="Chế độ hiển thị">
        <Seg<ThemeMode> value={p.mode} onChange={v => set({ mode: v })} options={[
          { v: 'dark', label: 'Tối', icon: <Moon size={16} /> },
          { v: 'light', label: 'Sáng', icon: <Sun size={16} /> },
          { v: 'amoled', label: 'OLED', icon: <Smartphone size={16} /> },
          { v: 'system', label: 'Tự động', icon: <Monitor size={16} /> },
        ]} />
      </Section>

      <Section icon={<Palette size={15} />} title="Màu nhấn" hint={p.accent.toUpperCase()}>
        <div className="flex flex-wrap gap-2">
          {ACCENTS.map(c => (
            <button key={c} type="button" onClick={() => set({ accent: c })} aria-label={`Màu ${c}`}
              className={cn('w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center',
                p.accent.toLowerCase() === c ? 'border-white scale-110' : 'border-transparent')}
              style={{ background: c, boxShadow: p.accent.toLowerCase() === c ? `0 0 0 3px ${c}55` : undefined }}>
              {p.accent.toLowerCase() === c && <Check size={14} strokeWidth={3} style={{ color: c === '#f8fafc' ? '#000' : '#fff' }} />}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <label className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10 cursor-pointer shrink-0" style={{ background: p.accent }} title="Chọn màu bất kỳ">
            <input type="color" value={p.accent} onChange={e => set({ accent: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" />
          </label>
          <input value={hex} onChange={e => { setHex(e.target.value); if (isValidHex(e.target.value)) set({ accent: e.target.value }); }}
            className="input-field !py-2.5 font-mono uppercase" placeholder="#22C55E" maxLength={7} />
        </div>
      </Section>

      <Section icon={<Droplets size={15} />} title="Tông nền" hint={mode === 'dark' ? undefined : mode === 'light' ? 'Chỉ áp dụng ở chế độ tối' : 'OLED dùng nền đen tuyền'}>
        <div className={cn('grid grid-cols-3 gap-2', mode !== 'dark' && 'opacity-50')}>
          {(Object.keys(SURFACES) as SurfaceTone[]).map(k => (
            <button key={k} type="button" onClick={() => set({ surface: k, mode: p.mode === 'light' || p.mode === 'amoled' ? 'dark' : p.mode })}
              className={cn('rounded-xl p-1.5 border text-left transition-all', p.surface === k ? 'border-[var(--primary)]' : 'border-white/10 hover:border-white/25')} data-keep-dark>
              <span className="flex h-7 rounded-lg overflow-hidden">
                {SURFACES[k].c.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
              </span>
              <span className="block text-[11px] font-bold mt-1 px-0.5 text-slate-300">{SURFACES[k].name}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section icon={<Type size={15} />} title="Phông chữ & cỡ chữ" hint={`${Math.round(p.fontScale * 100)}%`}>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontChoice[]).map(f => (
            <button key={f} type="button" onClick={() => set({ font: f })}
              className={cn('rounded-xl px-3 py-2.5 border text-left transition-all', p.font === f ? 'border-[var(--primary)] bg-[rgba(var(--accent-rgb),.1)]' : 'border-white/10 hover:border-white/25')}>
              <span className="block text-lg font-extrabold text-white leading-none" style={{ fontFamily: FONTS[f].css }}>Aa Phim</span>
              <span className="block text-[11px] text-slate-400 mt-1">{FONTS[f].name}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="text-xs font-bold text-slate-400">A</span>
          <input type="range" min={0.9} max={1.15} step={0.025} value={p.fontScale} onChange={e => set({ fontScale: parseFloat(e.target.value) })}
            className="flex-1" style={{ accentColor: 'var(--primary)' }} aria-label="Cỡ chữ" />
          <span className="text-lg font-bold text-slate-200">A</span>
        </div>
      </Section>

      <Section icon={<Square size={15} />} title="Bo góc & poster">
        <Seg<RadiusChoice> value={p.radius} onChange={v => set({ radius: v })} options={[
          { v: 'sharp', label: 'Vuông', icon: <span className="w-4 h-4 border-2 border-current rounded-[1px]" /> },
          { v: 'soft', label: 'Vừa', icon: <span className="w-4 h-4 border-2 border-current rounded-[5px]" /> },
          { v: 'round', label: 'Tròn', icon: <span className="w-4 h-4 border-2 border-current rounded-[8px]" /> },
        ]} />
        <div className="mt-2.5">
          <Seg<PosterSize> value={p.poster} onChange={v => set({ poster: v })} options={[
            { v: 'sm', label: 'Poster nhỏ', icon: <ImageIcon size={13} /> },
            { v: 'md', label: 'Vừa', icon: <ImageIcon size={16} /> },
            { v: 'lg', label: 'Poster lớn', icon: <ImageIcon size={19} /> },
          ]} />
        </div>
      </Section>

      <Section icon={<Wand2 size={15} />} title="Hiệu ứng">
        <Seg<Ambient> value={p.ambient} onChange={v => set({ ambient: v })} options={[
          { v: 'glow', label: 'Hào quang' },
          { v: 'spotlight', label: 'Đèn rọi' },
          { v: 'aurora', label: 'Cực quang' },
          { v: 'none', label: 'Trơn' },
        ]} />
        <div className="mt-2">
          <Toggle on={p.glass} onChange={v => set({ glass: v })} icon={<Droplets size={16} />} label="Kính mờ (glassmorphism)" desc="Tắt đi để máy yếu, TV chạy mượt hơn" />
          <Toggle on={p.motion} onChange={v => set({ motion: v })} icon={<Zap size={16} />} label="Hiệu ứng chuyển động" desc="Hoạt ảnh, chuyển cảnh, hiệu ứng nổi" />
        </div>
      </Section>

      <div className="pt-4 grid grid-cols-3 gap-2">
        <button type="button" onClick={() => { resetPrefs(); flash('Đã khôi phục giao diện mặc định'); }}
          className="flex flex-col items-center gap-1 rounded-xl py-2.5 bg-white/[0.05] hover:bg-white/[0.09] text-[11px] font-bold text-slate-300"><RotateCcw size={16} />Mặc định</button>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(exportPrefs()); flash('Đã sao chép mã giao diện'); } catch { flash('Không sao chép được'); } }}
          className="flex flex-col items-center gap-1 rounded-xl py-2.5 bg-white/[0.05] hover:bg-white/[0.09] text-[11px] font-bold text-slate-300"><Copy size={16} />Xuất mã</button>
        <button type="button" onClick={async () => {
          let txt = '';
          try { txt = await navigator.clipboard.readText(); } catch { txt = window.prompt('Dán mã giao diện vào đây:') || ''; }
          flash(txt && importPrefs(txt) ? 'Đã áp dụng giao diện' : 'Mã giao diện không hợp lệ');
        }} className="flex flex-col items-center gap-1 rounded-xl py-2.5 bg-white/[0.05] hover:bg-white/[0.09] text-[11px] font-bold text-slate-300"><ClipboardPaste size={16} />Nhập mã</button>
      </div>
      <p className="text-[11px] text-slate-500 text-center mt-3">Giao diện được lưu trên thiết bị và tự đồng bộ theo tài khoản khi bạn đăng nhập.</p>
      {msg && <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[10060] px-4 py-2.5 rounded-full bg-slate-900 border border-white/10 text-sm font-bold text-white shadow-2xl dp-pop">{msg}</div>}
    </div>
  );
}

/** Ngăn kéo bên phải, mở bằng sự kiện 'open-theme-studio' */
export default function ThemeStudioDrawer() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener('open-theme-studio', on);
    return () => window.removeEventListener('open-theme-studio', on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[10040]" role="dialog" aria-label="Tuỳ chỉnh giao diện">
      <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <aside className="dp-slide-in absolute right-0 top-0 bottom-0 w-full max-w-[440px] bg-slate-900 border-l border-white/10 shadow-2xl flex flex-col">
        <header className="flex items-center gap-3 px-5 h-16 border-b border-white/[0.06] shrink-0">
          <span className="w-9 h-9 rounded-xl dp-accent-bg flex items-center justify-center"><Palette size={18} /></span>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-black leading-tight">Tuỳ chỉnh giao diện</h3>
            <p className="text-[11.5px] text-slate-500">Thay đổi được áp dụng ngay lập tức</p>
          </div>
          <Link to="/giao-dien" onClick={() => setOpen(false)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5" title="Mở trang đầy đủ"><ExternalLink size={17} /></Link>
          <button onClick={() => setOpen(false)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5" aria-label="Đóng"><X size={19} /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 pb-8 dp-scroll-thin">
          <ThemeStudioPanel compact />
        </div>
      </aside>
    </div>
  );
}
