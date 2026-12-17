import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Play, Plus, MessageCircle, ChevronDown, ChevronUp, Users, Search, ArrowUpDown, Share2, Film, Mic, Server, Check, Star, Clock, X } from 'lucide-react';
import { movieApi, getNguonCDetail, mergeNguonCEpisodes, nguonCToMovie, getOPhimDetail, mergeOPhimEpisodes, getXinkDetail, mergeXinkEpisodes, getExtraServers, mergeExtraEpisodes, dedupeEpisodes } from '../services/api';
import { Movie, Episode } from '../types';
import { cn, withTimeout } from '../lib/utils';
import PopupAd from '../components/PopupAd';
import CommentSection from '../components/CommentSection';
import MovieRating from '../components/MovieRating';
import AdBanner from '../components/AdBanner';
import { PosterTile } from '../components/v2/MovieTile';
import { Rail, SectionHead, SkeletonRail, youtubeEmbed, shareLink, toast } from '../components/v2/kit';
import { toggleFavorite as toggleFav, useIsFavorite, lastWatched } from '../lib/library';
import { episodeLabel, historyWatchLink } from '../lib/watchHistory';
import { getMovieOverride, mergeOverride, mergeCustomServers } from '../lib/movieOverrides';
import { useSEO } from '../hooks/useSEO';
import { ACTORS, COLLECTIONS, type CollectionDef } from '../lib/afData';
import { loadCollection } from './TronBo';

type Tab = 'episodes' | 'info' | 'gallery' | 'actors' | 'collection' | 'suggest';
const foldName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Link diễn viên: có trong danh sách "Diễn viên nổi bật" → trang diễn viên, không thì tìm kiếm. */
function personLink(name: string) {
  const f = foldName(name);
  const a = ACTORS.find(x => foldName(x.latin) === f || foldName(x.name) === f);
  return a ? `/dien-vien/${a.slug}` : `/search?q=${encodeURIComponent(name)}`;
}
function CollectionTab({ c, current }: { c: CollectionDef; current: string }) {
  const [list, setList] = useState<Movie[] | null>(null);
  useEffect(() => { let off = false; loadCollection(c).then(l => !off && setList(l)); return () => { off = true; }; }, [c.slug]);
  if (!list) return <SkeletonRail />;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-slate-300 text-sm">Trọn bộ <b className="text-white">{c.name}</b> · {list.length} phần, xếp theo năm phát hành</p>
        <Link to={`/tron-bo/${c.slug}`} className="shrink-0 text-[13px] font-bold text-[var(--primary-light)] hover:underline">Xem thứ tự đầy đủ ›</Link>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-8 gap-x-3 gap-y-6 md:gap-x-4">
        {list.slice(0, 24).map((m, i) => (
          <div key={m.slug} className={m.slug === current ? 'rounded-xl ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-slate-950' : ''}>
            <p className="text-[11px] font-bold text-slate-400 mb-1">Phần {i + 1}{m.slug === current ? ' · đang xem' : ''}</p>
            <PosterTile m={m} size="grid" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MovieDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedServer, setSelectedServer] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('episodes');
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [related, setRelated] = useState<Movie[] | null>(null);
  const [epSearch, setEpSearch] = useState('');
  const [epSortDesc, setEpSortDesc] = useState(false);
  const [tmdbImages, setTmdbImages] = useState<{ posters: string[]; backdrops: string[] }>({ posters: [], backdrops: [] });
  const [showInfo, setShowInfo] = useState(false);
  const [bgPick, setBgPick] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const navigate = useNavigate();

  // ── Dynamic SEO cho trang phim ──────────────────────────────────
  const isTV = episodes.length > 0 && (episodes[0]?.server_data?.length ?? 0) > 1;
  const seoImage = movieApi.getImageUrl(movie?.poster_url || movie?.thumb_url || '');
  const seoDesc = movie
    ? `Xem ${movie.name}${movie.origin_name ? ` (${movie.origin_name})` : ''} ${movie.year || ''} Vietsub HD miễn phí tại Đảo Phim. ${movie.content?.replace(/<[^>]*>/g, '').slice(0, 120) || ''}`
    : '';

  useSEO({
    title:       movie ? `${movie.name}${movie.origin_name && movie.origin_name !== movie.name ? ` - ${movie.origin_name}` : ''} (${movie.year || ''}) Vietsub HD` : undefined,
    description: seoDesc || undefined,
    image:       seoImage || undefined,
    url:         slug ? `/phim/${slug}` : undefined,
    type:        isTV ? 'video.tv_show' : 'movie',
    movie:       movie as any,
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        const [res, override, nguonC, ophim, xink, extra, tmdbImgs] = await Promise.all([
          movieApi.getMovieDetail(slug).catch((err) => { console.warn('[KKPhim] lỗi lấy chi tiết phim:', err); return { status: false, movie: null, episodes: [] } as any; }),
          getMovieOverride(slug).catch((err) => { console.warn('[Override] lỗi:', err); return null; }),
          getNguonCDetail(slug).catch((err) => { console.warn('[NguonC] lỗi lấy chi tiết phim:', err); return null; }),
          // OPhim (bổ sung server) và ảnh TMDB (chỉ để đẹp hơn, đã có ảnh KKPhim làm nền) đều
          // là nguồn PHỤ → giới hạn thời gian chờ, chậm/die thì bỏ qua, không kéo chậm trang chi tiết phim
          withTimeout(getOPhimDetail(slug).catch((err) => { console.warn('[OPhim] lỗi lấy chi tiết phim:', err); return null; }), 6000, null),
          withTimeout(getXinkDetail(slug), 6000, null),
          withTimeout(getExtraServers(slug), 6000, [] as Episode[]),
          withTimeout(movieApi.getMovieImagesV1(slug).catch(() => ({ posters: [], backdrops: [] })), 4000, { posters: [], backdrops: [] }),
        ]);
        setTmdbImages(tmdbImgs);
        // Merge override vào movie data - override field nào thì hiện field đó
        // Nếu KKPhim không có phim này nhưng NguonC có → dùng NguonC làm nguồn chính
        let movieData = res.movie;
        let baseEpisodes = res.episodes || [];

        if (!movieData && nguonC) {
          movieData = nguonCToMovie(nguonC);
          baseEpisodes = mergeNguonCEpisodes([], nguonC);
        } else {
          baseEpisodes = mergeNguonCEpisodes(baseEpisodes, nguonC);
        }

        setMovie(mergeOverride(movieData, override));
        // Merge OPhim vào cuối
        setEpisodes(mergeCustomServers(dedupeEpisodes(mergeExtraEpisodes(mergeXinkEpisodes(mergeOPhimEpisodes(baseEpisodes, ophim), xink), extra)), override));
        const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        setIsFavorite(favorites.some((f: any) => f.slug === slug));
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    window.scrollTo(0, 0);
  }, [slug]);

  const toggleFavorite = () => {
    if (!movie) return;
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    if (isFavorite) {
      localStorage.setItem('favorites', JSON.stringify(favorites.filter((f: any) => f.slug !== slug)));
    } else {
      favorites.push({ id: movie._id, name: movie.name, slug: movie.slug, thumb_url: movie.thumb_url, poster_url: movie.poster_url, year: movie.year, quality: movie.quality, lang: movie.lang });
      localStorage.setItem('favorites', JSON.stringify(favorites));
    }
    setIsFavorite(!isFavorite);
  };


  // Phim tương tự — tải lại mỗi khi đổi phim
  useEffect(() => {
    if (!movie) return;
    let cancelled = false;
    setRelated(null);
    const cat = movie.category?.[0]?.slug;
    movieApi.filterMovies({ type: movie.type === 'single' ? 'phim-le' : 'phim-bo', category: cat, limit: 18 })
      .then(r => { if (!cancelled) setRelated((r.items || []).filter(m => m.slug !== movie.slug)); })
      .catch(() => { if (!cancelled) setRelated([]); });
    return () => { cancelled = true; };
  }, [movie?.slug]);

  // Đổi phim → về tab Tập phim, bỏ ảnh bìa đã chọn
  useEffect(() => { setActiveTab('episodes'); setBgPick(null); setEpChunk(0); setSelectedServer(0); setShowTrailer(false); }, [slug]);

  const [epChunk, setEpChunk] = useState(0);
  const [showTrailer, setShowTrailer] = useState(false);
  const fav = useIsFavorite(slug);
  const resume = slug ? lastWatched(slug) : null;

  if (loading) return <DetailSkeleton />;

  if (!movie) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col gap-4 text-center px-6">
        <div className="text-6xl">🎞️</div>
        <p className="text-white text-xl font-bold">Không tìm thấy phim</p>
        <p className="text-slate-400 text-sm">Phim có thể đã bị gỡ hoặc đường dẫn không đúng.</p>
        <Link to="/" className="v2-btn-primary h-11 px-6 mt-2">Về trang chủ</Link>
      </div>
    );
  }

  const posterUrl = tmdbImages.posters[0] || movieApi.getImageUrl(movie.poster_url || movie.thumb_url) || '/assets/logo-daophim.png';
  const thumbUrl = tmdbImages.backdrops[0] || movieApi.getImageUrl(movie.thumb_url || movie.poster_url) || '/assets/logo-daophim.png';
  const firstEpisode = episodes[0]?.server_data[0];
  const currentServer = episodes[selectedServer];
  const allEps = currentServer?.server_data || [];
  const CHUNK = 50;
  const chunks = allEps.length > CHUNK ? Math.ceil(allEps.length / CHUNK) : 1;
  const filteredEpisodes = (() => {
    let list = allEps.map((ep, i) => ({ ep, i }));
    if (epSearch.trim()) {
      const q = epSearch.trim().toLowerCase();
      list = list.filter(({ ep }) => ep.name.toLowerCase().includes(q));
    } else if (chunks > 1) {
      list = list.slice(epChunk * CHUNK, (epChunk + 1) * CHUNK);
    }
    if (epSortDesc) list = [...list].reverse();
    return list;
  })();
  const seen = (epSlug: string) => {
    try { return !!localStorage.getItem(`watchProgress:${movie.slug}:${epSlug}`); } catch { return false; }
  };

  const directors = (movie.director || []).filter(d => d && d !== 'Đang cập nhật');
  const actors = (movie.actor || []).filter(a => a && a !== 'Đang cập nhật');
  const lang = movieApi.cleanLang(movie.lang || '');
  const trailer = (movie as any).trailer_url as string | undefined;
  const yt = youtubeEmbed(trailer);
  const vote = Number((movie as any).tmdb?.vote_average) || 0;
  const serverQ = (name?: string) => `?server=${encodeURIComponent(name || '')}`;
  const watchBase = firstEpisode ? `/watch/${movie.slug}/${firstEpisode.slug}${serverQ(episodes[0]?.server_name)}` : '';
  const playUrl = resume ? historyWatchLink(resume) : watchBase;
  const typeLabel = movie.type === 'single' ? 'Phim Lẻ' : movie.type === 'hoathinh' ? 'Hoạt Hình' : movie.type === 'tvshows' ? 'TV Show' : movie.type ? 'Phim Bộ' : undefined;
  const infoRows: [string, React.ReactNode][] = [
    ['Trạng thái', movie.episode_current],
    ['Loại phim', typeLabel],
    ['Năm phát hành', movie.year ? String(movie.year) : undefined],
    ['Thời lượng', movie.time],
    ['Chất lượng', movie.quality],
    ['Ngôn ngữ', lang],
    ['Thể loại', movie.category?.length ? movie.category.map((c, i) => <React.Fragment key={c.slug}>{i > 0 && ', '}<Link className="hover:text-[var(--primary-light)] underline-offset-2 hover:underline" to={`/the-loai/${c.slug}`}>{c.name}</Link></React.Fragment>) : undefined],
    ['Quốc gia', movie.country?.length ? movie.country.map((c, i) => <React.Fragment key={c.slug}>{i > 0 && ', '}<Link className="hover:text-[var(--primary-light)] underline-offset-2 hover:underline" to={`/quoc-gia/${c.slug}`}>{c.name}</Link></React.Fragment>) : undefined],
    ['Đạo diễn', directors.join(', ')],
    ['Diễn viên', actors.slice(0, 12).join(', ')],
  ];
  const gallery = [...tmdbImages.backdrops, ...tmdbImages.posters].slice(0, 16);
  const bgUrl = bgPick || thumbUrl;
  const people: { name: string; role: string }[] = [
    ...directors.map(n => ({ name: n, role: 'Đạo diễn' })),
    ...actors.map(n => ({ name: n, role: 'Diễn viên' })),
  ];
  const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();
  const AVATAR_BG = ['from-emerald-500 to-teal-700', 'from-sky-500 to-indigo-700', 'from-pink-500 to-rose-700', 'from-amber-400 to-orange-600', 'from-violet-500 to-purple-700'];
  const collection = COLLECTIONS.find(c => new RegExp(c.key, 'i').test(`${movie.name} ${movie.origin_name}`));
  const TABS: { key: Tab; label: string; n?: number }[] = [
    { key: 'episodes', label: 'Tập phim', n: allEps.length > 1 ? allEps.length : undefined },
    { key: 'info', label: 'Thông tin' },
    { key: 'gallery', label: 'Hình ảnh', n: gallery.length || undefined },
    { key: 'actors', label: 'Diễn viên', n: people.length || undefined },
    ...(collection ? [{ key: 'collection' as Tab, label: 'Trọn bộ' }] : []),
    { key: 'suggest', label: 'Đề xuất' },
  ];
  const synopsis = (movie.content || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const sendToFriends = () => navigate(`/tin-nhan?${new URLSearchParams({ share: movie.slug, name: movie.name, poster: movieApi.getImageUrl(movie.thumb_url || movie.poster_url), ...(movie.year ? { year: String(movie.year) } : {}) })}`);

  return (
    <div className="relative min-h-screen pb-24 overflow-x-clip">
      <PopupAd movieKey={slug || ''} />

      {/* ── HERO: ảnh bìa tràn màn hình nằm dưới header ── */}
      <section className="relative -mt-[var(--app-header-h,72px)] v2-dark">
        <div className="absolute inset-0 h-[min(118vw,620px)] md:h-[min(78vh,760px)] overflow-hidden bg-black">
          <img key={bgUrl} src={bgUrl} alt="" className="w-full h-full object-cover object-[50%_20%] v2-fade-in md:opacity-80"
            onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <div className="absolute inset-0 md:bg-[linear-gradient(90deg,rgba(4,5,9,.95)_0%,rgba(4,5,9,.7)_35%,rgba(4,5,9,.15)_70%,transparent)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-[color-mix(in_srgb,var(--bg)_55%,transparent)] md:via-transparent to-black/50" />
        </div>

        <div className="relative v2-container pt-[calc(var(--app-header-h,72px)+min(46vw,230px))] md:pt-[calc(var(--app-header-h,72px)+clamp(60px,14vh,150px))]">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-5 md:gap-9">
            {/* Poster */}
            <div className="relative w-[42%] max-w-[190px] md:w-[240px] lg:w-[270px] md:max-w-none shrink-0 rounded-2xl overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)] ring-1 ring-white/20 v2-hero-copy" style={{ aspectRatio: '2/3' }}>
              <img src={posterUrl} alt={movie.name} className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  const fb = movieApi.getImageUrl(movie.poster_url || movie.thumb_url);
                  if (fb && e.currentTarget.src !== fb) e.currentTarget.src = fb;
                  else e.currentTarget.src = '/assets/logo-daophim.png';
                }} />
              {movie.quality && <span className="v2-q !text-[11px] !px-2 !py-1">{movie.quality}</span>}
            </div>

            {/* Thông tin */}
            <div className="flex-1 min-w-0 text-center md:text-left pb-1 v2-hero-copy">
              <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mb-3">
                {typeLabel && <span className="v2-hero-kicker !normal-case">{typeLabel}</span>}
                {movie.episode_current && <span className="v2-genre-pill">{movie.episode_current}</span>}
              </div>
              <h1 className="text-[28px] sm:text-4xl lg:text-[54px] font-black text-white leading-[1.05] tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,.6)]">{movie.name}</h1>
              {movie.origin_name && movie.origin_name !== movie.name && (
                <p className="text-white/70 text-[15px] md:text-xl mt-2 font-medium">{movie.origin_name}</p>
              )}
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-3.5 gap-y-1.5 mt-3.5 text-[13px] md:text-[15px] text-white/85">
                {vote > 0 && <span className="inline-flex items-center gap-1 font-bold text-amber-300"><Star size={15} className="fill-current" />{vote.toFixed(1)}<span className="text-white/50 font-medium text-xs">/10</span></span>}
                {movie.year ? <span className="font-semibold">{movie.year}</span> : null}
                {movie.time && <span className="inline-flex items-center gap-1"><Clock size={14} />{movie.time}</span>}
                {lang && <span className="inline-flex items-center gap-1"><Mic size={14} />{lang}</span>}
                {movie.country?.[0] && <Link to={`/quoc-gia/${movie.country[0].slug}`} className="hover:text-white">{movie.country[0].name}</Link>}
              </div>
              {movie.category && movie.category.length > 0 && (
                <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mt-3.5">
                  {movie.category.slice(0, 6).map(c => <Link key={c.slug} to={`/the-loai/${c.slug}`} className="v2-genre-pill">{c.name}</Link>)}
                </div>
              )}
              {synopsis && (
                <div className="hidden md:block max-w-[720px] mt-4">
                  <p className={cn('text-white/75 text-[15px] leading-relaxed', !showFullDesc && 'line-clamp-3')}>{synopsis}</p>
                  {synopsis.length > 220 && (
                    <button onClick={() => setShowFullDesc(v => !v)} className="text-[13px] font-bold text-[var(--primary-light)] mt-1 inline-flex items-center gap-1">
                      {showFullDesc ? <>Thu gọn <ChevronUp size={14} /></> : <>Xem thêm <ChevronDown size={14} /></>}
                    </button>
                  )}
                </div>
              )}

              {/* Nút hành động */}
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-2.5 mt-6">
                {playUrl ? (
                  <Link to={playUrl} className="v2-btn-primary h-12 md:h-[54px] px-7 md:px-9 text-base md:text-[17px] w-full sm:w-auto">
                    <Play className="fill-current" size={21} /> {resume ? `Xem tiếp ${episodeLabel(resume)}`.trim() : 'Xem ngay'}
                  </Link>
                ) : (
                  <span className="v2-btn-ghost h-12 md:h-[54px] px-7 opacity-60 cursor-not-allowed w-full sm:w-auto"><Play size={20} /> Chưa có tập</span>
                )}
                {firstEpisode && (
                  <Link to={`${watchBase}&openRoom=1`} className="v2-btn-ghost h-12 md:h-[54px] px-5 md:px-6 text-[15px] flex-1 sm:flex-none">
                    <Users size={19} /> Xem chung
                  </Link>
                )}
                <button onClick={() => { const on = toggleFav(movie); toast(on ? 'Đã thêm vào Danh sách của tôi' : 'Đã bỏ khỏi danh sách', on ? '✅' : '🗑️'); }}
                  className={cn('v2-round-btn !w-12 !h-12 md:!w-[54px] md:!h-[54px]', fav && 'is-on')} aria-label="Danh sách của tôi" title={fav ? 'Bỏ khỏi danh sách' : 'Thêm vào danh sách'}>
                  {fav ? <Check size={21} strokeWidth={3} /> : <Plus size={22} strokeWidth={2.4} />}
                </button>
                {yt && (
                  <button onClick={() => setShowTrailer(true)} className="v2-round-btn !w-12 !h-12 md:!w-[54px] md:!h-[54px]" aria-label="Xem trailer" title="Xem trailer">
                    <Film size={20} />
                  </button>
                )}
                <button onClick={() => shareLink(movie.name)} className="v2-round-btn !w-12 !h-12 md:!w-[54px] md:!h-[54px]" aria-label="Chia sẻ" title="Chia sẻ">
                  <Share2 size={19} />
                </button>
                <button onClick={sendToFriends} className="v2-round-btn !w-12 !h-12 md:!w-[54px] md:!h-[54px]" aria-label="Gửi bạn bè" title="Gửi cho bạn bè">
                  <MessageCircle size={19} />
                </button>
              </div>
              {resume && firstEpisode && (
                <p className="text-[12.5px] text-white/55 mt-2.5">Bạn đang xem dở · <Link to={watchBase} className="underline hover:text-white">Xem từ đầu</Link></p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="v2-container">
        <div className="lg:max-w-4xl lg:mx-auto mt-6">
          <AdBanner position="top" className="rounded-xl overflow-hidden" />
        </div>

        {/* Tóm tắt (điện thoại) */}
        {synopsis && (
          <div className="md:hidden mt-5">
            <p className={cn('text-slate-300 text-[14px] leading-relaxed', !showFullDesc && 'line-clamp-3')}>{synopsis}</p>
            {synopsis.length > 140 && (
              <button onClick={() => setShowFullDesc(v => !v)} className="text-[13px] font-bold text-[var(--primary-light)] mt-1">{showFullDesc ? 'Thu gọn' : 'Xem thêm'}</button>
            )}
          </div>
        )}

        {/* ── Tabs dính khi cuộn ── */}
        <div className="sticky z-30 mt-6 md:mt-8 -mx-[var(--v2-pad)] px-[var(--v2-pad)] bg-[color-mix(in_srgb,var(--bg)_86%,transparent)] backdrop-blur-xl border-b border-[var(--v2-ring)]" style={{ top: 'var(--app-header-h, 64px)' }}>
          <div className="flex gap-1 overflow-x-auto v2-rail">
            {TABS.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={cn('relative shrink-0 px-3.5 md:px-5 py-3.5 text-[14px] md:text-[15px] font-bold transition-colors inline-flex items-center gap-1.5',
                  activeTab === tab.key ? 'text-white' : 'text-slate-400 hover:text-slate-200')}>
                {tab.label}
                {tab.n ? <span className={cn('text-[10.5px] font-black px-1.5 py-0.5 rounded-full', activeTab === tab.key ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'bg-white/10 text-slate-400')}>{tab.n}</span> : null}
                {activeTab === tab.key && <span className="absolute left-3 right-3 -bottom-px h-[3px] rounded-full bg-[var(--primary)] shadow-[0_0_14px_rgba(var(--accent-rgb),.9)]" />}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 md:mt-7 min-h-[200px]">
          {activeTab === 'episodes' && (
            episodes.length === 0 ? (
              <div className="v2-glass rounded-3xl p-10 text-center text-slate-400 text-sm">Phim chưa có tập nào. Bấm <b>+</b> để lưu lại, khi có tập mới sẽ thấy trong Thư viện.</div>
            ) : (
              <div className="grid xl:grid-cols-[1fr_340px] gap-6">
                <div className="min-w-0">
                  {/* Máy chủ */}
                  {episodes.length > 1 && (
                    <div className="mb-5">
                      <p className="text-[12px] font-black uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5"><Server size={14} /> Nguồn phát</p>
                      <div className="flex gap-2 overflow-x-auto v2-rail -mx-[var(--v2-pad)] px-[var(--v2-pad)] pb-1">
                        {episodes.map((ep, idx) => {
                          const on = selectedServer === idx;
                          return (
                            <button key={idx} onClick={() => { setSelectedServer(idx); setEpChunk(0); }}
                              className={cn('shrink-0 inline-flex items-center gap-2 h-10 pl-3.5 pr-2 rounded-full text-[13.5px] font-bold transition-all border',
                                on ? 'bg-[rgba(var(--accent-rgb),.14)] border-[rgba(var(--accent-rgb),.6)] text-[var(--primary-light)]' : 'bg-white/[0.05] border-[var(--v2-ring)] text-slate-300 hover:bg-white/10')}>
                              <Mic size={14} />
                              <span className="max-w-[180px] truncate">{movieApi.cleanServerName(ep.server_name)}</span>
                              <span className={cn('text-[11px] font-black px-1.5 py-0.5 rounded-full', on ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'bg-white/10')}>{ep.server_data.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {allEps.length === 1 ? (
                    <Link to={`/watch/${movie.slug}/${allEps[0].slug}${serverQ(currentServer?.server_name)}`}
                      className="v2-btn-primary h-14 w-full sm:w-auto px-8 text-[15px] rounded-2xl">
                      <Play size={18} className="fill-current" /> Xem bản đầy đủ {movie.time ? `· ${movie.time}` : ''}
                    </Link>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-4">
                        <div className="relative flex-1 min-w-[180px] max-w-sm">
                          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                          <input value={epSearch} onChange={e => setEpSearch(e.target.value)} placeholder="Tìm tập (vd: 12)" inputMode="numeric" className="v2-input pl-10" />
                        </div>
                        <button onClick={() => setEpSortDesc(v => !v)} className="v2-btn-ghost h-11 px-4 text-[13px]" title="Đổi thứ tự">
                          <ArrowUpDown size={16} /> {epSortDesc ? 'Mới → cũ' : 'Cũ → mới'}
                        </button>
                        {resume && <Link to={historyWatchLink(resume)} className="v2-btn-ghost h-11 px-4 text-[13px] !text-[var(--primary-light)]"><Play size={14} className="fill-current" /> Tiếp {episodeLabel(resume)}</Link>}
                      </div>
                      {chunks > 1 && !epSearch && (
                        <div className="flex gap-1.5 overflow-x-auto v2-rail mb-3 pb-1">
                          {Array.from({ length: chunks }).map((_, c) => (
                            <button key={c} onClick={() => setEpChunk(c)}
                              className={cn('shrink-0 h-8 px-3 rounded-lg text-[12.5px] font-bold transition-colors', epChunk === c ? 'bg-white text-slate-900' : 'bg-white/[0.06] text-slate-400 hover:text-white')}>
                              {c * CHUNK + 1}–{Math.min((c + 1) * CHUNK, allEps.length)}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-4 min-[480px]:grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                        {filteredEpisodes.map(({ ep, i }) => {
                          const cur = resume?.episodeSlug === ep.slug;
                          const watched = !cur && seen(ep.slug);
                          return (
                            <Link key={i} to={`/watch/${movie.slug}/${ep.slug}${serverQ(currentServer?.server_name)}`} title={ep.name}
                              className={cn('v2-ep', cur && 'is-current', watched && 'is-seen')}>
                              <span className="truncate">{ep.name.replace(/^tập\s*/i, '')}</span>
                              {cur && <span className="v2-ep-dot" />}
                            </Link>
                          );
                        })}
                        {filteredEpisodes.length === 0 && <p className="col-span-full text-center text-slate-500 text-sm py-6">Không tìm thấy tập phù hợp</p>}
                      </div>
                      <p className="text-[12px] text-slate-500 mt-3 flex flex-wrap gap-x-4 gap-y-1">
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[var(--primary)]" /> Đang xem</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-white/25" /> Đã xem</span>
                      </p>
                    </>
                  )}
                </div>
                {/* Cột phụ PC: thông tin nhanh */}
                <aside className="hidden xl:block v2-glass rounded-3xl p-5 self-start">
                  <InfoList rows={infoRows.slice(0, 8)} />
                </aside>
              </div>
            )
          )}

          {activeTab === 'info' && (
            <div className="grid lg:grid-cols-[1fr_1.2fr] gap-6">
              <div className="v2-glass rounded-3xl p-5 md:p-6"><InfoList rows={infoRows} /></div>
              <div className="v2-glass rounded-3xl p-5 md:p-6">
                <h3 className="text-white font-black text-lg mb-3">Nội dung phim</h3>
                {movie.content
                  ? <div className="text-slate-300 text-[15px] leading-relaxed [&_p]:mb-2" dangerouslySetInnerHTML={{ __html: movie.content }} />
                  : <p className="text-slate-500 text-sm">Chưa có mô tả.</p>}
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
            gallery.length === 0 ? (
              <div className="v2-glass rounded-3xl p-10 text-center text-slate-400 text-sm">Chưa có hình ảnh cho phim này</div>
            ) : (
              <>
                <p className="text-slate-400 text-sm mb-3">Bấm vào ảnh để đặt làm ảnh bìa phía trên.</p>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                  {gallery.map((src, i) => {
                    const on = (bgPick || thumbUrl) === src;
                    return (
                      <button key={i} onClick={() => { setBgPick(src); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className={cn('relative rounded-2xl overflow-hidden ring-2 transition-all hover:scale-[1.02]', on ? 'ring-[var(--primary)]' : 'ring-transparent')}>
                        <img src={src} alt="" loading="lazy" className="w-full aspect-video object-cover bg-white/5" />
                        {on && <span className="absolute top-2 left-2 v2-chip !bg-[var(--primary)] !text-[var(--on-primary)]">ẢNH BÌA</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )
          )}

          {activeTab === 'actors' && (
            people.length === 0 ? (
              <div className="v2-glass rounded-3xl p-10 text-center text-slate-400 text-sm">Chưa có thông tin diễn viên</div>
            ) : (
              <div className="grid grid-cols-3 min-[480px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-x-3 gap-y-5">
                {people.map((p, i) => (
                  <Link key={i} to={personLink(p.name)} className="flex flex-col items-center text-center group">
                    <div className={cn('w-[72px] h-[72px] md:w-[88px] md:h-[88px] rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xl font-black ring-2 ring-white/10 shadow-lg group-hover:scale-105 group-hover:ring-[var(--primary)] transition-all', AVATAR_BG[i % AVATAR_BG.length])}>
                      {initials(p.name)}
                    </div>
                    <p className="mt-2 text-white text-[13px] font-bold leading-tight line-clamp-2 group-hover:text-[var(--primary-light)]">{p.name}</p>
                    <p className="text-slate-500 text-[11px]">{p.role}</p>
                  </Link>
                ))}
              </div>
            )
          )}

          {activeTab === 'collection' && collection && <CollectionTab c={collection} current={movie.slug} />}

          {activeTab === 'suggest' && (
            related === null ? <SkeletonRail />
            : related.length === 0 ? <p className="text-slate-500 text-sm text-center py-6">Chưa có đề xuất</p>
            : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 2xl:grid-cols-8 gap-x-3 gap-y-6 md:gap-x-4">
                {related.slice(0, 18).map(m => <PosterTile key={m._id || m.slug} m={m} size="grid" />)}
              </div>
            )
          )}
        </div>

        {/* Phim tương tự (luôn hiện, trừ khi đang ở tab Đề xuất) */}
        {activeTab !== 'suggest' && related && related.length > 0 && (
          <section className="mt-12">
            <SectionHead title="Có thể bạn" accent="cũng thích" sub={movie.category?.[0] ? `Cùng thể loại ${movie.category[0].name}` : undefined} />
            <Rail>{related.slice(0, 18).map(m => <PosterTile key={m._id || m.slug} m={m} />)}</Rail>
          </section>
        )}

        <div className="grid xl:grid-cols-[1fr_380px] gap-6 mt-10">
          <div id="comments" className="scroll-mt-28 v2-glass rounded-3xl p-4 md:p-6 order-2 xl:order-1 min-w-0">
            <CommentSection movieSlug={movie.slug} />
          </div>
          <div className="v2-glass rounded-3xl p-4 md:p-6 order-1 xl:order-2 self-start"><MovieRating movieSlug={movie.slug} /></div>
        </div>
        <div className="mt-6"><AdBanner position="bottom" /></div>
      </div>

      {/* Trailer */}
      {showTrailer && yt && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center p-3 md:p-8 v2-fade-in" role="dialog" aria-label="Trailer">
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={() => setShowTrailer(false)} />
          <div className="relative w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10 v2-sheet-in" style={{ aspectRatio: '16/9' }}>
            <iframe src={yt} title={`Trailer ${movie.name}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 w-full h-full bg-black" />
          </div>
          <button onClick={() => setShowTrailer(false)} className="absolute top-4 right-4 v2-round-btn" aria-label="Đóng"><X size={20} /></button>
        </div>
      )}
    </div>
  );
}

function InfoList({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-y-3 text-[14px]">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="flex gap-3 min-w-0">
          <dt className="w-28 shrink-0 text-slate-500">{k}</dt>
          <dd className="text-slate-100 min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function DetailSkeleton() {
  return (
    <div className="-mt-[var(--app-header-h,72px)]">
      <div className="relative h-[min(118vw,620px)] md:h-[min(70vh,680px)] dp-skeleton !rounded-none" />
      <div className="v2-container -mt-40 md:-mt-56 relative flex flex-col md:flex-row items-center md:items-end gap-6">
        <div className="w-[42%] max-w-[190px] md:w-[260px] md:max-w-none rounded-2xl dp-skeleton ring-1 ring-white/10" style={{ aspectRatio: '2/3' }} />
        <div className="flex-1 w-full flex flex-col items-center md:items-start gap-3 pb-2">
          <div className="dp-skeleton h-10 w-3/4 max-w-[520px] rounded-xl" />
          <div className="dp-skeleton h-5 w-1/2 max-w-[300px] rounded-lg" />
          <div className="dp-skeleton h-4 w-2/3 max-w-[420px] rounded-lg" />
          <div className="flex gap-2 mt-3"><div className="dp-skeleton h-12 w-40 rounded-full" /><div className="dp-skeleton h-12 w-12 rounded-full" /><div className="dp-skeleton h-12 w-12 rounded-full" /></div>
        </div>
      </div>
    </div>
  );
}
