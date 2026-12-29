// Gọi hàm chạy trên máy chủ Supabase (file supabase_security.sql).
// Chưa chạy file SQL → hàm chưa có → báo `missing` để code dùng cách cũ, web không bị hỏng.
import { supabase } from './supabase';

export interface RpcResult<T> { data?: T; error?: { code?: string; message: string; details?: string }; missing?: boolean }

export function isMissingFn(e: any): boolean {
  const m = String(e?.message || '');
  return e?.code === 'PGRST202' || e?.code === '42883' || /could not find the function|function .* does not exist/i.test(m);
}

export async function callRpc<T = any>(fn: string, args: Record<string, any>): Promise<RpcResult<T>> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return isMissingFn(error) ? { missing: true, error } : { error };
  return { data: data as T };
}
