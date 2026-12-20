// Sitemap phim chia nhỏ cho Cloudflare Worker.
// Mỗi file chỉ đọc 2 trang API (128 phim) → tốn vài ms CPU, không vượt giới hạn gói Workers miễn phí (10ms/lượt).
//   /sitemap-movies.xml                 → phim thủ công (độc quyền) + ~100 phim vừa cập nhật
//   /sitemap-movies-<loại>-<số>.xml      → kho phim theo loại, mỗi file 2 trang × 64 phim
// Danh sách file được scripts/gen-sitemap.mjs ghi vào public/sitemap-index.xml.

export const SITE = 'https://daophim.online';
const API = 'https://phimapi.com';
const PAGES_PER_FILE = 2;
const LIMIT = 64;

/** loại phim → số file (mỗi file 2 × 64 = 128 phim) → tổng ~5.000 phim */
export const MOVIE_CHUNKS = { 'phim-bo': 15, 'phim-le': 15, 'hoat-hinh': 7, 'tv-shows': 3 };

export const MOVIE_SITEMAP_PATHS = Object.entries(MOVIE_CHUNKS)
  .flatMap(([type, n]) => Array.from({ length: n }, (_, i) => `/sitemap-movies-${type}-${i + 1}.xml`));

const SUPABASE_URL = 'https://doogsouthxqbovguakhg.supabase.co';
const SUPABASE_ANON = 'sb_publishable__Q4jdqlyBvkVqBoyiW9rOw_hknQu-7Z';

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const img = raw => !raw ? '' : /^https?:\/\//.test(raw) ? raw : `https://img.phimapi.com/${String(raw).replace(/^\/+/, '')}`;
const day = v => { const d = new Date(v); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };

async function getJson(url, init) {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

function urlTag(loc, { lastmod, priority = '0.8', image, title } = {}) {
  return `  <url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>${priority}</priority>` +
    (image ? `<image:image><image:loc>${esc(image)}</image:loc><image:title>${esc(title)}</image:title></image:image>` : '') + `</url>`;
}

function wrap(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

const movieTags = (items, priority) => items.filter(m => m && m.slug).map(m => urlTag(`${SITE}/phim/${m.slug}`, {
  lastmod: day(m.modified?.time || m.modified), priority, image: img(m.thumb_url || m.poster_url), title: m.name,
}));

/** /sitemap-movies.xml: phim thủ công + phim vừa cập nhật */
async function buildMain() {
  const cols = 'doc_id,name:data->>name,poster:data->>posterUrl,banner:data->>bannerImageUrl,created:data->>createdAt';
  const [manual, ...latest] = await Promise.all([
    getJson(`${SUPABASE_URL}/rest/v1/firestore_docs?collection_path=eq.manual_movies&select=${cols}&limit=2000`, { headers: { apikey: SUPABASE_ANON } }),
    ...[1, 2, 3, 4].map(p => getJson(`${API}/danh-sach/phim-moi-cap-nhat?page=${p}`)),
  ]);
  const manualTags = (Array.isArray(manual) ? manual : []).filter(m => m && m.doc_id && m.name).map(m => {
    const image = [m.banner, m.poster].find(u => /^https?:\/\//.test(u || '')) || '';
    return urlTag(`${SITE}/manual/${m.doc_id}`, { lastmod: Number(m.created) > 0 ? day(Number(m.created)) : '', priority: '0.9', image, title: m.name });
  });
  const seen = new Set();
  const fresh = latest.flatMap(d => d?.items || []).filter(m => m?.slug && !seen.has(m.slug) && seen.add(m.slug));
  return { body: wrap([...manualTags, ...movieTags(fresh, '0.9')]), count: manualTags.length + fresh.length };
}

/** /sitemap-movies-<loại>-<số>.xml */
async function buildChunk(type, n) {
  const first = (n - 1) * PAGES_PER_FILE + 1;
  const pages = await Promise.all(Array.from({ length: PAGES_PER_FILE }, (_, i) =>
    getJson(`${API}/v1/api/danh-sach/${type}?page=${first + i}&limit=${LIMIT}&sort_field=modified.time`)));
  if (pages.every(p => !p)) return null; // API lỗi hết → báo lỗi tạm thời, không trả sitemap rỗng
  const seen = new Set();
  const items = pages.flatMap(d => d?.data?.items || []).filter(m => m?.slug && !seen.has(m.slug) && seen.add(m.slug));
  return { body: wrap(movieTags(items, '0.8')), count: items.length };
}

/** Trả {body,count} nếu path là sitemap phim, undefined nếu không phải, null nếu tạm lỗi */
export async function buildMovieSitemap(pathname) {
  if (pathname === '/sitemap-movies.xml' || pathname === '/sitemap-images.xml') return buildMain();
  const m = pathname.match(/^\/sitemap-movies-([a-z-]+)-(\d+)\.xml$/);
  if (!m || !MOVIE_CHUNKS[m[1]]) return undefined;
  const n = Number(m[2]);
  if (n < 1 || n > MOVIE_CHUNKS[m[1]]) return undefined;
  return buildChunk(m[1], n);
}
