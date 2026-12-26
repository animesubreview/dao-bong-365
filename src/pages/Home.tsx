/* ════════════════════════════════════════════════════════════════════
   Trang chủ v2 — Hero điện ảnh + lối tắt + Tiếp tục xem + Mới cập nhật
   + Top 10 + Danh sách của tôi + Chủ đề + Độc quyền + các mục theo chủ đề.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useMemo, useState } from 'react';
import { useSEO, HOME_TITLE } from '../hooks/useSEO';
import { useBannerPins } from '../lib/bannerPins';
import { movieApi } from '../services/api';
import type { Movie } from '../types';
import { useManualMovies, type ManualMovie } from '../components/ManualMoviesSection';
import CommunityPopup from '../components/CommunityPopup';
import AdBanner from '../components/AdBanner';
import { NewYearBanner } from '../components/NewYearEvent';
import { AppDownloadBanner } from '../components/AppDownloadButton';
import Hero from '../components/v2/Hero';
import HomeFeed from '../components/v2/HomeFeed';
import { Rail, toast } from '../components/v2/kit';
import { PosterTile, ContinueTile } from '../components/v2/MovieTile';
import { CategoryTabs, TopicTiles, LoginPromo, Top10Today, CountryPanel, StyledRow, STYLED_ROWS } from '../components/v2/HomeBlocks';
import { AfHead, FranchiseTabs, CommunityBox, CollectionsRow, Bilingual4K } from '../components/v2/AuraBlocks';
import { useFavorites, useHistory, removeHistory } from '../lib/library';
import { useLazyFetch } from '../components/v2/HomeFeed';
import { useXmas, fetchXmasMovies, XMAS_TOPIC_PATH } from '../components/v2/Xmas';
import { useNySeason, fetchNyMovies, NY_TOPIC_PATH } from '../components/v2/NewYear';

/** Mùa Noel: hàng phim Giáng Sinh / Noel (gộp nhiều từ khoá) */
function XmasRow() {
  const { ref, movies } = useLazyFetch(() => fetchXmasMovies((q, p, l) => movieApi.searchMovies(q, p, l)));
  if (movies && !movies.length) return null;
  return (
    <section ref={ref as any} className="v2-section xmas-row" style={{ minHeight: movies ? undefined : 280 }}>
      <AfHead title="🎄 Phim" accent="Giáng Sinh" to={XMAS_TOPIC_PATH} sub="Ấm áp mùa lễ hội cùng gia đình và người thương" />
      {movies
        ? <Rail>{movies.slice(0, 24).map((m: Movie) => <PosterTile key={m.slug} m={m} />)}</Rail>
        : <div className="flex gap-3 overflow-hidden">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="dp-skeleton rounded-xl shrink-0 w-[140px] md:w-[180px]" style={{ aspectRatio: '2/3' }} />)}</div>}
    </section>
  );
}

/** Mùa Năm Mới: hàng phim năm mới / giao thừa / Tết */
function NyRow() {
  const { ref, movies } = useLazyFetch(() => fetchNyMovies((q, p, l) => movieApi.searchMovies(q, p, l)));
  if (movies && !movies.length) return null;
  return (
    <section ref={ref as any} className="v2-section ny-row" style={{ minHeight: movies ? undefined : 280 }}>
      <AfHead title="🎆 Phim" accent="Năm Mới" to={NY_TOPIC_PATH} sub="Đón giao thừa 2027 thật rộn ràng cùng gia đình và bạn bè" />
      {movies
        ? <Rail>{movies.slice(0, 24).map((m: Movie) => <PosterTile key={m.slug} m={m} />)}</Rail>
        : <div className="flex gap-3 overflow-hidden">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="dp-skeleton rounded-xl shrink-0 w-[140px] md:w-[180px]" style={{ aspectRatio: '2/3' }} />)}</div>}
    </section>
  );
}

function manualToMovie(m: ManualMovie): Movie {
  return {
    _id: `manual-${m.id}`, name: m.name, origin_name: m.originName, slug: `manual-${m.id}`,
    poster_url: m.posterUrl, thumb_url: (m as any).bannerImageUrl || m.posterUrl,
    year: Number(m.year) || undefined, quality: m.quality, lang: m.lang, episode_current: m.status,
    content: m.description, isManual: true, manualId: m.id,
    title_logo: m.titleLogoUrl || '',
  } as unknown as Movie;
}

export default function Home() {
  const [top10, setTop10] = useState<Movie[]>([]);
  const [fresh, setFresh] = useState<Movie[] | null>(null);
  const manualMovies = useManualMovies();
  const apiPins = useBannerPins();
  const favorites = useFavorites();
  const history = useHistory();
  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();

  useSEO({
    fullTitle: HOME_TITLE,
    description: 'Xem phim online miễn phí Full HD tại Đảo Phim: phim bộ, phim lẻ, chiếu rạp, anime Vietsub, thuyết minh, 4K song ngữ. Cập nhật mỗi ngày – vào xem ngay!',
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

  return (
    <div className="v2-home pb-24 md:pb-10">
      <h1 className="sr-only">Đảo Phim - Xem Phim Online Miễn Phí Full HD Vietsub, Thuyết Minh, Lồng Tiếng</h1>

      {/* Hero nằm dưới header trong suốt; điện thoại có hàng tab danh mục phía trên */}
      <div className="relative -mt-[var(--app-header-h,72px)]">
        <CategoryTabs className="md:hidden absolute left-0 right-0 z-20 top-[calc(var(--app-header-h,64px)+12px)]" />
        <Hero movies={heroMovies} />
      </div>

      <div className="v2-container relative z-10 -mt-2 md:-mt-10 flex flex-col gap-8 md:gap-11">
        <div className="lg:max-w-4xl lg:mx-auto w-full empty:hidden"><AdBanner position="top" /></div>
        <CommunityPopup />

        {/* Sự kiện năm mới: đếm ngược + tặng thẻ cào (tự ẩn khi hết sự kiện) */}
        <NewYearBanner />

        {/* Bạn đang quan tâm gì? */}
        <TopicTiles />

        {/* Mùa Noel: phim Giáng Sinh */}
        {xmas && <XmasRow />}
        {ny && <NyRow />}

        {/* Mời đăng nhập (chỉ hiện khi chưa đăng nhập) */}
        <LoginPromo />

        {/* Tiếp tục xem */}
        {history.length > 0 && (
          <section className="v2-section">
            <AfHead title="Tiếp tục" accent="xem" to="/thu-vien?tab=history" sub="Xem dở ở đâu, tiếp ngay ở đó" />
            <Rail>{history.slice(0, 16).map((h: any) => <ContinueTile key={h.slug + (h.episodeSlug || '')} item={h} onRemove={removeHistory} />)}</Rail>
          </section>
        )}

        {/* Độc quyền (phim admin tự thêm) */}
        {manualMovies.length > 0 && (
          <section className="v2-section">
            <AfHead title="Độc quyền" accent="Đảo Phim" sub="Chỉ có tại Đảo Phim" />
            <Rail>{manualMovies.slice(0, 16).map(m => <PosterTile key={m.id} m={manualToMovie(m)} badge="ĐỘC QUYỀN" />)}</Rail>
          </section>
        )}

        {/* Hoạt hình anime theo series */}
        <FranchiseTabs />

        {/* TOP 10 hôm nay */}
        <Top10Today movies={top10.length ? top10 : (fresh || []).slice(0, 10)} />

        {/* Khung: Mới cập nhật · Hàn · Trung · US-UK */}
        <CountryPanel />

        {/* Cộng đồng: top bình luận, top cày phim, top cấp độ, bình luận mới */}
        <CommunityBox />

        {/* Trọn bộ các phần */}
        <CollectionsRow />

        {/* Phim Song Ngữ 4K */}
        <Bilingual4K pool={[...(fresh || []), ...top10]} />

        {/* Danh sách của tôi */}
        {favorites.length > 0 && (
          <section className="v2-section">
            <AfHead title="Danh sách" accent="của tôi" to="/thu-vien?tab=list" sub={`${favorites.length} phim đã lưu`} />
            <Rail>{favorites.slice(0, 20).map((f: any) => <PosterTile key={f.slug} m={f as Movie} />)}</Rail>
          </section>
        )}

        <AppDownloadBanner />

        {/* Các hàng kiểu thẻ mới */}
        {STYLED_ROWS.map(r => <StyledRow key={r.title} {...r} />)}

        {/* Các mục chủ đề còn lại */}
        <HomeFeed skip={HOME_SKIP} />

        <AdBanner position="bottom" />
      </div>
    </div>
  );
}

/** Mục trong HomeFeed đã có ở các hàng kiểu mới → bỏ để khỏi trùng */
const HOME_SKIP = [
  '/type/phim-bo?country=han-quoc', '/type/phim-bo?country=trung-quoc', '/type/phim-bo?country=thai-lan',
  '/type/phim-bo?country=viet-nam', '/type/phim-bo?country=hong-kong', '/type/phim-le?category=hanh-dong',
  '/type/hoat-hinh?country=trung-quoc', '/type/phim-le?country=au-my', '/type/phim-chieu-rap',
];
