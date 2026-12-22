/* Admin → Sự kiện năm mới: danh sách người tham gia + chọn người trúng thưởng.
   Trao giải xong, người trúng thấy ngay: popup chúc mừng + chấm đỏ ở chuông + thẻ trên trang Thông báo. */
import React, { useEffect, useMemo, useState } from 'react';
import { Users, Search, RefreshCw, Trophy, Shuffle, X, Trash2, Loader2, Download, Gift } from 'lucide-react';
import { listNyEntries, setNyWinner, removeNyEntry, type NyEntry } from '../../lib/nyEntries';
import { parsePrizes } from '../../lib/newYearEvent';

const fmt = (t?: number) => t ? new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';

function Avatar({ e }: { e: NyEntry }) {
  const [bad, setBad] = useState(!e.avatar);
  if (bad) return <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 to-pink-600 text-white font-black flex items-center justify-center text-sm uppercase">{(e.name || '?').slice(0, 1)}</div>;
  return <img src={e.avatar} alt="" onError={() => setBad(true)} className="w-9 h-9 rounded-full object-cover bg-slate-800" loading="lazy" />;
}

export default function NyWinnersPanel({ prizesText }: { prizesText: string }) {
  const prizes = useMemo(() => parsePrizes(prizesText || ''), [prizesText]);
  const [list, setList] = useState<NyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'won' | 'not'>('all');
  const [busyUid, setBusyUid] = useState('');
  const [pick, setPick] = useState<Record<string, string>>({});
  const [drawPrize, setDrawPrize] = useState('');
  const [drawing, setDrawing] = useState<string>(''); // tên đang nhảy khi quay
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true); setErr('');
    try { setList(await listNyEntries()); }
    catch { setErr('Không tải được danh sách. Kiểm tra kết nối Supabase rồi bấm Tải lại.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!drawPrize && prizes[0]) setDrawPrize(prizes[0].label); }, [prizes, drawPrize]);

  const won = list.filter(e => e.prize);
  const countFor = (label: string) => won.filter(e => e.prize === label).length;
  const qtyOf = (label: string) => parseInt(prizes.find(p => p.label === label)?.qty || '', 10) || 0;

  const firstOpen = (prizes.find(p => !qtyOf(p.label) || countFor(p.label) < qtyOf(p.label)) || prizes[0])?.label ?? '';
  const shown = list.filter(e => {
    if (filter === 'won' && !e.prize) return false;
    if (filter === 'not' && e.prize) return false;
    const s = q.trim().toLowerCase();
    return !s || e.name?.toLowerCase().includes(s) || e.uid.toLowerCase().includes(s);
  });

  const award = async (e: NyEntry, prize: string | null) => {
    if (prize && qtyOf(prize) && countFor(prize) >= qtyOf(prize) && e.prize !== prize
      && !confirm(`Giải "${prize}" đã trao đủ ${qtyOf(prize)} người. Vẫn trao thêm cho ${e.name}?`)) return;
    if (!prize && !confirm(`Gỡ giải "${e.prize}" của ${e.name}?`)) return;
    setBusyUid(e.uid); setMsg('');
    try {
      await setNyWinner(e.uid, prize);
      setList(l => l.map(x => x.uid === e.uid ? { ...x, prize: prize || '', wonAt: prize ? Date.now() : 0, seenWin: false } : x));
      setMsg(prize ? `Đã trao "${prize}" cho ${e.name}. Người này sẽ nhận thông báo khi vào web.` : `Đã gỡ giải của ${e.name}.`);
    } catch { setMsg('Lưu không được, thử lại nhé.'); }
    finally { setBusyUid(''); }
  };

  const remove = async (e: NyEntry) => {
    if (!confirm(`Xoá ${e.name} khỏi danh sách tham gia? (dùng khi phát hiện gian lận / tài khoản ảo)`)) return;
    setBusyUid(e.uid);
    try { await removeNyEntry(e.uid); setList(l => l.filter(x => x.uid !== e.uid)); }
    catch { setMsg('Xoá không được, thử lại nhé.'); }
    finally { setBusyUid(''); }
  };

  /* Quay ngẫu nhiên 1 người CHƯA trúng cho giải đang chọn */
  const draw = async () => {
    const pool = list.filter(e => !e.prize);
    if (!drawPrize || !pool.length || drawing) return;
    const winner = pool[crypto.getRandomValues(new Uint32Array(1))[0] % pool.length];
    const steps = Math.min(26, 10 + pool.length);
    for (let i = 0; i < steps; i++) {
      setDrawing(pool[Math.floor(Math.random() * pool.length)].name);
      await new Promise(r => setTimeout(r, 50 + i * 9));
    }
    setDrawing(winner.name);
    await new Promise(r => setTimeout(r, 500));
    setDrawing('');
    if (confirm(`🎉 Người được chọn: ${winner.name}\nTrao "${drawPrize}" cho người này?`)) await award(winner, drawPrize);
  };

  const exportCsv = () => {
    const rows = [['Tên', 'UID', 'Thời gian tham gia', 'Giải'], ...list.map(e => [e.name, e.uid, fmt(e.joinedAt), e.prize || ''])];
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'nguoi-tham-gia-su-kien-2027.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center"><Trophy size={20} /></div>
        <div className="flex-1 min-w-[180px]">
          <h3 className="text-white font-black">Người tham gia & trao giải</h3>
          <p className="text-xs text-slate-400">{list.length} người đã tham gia · {won.length} người đã trúng</p>
        </div>
        <button onClick={exportCsv} disabled={!list.length} className="h-9 px-3 rounded-lg bg-slate-800 text-slate-200 text-sm font-bold flex items-center gap-1.5 disabled:opacity-40"><Download size={15} /> CSV</button>
        <button onClick={load} className="h-9 px-3 rounded-lg bg-slate-800 text-slate-200 text-sm font-bold flex items-center gap-1.5"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Tải lại</button>
      </div>

      {/* Tình trạng từng giải */}
      {prizes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {prizes.map(p => {
            const n = countFor(p.label), max = qtyOf(p.label);
            return (
              <span key={p.label} className={`text-xs font-bold px-2.5 py-1 rounded-full border ${max && n >= max ? 'border-emerald-500/50 text-emerald-300 bg-emerald-500/10' : 'border-slate-700 text-slate-300 bg-slate-800/60'}`}>
                {p.label}: {n}{max ? `/${max}` : ''}
              </span>
            );
          })}
        </div>
      )}

      {/* Quay ngẫu nhiên */}
      <div className="mt-4 rounded-xl bg-gradient-to-r from-amber-500/15 to-pink-500/10 border border-amber-500/25 p-3 flex flex-wrap items-center gap-2">
        <Shuffle size={18} className="text-amber-400" />
        <span className="text-sm font-bold text-white">Quay ngẫu nhiên</span>
        <select value={drawPrize} onChange={e => setDrawPrize(e.target.value)} className="input-field !h-9 !py-0 !w-auto text-sm">
          {prizes.map(p => <option key={p.label} value={p.label}>{p.label}</option>)}
        </select>
        <button onClick={draw} disabled={!!drawing || !drawPrize || !list.some(e => !e.prize)}
          className="h-9 px-4 rounded-lg bg-amber-500 text-slate-950 text-sm font-black flex items-center gap-1.5 disabled:opacity-40">
          <Gift size={15} /> Quay 1 người
        </button>
        {drawing && <span className="text-amber-300 font-black text-sm animate-pulse truncate max-w-[200px]">🎲 {drawing}</span>}
        <span className="basis-full text-[11px] text-slate-400">Chỉ chọn trong số người chưa trúng. Bạn xác nhận lại trước khi trao.</span>
      </div>

      {msg && <p className="mt-3 text-sm text-emerald-300 font-semibold">{msg}</p>}
      {err && <p className="mt-3 text-sm text-red-300 font-semibold">{err}</p>}

      {/* Lọc + tìm */}
      <div className="mt-4 flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên tài khoản…" className="input-field !pl-9 !h-10" />
        </div>
        {(['all', 'won', 'not'] as const).map(k => (
          <button key={k} onClick={() => setFilter(k)}
            className={`h-10 px-3 rounded-lg text-sm font-bold ${filter === k ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
            {k === 'all' ? 'Tất cả' : k === 'won' ? 'Đã trúng' : 'Chưa trúng'}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-col divide-y divide-slate-800 rounded-xl border border-slate-800 overflow-hidden max-h-[560px] overflow-y-auto">
        {loading && !list.length ? (
          <div className="p-8 flex justify-center text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : !shown.length ? (
          <div className="p-8 text-center text-sm text-slate-400"><Users className="mx-auto mb-2 opacity-60" />{list.length ? 'Không có ai khớp bộ lọc.' : 'Chưa có ai tham gia.'}</div>
        ) : shown.map(e => (
          <div key={e.uid} className={`p-3 flex flex-wrap items-center gap-3 ${e.prize ? 'bg-amber-500/[.06]' : ''}`}>
            <Avatar e={e} />
            <div className="flex-1 min-w-[140px]">
              <div className="text-sm font-bold text-white truncate">{e.name}</div>
              <div className="text-[11px] text-slate-500">Tham gia {fmt(e.joinedAt)}{e.prize && e.seenWin ? ' · đã xem thông báo' : ''}</div>
            </div>
            {e.prize ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 flex items-center gap-1"><Trophy size={12} /> {e.prize}</span>
                <button onClick={() => award(e, null)} disabled={busyUid === e.uid} className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center" title="Gỡ giải"><X size={15} /></button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select value={pick[e.uid] ?? firstOpen} onChange={ev => setPick(p => ({ ...p, [e.uid]: ev.target.value }))} className="input-field !h-8 !py-0 !w-auto text-xs">
                  {prizes.map(p => <option key={p.label} value={p.label}>{p.label}</option>)}
                </select>
                <button onClick={() => award(e, pick[e.uid] ?? firstOpen)} disabled={busyUid === e.uid || !prizes.length}
                  className="h-8 px-3 rounded-lg bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 disabled:opacity-40">
                  {busyUid === e.uid ? <Loader2 size={13} className="animate-spin" /> : <Trophy size={13} />} Trao giải
                </button>
              </div>
            )}
            <button onClick={() => remove(e)} disabled={busyUid === e.uid} className="w-8 h-8 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center" title="Xoá khỏi danh sách"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
