import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Play, Heart, Plus, MessageCircle, ChevronDown, ChevronUp, ChevronRight, Users, Search, ArrowUpDown, Share2, Film, Mic, Server, Check } from 'lucide-react';
import { movieApi, getNguonCDetail, mergeNguonCEpisodes, nguonCToMovie, getOPhimDetail, mergeOPhimEpisodes, getXinkDetail, mergeXinkEpisodes, getExtraServers, mergeExtraEpisodes, dedupeEpisodes } from '../services/api';
import { Movie, Episode } from '../types';
import { cn, withTimeout } from '../lib/utils';
import PopupAd from '../components/PopupAd';
import CommentSection from '../components/CommentSection';
import MovieRating from '../components/MovieRating';
import AdBanner from '../components/AdBanner';
import MovieCard from '../components/MovieCard';
import { getMovieOverride, mergeOverride, mergeCustomServers } from '../lib/movieOverrides';
import { useSEO } from '../hooks/useSEO';

type Tab = 'episodes' | 'gallery' | 'actors' | 'suggest';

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

  useEffect(() => {
    if (activeTab !== 'suggest' || related || !movie) return;
    const cat = movie.category?.[0]?.slug;
    movieApi.filterMovies({ type: movie.type === 'single' ? 'phim-le' : 'phim-bo', category: cat, limit: 12 })
      .then(r => setRelated((r.items || []).filter(m => m.slug !== movie.slug)))
      .catch(() => setRelated([]));
  }, [activeTab, movie, related]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-green-400 font-bold text-sm">Đang tải phim...</p>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center flex-col gap-4">
        <p className="text-slate-400">Phim không tồn tại</p>
        <Link to="/" className="text-green-400 font-bold">← Về trang chủ</Link>
      </div>
    );
  }

  const posterUrl = tmdbImages.posters[0] || movieApi.getImageUrl(movie.poster_url || movie.thumb_url) || '/assets/logo-daophim.png';
  const thumbUrl = tmdbImages.backdrops[0] || movieApi.getImageUrl(movie.thumb_url || movie.poster_url) || '/assets/logo-daophim.png';
  const firstEpisode = episodes[0]?.server_data[0];
  const currentServer = episodes[selectedServer];
  const filteredEpisodes = (() => {
    let list = currentServer?.server_data || [];
    if (epSearch.trim()) {
      const q = epSearch.trim().toLowerCase();
      list = list.filter(ep => ep.name.toLowerCase().includes(q));
    }
    if (epSortDesc) list = [...list].reverse();
    return list;
  })();

  const TABS: { key: Tab; label: string }[] = [
    { key: 'episodes', label: 'Tập phim' },
    { key: 'gallery', label: 'Hình ảnh' },
    { key: 'actors', label: 'Diễn viên' },
    { key: 'suggest', label: 'Đề xuất' },
  ];

  const directors = (movie.director || []).filter(d => d && d !== 'Đang cập nhật');
  const actors = (movie.actor || []).filter(a => a && a !== 'Đang cập nhật');
  const lang = movieApi.cleanLang(movie.lang || '');
  const trailer = (movie as any).trailer_url as string | undefined;
  const watchBase = firstEpisode ? `/watch/${movie.slug}/${firstEpisode.slug}?server=${encodeURIComponent(episodes[0]?.server_name || '')}` : '';
  const infoRows: [string, string | undefined][] = [
    ['Trạng thái', movie.episode_current],
    ['Năm', movie.year ? String(movie.year) : undefined],
    ['Thể loại', movie.category?.map(c => c.name).join(', ')],
    ['Đạo diễn', directors.join(', ')],
    ['Loại', movie.type === 'single' ? 'Phim Lẻ' : movie.type === 'hoathinh' ? 'Hoạt Hình' : movie.type ? 'Phim Bộ' : undefined],
    ['Thời lượng', movie.time],
    ['Quốc gia', movie.country?.map(c => c.name).join(', ')],
  ];
  const gallery = [...tmdbImages.backdrops, ...tmdbImages.posters].slice(0, 12);
  const bgUrl = bgPick || thumbUrl;
  const share = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title: movie.name, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => { setShared(true); setTimeout(() => setShared(false), 1800); }).catch(() => {});
  };
  const people: { name: string; role: string }[] = [
    ...directors.map(n => ({ name: n, role: 'Đạo diễn' })),
    ...actors.map(n => ({ name: n, role: 'Diễn viên' })),
  ];
  const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();
  const AVATAR_BG = ['from-green-500 to-emerald-700', 'from-sky-500 to-indigo-700', 'from-pink-500 to-rose-700', 'from-amber-400 to-orange-600', 'from-violet-500 to-purple-700'];
  const iconBtn = 'flex flex-col items-center justify-center gap-1.5 py-2 rounded-2xl text-slate-200 hover:text-white active:scale-95 transition-all';

  return (
    <div className="relative min-h-screen bg-[#0b0d12] pb-24 overflow-x-hidden">
      <PopupAd movieKey={slug || ''} />

      {/* Nền: ảnh phim phóng to + làm mờ (kính mờ toàn trang) */}
      <div className="fixed inset-0 -z-0 pointer-events-none" aria-hidden>
        <img src={bgUrl} alt="" className="w-full h-full object-cover scale-110 blur-2xl saturate-150 opacity-40"
          onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0d12]/40 via-[#0b0d12]/80 to-[#0b0d12]" />
      </div>

      <div className="relative z-10">
        <div className="max-w-[1100px] mx-auto px-4 md:px-8">
          <div className="lg:max-w-4xl lg:mx-auto">
            <AdBanner position="top" className="rounded-xl overflow-hidden pt-3" />
          </div>
        </div>

        {/* ── Đầu trang: ảnh bìa + poster giữa + tên ── */}
        <div className="relative">
          <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: 'clamp(260px, 52vw, 520px)' }}>
            <img src={bgUrl} alt="" className="w-full h-full object-cover object-top opacity-60"
              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/55 to-transparent" />
          </div>

          <div className="relative max-w-[1100px] mx-auto px-4 md:px-8 pt-[clamp(70px,16vw,170px)] flex flex-col items-center text-center">
            <div className="w-[46%] max-w-[240px] rounded-3xl overflow-hidden border border-white/20 shadow-2xl shadow-black/70 ring-1 ring-white/10" style={{ aspectRatio: '2/3' }}>
              <img src={posterUrl} alt={movie.name} className="w-full h-full object-cover"
                onError={(e) => {
                  const fb = movieApi.getImageUrl(movie.poster_url || movie.thumb_url);
                  if (fb && e.currentTarget.src !== fb) e.currentTarget.src = fb;
                  else e.currentTarget.src = '/assets/logo-daophim.png';
                }} />
            </div>
            <h1 className="mt-5 text-[26px] md:text-4xl font-black text-white leading-tight drop-shadow">{movie.name}</h1>
            {movie.origin_name && movie.origin_name !== movie.name && (
              <p className="text-slate-300/80 text-[15px] md:text-lg mt-1">{movie.origin_name}</p>
            )}
            <div className="flex flex-wrap justify-center gap-2 mt-3">
              {movie.quality && <span className="text-[11px] font-black px-2.5 py-1 rounded-lg bg-green-400 text-slate-900">{movie.quality}</span>}
              {lang && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg dp-tile text-slate-100">{lang}</span>}
              {movie.episode_current && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg dp-tile text-slate-100">{movie.episode_current}</span>}
              {movie.year ? <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg dp-tile text-slate-100">{movie.year}</span> : null}
            </div>
            <button onClick={() => setShowInfo(v => !v)} className="mt-4 text-green-400 font-bold text-[15px] flex items-center gap-1">
              Thông tin phim <ChevronRight size={18} className={cn('transition-transform', showInfo && 'rotate-90')} />
            </button>
          </div>
        </div>

        <div className="max-w-[1100px] mx-auto px-4 md:px-8">
          {/* Thông tin phim (mở/đóng) */}
          {showInfo && (
            <div className="dp-glass rounded-3xl p-5 mt-4 text-left">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
                {infoRows.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex gap-3 min-w-0">
                    <dt className="w-24 shrink-0 text-slate-400">{k}</dt>
                    <dd className="text-slate-100 min-w-0 break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              {movie.content && (
                <>
                  <div className={cn('mt-4 text-slate-300 text-sm leading-relaxed', !showFullDesc && 'line-clamp-4')}
                    dangerouslySetInnerHTML={{ __html: movie.content }} />
                  <button onClick={() => setShowFullDesc(v => !v)} className="mt-1.5 text-xs text-green-400 font-bold flex items-center gap-1">
                    {showFullDesc ? <><ChevronUp size={13} />Thu gọn</> : <><ChevronDown size={13} />Xem thêm</>}
                  </button>
                </>
              )}
            </div>
          )}

          {/* ── Nút hành động ── */}
          <div className="grid grid-cols-[1.25fr_1fr] gap-4 mt-6 max-w-2xl mx-auto">
            <div className="flex flex-col gap-3">
              {firstEpisode ? (
                <Link to={watchBase} className="dp-btn-shine h-14 md:h-16 rounded-full flex items-center justify-center gap-2.5 text-lg md:text-xl font-black active:scale-[0.98] transition-transform">
                  <Play className="fill-current" size={22} /> Xem Ngay
                </Link>
              ) : (
                <div className="h-14 md:h-16 rounded-full flex items-center justify-center gap-2 bg-white/10 text-slate-400 font-black text-lg cursor-not-allowed">
                  <Play size={20} /> Chưa Có
                </div>
              )}
              {firstEpisode && (
                <Link to={`${watchBase}&openRoom=1`} className="dp-glass h-14 md:h-16 rounded-full flex items-center justify-center gap-2.5 text-white text-lg md:text-xl font-black active:scale-[0.98] transition-transform">
                  <Users size={22} className="text-green-400" /> Xem Chung
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={toggleFavorite} className={iconBtn}>
                <Heart size={26} className={cn(isFavorite ? 'fill-current text-red-500' : 'fill-current text-white')} />
                <span className="text-[13px] font-semibold">Yêu thích</span>
              </button>
              {/* Gửi phim cho bạn bè qua Đoạn chat (thay nút "Thêm vào" trùng chức năng Yêu thích) */}
              <button onClick={() => navigate(`/tin-nhan?${new URLSearchParams({ share: movie.slug, name: movie.name, poster: movieApi.getImageUrl(movie.thumb_url || movie.poster_url), ...(movie.year ? { year: String(movie.year) } : {}) })}`)} className={iconBtn}>
                <MessageCircle size={25} />
                <span className="text-[13px] font-semibold">Gửi bạn bè</span>
              </button>
              <button onClick={share} className={iconBtn}>
                {shared ? <Check size={24} className="text-green-400" /> : <Share2 size={24} />}
                <span className="text-[13px] font-semibold">{shared ? 'Đã chép' : 'Chia sẻ'}</span>
              </button>
              {trailer ? (
                <a href={trailer} target="_blank" rel="noopener" className={iconBtn}>
                  <Film size={24} /><span className="text-[13px] font-semibold">Trailer</span>
                </a>
              ) : (
                <button onClick={() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' })} className={iconBtn}>
                  <MessageCircle size={24} /><span className="text-[13px] font-semibold">Bình luận</span>
                </button>
              )}
            </div>
          </div>

          {/* ── Tab ── */}
          <div className="flex gap-1 mt-8 border-b border-white/10 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
            {TABS.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={cn('relative shrink-0 px-4 py-3 text-[14px] md:text-base font-black uppercase tracking-wide transition-colors',
                  activeTab === tab.key ? 'text-green-400' : 'text-slate-400 hover:text-slate-200')}>
                {tab.label}
                {activeTab === tab.key && <span className="absolute left-3 right-3 -bottom-px h-[3px] rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,.8)]" />}
              </button>
            ))}
          </div>

          {activeTab === 'episodes' && (
            <div className="mt-5 text-left">
              {episodes.length === 0 ? (
                <div className="dp-glass rounded-3xl p-8 text-center text-slate-400 text-sm">Chưa có tập phim nào</div>
              ) : (
                <>
                  {/* Máy chủ */}
                  <div className="flex items-center gap-2 mb-3">
                    <Server size={20} className="text-green-400" />
                    <span className="text-white font-black text-[15px] uppercase tracking-wide">Máy chủ :</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                    {episodes.map((ep, idx) => {
                      const on = selectedServer === idx;
                      return (
                        <button key={idx} onClick={() => setSelectedServer(idx)}
                          className={cn('flex items-center gap-2 px-3.5 py-3 rounded-2xl transition-all text-left', on ? 'dp-tile-on' : 'dp-tile text-slate-300')}>
                          <Mic size={17} className={on ? 'text-green-300' : 'text-slate-500'} />
                          <span className="flex-1 min-w-0 truncate text-[13px] md:text-sm font-bold">{movieApi.cleanServerName(ep.server_name)}</span>
                          <span className={cn('shrink-0 text-[12px] font-black px-2 py-0.5 rounded-lg', on ? 'bg-white text-slate-900' : 'bg-white/10 text-slate-300')}>
                            {ep.server_data.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="h-px bg-white/10 my-5" />

                  <div className="flex items-center justify-between mb-3">
                    <p className="text-slate-200 font-bold text-[15px]">
                      Danh sách tập <span className="text-slate-500">(</span> <span className="text-white">{currentServer?.server_data.length ?? 0}</span>{' '}
                      <span className="text-slate-500">/</span> <span className="text-green-400">{Math.max(...episodes.map(e => e.server_data.length))}</span> <span className="text-slate-500">)</span>
                    </p>
                  </div>

                  {(currentServer?.server_data.length ?? 0) > 1 && (
                    <div className="flex items-center gap-2 mb-4">
                      <div className="relative flex-1">
                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input value={epSearch} onChange={e => setEpSearch(e.target.value)} placeholder="Tìm tập phim"
                          className="w-full dp-tile rounded-2xl pl-10 pr-3 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-green-500/60" />
                      </div>
                      <button onClick={() => setEpSortDesc(v => !v)} aria-label="Đổi thứ tự tập"
                        className="w-12 h-12 shrink-0 rounded-2xl dp-tile text-slate-300 hover:text-white flex items-center justify-center">
                        <ArrowUpDown size={18} />
                      </button>
                    </div>
                  )}

                  {currentServer?.server_data.length === 1 ? (
                    <Link to={`/watch/${movie.slug}/${currentServer.server_data[0].slug}?server=${encodeURIComponent(currentServer.server_name)}`}
                      className="dp-btn-shine flex items-center justify-center gap-2 font-black px-4 py-3.5 rounded-2xl text-[15px]">
                      <Play size={17} className="fill-current" /> Xem bản đầy đủ
                    </Link>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {filteredEpisodes.map((ep, i) => (
                        <Link key={i} to={`/watch/${movie.slug}/${ep.slug}?server=${encodeURIComponent(currentServer!.server_name)}`}
                          className="dp-tile rounded-2xl py-3 flex items-center justify-center gap-1.5 text-slate-100 hover:text-green-300 text-[14px] font-semibold transition-colors">
                          <Play size={13} className="fill-current shrink-0" />
                          <span className="truncate">{/^tập\s/i.test(ep.name) ? ep.name : `Tập ${ep.name}`}</span>
                        </Link>
                      ))}
                      {filteredEpisodes.length === 0 && <p className="col-span-full text-center text-slate-500 text-xs py-4">Không tìm thấy tập phù hợp</p>}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-1.5 h-5 rounded-full bg-green-400" />
                <span className="text-white font-black uppercase tracking-wide">Hình ảnh ({gallery.length} ảnh)</span>
              </div>
              <p className="text-slate-400 text-sm mb-3">Bấm vào ảnh để đặt làm ảnh bìa phía trên</p>
              {gallery.length === 0 ? (
                <div className="dp-glass rounded-3xl p-8 text-center text-slate-400 text-sm">Chưa có hình ảnh</div>
              ) : (
                <div className="flex gap-3 overflow-x-auto snap-x pb-1" style={{ scrollbarWidth: 'none' }}>
                  {gallery.map((src, i) => {
                    const on = (bgPick || thumbUrl) === src;
                    return (
                      <button key={i} onClick={() => { setBgPick(src); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className={cn('relative shrink-0 snap-start w-[78%] sm:w-[360px] rounded-2xl overflow-hidden border-2 transition-all', on ? 'border-green-400 shadow-[0_0_20px_rgba(74,222,128,.35)]' : 'border-white/10')}>
                        <img src={src} alt="" loading="lazy" className="w-full aspect-video object-cover bg-slate-800" />
                        {on && <span className="absolute top-2 left-2 text-[11px] font-black px-2.5 py-1 rounded-lg bg-green-400 text-slate-900">ĐANG CHỌN</span>}
                        <span className="absolute bottom-2 right-2 text-[11px] font-black px-2 py-0.5 rounded-lg bg-black/60 text-white">#{i + 1}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'actors' && (
            <div className="mt-5">
              <h3 className="text-white font-black text-lg mb-4">Diễn viên &amp; Đạo diễn</h3>
              {people.length === 0 ? (
                <div className="dp-glass rounded-3xl p-8 text-center text-slate-400 text-sm">Chưa có thông tin diễn viên</div>
              ) : (
                <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                  {people.map((p, i) => (
                    <Link key={i} to={`/search?q=${encodeURIComponent(p.name)}`} className="shrink-0 w-[92px] md:w-[110px] flex flex-col items-center text-center group">
                      <div className={cn('w-[78px] h-[78px] md:w-[92px] md:h-[92px] rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xl font-black border-2 border-white/15 shadow-lg group-hover:scale-105 transition-transform', AVATAR_BG[i % AVATAR_BG.length])}>
                        {initials(p.name)}
                      </div>
                      <p className="mt-2 text-white text-[13px] font-bold leading-tight line-clamp-2">{p.name}</p>
                      <p className="text-slate-400 text-[11px]">{p.role}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'suggest' && (
            <div className="mt-5">
              {related === null ? <p className="text-slate-500 text-sm text-center py-6">Đang tải đề xuất...</p>
              : related.length === 0 ? <p className="text-slate-500 text-sm text-center py-6">Chưa có đề xuất</p>
              : (
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-left">
                  {related.slice(0, 12).map(m => <MovieCard key={m._id} movie={m} />)}
                </div>
              )}
            </div>
          )}

          <div className="mt-10 dp-glass rounded-3xl p-4 md:p-5"><MovieRating movieSlug={movie.slug} /></div>

          <div id="comments" className="mt-6 scroll-mt-24 dp-glass rounded-3xl p-4 md:p-5">
            <CommentSection movieSlug={movie.slug} />
          </div>
          <div className="mt-6"><AdBanner position="bottom" /></div>
        </div>
      </div>
    </div>
  );
}
