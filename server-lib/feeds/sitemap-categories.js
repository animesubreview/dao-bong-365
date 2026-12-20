/**
 * Netlify Function: /sitemap-categories.xml
 * ─────────────────────────────────────────────────────────────────
 * Sinh URL các trang THỂ LOẠI (/the-loai/:slug), QUỐC GIA (/quoc-gia/:slug) và loại phim (/type/:type)
 */

const BASE_SITE = 'https://daophim.online';

const TYPES = ['phim-bo', 'phim-le', 'hoat-hinh', 'phim-chieu-rap', 'tv-shows'];

const CATEGORIES = [
  'hanh-dong', 'tinh-cam', 'hai-huoc', 'co-trang', 'tam-ly', 'hinh-su', 'chien-tranh', 'the-thao',
  'vo-thuat', 'vien-tuong', 'phieu-luu', 'khoa-hoc', 'kinh-di', 'am-nhac', 'than-thoai', 'tai-lieu',
  'gia-dinh', 'chinh-kich', 'bi-an', 'hoc-duong', 'kinh-dien', 'lich-su', 'mien-tay', 'tre-em',
];

const COUNTRIES = [
  'han-quoc', 'trung-quoc', 'au-my', 'nhat-ban', 'thai-lan', 'viet-nam', 'dai-loan', 'hong-kong',
  'an-do', 'anh', 'phap', 'canada', 'duc', 'tay-ban-nha', 'tho-nhi-ky', 'nga', 'uc', 'philippines',
  'indonesia', 'malaysia', 'brazil', 'y', 'mexico', 'quoc-gia-khac',
];

function urlTag(loc, priority = '0.7', changefreq = 'daily') {
  return `  <url><loc>${loc}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

async function netlifyHandlerFn() {
  const urls = [];

  // Chỉ dùng URL CHUẨN (canonical) của app: /the-loai/:slug và /quoc-gia/:slug.
  // (Link lọc kiểu /type/phim-bo + tham số bị canonical về /type/phim-bo → Google bỏ qua, nên không đưa vào nữa.)
  for (const type of TYPES) urls.push(urlTag(`${BASE_SITE}/type/${type}`, '0.9'));
  for (const cat of CATEGORIES) urls.push(urlTag(`${BASE_SITE}/the-loai/${cat}`, '0.8'));
  for (const country of COUNTRIES) urls.push(urlTag(`${BASE_SITE}/quoc-gia/${country}`, '0.8'));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
    },
    body: xml,
  };
};

import { wrapNetlifyHandler } from '../../api/_compat.js';
export default wrapNetlifyHandler(netlifyHandlerFn);
