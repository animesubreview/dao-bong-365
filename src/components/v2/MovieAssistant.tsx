/* ════════════════════════════════════════════════════════════════════
   Trợ lý tìm phim (nút tròn nổi bên phải) — kiểu nút "AI" của auraflix.
   Không gọi mô hình AI: đọc câu người dùng → nhận ra thể loại / quốc gia /
   năm / loại phim / ngôn ngữ → lọc phim trên nguồn KKPhim; không nhận ra gì
   thì tìm theo tên. Chạy hoàn toàn trên trình duyệt.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, X, Send, Dices, Loader2 } from 'lucide-react';
import type { Movie } from '../../types';
import { movieApi } from '../../services/api';
import { GENRE_LIST, COUNTRY_LIST } from '../../lib/taxonomy';
import { cdn, dec, vImg, detailPath } from './kit';

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
const HIDE = ['/watch', '/watch-room', '/watch-manual', '/tin-nhan', '/daophim', '/shorts', '/chat'];

const EXTRA_GENRE: [RegExp, string][] = [
  [/\b(ngon tinh|lang man|yeu)\b/, 'tinh-cam'], [/\b(hai|vui|cuoi)\b/, 'hai-huoc'], [/\b(ma|rung ron|so)\b/, 'kinh-di'],
  [/\b(trinh tham|pha an|canh sat)\b/, 'hinh-su'], [/\b(tien hiep|cung dau|kiem hiep)\b/, 'co-trang'], [/\b(sieu anh hung|vu tru)\b/, 'vien-tuong'],
  [/\b(hoc duong|thanh xuan)\b/, 'hoc-duong'], [/\b(chua lanh|cam dong)\b/, 'tam-ly'],
];
const EXTRA_COUNTRY: [RegExp, string][] = [
  [/\b(han|kdrama|k-drama|korea)\b/, 'han-quoc'], [/\b(trung|hoa ngu|cdrama)\b/, 'trung-quoc'], [/\b(my|au my|hollywood|us)\b/, 'au-my'],
  [/\b(nhat|japan)\b/, 'nhat-ban'], [/\b(thai)\b/, 'thai-lan'], [/\b(viet)\b/, 'viet-nam'], [/\b(hong kong|tvb|hk)\b/, 'hong-kong'],
  [/\b(dai loan)\b/, 'dai-loan'], [/\b(an do|bollywood)\b/, 'an-do'],
];

type Plan = { type?: string; category?: string; country?: string; year?: string; lang?: string; q?: string; label: string };
function understand(text: string): Plan {
  const t = ' ' + fold(text).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const has = (w: string) => t.includes(' ' + fold(w) + ' ');
  let category = GENRE_LIST.find(g => has(g.label))?.value;
  if (!category) category = EXTRA_GENRE.find(([re]) => re.test(t))?.[1];
  let country = COUNTRY_LIST.find(c => !['quoc-gia-khac', 'anh', 'y'].includes(c.value) && has(c.label))?.value;
  if (!country) country = EXTRA_COUNTRY.find(([re]) => re.test(t))?.[1];
  const year = t.match(/\b(19[5-9]\d|20[0-4]\d)\b/)?.[1];
  let type: string | undefined;
  if (/\b(anime|hoat hinh)\b/.test(t)) type = 'hoat-hinh';
  else if (/\b(phim bo|nhieu tap|series|drama)\b/.test(t)) type = 'phim-bo';
  else if (/\b(phim le|1 tap|mot tap|movie)\b/.test(t)) type = 'phim-le';
  else if (/\b(chieu rap|bom tan|rap)\b/.test(t)) type = 'phim-chieu-rap';
  else if (/\b(tv show|gameshow|game show|thuc te)\b/.test(t)) type = 'tv-shows';
  let lang: string | undefined;
  if (/\b(long tieng)\b/.test(t)) lang = 'long-tieng'; else if (/\b(thuyet minh)\b/.test(t)) lang = 'thuyet-minh';
  if (type === 'hoat-hinh' && !country && /\banime\b/.test(t)) country = 'nhat-ban';
  if (lang && !type) type = lang === 'long-tieng' ? 'phim-long-tieng' : 'phim-thuyet-minh';
  const parts = [
    type && ({ 'hoat-hinh': 'hoạt hình', 'phim-bo': 'phim bộ', 'phim-le': 'phim lẻ', 'phim-chieu-rap': 'phim chiếu rạp', 'tv-shows': 'TV Shows', 'phim-long-tieng': 'phim lồng tiếng', 'phim-thuyet-minh': 'phim thuyết minh' } as any)[type],
    category && GENRE_LIST.find(g => g.value === category)?.label.toLowerCase(),
    country && COUNTRY_LIST.find(c => c.value === country)?.label,
    year && `năm ${year}`,
  ].filter(Boolean);
  if (!parts.length) {
    const q = text.replace(/^(tìm|tim|cho (mình|minh|tôi|toi) xem|phim)\s+/i, '').trim();
    return { q, label: `phim có tên “${q}”` };
  }
  return { type, category, country, year, label: parts.join(' · ') };
}

type Msg = { me?: boolean; text: string; movies?: Movie[]; loading?: boolean };
const SUGGEST = ['Phim Hàn tình cảm hay', 'Anime mới', 'Phim kinh dị Thái Lan', 'Phim hành động 2024', 'Cổ trang Trung Quốc', 'Phim lồng tiếng'];

export default function MovieAssistant() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([{ text: 'Chào bạn 👋 Mình là trợ lý tìm phim của Đảo Phim. Hãy nói thể loại, quốc gia, năm… mình sẽ lọc phim giúp bạn!' }]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [msgs, open]);
  useEffect(() => { setOpen(false); }, [pathname]);
  if (HIDE.some(h => pathname.startsWith(h))) return null;

  const ask = async (q: string, random = false) => {
    if (!q.trim() && !random) return;
    setText('');
    const plan = random ? null : understand(q);
    setMsgs(m => [...m, { me: true, text: random ? 'Gợi ý ngẫu nhiên cho mình' : q }, { text: '', loading: true }]);
    let items: Movie[] = [];
    try {
      if (random) {
        const pg = 1 + Math.floor(Math.random() * 8);
        items = (await movieApi.getNewUpdates(pg)).items || [];
        items = items.sort(() => Math.random() - 0.5);
      } else if (plan!.q) {
        items = (await movieApi.searchMovies(plan!.q, 1, 12)).items || [];
      } else {
        const { label, q: _q, ...f } = plan!;
        items = (await movieApi.discover({ ...f, page: 1, limit: 12 })).items || [];
      }
    } catch { items = []; }
    const reply: Msg = items.length
      ? { text: random ? 'Thử mấy phim này xem sao nhé 🎲' : `Đây là ${plan!.label} mình tìm được:`, movies: items.slice(0, 6) }
      : { text: random ? 'Chưa lấy được phim, thử lại nhé.' : `Mình chưa tìm thấy ${plan!.label}. Bạn thử nói khác đi, ví dụ “phim Hàn tình cảm 2024”.` };
    setMsgs(m => [...m.slice(0, -1), reply]);
  };

  return (
    <>
      <button onClick={() => setOpen(o => !o)} className={`af-ai-fab ${open ? 'is-open' : ''}`} aria-label="Trợ lý tìm phim" title="Trợ lý tìm phim">
        {open ? <X size={20} /> : <Sparkles size={20} />}
        {!open && <span className="af-ai-badge">Trợ lý</span>}
      </button>
      {open && (
        <div className="af-ai-panel dp-pop" role="dialog" aria-label="Trợ lý tìm phim">
          <div className="af-ai-head">
            <span className="af-ai-ava"><Sparkles size={16} /></span>
            <div className="min-w-0 flex-1"><b className="block text-white text-[14px]">Trợ lý tìm phim</b><span className="text-[11.5px] text-slate-400">Lọc theo thể loại · quốc gia · năm</span></div>
            <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-full hover:bg-white/10 grid place-items-center text-slate-300" aria-label="Đóng"><X size={17} /></button>
          </div>
          <div ref={box} className="af-ai-body">
            {msgs.map((m, i) => (
              <div key={i} className={`af-ai-msg ${m.me ? 'is-me' : ''}`}>
                {m.loading ? <span className="inline-flex items-center gap-2 text-slate-400"><Loader2 size={14} className="animate-spin" /> Đang tìm…</span> : <p>{m.text}</p>}
                {m.movies && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {m.movies.map(mv => (
                      <Link key={mv.slug} to={detailPath(mv)} className="group block">
                        <span className="relative block rounded-lg overflow-hidden bg-slate-800" style={{ aspectRatio: '2/3' }}>
                          <img src={cdn(vImg(mv))} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        </span>
                        <span className="block text-[11px] font-semibold text-slate-200 mt-1 line-clamp-2 leading-tight">{dec(mv.name)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {msgs.length <= 1 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {SUGGEST.map(s => <button key={s} onClick={() => ask(s)} className="af-fchip !text-[12px] !py-1">{s}</button>)}
              </div>
            )}
          </div>
          <form onSubmit={e => { e.preventDefault(); ask(text); }} className="af-ai-form">
            <button type="button" onClick={() => ask('', true)} className="af-ai-ico" aria-label="Gợi ý ngẫu nhiên" title="Gợi ý ngẫu nhiên"><Dices size={18} /></button>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="VD: phim Hàn tình cảm 2024…" maxLength={120} />
            <button className="af-ai-send" aria-label="Gửi" disabled={!text.trim()}><Send size={16} /></button>
          </form>
        </div>
      )}
    </>
  );
}
