// Sinh public/sitemap.xml (trang tĩnh + thể loại + quốc gia + chủ đề + trọn bộ + diễn viên)
// từ chính dữ liệu của app (src/lib/taxonomy.ts, src/lib/afData.ts) → sitemap luôn khớp menu/route.
// Tự chạy trước mỗi lần build (npm "prebuild"); chạy tay: node scripts/gen-sitemap.mjs
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://daophim.online';

async function load(file) {
  const dir = mkdtempSync(join(tmpdir(), 'dp-sitemap-'));
  const out = join(dir, 'm.mjs');
  await build({ entryPoints: [join(ROOT, file)], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
  try { return await import(pathToFileURL(out).href); } finally { rmSync(dir, { recursive: true, force: true }); }
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const { MOVIE_SITEMAP_PATHS } = await import(pathToFileURL(join(ROOT, 'worker/movieSitemaps.js')).href);
const tax = await load('src/lib/taxonomy.ts');
const af = await load('src/lib/afData.ts');
const today = new Date().toISOString().slice(0, 10);

/** [đường dẫn, độ ưu tiên, tần suất] */
const pages = [
  ['/', '1.0', 'daily'],
  ...tax.TYPES.map(t => [`/type/${t.value}`, '0.9', 'daily']),
  ['/type/phim-chieu-rap', '0.9', 'daily'],
  ['/loc-phim', '0.7', 'daily'],
  ['/lich-chieu', '0.7', 'daily'],
  ['/chu-de', '0.8', 'weekly'],
  ['/tron-bo', '0.8', 'weekly'],
  ['/dien-vien', '0.7', 'weekly'],
  // '/truyen-tranh' tạm bỏ: nguồn truyện ngừng, trang đang noindex (thêm lại khi có nguồn mới)
  ['/tv-truc-tuyen', '0.6', 'weekly'],
  ['/xem-chung', '0.5', 'monthly'],
  ['/app-tv', '0.5', 'monthly'],
  ['/site-map', '0.4', 'weekly'],
  ['/info/faq', '0.3', 'monthly'],
  ...tax.GENRE_LIST.map(g => [`/the-loai/${g.value}`, '0.8', 'daily']),
  ...tax.COUNTRY_LIST.map(c => [`/quoc-gia/${c.value}`, '0.8', 'daily']),
  ...af.TOPIC_DEFS.map(t => [`/chu-de/${t.slug}`, '0.7', 'daily']),
  ...af.COLLECTIONS.map(c => [`/tron-bo/${c.slug}`, '0.7', 'weekly']),
  ...af.ACTORS.map(a => [`/dien-vien/${a.slug}`, '0.6', 'weekly']),
];

const seen = new Set();
const urls = pages.filter(([p]) => !seen.has(p) && seen.add(p)).map(([p, pr, cf]) =>
  `  <url><loc>${esc(SITE + p)}</loc><lastmod>${today}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`);

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Tự sinh bởi scripts/gen-sitemap.mjs — đừng sửa tay, sửa dữ liệu trong src/lib rồi build lại -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
writeFileSync(join(ROOT, 'public/sitemap.xml'), xml);
console.log(`[sitemap] public/sitemap.xml: ${urls.length} URL`);

// Chỉ mục sitemap: nộp DUY NHẤT file này trong Google Search Console
const maps = ['/sitemap.xml', '/sitemap-categories.xml', '/sitemap-movies.xml', ...MOVIE_SITEMAP_PATHS];
const index = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Tự sinh bởi scripts/gen-sitemap.mjs. Sitemap phim do Cloudflare Worker tạo (worker/movieSitemaps.js) -->
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${maps.map(m => `  <sitemap><loc>${SITE}${m}</loc><lastmod>${today}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`;
writeFileSync(join(ROOT, 'public/sitemap-index.xml'), index);
console.log(`[sitemap] public/sitemap-index.xml: ${maps.length} sitemap`);
