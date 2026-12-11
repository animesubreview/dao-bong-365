// ═══════════════════════════════════════════════════════════════════════════════
//  THEME ENGINE — Tuỳ biến TOÀN BỘ giao diện Đảo Phim
//  Toàn site được viết bằng class Tailwind (bg-slate-*, text-green-*, ...). Tailwind v4
//  đọc màu từ biến CSS (--color-green-500, --color-slate-950...) nên chỉ cần ghi đè các
//  biến đó trên <html> là mọi component tự đổi màu — không phải sửa từng file.
//
//  Lưu trong localStorage ('dp_theme_prefs'), đồng bộ lên tài khoản nếu đã đăng nhập.
//  'dp_theme' (dark/light) vẫn được ghi để script chống nháy trong index.html dùng.
// ═══════════════════════════════════════════════════════════════════════════════

export type ThemeMode = 'dark' | 'light' | 'amoled' | 'system';
export type SurfaceTone = 'navy' | 'graphite' | 'midnight' | 'plum' | 'forest' | 'espresso';
export type FontChoice = 'nunito' | 'inter' | 'be-vietnam' | 'montserrat' | 'lexend' | 'system';
export type RadiusChoice = 'sharp' | 'soft' | 'round';
export type PosterSize = 'sm' | 'md' | 'lg';
export type Ambient = 'glow' | 'aurora' | 'spotlight' | 'none';

export interface ThemePrefs {
  mode: ThemeMode;
  accent: string;        // hex #rrggbb
  surface: SurfaceTone;  // tông nền (chế độ tối)
  font: FontChoice;
  radius: RadiusChoice;
  fontScale: number;     // 0.9 – 1.15
  poster: PosterSize;
  ambient: Ambient;
  glass: boolean;        // hiệu ứng kính mờ (backdrop-filter)
  motion: boolean;       // hiệu ứng chuyển động
  preset?: string;       // id preset đang dùng (để highlight), undefined = tuỳ chỉnh
  updatedAt?: number;
}

export const DEFAULT_PREFS: ThemePrefs = {
  mode: 'dark',
  accent: '#22c55e',
  surface: 'navy',
  font: 'nunito',
  radius: 'soft',
  fontScale: 1,
  poster: 'md',
  ambient: 'glow',
  glass: true,
  motion: true,
  preset: 'dao-phim',
};

export interface ThemePreset {
  id: string;
  name: string;
  desc: string;
  prefs: Partial<ThemePrefs>;
}

export const PRESETS: ThemePreset[] = [
  { id: 'dao-phim',  name: 'Đảo Phim',      desc: 'Xanh lá nguyên bản',         prefs: { mode: 'dark', accent: '#22c55e', surface: 'navy', ambient: 'glow' } },
  { id: 'crimson',   name: 'Rạp Đỏ',        desc: 'Đỏ nhung rạp chiếu',          prefs: { mode: 'dark', accent: '#e11d48', surface: 'graphite', ambient: 'spotlight' } },
  { id: 'gold',      name: 'Hoàng Kim',     desc: 'Vàng sang trọng trên nền đen', prefs: { mode: 'amoled', accent: '#eab308', surface: 'graphite', ambient: 'spotlight' } },
  { id: 'ocean',     name: 'Đại Dương',     desc: 'Xanh biển sâu',               prefs: { mode: 'dark', accent: '#0ea5e9', surface: 'midnight', ambient: 'aurora' } },
  { id: 'neon',      name: 'Tím Neon',      desc: 'Cyberpunk tím hồng',          prefs: { mode: 'dark', accent: '#a855f7', surface: 'plum', ambient: 'aurora' } },
  { id: 'sunset',    name: 'Hoàng Hôn',     desc: 'Cam ấm áp',                   prefs: { mode: 'dark', accent: '#f97316', surface: 'espresso', ambient: 'glow' } },
  { id: 'sakura',    name: 'Anh Đào',       desc: 'Hồng phấn dịu mắt',           prefs: { mode: 'dark', accent: '#ec4899', surface: 'plum', ambient: 'glow' } },
  { id: 'mint',      name: 'Bạc Hà',        desc: 'Xanh ngọc mát lạnh',          prefs: { mode: 'dark', accent: '#14b8a6', surface: 'forest', ambient: 'aurora' } },
  { id: 'oled',      name: 'OLED Đen',      desc: 'Đen tuyền, tiết kiệm pin',    prefs: { mode: 'amoled', accent: '#f8fafc', surface: 'graphite', ambient: 'none' } },
  { id: 'daylight',  name: 'Ban Ngày',      desc: 'Sáng sủa, dễ đọc',            prefs: { mode: 'light', accent: '#2563eb', surface: 'navy', ambient: 'none' } },
  { id: 'paper',     name: 'Giấy Kem',      desc: 'Sáng ấm, đỏ son',             prefs: { mode: 'light', accent: '#dc2626', surface: 'navy', ambient: 'glow' } },
];

export const ACCENTS = ['#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#e11d48', '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#f8fafc'];

/** Nền chế độ tối: [950, 900, 800, 700] */
export const SURFACES: Record<SurfaceTone, { name: string; c: [string, string, string, string] }> = {
  navy:     { name: 'Xanh đêm',   c: ['#0a0c12', '#10131c', '#171b27', '#232838'] },
  graphite: { name: 'Than chì',   c: ['#0b0b0d', '#131316', '#1c1c21', '#2a2a31'] },
  midnight: { name: 'Nửa đêm',    c: ['#060b18', '#0c1426', '#131d35', '#1f2b4a'] },
  plum:     { name: 'Mận chín',   c: ['#0e0914', '#160f1f', '#21172d', '#302240'] },
  forest:   { name: 'Rừng thẳm',  c: ['#07100d', '#0d1814', '#14231d', '#1f332b'] },
  espresso: { name: 'Cà phê',     c: ['#110c09', '#19120e', '#241a14', '#35271e'] },
};
const AMOLED: [string, string, string, string] = ['#000000', '#0a0a0a', '#141414', '#222222'];

export const FONTS: Record<FontChoice, { name: string; css: string; gf?: string }> = {
  nunito:       { name: 'Nunito',          css: "'Nunito', system-ui, sans-serif", gf: 'Nunito:wght@400;600;700;800;900' },
  inter:        { name: 'Inter',           css: "'Inter', system-ui, sans-serif",  gf: 'Inter:wght@400;500;600;700;800;900' },
  'be-vietnam': { name: 'Be Vietnam Pro',  css: "'Be Vietnam Pro', system-ui, sans-serif", gf: 'Be+Vietnam+Pro:wght@400;500;600;700;800;900' },
  montserrat:   { name: 'Montserrat',      css: "'Montserrat', system-ui, sans-serif", gf: 'Montserrat:wght@400;500;600;700;800;900' },
  lexend:       { name: 'Lexend',          css: "'Lexend', system-ui, sans-serif", gf: 'Lexend:wght@400;500;600;700;800;900' },
  system:       { name: 'Hệ thống',        css: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
};

const RADIUS_SCALE: Record<RadiusChoice, number> = { sharp: 0.3, soft: 1, round: 1.45 };
const RADIUS_BASE: Record<string, number> = { xs: 0.125, sm: 0.25, md: 0.375, lg: 0.5, xl: 0.75, '2xl': 1, '3xl': 1.5, '4xl': 2 };
const POSTER_SCALE: Record<PosterSize, number> = { sm: 0.85, md: 1, lg: 1.2 };

const KEY = 'dp_theme_prefs';
const LEGACY_KEY = 'dp_theme';

// ─── Màu ─────────────────────────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [34, 197, 94];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
function mix(a: [number, number, number], b: [number, number, number], t: number): string {
  return toHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}
/** Độ sáng cảm nhận 0..1 */
export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function isValidHex(s: string) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s.trim()); }

/** Sinh dải 50→950 từ 1 màu nhấn (500 = màu gốc) */
export function buildScale(hex: string): Record<number, string> {
  const base = hexToRgb(hex);
  const W: [number, number, number] = [255, 255, 255];
  const K: [number, number, number] = [0, 0, 0];
  return {
    50: mix(base, W, 0.92), 100: mix(base, W, 0.82), 200: mix(base, W, 0.64), 300: mix(base, W, 0.42),
    400: mix(base, W, 0.2), 500: toHex(...base), 600: mix(base, K, 0.16), 700: mix(base, K, 0.32),
    800: mix(base, K, 0.48), 900: mix(base, K, 0.6), 950: mix(base, K, 0.74),
  };
}

// ─── Lưu / đọc ─────────────────────────────────────────────────────────────────
let current: ThemePrefs | null = null;
let siteDefault: Partial<ThemePrefs> | null = null;

export function getPrefs(): ThemePrefs {
  if (current) return current;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { current = sanitize(JSON.parse(raw)); return current; }
    // Người dùng cũ chỉ có dp_theme = light/dark
    const legacy = localStorage.getItem(LEGACY_KEY);
    current = { ...DEFAULT_PREFS, ...(siteDefault || {}), ...(legacy === 'light' ? { mode: 'light' as ThemeMode, preset: undefined } : {}) };
  } catch { current = { ...DEFAULT_PREFS }; }
  return current!;
}

export function hasCustomPrefs() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

export function sanitize(p: any): ThemePrefs {
  const o: ThemePrefs = { ...DEFAULT_PREFS };
  if (!p || typeof p !== 'object') return o;
  if (['dark', 'light', 'amoled', 'system'].includes(p.mode)) o.mode = p.mode;
  if (typeof p.accent === 'string' && isValidHex(p.accent)) o.accent = p.accent;
  if (p.surface in SURFACES) o.surface = p.surface;
  if (p.font in FONTS) o.font = p.font;
  if (p.radius in RADIUS_SCALE) o.radius = p.radius;
  if (typeof p.fontScale === 'number') o.fontScale = Math.min(1.15, Math.max(0.9, p.fontScale));
  if (p.poster in POSTER_SCALE) o.poster = p.poster;
  if (['glow', 'aurora', 'spotlight', 'none'].includes(p.ambient)) o.ambient = p.ambient;
  if (typeof p.glass === 'boolean') o.glass = p.glass;
  if (typeof p.motion === 'boolean') o.motion = p.motion;
  o.preset = typeof p.preset === 'string' ? p.preset : undefined;
  o.updatedAt = typeof p.updatedAt === 'number' ? p.updatedAt : undefined;
  return o;
}

const listeners = new Set<(p: ThemePrefs) => void>();
export function subscribePrefs(cb: (p: ThemePrefs) => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }

export function setPrefs(patch: Partial<ThemePrefs>, opts: { keepPreset?: boolean; silentSync?: boolean } = {}) {
  const next = sanitize({ ...getPrefs(), ...patch, updatedAt: Date.now() });
  if (!opts.keepPreset && !('preset' in patch)) next.preset = undefined;
  current = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  applyPrefs(next);
  listeners.forEach(l => l(next));
  window.dispatchEvent(new Event('dp-theme'));
  if (!opts.silentSync) window.dispatchEvent(new CustomEvent('dp-theme-save', { detail: next }));
}

export function applyPreset(id: string) {
  const p = PRESETS.find(x => x.id === id);
  if (!p) return;
  setPrefs({ ...p.prefs, preset: id });
}

export function resetPrefs() {
  try { localStorage.removeItem(KEY); } catch {}
  current = null;
  setPrefs({ ...DEFAULT_PREFS, ...(siteDefault || {}) }, { keepPreset: true });
}

/** Giao diện mặc định do admin chọn (site_settings.themePreset) — chỉ áp khi người xem chưa tự chỉnh */
export function setSiteDefaultPreset(id?: string) {
  const p = PRESETS.find(x => x.id === id);
  siteDefault = p ? { ...p.prefs, preset: p.id } : null;
  if (!hasCustomPrefs()) {
    current = null;
    const next = getPrefs();
    applyPrefs(next);
    listeners.forEach(l => l(next));
    window.dispatchEvent(new Event('dp-theme'));
  }
}

export function exportPrefs(): string { return JSON.stringify(getPrefs(), null, 2); }
export function importPrefs(json: string): boolean {
  try { setPrefs(sanitize(JSON.parse(json)), { keepPreset: true }); return true; } catch { return false; }
}

// ─── Áp dụng lên <html> ────────────────────────────────────────────────────────
let mql: MediaQueryList | null = null;
export function resolvedMode(p: ThemePrefs = getPrefs()): 'dark' | 'light' | 'amoled' {
  if (p.mode !== 'system') return p.mode;
  try { return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; } catch { return 'dark'; }
}

const loadedFonts = new Set<string>();
function ensureFont(f: FontChoice) {
  const gf = FONTS[f]?.gf;
  if (!gf || loadedFonts.has(f) || f === 'nunito' || f === 'inter') return; // Nunito/Inter đã nạp sẵn trong index.html
  loadedFonts.add(f);
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${gf}&display=swap`;
  document.head.appendChild(l);
}

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export function applyPrefs(p: ThemePrefs = getPrefs()) {
  const el = document.documentElement;
  const st = el.style;
  const mode = resolvedMode(p);
  const light = mode === 'light';

  // 1) Sáng / tối (giữ cơ chế data-theme="light" sẵn có trong index.css)
  if (light) el.setAttribute('data-theme', 'light'); else el.removeAttribute('data-theme');
  el.setAttribute('data-mode', mode);
  try { localStorage.setItem(LEGACY_KEY, light ? 'light' : 'dark'); } catch {}

  // 2) Màu nhấn → ghi đè dải green-* & emerald-* (màu thương hiệu dùng khắp site)
  //    Màu nhấn quá sáng (vd trắng) thì 500 vẫn dùng được làm nền nút, chữ trên nút tự đổi sang tối.
  let accent = p.accent;
  if (light && luminance(accent) > 0.7) accent = '#16151b'; // nhấn trắng trên nền sáng → đổi sang đen
  const sc = buildScale(accent);
  const textShade = light ? { 300: sc[700], 400: sc[600] } : { 300: sc[300], 400: sc[400] };
  for (const s of SHADES) {
    const v = (textShade as any)[s] || sc[s];
    st.setProperty(`--color-green-${s}`, v);
    st.setProperty(`--color-emerald-${s}`, v);
  }
  const [r, g, b] = hexToRgb(accent);
  st.setProperty('--color-primary', sc[500]);
  st.setProperty('--color-primary-light', light ? sc[600] : sc[400]);
  st.setProperty('--primary', sc[500]);
  st.setProperty('--primary-light', light ? sc[600] : sc[400]);
  st.setProperty('--primary-dark', sc[700]);
  st.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  st.setProperty('--on-primary', luminance(accent) > 0.45 ? '#0a0a0a' : '#ffffff');

  // 3) Tông nền (chỉ chế độ tối / OLED)
  const surf = mode === 'amoled' ? AMOLED : SURFACES[p.surface].c;
  if (!light) {
    st.setProperty('--color-slate-950', surf[0]);
    st.setProperty('--color-slate-900', surf[1]);
    st.setProperty('--color-slate-800', surf[2]);
    st.setProperty('--color-slate-700', surf[3]);
    st.setProperty('--bg', surf[0]);
    st.setProperty('--surface', surf[1]);
    st.setProperty('--surface-2', surf[2]);
  } else {
    for (const k of ['--color-slate-950', '--color-slate-900', '--color-slate-800', '--color-slate-700', '--bg', '--surface', '--surface-2']) st.removeProperty(k);
  }

  // 4) Phông chữ, cỡ chữ, bo góc, poster
  ensureFont(p.font);
  st.setProperty('--dp-font', FONTS[p.font].css);
  st.fontSize = p.fontScale === 1 ? '' : `${Math.round(16 * p.fontScale * 10) / 10}px`;
  const k = RADIUS_SCALE[p.radius];
  for (const [n, v] of Object.entries(RADIUS_BASE)) st.setProperty(`--radius-${n}`, `${+(v * k).toFixed(3)}rem`);
  st.setProperty('--cw-scale', String(POSTER_SCALE[p.poster]));

  // 5) Hiệu ứng
  el.classList.toggle('dp-no-glass', !p.glass);
  el.classList.toggle('dp-reduce-motion', !p.motion);
  el.setAttribute('data-ambient', p.ambient);

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f4f2ee' : surf[0]);

  // Theo dõi chế độ hệ thống
  if (p.mode === 'system' && !mql) {
    try {
      mql = window.matchMedia('(prefers-color-scheme: light)');
      mql.addEventListener?.('change', () => { if (getPrefs().mode === 'system') { applyPrefs(); window.dispatchEvent(new Event('dp-theme')); } });
    } catch {}
  }
}
