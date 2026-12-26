/* ════════════════════════════════════════════════════════════════════
   Các khối trang chủ kiểu mới (bố cục tham khảo daophim.beer, giữ thương
   hiệu + màu + nguồn phim của Đảo Phim):
   tab danh mục · ô chủ đề · thẻ mời đăng nhập · Top 10 số to · khung các
   hàng theo quốc gia · bình luận mới · bảng xếp hạng · Song Ngữ · thẻ ngang
   có poster chồng · thẻ dọc số nghiêng · thẻ dọc nhãn giữa
   ════════════════════════════════════════════════════════════════════ */
import { TOPIC_DEFS } from '../../lib/afData';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronRight, ChevronLeft, LogIn, History as HistoryIcon, Heart, ShieldCheck, MonitorSmartphone, ListPlus,
  MessageCircle, Flame, Trophy, Tags, ThumbsUp, Languages,
} from 'lucide-react';
import type { Movie, Comment } from '../../types';
import { movieApi } from '../../services/api';
import { onAuthChange } from '../../lib/auth';
import { getRecentComments, getCommentCountsSince, getCommentLikesSince } from '../../lib/comments';
import { getBilingualMoviesCached, bilingualToMovie } from '../../lib/bilingualMovies';
import PosterImg from '../PosterImg';
import { cdn, dec, vImg, hImg, detailPath, getDetailCached, useLongPress, toStr } from './kit';
import { openQuickView } from './QuickView';
import { useLazyFetch } from './HomeFeed';
import { useXmas, XMAS_TOPIC_PATH } from './Xmas';
import { useNySeason, NY_TOPIC_PATH } from './NewYear';

/* ─── Nhãn "PĐ. 8" / "TM. Full" / "LT. 11" ─── */
export function epBadge(m: Partial<Movie>): string {
  const l = toStr(m.lang).toLowerCase();
  const pre = l.includes('lồng') ? 'LT' : l.includes('thuyết') ? 'TM' : 'PĐ';
  const e = toStr(m.episode_current).trim();
  if (!e) return pre;
  if (/full/i.test(e) || (/hoàn tất/i.test(e) && !/\d/.test(e))) return `${pre}. Full`;
  const frac = e.match(/(\d+)\s*\/\s*(\d+)/);
  if (frac) return frac[1] === frac[2] ? `${pre}. Full` : `${pre}. ${frac[1]}`;
  const n = e.match(/(\d+)(?!.*\d)/);
  return n ? `${pre}. ${n[1]}` : pre;
}
const badgeTone = (b: string) => (b.startsWith('LT') ? 'is-lt' : b.startsWith('TM') ? 'is-tm' : '');
const metaLine = (m: any) => {
  const e = toStr(m.episode_current);
  const st = /hoàn tất|full/i.test(e) ? e.replace(/hoàn tất/i, 'Hoàn Tất') : e;
  return [st, m.year, m.time && dec(m.time)].filter(Boolean).join(' • ');
};

function Img({ m, wide, className = '' }: { m: any; wide?: boolean; className?: string }) {
  const raw = wide ? hImg(m) : vImg(m);
  return <PosterImg src={cdn(raw)} fallbackSrc={raw} movieSlug={m.slug} alt={dec(m.name)} className={`absolute inset-0 w-full h-full object-cover ${className}`} />;
}

/* ─── Hàng cuộn ngang gọn (có nút mũi tên tròn) ─── */
export function HRow({ children, className = '', bleed = true }: { children: React.ReactNode; className?: string; bleed?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const check = () => setEdge({ l: el.scrollLeft > 6, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 6 });
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check); ro.observe(el);
    return () => { el.removeEventListener('scroll', check); ro.disconnect(); };
  }, []);
  const by = (d: 1 | -1) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className={`relative ${className}`}>
      <div ref={ref} className={`bh-row ${bleed ? 'bh-bleed' : ''}`}>{children}</div>
      {edge.l && <button onClick={() => by(-1)} className="bh-arrow left-1 md:-left-4" aria-label="Cuộn trái"><ChevronLeft size={20} /></button>}
      {edge.r && <button onClick={() => by(1)} className="bh-arrow right-1 md:-right-4" aria-label="Cuộn phải"><ChevronRight size={20} /></button>}
    </div>
  );
}

/* ─── Tiêu đề mục đơn giản + "Xem tất cả" ─── */
function Head({ title, to, grad, upper, icon, more = 'Xem tất cả' }: { title: React.ReactNode; to?: string; grad?: string; upper?: boolean; icon?: React.ReactNode; more?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className={`bh-h ${upper ? 'is-upper' : ''} flex items-center gap-2 min-w-0`}>
        {icon}
        <span className="truncate" style={grad ? { backgroundImage: grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } : undefined}>{title}</span>
      </h2>
      {to && <Link to={to} className="bh-more">{more} <ChevronRight size={15} /></Link>}
    </div>
  );
}

/* ═══ 1. Tab danh mục dưới header (điện thoại) ═══ */
const TABS = [
  { label: 'Đề xuất', to: '/' },
  { label: 'Phim Bộ', to: '/type/phim-bo' },
  { label: 'Phim Lẻ', to: '/type/phim-le' },
  { label: 'Song Ngữ', to: '/type/song-ngu', isNew: true },
  { label: 'Xem Chung', to: '/xem-chung', isNew: true },
  { label: 'Chiếu Rạp', to: '/type/phim-chieu-rap' },
  { label: 'Hoạt Hình', to: '/type/hoat-hinh' },
];
export function CategoryTabs({ className = '' }: { className?: string }) {
  const { pathname } = useLocation();
  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();
  const tabs: { label: string; to: string; isNew?: boolean; xmas?: boolean; ny?: boolean }[] = ny
    ? [TABS[0], { label: '🎆 Năm Mới 2027', to: NY_TOPIC_PATH, ny: true }, ...TABS.slice(1)]
    : xmas ? [TABS[0], { label: '🎄 Giáng Sinh', to: XMAS_TOPIC_PATH, xmas: true }, ...TABS.slice(1)] : TABS;
  return (
    <nav aria-label="Danh mục" className={`bh-tabs ${className}`}>
      {tabs.map(t => {
        const on = t.to === '/' ? pathname === '/' : pathname.startsWith(t.to);
        return (
          <Link key={t.to} to={t.to} className={`bh-tab ${on ? 'is-on' : ''} ${t.xmas ? 'is-xmas' : ''} ${t.ny ? 'is-ny' : ''}`} aria-current={on ? 'page' : undefined}>
            {t.label}
            {t.isNew && <span className="bh-new">MỚI</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/* ═══ 2. "Bạn đang quan tâm gì?" — ô chủ đề màu ═══ */
export const TOPICS = TOPIC_DEFS.map(t => ({ title: t.title, to: `/chu-de/${t.slug}`, c: t.c }));
export function TopicTiles() {
  const [all, setAll] = useState(false);
  const FIRST = 5;
  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();
  // Mùa lễ: ô chủ đề theo mùa lên đầu, ngoài mùa thì ẩn
  const seasonal = (to: string) => to === XMAS_TOPIC_PATH || to === NY_TOPIC_PATH;
  const lead = ny ? NY_TOPIC_PATH : xmas ? XMAS_TOPIC_PATH : '';
  const ordered = [...TOPICS.filter(t => t.to === lead), ...TOPICS.filter(t => !seasonal(t.to))];
  const list = all ? ordered.slice(0, 12) : ordered.slice(0, FIRST);
  return (
    <section className="v2-section">
      <h2 className="af-h mb-3 md:mb-4">Bạn đang <span className="dp-accent">quan tâm gì?</span></h2>
      <div className="bh-topics af-topics">
        {list.map(t => (
          <Link key={t.title} to={t.to} className={`bh-topic ${t.to === XMAS_TOPIC_PATH ? 'is-xmas' : ''} ${t.to === NY_TOPIC_PATH ? 'is-ny' : ''}`} style={{ ['--c' as any]: t.c }}>
            <span className="bh-topic-t">{t.title}</span>
            <span className="bh-topic-go">Xem toàn bộ <ChevronRight size={13} /></span>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
      <button onClick={() => setAll(a => !a)} className="af-allbtn">
        {all ? 'Thu gọn' : 'Thêm chủ đề'} <ChevronRight size={14} className={all ? '-rotate-90' : ''} />
      </button>
      <Link to="/chu-de" className="af-allbtn">Tất cả {TOPIC_DEFS.length} chủ đề <ChevronRight size={14} /></Link>
      </div>
    </section>
  );
}

/* ═══ 3. Thẻ mời đăng nhập (ẩn khi đã đăng nhập) ═══ */
export function LoginPromo() {
  const [user, setUser] = useState<boolean | null>(null);
  useEffect(() => onAuthChange(u => setUser(!!u)), []);
  if (user !== false) return null;
  const feats = [
    { i: <HistoryIcon size={18} />, t: 'Lưu tiến trình xem' },
    { i: <Heart size={18} />, t: 'Thêm phim yêu thích' },
    { i: <ShieldCheck size={18} />, t: 'Bình luận & đánh giá' },
    { i: <MonitorSmartphone size={18} />, t: 'Đồng bộ đa thiết bị' },
    { i: <ListPlus size={18} />, t: 'Tạo danh sách riêng' },
  ];
  return (
    <section className="bh-login">
      <div className="min-w-0 md:max-w-[440px]">
        <h3 className="text-[17px] md:text-[20px] font-extrabold text-amber-300">Đăng nhập để lưu phim xem tiếp</h3>
        <p className="text-[13.5px] md:text-[14px] text-amber-50/75 leading-relaxed mt-2">
          Lưu phim đang xem, đồng bộ trên nhiều thiết bị, tạo danh sách riêng — <b className="text-amber-50">hoàn toàn miễn phí</b>.
        </p>
        <Link to="/auth" className="bh-login-btn mt-4"><LogIn size={16} /> Đăng nhập</Link>
      </div>
      <div className="hidden md:flex items-center gap-8 flex-1 justify-end">
        <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
          {feats.slice(0, 4).map(f => (
            <li key={f.t} className="flex items-center gap-2.5 text-[13.5px] text-amber-50/85">
              <span className="w-7 h-7 rounded-full bg-amber-300/10 text-amber-300 flex items-center justify-center [&>svg]:w-[15px] [&>svg]:h-[15px]">{f.i}</span>{f.t}
            </li>
          ))}
        </ul>
        <span className="af-login-art" aria-hidden><span /><span /><i><LogIn size={14} /></i></span>
      </div>
    </section>
  );
}

/* ═══ 4. TOP 10 HÔM NAY — thẻ dọc có số "01" ═══ */
export function Top10Today({ movies }: { movies: Movie[] }) {
  if (!movies.length) return null;
  return (
    <section className="v2-section md:flex md:items-stretch md:gap-5">
      <h2 className="bh-h is-upper mb-3 md:hidden">Top 10 hôm nay</h2>
      <div className="hidden md:flex shrink-0 items-center">
        <span className="bh-vtitle">TOP 10<br /><small>HÔM NAY</small></span>
      </div>
      <HRow className="flex-1 min-w-0">
        {movies.slice(0, 10).map((m, i) => <Top10Card key={m.slug} m={m} rank={i + 1} />)}
      </HRow>
    </section>
  );
}
function Top10Card({ m, rank }: { m: Movie; rank: number; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className="bh-top10 group" {...lp} draggable={false}>
      <div className="bh-img" style={{ aspectRatio: '2/3' }}>
        <Img m={m} className="group-hover:scale-105 transition-transform duration-500" />
        <span className="bh-rankbox">{String(rank).padStart(2, '0')}</span>
        <span className={`bh-badge absolute left-2 bottom-2 ${badgeTone(b)}`}>{b}</span>
      </div>
      <p className="bh-t mt-2 line-clamp-1">{dec(m.name)}</p>
      <p className="bh-s line-clamp-1">{dec(m.origin_name)}</p>
    </Link>
  );
}

/* ═══ 5. Khung bo tròn chứa các hàng (Mới cập nhật / Hàn / Trung / US-UK) ═══ */
type PanelRowDef = { title: string; grad: string; to: string; fetch: () => Promise<Movie[]> };
const byFilter = (type: string, country = '') => () => movieApi.filterMovies({ type, country, page: 1, limit: 16 }).then(r => r.items || []);
export const PANEL_ROWS: PanelRowDef[] = [
  { title: 'Phim Mới Cập Nhật', grad: 'linear-gradient(90deg,#60a5fa,#a5b4fc)', to: '/loc-phim', fetch: () => movieApi.getNewUpdates(1).then(r => r.items || []) },
  { title: 'Phim Hàn Quốc mới', grad: 'linear-gradient(90deg,#c084fc,#f0abfc)', to: '/quoc-gia/han-quoc', fetch: byFilter('phim-bo', 'han-quoc') },
  { title: 'Phim Trung Quốc mới', grad: 'linear-gradient(90deg,#fbbf24,#fde68a)', to: '/quoc-gia/trung-quoc', fetch: byFilter('phim-bo', 'trung-quoc') },
  { title: 'Phim US-UK mới', grad: 'linear-gradient(90deg,#4ade80,#a7f3d0)', to: '/quoc-gia/au-my', fetch: byFilter('phim-le', 'au-my') },
];
export function CountryPanel() {
  return (
    <section className="bh-panel">
      {PANEL_ROWS.map(r => <PanelRow key={r.title} def={r} />)}
    </section>
  );
}
function PanelRow({ def }: { def: PanelRowDef; key?: string }) {
  const { ref, movies } = useLazyFetch(def.fetch);
  if (movies && !movies.length) return null;
  return (
    <div ref={ref as any} className="bh-prow">
      <div className="bh-prow-head">
        <h3 className="bh-ptitle" style={{ backgroundImage: def.grad }}>{def.title}</h3>
        <Link to={def.to} className="bh-more">Xem toàn bộ <ChevronRight size={15} /></Link>
      </div>
      {!movies ? (
        <div className="bh-row"><div className="bh-land dp-skeleton rounded-xl" style={{ aspectRatio: '16/10' }} /><div className="bh-land dp-skeleton rounded-xl" style={{ aspectRatio: '16/10' }} /></div>
      ) : (
        <HRow bleed={false}>{movies.slice(0, 14).map(m => <LandCard key={m.slug} m={m} />)}</HRow>
      )}
    </div>
  );
}
function LandCard({ m }: { m: Movie; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className="bh-land group" {...lp} draggable={false}>
      <div className="bh-img" style={{ aspectRatio: '16/10' }}>
        <Img m={m} wide className="group-hover:scale-105 transition-transform duration-500" />
        <span className={`bh-badge absolute left-2 bottom-2 ${badgeTone(b)}`}>{b}</span>
      </div>
      <p className="bh-t mt-2 line-clamp-1">{dec(m.name)}</p>
      <p className="bh-s line-clamp-1">{dec(m.origin_name)}</p>
    </Link>
  );
}

/* ═══ 6. BÌNH LUẬN MỚI ═══ */
const ago = (ts: number) => {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return `${Math.floor(s / 86400)} ngày trước`;
};
export function RecentComments() {
  const ref = useRef<HTMLElement>(null);
  const [list, setList] = useState<Comment[] | null>(null);
  const [posters, setPosters] = useState<Record<string, any>>({});
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started.current) return;
      started.current = true; io.disconnect();
      getRecentComments(14).then(cs => {
        const ok = (cs || []).filter(c => c && c.content && !c.isSpoiler && !c.parentId).slice(0, 12);
        setList(ok);
        const slugs = [...new Set(ok.map(c => c.movieSlug).filter(Boolean))].slice(0, 10);
        slugs.forEach(s => getDetailCached(s).then(d => d?.movie && setPosters(p => ({ ...p, [s]: d.movie }))));
      }).catch(() => setList([]));
    }, { rootMargin: '500px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (list && !list.length) return null;
  return (
    <section ref={ref as any} className="bh-box" style={{ minHeight: list ? undefined : 180 }}>
      <Head title="Bình luận mới" upper icon={<MessageCircle size={18} className="text-amber-300 shrink-0" />} />
      {list && (
        <HRow bleed={false}>
          {list.map(c => {
            const mv = posters[c.movieSlug];
            return (
              <Link key={c.id} to={`/phim/${c.movieSlug}`} className="bh-cmt">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {c.avatar
                        ? <img src={c.avatar} alt="" className="w-8 h-8 rounded-full object-cover bg-white/10 shrink-0" loading="lazy" />
                        : <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[13px] font-bold text-white shrink-0">{(c.username || '?').slice(0, 1).toUpperCase()}</span>}
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-bold text-white truncate">{c.username || 'Ẩn danh'}</span>
                        <span className="block text-[11px] text-slate-500">{c.createdAt ? ago(Number(c.createdAt)) : ''}</span>
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-300 mt-2 line-clamp-2 leading-snug">{toStr(c.content)}</p>
                  </div>
                  <span className="relative w-11 shrink-0 rounded-md overflow-hidden bg-white/5" style={{ aspectRatio: '2/3' }}>
                    {mv && <Img m={mv} />}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-3 text-[12px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><ThumbsUp size={13} /> {(c.likes || []).length}</span>
                  {mv && <span className="truncate text-slate-400">{dec(mv.name)}</span>}
                </div>
              </Link>
            );
          })}
        </HRow>
      )}
    </section>
  );
}

/* ═══ 7. Bảng xếp hạng: Sôi nổi nhất · Yêu thích nhất · Thể loại hot ═══ */
const HOT_GENRES = [
  { label: 'Hành Động', to: '/the-loai/hanh-dong', c: '#f97316' },
  { label: 'Tình Cảm', to: '/the-loai/tinh-cam', c: '#ec4899' },
  { label: 'Cổ Trang', to: '/the-loai/co-trang', c: '#eab308' },
  { label: 'Hài Hước', to: '/the-loai/hai-huoc', c: '#22c55e' },
  { label: 'Kinh Dị', to: '/the-loai/kinh-di', c: '#a855f7' },
];
type RankItem = { m: any; n?: number };
async function rankFrom(counts: Record<string, number>, fallback: Movie[]): Promise<RankItem[]> {
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length >= 3) {
    const det = await Promise.all(top.map(([s]) => getDetailCached(s).catch(() => null)));
    const out = top.map(([s, n], i) => ({ m: det[i]?.movie, n })).filter(x => x.m?.slug) as RankItem[];
    if (out.length >= 3) return out;
  }
  return fallback.slice(0, 5).map(m => ({ m }));
}
export function RankColumns({ hot }: { hot: Movie[] }) {
  const [a, setA] = useState<RankItem[] | null>(null);
  const [b, setB] = useState<RankItem[] | null>(null);
  const ref = useRef<HTMLElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el || !hot.length) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started.current) return;
      started.current = true; io.disconnect();
      const week = Date.now() - 7 * 864e5;
      getCommentCountsSince(week).then(c => rankFrom(c || {}, hot)).then(setA).catch(() => setA(hot.slice(0, 5).map(m => ({ m }))));
      // Yêu thích nhất: phim có bình luận được thích nhiều nhất 30 ngày; thiếu dữ liệu thì lấy phim chiếu rạp mới
      const favFallback = () => movieApi.getMoviesByType('phim-chieu-rap', 1, 10).then(r => r.items || []).catch(() => [] as Movie[]);
      getCommentLikesSince(Date.now() - 30 * 864e5)
        .then(async c => rankFrom(c || {}, Object.keys(c || {}).length >= 3 ? hot.slice(5) : await favFallback()))
        .then(setB)
        .catch(() => favFallback().then(l => setB(l.slice(0, 5).map(m => ({ m })))));
    }, { rootMargin: '500px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hot]);
  return (
    <section ref={ref as any} className="bh-cols">
      <RankCol title="Sôi nổi nhất" icon={<Flame size={17} className="text-orange-400" />} items={a} unit="bình luận" more="/loc-phim" />
      <RankCol title="Yêu thích nhất" icon={<Trophy size={17} className="text-amber-300" />} items={b} unit="lượt thích" more="/type/phim-chieu-rap" />
      <div className="bh-col">
        <h3 className="bh-col-h"><Tags size={17} className="text-pink-400" /> Thể loại hot</h3>
        <ol className="flex flex-col">
          {HOT_GENRES.map((g, i) => (
            <li key={g.to}>
              <Link to={g.to} className="bh-li">
                <span className="bh-li-n">{i + 1}.</span>
                <span className="bh-li-dash" />
                <span className="bh-gpill" style={{ ['--c' as any]: g.c }}>{g.label}</span>
              </Link>
            </li>
          ))}
        </ol>
        <Link to="/loc-phim" className="bh-col-more">Xem thêm</Link>
      </div>
    </section>
  );
}
function RankCol({ title, icon, items, unit, more }: { title: string; icon: React.ReactNode; items: RankItem[] | null; unit: string; more: string }) {
  return (
    <div className="bh-col">
      <h3 className="bh-col-h">{icon} {title}</h3>
      <ol className="flex flex-col">
        {!items ? Array.from({ length: 5 }).map((_, i) => <li key={i} className="h-[46px] my-1 dp-skeleton rounded-lg" />) :
          items.map((x, i) => (
            <li key={x.m.slug}>
              <Link to={detailPath(x.m)} className="bh-li">
                <span className="bh-li-n">{i + 1}.</span>
                <span className={`bh-li-dash ${i === 0 ? 'is-up' : ''}`} />
                <span className="relative w-8 h-11 rounded overflow-hidden bg-white/5 shrink-0"><Img m={x.m} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-slate-100 truncate">{dec(x.m.name)}</span>
                  {x.n ? <span className="block text-[11px] text-slate-500">{x.n} {unit}</span> : <span className="block text-[11px] text-slate-500 truncate">{dec(x.m.origin_name)}</span>}
                </span>
              </Link>
            </li>
          ))}
      </ol>
      <Link to={more} className="bh-col-more">Xem thêm</Link>
    </div>
  );
}

/* ═══ 8. Phim Song Ngữ — luyện nghe mượt hơn ═══ */
export function BilingualPanel() {
  const { ref, movies } = useLazyFetch(() => getBilingualMoviesCached().then(l => (l || []).map(bilingualToMovie)));
  if (movies && !movies.length) return null;
  return (
    <section ref={ref as any} className="bh-bil">
      <div className="bh-bil-copy">
        <h2 className="text-[24px] md:text-[30px] font-black leading-tight text-white">
          Phim Song Ngữ<br />
          <span className="bh-bil-grad">luyện nghe mượt hơn</span>
        </h2>
        <p className="text-[13.5px] md:text-[14.5px] text-slate-300/90 leading-relaxed mt-3 max-w-[420px]">
          Những tựa phim có hỗ trợ phụ đề song ngữ — vừa giải trí, vừa bắt nhịp hội thoại tiếng nước ngoài thật tự nhiên.
        </p>
        <Link to="/type/song-ngu" className="bh-white-btn mt-4">Xem tất cả <ChevronRight size={16} /></Link>
      </div>
      <div className="min-w-0 flex-1">
        {!movies ? <div className="h-[260px]" /> : (
          <HRow bleed={false}>
            {movies.slice(0, 16).map(m => (
              <Link key={m.slug} to={detailPath(m)} className="bh-por group">
                <div className="bh-img" style={{ aspectRatio: '2/3' }}>
                  <Img m={m} className="group-hover:scale-105 transition-transform duration-500" />
                  <span className="bh-sn"><Languages size={11} /> Song Ngữ</span>
                  <span className={`bh-badge absolute left-2 bottom-2 ${badgeTone(epBadge(m))}`}>{epBadge(m)}</span>
                </div>
                <p className="bh-t mt-2 line-clamp-1">{dec(m.name)}</p>
                <p className="bh-s line-clamp-1">{dec(m.origin_name)}</p>
              </Link>
            ))}
          </HRow>
        )}
      </div>
    </section>
  );
}

/* ═══ 9. Các hàng kiểu thẻ khác ═══ */
type RowKind = 'overlap' | 'numbered' | 'center';
export function StyledRow({ title, to, kind, fetch }: { title: string; to: string; kind: RowKind; fetch: () => Promise<Movie[]>; key?: string }) {
  const { ref, movies } = useLazyFetch(fetch);
  if (movies && !movies.length) return null;
  const skW = kind === 'overlap' ? 'bh-ovl' : kind === 'numbered' ? 'bh-num' : 'bh-ctr';
  return (
    <section ref={ref as any} className="v2-section" style={{ minHeight: movies ? undefined : 300 }}>
      <Head title={title} to={to} />
      {!movies ? (
        <div className="bh-row">{Array.from({ length: 6 }).map((_, i) => <div key={i} className={`${skW} dp-skeleton rounded-xl`} style={{ aspectRatio: kind === 'overlap' ? '16/9' : '2/3' }} />)}</div>
      ) : (
        <HRow>
          {movies.slice(0, 16).map((m, i) => kind === 'overlap' ? <OverlapCard key={m.slug} m={m} />
            : kind === 'numbered' ? <NumberedCard key={m.slug} m={m} rank={i + 1} />
            : <CenterCard key={m.slug} m={m} />)}
        </HRow>
      )}
    </section>
  );
}
function OverlapCard({ m }: { m: Movie; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className="bh-ovl group" {...lp} draggable={false}>
      <div className="bh-img" style={{ aspectRatio: '16/9' }}>
        <Img m={m} wide className="group-hover:scale-105 transition-transform duration-500" />
        <span className={`bh-badge absolute right-2 top-2 ${badgeTone(b)}`}>{b}</span>
      </div>
      <div className="flex gap-3 px-2">
        <span className="bh-ovl-poster"><Img m={m} /></span>
        <span className="min-w-0 pt-2">
          <span className="block bh-t line-clamp-1">{dec(m.name)}</span>
          <span className="block bh-s line-clamp-1">{dec(m.origin_name)}</span>
          <span className="block text-[11px] text-slate-500 mt-1 line-clamp-1">{metaLine(m)}</span>
        </span>
      </div>
    </Link>
  );
}
function NumberedCard({ m, rank }: { m: Movie; rank: number; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className="bh-num group" {...lp} draggable={false}>
      <div className="bh-img" style={{ aspectRatio: '2/3' }}>
        <Img m={m} className="group-hover:scale-105 transition-transform duration-500" />
        <span className={`bh-badge absolute left-2 bottom-2 ${badgeTone(b)}`}>{b}</span>
      </div>
      <div className="flex items-start gap-2 mt-2">
        <span className="bh-italic-n">{rank}</span>
        <span className="min-w-0 pt-0.5">
          <span className="block bh-t line-clamp-1">{dec(m.name)}</span>
          <span className="block bh-s line-clamp-1">{dec(m.origin_name)}</span>
          <span className="block text-[11px] text-slate-500 mt-0.5">{[m.year, m.quality].filter(Boolean).join(' • ')}</span>
        </span>
      </div>
    </Link>
  );
}
function CenterCard({ m }: { m: Movie; key?: string }) {
  const lp = useLongPress(() => openQuickView(m));
  const b = epBadge(m);
  return (
    <Link to={detailPath(m)} className="bh-ctr group" {...lp} draggable={false}>
      <div className="bh-img" style={{ aspectRatio: '2/3' }}>
        <Img m={m} className="group-hover:scale-105 transition-transform duration-500" />
        <span className={`bh-badge absolute left-1/2 -translate-x-1/2 bottom-2.5 ${badgeTone(b)}`}>{b}</span>
      </div>
      <p className="bh-t mt-2 text-center line-clamp-1">{dec(m.name)}</p>
      <p className="bh-s text-center line-clamp-1">{dec(m.origin_name)}</p>
    </Link>
  );
}

const f = (type: string, country = '', category = '') => () => movieApi.filterMovies({ type, country, category, page: 1, limit: 16 }).then(r => r.items || []);
/** Danh sách các hàng kiểu mới, theo thứ tự trên trang chủ */
export const STYLED_ROWS: { title: string; to: string; kind: RowKind; fetch: () => Promise<Movie[]> }[] = [
  { title: 'Phim Việt Mới Nhất', to: '/quoc-gia/viet-nam', kind: 'overlap', fetch: f('phim-bo', 'viet-nam') },
  { title: 'Phim Lẻ Mới', to: '/type/phim-le', kind: 'numbered', fetch: () => movieApi.getMoviesByType('phim-le', 1, 16).then(r => r.items || []) },
  { title: 'Phim Hồng Kông Cực Đã', to: '/quoc-gia/hong-kong', kind: 'overlap', fetch: f('phim-bo', 'hong-kong') },
  { title: 'Phim Chiếu Rạp Xem Cực Đã', to: '/type/phim-chieu-rap', kind: 'numbered', fetch: () => movieApi.getMoviesByType('phim-chieu-rap', 1, 16).then(r => r.items || []) },
  { title: 'Hành Động', to: '/the-loai/hanh-dong', kind: 'center', fetch: f('phim-le', '', 'hanh-dong') },
  { title: 'Phim Bộ', to: '/type/phim-bo', kind: 'center', fetch: () => movieApi.getMoviesByType('phim-bo', 1, 16).then(r => r.items || []) },
  { title: 'Phim Thái Lan Hấp Dẫn', to: '/quoc-gia/thai-lan', kind: 'overlap', fetch: f('phim-bo', 'thai-lan') },
  { title: 'Phim Nhật Gây Cấn', to: '/quoc-gia/nhat-ban', kind: 'center', fetch: f('phim-bo', 'nhat-ban') },
  { title: 'Hoạt Hình Trung Quốc', to: '/type/hoat-hinh?country=trung-quoc', kind: 'overlap', fetch: f('hoat-hinh', 'trung-quoc') },
];
