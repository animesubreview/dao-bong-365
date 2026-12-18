/* ════════════════════════════════════════════════════════════════════
   /profile/edit — Trang trí hồ sơ: xem trước thẻ, đổi tên, màu tên,
   Avatar (bộ sưu tập / từ phim & anime / link + tải lên),
   Banner (ảnh phim / hiệu ứng động / tải lên),
   Khung (tĩnh / động / quỹ đạo 3D) + ví, VIP, nạp thẻ.
   ════════════════════════════════════════════════════════════════════ */
import { useSEO } from '../hooks/useSEO';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Check, AlertCircle, ArrowLeft, Loader2, ImagePlus, Save, Search, Lock, Upload, Link2, Sparkles,
  Wallet, CreditCard, RefreshCw, ChevronDown, Crown, ShieldCheck, Zap, Trophy, Shuffle,
  Image as ImageIcon, Film, Orbit as OrbitIcon, Palette, X, Pencil, Undo2,
} from 'lucide-react';
import { onAuthChange, getUserProfile, updateUserProfile, UserProfile } from '../lib/auth';
import { storage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from '../lib/storage-compat';
import { formatVND } from '../lib/topup';
import ProfileBanner, { BANNER_THEMES } from '../components/ProfileBanner';
import { purchaseVip, useVipPrices, isVipActive, vipExpiryText, VIP_META, VipTier } from '../lib/vip';
import { getUserStats, levelOf, levelProgress, UserStats } from '../lib/userStats';
import { normalizeImage } from '../lib/imageNormalize';
import {
  AVATAR_PACKS, AVATAR_COUNT, avatarUrl, FRAME_ITEMS, NAME_FX, canUseFrame, canUseNameFx, lockReason,
  nameFxStyle, realmOf, reqText, autoOrbit, resolveFrame, fold, FrameKind, Perks,
} from '../lib/profileStyle';
import FramedAvatar, { perksOf } from '../components/v2/FramedAvatar';
import { movieApi } from '../services/api';
import { cdn, vImg, hImg, dec, toast } from '../components/v2/kit';
import type { Movie } from '../types';

type MainTab = 'avatar' | 'banner' | 'frame';
type AvatarSub = 'pack' | 'movie' | 'link';
type BannerSub = 'movie' | 'fx' | 'upload';

interface Draft { avatar: string; banner: string; bannerTheme: string; frame: string; nameFx: string }

const defaultTheme = (p: UserProfile) => p.bannerTheme || (p.role === 'admin' ? 'cosmic' : 'aurora');
const draftOf = (p: UserProfile): Draft => ({
  avatar: p.avatar, banner: p.banner || '', bannerTheme: defaultTheme(p), frame: p.frame ?? 'auto', nameFx: p.nameFx || '',
});

/* ─── Ô chọn chung ─── */
function Pick({ on, locked, title, onClick, children, className = '', lockText }: {
  key?: React.Key; on?: boolean; locked?: boolean; title?: string; onClick: () => void; children: React.ReactNode; className?: string; lockText?: string;
}) {
  return (
    <button type="button" title={title} onClick={onClick}
      className={`group relative rounded-2xl border transition-all duration-200 ${locked ? '[&>*:first-child]:opacity-40 [&>*:first-child]:grayscale-[.5]' : ''} ${on
        ? 'border-[color:var(--primary)] bg-[rgba(var(--accent-rgb),.12)] shadow-[0_0_0_3px_rgba(var(--accent-rgb),.18)]'
        : 'border-white/[0.07] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'} ${className}`}>
      {children}
      {on && <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center dp-accent-bg text-[color:var(--on-primary,#04130a)] shadow"><Check size={12} strokeWidth={3.5} /></span>}
      {locked && (
        <span className="absolute top-1.5 left-1.5 z-[3] w-6 h-6 rounded-full bg-slate-950/85 border border-white/15 flex items-center justify-center" title={lockText}>
          <Lock size={11} className="text-amber-300" />
        </span>
      )}
    </button>
  );
}

function SubTabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; icon: React.ElementType; n?: number | string }[] }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-hide -mx-1 px-1 pb-1">
      {items.map(it => (
        <button key={it.id} onClick={() => onChange(it.id)}
          className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-bold border transition ${value === it.id
            ? 'bg-white text-slate-900 border-white'
            : 'bg-white/[0.04] text-slate-300 border-white/[0.08] hover:text-white hover:border-white/20'}`}>
          <it.icon size={14} /> {it.label}{it.n !== undefined && <span className="opacity-60 text-[11px]">({it.n})</span>}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="v2-input !pl-10 !h-11 !rounded-xl" />
      {value && <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white"><X size={14} /></button>}
    </div>
  );
}

/* ─── Danh sách phim (tìm kiếm có debounce) cho avatar/banner từ phim ─── */
const listCache = new Map<string, Movie[]>();
function useMovieSearch(q: string, fallbackType: string) {
  const [items, setItems] = useState<Movie[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const key = q.trim() ? `s:${q.trim().toLowerCase()}` : `t:${fallbackType}`;
    if (listCache.has(key)) { setItems(listCache.get(key)!); return; }
    let dead = false;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = q.trim() ? await movieApi.searchMovies(q.trim(), 1, 36) : await movieApi.getMoviesByType(fallbackType, 1, 36);
        const list = (r.items || []).filter(m => vImg(m) || hImg(m));
        listCache.set(key, list);
        if (!dead) setItems(list);
      } catch { if (!dead) setItems([]); }
      if (!dead) setBusy(false);
    }, q.trim() ? 380 : 0);
    return () => { dead = true; clearTimeout(t); };
  }, [q, fallbackType]);
  return { items, busy };
}

/* ════════════════════════ Tab Avatar ════════════════════════ */
function AvatarTab({ draft, set, perks, uid }: { draft: Draft; set: (d: Partial<Draft>) => void; perks: Perks; uid: string }) {
  const [sub, setSub] = useState<AvatarSub>('pack');
  const [q, setQ] = useState('');
  const [mq, setMq] = useState('');
  const [mType, setMType] = useState('hoat-hinh');
  const { items, busy } = useMovieSearch(mq, mType);
  const [link, setLink] = useState('');
  const [upBusy, setUpBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const packs = useMemo(() => {
    const f = fold(q.trim());
    return AVATAR_PACKS.map(p => ({
      ...p, seeds: !f || fold(p.name).includes(f) || p.style.includes(f) ? p.seeds : p.seeds.filter(s => fold(s).includes(f)),
    })).filter(p => p.seeds.length);
  }, [q]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Chỉ hỗ trợ file ảnh', '⚠️');
    if (file.size > 10 * 1024 * 1024) return toast('Ảnh tối đa 10MB', '⚠️');
    setUpBusy(true);
    try {
      // GIF giữ nguyên để còn chuyển động; ảnh thường được xoay đúng chiều + thu nhỏ
      const isGif = file.type === 'image/gif';
      const blob = isGif ? file : await normalizeImage(file);
      const snap = await uploadBytes(ref(storage, `avatars/${uid}-${Date.now()}.${isGif ? 'gif' : 'jpg'}`), blob, { contentType: isGif ? 'image/gif' : 'image/jpeg' });
      set({ avatar: await getDownloadURL(snap.ref) });
      toast('Đã tải ảnh lên — bấm Lưu thay đổi', '✅');
    } catch { toast('Tải ảnh thất bại, thử lại nhé', '⚠️'); }
    setUpBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <SubTabs value={sub} onChange={v => setSub(v as any)} items={[
        { id: 'pack', label: 'Bộ sưu tập nhân vật', icon: Sparkles, n: AVATAR_COUNT },
        { id: 'movie', label: 'Từ phim & anime', icon: Film },
        { id: 'link', label: 'Link ảnh / Tải lên', icon: Link2 },
      ]} />

      {sub === 'pack' && (<>
        <div className="flex gap-2">
          <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Tìm bộ sưu tập hoặc tên nhân vật..." /></div>
          <button title="Ngẫu nhiên" onClick={() => {
            const ok = AVATAR_PACKS.filter(p => perks.admin || perks.level >= p.minLevel);
            const p = ok[Math.floor(Math.random() * ok.length)];
            set({ avatar: avatarUrl(p.style, p.seeds[Math.floor(Math.random() * p.seeds.length)]) });
          }} className="w-11 h-11 shrink-0 rounded-xl v2-glass flex items-center justify-center text-slate-300 hover:text-white"><Shuffle size={16} /></button>
        </div>
        {packs.map(p => {
          const locked = !perks.admin && perks.level < p.minLevel;
          return (
            <section key={p.id}>
              <div className="flex items-center gap-2 mb-2">
                <h4 className="text-[13px] font-black text-white">{p.name}</h4>
                <span className="text-[11px] text-slate-500">{p.seeds.length}</span>
                {locked && <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full"><Lock size={10} /> {reqText(p.minLevel)}</span>}
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-8 gap-2">
                {p.seeds.map(s => {
                  const url = avatarUrl(p.style, s);
                  return (
                    <Pick key={s} on={draft.avatar === url} locked={locked} title={s}
                      onClick={() => locked ? toast(`Mở khoá ở ${reqText(p.minLevel)}`, '🔒') : set({ avatar: url })} className="aspect-square p-1">
                      <img src={url} alt={s} loading="lazy" decoding="async" className="w-full h-full rounded-xl bg-slate-800" />
                    </Pick>
                  );
                })}
              </div>
            </section>
          );
        })}
        {!packs.length && <p className="text-sm text-slate-500 text-center py-8">Không tìm thấy nhân vật nào.</p>}
      </>)}

      {sub === 'movie' && (<>
        <SearchBox value={mq} onChange={setMq} placeholder="Tìm phim, anime để lấy làm avatar (VD: Naruto, Conan...)" />
        {!mq && (
          <div className="flex gap-1.5 flex-wrap">
            {[['hoat-hinh', 'Anime / Hoạt hình'], ['phim-bo', 'Phim bộ'], ['phim-le', 'Phim lẻ'], ['phim-chieu-rap', 'Chiếu rạp']].map(([id, l]) => (
              <button key={id} onClick={() => setMType(id)} className={`h-8 px-3 rounded-full text-xs font-bold border ${mType === id ? 'border-[color:var(--primary)] text-[color:var(--primary-light)] bg-[rgba(var(--accent-rgb),.1)]' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>
            ))}
          </div>
        )}
        {busy && !items.length ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 gap-3">{Array.from({ length: 14 }).map((_, i) => <div key={i} className="aspect-square rounded-full dp-skeleton" />)}</div>
        ) : (
          <div className={`grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 gap-x-3 gap-y-4 transition-opacity ${busy ? 'opacity-50' : ''}`}>
            {items.map(m => {
              const url = cdn(vImg(m));
              const on = draft.avatar === url;
              return (
                <button key={m.slug} onClick={() => set({ avatar: url })} className="group flex flex-col items-center gap-1.5 min-w-0" title={dec(m.name)}>
                  <span className={`relative w-full aspect-square rounded-full overflow-hidden ring-2 transition ${on ? 'ring-[color:var(--primary)] ring-offset-2 ring-offset-[color:var(--bg)]' : 'ring-white/10 group-hover:ring-white/40'}`}>
                    <img src={url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover object-top bg-slate-800 transition-transform group-hover:scale-110" />
                    {on && <span className="absolute inset-0 bg-black/35 flex items-center justify-center"><Check size={18} className="text-white" strokeWidth={3} /></span>}
                  </span>
                  <span className="w-full text-center text-[11px] text-slate-400 group-hover:text-white truncate">{dec(m.name)}</span>
                </button>
              );
            })}
          </div>
        )}
        {!busy && !items.length && <p className="text-sm text-slate-500 text-center py-8">Không có kết quả.</p>}
      </>)}

      {sub === 'link' && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl v2-glass p-4">
            <p className="text-[13px] font-bold text-white mb-1">Dán link ảnh hoặc GIF</p>
            <p className="text-xs text-slate-500 mb-3">Hỗ trợ JPG, PNG, WebP, GIF động. Link phải bắt đầu bằng https://</p>
            <div className="flex gap-2">
              <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://..." className="v2-input !h-11 !rounded-xl flex-1" />
              <button onClick={() => {
                const u = link.trim();
                if (!/^https:\/\/\S+$/i.test(u)) return toast('Link ảnh không hợp lệ', '⚠️');
                set({ avatar: u }); toast('Đã áp dụng — bấm Lưu thay đổi', '✅');
              }} className="v2-btn-primary h-11 px-5 text-sm">Dùng ảnh</button>
            </div>
            {/^https:\/\/\S+$/i.test(link.trim()) && (
              <div className="mt-3 flex items-center gap-3">
                <img src={link.trim()} alt="" className="w-14 h-14 rounded-full object-cover bg-slate-800" onError={e => (e.currentTarget.style.opacity = '.2')} />
                <span className="text-xs text-slate-500">Xem trước</span>
              </div>
            )}
          </div>
          <div className="rounded-2xl v2-glass p-4">
            <p className="text-[13px] font-bold text-white mb-3">Tải ảnh từ thiết bị</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
            <button onClick={() => fileRef.current?.click()} disabled={upBusy}
              className="w-full flex items-center justify-center gap-2.5 border-2 border-dashed border-white/15 hover:border-[color:var(--primary)] rounded-2xl py-6 text-sm font-bold text-slate-300 hover:text-white transition disabled:opacity-60">
              {upBusy ? <><Loader2 size={18} className="animate-spin" /> Đang tải lên...</> : <><Upload size={18} /> Chọn ảnh (tối đa 10MB, GIF giữ chuyển động)</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════ Tab Banner ════════════════════════ */
function BannerTab({ draft, set, uid, oldBanner }: { draft: Draft; set: (d: Partial<Draft>) => void; uid: string; oldBanner?: string }) {
  const [sub, setSub] = useState<BannerSub>('movie');
  const [mq, setMq] = useState('');
  const [mType, setMType] = useState('hoat-hinh');
  const { items, busy } = useMovieSearch(mq, mType);
  const [upBusy, setUpBusy] = useState(false);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast('Chỉ hỗ trợ ảnh (JPG, PNG, WebP, GIF động)', '⚠️');
    if (f.size > 4 * 1024 * 1024) return toast('Ảnh banner tối đa 4MB', '⚠️');
    setUpBusy(true);
    try {
      const ext = (f.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '');
      const snap = await uploadBytes(ref(storage, `banners/${uid}-${Date.now()}.${ext}`), f, { contentType: f.type, replace: oldBanner });
      set({ banner: await getDownloadURL(snap.ref) });
      toast('Đã tải banner — bấm Lưu thay đổi', '✅');
    } catch { toast('Tải ảnh thất bại, thử lại nhé', '⚠️'); }
    setUpBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <SubTabs value={sub} onChange={v => setSub(v as any)} items={[
        { id: 'movie', label: 'Banner phim & anime', icon: Film },
        { id: 'fx', label: 'Hiệu ứng động', icon: Sparkles, n: BANNER_THEMES.length },
        { id: 'upload', label: 'Tải ảnh / GIF', icon: Upload },
      ]} />

      {sub === 'movie' && (<>
        <SearchBox value={mq} onChange={setMq} placeholder="Tìm phim, anime làm ảnh bìa..." />
        {!mq && (
          <div className="flex gap-1.5 flex-wrap">
            {[['hoat-hinh', 'Anime'], ['phim-chieu-rap', 'Chiếu rạp'], ['phim-bo', 'Phim bộ'], ['phim-le', 'Phim lẻ']].map(([id, l]) => (
              <button key={id} onClick={() => setMType(id)} className={`h-8 px-3 rounded-full text-xs font-bold border ${mType === id ? 'border-[color:var(--primary)] text-[color:var(--primary-light)] bg-[rgba(var(--accent-rgb),.1)]' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>
            ))}
          </div>
        )}
        <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 transition-opacity ${busy ? 'opacity-50' : ''}`}>
          {busy && !items.length && Array.from({ length: 9 }).map((_, i) => <div key={i} className="aspect-[16/7] rounded-2xl dp-skeleton" />)}
          {items.map(m => {
            const url = cdn(hImg(m));
            return (
              <Pick key={m.slug} on={draft.banner === url} onClick={() => set({ banner: url })} className="overflow-hidden !rounded-2xl text-left" title={dec(m.name)}>
                <img src={url} alt="" loading="lazy" decoding="async" className="w-full aspect-[16/7] object-cover bg-slate-800 rounded-[15px]" />
                <span className="absolute inset-x-0 bottom-0 px-2.5 pb-1.5 pt-6 rounded-b-[15px] bg-gradient-to-t from-black/85 to-transparent text-[11.5px] font-bold text-white truncate">{dec(m.name)}</span>
              </Pick>
            );
          })}
        </div>
        {!busy && !items.length && <p className="text-sm text-slate-500 text-center py-8">Không có kết quả.</p>}
      </>)}

      {sub === 'fx' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BANNER_THEMES.map(t => (
            <Pick key={t.id} on={!draft.banner && draft.bannerTheme === t.id} onClick={() => set({ banner: '', bannerTheme: t.id })} className="overflow-hidden text-left">
              <ProfileBanner theme={t.id} className="w-full aspect-[16/7] rounded-[15px]" />
              <span className="absolute left-2.5 bottom-1.5 text-[12px] font-black text-white drop-shadow">{t.name}</span>
            </Pick>
          ))}
        </div>
      )}

      {sub === 'upload' && (
        <div className="rounded-2xl v2-glass p-4 flex flex-col gap-3">
          <label className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 py-8 text-sm font-bold text-slate-300 cursor-pointer hover:border-[color:var(--primary)] hover:text-white transition ${upBusy ? 'opacity-50 pointer-events-none' : ''}`}>
            {upBusy ? <><Loader2 size={18} className="animate-spin" /> Đang tải lên...</> : <><ImagePlus size={18} /> Chọn ảnh / GIF động làm banner</>}
            <input type="file" accept="image/*" className="hidden" onChange={onFile} />
          </label>
          <p className="text-[11.5px] text-slate-500">Tối đa 4MB. GIF/WebP động sẽ chuyển động trong thẻ hồ sơ. Ảnh nên có tỉ lệ ngang (khoảng 3:1).</p>
          {draft.banner && <button onClick={() => set({ banner: '' })} className="self-start text-xs font-bold text-rose-300 hover:text-rose-200">Gỡ ảnh bìa, dùng hiệu ứng động</button>}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════ Tab Khung ════════════════════════ */
function FrameTab({ draft, set, perks }: { draft: Draft; set: (d: Partial<Draft>) => void; perks: Perks }) {
  const [sub, setSub] = useState<FrameKind>('static');
  const [q, setQ] = useState('');
  const counts = useMemo(() => ({
    static: FRAME_ITEMS.filter(f => f.kind === 'static').length,
    anim: FRAME_ITEMS.filter(f => f.kind === 'anim').length,
    orbit: FRAME_ITEMS.filter(f => f.kind === 'orbit').length,
  }), []);
  const list = useMemo(() => {
    const f = fold(q.trim());
    return FRAME_ITEMS.filter(it => it.kind === sub && (!f || fold(it.name).includes(f) || it.tags.includes(f)));
  }, [sub, q]);
  const auto = autoOrbit(perks.level, perks.admin);
  const choose = (code: string) => {
    if (!canUseFrame(code, perks)) return toast(`Cần ${lockReason(code, perks)}`, '🔒');
    set({ frame: code });
  };

  return (
    <div className="flex flex-col gap-4">
      <SubTabs value={sub} onChange={v => setSub(v as any)} items={[
        { id: 'static', label: 'Khung tĩnh', icon: ImageIcon, n: counts.static },
        { id: 'anim', label: 'Khung động', icon: Sparkles, n: counts.anim },
        { id: 'orbit', label: 'Quỹ đạo 3D', icon: OrbitIcon, n: counts.orbit + 1 },
      ]} />
      <SearchBox value={q} onChange={setQ} placeholder="Tìm khung (VD: mèo, hoa, lửa, vàng...)" />

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
        {sub === 'static' && !q && (
          <Pick on={draft.frame === ''} onClick={() => set({ frame: '' })} className="p-2.5 flex flex-col items-center gap-1.5">
            <FramedAvatar src={draft.avatar} frame="" size={78} />
            <span className="text-[11.5px] font-bold text-white">Không khung</span>
            <span className="text-[10px] text-slate-500">Mặc định</span>
          </Pick>
        )}
        {sub === 'orbit' && !q && (
          <Pick on={draft.frame === 'auto'} onClick={() => set({ frame: 'auto' })} className="p-2.5 flex flex-col items-center gap-1.5">
            <FramedAvatar src={draft.avatar} frame={`o:${auto.id}`} size={78} />
            <span className="text-[11.5px] font-bold text-white text-center leading-tight">Tự động theo Cấp</span>
            <span className="text-[10px] text-emerald-300">Mặc định · {auto.name.replace('Quỹ Đạo ', '')}</span>
          </Pick>
        )}
        {list.map(it => {
          const ok = canUseFrame(it.code, perks);
          const special = it.code === 'o:supreme';
          return (
            <Pick key={it.code} on={draft.frame === it.code} locked={!ok} lockText={!ok ? lockReason(it.code, perks) : undefined}
              onClick={() => choose(it.code)} className={`p-2.5 flex flex-col items-center gap-1.5 ${special ? 'col-span-1 !border-fuchsia-400/40 bg-gradient-to-b from-fuchsia-500/10 to-transparent' : ''}`}>
              <FramedAvatar src={draft.avatar} frame={it.code} size={78} />
              <span className="text-[11.5px] font-bold text-white text-center leading-tight line-clamp-2">{it.name.replace(' (động)', '')}</span>
              <span className={`text-[10px] text-center leading-tight ${!ok ? 'text-amber-300/90' : it.vip ? 'text-amber-300' : 'text-slate-500'}`}>{!ok ? `🔒 ${lockReason(it.code, perks)}` : special ? '✦ Đặc biệt' : it.vip ? 'VIP · Đã mở' : reqText(it.minLevel)}</span>
            </Pick>
          );
        })}
      </div>
      {!list.length && q && <p className="text-sm text-slate-500 text-center py-8">Không tìm thấy khung nào.</p>}
      <p className="text-[11.5px] text-slate-500 leading-relaxed">
        Khung mở khoá theo <b className="text-slate-300">Cấp tu luyện</b> (xem phim để lên cấp). Khung có nhãn VIP mở ngay khi bạn có gói VIP, hoặc khi đạt cấp cao hơn 2 bậc.
        <Link to="/profile/hub?tab=cultivate" className="ml-1 text-[color:var(--primary-light)] font-bold hover:underline">Xem cách lên cấp →</Link>
      </p>
    </div>
  );
}

/* ════════════════════════ Trang chính ════════════════════════ */
export default function ProfilePage() {
  useSEO({ noIndex: true });
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tab, setTab] = useState<MainTab>('avatar');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Đổi tên
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(false);

  // VIP
  const vipPrices = useVipPrices();
  const [vipLoading, setVipLoading] = useState(false);
  const [vipMsg, setVipMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [showVipShop, setShowVipShop] = useState(false);

  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      if (!user) { navigate('/auth', { replace: true }); return; }
      const [p, s] = await Promise.all([getUserProfile(user.uid), getUserStats(user.uid)]);
      if (p) { setProfile(p); setDraft(draftOf(p)); setNewName(p.username); }
      setStats(s);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const level = levelOf(stats?.exp || 0);
  const perks = useMemo(() => perksOf(profile, level), [profile, level]);
  const realm = profile?.role === 'admin' ? { name: 'Quản Trị Viên', icon: '👑', color: '#fbbf24', tier: 99 } : realmOf(level);
  const prog = levelProgress(stats?.exp || 0);

  const set = (d: Partial<Draft>) => setDraft(prev => prev ? { ...prev, ...d } : prev);

  const changes = useMemo(() => {
    if (!profile || !draft) return {} as Partial<Draft>;
    const base = draftOf(profile);
    const c: Partial<Draft> = {};
    (Object.keys(base) as (keyof Draft)[]).forEach(k => { if (base[k] !== draft[k]) c[k] = draft[k]; });
    // Đổi chủ đề khi vẫn đang dùng ảnh bìa thì không tính là thay đổi
    if (c.bannerTheme && draft.banner) delete c.bannerTheme;
    return c;
  }, [profile, draft]);
  const hasChanges = Object.keys(changes).length > 0;

  const handleSave = async () => {
    if (!profile || !hasChanges) return;
    setSaving(true); setMsg(null);
    const r = await updateUserProfile(profile.uid, changes);
    setSaving(false);
    if (r.ok) {
      setProfile(prev => prev ? { ...prev, ...changes } : prev);
      setMsg({ ok: true, text: 'Đã lưu hồ sơ 🎉' });
      toast('Đã lưu hồ sơ', '🎉');
      setTimeout(() => setMsg(null), 3000);
    } else setMsg({ ok: false, text: r.error || 'Lưu thất bại' });
  };

  const handleRename = async () => {
    if (!profile) return;
    const n = newName.trim();
    if (n === profile.username) return toast('Tên mới giống tên cũ', 'ℹ️');
    if (n.length < 3) return toast('Tên tối thiểu 3 ký tự', '⚠️');
    setRenaming(true);
    const r = await updateUserProfile(profile.uid, { username: n });
    setRenaming(false);
    if (r.ok) { setProfile(prev => prev ? { ...prev, username: n } : prev); toast('Đã đổi tên', '✅'); }
    else toast(r.error || 'Đổi tên thất bại', '⚠️');
  };

  const handleBuyVip = async (tier: VipTier) => {
    if (!profile) return;
    setVipLoading(true); setVipMsg(null);
    const result = await purchaseVip(profile.uid, tier);
    if (result.ok) {
      const fresh = await getUserProfile(profile.uid);
      if (fresh) setProfile(fresh);
      setVipMsg({ text: `🎉 Mua ${tier} thành công! QC đã được tắt.`, ok: true });
    } else setVipMsg({ text: result.error || 'Mua thất bại!', ok: false });
    setVipLoading(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-[color:var(--primary)]" size={32} /></div>;
  if (!profile || !draft) return null;

  const shownFrame = resolveFrame(draft.frame, perks);

  return (
    <div className="min-h-screen pb-28 md:pb-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-5 md:pt-8">
        <div className="flex items-center gap-3 mb-5">
          <Link to="/profile" className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm font-semibold transition-colors">
            <ArrowLeft size={16} /> Quay lại Tài khoản
          </Link>
          <Link to="/profile/hub" className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full v2-glass text-[13px] font-bold text-amber-200 hover:text-amber-100">
            <Trophy size={14} /> Xếp hạng & Tu luyện
          </Link>
        </div>

        <div className="grid lg:grid-cols-[370px_1fr] gap-5 lg:gap-7 items-start">
          {/* ─── Cột trái: xem trước + tên ─── */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-20">
            <div className="rounded-3xl overflow-hidden v2-glass shadow-2xl">
              <p className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-black tracking-[.18em] text-slate-400 uppercase">Xem trước hồ sơ của bạn</p>
              <div className="relative">
                <ProfileBanner theme={draft.bannerTheme} image={draft.banner || undefined} className="h-32" />
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-16">
                  <FramedAvatar src={draft.avatar} frame={shownFrame} size={128} />
                </div>
              </div>
              <div className="pt-[70px] pb-5 px-5 flex flex-col items-center text-center">
                <p className="text-xl font-black text-white max-w-full truncate" style={nameFxStyle(draft.nameFx)}>{profile.username}</p>
                <div className="mt-2 flex items-center gap-1.5 flex-wrap justify-center">
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-black px-2.5 py-1 rounded-full border" style={{ color: realm.color, borderColor: realm.color + '55', background: realm.color + '18' }}>
                    {realm.icon} {realm.name}
                  </span>
                  <span className="text-[11.5px] font-bold px-2.5 py-1 rounded-full bg-white/[0.06] text-slate-300">Cấp {level}</span>
                  {perks.vip && profile.vipTier && <span className="text-[11.5px] font-black px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950">{profile.vipTier}</span>}
                </div>
                <div className="w-full mt-3.5">
                  <div className="flex justify-between text-[10.5px] text-slate-500 mb-1"><span>EXP {prog.cur}/{prog.max}</span><span>Lên cấp {level + 1}</span></div>
                  <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden"><div className="h-full rounded-full dp-accent-bg" style={{ width: `${(prog.cur / prog.max) * 100}%` }} /></div>
                </div>

                {msg && (
                  <div className={`w-full mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] ${msg.ok ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25' : 'bg-rose-500/10 text-rose-300 border border-rose-500/25'}`}>
                    {msg.ok ? <Check size={14} /> : <AlertCircle size={14} />} {msg.text}
                  </div>
                )}
                <div className="w-full mt-4 flex gap-2">
                  {hasChanges && (
                    <button onClick={() => { setDraft(draftOf(profile)); setMsg(null); }} className="h-12 px-4 rounded-2xl bg-white/[0.06] border border-white/10 text-slate-300 hover:text-white text-sm font-bold inline-flex items-center gap-1.5" title="Huỷ thay đổi">
                      <Undo2 size={15} /> Huỷ
                    </button>
                  )}
                  <button onClick={handleSave} disabled={!hasChanges || saving}
                    className="flex-1 h-12 v2-btn-primary !rounded-2xl text-[15px] disabled:opacity-45 disabled:pointer-events-none">
                    {saving ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : <><Save size={16} /> {hasChanges ? 'Lưu thay đổi' : 'Chưa có thay đổi'}</>}
                  </button>
                </div>
              </div>
            </div>

            {/* Đổi tên */}
            <div className="rounded-3xl v2-glass p-4">
              <p className="text-[13px] font-black text-white mb-2.5 flex items-center gap-1.5"><Pencil size={14} className="text-[color:var(--primary-light)]" /> Tên tài khoản</p>
              <div className="flex gap-2">
                <input value={newName} onChange={e => setNewName(e.target.value)} maxLength={30} className="v2-input !h-11 !rounded-xl flex-1" placeholder="Tên mới..." />
                <button onClick={handleRename} disabled={renaming || newName.trim() === profile.username}
                  className="h-11 px-4 rounded-xl bg-white text-slate-900 text-sm font-black disabled:opacity-40 inline-flex items-center gap-1.5">
                  {renaming ? <Loader2 size={14} className="animate-spin" /> : null} Đổi tên
                </button>
              </div>
              <p className="text-[11.5px] text-slate-500 mt-1.5">3–30 ký tự, không trùng người khác.</p>

              <p className="text-[13px] font-black text-white mt-4 mb-2.5 flex items-center gap-1.5"><Palette size={14} className="text-fuchsia-300" /> Màu tên</p>
              <div className="flex flex-wrap gap-2">
                {NAME_FX.map(n => {
                  const ok = canUseNameFx(n.id, perks);
                  const on = draft.nameFx === n.id;
                  return (
                    <button key={n.id || 'none'} onClick={() => ok ? set({ nameFx: n.id }) : toast(`Mở khoá ở ${n.vip ? `VIP hoặc ${reqText(n.minLevel)}` : reqText(n.minLevel)}`, '🔒')}
                      className={`relative h-9 px-3 rounded-xl text-[12.5px] font-black border transition ${on ? 'border-[color:var(--primary)] bg-[rgba(var(--accent-rgb),.12)]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'} ${ok ? '' : 'opacity-55'}`}>
                      <span style={nameFxStyle(n.id)} className={n.id ? '' : 'text-white'}>{n.name}</span>
                      {!ok && <Lock size={10} className="inline ml-1 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ví + VIP + nạp thẻ */}
            <div className="rounded-3xl v2-glass p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-black text-white flex items-center gap-1.5"><Wallet size={15} className="text-emerald-400" /> Số dư tài khoản</span>
                <button onClick={async () => { const f = await getUserProfile(profile.uid); if (f) setProfile(f); }} className="text-slate-500 hover:text-white" title="Làm mới số dư"><RefreshCw size={14} /></button>
              </div>
              <p className="text-2xl font-black text-emerald-400 -mt-1">{formatVND(profile.balance || 0)}</p>

              {isVipActive(profile.vipExpiry) && profile.vipTier && (() => {
                const meta = VIP_META[profile.vipTier!];
                return (
                  <div className={`flex items-center gap-3 bg-gradient-to-r ${meta.gradient} rounded-2xl px-4 py-3`}>
                    <Crown size={20} className="text-white shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black text-white">{meta.label} · Chặn QC đang bật</p>
                      <p className="text-xs text-white/75">{vipExpiryText(profile.vipExpiry)}</p>
                    </div>
                    <ShieldCheck size={18} className="text-white/80 shrink-0" />
                  </div>
                );
              })()}

              <button onClick={() => setShowVipShop(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-amber-500/10 to-orange-500/5 border border-amber-500/30 rounded-2xl text-sm font-bold text-white hover:border-amber-400/50 transition-all">
                <span className="flex items-center gap-2"><Crown size={16} className="text-amber-400" /> Mua VIP · Chặn QC · Mở khung VIP</span>
                <ChevronDown size={16} className={`text-amber-500 transition-transform ${showVipShop ? 'rotate-180' : ''}`} />
              </button>
              {showVipShop && (
                <div className="flex flex-col gap-2.5">
                  {(['UVIP', 'SVIP', 'SSVIP'] as VipTier[]).map(tier => {
                    const meta = VIP_META[tier];
                    const price = vipPrices[tier];
                    const canAfford = (profile.balance || 0) >= price;
                    return (
                      <div key={tier} className={`bg-gradient-to-r ${meta.gradient} p-0.5 rounded-2xl`}>
                        <div className="flex items-center justify-between bg-slate-950/90 rounded-[14px] px-4 py-3 gap-3">
                          <div>
                            <p className={`text-sm font-black ${meta.color} flex items-center gap-1.5`}><span>{meta.icon}</span> {meta.label}</p>
                            <p className="text-xs text-slate-400 mt-0.5">Chặn QC · {meta.days} ngày{tier === 'SSVIP' ? ' · Quỹ Đạo Tối Thượng' : ''}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-black text-white">{price.toLocaleString('vi-VN')}₫</p>
                            <button onClick={() => handleBuyVip(tier)} disabled={vipLoading || !canAfford}
                              className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-black px-3 py-1.5 rounded-full transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r ${meta.gradient} text-white`}>
                              <Zap size={11} /> {vipLoading ? '...' : canAfford ? 'Mua ngay' : 'Không đủ tiền'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {vipMsg && <div className={`text-xs text-center font-bold px-3 py-2 rounded-xl ${vipMsg.ok ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'}`}>{vipMsg.text}</div>}
                  <p className="text-[10.5px] text-slate-500 text-center">Gói VIP cộng dồn thời gian nếu còn hạn.</p>
                </div>
              )}
              <Link to="/nap-tien" className="w-full flex items-center justify-between px-4 py-3 bg-white/[0.03] border border-white/10 rounded-2xl text-sm font-bold text-white hover:border-emerald-500/40 transition-all">
                <span className="flex items-center gap-2"><CreditCard size={16} className="text-emerald-400" /> Nạp thẻ cào</span>
                <span className="text-[11px] text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 px-2 py-0.5 rounded-full font-bold">Duyệt thủ công</span>
              </Link>
            </div>
          </div>

          {/* ─── Cột phải: Avatar / Banner / Khung ─── */}
          <div className="rounded-3xl v2-glass p-3.5 md:p-5 min-w-0">
            <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-black/20 border border-white/[0.06] mb-4">
              {([
                ['avatar', 'Avatar', `${AVATAR_COUNT}+`],
                ['banner', 'Banner', `${BANNER_THEMES.length}+`],
                ['frame', 'Khung', FRAME_ITEMS.length + 2],
              ] as [MainTab, string, string | number][]).map(([id, label, n]) => (
                <button key={id} onClick={() => setTab(id)}
                  className={`h-11 rounded-xl text-[14px] font-black transition-all ${tab === id ? 'dp-accent-bg text-[color:var(--on-primary,#04130a)] shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'}`}>
                  {label} <span className="text-[11px] opacity-70">({n})</span>
                </button>
              ))}
            </div>
            {tab === 'avatar' && <AvatarTab draft={draft} set={set} perks={perks} uid={profile.uid} />}
            {tab === 'banner' && <BannerTab draft={draft} set={set} uid={profile.uid} oldBanner={profile.banner} />}
            {tab === 'frame' && <FrameTab draft={draft} set={set} perks={perks} />}
          </div>
        </div>

        {/* Thanh lưu nổi trên điện thoại khi có thay đổi */}
        {hasChanges && (
          <div className="lg:hidden fixed left-3 right-3 bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] z-[60] dp-pop">
            <div className="flex items-center gap-2 rounded-2xl v2-glass !bg-slate-950/90 p-2 pl-3 shadow-2xl">
              <FramedAvatar src={draft.avatar} frame={shownFrame} size={40} animate={false} />
              <span className="flex-1 text-[13px] font-bold text-white">Có thay đổi chưa lưu</span>
              <button onClick={() => setDraft(draftOf(profile))} className="h-10 px-3 rounded-xl text-slate-300 text-sm font-bold">Huỷ</button>
              <button onClick={handleSave} disabled={saving} className="h-10 px-4 v2-btn-primary !rounded-xl text-sm">{saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Lưu</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
