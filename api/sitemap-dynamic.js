/**
 * Netlify Function: /sitemap-movies.xml
 * ─────────────────────────────────────────────────────────────────
 * - Fetch song song tất cả loại phim (nhiều page hơn) → tránh timeout
 * - Thêm <image:image> cho mỗi phim → Google Image Search index ảnh
 * - Dùng /phim/ (đúng route của app)
 * - Cache 12h phía CDN
 */

const BASE_SITE = 'https://daophim.online';
const API_BASE  = 'https://phimapi.com';

async function fetchPage(type, page) {
  try {
    const res = await fetch(
      `${API_BASE}/v1/api/danh-sach/${type}?page=${page}&limit=64`,
      { signal: AbortSignal.timeout(5000) }
    );
    const data = await res.json();
    return data?.data?.items || [];
  } catch { return []; }
}

async function getAllMovies() {
  const types = ['phim-bo', 'phim-le', 'hoat-hinh', 'phim-chieu-rap'];
  // 8 page × 64 limit × 4 type = ~2048 phim tối đa, đủ cho Netlify 10s timeout
  const pages = [1, 2, 3, 4, 5, 6, 7, 8];

  const tasks = types.flatMap(type =>
    pages.map(page => fetchPage(type, page))
  );

  const results = await Promise.all(tasks);

  // Deduplicate theo slug, giữ info ảnh
  const slugMap = new Map();
  results.flat().forEach(m => {
    if (m?.slug && !slugMap.has(m.slug)) {
      slugMap.set(m.slug, {
        slug: m.slug,
        thumb: m.thumb_url || '',
        name: m.name || '',
        modified: m.modified?.time || m.modified || '',
      });
    }
  });

  return [...slugMap.values()];
}

// ── Phim đăng thủ công (nội dung độc quyền của Đảo Phim) — lấy từ Supabase, chỉ vài cột nhẹ ──
const SUPABASE_URL = (typeof process !== 'undefined' && (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL))
  || 'https://doogsouthxqbovguakhg.supabase.co';
const SUPABASE_ANON = (typeof process !== 'undefined' && (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY))
  || 'sb_publishable__Q4jdqlyBvkVqBoyiW9rOw_hknQu-7Z';

async function getManualMovies() {
  try {
    const cols = 'doc_id,name:data->>name,poster:data->>posterUrl,banner:data->>bannerImageUrl,created:data->>createdAt';
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/firestore_docs?collection_path=eq.manual_movies&select=${cols}&limit=2000`,
      { headers: { apikey: SUPABASE_ANON }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows.filter(r => r && r.doc_id && r.name) : [];
  } catch { return []; }
}

function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildImageUrl(raw) {
  if (!raw) return '';
  if (raw.startsWith('http')) return raw;
  return `https://img.phimapi.com/${raw}`;
}

async function netlifyHandlerFn() {
  try {
    const [movies, manual] = await Promise.all([getAllMovies(), getManualMovies()]);
    const today  = new Date().toISOString().split('T')[0];

    // ── Trang tĩnh ─────────────────────────────────────────────────
    const staticUrls = [
      `<url><loc>${BASE_SITE}/</loc><changefreq>daily</changefreq><priority>1.0</priority><lastmod>${today}</lastmod></url>`,
      `<url><loc>${BASE_SITE}/type/phim-bo</loc><changefreq>daily</changefreq><priority>0.9</priority><lastmod>${today}</lastmod></url>`,
      `<url><loc>${BASE_SITE}/type/phim-le</loc><changefreq>daily</changefreq><priority>0.9</priority><lastmod>${today}</lastmod></url>`,
      `<url><loc>${BASE_SITE}/type/hoat-hinh</loc><changefreq>daily</changefreq><priority>0.9</priority><lastmod>${today}</lastmod></url>`,
      `<url><loc>${BASE_SITE}/type/phim-chieu-rap</loc><changefreq>daily</changefreq><priority>0.9</priority><lastmod>${today}</lastmod></url>`,
      `<url><loc>${BASE_SITE}/search</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
      `<url><loc>${BASE_SITE}/truyen-tranh</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    ];

    // ── Phim thủ công: /manual/:id (ưu tiên cao vì là nội dung riêng của web) ──
    const manualUrls = manual.map(m => {
      const loc = escapeXml(`${BASE_SITE}/manual/${m.doc_id}`);
      const created = Number(m.created);
      const lastmod = created > 0 && !isNaN(new Date(created)) ? new Date(created).toISOString().split('T')[0] : today;
      const img = m.banner || m.poster || '';
      const imgTag = /^https?:\/\//.test(img)
        ? `\n    <image:image><image:loc>${escapeXml(img)}</image:loc><image:title>${escapeXml(m.name)}</image:title></image:image>`
        : '';
      return `  <url>\n    <loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority>${imgTag}\n  </url>`;
    });

    // ── Trang phim (có ảnh để Google hiện rich snippet) ────────────
    const movieUrls = movies.map(m => {
      const loc      = escapeXml(`${BASE_SITE}/phim/${m.slug}`);
      const imgUrl   = buildImageUrl(m.thumb);
      const imgTitle = escapeXml(m.name);
      // lastmod: dùng ngày sửa nếu có, không thì dùng today
      let lastmod = today;
      if (m.modified) {
        const d = new Date(m.modified);
        if (!isNaN(d)) lastmod = d.toISOString().split('T')[0];
      }

      const imgTag = imgUrl
        ? `\n    <image:image><image:loc>${escapeXml(imgUrl)}</image:loc><image:title>${imgTitle}</image:title></image:image>`
        : '';

      return `  <url>\n    <loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${imgTag}\n  </url>`;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

${staticUrls.map(u => `  ${u}`).join('\n')}

${manualUrls.join('\n')}

${movieUrls.join('\n')}
</urlset>`;

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        // Cache 12h ở CDN, stale-while-revalidate thêm 1h
        'Cache-Control': 'public, max-age=43200, stale-while-revalidate=3600',
        'X-Movie-Count': String(movies.length + manual.length),
      },
      body: xml,
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'text/plain' },
      body: `Sitemap error: ${err.message}`,
    };
  }
};

import { wrapNetlifyHandler } from './_compat.js';
export default wrapNetlifyHandler(netlifyHandlerFn);
