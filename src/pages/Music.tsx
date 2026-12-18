/* ════════════════════════════════════════════════════════════════════
   Music (/music) — bố cục kiểu auraflix: bảng xếp hạng, tuyển tập, đài
   phát theo nghệ sĩ, nghệ sĩ phổ biến, nhạc phim (OST) của phim đang hot.
   Đảo Phim không có kho nhạc riêng → mọi bài/nhạc mở trên YouTube.
   ════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useState } from 'react';
import { Search, Music2, Radio, ExternalLink, Disc3, Clapperboard } from 'lucide-react';
import type { Movie } from '../types';
import { movieApi } from '../services/api';
import { cdn, dec, hImg, vImg } from '../components/v2/kit';
import { useSEO } from '../hooks/useSEO';

const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const CHARTS = [
  { t: 'Top Bài Hát', s: 'Toàn Cầu', q: 'top global songs this week', bg: 'linear-gradient(135deg,#7c3aed,#db2777)' },
  { t: 'Top Bài Hát', s: 'Việt Nam', q: 'top bài hát việt nam tuần này', bg: 'linear-gradient(135deg,#2563eb,#38bdf8)' },
  { t: 'Top 50', s: 'GLOBAL', q: 'top 50 global', bg: 'linear-gradient(135deg,#0d9488,#14b8a6)' },
  { t: 'Top 50', s: 'VIỆT NAM', q: 'top 50 việt nam', bg: 'linear-gradient(135deg,#ea580c,#ef4444)' },
  { t: 'Top 50', s: 'HÀN QUỐC', q: 'top 50 kpop', bg: 'linear-gradient(135deg,#db2777,#f43f5e)' },
  { t: 'Top 50', s: 'THÁI LAN', q: 'top 50 thailand songs', bg: 'linear-gradient(135deg,#f59e0b,#f97316)' },
  { t: 'Top 50', s: 'US-UK', q: 'top 50 us uk songs', bg: 'linear-gradient(135deg,#0284c7,#6366f1)' },
];
const MIXES = [
  { t: 'Tuyển tập V-Pop Ballad', d: 'Ballad Việt da diết', c: '#8b5cf6' },
  { t: 'Tuyển tập K-Pop Hits', d: 'BLACKPINK, BTS, NewJeans, TWICE…', c: '#06b6d4' },
  { t: 'Tuyển tập Rap Việt', d: 'Hip-hop, rap Việt cực cháy', c: '#a3e635' },
  { t: 'Tuyển tập Chill Lo-fi', d: 'Nhạc nhẹ để học và làm việc', c: '#f97316' },
  { t: 'Tuyển tập US-UK Hits', d: 'Nhạc Âu Mỹ thịnh hành', c: '#ec4899' },
  { t: 'Tuyển tập EDM & Remix', d: 'Sôi động, bùng nổ', c: '#22c55e' },
  { t: 'Tuyển tập Nhạc Phim Hàn', d: 'OST K-Drama kinh điển', c: '#3b82f6' },
  { t: 'Tuyển tập Nhạc Phim Hoa Ngữ', d: 'OST phim cổ trang, ngôn tình', c: '#eab308' },
];
const ARTISTS = ['Sơn Tùng M-TP', 'BLACKPINK', 'Jung Kook', 'HIEUTHUHAI', 'MCK', 'Vũ.', 'Taylor Swift', 'Hoàng Thùy Linh', 'BTS', 'Đen Vâu', 'IU', 'Mỹ Tâm', 'The Weeknd', 'Tăng Duy Tân'];
const RADIOS = [
  { n: 'LISA', with: 'BLACKPINK, JENNIE, ROSÉ', c: '#facc15' },
  { n: 'SƠN TÙNG M-TP', with: 'Soobin, JustaTee, Binz', c: '#c084fc' },
  { n: 'HIEUTHUHAI', with: 'HURRYKNG, MANBO, Negav', c: '#34d399' },
  { n: 'JUNGKOOK', with: 'BTS, Charlie Puth, Stray Kids', c: '#60a5fa' },
  { n: 'MỸ TÂM', with: 'Hà Anh Tuấn, Đông Nhi', c: '#fb7185' },
  { n: 'TAYLOR SWIFT', with: 'Olivia Rodrigo, Sabrina Carpenter', c: '#f59e0b' },
];
const HUE = [260, 200, 330, 150, 20, 280, 180, 0];

export default function Music() {
  useSEO({ title: 'Music - Nhạc & nhạc phim', description: 'Bảng xếp hạng, tuyển tập, nghệ sĩ và nhạc phim (OST) của các phim đang hot.', url: '/music' });
  const [q, setQ] = useState('');
  const [hot, setHot] = useState<Movie[]>([]);
  useEffect(() => { movieApi.getTop10KK().then(l => setHot((l || []).slice(0, 10))).catch(() => {}); }, []);
  const open = (s: string) => window.open(yt(s), '_blank', 'noopener');
  return (
    <div className="af-page af-music">
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-7">
        <form onSubmit={e => { e.preventDefault(); if (q.trim()) open(q.trim()); }} className="af-input flex-1 !h-12">
          <Search size={17} className="text-slate-500 shrink-0" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm kiếm bài hát, MV, ca sĩ…" />
          <button className="text-[12.5px] font-bold text-[var(--primary-light)] shrink-0">Tìm trên YouTube</button>
        </form>
        <span className="text-[12px] text-slate-500 inline-flex items-center gap-1.5"><ExternalLink size={13} /> Nhạc phát trên YouTube (mở tab mới)</span>
      </div>

      <h2 className="af-h mb-3">Bảng xếp hạng <span className="dp-accent">nổi bật</span></h2>
      <div className="af-mrow">
        {CHARTS.map(c => (
          <button key={c.s} onClick={() => open(c.q)} className="af-mcard">
            <span className="af-chart" style={{ background: c.bg }}>
              <Music2 size={16} className="absolute left-2.5 top-2.5 opacity-80" />
              <b>{c.t}</b><i>{c.s}</i>
            </span>
            <span className="block text-[12.5px] text-slate-400 mt-2 line-clamp-2 text-left">Cập nhật hằng tuần những bản nhạc {c.s.toLowerCase()} được nghe nhiều nhất.</span>
          </button>
        ))}
      </div>

      {hot.length > 0 && (<>
        <h2 className="af-h mt-9 mb-3">Nhạc phim <span className="dp-accent">đang hot</span></h2>
        <div className="af-mrow">
          {hot.map(m => (
            <button key={m.slug} onClick={() => open(`${dec(m.origin_name || m.name)} OST`)} className="af-mcard text-left">
              <span className="af-ost">
                <img src={cdn(hImg(m) || vImg(m))} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                <span className="af-ost-disc"><Disc3 size={30} /></span>
                <span className="af-ost-tag"><Clapperboard size={11} /> OST</span>
              </span>
              <span className="block font-bold text-white text-[13.5px] mt-2 line-clamp-1">{dec(m.name)}</span>
              <span className="block text-[12px] text-slate-500 line-clamp-1">{dec(m.origin_name)}</span>
            </button>
          ))}
        </div>
      </>)}

      <h2 className="af-h mt-9 mb-3">Tuyển tập <span className="dp-accent">hàng đầu</span></h2>
      <div className="af-mrow">
        {MIXES.map(x => (
          <button key={x.t} onClick={() => open(x.t.replace('Tuyển tập ', '') + ' playlist')} className="af-mcard text-left">
            <span className="af-vinyl"><span className="af-vinyl-dot" style={{ background: x.c }} /><span className="af-vinyl-tag" style={{ background: x.c }}>{x.t}</span></span>
            <span className="block text-[12.5px] text-slate-400 mt-2 line-clamp-2">{x.d}</span>
          </button>
        ))}
      </div>

      <h2 className="af-h mt-9 mb-3">Đài phát <span className="dp-accent">đề xuất</span></h2>
      <div className="af-mrow">
        {RADIOS.map(r => (
          <button key={r.n} onClick={() => open(`${r.n} radio mix`)} className="af-mcard text-left">
            <span className="af-radio" style={{ background: r.c }}>
              <span className="af-radio-l"><Radio size={13} /> RADIO</span>
              <span className="af-radio-c" /><span className="af-radio-c is-2" />
              <b>{r.n}</b>
            </span>
            <span className="block text-[12.5px] text-slate-400 mt-2 line-clamp-2">{r.with}</span>
          </button>
        ))}
      </div>

      <h2 className="af-h mt-9 mb-3">Nghệ sĩ <span className="dp-accent">phổ biến</span></h2>
      <div className="af-mrow">
        {ARTISTS.map((a, i) => (
          <button key={a} onClick={() => open(a)} className="af-artist">
            <span style={{ background: `radial-gradient(circle at 30% 25%, hsl(${HUE[i % HUE.length]} 70% 55%), hsl(${HUE[i % HUE.length]} 60% 18%))` }}>{a.replace(/[^\p{L}\d]/gu, '').slice(0, 2).toUpperCase()}</span>
            <b>{a}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
