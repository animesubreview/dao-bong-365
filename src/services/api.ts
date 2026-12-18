import { Movie, APIResponse, MovieDetailResponse, Episode } from '../types';
import { API_BASE } from '../lib/apiBase';

// Domain API chính (KKPhim/phimapi.com) — có thể đổi trong Admin → Cài đặt Website
// nếu domain gốc bị sập, dùng domain mirror khác mà không cần sửa code.
const DEFAULT_API_BASE = 'https://phimapi.com';

function readApiBaseFromSettings(): string {
  try {
    const raw = localStorage.getItem('site_settings');
    if (!raw) return DEFAULT_API_BASE;
    const settings = JSON.parse(raw);
    const custom = (settings.apiBaseUrl || '').trim().replace(/\/+$/, '');
    return custom || DEFAULT_API_BASE;
  } catch { return DEFAULT_API_BASE; }
}

let BASE_URL = readApiBaseFromSettings();
if (typeof window !== 'undefined') {
  const refresh = () => { BASE_URL = readApiBaseFromSettings(); };
  window.addEventListener('site_settings_updated', refresh);
  window.addEventListener('storage', refresh);
}

// Nguồn API chính duy nhất cho danh sách/tìm kiếm/lọc phim: phimapi.com (hoặc domain
// mirror đã cấu hình trong Admin → Cài đặt Website). NguonC được dùng làm nguồn phụ
// (xem bên dưới) cho phần chi tiết phim/tập phim/tìm kiếm gộp — không dùng đoán mò
// endpoint danh sách của NguonC vì chưa xác minh được nó có tồn tại hay không.
// Nguồn dự phòng — dùng khi API chính (phimapi.com hoặc domain đã cấu hình) lỗi/timeout.
// Giả định vsmov.com/api có cùng cấu trúc endpoint với KKPhim/phimapi.com
// (/danh-sach/..., /phim/{slug}, /v1/api/tim-kiem, /v1/api/danh-sach/{type}).
// ⚠️ Chưa xác minh được schema thực tế của vsmov.com/api (không truy cập được để kiểm tra
// — thử fetch endpoint gốc trả về 404, không tìm thấy tài liệu công khai), nên đây chỉ là
// lớp dự phòng "cố gắng thử": nếu response không đúng cấu trúc, hàm gọi sẽ tự coi như rỗng/lỗi
// chứ không crash app. Nếu anh/chị thấy nguồn này không hoạt động đúng, gửi mẫu JSON nó trả
// về để chỉnh lại cho khớp.
const VSMOV_BASE = 'https://vsmov.com/api';

// Nguồn thứ 4: api.xink.pro — GIẢ ĐỊNH cùng chuẩn KKPhim (/danh-sach/..., /phim/{slug}, /v1/api/...).
// ⚠️ Chưa xác minh được schema thật (gốc api.xink.pro trả 404, không có tài liệu công khai, môi trường
// không gọi được endpoint). Mọi hàm đều "thử rồi bỏ": sai cấu trúc/lỗi mạng thì coi như nguồn rỗng,
// KHÔNG làm hỏng nguồn chính. Gửi mẫu JSON thật của nguồn này để chỉnh cho khớp 100%.
const XINK_BASE = 'https://api.xink.pro';

async function apiFetch(path: string): Promise<Response> {
  // Đua song song phimapi.com (BASE_URL), vsmov.com/api và api.xink.pro — cùng chuẩn KKPhim.
  // Ai trả về JSON hợp lệ (status ok, có "items"/"data") trước thì dùng luôn, không cần đợi cái kia.
  // NguonC KHÔNG tham gia đua này vì cấu trúc API hoàn toàn khác (không phải danh sách theo trang
  // cùng path), chỉ dùng riêng làm nguồn ảnh dự phòng ở nơi khác trong file này.
  const tryOne = async (base: string): Promise<Response> => {
    const res = await fetch(`${base}${path}`);
    if (!res.ok) throw new Error(`${base} status ${res.status}`);
    const clone = res.clone();
    const json = await clone.json().catch(() => null);
    const hasData = json && (json.status === true || json.status === 'success') &&
      (json.items?.length > 0 || json.data?.items?.length > 0);
    if (!hasData) throw new Error(`${base} empty`);
    return res;
  };
  try {
    return await Promise.any([tryOne(BASE_URL), tryOne(VSMOV_BASE), tryOne(XINK_BASE)]);
  } catch {
    // Tất cả nguồn đều lỗi/rỗng. Thử gọi thẳng BASE_URL; nếu trình duyệt không kết nối được
    // (mạng chặn/CORS) thì đi vòng qua proxy server /api/kk-proxy; vẫn hỏng thì trả JSON rỗng
    // để trang hiển thị "không có dữ liệu" thay vì ném lỗi "Failed to fetch" làm sập màn hình.
    try { return await fetch(`${BASE_URL}${path}`); } catch { /* thử proxy */ }
    try {
      const r = await fetch(`${API_BASE}/api/kk-proxy?path=${encodeURIComponent(path)}`);
      if (r.ok) return r;
    } catch { /* bỏ qua */ }
    return new Response(JSON.stringify({ status: false, items: [], data: { items: [] } }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    });
  }
}

// Cache ảnh chất lượng cao lấy được từ NguonC theo slug (nếu có), dùng trong getImageUrl.
// Populate cache này ở nơi nào lấy được ảnh đẹp từ NguonC bằng: NguonCImageCache.set(slug, { poster, thumb });
const NguonCImageCache = new Map<string, { poster: string; thumb?: string }>();


// ─── NguonC API ──────────────────────────────────────────────────────────────
const NGUONC_BASE = 'https://phim.nguonc.com/api';

export interface NguonCEpisode {
  name: string;
  slug: string;
  embed: string;
  m3u8?: string;
}

export interface NguonCServer {
  server_name: string;
  items: NguonCEpisode[];
}

export interface NguonCMovieDetail {
  name: string;
  slug: string;
  origin_name?: string;
  thumb_url?: string;
  poster_url?: string;
  year?: number;
  time?: string;
  quality?: string;
  lang?: string;
  type?: string;
  status?: string;
  content?: string;
  episode_current?: string;
  episode_total?: string;
  category?: { id: string; name: string; slug: string }[];
  country?: { id: string; name: string; slug: string }[];
  actor?: string[];
  director?: string[];
  episodes: NguonCServer[];
}

/**
 * Fetch chi tiết phim từ NguonC theo slug.
 * NguonC đôi khi dùng slug khác KKPhim (ví dụ thêm -2, khác dấu gạch).
 * Thử slug gốc trước, nếu không có thì tìm qua search.
 * Trả về null nếu không tìm thấy hoặc lỗi.
 */
export async function getNguonCDetail(slug: string): Promise<NguonCMovieDetail | null> {
  try {
    // Thử slug gốc trước
    const result = await fetchNguonCBySlug(slug);
    if (result) return result;

    // Thử tìm qua search NguonC bằng tên slug (thay - thành space)
    const keyword = slug.replace(/-/g, ' ');
    const searchRes = await fetch(`${NGUONC_BASE}/films/search?keyword=${encodeURIComponent(keyword)}`);
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();

    // NguonC search trả về { items: [...] } hoặc { movies: [...] }
    const searchItems: any[] = searchData?.items || searchData?.movies || searchData?.data?.items || [];
    if (!searchItems.length) return null;

    // Tìm phim có slug gần giống nhất
    const matched = searchItems.find((m: any) => {
      const s: string = m.slug || m.url || '';
      return s === slug || s.startsWith(slug) || slug.startsWith(s);
    }) || searchItems[0];

    if (!matched) return null;
    const matchedSlug = matched.slug || matched.url || '';
    if (!matchedSlug || matchedSlug === slug) return null; // đã thử rồi

    return await fetchNguonCBySlug(matchedSlug);
  } catch {
    return null;
  }
}

async function fetchNguonCBySlug(slug: string): Promise<NguonCMovieDetail | null> {
  try {
    const res = await fetch(`${NGUONC_BASE}/film/${slug}`);
    if (!res.ok) return null;
    const data = await res.json();

    // ── DEBUG: log cấu trúc response để kiểm tra ──────────────────────────
    if (import.meta.env.DEV || (window as any).__NGUONC_DEBUG__) {
      console.log('[NguonC] raw response for', slug, JSON.stringify(data).slice(0, 1000));
    }
    // ──────────────────────────────────────────────────────────────────────

    // NguonC trả về { status, movie: { ... } }
    const movie = data?.movie || data?.data || data;
    if (!movie || typeof movie !== 'object') return null;

    // episodes là array các server, mỗi server có items (các tập)
    const rawEpisodes: any[] = movie?.episodes || data?.episodes || [];

    if (import.meta.env.DEV || (window as any).__NGUONC_DEBUG__) {
      console.log('[NguonC] movie keys:', Object.keys(movie));
      console.log('[NguonC] num servers:', rawEpisodes.length);
      rawEpisodes.forEach((s, i) => {
        console.log(`[NguonC] server[${i}] name="${s.server_name || s.name}" items=${(s.items || s.server_data || []).length}`);
        const firstItem = (s.items || s.server_data || [])[0];
        if (firstItem) console.log(`[NguonC] server[${i}] first item:`, JSON.stringify(firstItem));
      });
    }

    if (!rawEpisodes.length) return null;

    // Kiểm tra xem có phân trang không (total_episodes > số items hiện tại)
    const totalEpisodes: number = movie?.total_episodes || movie?.episode_total || 0;

    // Normalize server list, fetch thêm page nếu cần
    const episodes: NguonCServer[] = await Promise.all(
      rawEpisodes.map(async (s: any) => {
        let items: any[] = s.items || s.server_data || [];

        // Nếu phim series có nhiều tập hơn đã load → fetch thêm các page
        if (totalEpisodes > 0 && items.length > 0 && items.length < totalEpisodes) {
          const perPage = items.length;
          const totalPages = Math.ceil(totalEpisodes / perPage);
          // Fetch tối đa 50 pages (1500 tập) để tránh quá tải
          const maxPages = Math.min(totalPages, 50);
          const pagePromises = [];
          for (let page = 2; page <= maxPages; page++) {
            pagePromises.push(
              fetch(`${NGUONC_BASE}/film/${slug}?page=${page}`)
                .then(r => r.ok ? r.json() : null)
                .catch(() => null)
            );
          }
          const pageResults = await Promise.all(pagePromises);
          for (const pr of pageResults) {
            if (!pr) continue;
            const pm = pr?.movie || pr?.data || pr;
            const pe: any[] = pm?.episodes || pr?.episodes || [];
            // Tìm server tương ứng trong page này
            const matchServer = pe.find((ps: any) =>
              (ps.server_name || ps.name) === (s.server_name || s.name)
            ) || pe[0];
            if (matchServer) {
              const pageItems = matchServer.items || matchServer.server_data || [];
              items = [...items, ...pageItems];
            }
          }
        }

        return {
          server_name: s.server_name || s.name || 'Server',
          items: (() => {
            const seen = new Set<string>();
            const deduped: any[] = [];
            for (const ep of items) {
              const epName = (ep.name || ep.title || '').trim();
              if (!epName || seen.has(epName)) continue;
              seen.add(epName);
              deduped.push({
                name: epName,
                slug: ep.slug || epName,
                embed: ep.embed || ep.link_embed || ep.link || '',
                m3u8: ep.m3u8 || ep.link_m3u8 || '',
              });
            }
            return deduped;
          })(),
        };
      })
    );

    const validEpisodes = episodes.filter(s => s.items.length > 0);
    if (!validEpisodes.length) return null;

    const normalizeImg = (url: string) => {
      if (!url) return '';
      if (url.startsWith('http')) return url;
      return `https://phim.nguonc.com/${url.replace(/^\//, '')}`;
    };

    return {
      name: movie?.name || movie?.title || slug,
      slug: movie?.slug || slug,
      origin_name: movie?.origin_name || movie?.original_name || movie?.originName || '',
      thumb_url: normalizeImg(movie?.thumb_url || movie?.thumbUrl || movie?.poster_url || ''),
      poster_url: normalizeImg(movie?.poster_url || movie?.posterUrl || movie?.thumb_url || ''),
      year: Number(movie?.year) || 0,
      time: movie?.time || movie?.duration || '',
      quality: movie?.quality || 'HD',
      lang: movie?.lang || movie?.sub_docquyen || '',
      type: movie?.type || '',
      status: movie?.status || movie?.episode_current || '',
      content: movie?.content || movie?.description || '',
      episode_current: movie?.episode_current || '',
      episode_total: movie?.episode_total ? String(movie.episode_total) : '',
      category: Array.isArray(movie?.category) ? movie.category : [],
      country: Array.isArray(movie?.country) ? movie.country : [],
      actor: Array.isArray(movie?.actor) ? movie.actor : [],
      director: Array.isArray(movie?.director) ? movie.director : [],
      episodes: validEpisodes,
    };
  } catch {
    return null;
  }
}

/**
 * Chuyển đổi NguonCServer → Episode[] (chuẩn KKPhim).
 * Nếu server có quá nhiều tập (> MAX_PER_GROUP), tự tách thành nhiều server con
 * để danh sách tập không bị quá dài và không bị trùng tên hiển thị.
 */
const MAX_PER_GROUP = 100; // nhóm tối đa 100 tập mỗi server

function nguonCServerToEpisode(server: NguonCServer, serverIndex: number): Episode[] {
  const allItems = server.items;
  const serverBaseName = server.server_name;

  // Tạo slug an toàn cho từng tập
  const makeSlug = (ep: NguonCEpisode, epIdx: number, groupIdx: number) => {
    const rawSlug = ep.slug || ep.name || '';
    const normalized = rawSlug
      .toLowerCase()
      .replace(/tập\s*/gi, 'tap-')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      || `tap-${epIdx + 1}`;
    // prefix đảm bảo tuyệt đối unique: nc-s{serverIdx}-g{groupIdx}-{slug}
    return `nc-s${serverIndex}-g${groupIdx}-${normalized}`;
  };

  // Nếu số tập vừa đủ → 1 server duy nhất
  if (allItems.length <= MAX_PER_GROUP) {
    return [{
      server_name: `NguonC - ${serverBaseName}`,
      server_data: allItems.map((ep, epIdx) => ({
        name: ep.name,
        slug: makeSlug(ep, epIdx, 0),
        filename: ep.name,
        link_embed: ep.embed,
        link_m3u8: ep.m3u8 || '',
      })),
    }];
  }

  // Nhiều tập → tách thành nhóm
  const groups: Episode[] = [];
  let groupIdx = 0;
  for (let i = 0; i < allItems.length; i += MAX_PER_GROUP) {
    const chunk = allItems.slice(i, i + MAX_PER_GROUP);
    const first = chunk[0].name;
    const last = chunk[chunk.length - 1].name;
    groups.push({
      server_name: `NguonC - ${serverBaseName} (${first}-${last})`,
      server_data: chunk.map((ep, epIdx) => ({
        name: ep.name,
        slug: makeSlug(ep, i + epIdx, groupIdx),
        filename: ep.name,
        link_embed: ep.embed,
        link_m3u8: ep.m3u8 || '',
      })),
    });
    groupIdx++;
  }
  return groups;
}

/**
 * Merge episodes từ NguonC vào episodes gốc (KKPhim).
 *
 * Logic:
 *  - Nếu phim gốc đã có episodes hợp lệ (server_data.length > 0)
 *    → chỉ nối thêm các server NguonC vào cuối (không trùng tên server).
 *  - Nếu phim gốc không có episodes
 *    → dùng toàn bộ episodes từ NguonC.
 *
 * @param mainEpisodes   Episodes từ KKPhim (có thể rỗng)
 * @param nguonCDetail   Kết quả fetch từ NguonC (có thể null)
 */
export function mergeNguonCEpisodes(
  mainEpisodes: Episode[],
  nguonCDetail: NguonCMovieDetail | null
): Episode[] {
  if (!nguonCDetail?.episodes?.length) return mainEpisodes;

  // Flat map: mỗi NguonCServer có thể tạo ra 1 hoặc nhiều Episode (nếu tách nhóm)
  const nguonCConverted: Episode[] = nguonCDetail.episodes
    .filter(s => s.items?.length > 0)
    .flatMap((s, idx) => nguonCServerToEpisode(s, idx));

  if (!nguonCConverted.length) return mainEpisodes;

  const hasMain = mainEpisodes.some(s => s.server_data?.length > 0);
  if (hasMain) {
    // Số tập tối đa từ KKPhim
    const mainMaxEps = Math.max(...mainEpisodes.map(s => s.server_data?.length || 0));

    const existingNames = new Set(mainEpisodes.map(s => s.server_name));
    const newServers = nguonCConverted.filter(s => {
      // Bỏ qua nếu tên đã tồn tại
      if (existingNames.has(s.server_name)) return false;
      // Bỏ qua server NguonC "vô dụng":
      // - Chỉ có 1 tập tên "Full" (phim lẻ nhưng KKPhim đã có series đủ tập)
      // - Số tập NguonC ít hơn 10% so với KKPhim (ví dụ 1 tập vs 1173 tập)
      const ncEpCount = s.server_data?.length || 0;
      if (mainMaxEps > 10 && ncEpCount < mainMaxEps * 0.1) return false;
      return true;
    });
    return [...mainEpisodes, ...newServers];
  }

  return nguonCConverted;
}

// ─── Xink API (api.xink.pro) ────────────────────────────────────────────────
export interface XinkMovieDetail {
  name: string;
  slug: string;
  episodes: { server_name: string; server_data: { name: string; slug: string; filename: string; link_embed: string; link_m3u8: string }[] }[];
}

/** Lấy chi tiết + danh sách server của 1 phim từ api.xink.pro. Sai schema/lỗi → null (không ném lỗi). */
export async function getXinkDetail(slug: string): Promise<XinkMovieDetail | null> {
  try {
    const res = await fetch(`${XINK_BASE}/phim/${slug}`);
    if (!res.ok) return null;
    const data = await res.json();
    // Chấp nhận 2 dạng: { movie, episodes } (KKPhim) hoặc { data: { item } } (OPhim v1)
    const movie = data?.movie || data?.data?.item;
    const rawEpisodes: any[] = data?.episodes || data?.data?.item?.episodes || [];
    if (!movie || !rawEpisodes.length) return null;
    const episodes = rawEpisodes
      .map((s: any) => ({
        server_name: s.server_name || 'Server',
        server_data: (s.server_data || [])
          .map((ep: any) => ({
            name: ep.name || ep.filename || '',
            slug: ep.slug || ep.name || '',
            filename: ep.filename || ep.name || '',
            link_embed: ep.link_embed || '',
            link_m3u8: ep.link_m3u8 || '',
          }))
          .filter((ep: any) => ep.name && (ep.link_embed || ep.link_m3u8)),
      }))
      .filter((s: any) => s.server_data.length > 0);
    if (!episodes.length) return null;
    return { name: movie.name || slug, slug: movie.slug || slug, episodes };
  } catch {
    return null;
  }
}

/** Nối các server của Xink vào cuối danh sách (gắn nhãn "Xink - ..."). */
export function mergeXinkEpisodes(mainEpisodes: Episode[], xink: XinkMovieDetail | null): Episode[] {
  if (!xink?.episodes?.length) return mainEpisodes;
  const converted: Episode[] = xink.episodes.map((s, idx) => ({
    server_name: `Xink - ${s.server_name}`,
    server_data: s.server_data.map((ep, epIdx) => ({
      name: ep.name,
      slug: `xk-s${idx}-${ep.slug || ep.name.toLowerCase().replace(/\s+/g, '-') || `tap-${epIdx + 1}`}`,
      filename: ep.filename,
      link_embed: ep.link_embed,
      link_m3u8: ep.link_m3u8,
    })),
  }));
  const existing = new Set(mainEpisodes.map(s => s.server_name));
  return [...mainEpisodes, ...converted.filter(s => !existing.has(s.server_name))];
}

// ─── VSMOV + VODPHIM (cùng chuẩn KKPhim: /phim/{slug} → { movie, episodes }) ─────────────
// ⚠️ Schema của 2 nguồn này chưa xác minh được từ môi trường dev — hàm "thử rồi bỏ": sai schema/lỗi mạng
// thì coi như không có server, KHÔNG ảnh hưởng nguồn chính. Nếu VODPHIM dùng domain/đường dẫn API khác,
// chỉ cần sửa VODPHIM_BASE bên dưới.
const VODPHIM_BASE = 'https://vodphim.com/api';

const EXTRA_SOURCES: { base: string; label: string; prefix: string }[] = [
  { base: VSMOV_BASE, label: 'VSMOV', prefix: 'vs' },
  { base: VODPHIM_BASE, label: 'VODPHIM.COM', prefix: 'vp' },
];

async function fetchKKStyleServers(base: string, slug: string): Promise<Episode[]> {
  try {
    const res = await fetch(`${base}/phim/${slug}`);
    if (!res.ok) return [];
    const data = await res.json();
    const raw: any[] = data?.episodes || data?.data?.item?.episodes || [];
    return raw
      .map((s: any) => ({
        server_name: s.server_name || 'Server',
        server_data: (s.server_data || [])
          .map((ep: any) => ({
            name: ep.name || ep.filename || '',
            slug: ep.slug || ep.name || '',
            filename: ep.filename || ep.name || '',
            link_embed: ep.link_embed || '',
            link_m3u8: ep.link_m3u8 || '',
          }))
          .filter((ep: any) => ep.name && (ep.link_embed || ep.link_m3u8)),
      }))
      .filter((s: any) => s.server_data.length > 0);
  } catch {
    return [];
  }
}

/** Lấy server tập phim từ VSMOV + VODPHIM.COM, gắn nhãn "VSMOV - ..." / "VODPHIM.COM - ...". */
export async function getExtraServers(slug: string): Promise<Episode[]> {
  const results = await Promise.all(EXTRA_SOURCES.map(async src => {
    const servers = await fetchKKStyleServers(src.base, slug);
    return servers.map((s, idx) => ({
      server_name: `${src.label} - ${s.server_name}`,
      server_data: s.server_data.map((ep, epIdx) => ({
        ...ep,
        slug: `${src.prefix}-s${idx}-${ep.slug || ep.name.toLowerCase().replace(/\s+/g, '-') || `tap-${epIdx + 1}`}`,
      })),
    }));
  }));
  return results.flat();
}

/** Nối các server phụ vào cuối danh sách (bỏ server trùng tên). */
export function mergeExtraEpisodes(mainEpisodes: Episode[], extra: Episode[]): Episode[] {
  if (!extra?.length) return mainEpisodes;
  const existing = new Set(mainEpisodes.map(s => s.server_name));
  return [...mainEpisodes, ...extra.filter(s => !existing.has(s.server_name))];
}

/**
 * Gộp server TRÙNG NHAU giữa các nguồn: server đứng sau bị bỏ nếu ≥ 80% link phát của nó
 * đã có trong các server đứng trước (cùng một luồng phim lấy từ nhiều nguồn). Thứ tự được giữ nguyên,
 * nên nguồn chính luôn được ưu tiên giữ lại.
 */
export function dedupeEpisodes(servers: Episode[]): Episode[] {
  const seen = new Set<string>();
  const out: Episode[] = [];
  const norm = (u: string) => (u || '').trim().replace(/^https?:\/\//, '').replace(/[?#].*$/, '').toLowerCase();
  for (const s of servers) {
    const links = (s.server_data || []).map(ep => norm(ep.link_m3u8 || ep.link_embed)).filter(Boolean);
    if (links.length > 0) {
      const dup = links.filter(l => seen.has(l)).length;
      if (dup / links.length >= 0.8) continue; // trùng gần hết → bỏ server này
      links.forEach(l => seen.add(l));
    }
    out.push(s);
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Chuyển NguonCMovieDetail → Movie (dùng khi KKPhim không có phim này).
 */
export function nguonCToMovie(detail: NguonCMovieDetail): import('./../../src/types').Movie {
  return {
    _id: `nc-${detail.slug}`,
    name: detail.name,
    origin_name: detail.origin_name || '',
    slug: detail.slug,
    thumb_url: detail.thumb_url || '',
    poster_url: detail.poster_url || detail.thumb_url || '',
    year: detail.year || 0,
    time: detail.time || '',
    quality: detail.quality || 'HD',
    lang: detail.lang || '',
    type: detail.type || '',
    status: detail.status || detail.episode_current || '',
    content: detail.content || '',
    episode_current: detail.episode_current,
    category: detail.category || [],
    country: detail.country || [],
    actor: detail.actor || [],
    director: detail.director || [],
  } as any;
}

// ─────────────────────────────────────────────────────────────────────────────
const OPHIM_BASE = 'https://ophim1.com';
const OPHIM_IMAGE_BASE = 'https://img.ophim.live/uploads/movies/';

export interface OPhimEpisode {
  name: string;
  slug: string;
  filename: string;
  link_embed: string;
  link_m3u8: string;
}

export interface OPhimServer {
  server_name: string;
  server_data: OPhimEpisode[];
}

export interface OPhimMovieDetail {
  name: string;
  slug: string;
  thumb_url: string;
  poster_url: string;
  year: number;
  content: string;
  type: string;
  status: string;
  episodes: OPhimServer[];
}

/**
 * Fetch chi tiết phim từ OPhim theo slug.
 * Trả về null nếu không tìm thấy hoặc lỗi.
 */
export async function getOPhimDetail(slug: string): Promise<OPhimMovieDetail | null> {
  try {
    // Thử slug gốc trước
    const result = await fetchOPhimBySlug(slug);
    if (result) return result;

    // Thử tìm qua search OPhim
    const keyword = slug.replace(/-/g, ' ');
    const searchRes = await fetch(`${OPHIM_BASE}/tim-kiem?keyword=${encodeURIComponent(keyword)}`);
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();

    const searchItems: any[] = searchData?.items || [];
    if (!searchItems.length) return null;

    // Tìm phim có slug gần giống nhất
    const matched = searchItems.find((m: any) => m.slug === slug) || searchItems[0];
    if (!matched) return null;

    const matchedSlug = matched.slug || '';
    if (!matchedSlug || matchedSlug === slug) return null; // đã thử rồi

    return await fetchOPhimBySlug(matchedSlug);
  } catch {
    return null;
  }
}

async function fetchOPhimBySlug(slug: string): Promise<OPhimMovieDetail | null> {
  try {
    const res = await fetch(`${OPHIM_BASE}/phim/${slug}`);
    if (!res.ok) return null;
    const data = await res.json();

    if (import.meta.env.DEV || (window as any).__OPHIM_DEBUG__) {
      console.log('[OPhim] raw response for', slug, JSON.stringify(data).slice(0, 500));
    }

    // OPhim trả về { status, movie: { ... }, episodes: [...] }
    if (!data?.movie) return null;

    const movie = data.movie;
    const rawEpisodes: any[] = data?.episodes || [];

    if (!rawEpisodes.length) return null;

    const episodes: OPhimServer[] = rawEpisodes
      .map((s: any) => {
        const items: OPhimEpisode[] = (s.server_data || []).map((ep: any) => ({
          name: ep.name || ep.filename || '',
          slug: ep.slug || ep.name || '',
          filename: ep.filename || ep.name || '',
          link_embed: ep.link_embed || '',
          link_m3u8: ep.link_m3u8 || '',
        }));
        return {
          server_name: s.server_name || 'OPhim Server',
          server_data: items.filter(ep => ep.name),
        };
      })
      .filter(s => s.server_data.length > 0);

    if (!episodes.length) return null;

    // Normalize image URLs — OPhim trả về filename relative
    const normalizeImg = (url: string) => {
      if (!url) return '';
      if (url.startsWith('http')) return url;
      return `${OPHIM_IMAGE_BASE}${url}`;
    };

    return {
      name: movie.name || slug,
      slug: movie.slug || slug,
      thumb_url: normalizeImg(movie.thumb_url || ''),
      poster_url: normalizeImg(movie.poster_url || ''),
      year: movie.year || 0,
      content: movie.content || '',
      type: movie.type || '',
      status: movie.status || '',
      episodes,
    };
  } catch {
    return null;
  }
}

/**
 * Merge episodes từ OPhim vào episodes gốc.
 *
 * Logic:
 *  - Nếu phim gốc đã có episodes hợp lệ → chỉ nối thêm các server OPhim vào cuối (không trùng tên).
 *  - Nếu phim gốc không có episodes → dùng toàn bộ episodes từ OPhim.
 */
export function mergeOPhimEpisodes(
  mainEpisodes: Episode[],
  ophimDetail: OPhimMovieDetail | null
): Episode[] {
  if (!ophimDetail?.episodes?.length) return mainEpisodes;

  const ophimConverted: Episode[] = ophimDetail.episodes.map((s, idx) => ({
    server_name: `OPhim - ${s.server_name}`,
    server_data: s.server_data.map((ep, epIdx) => ({
      name: ep.name,
      slug: `op-s${idx}-${ep.slug || ep.name.toLowerCase().replace(/\s+/g, '-') || `tap-${epIdx + 1}`}`,
      filename: ep.filename,
      link_embed: ep.link_embed,
      link_m3u8: ep.link_m3u8,
    })),
  }));

  const hasMain = mainEpisodes.some(s => s.server_data?.length > 0);
  if (hasMain) {
    const mainMaxEps = Math.max(...mainEpisodes.map(s => s.server_data?.length || 0));
    const existingNames = new Set(mainEpisodes.map(s => s.server_name));

    const newServers = ophimConverted.filter(s => {
      if (existingNames.has(s.server_name)) return false;
      // Bỏ qua server OPhim ít tập hơn nhiều so với main
      const opEpCount = s.server_data?.length || 0;
      if (mainMaxEps > 10 && opEpCount < mainMaxEps * 0.1) return false;
      return true;
    });
    return [...mainEpisodes, ...newServers];
  }

  return ophimConverted;
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Chuẩn hoá danh sách phim trả về từ API: dữ liệu null / thiếu trường / sai cấu trúc
 * → vẫn trả { status, items: [], pagination } hợp lệ thay vì làm sập trang.
 */
function toList(data: any, page = 1, limit = 24): APIResponse<Movie> {
  const raw = Array.isArray(data?.items) ? data.items : Array.isArray(data?.data?.items) ? data.data.items : [];
  const items = raw.filter((m: any) => m && typeof m === 'object' && typeof m.slug === 'string' && m.slug);
  const pg = data?.pagination || data?.data?.params?.pagination;
  const pagination = pg && typeof pg === 'object'
    ? { totalItems: Number(pg.totalItems) || items.length, totalItemsPerPage: Number(pg.totalItemsPerPage) || limit, currentPage: Number(pg.currentPage) || page, totalPages: Math.max(1, Number(pg.totalPages) || 1) }
    : { totalItems: items.length, totalItemsPerPage: limit, currentPage: page, totalPages: 1 };
  return { ...(data && typeof data === 'object' && !Array.isArray(data) ? data : {}), status: data?.status !== false && !!data, items, pagination };
}

export const movieApi = {
  getNewUpdates: async (page: number = 1): Promise<APIResponse<Movie>> => {
    const response = await apiFetch(`/danh-sach/phim-moi-cap-nhat?page=${page}`);
    return toList(await response.json().catch(() => null), page);
  },

  /**
   * Top 10 phim cho banner trang chủ — lấy THẲNG từ KKPhim (BASE_URL), không đua với nguồn phụ.
   * KKPhim không có endpoint "xem nhiều nhất", nên lấy phim mới cập nhật gần nhất, ưu tiên phim
   * có ảnh ngang và năm mới, bỏ trùng; thiếu thì bù bằng các phim còn lại. Lỗi → trả mảng rỗng.
   */
  getTop10KK: async (): Promise<Movie[]> => {
    try {
      const res = await fetch(`${BASE_URL}/danh-sach/phim-moi-cap-nhat?page=1`);
      if (!res.ok) return [];
      const data = await res.json();
      const items: Movie[] = (data?.items || data?.data?.items || []).filter((m: Movie) => m?.slug && (m.thumb_url || m.poster_url));
      const minYear = new Date().getFullYear() - 1;
      const fresh = items.filter(m => Number(m.year) >= minYear);
      const rest = items.filter(m => !(Number(m.year) >= minYear));
      return [...fresh, ...rest].slice(0, 10);
    } catch {
      return [];
    }
  },

  /**
   * Lấy "lịch chiếu" theo từng ngày — dựa trên field modified.time (thời gian
   * KKPhim cập nhật phim/tập mới). Gom nhiều trang phim-moi-cap-nhat lại,
   * nhóm theo ngày dương lịch (yyyy-mm-dd) của modified.time.
   * Trả về mảng các ngày (mới nhất trước), mỗi ngày kèm danh sách phim.
   */
  getScheduleByDate: async (maxPages: number = 4): Promise<{ date: string; movies: Movie[] }[]> => {
    const allMovies: Movie[] = [];
    for (let page = 1; page <= maxPages; page++) {
      try {
        const res = await fetch(`${BASE_URL}/danh-sach/phim-moi-cap-nhat?page=${page}`);
        const data = await res.json();
        const items: Movie[] = data?.items || [];
        if (items.length === 0) break;
        allMovies.push(...items);
      } catch {
        break;
      }
    }

    const byDate = new Map<string, Movie[]>();
    for (const movie of allMovies) {
      const iso = movie.modified?.time;
      if (!iso) continue;
      const dateKey = iso.slice(0, 10); // yyyy-mm-dd
      if (!byDate.has(dateKey)) byDate.set(dateKey, []);
      byDate.get(dateKey)!.push(movie);
    }

    return Array.from(byDate.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1)) // ngày mới nhất trước
      .map(([date, movies]) => ({ date, movies }));
  },

  getMovieDetail: async (slug: string): Promise<MovieDetailResponse> => {
    // 1) Nguồn chính: phimapi.com (hoặc domain đã cấu hình)
    try {
      const response = await fetch(`${BASE_URL}/phim/${slug}`);
      const data = await response.json();
      if (response.ok && data && data.status !== false && data.movie) return data;
    } catch { /* rơi xuống nguồn phụ bên dưới */ }

    // 2) Nguồn phụ: vsmov.com/api — giả định cùng schema với phimapi.com (xem ghi chú ở VSMOV_BASE)
    try {
      const response = await fetch(`${VSMOV_BASE}/phim/${slug}`);
      const data = await response.json();
      if (response.ok && data && data.status !== false && data.movie) return data;
    } catch { /* rơi xuống NguonC */ }

    // 2b) Nguồn phụ: api.xink.pro
    try {
      const response = await fetch(`${XINK_BASE}/phim/${slug}`);
      const data = await response.json();
      if (response.ok && data && data.status !== false && data.movie) return data;
    } catch { /* rơi xuống NguonC */ }

    // 3) Nguồn dự phòng cuối: NguonC — schema đã được xác minh hoạt động (dùng converter riêng)
    const nguonC = await getNguonCDetail(slug);
    if (nguonC) {
      const episodes = (nguonC.episodes || []).flatMap((server, idx) => nguonCServerToEpisode(server, idx));
      return { status: true, movie: nguonCToMovie(nguonC), episodes };
    }
    return { status: false, movie: null as any, episodes: [] };
  },

  searchMovies: async (keyword: string, page: number = 1, limit: number = 20): Promise<APIResponse<Movie>> => {
    const response = await apiFetch(`/v1/api/tim-kiem?keyword=${encodeURIComponent(keyword)}&page=${page}&limit=${limit}`);
    return toList(await response.json().catch(() => null), page, limit);
  },

  getMoviesByType: async (type: string, page: number = 1, limit: number = 20): Promise<APIResponse<Movie>> => {
    const response = await apiFetch(`/v1/api/danh-sach/${type}?page=${page}&limit=${limit}`);
    return toList(await response.json().catch(() => null), page, limit);
  },

  // Filter phim nâng cao - thể loại, quốc gia, năm, sắp xếp
  filterMovies: async (params: {
    type?: string;
    category?: string;
    country?: string;
    year?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<APIResponse<Movie>> => {
    const { type = 'phim-bo', category = '', country = '', year = '', sort = 'modified.time', page = 1, limit = 24 } = params;
    let path = `/v1/api/danh-sach/${type}?page=${page}&limit=${limit}&sort_field=${sort}`;
    if (category) path += `&category=${category}`;
    if (country) path += `&country=${country}`;
    if (year) path += `&year=${year}`;
    const response = await apiFetch(path);
    return toList(await response.json().catch(() => null), page, limit);
  },

  /**
   * Khám phá / Lọc phim nâng cao (trang /loc-phim). Chọn endpoint phù hợp nhất của KKPhim:
   *  có loại phim → /v1/api/danh-sach/{loai} · chỉ thể loại → /v1/api/the-loai/{slug}
   *  chỉ quốc gia → /v1/api/quoc-gia/{slug} · chỉ năm → /v1/api/nam/{year} · không lọc → phim-moi-cap-nhat
   */
  discover: async (params: {
    type?: string; category?: string; country?: string; year?: string;
    lang?: string; sortField?: string; sortType?: 'asc' | 'desc'; page?: number; limit?: number;
  }): Promise<APIResponse<Movie>> => {
    const { type = '', category = '', country = '', year = '', lang = '', sortField = 'modified.time', sortType = 'desc', page = 1, limit = 24 } = params;
    const q = new URLSearchParams({ page: String(page), limit: String(limit), sort_field: sortField, sort_type: sortType });
    let base: string;
    if (type) { base = `/v1/api/danh-sach/${type}`; if (category) q.set('category', category); if (country) q.set('country', country); if (year) q.set('year', year); }
    else if (category) { base = `/v1/api/the-loai/${category}`; if (country) q.set('country', country); if (year) q.set('year', year); }
    else if (country) { base = `/v1/api/quoc-gia/${country}`; if (year) q.set('year', year); }
    else if (year) { base = `/v1/api/nam/${year}`; }
    else if (lang) { base = `/v1/api/danh-sach/${lang === 'thuyet-minh' ? 'phim-thuyet-minh' : lang === 'long-tieng' ? 'phim-long-tieng' : 'phim-vietsub'}`; }
    else { try { return await movieApi.getNewUpdates(page); } catch { base = `/v1/api/danh-sach/phim-bo`; } }
    if (lang) q.set('sort_lang', lang);
    const empty = { status: true, items: [] as Movie[], pagination: { totalItems: 0, totalItemsPerPage: limit, currentPage: page, totalPages: 1 } };
    try {
      const response = await apiFetch(`${base}?${q.toString()}`);
      return toList(await response.json().catch(() => null), page, limit);
    } catch { return empty; }
  },

  getImageUrl: (path: any) => {
    if (!path) return '';

    // Chuẩn hóa kiểu dữ liệu đầu vào nếu không phải string
    if (typeof path !== 'string') {
      try {
        if (Array.isArray(path) && path.length > 0) {
          path = path[0];
        } else if (typeof path === 'object') {
          path = path.url || path.link || String(path);
        } else {
          path = String(path);
        }
      } catch (e) {
        return '';
      }
    }

    if (typeof path !== 'string' || !path) return '';

    // Trả về trực tiếp nếu là link đầy đủ
    if (path.startsWith('http')) return path;
    if (path.startsWith('//')) return `https:${path}`;

    // Kiểm tra xem đường dẫn/slug này có sẵn ảnh đẹp từ Nguồn C trong bộ đệm không
    const cachedImages = NguonCImageCache.get(path);
    if (cachedImages) return cachedImages.poster;

    // Chuẩn hóa path về dạng "uploads/movies/..."
    const cleanPath = path.replace(/^\/+/, '').replace(/.*uploads\/movies\//, 'uploads/movies/');

    // Chỉ dùng img.ophim.live khi path thực sự ghi rõ nguồn OPhim
    if (path.includes('ophim')) {
      return `https://img.ophim.live/${cleanPath}`;
    }

    // Mặc định: KKPhim/phimapi dùng đúng domain ảnh img.phimapi.com
    return `https://img.phimapi.com/${cleanPath}`;
  },

  // Lấy ảnh chất lượng cao (poster/backdrop) trực tiếp từ TMDB qua endpoint
  // GET https://phimapi.com/v1/api/phim/{slug}/images
  // Trả về URL đầy đủ đã ghép base size + file_path, sẵn sàng dùng trong <img src>
  getMovieImagesV1: async (slug: string): Promise<{ posters: string[]; backdrops: string[] }> => {
    try {
      const res = await fetch(`https://phimapi.com/v1/api/phim/${slug}/images`);
      const json = await res.json();
      const data = json?.data;
      if (!data) return { posters: [], backdrops: [] };

      const posterBase: string = data.image_sizes?.poster?.w500 || 'https://image.tmdb.org/t/p/w500';
      const backdropBase: string = data.image_sizes?.backdrop?.w1280 || 'https://image.tmdb.org/t/p/w1280';

      const images: Array<{ type: string; file_path: string }> = data.images || [];
      const posters = images
        .filter((img) => img.type === 'poster' && img.file_path)
        .map((img) => `${posterBase}${img.file_path}`);
      const backdrops = images
        .filter((img) => img.type === 'backdrop' && img.file_path)
        .map((img) => `${backdropBase}${img.file_path}`);

      return { posters, backdrops };
    } catch (err) {
      console.error('getMovieImagesV1 error:', err);
      return { posters: [], backdrops: [] };
    }
  },

  // Normalize lang field — KKPhim sometimes returns garbage strings
  cleanLang: (lang: string): string => {
    if (!lang) return '';
    const l = lang.toLowerCase().trim();
    const hasSub = l.includes('vietsub') || l.includes('phụ đề') || l.includes('sub');
    const hasDub = l.includes('lồng tiếng') || l.includes('long tieng');
    const hasNarr = l.includes('thuyết minh') || l.includes('thuyet minh');
    // Có từ 2 loại tiếng trở lên (vd: "Vietsub + Thuyết Minh") → Song Ngữ
    if ([hasSub, hasDub, hasNarr].filter(Boolean).length >= 2) return 'Song Ngữ';
    if (hasSub) return 'Vietsub';
    if (hasDub) return 'Lồng Tiếng';
    if (hasNarr) return 'Thuyết Minh';
    // Return empty if garbage (too long or not a known lang)
    const known = ['vietsub','lồng tiếng','thuyết minh','nguyên bản','engsub','raw','full'];
    if (known.some(v => l.includes(v))) return lang;
    if (lang.length > 15) return '';
    return lang;
  },

  /**
   * Tìm kiếm phim trên NguonC API.
   * Trả về mảng Movie (đã normalize sang cùng interface với KKPhim).
   * Kết quả được đánh dấu _id bắt đầu bằng "nc-" để phân biệt nguồn.
   */
  searchNguonC: async (keyword: string): Promise<Movie[]> => {
    try {
      const res = await fetch(`${NGUONC_BASE}/films/search?keyword=${encodeURIComponent(keyword)}`);
      if (!res.ok) return [];
      const data = await res.json();
      const items: any[] = data?.items || data?.movies || data?.data?.items || [];
      if (!items.length) return [];

      return items.map((m: any): Movie => {
        // NguonC image: nếu thumb_url có http dùng trực tiếp, không thì prepend base
        const img = (url: string) => {
          if (!url) return '';
          if (url.startsWith('http')) return url;
          return `https://phim.nguonc.com/${url.replace(/^\//, '')}`;
        };
        const slugVal: string = m.slug || m.url || '';
        return {
          _id: `nc-${slugVal || m.name}`,
          name: m.name || '',
          origin_name: m.original_name || m.originName || m.origin_name || '',
          slug: slugVal,
          thumb_url: img(m.thumb_url || m.thumbUrl || m.poster_url || m.image || ''),
          poster_url: img(m.poster_url || m.posterUrl || m.thumb_url || m.image || ''),
          year: m.year || 0,
          time: m.time || m.episode_total || '',
          quality: m.quality || 'HD',
          lang: m.lang || m.sub_docquyen || '',
          type: m.type || m.category_name || '',
          status: m.status || m.episode_current || '',
          content: m.content || m.description || '',
          category: Array.isArray(m.category) ? m.category : [],
          country: Array.isArray(m.country) ? m.country : [],
        };
      });
    } catch {
      return [];
    }
  },

  /**
   * Tìm kiếm phim kết hợp: song song KKPhim + NguonC.
   * Các phim trùng slug (NguonC trùng với KKPhim) sẽ bị loại bỏ khỏi NguonC.
   * NguonC items được nối vào sau kết quả KKPhim.
   */
  searchMoviesCombined: async (keyword: string, page: number = 1, limit: number = 20): Promise<{
    items: Movie[];
    pagination: APIResponse<Movie>['pagination'];
    nguoncCount: number;
  }> => {
    const [kkRes, ncItems] = await Promise.allSettled([
      (async () => {
        const response = await fetch(`${BASE_URL}/v1/api/tim-kiem?keyword=${encodeURIComponent(keyword)}&page=${page}&limit=${limit}`);
        return toList(await response.json().catch(() => null), page, limit);
      })(),
      movieApi.searchNguonC(keyword),
    ]);

    const kkData = kkRes.status === 'fulfilled' ? kkRes.value : { items: [] as Movie[], pagination: null };
    const nguonCRaw: Movie[] = ncItems.status === 'fulfilled' ? ncItems.value : [];

    const kkSlugs = new Set((kkData.items || []).map((m: Movie) => m.slug));
    // Lọc NguonC: chỉ giữ phim chưa có trong KKPhim
    const nguonCFiltered = nguonCRaw.filter(m => m.slug && !kkSlugs.has(m.slug));

    const combined = [...(kkData.items || []), ...nguonCFiltered];

    return {
      items: combined,
      pagination: kkData.pagination || {
        totalItems: combined.length,
        totalItemsPerPage: limit,
        currentPage: page,
        totalPages: 1,
      },
      nguoncCount: nguonCFiltered.length,
    };
  },

  cleanServerName: (name: string) => {
    // NguonC servers đã được prefix "NguonC - " từ trước → giữ nguyên, chỉ làm đẹp
    if (name.startsWith('NguonC - ')) {
      const sub = name.slice('NguonC - '.length).trim();
      const subClean = sub.replace(/#Hà Nội\s*/gi, '').replace(/#Sài Gòn\s*/gi, '').replace(/#/g, '').trim();
      return `NguonC | ${subClean.toUpperCase() || 'SERVER'}`;
    }

    // OPhim servers đã được prefix "OPhim - " từ trước → giữ nguyên, chỉ làm đẹp
    if (name.startsWith('OPhim - ')) {
      const sub = name.slice('OPhim - '.length).trim();
      const subClean = sub.replace(/#/g, '').trim();
      return `OPhim | ${subClean.toUpperCase() || 'SERVER'}`;
    }

    // KKPhim servers — xóa prefix thừa rồi gắn nhãn KKPhim
    let cleaned = name.replace(/#Hà Nội\s*/gi, '')
                      .replace(/#Sài Gòn\s*/gi, '')
                      .replace(/#/g, '')
                      .trim();

    if (cleaned.toLowerCase().includes('vietsub')) return 'KKPhim | VIETSUB';
    if (cleaned.toLowerCase().includes('thuyết minh') || cleaned.toLowerCase().includes('lồng tiếng')) return 'KKPhim | THUYẾT MINH';

    return `KKPhim | ${cleaned.toUpperCase() || 'SERVER'}`;
  }
};
