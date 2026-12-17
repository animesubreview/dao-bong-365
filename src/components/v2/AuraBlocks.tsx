/* ════════════════════════════════════════════════════════════════════
   Các khối trang chủ kiểu auraflix (giữ thương hiệu + màu Đảo Phim):
   tiêu đề IN HOA có phần màu nhấn · tab phim theo series · khung cộng đồng
   (top bình luận, top cày phim, top bình luận theo người, top cấp độ,
   bình luận mới) · "Trọn bộ" (poster xếp quạt + số phần) · Song Ngữ 4K
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight, ChevronLeft, Play, Medal, Clapperboard, MessageSquareText, Award, Zap, ArrowUp, ArrowDown,
  MessageCircle, Pause, ArrowRight, Layers,
} from 'lucide-react';
import type { Movie, Comment } from '../../types';
import { movieApi } from '../../services/api';
import { getRecentComments } from '../../lib/comments';
import { fetchLeaderboard, fmtWatch, type LeaderRow } from '../../lib/leaderboard';
import { getBilingualMoviesCached, bilingualToMovie } from '../../lib/bilingualMovies';
import PosterImg from '../PosterImg';
import FramedAvatar, { frameOfProfile } from './FramedAvatar';
import { cdn, dec, vImg, hImg, detailPath, getDetailCached, toStr, useLongPress } from './kit';
import { openQuickView } from './QuickView';
import { epBadge } from './HomeBlocks';

/* ─── tiện ích ─── */
function useInView<T extends HTMLElement>(margin = '500px 0px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return { ref, seen };
}
function Img({ m, wide, className = '' }: { m: any; wide?: boolean; className?: string }) {
  const raw = wide ? hImg(m) : vImg(m);
  return <PosterImg src={cdn(raw)} fallbackSrc={raw} movieSlug={m.slug} alt={dec(m.name)} className={`absolute inset-0 w-full h-full object-cover ${className}`} />;
}
const uniq = (l: Movie[]) => { const s = new Set<string>(); return (l || []).filter(m => m?.slug && !s.has(m.slug) && s.add(m.slug)); };
const ago = (ts: number) => {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ`;
  return `${Math.floor(s / 86400)} ngày`;
};

/* ─── Tiêu đề IN HOA: "PHẦN TRẮNG PHẦN MÀU" + Xem toàn bộ ─── */
export function AfHead({ title, accent, sub, to, right, color }: { title: string; accent?: string; sub?: string; to?: string; right?: React.ReactNode; color?: string }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3 md:mb-4">
      <div className="min-w-0">
        <h2 className="af-h">{title}{accent && <> <span style={color ? { color } : undefined}>{accent}</span></>}</h2>
        {sub && <p className="text-[12.5px] md:text-[13px] text-slate-400 mt-1 truncate">{sub}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {right}
        {to && <Link to={to} className="af-more">Xem toàn bộ <ChevronRight size={15} /></Link>}
      </div>
    </div>
  );
}

/* ═══ 1. Tab phim theo series: HOẠT HÌNH ANIME SIÊU HAY ═══ */
const ANIME_TABS = [
  { label: 'Thám Tử Lừng Danh Conan', q: 'Thám Tử Lừng Danh Conan', c: '#a3e635' },
  { label: 'Naruto', q: 'Naruto', c: '#fbbf24' },
  { label: 'One Piece', q: 'One Piece', c: '#f87171' },
  { label: 'Doraemon', q: 'Doraemon', c: '#c4b5fd' },
  { label: 'Jujutsu Kaisen', q: 'Chú Thuật Hồi Chiến', c: '#93c5fd' },
  { label: 'Kimetsu no Yaiba', q: 'Thanh Gươm Diệt Quỷ', c: '#fda4af' },
  { label: 'Pokémon', q: 'Pokemon', c: '#86efac' },
  { label: 'Dragon Ball', q: 'Dragon Ball', c: '#fcd34d' },
];
export function FranchiseTabs() {
  const { ref, seen } = useInView<HTMLElement>();
  const [tab, setTab] = useState(0);
  const [data, setData] = useState<Record<number, Movie[]>>({});
  useEffect(() => {
    if (!seen || data[tab]) return;
    movieApi.searchMovies(ANIME_TABS[tab].q, 1, 12)
      .then(r => setData(d => ({ ...d, [tab]: uniq(r.items || []) })))
      .catch(() => setData(d => ({ ...d, [tab]: [] })));
  }, [seen, tab, data]);
  const list = data[tab];
  const t = ANIME_TABS[tab];
  const big = list?.[0];
  return (
    <section ref={ref} className="v2-section">
      <AfHead title="Hoạt hình anime" accent="siêu hay" sub="Anime · Tuyển tập kinh điển" to={'/search?q=' + encodeURIComponent(t.q)} />
      <div className="af-chips">
        {ANIME_TABS.map((x, i) => (
          <button key={x.label} onClick={() => setTab(i)} className={`af-chip ${i === tab ? 'is-on' : ''}`} style={{ ['--c' as any]: x.c }}>{x.label}</button>
        ))}
      </div>
      {!list ? (
        <div className="grid md:grid-cols-[1.25fr_1fr] gap-4 mt-4"><div className="dp-skeleton rounded-2xl aspect-video" /><div className="hidden md:block dp-skeleton rounded-2xl" /></div>
      ) : !list.length ? (
        <p className="text-slate-500 text-sm mt-6">Chưa tìm thấy phim cho series này.</p>
      ) : (
        <div key={tab} className="grid md:grid-cols-[1.25fr_1fr] gap-4 mt-4 dp-fadein">
          <Link to={detailPath(big)} className="af-feature group">
            <Img m={big} wide className="group-hover:scale-[1.03] transition-transform duration-700" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
            <span className="absolute left-4 right-20 bottom-4 md:left-5 md:bottom-5">
              <span className="block text-[18px] md:text-[24px] font-extrabold text-white leading-tight line-clamp-2">{dec(big.name)}</span>
              <span className="block text-[13px] text-white/70 mt-1 line-clamp-1">{dec(big.origin_name)}</span>
              <span className={`af-tag mt-2 ${epBadge(big).startsWith('LT') ? 'is-lt' : epBadge(big).startsWith('TM') ? 'is-tm' : ''}`}>{epBadge(big)}</span>
            </span>
            <span className="af-feature-play"><Play size={20} className="fill-current ml-0.5" /></span>
          </Link>
          <div className="af-feature-side">
            {list.slice(1, 7).map(m => <AfLand key={m.slug} m={m} />)}
          </div>
        </div>
      )}
    </section>
  );
}

/* Thẻ ngang: "Tập 6/10" góc trên, nhãn ngôn ngữ góc dưới, tên + phụ đề */
export function AfLand({ m, className = '' }: { m: Movie; className?: string; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const ep = toStr(m.episode_current).match(/(\d+)\s*\/\s*(\d+)/);
  const top = ep ? `Tập ${ep[1]}/${ep[2]}` : /full|hoàn tất/i.test(toStr(m.episode_current)) ? 'Full' : (toStr(m.episode_current).match(/tập\s*\d+/i)?.[0] || '');
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className={`af-land group ${className}`} {...lp} draggable={false}>
      <span className="af-img aspect-video">
        <Img m={m} wide className="group-hover:scale-105 transition-transform duration-500" />
        {top && <span className="af-tag absolute left-2 top-2 !bg-black/70 !border-white/15 !text-white">{top}</span>}
        <span className={`af-tag absolute left-2 bottom-2 ${b.startsWith('LT') ? 'is-lt' : b.startsWith('TM') ? 'is-tm' : ''}`}>{b}</span>
      </span>
      <span className="block text-[13.5px] md:text-[14px] font-bold text-white mt-2 line-clamp-1 group-hover:text-[var(--primary-light)] transition-colors">{dec(m.name)}</span>
      <span className="block text-[12px] text-slate-400 line-clamp-1">{dec(m.origin_name)}</span>
    </Link>
  );
}

/* ═══ 2. Khung cộng đồng ═══ */
type CmtPlus = Comment & { replies: number; movie?: any };
function Avatar({ src, name, frame, size = 40 }: { src?: string; name?: string; frame?: string; size?: number }) {
  if (src) return <FramedAvatar src={src} frame={frame || ''} size={size} alt={name || ''} />;
  return <span className="rounded-full bg-white/10 flex items-center justify-center font-bold text-white shrink-0" style={{ width: size * 0.72, height: size * 0.72, margin: size * 0.14, fontSize: size * 0.32 }}>{(name || '?').slice(0, 1).toUpperCase()}</span>;
}
function RoleTag({ c }: { c: any }) {
  if (c.isAdminReply || c.role === 'admin') return <span className="af-role is-admin">ADMIN</span>;
  return <span className="af-role">THÀNH VIÊN</span>;
}
export function CommunityBox() {
  const { ref, seen } = useInView<HTMLElement>();
  const [cmts, setCmts] = useState<CmtPlus[] | null>(null);
  const [movies, setMovies] = useState<Record<string, any>>({});
  const [watch, setWatch] = useState<LeaderRow[] | null>(null);
  const [lvl, setLvl] = useState<LeaderRow[] | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!seen) return;
    getRecentComments(300).then(all => {
      const list = (all || []).filter(c => c && c.content);
      const rep: Record<string, number> = {};
      list.forEach(c => { if (c.parentId) rep[c.parentId] = (rep[c.parentId] || 0) + 1; });
      const top = list.filter(c => !c.parentId && !c.isSpoiler).map(c => ({ ...c, replies: rep[c.id] || 0 }));
      setCmts(top);
      const slugs = [...new Set(top.slice(0, 40).map(c => c.movieSlug).filter(Boolean))].slice(0, 16);
      slugs.forEach(s => getDetailCached(s).then(d => d?.movie && setMovies(p => ({ ...p, [s]: d.movie }))));
    }).catch(() => setCmts([]));
    fetchLeaderboard('week', 10).then(r => setWatch(r.slice(0, 5))).catch(() => setWatch([]));
    fetchLeaderboard('month', 50).then(r => setLvl([...r].sort((a, b) => b.level - a.level).slice(0, 5))).catch(() => setLvl([]));
  }, [seen]);

  const topCmts = useMemo(() => (cmts || []).slice().sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0) || b.createdAt - a.createdAt).slice(0, 12), [cmts]);
  const latest = useMemo(() => (cmts || []).slice(0, 5), [cmts]);
  const byUser = useMemo(() => {
    const m = new Map<string, { uid: string; name: string; avatar: string; n: number }>();
    (cmts || []).forEach(c => { const x = m.get(c.uid) || { uid: c.uid, name: c.username, avatar: c.avatar, n: 0 }; x.n++; m.set(c.uid, x); });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  }, [cmts]);
  const by = (d: 1 | -1) => railRef.current?.scrollBy({ left: d * railRef.current.clientWidth * 0.8, behavior: 'smooth' });
  const mname = (slug: string) => (movies[slug]?.name ? dec(movies[slug].name) : '');

  const Empty = ({ t }: { t: string }) => <div className="af-empty">{t}</div>;

  return (
    <section ref={ref} className="af-community" style={{ minHeight: cmts ? undefined : 320 }}>
      {/* Top bình luận */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="af-ch"><Medal size={20} className="text-amber-300" /> Top bình luận</h3>
        {topCmts.length > 2 && (
          <div className="hidden md:flex gap-2">
            <button onClick={() => by(-1)} className="af-arrow" aria-label="Trước"><ChevronLeft size={17} /></button>
            <button onClick={() => by(1)} className="af-arrow" aria-label="Sau"><ChevronRight size={17} /></button>
          </div>
        )}
      </div>
      {!cmts ? <div className="h-[132px] dp-skeleton rounded-2xl" /> : !topCmts.length ? <Empty t="Chưa có bình luận nào — hãy là người đầu tiên!" /> : (
        <div ref={railRef} className="af-crow">
          {topCmts.map(c => (
            <Link key={c.id} to={`/phim/${c.movieSlug}`} className="af-ccard">
              <div className="flex items-start gap-2.5">
                <Avatar src={c.avatar} name={c.username} size={42} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0"><RoleTag c={c} /><span className="text-[13.5px] font-bold text-white truncate">{c.username || 'Ẩn danh'}</span></div>
                  <p className="text-[11.5px] text-amber-300/90 truncate mt-0.5">{mname(c.movieSlug) || ' '}</p>
                </div>
                <span className="relative w-9 h-12 rounded-md overflow-hidden bg-white/5 shrink-0">{movies[c.movieSlug] && <Img m={movies[c.movieSlug]} />}</span>
              </div>
              <p className="text-[13px] text-slate-200 mt-2.5 line-clamp-2 leading-snug min-h-[2.6em]">{toStr(c.content)}</p>
              <div className="flex items-center gap-3 mt-2.5 text-[11.5px] text-slate-400">
                <span className="inline-flex items-center gap-0.5"><ArrowUp size={12} />{c.likes?.length || 0}</span>
                <span className="inline-flex items-center gap-0.5"><ArrowDown size={12} />0</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={12} />{c.replies}</span>
                <span className="ml-auto">{c.createdAt ? ago(Number(c.createdAt)) : ''}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="af-cgrid">
        {/* Top cày phim */}
        <div>
          <div className="af-ch-row"><h3 className="af-ch"><span className="af-ico bg-rose-500"><Clapperboard size={15} /></span> Top cày phim</h3><Link to="/profile/hub" className="af-more !text-[12px]">Xem BXH <ChevronRight size={13} /></Link></div>
          {!watch ? <div className="h-40 dp-skeleton rounded-2xl" /> : !watch.length ? <Empty t="Chưa có dữ liệu cày phim" /> : (
            <ol className="af-list">
              {watch.map((r, i) => (
                <li key={r.uid}><Link to={`/u/${r.uid}`} className="af-li">
                  <span className={`af-rank r${i + 1}`}>{i + 1}</span>
                  <Avatar src={r.avatar} name={r.username} frame={frameOfProfile(r.profile, r.level)} size={36} />
                  <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold text-white truncate">{r.username}</span><span className="block text-[11.5px] text-slate-400">{r.movies} phim</span></span>
                  <span className="text-[12.5px] font-bold text-[var(--primary-light)]">{fmtWatch(r.seconds)}</span>
                </Link></li>
              ))}
            </ol>
          )}
        </div>
        {/* Top bình luận theo người */}
        <div>
          <div className="af-ch-row"><h3 className="af-ch"><span className="af-ico bg-orange-500"><MessageSquareText size={15} /></span> Top bình luận</h3><span className="text-[11px] font-bold text-slate-500">TOP 5</span></div>
          {!cmts ? <div className="h-40 dp-skeleton rounded-2xl" /> : !byUser.length ? <Empty t="Chưa có dữ liệu bình luận" /> : (
            <ol className="af-list">
              {byUser.map((u, i) => (
                <li key={u.uid}><Link to={`/u/${u.uid}`} className="af-li">
                  <span className={`af-rank r${i + 1}`}>{i + 1}</span>
                  <Avatar src={u.avatar} name={u.name} size={36} />
                  <span className="min-w-0 flex-1 text-[13.5px] font-semibold text-white truncate">{u.name || 'Ẩn danh'}</span>
                  <span className="text-[12.5px] font-bold text-orange-300">{u.n}</span>
                </Link></li>
              ))}
            </ol>
          )}
        </div>
        {/* Top cấp độ */}
        <div>
          <div className="af-ch-row"><h3 className="af-ch"><span className="af-ico bg-red-500"><Award size={15} /></span> Top cấp độ EXP</h3><span className="text-[11px] font-bold text-slate-500">TOP 5</span></div>
          {!lvl ? <div className="h-40 dp-skeleton rounded-2xl" /> : !lvl.length ? <Empty t="Chưa có dữ liệu cấp độ EXP" /> : (
            <ol className="af-list">
              {lvl.map((r, i) => (
                <li key={r.uid}><Link to={`/u/${r.uid}`} className="af-li">
                  <span className={`af-rank r${i + 1}`}>{i + 1}</span>
                  <Avatar src={r.avatar} name={r.username} frame={frameOfProfile(r.profile, r.level)} size={36} />
                  <span className="min-w-0 flex-1 text-[13.5px] font-semibold text-white truncate">{r.username}</span>
                  <span className="af-lv">Lv.{r.level}</span>
                </Link></li>
              ))}
            </ol>
          )}
        </div>
        {/* Bình luận mới */}
        <div>
          <div className="af-ch-row"><h3 className="af-ch"><span className="af-ico bg-amber-500"><Zap size={15} /></span> Bình luận mới</h3><span className="text-[11px] font-bold text-slate-500">MỚI NHẤT</span></div>
          {!cmts ? <div className="h-40 dp-skeleton rounded-2xl" /> : !latest.length ? <Empty t="Chưa có bình luận mới" /> : (
            <div className="af-latest">
              {latest.map(c => (
                <Link key={c.id} to={`/phim/${c.movieSlug}`} className="flex gap-2.5 py-2">
                  <Avatar src={c.avatar} name={c.username} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5"><RoleTag c={c} /><span className="text-[13px] font-bold text-white truncate">{c.username || 'Ẩn danh'}</span></span>
                    <span className="block text-[12.5px] text-slate-300 line-clamp-1 mt-0.5">{toStr(c.content)}</span>
                    {mname(c.movieSlug) && <span className="block text-[11.5px] text-amber-300/90 truncate">▸ {mname(c.movieSlug)}</span>}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ═══ 3. TRỌN BỘ — xem đủ các phần theo thứ tự ═══ */
const SERIES = [
  { name: 'Thám Tử Lừng Danh Conan', q: 'Thám Tử Lừng Danh Conan', key: 'conan' },
  { name: 'Doraemon', q: 'Doraemon', key: 'doraemon' },
  { name: 'Harry Potter', q: 'Harry Potter', key: 'harry potter' },
  { name: 'Quá Nhanh Quá Nguy Hiểm', q: 'Quá Nhanh Quá Nguy Hiểm', key: 'quá nhanh' },
  { name: 'Người Nhện', q: 'Người Nhện', key: 'người nhện' },
  { name: 'Naruto', q: 'Naruto', key: 'naruto' },
  { name: 'Biệt Đội Siêu Anh Hùng', q: 'Avengers', key: 'avengers|biệt đội siêu anh hùng' },
  { name: 'Thần Bài', q: 'Thần Bài', key: 'thần bài' },
];
type Pack = { name: string; q: string; list: Movie[]; from?: number; to?: number };
export function CollectionsRow() {
  const { ref, seen } = useInView<HTMLElement>();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!seen) return;
    Promise.all(SERIES.map(s => movieApi.searchMovies(s.q, 1, 24).then(r => {
      const re = new RegExp(s.key, 'i');
      const list = uniq(r.items || []).filter(m => re.test(`${m.name} ${m.origin_name}`));
      const years = list.map(m => Number(m.year)).filter(Boolean);
      return { name: s.name, q: s.q, list, from: years.length ? Math.min(...years) : undefined, to: years.length ? Math.max(...years) : undefined } as Pack;
    }).catch(() => ({ name: s.name, q: s.q, list: [] } as Pack))))
      .then(all => setPacks(all.filter(p => p.list.length >= 2)));
  }, [seen]);
  if (packs && !packs.length) return null;
  const by = (d: 1 | -1) => rowRef.current?.scrollBy({ left: d * rowRef.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section ref={ref} className="v2-section" style={{ minHeight: packs ? undefined : 300 }}>
      <AfHead title="Trọn" accent="bộ" sub="Xem đủ các phần theo đúng thứ tự" color="#60a5fa"
        right={<div className="hidden md:flex gap-2"><button onClick={() => by(-1)} className="af-arrow" aria-label="Trước"><ChevronLeft size={17} /></button><button onClick={() => by(1)} className="af-arrow" aria-label="Sau"><ChevronRight size={17} /></button></div>} />
      <div ref={rowRef} className="af-packs">
        {!packs ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="af-pack"><div className="af-fan dp-skeleton rounded-2xl" /></div>) :
          packs.map(p => (
            <Link key={p.name} to={'/search?q=' + encodeURIComponent(p.q)} className="af-pack group">
              <span className="af-fan">
                {p.list[2] && <span className="af-fan-card is-r"><Img m={p.list[2]} /></span>}
                {p.list[1] && <span className="af-fan-card is-l"><Img m={p.list[1]} /></span>}
                <span className="af-fan-card is-c"><Img m={p.list[0]} className="group-hover:scale-105 transition-transform duration-500" /></span>
                <span className="af-parts"><Layers size={12} /> {p.list.length} phần</span>
              </span>
              <span className="block text-center text-[14px] font-bold text-white mt-4 line-clamp-1 group-hover:text-[var(--primary-light)]">{p.name}</span>
              <span className="block text-center text-[12px] text-slate-500">{p.from ? (p.from === p.to ? p.from : `${p.from}–${p.to}`) : ''}</span>
            </Link>
          ))}
      </div>
    </section>
  );
}

/* ═══ 4. Phim Song Ngữ 4K — chạy ngang tự động ═══ */
export function Bilingual4K({ pool }: { pool: Movie[] }) {
  const { ref, seen } = useInView<HTMLElement>();
  const [bil, setBil] = useState<Movie[] | null>(null);
  const [tab, setTab] = useState<'all' | 'bil' | '4k'>('all');
  const [paused, setPaused] = useState(false);
  useEffect(() => { if (seen) getBilingualMoviesCached().then(l => setBil((l || []).map(bilingualToMovie))).catch(() => setBil([])); }, [seen]);
  const k4 = useMemo(() => uniq(pool.filter(m => /4k/i.test(toStr(m.quality)))), [pool]);
  const bilSet = useMemo(() => new Set((bil || []).map(m => m.slug)), [bil]);
  const list = useMemo(() => {
    const b = bil || [];
    return tab === 'bil' ? b : tab === '4k' ? k4 : uniq([...b, ...k4]);
  }, [tab, bil, k4]);
  if (bil && !bil.length && !k4.length) return null;
  const loop = list.length >= 4 ? [...list, ...list] : list;
  const dur = Math.max(24, list.length * 5);
  return (
    <section ref={ref} className="af-bil">
      <div className="af-bil-bg" aria-hidden>
        {list.slice(0, 8).map(m => <span key={m.slug} className="relative"><Img m={m} /></span>)}
      </div>
      <div className="af-bil-copy">
        <h2 className="text-[26px] md:text-[34px] font-black text-white leading-tight">Phim Song Ngữ <span className="text-amber-300">4K</span></h2>
        <p className="text-[14px] md:text-[15px] text-slate-300 leading-relaxed mt-3">
          Tuyển chọn phim bộ, phim lẻ và bom tấn có phụ đề song ngữ Anh – Việt, chất lượng cao sắc nét nhất trên <b className="text-white">Đảo Phim</b>.
        </p>
        <p className="text-[12.5px] text-slate-400 mt-3 flex flex-wrap items-center gap-x-2 gap-y-1"><b className="text-white">4K Ultra HD</b> • Song Ngữ Anh – Việt • Cập nhật mỗi ngày</p>
        <div className="af-seg mt-4">
          {([['all', 'Tất cả'], ['bil', 'Song Ngữ'], ['4k', 'Phim 4K']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={tab === k ? 'is-on' : ''}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-2.5 mt-5">
          <Link to={tab === '4k' ? '/loc-phim' : '/type/song-ngu'} className="af-explore">Khám phá ngay <ArrowRight size={16} /></Link>
          <button onClick={() => setPaused(p => !p)} className="af-arrow !w-11 !h-11" aria-label={paused ? 'Chạy tiếp' : 'Tạm dừng'}>{paused ? <Play size={16} className="fill-current" /> : <Pause size={16} />}</button>
        </div>
      </div>
      <div className="af-marquee" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        {!list.length ? <p className="text-slate-500 text-sm p-6">Chưa có phim trong mục này.</p> : (
          <div className={`af-marquee-track ${list.length >= 4 ? 'is-run' : ''}`} style={{ animationDuration: `${dur}s`, animationPlayState: paused ? 'paused' : 'running' }}>
            {loop.map((m, i) => (
              <Link key={m.slug + i} to={detailPath(m)} className="af-bcard group" aria-hidden={i >= list.length || undefined} tabIndex={i >= list.length ? -1 : undefined}>
                <span className="af-img aspect-[2/3]">
                  <Img m={m} className="group-hover:scale-105 transition-transform duration-500" />
                  <span className="af-4k">{[/4k/i.test(toStr(m.quality)) && '4K', bilSet.has(m.slug) && 'Song Ngữ'].filter(Boolean).join(' · ') || toStr(m.quality) || 'HD'}</span>
                </span>
                <span className="block text-[13.5px] font-bold text-white mt-2 line-clamp-1">{dec(m.name)}</span>
                <span className="block text-[11.5px] text-slate-400 line-clamp-1">{dec(m.origin_name)}</span>
                <span className="flex items-center justify-between mt-1.5 text-[11.5px] text-slate-400">
                  <span>{m.year || ''}</span>
                  <span className="af-ep">{/full|hoàn tất/i.test(toStr(m.episode_current)) ? 'Full' : (toStr(m.episode_current).match(/tập\s*\d+/i)?.[0] || 'Full')}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
