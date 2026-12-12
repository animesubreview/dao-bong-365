/* ════════════════════════════════════════════════════════════════════
   Xem nhanh: bottom-sheet trên điện thoại (vuốt xuống để đóng), hộp thoại
   giữa màn hình trên PC. Có trailer, tập phim, + danh sách, chia sẻ.
   Mở từ bất kỳ đâu: openQuickView(movie)
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Play, Plus, Check, X, Share2, Film, Info, Star, MessageCircle } from 'lucide-react';
import type { Movie } from '../../types';
import { movieApi } from '../../services/api';
import { toggleFavorite, useIsFavorite, lastWatched } from '../../lib/library';
import { episodeLabel, historyWatchLink } from '../../lib/watchHistory';
import { cdn, dec, hImg, vImg, stripHtml, getDetailCached, youtubeEmbed, shareLink, toast } from './kit';
import PosterImg from '../PosterImg';

export function openQuickView(m: Partial<Movie> & { slug: string }) {
  if ((m as any).isManual) { window.dispatchEvent(new CustomEvent('dp-nav', { detail: `/manual/${(m as any).manualId}` })); return; }
  window.dispatchEvent(new CustomEvent('dp-quickview', { detail: m }));
}

export default function QuickView() {
  const [base, setBase] = useState<any>(null);
  const [detail, setDetail] = useState<{ movie: any; episodes: any[] } | null>(null);
  const [trailer, setTrailer] = useState(false);
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const sheetRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    const open = (e: Event) => {
      const m = (e as CustomEvent).detail;
      setBase(m); setDetail(null); setTrailer(false); setClosing(false); setDragY(0);
      getDetailCached(m.slug).then(d => setDetail(prev => (prev || d)));
    };
    const nav = (e: Event) => navigate((e as CustomEvent).detail);
    window.addEventListener('dp-quickview', open);
    window.addEventListener('dp-nav', nav);
    return () => { window.removeEventListener('dp-quickview', open); window.removeEventListener('dp-nav', nav); };
  }, [navigate]);

  const close = () => { setClosing(true); setTimeout(() => { setBase(null); setClosing(false); }, 220); };

  // Đổi trang → đóng
  useEffect(() => { if (base) close(); /* eslint-disable-next-line */ }, [location.pathname]);

  useEffect(() => {
    if (!base) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
    // eslint-disable-next-line
  }, [base]);

  const fav = useIsFavorite(base?.slug);
  if (!base) return null;

  const m = { ...base, ...(detail?.movie || {}) };
  const eps: any[] = detail?.episodes?.[0]?.server_data || [];
  const server = detail?.episodes?.[0]?.server_name || '';
  const first = eps[0];
  const resume = lastWatched(m.slug);
  const watchUrl = resume ? historyWatchLink(resume) : first ? `/watch/${m.slug}/${first.slug}?server=${encodeURIComponent(server)}` : `/phim/${m.slug}`;
  const yt = youtubeEmbed(m.trailer_url);
  const vote = Number(m.tmdb?.vote_average) || 0;
  const synopsis = stripHtml(m.content);
  const lang = movieApi.cleanLang(m.lang || '');

  const onTouchStart = (e: React.TouchEvent) => {
    if ((sheetRef.current?.scrollTop || 0) > 0) return;
    startY.current = e.touches[0].clientY;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current == null) return;
    setDragY(Math.max(0, e.touches[0].clientY - startY.current));
  };
  const onTouchEnd = () => {
    if (startY.current == null) return;
    startY.current = null;
    if (dragY > 110) close(); else setDragY(0);
  };

  return (
    <div className={`fixed inset-0 z-[10050] flex items-end md:items-center justify-center ${closing ? 'v2-fade-out' : 'v2-fade-in'}`} role="dialog" aria-modal="true" aria-label={dec(m.name)}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={close} />
      <div
        ref={sheetRef}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        className={`v2-sheet relative w-full md:w-[min(860px,92vw)] max-h-[92vh] overflow-y-auto dp-scroll-thin ${closing ? 'v2-sheet-out' : 'v2-sheet-in'}`}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
      >
        <div className="md:hidden sticky top-0 z-20 flex justify-center pt-2 pb-1"><span className="w-10 h-1.5 rounded-full bg-white/25" /></div>

        {/* Ảnh bìa / trailer */}
        <div className="relative -mt-4 md:mt-0" style={{ aspectRatio: '16/9' }}>
          {trailer && yt ? (
            <iframe src={yt} title="Trailer" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 w-full h-full" />
          ) : (
            <>
              <PosterImg src={cdn(hImg(m))} fallbackSrc={hImg(m)} movieSlug={m.slug} alt={dec(m.name)} loading="eager" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/30 to-transparent" />
              <div className="absolute left-4 right-4 md:left-7 bottom-3 md:bottom-5 flex items-end gap-4">
                <div className="hidden md:block w-28 shrink-0 rounded-xl overflow-hidden ring-1 ring-white/20 shadow-2xl relative" style={{ aspectRatio: '2/3' }}>
                  <PosterImg src={cdn(vImg(m))} fallbackSrc={vImg(m)} movieSlug={m.slug} alt="" className="absolute inset-0 w-full h-full object-cover" />
                </div>
                <div className="min-w-0 pb-1">
                  <h3 className="text-2xl md:text-[34px] font-black text-white leading-tight line-clamp-2 drop-shadow-lg">{dec(m.name)}</h3>
                  {m.origin_name && <p className="text-white/70 text-sm md:text-base mt-1 line-clamp-1">{dec(m.origin_name)}</p>}
                </div>
              </div>
            </>
          )}
          <button onClick={close} aria-label="Đóng" className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 md:px-7 pb-6 pt-3">
          {trailer && <h3 className="text-xl font-black text-white mb-2">{dec(m.name)}</h3>}
          {/* Nút */}
          <div className="flex flex-wrap items-center gap-2">
            <Link to={watchUrl} className="v2-btn-primary h-11 px-6 text-[15px]">
              <Play size={18} className="fill-current" />
              {resume ? `Tiếp tục ${episodeLabel(resume) || ''}`.trim() : 'Xem ngay'}
            </Link>
            <button onClick={() => { const on = toggleFavorite(m); toast(on ? 'Đã thêm vào Danh sách của tôi' : 'Đã bỏ khỏi danh sách', on ? '✅' : '🗑️'); }}
              className={`v2-btn-ghost h-11 px-4 ${fav ? '!text-[var(--primary-light)]' : ''}`}>
              {fav ? <Check size={18} strokeWidth={3} /> : <Plus size={18} strokeWidth={2.6} />} Danh sách
            </button>
            {yt && (
              <button onClick={() => setTrailer(t => !t)} className="v2-btn-ghost h-11 px-4">
                <Film size={17} /> {trailer ? 'Ảnh bìa' : 'Trailer'}
              </button>
            )}
            <button onClick={() => shareLink(dec(m.name), `${window.location.origin}/phim/${m.slug}`)} className="v2-btn-ghost h-11 w-11 !px-0" aria-label="Chia sẻ" title="Chia sẻ">
              <Share2 size={17} />
            </button>
            <button onClick={() => navigate(`/tin-nhan?${new URLSearchParams({ share: m.slug, name: dec(m.name), poster: movieApi.getImageUrl(hImg(m)), ...(m.year ? { year: String(m.year) } : {}) })}`)}
              className="v2-btn-ghost h-11 w-11 !px-0" aria-label="Gửi bạn bè" title="Gửi bạn bè">
              <MessageCircle size={17} />
            </button>
            <Link to={`/phim/${m.slug}`} className="v2-btn-ghost h-11 px-4 ml-auto"><Info size={17} /> Chi tiết</Link>
          </div>

          {/* Thông tin */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-4 text-[13px] text-slate-300">
            {vote > 0 && <span className="inline-flex items-center gap-1 text-amber-300 font-bold"><Star size={13} className="fill-current" />{vote.toFixed(1)}</span>}
            {m.year && <span className="font-semibold">{m.year}</span>}
            {m.quality && <span className="px-1.5 py-0.5 rounded border border-white/25 text-[11px] font-bold">{m.quality}</span>}
            {lang && <span>{lang}</span>}
            {m.time && <span>{dec(m.time)}</span>}
            {m.episode_current && <span className="text-[var(--primary-light)] font-semibold">{dec(m.episode_current)}</span>}
          </div>

          <div className="grid md:grid-cols-[1fr_220px] gap-5 mt-4">
            <div className="min-w-0">
              {!detail ? (
                <div className="space-y-2"><div className="dp-skeleton h-3 rounded w-full" /><div className="dp-skeleton h-3 rounded w-11/12" /><div className="dp-skeleton h-3 rounded w-3/4" /></div>
              ) : (
                <p className="text-slate-300 text-[14px] leading-relaxed line-clamp-6">{synopsis || 'Chưa có mô tả cho phim này.'}</p>
              )}
            </div>
            <div className="text-[13px] space-y-2">
              {m.category?.length > 0 && (
                <p className="text-slate-500">Thể loại:{' '}
                  {m.category.slice(0, 4).map((c: any, i: number) => (
                    <React.Fragment key={c.slug}>{i > 0 && ', '}<Link to={`/the-loai/${c.slug}`} className="text-slate-200 hover:text-[var(--primary-light)]">{c.name}</Link></React.Fragment>
                  ))}
                </p>
              )}
              {m.country?.length > 0 && (
                <p className="text-slate-500">Quốc gia:{' '}
                  {m.country.slice(0, 3).map((c: any, i: number) => (
                    <React.Fragment key={c.slug}>{i > 0 && ', '}<Link to={`/quoc-gia/${c.slug}`} className="text-slate-200 hover:text-[var(--primary-light)]">{c.name}</Link></React.Fragment>
                  ))}
                </p>
              )}
              {Array.isArray(m.actor) && m.actor.filter((a: string) => a && a !== 'Đang cập nhật').length > 0 && (
                <p className="text-slate-500 line-clamp-2">Diễn viên: <span className="text-slate-300">{m.actor.filter((a: string) => a && a !== 'Đang cập nhật').slice(0, 5).join(', ')}</span></p>
              )}
            </div>
          </div>

          {/* Tập phim */}
          {eps.length > 1 && (
            <div className="mt-5">
              <p className="text-white font-bold mb-2.5">Tập phim <span className="text-slate-500 font-medium">({eps.length})</span></p>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-[180px] overflow-y-auto dp-scroll-thin pr-1">
                {eps.map((ep: any) => {
                  const on = resume?.episodeSlug === ep.slug;
                  return (
                    <Link key={ep.slug} to={`/watch/${m.slug}/${ep.slug}?server=${encodeURIComponent(server)}`}
                      className={`h-9 rounded-lg text-[13px] font-semibold flex items-center justify-center truncate px-1 transition-colors ${on ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'}`}>
                      {ep.name.replace(/^tập\s*/i, '')}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
