import { useSEO } from '../hooks/useSEO';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Play, ChevronRight, ChevronLeft, Heart, SkipForward, List, Server, Mic, BookmarkPlus, Image as ImageIcon, Users, Copy, Check, X, Loader2, ArrowRightCircle } from 'lucide-react';
import { movieApi, getNguonCDetail, mergeNguonCEpisodes, nguonCToMovie, getOPhimDetail, mergeOPhimEpisodes, getXinkDetail, mergeXinkEpisodes, getExtraServers, mergeExtraEpisodes, dedupeEpisodes } from '../services/api';
import { Movie, Episode } from '../types';
import { cn, usePageTitle, withTimeout, lsJSON } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import CommentSection from '../components/CommentSection';
import MovieCard from '../components/MovieCard';
import DaoPhimPlayer from '../components/DaoPhimPlayer';
import { doc } from '../lib/firestore-compat';
import { db } from '../lib/firebase';
import { setDoc } from '../lib/firestoreGuard';
import AdBanner from '../components/AdBanner';
import { getMovieOverride, mergeOverride, mergeCustomServers } from '../lib/movieOverrides';
import { createWatchRoom } from '../lib/watchRoom';
import { useCommunityConfig } from '../lib/communityRoom';
import { getCurrentUser, getUserProfile, onAuthChange } from '../lib/auth';
import type { UserProfile } from '../lib/auth';
import { getMovieRating, voteMovieRating, hasVoted, RATING_LABELS, RATING_EMOJIS, MovieRating } from '../lib/movieRatings';
import { announceWatching } from '../lib/chatTong';
import { trackWatchStart, startWatchTimer } from '../lib/userStats';

export default function Watch() {
  const { slug, episodeSlug } = useParams<{ slug: string; episodeSlug: string }>();
  // Đếm giờ xem cho thẻ hồ sơ (ghi thưa, 5 phút/lần)
  useEffect(() => startWatchTimer(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const serverName = searchParams.get('server');
  const [movie, setMovie] = useState<Movie | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [currentEpisode, setCurrentEpisode] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeServerIdx, setActiveServerIdx] = useState(0);
  const [showThumbs, setShowThumbs] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [theater, setTheater] = useState(false);
  const [reported, setReported] = useState(false);
  const navigate = useNavigate();

  // ── SEO cho trang xem phim ─────────────────────────────────────
  const epName = currentEpisode?.name;
  useSEO({
    title: movie
      ? `${movie.name}${epName && epName !== 'Full' ? ` - ${epName}` : ''} Vietsub HD`
      : undefined,
    description: movie
      ? `Xem ${movie.name}${epName && epName !== 'Full' ? ` ${epName}` : ''} Vietsub HD miễn phí tại Đảo Phim.`
      : undefined,
    image: movieApi.getImageUrl(movie?.thumb_url || movie?.poster_url || '') || undefined,
    url: slug && episodeSlug ? `/watch/${slug}/${episodeSlug}` : undefined,
    noIndex: true, // trang watch không cần index, chỉ trang /phim/ mới index
  });
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Watch room state
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [roomMaxMembers, setRoomMaxMembers] = useState<number>(2);
  const communityCfg = useCommunityConfig();
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [roomCreated, setRoomCreated] = useState<string | null>(null);
  const [roomLinkCopied, setRoomLinkCopied] = useState(false);
  const [lastWatchRoom, setLastWatchRoom] = useState<{ roomId: string; movieName: string; episodeName: string } | null>(null);
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  // Mở sẵn modal "Tạo phòng xem chung" nếu tới từ nút "Xem Chung" ở trang chi tiết phim
  useEffect(() => {
    if (searchParams.get('openRoom') === '1') {
      setShowRoomModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('openRoom');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recommended, setRecommended] = useState<Movie[]>([]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthChange(async (u) => {
      setCurrentUser(u);
      if (u) {
        const p = await getUserProfile(u.uid);
        setProfile(p);
      } else setProfile(null);
    });
    return unsub;
  }, []);

  // Phim đề xuất cùng thể loại (hiện dưới phần bình luận)
  useEffect(() => {
    let cancelled = false;
    if (!movie?.category?.length) { setRecommended([]); return; }
    const genreSlug = movie.category[0].slug;
    movieApi.filterMovies({ category: genreSlug, limit: 13 })
      .then((res) => {
        if (cancelled) return;
        const items = (res.items || []).filter((m) => m.slug !== movie.slug).slice(0, 12);
        setRecommended(items);
      })
      .catch(() => { if (!cancelled) setRecommended([]); });
    return () => { cancelled = true; };
  }, [movie?.slug]);

  // Load saved watch room
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lastWatchRoom');
      if (saved) {
        const data = JSON.parse(saved);
        // Chỉ hiện nếu lưu trong vòng 12 tiếng
        if (Date.now() - data.savedAt < 12 * 60 * 60 * 1000) {
          setLastWatchRoom(data);
        } else {
          localStorage.removeItem('lastWatchRoom');
        }
      }
    } catch {}
  }, []);

  usePageTitle(movie ? (currentEpisode ? `${movie.name} - ${currentEpisode.name}` : movie.name) : undefined);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        const [res, override, nguonC, ophim, xink, extra] = await Promise.all([
          movieApi.getMovieDetail(slug).catch((err) => { console.warn('[KKPhim] lỗi lấy chi tiết phim:', err); return { status: false, movie: null, episodes: [] } as any; }),
          getMovieOverride(slug).catch((err) => { console.warn('[Override] lỗi:', err); return null; }),
          getNguonCDetail(slug).catch((err) => { console.warn('[NguonC] lỗi lấy chi tiết phim:', err); return null; }),
          // OPhim chỉ dùng để BỔ SUNG thêm 1 server (không phải nguồn chính) → giới hạn 6s,
          // chậm/die thì bỏ qua, không kéo chậm cả trang xem phim
          withTimeout(getOPhimDetail(slug).catch((err) => { console.warn('[OPhim] lỗi lấy chi tiết phim:', err); return null; }), 6000, null),
          withTimeout(getXinkDetail(slug), 6000, null),
          withTimeout(getExtraServers(slug), 6000, [] as Episode[]),
        ]);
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

        // Merge NguonC: phim đã có tập → chỉ thêm server NguonC; chưa có → dùng hẳn NguonC
        const mergedEpisodes = mergeCustomServers(dedupeEpisodes(mergeExtraEpisodes(mergeXinkEpisodes(mergeOPhimEpisodes(baseEpisodes, ophim), xink), extra)), override);
        setEpisodes(mergedEpisodes);

        let ep = null;
        let activeServerName = serverName;
        let foundIdx = 0;

        if (activeServerName) {
          const serverIdx = mergedEpisodes.findIndex(s => s.server_name === activeServerName);
          if (serverIdx !== -1) {
            foundIdx = serverIdx;
            ep = mergedEpisodes[serverIdx].server_data.find(e => e.slug === episodeSlug) || null;
          }
        }

        if (!ep) {
          for (let i = 0; i < mergedEpisodes.length; i++) {
            const found = mergedEpisodes[i].server_data.find(e => e.slug === episodeSlug);
            if (found) { ep = found; activeServerName = mergedEpisodes[i].server_name; foundIdx = i; break; }
          }
        }

        if (!ep) {
          ep = mergedEpisodes[0]?.server_data[0];
          activeServerName = mergedEpisodes[0]?.server_name;
          foundIdx = 0;
        }

        setCurrentEpisode(ep);
        setActiveServerIdx(foundIdx);

        if (activeServerName && activeServerName !== serverName) {
          setSearchParams({ server: activeServerName }, { replace: true });
        }

        // Save history
        const history = lsJSON('watchHistory', []);
        const newHistory = history.filter((h: any) => h.slug !== slug);
        newHistory.unshift({
          id: movieData._id, name: movieData.name, slug: movieData.slug,
          thumb_url: movieData.thumb_url,
          poster_url: movieData.poster_url,
          episodeName: ep?.name || '1',
          episodeSlug: ep?.slug || '', updatedAt: Date.now()
        });
        localStorage.setItem('watchHistory', JSON.stringify(newHistory.slice(0, 20)));

        // Báo vào Kênh Chat Tổng: "Đang xem phim ..." (có giới hạn tần suất, bỏ qua nếu chưa đăng nhập)
        trackWatchStart(movieData.slug);
        announceWatching({ movieName: movieData.name, episodeName: ep?.name, link: `/watch/${movieData.slug}/${ep?.slug || ''}`, key: `${movieData.slug}:${ep?.slug || ''}`, thumb: movieApi.getImageUrl(movieData.thumb_url || movieData.poster_url || '') || undefined });

        const favorites = lsJSON('favorites', []);
        setIsFavorite(favorites.some((f: any) => f.slug === slug));
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    window.scrollTo(0, 0);
  }, [slug, episodeSlug, serverName]);

  const toggleFavorite = () => {
    if (!movie) return;
    const favorites = lsJSON('favorites', []);
    if (isFavorite) {
      localStorage.setItem('favorites', JSON.stringify(favorites.filter((f: any) => f.slug !== slug)));
    } else {
      favorites.push({ id: movie._id, name: movie.name, slug: movie.slug, thumb_url: movie.thumb_url, poster_url: movie.poster_url, year: movie.year, quality: movie.quality, lang: movie.lang });
      localStorage.setItem('favorites', JSON.stringify(favorites));
    }
    setIsFavorite(!isFavorite);
  };

  const getPrevEpisode = () => {
    if (!currentEpisode || episodes.length === 0) return null;
    const server = episodes[activeServerIdx] || episodes[0];
    const currentIndex = server.server_data.findIndex(e => e.slug === episodeSlug);
    if (currentIndex > 0) return { ...server.server_data[currentIndex - 1], server_name: server.server_name };
    return null;
  };

  const getNextEpisode = () => {
    if (!currentEpisode || episodes.length === 0) return null;
    const server = episodes[activeServerIdx] || episodes[0];
    const currentIndex = server.server_data.findIndex(e => e.slug === episodeSlug);
    if (currentIndex !== -1 && currentIndex < server.server_data.length - 1) {
      return { ...server.server_data[currentIndex + 1], server_name: server.server_name };
    }
    return null;
  };

  const prevEpisode = getPrevEpisode();
  const nextEpisode = getNextEpisode();
  const currentServer = episodes[activeServerIdx] || episodes[0];
  const cleanedServer = movieApi.cleanServerName(currentServer?.server_name || '');
  const isFullMovie = episodes[0]?.server_data?.length === 1;

  const handleServerChange = (idx: number) => {
    setActiveServerIdx(idx);
    const server = episodes[idx];
    const firstEp = server.server_data[0];
    setSearchParams({ server: server.server_name });
    navigate(`/watch/${slug}/${firstEp.slug}?server=${encodeURIComponent(server.server_name)}`);
  };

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

  if (!movie || !currentEpisode) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center flex-col gap-4">
        <p className="text-slate-400">Không tìm thấy tập phim</p>
        <Link to="/" className="text-green-400 font-bold">← Về trang chủ</Link>
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-screen bg-[#0d0d0d] pb-24">

      {/* Nền kính (PC): poster phim phóng to + làm mờ, đứng yên khi cuộn */}
      <div aria-hidden className="hidden xl:block fixed inset-0 -z-10 pointer-events-none">
        <img src={movieApi.getImageUrl(movie.poster_url || movie.thumb_url)} alt=""
          className="w-full h-full object-cover scale-110 blur-3xl saturate-150 opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0d0d]/55 via-[#0d0d0d]/80 to-[#0d0d0d]" />
      </div>

      {/* Banner QC ngay dưới logo/header, trên cùng trang — trước cả player.
          Layout chung (App.tsx) đã paddingTop = header height cho toàn trang rồi,
          nên banner này tự nằm ngay dưới header, không cần bù thêm. */}
      <div className="max-w-2xl xl:max-w-[1500px] xl:mx-auto mx-auto px-3 xl:px-8">
        {/* xl:max-w-2xl giới hạn bề ngang banner trên PC để không bị quá to/tràn hết màn hình */}
        <div className="xl:max-w-4xl xl:mx-auto">
          <AdBanner position="top" className="rounded-xl overflow-hidden pt-3" />
        </div>
      </div>

      {/* ── Rejoin banner ── */}
      <AnimatePresence>
        {lastWatchRoom && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className="sticky top-0 z-40 bg-indigo-600/95 backdrop-blur border-b border-indigo-500/50 px-4 py-2.5 flex items-center gap-3"
          >
            <ArrowRightCircle size={16} className="text-white shrink-0" />
            <span className="text-white text-sm flex-1 truncate">
              Bạn đang có phòng xem chung: <strong>{lastWatchRoom.movieName}</strong> – Tập {lastWatchRoom.episodeName}
            </span>
            <Link
              to={`/watch-room/${lastWatchRoom.roomId}`}
              className="shrink-0 bg-white text-indigo-700 text-xs font-black px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              Vào lại phòng
            </Link>
            <button
              onClick={() => { localStorage.removeItem('lastWatchRoom'); setLastWatchRoom(null); }}
              className="shrink-0 text-indigo-200 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ Khối bố cục: mobile/iPad giữ nguyên (cột đơn); PC/Laptop (xl+) chia 2 cột ══ */}
      <div className="xl:max-w-[1500px] xl:mx-auto xl:px-8 xl:pt-4 xl:grid xl:grid-cols-[1fr_380px] xl:gap-6 xl:items-start">

      {/* ── Video Player ── iframe + logo overlay ── */}
      {theater && <div className="fixed inset-0 bg-black/90 z-30" onClick={() => setTheater(false)} />}
      <div className={cn('xl:col-start-1 xl:rounded-2xl xl:overflow-hidden xl:ring-1 xl:ring-white/15 xl:shadow-2xl xl:shadow-black/60', theater && 'relative z-40')}>
      <DaoPhimPlayer
        src={currentEpisode.link_embed}
        m3u8={currentEpisode.link_m3u8}
        title={`${movie.name} - Tập ${currentEpisode.name}`}
        className="w-full"
        resumeKey={`${movie.slug}:${episodeSlug}`}
        onEnded={() => {
          if (autoNext && nextEpisode) {
            navigate(`/watch/${movie.slug}/${nextEpisode.slug}?server=${encodeURIComponent(nextEpisode.server_name)}`);
          }
        }}
        onNext={nextEpisode ? () => navigate(`/watch/${movie.slug}/${nextEpisode.slug}?server=${encodeURIComponent(nextEpisode.server_name)}`) : undefined}
      />
      </div>

      {/* ── Banner dưới video (admin: vị trí "Dưới video") ── */}
      <div className="xl:col-start-1 px-3 xl:px-0 pt-3">
        <AdBanner position="under_video" />
      </div>

      {/* ── Content area ── */}
      <div className="max-w-2xl xl:max-w-none mx-auto xl:mx-0 px-3 xl:px-0 pt-3 xl:pt-0 flex flex-col gap-3 xl:col-start-1">

        {/* ── Movie info card (KhoiPhim style) ── */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="dp-glass rounded-3xl p-4">

          {/* Title + nav arrows */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-white font-black text-lg md:text-xl leading-snug line-clamp-2">
                {movie.name}
              </h1>
              <p className="text-green-400 text-sm font-medium mt-0.5">
                {isFullMovie ? 'Tập Full' : `Tập ${currentEpisode.name}`}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => prevEpisode && navigate(`/watch/${movie.slug}/${prevEpisode.slug}?server=${encodeURIComponent(prevEpisode.server_name)}`)}
                disabled={!prevEpisode}
                className="w-10 h-10 rounded-full dp-tile flex items-center justify-center text-slate-200 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => nextEpisode && navigate(`/watch/${movie.slug}/${nextEpisode.slug}?server=${encodeURIComponent(nextEpisode.server_name)}`)}
                disabled={!nextEpisode}
                className="w-10 h-10 rounded-full dp-tile flex items-center justify-center text-slate-200 disabled:opacity-30 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Thanh công cụ: trái = Yêu thích/Thêm vào, phải = chuyển tập/rạp phim/báo lỗi */}
          {(() => {
            const btn = 'flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors';
            const tag = (on: boolean) => <span className={cn('text-[9px] font-black px-1 rounded', on ? 'bg-green-500 text-white' : 'bg-slate-700 text-slate-400')}>{on ? 'ON' : 'OFF'}</span>;
            const reportError = async () => {
              if (reported) return;
              setReported(true);
              try { await setDoc(doc(db, 'error_reports', `${Date.now()}`), { slug: movie.slug, episode: episodeSlug || '', server: serverName || '', at: Date.now() }); } catch {}
            };
            return (
              <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-3 overflow-x-auto scrollbar-hide">
                <div className="flex items-center gap-1">
                  <button onClick={toggleFavorite} className={cn(btn, isFavorite ? 'text-red-400' : 'text-slate-400 hover:text-white')}>
                    <Heart size={16} className={cn(isFavorite && 'fill-current')} /> Yêu thích
                  </button>
                  <button onClick={() => setShowRoomModal(true)} className={cn(btn, 'text-slate-400 hover:text-white')}>
                    <Users size={16} /> Xem chung
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setAutoNext(v => !v)} className={cn(btn, autoNext ? 'text-green-400' : 'text-slate-400 hover:text-white')}>
                    <SkipForward size={16} /> Tự động chuyển tập {tag(autoNext)}
                  </button>
                  <button onClick={() => setTheater(v => !v)} className={cn(btn, theater ? 'text-green-400' : 'text-slate-400 hover:text-white')}>
                    <ImageIcon size={16} /> Rạp phim {tag(theater)}
                  </button>
                  <button onClick={reportError} className={cn(btn, reported ? 'text-green-400' : 'text-slate-400 hover:text-white')}>
                    <X size={16} className={cn(reported && 'hidden')} />{reported && <Check size={16} />} {reported ? 'Đã gửi' : 'Báo lỗi'}
                  </button>
                </div>
              </div>
            );
          })()}

        </motion.div>

        {/* ── Nhắc đăng nhập để lưu lịch sử/tiến độ xem (chỉ hiện khi chưa đăng nhập) ── */}
        {!currentUser && (
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.06 }}
            className="flex items-center gap-3 dp-glass rounded-2xl px-4 py-3">
            <BookmarkPlus size={20} className="text-green-400 shrink-0" />
            <p className="text-xs sm:text-sm text-slate-200 flex-1">
              Đăng nhập để lưu <b className="text-white">lịch sử xem</b> và tự động nhớ tập bạn đang xem dở.
            </p>
            <Link
              to="/auth"
              className="shrink-0 dp-btn-shine text-xs font-black px-4 py-2 rounded-full"
            >
              Đăng nhập
            </Link>
          </motion.div>
        )}

      </div>
      {/* ↑ đóng content-area phần 1 (để sidebar dưới đây thành ô lưới riêng, không bị lồng bên trong) */}

        {/* ══ Sidebar (PC/Laptop): info phim + danh sách tập gộp chung 1 cột phải, dính khi cuộn ══ */}
        <div className="max-w-2xl xl:max-w-none mx-auto xl:mx-0 px-3 xl:px-0 flex flex-col gap-3 xl:gap-4 xl:col-start-2 xl:[grid-row:1/span_4] xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:pr-1 glass-scroll">

        {/* ── Thanh thao tác nhanh (PC) ── */}
        <div className="hidden xl:flex items-center gap-1 p-1.5 rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/10 shadow-lg shadow-black/30">
          {[
            { label: 'Yêu thích', icon: <Heart size={18} className={cn(isFavorite && 'fill-current text-red-400')} />, on: toggleFavorite },
            { label: 'Xem chung', icon: <Users size={18} />, on: () => setShowRoomModal(true) },
            { label: 'Chia sẻ', icon: <Copy size={18} />, on: () => {
                const url = window.location.href;
                if (navigator.share) navigator.share({ title: movie.name, url }).catch(() => {});
                else navigator.clipboard?.writeText(url).catch(() => {});
              } },
          ].map(b => (
            <button key={b.label} type="button" onClick={b.on} title={b.label} aria-label={b.label}
              className="flex-1 h-10 rounded-xl flex items-center justify-center gap-2 text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition-all text-xs font-bold">
              {b.icon}<span>{b.label}</span>
            </button>
          ))}
        </div>

        {/* ── Movie detail mini card ── */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 }}
          className="dp-glass rounded-3xl p-4 flex gap-3">
          {movie.thumb_url && (
            <img
              src={movieApi.getImageUrl(movie.thumb_url)}
              alt={movie.name}
              className="w-16 h-[86px] object-cover rounded-lg shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm leading-snug line-clamp-2">{movie.name}</p>
            {movie.origin_name && <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{movie.origin_name}</p>}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {movie.year && <span className="text-xs text-slate-300">• {movie.year}</span>}
              {movie.quality && (
                <span className="text-[10px] font-black bg-green-500/20 text-green-400 border border-green-500/30 px-1.5 py-0.5 rounded">
                  {movie.quality}
                </span>
              )}
              {movie.time && <span className="text-xs text-slate-400">• {movie.time}</span>}
            </div>
            {movie.category && movie.category.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {movie.category.slice(0, 3).map((c: any) => (
                  <span key={c.id} className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    {c.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {movie.content && (
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.06 }}
            className="dp-glass rounded-3xl p-4">
            <p className="text-slate-400 text-xs leading-relaxed line-clamp-4">{String(movie.content || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()}</p>
            <Link to={`/phim/${movie.slug}`} className="text-green-400 hover:text-green-300 text-xs font-semibold mt-2 inline-block">
              Thông tin phim ›
            </Link>
          </motion.div>
        )}


        {/* ── Danh sách tập ── */}
        {currentServer && (
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 }}
            className="dp-glass rounded-3xl overflow-hidden xl:flex xl:flex-col xl:min-h-0">

            {/* Section header */}
            <div className="flex items-center gap-2 px-4 pt-4 pb-2">
              <List size={18} className="text-green-400" />
              <span className="text-white font-black text-[15px] uppercase tracking-wide">Danh sách tập</span>
            </div>

            {/* Movie name row with back btn */}
            <div className="flex items-center gap-3 px-4 py-2.5">
              <Link to={`/phim/${movie.slug}`} className="w-10 h-10 shrink-0 rounded-full border border-white/20 bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                <ChevronLeft size={18} className="text-white" />
              </Link>
              <div className="min-w-0">
                <p className="text-white text-[17px] font-black leading-tight line-clamp-1">{movie.name}</p>
                {movie.origin_name && <p className="text-slate-400 text-[13px] line-clamp-1">{movie.origin_name}</p>}
              </div>
            </div>

            {/* Server tabs */}
            {episodes.length > 1 && (
              <div className="px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-2 mb-3">
                  <Server size={18} className="text-green-400" />
                  <span className="text-white text-[14px] font-black uppercase tracking-wide">Máy chủ :</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {episodes.map((server, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleServerChange(idx)}
                      className={cn(
                        'flex items-center gap-2 px-3 py-3 rounded-2xl text-[13px] font-bold transition-all text-left',
                        activeServerIdx === idx ? 'dp-tile-on' : 'dp-tile text-slate-300 hover:text-white'
                      )}
                    >
                      <Mic size={16} className={activeServerIdx === idx ? 'text-green-300 shrink-0' : 'text-slate-500 shrink-0'} />
                      <span className="flex-1 min-w-0 truncate">{movieApi.cleanServerName(server.server_name)}</span>
                      <span className={cn('shrink-0 text-[12px] font-black px-2 py-0.5 rounded-lg', activeServerIdx === idx ? 'bg-white text-slate-900' : 'bg-white/10 text-slate-300')}>
                        {server.server_data.length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sub tab + episode count */}
            <div className="px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button className="flex items-center gap-1.5 text-green-400 border-b-2 border-green-500 pb-1 text-xs font-bold uppercase tracking-wide">
                  Phụ đề
                </button>
              </div>
              <span className="text-slate-300 text-sm font-bold">
                Danh sách tập <span className="text-slate-500">(</span> {currentServer.server_data.length} <span className="text-slate-500">/</span>{' '}
                <span className="text-green-400">{Math.max(...episodes.map(e => e.server_data.length))}</span> <span className="text-slate-500">)</span>
              </span>
            </div>

            {/* Show thumbnails toggle */}
            <div className="flex items-center gap-2 px-4 pb-3">
              <button
                onClick={() => setShowThumbs(v => !v)}
                className={cn(
                  'w-9 h-5 rounded-full transition-colors relative',
                  showThumbs ? 'bg-green-500' : 'bg-white/15'
                )}
              >
                <span className={cn(
                  'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow',
                  showThumbs ? 'translate-x-4' : 'translate-x-0.5'
                )} />
              </button>
              <span className="text-slate-400 text-xs">Hiện ảnh</span>
            </div>

            {/* Episode grid — bật "Hiện ảnh": thẻ ảnh (dùng poster phim, API không có ảnh riêng
                từng tập) + icon play; tắt: lưới số tập gọn */}
            <div className="px-4 pb-4">
              <div className={cn(
                'gap-2.5 max-h-[420px] xl:max-h-none xl:flex-1 overflow-y-auto pr-1',
                showThumbs ? 'grid grid-cols-2' : 'grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-3'
              )}>
                {currentServer.server_data.map((ep, idx) => {
                  const label = /^tập\s/i.test(ep.name) ? ep.name : `Tập ${ep.name}`;
                  const active = ep.slug === episodeSlug;
                  if (showThumbs) {
                    return (
                      <Link
                        key={idx}
                        to={`/watch/${movie.slug}/${ep.slug}?server=${encodeURIComponent(currentServer.server_name)}`}
                        className={cn(
                          'relative rounded-lg overflow-hidden border transition-all group',
                          active ? 'border-green-500/70 ring-1 ring-green-500/50' : 'border-slate-700/50 hover:border-green-500/40'
                        )}
                        style={{ aspectRatio: '16/9' }}
                      >
                        <img
                          src={movieApi.getImageUrl(movie.thumb_url || movie.poster_url)}
                          alt={label}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110',
                            active ? 'bg-green-500' : 'bg-black/50 backdrop-blur-sm'
                          )}>
                            <Play size={14} className="text-white ml-0.5" fill="currentColor" />
                          </div>
                        </div>
                        <span className={cn(
                          'absolute bottom-1.5 left-2 text-[11px] font-bold',
                          active ? 'text-green-400' : 'text-white'
                        )}>{label}</span>
                      </Link>
                    );
                  }
                  return (
                    <Link
                      key={idx}
                      to={`/watch/${movie.slug}/${ep.slug}?server=${encodeURIComponent(currentServer.server_name)}`}
                      className={cn(
                        'transition-all rounded-2xl text-center text-[13px] font-semibold py-3 flex items-center justify-center gap-1.5',
                        active ? 'dp-tile-on' : 'dp-tile text-slate-200 hover:text-green-300'
                      )}
                    >
                      <Play size={12} className="fill-current shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Bạn nghĩ gì về phim này — vote cảm xúc (trung bình lưu trên Firestore) */}
            <RatingBar slug={movie.slug} />
          </motion.div>
        )}

        {/* ── Đề xuất (PC): thẻ ngang xếp dọc trong cột phải, giống AuraFlix ── */}
        {recommended.length > 0 && (
          <div className="hidden xl:flex flex-col gap-3 pb-2">
            <h3 className="text-white font-black text-xs uppercase tracking-widest px-1">Đề xuất cho bạn</h3>
            {recommended.slice(0, 8).map(m => (
              <Link key={m._id || m.slug} to={`/phim/${m.slug}`}
                className="group block rounded-2xl overflow-hidden border border-white/10 bg-white/[0.05] backdrop-blur-xl hover:border-green-500/50 hover:-translate-y-0.5 transition-all duration-300">
                <div className="relative aspect-video bg-slate-800 overflow-hidden">
                  <img src={movieApi.getImageUrl(m.thumb_url || m.poster_url)} alt={m.name} loading="lazy"
                    onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  {m.episode_current && (
                    <span className="absolute top-2 left-2 text-[10px] font-bold bg-black/60 backdrop-blur text-white px-2 py-0.5 rounded-md">{m.episode_current}</span>
                  )}
                  {m.quality && (
                    <span className="absolute bottom-2 left-2 text-[10px] font-extrabold bg-green-500 text-slate-950 px-2 py-0.5 rounded-md">{m.quality}</span>
                  )}
                </div>
                <div className="px-3 py-2">
                  <p className="text-sm font-bold text-white truncate group-hover:text-green-400 transition-colors">{m.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{m.origin_name}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        </div>
        {/* ↑ đóng sidebar (info phim + danh sách tập) ── */}

      <div className="max-w-2xl xl:max-w-none mx-auto xl:mx-0 px-3 xl:px-0 flex flex-col gap-3 xl:col-start-1">

        {/* ── Bình luận ── */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 }}>
          <CommentSection movieSlug={slug || ''} />
        </motion.div>

        {/* ── Phim đề xuất cùng thể loại ── */}
        {recommended.length > 0 && (
          <motion.div className="xl:hidden" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.14 }}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-white font-black text-sm uppercase tracking-wide flex items-center gap-2">
                <span className="w-1 h-4 bg-green-500 rounded-full inline-block shrink-0" />
                Đề Xuất Cho Bạn
              </h2>
              {movie.category?.[0] && (
                <Link
                  to={`/type/phim-bo?category=${movie.category[0].slug}`}
                  className="text-xs font-semibold text-slate-400 hover:text-green-400 transition-colors"
                >
                  Xem tất cả
                </Link>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-3 gap-2.5 sm:gap-3">
              {recommended.map((m) => (
                <MovieCard key={m._id || m.slug} movie={m} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Banner QC cuối trang — admin cấu hình vị trí "bottom" */}
        <AdBanner position="bottom" />

      </div>
      </div>

      {/* ↑ đóng khối bố cục 2 cột (grid xl:) mở ở đầu component ── */}

      {/* ── Modal tạo phòng xem chung ── */}
      <AnimatePresence>
        {showRoomModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            onClick={() => { setShowRoomModal(false); setRoomCreated(null); }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-[#1a1a1a] rounded-2xl p-6 max-w-sm w-full border border-white/10 shadow-2xl">

              {!roomCreated ? (
                <>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-green-500/15 flex items-center justify-center">
                        <Users size={18} className="text-green-400" />
                      </div>
                      <div>
                        <h3 className="text-white font-bold text-sm">Tạo phòng xem chung</h3>
                        <p className="text-slate-500 text-[11px]">Mời bạn bè cùng xem & chat</p>
                      </div>
                    </div>
                    <button onClick={() => setShowRoomModal(false)}
                      className="w-7 h-7 rounded-full bg-[#2a2a2a] flex items-center justify-center text-slate-400 hover:text-white transition-colors">
                      <X size={14} />
                    </button>
                  </div>

                  {/* Movie preview */}
                  <div className="flex items-center gap-3 bg-[#0d0d0d] rounded-xl p-3 mb-4 border border-white/5">
                    {movie?.thumb_url && (
                      <img src={movieApi.getImageUrl(movie.thumb_url)} alt={movie?.name}
                        className="w-10 h-14 object-cover rounded-lg shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-white text-xs font-bold line-clamp-1">{movie?.name}</p>
                      <p className="text-green-400 text-[11px] mt-0.5">Tập {currentEpisode?.name}</p>
                    </div>
                  </div>

                  {/* Số người */}
                  <div className="mb-5">
                    <p className="text-slate-400 text-xs font-semibold mb-2 uppercase tracking-wider">Số người tối đa</p>
                    <div className="grid grid-cols-4 gap-2">
                      {([2, 3, 4, 5, 6, 8, 10, 12, ...(communityCfg.roomUnlimited ? [0] : [])] as number[]).map(n => (
                        <button key={n} onClick={() => setRoomMaxMembers(n)}
                          className={cn(
                            'py-2.5 rounded-xl border-2 text-sm font-black transition-all flex flex-col items-center gap-0.5',
                            roomMaxMembers === n
                              ? 'bg-green-500/15 border-green-500 text-green-400'
                              : 'bg-[#2a2a2a] border-transparent text-slate-400 hover:border-slate-600'
                          )}>
                          <span className="text-base leading-none">
                            {n === 0 ? '♾️' : n <= 2 ? '👥' : n <= 4 ? '👨‍👩‍👦' : n <= 6 ? '🧑‍🤝‍🧑' : '🎉'}
                          </span>
                          <span className="text-xs">{n === 0 ? '∞' : n}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Not logged in warning */}
                  {!currentUser && (
                    <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                      <p className="text-yellow-400 text-xs font-medium">⚠️ Bạn cần đăng nhập để tạo phòng xem.</p>
                    </div>
                  )}

                  <button
                    disabled={!currentUser || !profile || creatingRoom}
                    onClick={async () => {
                      if (!movie || !currentEpisode || !currentUser || !profile) return;
                      setCreatingRoom(true);
                      try {
                        const currentServer = episodes[activeServerIdx];
                        const roomId = await createWatchRoom({
                          movieSlug: movie.slug,
                          movieName: movie.name,
                          movieThumb: movie.thumb_url || '',
                          episodeSlug: currentEpisode.slug,
                          episodeName: currentEpisode.name,
                          embedUrl: currentEpisode.link_embed,
                          m3u8Url: currentEpisode.link_m3u8 || '',
                          serverName: currentServer?.server_name || '',
                          hostUid: currentUser.uid,
                          hostName: profile.username,
                          hostAvatar: profile.avatar,
                          maxMembers: roomMaxMembers,
                        });
                        setRoomCreated(roomId);
                      } catch (e: any) {
                        alert(e?.message || 'Không tạo được phòng, thử lại sau.');
                      } finally {
                        setCreatingRoom(false);
                      }
                    }}
                    className="w-full py-3 rounded-xl bg-green-500 text-white font-bold text-sm hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {creatingRoom ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
                    {creatingRoom ? 'Đang tạo phòng...' : 'Tạo phòng xem'}
                  </button>
                </>
              ) : (
                <>
                  {/* Room created success */}
                  <div className="text-center mb-5">
                    <div className="w-14 h-14 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-3">
                      <Check size={26} className="text-green-400" />
                    </div>
                    <h3 className="text-white font-bold text-base">Phòng đã được tạo!</h3>
                    <p className="text-slate-400 text-xs mt-1">Chia sẻ link bên dưới cho bạn bè</p>
                  </div>

                  {/* Link box */}
                  <div className="bg-[#0d0d0d] rounded-xl p-3 flex items-center gap-2 mb-4 border border-green-500/20">
                    <p className="flex-1 text-green-300 text-xs font-mono truncate">
                      {window.location.origin}/watch-room/{roomCreated}
                    </p>
                    <button onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/watch-room/${roomCreated}`);
                      setRoomLinkCopied(true);
                      setTimeout(() => setRoomLinkCopied(false), 2000);
                    }}
                      className={cn(
                        'shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                        roomLinkCopied ? 'bg-green-500 text-white' : 'bg-[#2a2a2a] text-slate-300 hover:bg-[#333]'
                      )}>
                      {roomLinkCopied ? <Check size={12} /> : <Copy size={12} />}
                      {roomLinkCopied ? 'Đã copy!' : 'Copy'}
                    </button>
                  </div>

                  <div className="flex gap-3">
                    <button onClick={() => { setShowRoomModal(false); setRoomCreated(null); }}
                      className="flex-1 py-2.5 rounded-xl bg-[#2a2a2a] text-slate-300 font-bold text-sm hover:bg-[#333] transition-colors">
                      Đóng
                    </button>
                    <button onClick={() => navigate(`/watch-room/${roomCreated}`)}
                      className="flex-1 py-2.5 rounded-xl bg-green-500 text-white font-bold text-sm hover:bg-green-600 transition-colors flex items-center justify-center gap-1.5">
                      <Users size={14} />
                      Vào phòng
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Vote cảm xúc: Tệ/Tạm/Hay/Thích/Tuyệt — trung bình lưu trên Firestore,
   mỗi trình duyệt vote 1 lần cho mỗi phim ─────────────────────────────── */
function RatingBar({ slug }: { slug: string }) {
  const [rating, setRating] = useState<MovieRating>({ sum: 0, count: 0 });
  const [voted, setVoted] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setVoted(hasVoted(slug));
    getMovieRating(slug).then(setRating);
  }, [slug]);

  const avg = rating.count > 0 ? (rating.sum / rating.count) * 2 : 0; // quy về thang 10

  const handleVote = async (star: 1 | 2 | 3 | 4 | 5) => {
    if (voted || submitting) return;
    setSubmitting(true);
    setPicked(star);
    try {
      await voteMovieRating(slug, star);
      setVoted(true);
      setRating(r => ({ sum: r.sum + star, count: r.count + 1 }));
    } catch {
      setPicked(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border-t border-white/5 px-4 py-4">
      {rating.count > 0 && (
        <div className="flex items-center justify-between mb-3">
          <span className="text-white font-bold text-sm flex items-center gap-1.5">
            ⭐ {avg.toFixed(1)} <span className="text-slate-500 font-normal text-xs">({rating.count})</span>
          </span>
        </div>
      )}
      <p className="text-slate-300 text-sm font-semibold text-center mb-3">
        {voted ? 'Cảm ơn bạn đã đánh giá!' : 'Bạn nghĩ gì về phim này?'}
      </p>
      <div className="flex items-center justify-between gap-1.5">
        {RATING_EMOJIS.map((emoji, i) => {
          const star = (i + 1) as 1 | 2 | 3 | 4 | 5;
          const isPicked = picked === star;
          return (
            <button
              key={i}
              onClick={() => handleVote(star)}
              disabled={voted || submitting}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 py-2 rounded-lg transition-all',
                voted ? 'opacity-60 cursor-default' : 'hover:bg-white/5 active:scale-95',
                isPicked && 'bg-green-500/10'
              )}
            >
              <span className="text-2xl">{emoji}</span>
              <span className="text-[10.5px] text-slate-500 font-semibold">{RATING_LABELS[i]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
