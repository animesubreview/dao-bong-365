/* ════════════════════════════════════════════════════════════════════
   Trang trí hồ sơ: khung avatar (tĩnh / động / quỹ đạo 3D), hiệu ứng tên,
   bộ sưu tập avatar, cảnh giới tu luyện (bậc) và điều kiện mở khoá.
   Mọi khung đều vẽ bằng SVG/CSS ngay trong web → không tốn ảnh, nét mọi kích thước.
   ════════════════════════════════════════════════════════════════════ */
import type { CSSProperties } from 'react';

/* ─── Cảnh giới tu luyện (bậc) theo cấp ─── */
export interface Realm { tier: number; minLevel: number; name: string; icon: string; color: string; desc: string }

export const REALMS: Realm[] = [
  { tier: 1, minLevel: 1, name: 'Tân Binh', icon: '🌱', color: '#86efac', desc: 'Bước chân đầu tiên lên Đảo Phim.' },
  { tier: 2, minLevel: 2, name: 'Mọt Phim', icon: '🍿', color: '#5eead4', desc: 'Đã quen đường, cày phim đều đặn.' },
  { tier: 3, minLevel: 3, name: 'Thánh Phê Bình', icon: '🔥', color: '#c4b5fd', desc: 'Xem nhiều, hiểu nhiều, bình luận chất.' },
  { tier: 4, minLevel: 6, name: 'Cao Thủ Xem Phim', icon: '⚡', color: '#fb923c', desc: 'Ngồi đâu cũng thấy màn hình.' },
  { tier: 5, minLevel: 10, name: 'Huyền Thoại', icon: '💎', color: '#fde047', desc: 'Tên tuổi vang khắp bảng xếp hạng.' },
  { tier: 6, minLevel: 20, name: 'Đại Sư Điện Ảnh', icon: '🏆', color: '#f0abfc', desc: 'Đỉnh cao của người xem phim.' },
];

export function realmOf(level: number): Realm {
  let r = REALMS[0];
  for (const x of REALMS) if (level >= x.minLevel) r = x;
  return r;
}

export function reqText(minLevel: number): string {
  const r = realmOf(minLevel);
  return `Cấp ${minLevel}+ (Bậc ${r.tier})`;
}

/* ─── Quyền của người dùng (để mở khoá) ─── */
export interface Perks { level: number; vip: boolean; vipTier?: string | null; admin: boolean }

/* ─── Khung tĩnh / động ─── */
export type OrnKind = 'petal' | 'star' | 'heart' | 'snow' | 'leaf' | 'flame' | 'bubble' | 'bolt' | 'diamond' | 'note' | 'sparkle';
export type TopKind = 'cat' | 'bunny' | 'crown' | 'halo' | 'horns' | 'bow';

export interface FrameDesign {
  id: string;
  name: string;
  tags: string;                 // từ khoá tìm kiếm (không dấu + tiếng Anh)
  ring?: { colors: string[]; width?: number; style?: 'solid' | 'dashed' | 'double' | 'dots' | 'glow' };
  orn?: { kind: OrnKind; colors: string[]; n: number; size?: number; spread?: 'full' | 'bottom' | 'top' | 'sides' };
  top?: { kind: TopKind; color: string; inner?: string };
  minLevel: number;             // cấp cần cho khung tĩnh
  vip?: boolean;                // khung động cần VIP
}

const G = { gold: ['#fde68a', '#f59e0b', '#b45309'], silver: ['#f8fafc', '#94a3b8', '#475569'] };

export const FRAME_DESIGNS: FrameDesign[] = [
  { id: 'gold-ring', name: 'Vành Hoàng Kim', tags: 'gold vang ring vanh', ring: { colors: G.gold, width: 5, style: 'double' }, minLevel: 1 },
  { id: 'silver-ring', name: 'Vành Bạch Ngân', tags: 'silver bac ring', ring: { colors: G.silver, width: 5, style: 'double' }, minLevel: 1 },
  { id: 'emerald-ring', name: 'Ngọc Lục Bảo', tags: 'green xanh emerald', ring: { colors: ['#6ee7b7', '#10b981', '#065f46'], width: 5, style: 'glow' }, minLevel: 1 },
  { id: 'sapphire-ring', name: 'Lam Ngọc', tags: 'blue xanh duong sapphire', ring: { colors: ['#93c5fd', '#3b82f6', '#1e3a8a'], width: 5, style: 'glow' }, minLevel: 1 },
  { id: 'ruby-ring', name: 'Hồng Ngọc', tags: 'red do ruby', ring: { colors: ['#fda4af', '#e11d48', '#881337'], width: 5, style: 'glow' }, minLevel: 1 },
  { id: 'amethyst-ring', name: 'Tử Thạch Anh', tags: 'purple tim amethyst', ring: { colors: ['#e9d5ff', '#a855f7', '#581c87'], width: 5, style: 'glow' }, minLevel: 2 },
  { id: 'rainbow-ring', name: 'Cầu Vồng', tags: 'rainbow cau vong', ring: { colors: ['#f472b6', '#fbbf24', '#4ade80', '#38bdf8', '#a78bfa'], width: 5 }, minLevel: 2 },
  { id: 'sunset-ring', name: 'Hoàng Hôn', tags: 'sunset hoang hon cam', ring: { colors: ['#fde047', '#fb923c', '#db2777'], width: 5 }, minLevel: 1 },
  { id: 'ice-ring', name: 'Băng Tinh', tags: 'ice bang snow', ring: { colors: ['#ecfeff', '#67e8f9', '#0e7490'], width: 4, style: 'double' }, minLevel: 1 },
  { id: 'neon-cyber', name: 'Neon Cyber', tags: 'neon cyber tech hud', ring: { colors: ['#22d3ee', '#d946ef'], width: 3, style: 'dashed' }, orn: { kind: 'diamond', colors: ['#22d3ee', '#d946ef'], n: 4, size: 5 }, minLevel: 2 },
  { id: 'sakura', name: 'Hoa Anh Đào', tags: 'sakura hoa anh dao pink flower', orn: { kind: 'petal', colors: ['#fbcfe8', '#f9a8d4'], n: 7, size: 9 }, ring: { colors: ['#fce7f3', '#f472b6'], width: 2 }, minLevel: 1 },
  { id: 'sakura-top', name: 'Vương Miện Anh Đào', tags: 'sakura flower crown hoa', orn: { kind: 'petal', colors: ['#fbcfe8', '#f472b6'], n: 5, size: 10, spread: 'top' }, minLevel: 2 },
  { id: 'laurel-gold', name: 'Nguyệt Quế Vàng', tags: 'laurel nguyet que gold leaf', orn: { kind: 'leaf', colors: ['#fde68a', '#d97706'], n: 14, size: 7, spread: 'sides' }, minLevel: 3 },
  { id: 'laurel-silver', name: 'Nguyệt Quế Bạc', tags: 'laurel silver leaf', orn: { kind: 'leaf', colors: ['#f1f5f9', '#94a3b8'], n: 14, size: 7, spread: 'sides' }, minLevel: 2 },
  { id: 'forest', name: 'Rừng Đom Đóm', tags: 'forest rung leaf la dom dom', orn: { kind: 'leaf', colors: ['#4ade80', '#15803d'], n: 9, size: 8, spread: 'bottom' }, ring: { colors: ['#bbf7d0', '#a855f7'], width: 1.5, style: 'dots' }, minLevel: 1 },
  { id: 'flame', name: 'Hoả Diệm', tags: 'fire flame lua', orn: { kind: 'flame', colors: ['#fde047', '#f97316', '#dc2626'], n: 10, size: 9 }, minLevel: 2 },
  { id: 'blue-flame', name: 'Lam Hoả', tags: 'fire blue flame lua xanh', orn: { kind: 'flame', colors: ['#e0f2fe', '#38bdf8', '#1d4ed8'], n: 10, size: 9 }, minLevel: 3 },
  { id: 'stars', name: 'Trời Sao', tags: 'star sao night dem', orn: { kind: 'star', colors: ['#fef08a', '#facc15'], n: 8, size: 6 }, ring: { colors: ['#1e1b4b', '#6366f1'], width: 3 }, minLevel: 1 },
  { id: 'galaxy', name: 'Thiên Hà', tags: 'galaxy thien ha space vu tru', orn: { kind: 'sparkle', colors: ['#f5d0fe', '#a78bfa'], n: 6, size: 7 }, ring: { colors: ['#818cf8', '#c084fc', '#22d3ee'], width: 2.5, style: 'dots' }, minLevel: 2 },
  { id: 'hearts', name: 'Trái Tim', tags: 'heart tim love yeu', orn: { kind: 'heart', colors: ['#fda4af', '#f43f5e'], n: 8, size: 7 }, minLevel: 1 },
  { id: 'love-crown', name: 'Vương Miện Tình Yêu', tags: 'heart love crown', orn: { kind: 'heart', colors: ['#fbcfe8', '#ec4899'], n: 6, size: 6, spread: 'bottom' }, top: { kind: 'crown', color: '#f472b6', inner: '#fde68a' }, minLevel: 3 },
  { id: 'snow', name: 'Bông Tuyết', tags: 'snow tuyet winter dong', orn: { kind: 'snow', colors: ['#f0f9ff', '#7dd3fc'], n: 8, size: 7 }, minLevel: 1 },
  { id: 'winter', name: 'Mùa Đông', tags: 'winter snow ice tuyet', orn: { kind: 'snow', colors: ['#ffffff', '#bae6fd'], n: 6, size: 6, spread: 'top' }, ring: { colors: ['#e0f2fe', '#38bdf8'], width: 4, style: 'double' }, minLevel: 2 },
  { id: 'bubbles', name: 'Bong Bóng', tags: 'bubble bong bong ocean', orn: { kind: 'bubble', colors: ['#a5f3fc', '#22d3ee'], n: 9, size: 6 }, minLevel: 1 },
  { id: 'thunder', name: 'Lôi Điện', tags: 'thunder lightning set dien bolt', orn: { kind: 'bolt', colors: ['#fef08a', '#eab308'], n: 6, size: 9 }, ring: { colors: ['#facc15', '#7c3aed'], width: 3 }, minLevel: 3 },
  { id: 'music', name: 'Giai Điệu', tags: 'music nhac note', orn: { kind: 'note', colors: ['#c4b5fd', '#8b5cf6'], n: 6, size: 8 }, minLevel: 1 },
  { id: 'diamond', name: 'Kim Cương', tags: 'diamond kim cuong', orn: { kind: 'diamond', colors: ['#e0f2fe', '#38bdf8'], n: 8, size: 6 }, ring: { colors: ['#f0f9ff', '#7dd3fc', '#0369a1'], width: 3 }, minLevel: 6 },
  { id: 'cat-pink', name: 'Mèo Hồng', tags: 'cat meo pink', top: { kind: 'cat', color: '#fbcfe8', inner: '#f472b6' }, ring: { colors: ['#fce7f3', '#f9a8d4'], width: 3 }, minLevel: 1 },
  { id: 'cat-black', name: 'Mèo Mun', tags: 'cat meo black den', top: { kind: 'cat', color: '#1f2937', inner: '#f9a8d4' }, ring: { colors: ['#374151', '#111827'], width: 3 }, minLevel: 1 },
  { id: 'bunny', name: 'Thỏ Ngọc', tags: 'bunny rabbit tho', top: { kind: 'bunny', color: '#f8fafc', inner: '#fbcfe8' }, ring: { colors: ['#ffffff', '#e2e8f0'], width: 3 }, minLevel: 2 },
  { id: 'king', name: 'Đế Vương', tags: 'king crown vua vuong mien gold', top: { kind: 'crown', color: '#fbbf24', inner: '#f43f5e' }, ring: { colors: G.gold, width: 4, style: 'double' }, minLevel: 6 },
  { id: 'angel', name: 'Thiên Thần', tags: 'angel thien than halo', top: { kind: 'halo', color: '#fde68a' }, orn: { kind: 'sparkle', colors: ['#ffffff', '#fef9c3'], n: 5, size: 5 }, ring: { colors: ['#ffffff', '#fde68a'], width: 2 }, minLevel: 3 },
  { id: 'devil', name: 'Tiểu Quỷ', tags: 'devil quy horn sung', top: { kind: 'horns', color: '#dc2626' }, ring: { colors: ['#f87171', '#7f1d1d'], width: 3 }, minLevel: 2 },
  { id: 'bow', name: 'Nơ Xinh', tags: 'bow no ribbon', top: { kind: 'bow', color: '#f43f5e', inner: '#fda4af' }, ring: { colors: ['#fecdd3', '#fb7185'], width: 2, style: 'dots' }, minLevel: 1 },
];

/* ─── Quỹ đạo 3D ─── */
export interface OrbitDesign { id: string; name: string; colors: string[]; minLevel: number; vip?: boolean; special?: boolean }

export const ORBITS: OrbitDesign[] = [
  { id: 'silver', name: 'Quỹ Đạo Bạch Ngân', colors: ['#f8fafc', '#94a3b8'], minLevel: 1 },
  { id: 'emerald', name: 'Quỹ Đạo Lục Bảo', colors: ['#6ee7b7', '#059669'], minLevel: 2 },
  { id: 'aurora', name: 'Quỹ Đạo Cực Quang', colors: ['#67e8f9', '#0284c7'], minLevel: 2 },
  { id: 'amethyst', name: 'Quỹ Đạo Tử Tinh', colors: ['#d8b4fe', '#7c3aed'], minLevel: 3 },
  { id: 'rose', name: 'Quỹ Đạo Tinh Hồng', colors: ['#fda4af', '#e11d48'], minLevel: 3 },
  { id: 'lava', name: 'Quỹ Đạo Nham Thạch', colors: ['#fdba74', '#dc2626'], minLevel: 6 },
  { id: 'gold', name: 'Quỹ Đạo Hoàng Kim', colors: ['#fef08a', '#f59e0b'], minLevel: 10 },
  { id: 'galaxy', name: 'Quỹ Đạo Thiên Hà', colors: ['#e0e7ff', '#60a5fa'], minLevel: 10 },
  { id: 'supreme', name: 'Quỹ Đạo Tối Thượng', colors: ['#f472b6', '#fbbf24', '#38bdf8', '#a78bfa'], minLevel: 20, vip: true, special: true },
];

/* ─── Mã khung lưu trong hồ sơ ───
   ''            → không khung
   'auto'        → quỹ đạo tự động theo cấp (mặc định)
   's:<id>'      → khung tĩnh,  'a:<id>' → khung động,  'o:<id>' → quỹ đạo 3D */
export type FrameKind = 'static' | 'anim' | 'orbit';

export interface FrameItem { code: string; kind: FrameKind; name: string; minLevel: number; vip: boolean; tags: string }

export const FRAME_ITEMS: FrameItem[] = [
  ...FRAME_DESIGNS.map(d => ({ code: `s:${d.id}`, kind: 'static' as const, name: d.name, minLevel: d.minLevel, vip: false, tags: d.tags })),
  ...FRAME_DESIGNS.map(d => ({
    code: `a:${d.id}`, kind: 'anim' as const, name: d.name + ' (động)',
    minLevel: Math.max(2, d.minLevel), vip: d.minLevel >= 3 || !!d.vip, tags: d.tags + ' dong anim',
  })),
  ...ORBITS.map(o => ({ code: `o:${o.id}`, kind: 'orbit' as const, name: o.name, minLevel: o.minLevel, vip: !!o.vip, tags: 'orbit quy dao 3d ' + o.id })),
];

export function frameItem(code: string): FrameItem | undefined { return FRAME_ITEMS.find(f => f.code === code); }
export function designOf(id: string) { return FRAME_DESIGNS.find(d => d.id === id); }
export function orbitOf(id: string) { return ORBITS.find(o => o.id === id); }

/** Khung có dùng được không. Khung VIP: cần đủ cấp HOẶC đang có VIP. Admin dùng tất cả. */
export function canUseFrame(code: string, p: Perks): boolean {
  if (!code || code === 'auto' || p.admin) return true;
  const f = frameItem(code); if (!f) return false;
  if (code === 'o:supreme') return p.level >= 20 || (p.vip && p.vipTier === 'SSVIP');
  if (f.vip) return p.vip || p.level >= f.minLevel + 2;
  return p.level >= f.minLevel;
}

export function lockReason(code: string, p: Perks): string {
  const f = frameItem(code); if (!f) return '';
  if (code === 'o:supreme') return 'Cấp 20 hoặc SSVIP';
  if (f.vip) return `VIP hoặc ${reqText(f.minLevel + 2)}`;
  return reqText(f.minLevel);
}

/** Quỹ đạo theo cấp hiện tại (cho khung "Tự động theo Cấp"). */
export function autoOrbit(level: number, admin = false): OrbitDesign {
  if (admin) return ORBITS[ORBITS.length - 1];
  let o = ORBITS[0];
  for (const x of ORBITS) if (!x.special && level >= x.minLevel) o = x;
  return o;
}

/** Đổi mã khung lưu trong hồ sơ thành khung thực tế cần vẽ. Khung hết quyền dùng → quay về tự động. */
export function resolveFrame(code: string | undefined, p: Perks): string {
  const c = code ?? 'auto';
  if (c === '') return '';
  if (c === 'auto' || !canUseFrame(c, p)) return `o:${autoOrbit(p.level, p.admin).id}`;
  return c;
}

/* ─── Hiệu ứng tên ─── */
export interface NameFx { id: string; name: string; minLevel: number; vip?: boolean; css: string; anim?: boolean }

export const NAME_FX: NameFx[] = [
  { id: '', name: 'Mặc định', minLevel: 1, css: '' },
  { id: 'mint', name: 'Bạc Hà', minLevel: 2, css: 'linear-gradient(90deg,#6ee7b7,#22d3ee)' },
  { id: 'ocean', name: 'Đại Dương', minLevel: 3, css: 'linear-gradient(90deg,#38bdf8,#818cf8)' },
  { id: 'sakura', name: 'Anh Đào', minLevel: 3, css: 'linear-gradient(90deg,#f9a8d4,#c084fc)' },
  { id: 'sunset', name: 'Hoàng Hôn', minLevel: 6, css: 'linear-gradient(90deg,#fde047,#fb923c,#f43f5e)' },
  { id: 'gold', name: 'Hoàng Kim', minLevel: 10, css: 'linear-gradient(90deg,#fef3c7,#fbbf24,#fef3c7,#f59e0b)', anim: true },
  { id: 'rainbow', name: 'Cầu Vồng', minLevel: 20, vip: true, css: 'linear-gradient(90deg,#f472b6,#fbbf24,#4ade80,#38bdf8,#a78bfa,#f472b6)', anim: true },
];

export function canUseNameFx(id: string, p: Perks): boolean {
  const n = NAME_FX.find(x => x.id === id); if (!n) return false;
  if (p.admin || !id) return true;
  if (n.vip) return p.level >= n.minLevel || p.vip;
  return p.level >= n.minLevel;
}

export function nameFxStyle(id: string | undefined): CSSProperties | undefined {
  const n = NAME_FX.find(x => x.id === (id || ''));
  if (!n || !n.css) return undefined;
  return {
    backgroundImage: n.css, backgroundSize: n.anim ? '200% 100%' : undefined,
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
    animation: n.anim ? 'nfx-shine 4s linear infinite' : undefined,
  };
}

/* ─── Bộ sưu tập avatar nhân vật (DiceBear, đã dùng sẵn trong web) ─── */
export interface AvatarPack { id: string; name: string; style: string; minLevel: number; seeds: string[] }

const SEEDS = [
  'Mochi', 'Kira', 'Luna', 'Nova', 'Akira', 'Sora', 'Yuki', 'Haru', 'Rin', 'Kai', 'Miku', 'Ren',
  'Hana', 'Taro', 'Aoi', 'Nami', 'Zoro', 'Kenji', 'Emi', 'Riku', 'Mai', 'Shin', 'Yume', 'Koto',
];
const pick = (n: number, off: number) => Array.from({ length: n }, (_, i) => SEEDS[(i + off) % SEEDS.length] + (i >= SEEDS.length ? i : ''));

export const AVATAR_PACKS: AvatarPack[] = [
  { id: 'adventurer', name: 'Phiêu Lưu Ký', style: 'adventurer', minLevel: 1, seeds: pick(24, 0) },
  { id: 'lorelei', name: 'Thiếu Nữ Lorelei', style: 'lorelei', minLevel: 1, seeds: pick(24, 3) },
  { id: 'notionists', name: 'Phác Hoạ', style: 'notionists', minLevel: 1, seeds: pick(24, 5) },
  { id: 'avataaars', name: 'Hoạt Hình Mỹ', style: 'avataaars', minLevel: 1, seeds: pick(24, 7) },
  { id: 'big-smile', name: 'Nụ Cười Lớn', style: 'big-smile', minLevel: 1, seeds: pick(24, 9) },
  { id: 'personas', name: 'Nhân Vật', style: 'personas', minLevel: 1, seeds: pick(24, 11) },
  { id: 'micah', name: 'Nét Vẽ Micah', style: 'micah', minLevel: 2, seeds: pick(24, 13) },
  { id: 'fun-emoji', name: 'Emoji Vui', style: 'fun-emoji', minLevel: 1, seeds: pick(24, 15) },
  { id: 'open-peeps', name: 'Người Que', style: 'open-peeps', minLevel: 2, seeds: pick(24, 17) },
  { id: 'big-ears', name: 'Tai To', style: 'big-ears', minLevel: 2, seeds: pick(24, 19) },
  { id: 'bottts', name: 'Robot', style: 'bottts', minLevel: 3, seeds: pick(24, 21) },
  { id: 'pixel-art', name: 'Pixel 8-bit', style: 'pixel-art', minLevel: 3, seeds: pick(24, 2) },
  { id: 'croodles', name: 'Vẽ Nguệch Ngoạc', style: 'croodles', minLevel: 3, seeds: pick(24, 4) },
  { id: 'miniavs', name: 'Tí Hon', style: 'miniavs', minLevel: 2, seeds: pick(24, 6) },
];

export const avatarUrl = (style: string, seed: string) =>
  `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(seed)}&backgroundType=gradientLinear&backgroundColor=1e293b,312e81,134e4a,4c1d95,7c2d12`;

export const AVATAR_COUNT = AVATAR_PACKS.reduce((n, p) => n + p.seeds.length, 0);

/** Bỏ dấu tiếng Việt để tìm kiếm. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
