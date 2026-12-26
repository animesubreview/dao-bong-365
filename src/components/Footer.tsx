import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, Facebook, Instagram, Youtube, Phone, MapPin } from 'lucide-react';
import { subscribeSiteSettings } from '../lib/siteSettings';
import { useXmas } from './v2/Xmas';
import { useNySeason, NyLogo } from './v2/NewYear';
import { openNyEvent } from '../lib/newYearEvent';

function useSiteSettings() {
  const [s, setS] = useState<Record<string, any>>({});
  useEffect(() => {
    const unsub = subscribeSiteSettings(setS);
    return unsub;
  }, []);
  return s;
}

/* ─── Danh sách thể loại / quốc gia — dùng chung slug với MovieList.tsx (?category=, ?country=) ── */
const FOOTER_CATEGORIES = [
  { label: 'Hành Động', value: 'hanh-dong' }, { label: 'Tình Cảm', value: 'tinh-cam' },
  { label: 'Hài Hước', value: 'hai-huoc' }, { label: 'Cổ Trang', value: 'co-trang' },
  { label: 'Tâm Lý', value: 'tam-ly' }, { label: 'Hình Sự', value: 'hinh-su' },
  { label: 'Kinh Dị', value: 'kinh-di' }, { label: 'Viễn Tưởng', value: 'vien-tuong' },
  { label: 'Phiêu Lưu', value: 'phieu-luu' }, { label: 'Hoạt Hình', value: 'hoat-hinh' },
  { label: 'Thần Thoại', value: 'than-thoai' }, { label: 'Chiến Tranh', value: 'chien-tranh' },
  { label: 'Thể Thao', value: 'the-thao' }, { label: 'Khoa Học', value: 'khoa-hoc' },
  { label: 'Âm Nhạc', value: 'am-nhac' }, { label: 'Kinh Điển', value: 'kinh-dien' },
  { label: 'Gia Đình', value: 'gia-dinh' }, { label: 'Bí Ẩn', value: 'bi-an' },
  { label: 'Học Đường', value: 'hoc-duong' }, { label: 'Tài Liệu', value: 'tai-lieu' },
];
const FOOTER_COUNTRIES = [
  { label: 'Hàn Quốc', value: 'han-quoc' }, { label: 'Trung Quốc', value: 'trung-quoc' },
  { label: 'Âu Mỹ', value: 'au-my' }, { label: 'Nhật Bản', value: 'nhat-ban' },
  { label: 'Thái Lan', value: 'thai-lan' }, { label: 'Việt Nam', value: 'viet-nam' },
  { label: 'Đài Loan', value: 'dai-loan' }, { label: 'Hồng Kông', value: 'hong-kong' },
  { label: 'Ấn Độ', value: 'an-do' }, { label: 'Anh', value: 'anh' },
  { label: 'Pháp', value: 'phap' }, { label: 'Đức', value: 'duc' },
  { label: 'Canada', value: 'canada' }, { label: 'Indonesia', value: 'indonesia' },
];

export default function Footer() {
  const settings = useSiteSettings();
  const siteName = settings.siteName || 'ĐẢO PHIM';
  // Dòng đối tác cuối footer — Admin chỉnh trong Cài đặt. Chưa từng lưu → chữ mặc định; lưu rỗng → ẩn.
  const partnerText = String(settings.footerPartnerText ?? 'Đối tác Hi88 QQ88 PATRICK - BOOK SITE- Cỏ Mực - THÁNG 10').trim();
  const partnerLink = /^https?:\/\//i.test(String(settings.footerPartnerLink || '').trim()) ? String(settings.footerPartnerLink).trim() : '';
  const adsEmail  = settings.adsEmail  || 'adsdaophim@gmail.com';
  const adsTelegram = settings.adsTelegram || '';
  const hotline = settings.phone || '';
  const contactEmail = settings.email || adsEmail;
  const facebookUrl = settings.facebookUrl || '';
  const instagramUrl = settings.instagramUrl || '';
  const youtubeUrl = settings.youtubeUrl || '';

  const socials = [
    { url: facebookUrl, icon: Facebook, label: 'Facebook' },
    { url: instagramUrl, icon: Instagram, label: 'Instagram' },
    { url: youtubeUrl, icon: Youtube, label: 'Youtube' },
    { url: adsTelegram ? `https://t.me/${adsTelegram}` : '', icon: Send, label: 'Telegram' },
  ].filter(s => s.url);


  const { season: xmas } = useXmas();
  const { season: ny } = useNySeason();
  const head = 'text-[16px] font-bold text-white mb-4';
  const lnk = 'text-[14px] text-slate-400 hover:text-white transition-colors';
  const tag = 'text-[12px] text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] px-2.5 py-1 rounded-md transition-colors';
  const ico = 'w-9 h-9 rounded-xl bg-[rgba(var(--accent-rgb),.12)] text-[var(--primary-light)] flex items-center justify-center shrink-0';

  return (
    <footer className={`dp-footer relative mt-16 border-t border-[var(--v2-ring)] bg-black/20 ${xmas ? 'is-xmas' : ''} ${ny ? 'is-ny' : ''}`}>
      <div className="relative v2-container pt-12 pb-28 md:pb-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          {/* Thương hiệu */}
          <div className="flex flex-col items-start gap-4">
            {ny ? (
              <NyLogo src="/assets/logo-daophim.png" alt={siteName} className="h-12" big />
            ) : xmas ? (
              <picture>
                <source srcSet="/assets/logo-daophim-noel.webp" type="image/webp" />
                <img src="/assets/logo-daophim-noel.png" alt={siteName} width={788} height={220} loading="lazy" decoding="async" className="h-14 w-auto object-contain" />
              </picture>
            ) : (
              <img src="/assets/logo-daophim.png" alt={siteName} className="h-12 w-auto object-contain" />
            )}
            <p className="text-slate-400 text-[14.5px] leading-relaxed max-w-sm">
              Trải nghiệm điện ảnh đỉnh cao ngay tại nhà. Hàng ngàn bộ phim bom tấn, phim bộ và show truyền hình hấp dẫn đang chờ bạn khám phá.
            </p>
            {ny && (
              <button type="button" onClick={openNyEvent} className="ny-greet">
                <span aria-hidden>🎆</span> Đảo Phim chúc bạn năm mới 2027 an khang, thịnh vượng, xem phim thả ga! <span aria-hidden>🥂</span>
              </button>
            )}
            {xmas && (
              <Link to="/chu-de/giang-sinh" className="xmas-greet">
                <span aria-hidden>🎄</span> Đảo Phim chúc bạn Giáng Sinh an lành &amp; năm mới thật vui! <span aria-hidden>🎅</span>
              </Link>
            )}
            <div className="flex items-center gap-2.5">
              {(socials.length ? socials : [{ url: `mailto:${contactEmail}`, icon: Mail, label: 'Email' }]).map(s => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener" aria-label={s.label}
                  className="w-10 h-10 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-300 hover:text-[var(--on-primary)] hover:bg-[var(--primary)] hover:border-transparent transition-all hover:-translate-y-0.5">
                  <s.icon size={17} />
                </a>
              ))}
            </div>
            <span className="bg-red-600/90 text-white text-[12px] font-semibold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">⭐ Hoàng Sa &amp; Trường Sa là của Việt Nam!</span>
          </div>

          {/* Khám phá */}
          <div>
            <h3 className={head}>Khám phá</h3>
            <div className="flex flex-col gap-3">
              <Link to="/type/phim-le" className={lnk}>Phim lẻ mới nhất</Link>
              <Link to="/type/phim-bo" className={lnk}>Phim bộ mới nhất</Link>
              <Link to="/type/phim-chieu-rap" className={lnk}>Phim chiếu rạp</Link>
              <Link to="/type/song-ngu" className={lnk}>Phim song ngữ</Link>
              <Link to="/dien-vien" className={lnk}>Diễn viên nổi bật</Link>
              <Link to="/chu-de" className={lnk}>Các chủ đề</Link>
              <Link to="/quoc-gia/han-quoc" className={lnk}>Phim Hàn Quốc</Link>
              <Link to="/quoc-gia/trung-quoc" className={lnk}>Phim Trung Quốc</Link>
              <Link to="/quoc-gia/au-my" className={lnk}>Phim Âu Mỹ</Link>
            </div>
          </div>

          {/* Hỗ trợ */}
          <div>
            <h3 className={head}>Hỗ trợ</h3>
            <div className="flex flex-col gap-3">
              <Link to="/info/faq" className={lnk}>Giới thiệu {siteName}</Link>
              <Link to="/info/faq" className={lnk}>Câu hỏi thường gặp</Link>
              <Link to="/info/privacy" className={lnk}>Chính sách bảo mật</Link>
              <Link to="/info/terms" className={lnk}>Điều khoản sử dụng</Link>
              <a href={`mailto:${adsEmail}`} className={lnk}>Liên hệ quảng cáo</a>
              <Link to="/site-map" className={lnk}>Sơ đồ trang</Link>
            </div>
          </div>

          {/* Liên hệ */}
          <div>
            <h3 className={head}>Liên hệ</h3>
            <div className="flex flex-col gap-3 text-[14px] text-slate-300">
              <span className="flex items-center gap-3"><span className={ico}><MapPin size={16} /></span> Việt Nam</span>
              {hotline && <a href={`tel:${hotline}`} className="flex items-center gap-3 hover:text-white"><span className={ico}><Phone size={16} /></span> {hotline}</a>}
              <a href={`mailto:${contactEmail}`} className="flex items-center gap-3 hover:text-white break-all"><span className={ico}><Mail size={16} /></span> {contactEmail}</a>
              {adsTelegram && <a href={`https://t.me/${adsTelegram}`} target="_blank" rel="noopener" className="flex items-center gap-3 hover:text-white"><span className={ico}><Send size={16} /></span> t.me/{adsTelegram}</a>}
            </div>
          </div>
        </div>

        {/* Giới thiệu SEO + thẻ từ khoá */}
        <div className="mt-10 pt-8 border-t border-[var(--v2-ring)]">
          <h2 className="text-[15px] font-bold text-white">{siteName} — Xem Phim Online Vietsub, Thuyết Minh Full HD</h2>
          <p className="text-[13px] text-slate-500 leading-relaxed mt-2 max-w-5xl">
            Chào mừng bạn đến với <b className="text-slate-300">{siteName}</b> — nền tảng xem phim online miễn phí dành cho khán giả Việt với kho phim liên tục cập nhật mỗi ngày:
            phim chiếu rạp mới nhất, phim bộ Hàn Quốc, Trung Quốc, Âu Mỹ, anime… cùng nhiều lựa chọn Vietsub, Thuyết Minh, Lồng Tiếng và phụ đề song ngữ chất lượng Full HD.
          </p>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {[...FOOTER_CATEGORIES.slice(0, 10).map(c => ({ to: `/the-loai/${c.value}`, l: c.label })), ...FOOTER_COUNTRIES.slice(0, 8).map(c => ({ to: `/quoc-gia/${c.value}`, l: 'Phim ' + c.label }))]
              .map(t => <Link key={t.to} to={t.to} className={tag}>{t.l}</Link>)}
          </div>
        </div>

        <div className="mt-8 flex flex-col md:flex-row items-center justify-between gap-3 text-[12.5px] text-slate-500">
          <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          {partnerText && (partnerLink
            ? <a href={partnerLink} target="_blank" rel="noopener noreferrer sponsored" className="text-slate-500 hover:text-slate-300 text-[11.5px] text-center leading-relaxed transition-colors">{partnerText}</a>
            : <p className="text-slate-500 text-[11.5px] text-center leading-relaxed">{partnerText}</p>)}
        </div>
      </div>
    </footer>
  );
}
