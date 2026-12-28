-- ═══════════════════════════════════════════════════════════════════════════
-- ĐẢO PHIM — Sửa "cộng tiền / trừ tiền / khoá / cấp quyền" trong Admin không có tác dụng
--            + chặn người dùng tự cộng tiền, tự cấp quyền admin cho chính mình.
-- Cách dùng: Supabase Dashboard → SQL Editor → New query → dán TOÀN BỘ file này → Run.
-- Chạy lại nhiều lần không sao.
--
-- Vì sao cần: quy tắc cũ chỉ cho mỗi người sửa hồ sơ (users) của CHÍNH MÌNH, nên khi Admin cộng
-- tiền cho người khác Supabase lặng lẽ bỏ qua (số dư vẫn 0 đ). Ngược lại, người dùng lại tự sửa
-- được số dư/quyền của chính mình qua trình duyệt.
--
-- Sau khi chạy: vào web, ĐĂNG NHẬP bằng tài khoản có quyền admin rồi mới cộng/trừ tiền trong Admin.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Người đang đăng nhập có phải admin (role = 'admin' trong hồ sơ, không bị khoá)? ──
create or replace function public.dp_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.firestore_docs
    where collection_path = 'users' and doc_id = auth.uid()::text
      and data->>'role' = 'admin' and coalesce(data->>'isBanned', 'false') <> 'true'
  );
$$;

-- Đọc số an toàn từ JSON (chuỗi/rỗng → 0)
create or replace function public.dp_num(v jsonb) returns numeric
language sql immutable as $$
  select case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric else 0 end;
$$;

-- ── Quyền sửa / xoá hồ sơ: chính chủ HOẶC admin ──
drop policy if exists "update policy" on firestore_docs;
create policy "update policy" on firestore_docs for update
  using (collection_path <> 'users' or doc_id = auth.uid()::text or public.dp_is_admin());

drop policy if exists "delete policy" on firestore_docs;
create policy "delete policy" on firestore_docs for delete
  using (collection_path <> 'users' or doc_id = auth.uid()::text or public.dp_is_admin());

-- ── Bảo vệ tiền & quyền: người thường KHÔNG tự tăng số dư, tự đổi role, tự mở khoá được ──
-- (vẫn được TRỪ tiền của chính mình khi mua VIP; máy chủ dùng service_role và admin thì không bị chặn)
create or replace function public.dp_guard_users() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.collection_path <> 'users' then return new; end if;
  if coalesce(auth.role(), '') = 'service_role' or public.dp_is_admin() then return new; end if;
  if auth.uid() is null and current_user in ('postgres', 'supabase_admin') then return new; end if; -- chạy tay trong SQL Editor

  if tg_op = 'INSERT' then
    new.data := jsonb_set(jsonb_set(jsonb_set(coalesce(new.data, '{}'::jsonb),
      '{balance}', '0'::jsonb), '{role}', '"user"'::jsonb), '{isBanned}', 'false'::jsonb);
    return new;
  end if;

  if public.dp_num(new.data->'balance') > public.dp_num(old.data->'balance') then
    new.data := jsonb_set(new.data, '{balance}', coalesce(old.data->'balance', '0'::jsonb));
  end if;
  new.data := jsonb_set(new.data, '{role}', coalesce(old.data->'role', '"user"'::jsonb));
  new.data := jsonb_set(new.data, '{isBanned}', coalesce(old.data->'isBanned', 'false'::jsonb));
  return new;
end $$;

drop trigger if exists dp_guard_users on public.firestore_docs;
create trigger dp_guard_users before insert or update on public.firestore_docs
  for each row execute function public.dp_guard_users();

-- ── Admin cộng / trừ tiền: làm trên máy chủ, khoá dòng → không lệch số khi bấm nhanh,
--    cập nhật số dư + ghi lịch sử giao dịch cùng lúc ──
create or replace function public.admin_adjust_balance(p_uid text, p_amount bigint, p_note text default '')
returns numeric language plpgsql security definer set search_path = public as $$
declare cur numeric; nb numeric; tx text;
begin
  if not public.dp_is_admin() then raise exception 'NOT_ADMIN' using errcode = '42501'; end if;
  if p_amount is null or p_amount = 0 then raise exception 'ZERO_AMOUNT'; end if;

  select public.dp_num(data->'balance') into cur
    from public.firestore_docs where collection_path = 'users' and doc_id = p_uid for update;
  if not found then raise exception 'USER_NOT_FOUND'; end if;

  nb := cur + p_amount;
  if nb < 0 then raise exception 'NEGATIVE_BALANCE'; end if;

  update public.firestore_docs set data = jsonb_set(data, '{balance}', to_jsonb(nb)), updated_at = now()
    where collection_path = 'users' and doc_id = p_uid;

  tx := 'tx_' || replace(gen_random_uuid()::text, '-', '');
  insert into public.firestore_docs (collection_path, doc_id, data) values ('transactions', tx, jsonb_build_object(
    'id', tx, 'uid', p_uid,
    'type', case when p_amount >= 0 then 'admin_add' else 'admin_deduct' end,
    'amount', p_amount, 'balanceBefore', cur, 'balanceAfter', nb,
    'note', coalesce(nullif(trim(p_note), ''), case when p_amount >= 0 then 'Admin cộng tiền' else 'Admin trừ tiền' end),
    'createdAt', (extract(epoch from now()) * 1000)::bigint, 'status', 'success', 'by', auth.uid()::text));
  return nb;
end $$;

revoke all on function public.admin_adjust_balance(text, bigint, text) from public, anon;
grant execute on function public.admin_adjust_balance(text, bigint, text) to authenticated;
grant execute on function public.dp_is_admin() to anon, authenticated;

-- ── (Tuỳ chọn) Nếu chưa có tài khoản admin nào: bỏ dấu -- ở dòng dưới, thay TEN_TAI_KHOAN rồi Run ──
-- update public.firestore_docs set data = jsonb_set(data, '{role}', '"admin"') where collection_path = 'users' and data->>'username' = 'TEN_TAI_KHOAN';
