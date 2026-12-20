// Cloudflare Worker: chỉ chạy cho các đường dẫn SEO (xem run_worker_first trong wrangler.jsonc).
// Các file tĩnh (js/css/ảnh) và trang thường đi thẳng tới ASSETS, không tốn quota Worker.
//
// Worker TỰ dựng sitemap động / RSS / trang xem trước cho bot — không còn phụ thuộc server API riêng
// (trước đây gọi sang api.daophim.online; tên miền đó chết là sitemap lỗi 1016 → Google "Không thể tìm nạp").
import { handler as sitemapCategories } from '../netlify/functions/sitemap-categories.js';
import { handler as rssFeed } from '../netlify/functions/rss.js';
import { buildMovieSitemap } from './movieSitemaps.js';
import seoPrerender from '../api/seo-prerender.js';

const BOTS = /googlebot|bingbot|yandexbot|duckduckbot|slurp|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|applebot|sogou|exabot|ia_archiver|msnbot|ahrefsbot|semrushbot|dotbot|seznambot|zalo|facebot|discordbot|slackbot|viber|skypeuripreview|pinterest|redditbot|embedly|kakaotalk|vkshare/i;

const FEEDS = {
  '/sitemap-categories.xml': { fn: sitemapCategories, ttl: 86400 },
  '/rss.xml': { fn: rssFeed, ttl: 1800 },
};

/** Sitemap phim (chia nhỏ) → dạng {statusCode, headers, body} giống các feed khác */
function movieFeed(pathname) {
  return {
    ttl: 43200,
    fn: async () => {
      const r = await buildMovieSitemap(pathname);
      if (r === undefined) return { statusCode: 404 };
      return r ? { statusCode: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8' }, body: r.body } : { statusCode: 503 };
    },
  };
}
const isMovieSitemap = p => p === '/sitemap-movies.xml' || p === '/sitemap-images.xml' || /^\/sitemap-movies-[a-z-]+-\d+\.xml$/.test(p);

/** Dựng feed (sitemap/RSS) và lưu cache Cloudflare để không phải gọi API phim mỗi lần bot ghé */
async function serveFeed(request, ctx, feed) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + new URL(request.url).pathname, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;

  let out;
  try { out = await feed.fn(); } catch (e) { out = { statusCode: 500, body: 'Feed error' }; }
  const ok = out && out.statusCode === 200 && out.body;
  const notFound = !ok && out && out.statusCode === 404;
  const res = new Response(ok ? out.body : notFound ? 'Not found' : 'Tạm thời không tạo được sitemap, thử lại sau.', {
    status: ok ? 200 : notFound ? 404 : 503,
    headers: {
      'content-type': ok ? ((out.headers && out.headers['Content-Type']) || 'application/xml; charset=utf-8') : 'text/plain; charset=utf-8',
      'cache-control': ok ? `public, max-age=${feed.ttl}` : 'no-store',
      ...(ok || notFound ? {} : { 'retry-after': '600' }),
    },
  });
  if (ok) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // /movie/:slug -> /phim/:slug (301)
    const mv = url.pathname.match(/^\/movie\/([^/]+)\/?$/);
    if (mv) return Response.redirect(`${url.origin}/phim/${mv[1]}${url.search}`, 301);

    // Sitemap / RSS
    const feed = FEEDS[url.pathname] || (isMovieSitemap(url.pathname) ? movieFeed(url.pathname) : null);
    if (feed) return serveFeed(request, ctx, feed);

    // Bot / thẻ xem trước link: dựng HTML có meta + JSON-LD; lỗi gì thì trả trang SPA bình thường
    const ua = request.headers.get('user-agent') || '';
    if (request.method === 'GET' && BOTS.test(ua)) {
      try {
        const r = await seoPrerender(request, () => env.ASSETS.fetch(request));
        if (r && r.ok) return r;
      } catch { /* rơi xuống trang tĩnh */ }
    }

    // Người dùng thường: trang SPA
    return env.ASSETS.fetch(request);
  },
};
