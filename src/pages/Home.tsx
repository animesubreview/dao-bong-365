/* ════════════════════════════════════════════════════════════════════
   Trang chủ v2 — Hero điện ảnh + lối tắt + Tiếp tục xem + Mới cập nhật
   + Top 10 + Danh sách của tôi + Chủ đề + Độc quyền + các mục theo chủ đề.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Flame, Trophy, History as HistoryIcon, Bookmark, Shuffle, Crown, LayoutGrid, Compass } from 'lucide-react';
import { useSEO, HOME_TITLE } from '../hooks/useSEO';
import { useBannerPins } from '../lib/bannerPins';
import { movieApi } from '../services/api';
import type { Movie } from '../types';
import { useManualMovies, type ManualMovie } from '../components/ManualMoviesSection';
import CommunityPopup from '../components/CommunityPopup';
import AdBanner from '../components/AdBanner';
import { AppDownloadBanner } from '../components/AppDownloadButton';
import Hero from '../components/v2/Hero';
import HomeFeed from '../components/v2/HomeFeed';
import { Rail, SectionHead, SkeletonRail, toast } from '../components/v2/kit';
import { PosterTile, RankTile, ContinueTile } from '../components/v2/MovieTile';
import { openQuickView } from '../components/v2/QuickView';
import { useFavorites, useHistory, removeHistory } from '../lib/library';

/* ─── Lối tắt nhanh ─── */
const SHORTCUTS = [
  { label: 'Phim bộ', to: '/type/phim-bo', emoji: '📺' },
  { label: 'Phim lẻ', to: '/type/phim-le', emoji: '🎬' },
  { label: 'Chiếu rạp', to: '/type/phim-chieu-rap', emoji: '🍿' },
  { label: 'Hoạt hình', to: '/type/hoat-hinh', emoji: '🐉' },
  { label: 'Hàn Quốc', to: '/quoc-gia/han-quoc', emoji: '🇰🇷' },
  { label: 'Trung Quốc', to: '/quoc-gia/trung-quoc', emoji: '🇨🇳' },
  { label: 'Âu Mỹ', to: '/quoc-gia/au-my', emoji: '🇺🇸' },
  { label: 'Nhật Bản', to: '/quoc-gia/nhat-ban', emoji: '🇯🇵' },
  { label: 'Hành động', to: '/the-loai/hanh-dong', emoji: '💥' },
  { label: 'Tình cảm', to: '/the-loai/tinh-cam', emoji: '💕' },
  { label: 'Kinh dị', to: '/the-loai/kinh-di', emoji: '👻' },
  { label: 'Cổ trang', to: '/the-loai/co-trang', emoji: '🏯' },
  { label: 'TV Shows', to: '/type/tv-shows', emoji: '🎤' },
  { label: 'TV trực tuyến', to: '/tv-truc-tuyen', emoji: '📡' },
];

/* ─── Chủ đề (thẻ gradient) ─── */
const TOPICS = [
  { title: 'K-Drama', sub: 'Hàn Quốc', to: '/type/phim-bo?country=han-quoc', g: 'linear-gradient(135deg,#f472b6,#9333ea)' },
  { title: 'Chữa lành', sub: 'Phim Hàn tâm lý', to: '/type/phim-bo?country=han-quoc&category=tam-ly', g: 'linear-gradient(135deg,#34d399,#0d9488)' },
  { title: 'Cổ trang', sub: 'Trung Quốc', to: '/type/phim-bo?country=trung-quoc&category=co-trang', g: 'linear-gradient(135deg,#fb923c,#dc2626)' },
  { title: 'Bom tấn', sub: 'Hollywood', to: '/type/phim-le?country=au-my', g: 'linear-gradient(135deg,#60a5fa,#4338ca)' },
  { title: 'Anime', sub: 'Nhật Bản', to: '/type/hoat-hinh?country=nhat-ban', g: 'linear-gradient(135deg,#f9a8d4,#e11d48)' },
  { title: 'Thái Lan', sub: 'T-Drama', to: '/type/phim-bo?country=thai-lan', g: 'linear-gradient(135deg,#22d3ee,#2563eb)' },
  { title: 'Sitcom', sub: 'Gameshow & TV', to: '/type/tv-shows', g: 'linear-gradient(135deg,#facc15,#ea580c)' },
  { title: 'Song ngữ', sub: 'Luyện nghe', to: '/type/song-ngu', g: 'linear-gradient(135deg,#a78bfa,#db2777)' },
];

function manualToMovie(m: ManualMovie): Movie {
  return {
    _id: `manual-${m.id}`, name: m.name, origin_name: m.originName, slug: `manual-${m.id}`,
    poster_url: m.posterUrl, thumb_url: (m as any).bannerImageUrl || m.posterUrl,
    year: Number(m.year) || undefined, quality: m.quality, lang: m.lang, episode_current: m.status,
    content: m.description, isManual: true, manualId: m.id,
  } as unknown as Movie;
}

export default function Home() {
  const [top10, setTop10] = useState<Movie[]>([]);
  const [fresh, setFresh] = useState<Movie[] | null>(null);
  const manualMovies = useManualMovies();
  const apiPins = useBannerPins();
  const favorites = useFavorites();
  const history = useHistory();

  useSEO({
    fullTitle: HOME_TITLE,
    description: 'Đảo Phim - Xem phim online miễn phí chất lượng HD. Phim bộ, phim lẻ, hoạt hình, anime, phim chiếu rạp Vietsub, thuyết minh, lồng tiếng. Cập nhật liên tục mỗi ngày.',
    url: '/',
    type: 'website',
  });

  useEffect(() => {
    let cancelled = false;
    movieApi.getTop10KK().then(l => { if (!cancelled) setTop10(l || []); }).catch(() => {});
    movieApi.getNewUpdates(1).then(r => { if (!cancelled) setFresh(r.items || []); }).catch(() => { if (!cancelled) setFresh([]); });
    return () => { cancelled = true; };
  }, []);

  // Hero = phim thủ công được ghim + phim API được ghim + Top 10 (hoặc phim mới nếu Top 10 lỗi)
  const heroMovies = useMemo<Movie[]>(() => {
    const pinned = manualMovies.filter(m => m.pinBanner).map(manualToMovie);
    const pinnedApi = apiPins.map(p => ({
      _id: p.slug, name: p.name, origin_name: p.origin_name || '', slug: p.slug,
      poster_url: p.poster_url || '', thumb_url: p.thumb_url || p.poster_url || '',
    } as unknown as Movie));
    const base = top10.length ? top10 : (fresh || []).slice(0, 10);
    const seen = new Set<string>();
    return [...pinned, ...pinnedApi, ...base].filter(m => (seen.has(m.slug) ? false : (seen.add(m.slug), true))).slice(0, 8);
  }, [manualMovies, apiPins, top10, fresh]);

  // Mẹo 1 lần cho máy cảm ứng: giữ tay trên poster để Xem nhanh
  useEffect(() => {
    if (!window.matchMedia?.('(hover: none)').matches) return;
    if (localStorage.getItem('dp_tip_longpress')) return;
    const t = setTimeout(() => { toast('Mẹo: giữ tay trên poster để xem nhanh', '💡'); localStorage.setItem('dp_tip_longpress', '1'); }, 4000);
    return () => clearTimeout(t);
  }, []);

  const pickRandom = () => {
    const pool = [...(fresh || []), ...top10];
    if (pool.length) openQuickView(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <div className="v2-home pb-24 md:pb-10">
      <h1 className="sr-only">Đảo Phim - Xem Phim Online Miễn Phí Full HD Vietsub, Thuyết Minh, Lồng Tiếng</h1>

      {/* Hero nằm dưới header trong suốt */}
      <div className="-mt-[var(--app-header-h,72px)]">
        <Hero movies={heroMovies} />
      </div>

      <div className="v2-container relative z-10 -mt-2 md:-mt-10 flex flex-col gap-7 md:gap-10">
        {/* Lối tắt */}
        <nav aria-label="Lối tắt" className="v2-rail flex gap-2 overflow-x-auto -mx-4 px-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12 py-1">
          <Link to="/loc-phim" className="v2-shortcut is-accent"><Compass size={15} /> Lọc phim</Link>
          <button onClick={pickRandom} className="v2-shortcut"><Shuffle size={15} /> Ngẫu nhiên</button>
          {SHORTCUTS.map(s => (
            <Link key={s.to} to={s.to} className="v2-shortcut"><span aria-hidden>{s.emoji}</span>{s.label}</Link>
          ))}
        </nav>

        <div className="lg:max-w-4xl lg:mx-auto w-full empty:hidden"><AdBanner position="top" /></div>
        <CommunityPopup />
        <AppDownloadBanner />

        {/* Tiếp tục xem */}
        {history.length > 0 && (
          <section className="v2-section">
            <SectionHead title="Tiếp tục" accent="xem" icon={<HistoryIcon size={18} />} to="/thu-vien?tab=history" sub="Xem dở ở đâu, tiếp ngay ở đó" />
            <Rail>{history.slice(0, 16).map((h: any) => <ContinueTile key={h.slug + (h.episodeSlug || '')} item={h} onRemove={removeHistory} />)}</Rail>
          </section>
        )}

        {/* Mới cập nhật */}
        <section className="v2-section">
          <SectionHead title="Mới" accent="cập nhật" icon={<Sparkles size={18} />} to="/loc-phim" sub="Tập mới, phim mới — cập nhật liên tục mỗi ngày"
            right={<button onClick={pickRandom} className="v2-see-all hidden md:inline-flex" title="Chọn ngẫu nhiên một phim"><Shuffle size={15} /><span>Hôm nay xem gì?</span></button>} />
          {fresh === null ? <SkeletonRail /> : <Rail>{fresh.slice(0, 24).map(m => <PosterTile key={m.slug} m={m} />)}</Rail>}
        </section>

        {/* Top 10 */}
        {top10.length > 0 && (
          <section className="v2-section">
            <SectionHead title="Top 10" accent="hôm nay" icon={<Trophy size={18} />} sub="Được xem nhiều nhất trong 24 giờ qua" />
            <Rail>{top10.slice(0, 10).map((m, i) => <RankTile key={m.slug} m={m} rank={i + 1} />)}</Rail>
          </section>
        )}

        {/* Danh sách của tôi */}
        {favorites.length > 0 && (
          <section className="v2-section">
            <SectionHead title="Danh sách" accent="của tôi" icon={<Bookmark size={18} />} to="/thu-vien?tab=list" sub={`${favorites.length} phim đã lưu`} />
            <Rail>{favorites.slice(0, 20).map((f: any) => <PosterTile key={f.slug} m={f as Movie} />)}</Rail>
          </section>
        )}

        {/* Chủ đề */}
        <section className="v2-section">
          <SectionHead title="Khám phá" accent="chủ đề" icon={<LayoutGrid size={18} />} to="/loc-phim" />
          <div className="v2-rail flex md:grid md:grid-cols-4 xl:grid-cols-8 gap-3 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 py-2">
            {TOPICS.map(t => (
              <Link key={t.title} to={t.to} className="v2-topic" style={{ background: t.g }}>
                <span className="v2-topic-orb" />
                <span className="relative">
                  <span className="block text-[17px] md:text-lg font-black text-white leading-tight">{t.title}</span>
                  <span className="block text-[12px] text-white/80 font-semibold mt-0.5">{t.sub}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Độc quyền (phim admin tự thêm) */}
        {manualMovies.length > 0 && (
          <section className="v2-section">
            <SectionHead title="Độc quyền" accent="Đảo Phim" icon={<Crown size={18} />} sub="Originals · Chỉ có tại Đảo Phim" />
            <Rail>{manualMovies.slice(0, 16).map(m => <PosterTile key={m.id} m={manualToMovie(m)} badge="ĐỘC QUYỀN" />)}</Rail>
          </section>
        )}

        {/* Đang hot (trang 2 phim mới) */}
        <HotSection />

        <HomeFeed />

        <AdBanner position="bottom" />
      </div>
    </div>
  );
}

function HotSection() {
  const [list, setList] = useState<Movie[] | null>(null);
  useEffect(() => {
    let c = false;
    movieApi.getMoviesByType('phim-bo', 1, 24).then(r => { if (!c) setList(r.items || []); }).catch(() => { if (!c) setList([]); });
    return () => { c = true; };
  }, []);
  if (list && !list.length) return null;
  return (
    <section className="v2-section">
      <SectionHead title="Phim bộ" accent="đang chiếu" icon={<Flame size={18} />} to="/type/phim-bo" sub="Theo dõi từng tập mới nhất" />
      {!list ? <SkeletonRail /> : <Rail>{list.map(m => <PosterTile key={m.slug} m={m} />)}</Rail>}
    </section>
  );
}
