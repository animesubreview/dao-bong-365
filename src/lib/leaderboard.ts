// ─── Bảng xếp hạng thời gian xem (Hôm nay / Tuần / Tháng) ─────────────────────
// Đọc trực tiếp từ user_stats (đã có sẵn trường pDay/pWeek/pMonth do userStats.ts ghi).
// 2 truy vấn nhẹ: top N theo giây xem của kỳ + thông tin hồ sơ của những người đó.
import { supabase } from './supabase';
import { periodKeys, levelOf } from './userStats';
import type { UserProfile } from './auth';

export type Period = 'day' | 'week' | 'month';

export const PERIOD_LABEL: Record<Period, string> = { month: 'Tháng', week: 'Tuần', day: 'Hôm nay' };

const FIELD: Record<Period, { key: 'pDay' | 'pWeek' | 'pMonth'; sec: string; n: string }> = {
  day: { key: 'pDay', sec: 'pDaySec', n: 'pDayN' },
  week: { key: 'pWeek', sec: 'pWeekSec', n: 'pWeekN' },
  month: { key: 'pMonth', sec: 'pMonthSec', n: 'pMonthN' },
};

export interface LeaderRow {
  uid: string;
  rank: number;
  seconds: number;
  movies: number;
  level: number;
  username: string;
  avatar: string;
  profile: Partial<UserProfile>;
}

export function keyOf(period: Period): string {
  const k = periodKeys();
  return period === 'day' ? k.day : period === 'week' ? k.week : k.month;
}

/** 3392 giây → "56p", 203520 → "56g 32p". */
export function fmtWatch(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const h = Math.floor(m / 60);
  if (h <= 0) return `${m}p`;
  return `${h}g ${String(m % 60).padStart(2, '0')}p`;
}

const cache = new Map<string, { at: number; rows: LeaderRow[] }>();

export async function fetchLeaderboard(period: Period, limit = 50, force = false): Promise<LeaderRow[]> {
  const f = FIELD[period];
  const key = keyOf(period);
  const ck = `${period}:${key}:${limit}`;
  const hit = cache.get(ck);
  if (!force && hit && Date.now() - hit.at < 60_000) return hit.rows;

  const { data, error } = await supabase.from('firestore_docs')
    .select('doc_id, data')
    .eq('collection_path', 'user_stats')
    .eq(`data->>${f.key}`, key)
    .order(`data->${f.sec}`, { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;

  const stats = (data || [])
    .map((r: any) => ({ uid: r.doc_id as string, d: r.data || {} }))
    .filter(x => Number(x.d[f.sec] || 0) > 0);

  const uids = stats.map(s => s.uid);
  const users = new Map<string, any>();
  if (uids.length) {
    const { data: us } = await supabase.from('firestore_docs')
      .select('doc_id, data').eq('collection_path', 'users').in('doc_id', uids);
    for (const u of us || []) users.set((u as any).doc_id, (u as any).data || {});
  }

  const rows: LeaderRow[] = stats.map((s, i) => {
    const u = users.get(s.uid) || {};
    const profile: Partial<UserProfile> = {
      uid: s.uid, username: u.username, avatar: u.avatar, role: u.role,
      vipTier: u.vipTier, vipExpiry: u.vipExpiry, frame: u.frame, nameFx: u.nameFx,
    };
    return {
      uid: s.uid, rank: i + 1,
      seconds: Number(s.d[f.sec] || 0),
      movies: Number(s.d[f.n] || 0),
      level: levelOf(Number(s.d.exp || 0)),
      username: u.username || 'Thành viên',
      avatar: u.avatar || `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(s.uid)}`,
      profile,
    };
  });
  cache.set(ck, { at: Date.now(), rows });
  return rows;
}

/** Hạng của tôi trong kỳ (null nếu chưa xem gì trong kỳ). */
export async function myRank(period: Period, uid: string): Promise<{ rank: number; seconds: number; movies: number } | null> {
  const f = FIELD[period];
  const key = keyOf(period);
  const { data } = await supabase.from('firestore_docs').select('data')
    .eq('collection_path', 'user_stats').eq('doc_id', uid).maybeSingle();
  const d: any = (data as any)?.data;
  if (!d || d[f.key] !== key || !Number(d[f.sec])) return null;
  const sec = Number(d[f.sec]);
  const { count } = await supabase.from('firestore_docs').select('doc_id', { count: 'exact', head: true })
    .eq('collection_path', 'user_stats').eq(`data->>${f.key}`, key).filter(`data->${f.sec}`, 'gt', String(sec));
  return { rank: (count ?? 0) + 1, seconds: sec, movies: Number(d[f.n] || 0) };
}
