import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, Facebook, Instagram, Youtube, MapPin, Phone } from 'lucide-react';
import { subscribeSiteSettings } from '../lib/siteSettings';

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

  const col = 'text-[12px] font-black tracking-[.12em] uppercase text-slate-500 mb-3.5';
  const lnk = 'text-[14px] text-slate-400 hover:text-[var(--primary-light)] transition-colors';
  const chip = 'text-[12px] font-semibold text-slate-400 hover:text-white bg-white/[0.04] hover:bg-[rgba(var(--accent-rgb),.15)] border border-[var(--v2-ring)] hover:border-[rgba(var(--accent-rgb),.45)] px-2.5 py-1 rounded-full transition-colors';

  return (
    <footer className="relative mt-16 border-t border-[var(--v2-ring)] overflow-hidden">
      {/* vệt sáng màu nhấn */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[300px] rounded-full opacity-25 blur-3xl" style={{ background: 'radial-gradient(closest-side, rgba(var(--accent-rgb),.6), transparent)' }} />
      <div className="relative v2-container pt-12 pb-28 md:pb-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_.8fr_1.5fr_1fr]">
          {/* Thương hiệu */}
          <div className="flex flex-col items-start gap-4">
            <img src="/assets/logo-daophim.png" alt={siteName} className="h-11 w-auto object-contain" />
            <p className="text-slate-400 text-[14px] leading-relaxed max-w-sm">
              Trang xem phim online chất lượng cao miễn phí — Vietsub, thuyết minh, lồng tiếng Full HD. Cập nhật phim mới mỗi ngày.
            </p>
            {socials.length > 0 && (
              <div className="flex items-center gap-2.5">
                {socials.map(s => (
                  <a key={s.label} href={s.url} target="_blank" rel="noopener" aria-label={s.label}
                    className="w-10 h-10 rounded-full bg-white/[0.05] border border-[var(--v2-ring)] flex items-center justify-center text-slate-300 hover:text-[var(--on-primary)] hover:bg-[var(--primary)] hover:border-transparent transition-all hover:-translate-y-0.5">
                    <s.icon size={17} />
                  </a>
                ))}
              </div>
            )}
            <div className="bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-full inline-flex items-center gap-2 shadow-lg shadow-red-900/30">
              🇻🇳 Hoàng Sa &amp; Trường Sa là của Việt Nam!
            </div>
          </div>

          {/* Khám phá */}
          <div>
            <h3 className={col}>Khám phá</h3>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-y-2.5 gap-x-4">
              <Link to="/" className={lnk}>Trang chủ</Link>
              <Link to="/type/phim-bo" className={lnk}>Phim bộ</Link>
              <Link to="/type/phim-le" className={lnk}>Phim lẻ</Link>
              <Link to="/type/hoat-hinh" className={lnk}>Hoạt hình</Link>
              <Link to="/type/phim-chieu-rap" className={lnk}>Chiếu rạp</Link>
              <Link to="/loc-phim" className={lnk}>Lọc phim</Link>
              <Link to="/lich-chieu" className={lnk}>Lịch chiếu</Link>
              <Link to="/thu-vien" className={lnk}>Thư viện của tôi</Link>
            </div>
          </div>

          {/* Thể loại + quốc gia */}
          <div>
            <h3 className={col}>Thể loại</h3>
            <div className="flex flex-wrap gap-1.5">
              {FOOTER_CATEGORIES.map(c => <Link key={c.value} to={`/the-loai/${c.value}`} className={chip}>{c.label}</Link>)}
            </div>
            <h3 className={col + ' mt-6'}>Quốc gia</h3>
            <div className="flex flex-wrap gap-1.5">
              {FOOTER_COUNTRIES.map(c => <Link key={c.value} to={`/quoc-gia/${c.value}`} className={chip}>{c.label}</Link>)}
            </div>
          </div>

          {/* Hỗ trợ & liên hệ */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-8 lg:gap-6 content-start">
            <div>
              <h3 className={col}>Hỗ trợ</h3>
              <div className="flex flex-col gap-2.5">
                <Link to="/info/faq" className={lnk}>Câu hỏi thường gặp</Link>
                <Link to="/info/privacy" className={lnk}>Chính sách bảo mật</Link>
                <Link to="/info/terms" className={lnk}>Điều khoản sử dụng</Link>
                <a href={`mailto:${adsEmail}`} className={lnk}>Liên hệ quảng cáo</a>
              </div>
            </div>
            <div>
              <h3 className={col}>Liên hệ</h3>
              <div className="flex flex-col gap-2.5 text-[13.5px] text-slate-400">
                <span className="flex items-center gap-2"><MapPin size={14} className="text-[var(--primary-light)] shrink-0" /> Việt Nam</span>
                {hotline && (
                  <a href={`tel:${hotline}`} className="flex items-center gap-2 hover:text-[var(--primary-light)] transition-colors">
                    <Phone size={14} className="text-[var(--primary-light)] shrink-0" /> {hotline}
                  </a>
                )}
                <a href={`mailto:${contactEmail}`} className="flex items-center gap-2 hover:text-[var(--primary-light)] transition-colors break-all">
                  <Mail size={14} className="text-[var(--primary-light)] shrink-0" /> {contactEmail}
                </a>
                {adsTelegram && (
                  <a href={`https://t.me/${adsTelegram}`} target="_blank" rel="noopener" className="flex items-center gap-2 text-sky-400 hover:text-sky-300 font-semibold transition-colors">
                    <Send size={14} className="shrink-0" /> @{adsTelegram} <span className="text-slate-500 font-normal">(quảng cáo)</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--v2-ring)] flex flex-col md:flex-row items-center justify-between gap-3 text-[12.5px] text-slate-500">
          <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          <p className="text-slate-500 text-[11.5px] text-center leading-relaxed">Đối tác Hi88 QQ88 PATRICK - BOOK SITE- Cỏ Mực - THÁNG 10</p>
          <div className="flex items-center gap-4">
            <Link to="/info/privacy" className="hover:text-slate-200 transition-colors">Privacy</Link>
            <Link to="/info/terms" className="hover:text-slate-200 transition-colors">Terms</Link>
            <Link to="/site-map" className="hover:text-slate-200 transition-colors">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
