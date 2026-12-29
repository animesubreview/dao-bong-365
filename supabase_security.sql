-- ═══════════════════════════════════════════════════════════════════════════
-- ĐẢO PHIM — KHOÁ BẢO MẬT DỮ LIỆU (bản đầy đủ, thay cho supabase_admin_balance.sql)
--
-- Cách dùng: Supabase Dashboard → SQL Editor → New query → dán TOÀN BỘ file này → Run.
-- Chạy lại nhiều lần không sao.
--
-- Sau khi chạy:
--   • Chỉ TÀI KHOẢN ADMIN (role = 'admin' trong hồ sơ) mới sửa/xoá được phim, banner, cài đặt web,
--     thông báo, mã VIP, kênh TV, duyệt nạp thẻ, cộng/trừ tiền…
--   • Người dùng thường chỉ ghi được dữ liệu CỦA CHÍNH MÌNH: hồ sơ, bình luận, đánh giá, chat,
--     phòng xem chung, yêu cầu phim, gửi thẻ nạp, tham gia sự kiện.
--   • Không ai tự cộng tiền / tự bật VIP / tự lên admin / tự đặt giải thưởng cho mình được nữa.
--     Mua VIP và đổi mã VIP chạy trên máy chủ (hàm dp_buy_vip, dp_redeem_vip_key).
--   • Mã VIP, mã thẻ cào, lịch sử giao dịch: chỉ chủ nhân và admin xem được (trước đây ai cũng đọc được).
--   • Trang Admin trên web bắt buộc đăng nhập bằng tài khoản admin.
--
-- Máy chủ nạp thẻ tự động (dùng service_role) không bị ảnh hưởng.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Người đang đăng nhập có phải admin (role = 'admin', không bị khoá)? ──
create or replace function public.dp_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.firestore_docs
    where collection_path = 'users' and doc_id = auth.uid()::text
      and data->>'role' = 'admin' and coalesce(data->>'isBanned', 'false') <> 'true'
  );
$$;
grant execute on function public.dp_is_admin() to anon, authenticated;

-- Đọc số an toàn từ JSON (chuỗi số cũng nhận; rỗng/sai → 0)
create or replace function public.dp_num(v jsonb) returns numeric
language sql immutable as $$
  select case
    when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric
    when jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^\s*-?\d+(\.\d+)?\s*$' then trim(v #>> '{}')::numeric
    else 0 end;
$$;

create or replace function public.dp_now_ms() returns bigint
language sql stable as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- ═══ 1. AI ĐƯỢC GHI GÌ ════════════════════════════════════════════════════════
-- op: 'insert' | 'update' | 'delete'. d = dữ liệu của dòng (dòng cũ khi kiểm tra quyền sửa/xoá,
-- dòng mới khi kiểm tra dữ liệu ghi vào). Collection nào không có trong danh sách → chỉ admin.
create or replace function public.dp_write_ok(cp text, did text, d jsonb, op text) returns boolean
language plpgsql stable set search_path = public as $$
declare
  me text := auth.uid()::text;
  owner text := d->>'uid';
begin
  if public.dp_is_admin() then return true; end if;

  -- hồ sơ: của chính mình (tiền / VIP / quyền / khoá được trigger bên dưới giữ nguyên)
  if cp = 'users' then return me is not null and did = me; end if;
  if cp = 'usernames' then return me is not null and owner = me; end if;
  if cp in ('user_stats', 'ny2027_entries') then return me is not null and did = me; end if;

  -- người đang xem web (cả khách chưa đăng nhập)
  if cp = 'presence' then return true; end if;
  if cp = 'error_reports' then return op = 'insert'; end if;

  -- gửi thẻ nạp: chỉ tạo yêu cầu "đang chờ" của chính mình; duyệt/sửa/xoá là việc của admin
  if cp in ('topup_requests', 'manual_topup_requests') then
    return op = 'insert' and me is not null and owner = me and d->>'status' = 'pending';
  end if;

  -- bình luận: tạo/xoá của mình; bấm thích bình luận người khác (trigger chỉ cho đổi lượt thích)
  if cp = 'comments' then
    return me is not null and (op = 'update' or owner = me);
  end if;

  -- đánh giá sao của từng người (id = slug__uid). Tổng điểm phim cộng qua hàm dp_vote_movie.
  if cp = 'movie_ratings' then
    return me is not null and position('__' in did) > 0 and owner = me;
  end if;

  if cp = 'movie_requests' then return op = 'insert' and me is not null and owner = me; end if;

  -- chat tổng / chat livestream: gửi, thả cảm xúc, xoá tin của chính mình
  if cp in ('community_chat/global/messages', 'livestream/main/chat') then
    return me is not null and owner = me;
  end if;

  -- phòng xem chung + voice chat
  if cp = 'watchRooms' then
    return me is not null and (op <> 'delete' or d->>'hostUid' = me);
  end if;
  if cp like 'watchRooms/%/voice' then return me is not null and did = me; end if;
  if cp like 'watchRooms/%/signals' then
    return me is not null and (d->>'from' = me or (op = 'delete' and d->>'to' = me));
  end if;
  if cp like 'watchRooms/%/messages' then return me is not null and owner = me; end if;

  return false; -- phim, banner, cài đặt, thông báo, mã VIP, giao dịch, kênh TV… → chỉ admin
end $$;

alter table public.firestore_docs enable row level security;

-- ── Ai được ĐỌC: mọi thứ công khai, TRỪ mã VIP (chỉ admin), thẻ nạp & giao dịch (chủ nhân + admin) ──
drop policy if exists "read policy" on public.firestore_docs;
create policy "read policy" on public.firestore_docs for select using (
  collection_path not in ('vip_keys', 'topup_requests', 'manual_topup_requests', 'transactions')
  or (collection_path <> 'vip_keys' and data->>'uid' = (select auth.uid())::text)
  or (select public.dp_is_admin())
);

drop policy if exists "insert policy" on public.firestore_docs;
create policy "insert policy" on public.firestore_docs for insert
  with check (public.dp_write_ok(collection_path, doc_id, data, 'insert'));

drop policy if exists "update policy" on public.firestore_docs;
create policy "update policy" on public.firestore_docs for update
  using (public.dp_write_ok(collection_path, doc_id, data, 'update'))
  with check (public.dp_write_ok(collection_path, doc_id, data, 'update'));

drop policy if exists "delete policy" on public.firestore_docs;
create policy "delete policy" on public.firestore_docs for delete
  using (public.dp_write_ok(collection_path, doc_id, data, 'delete'));

-- ═══ 2. GIỮ NGUYÊN CÁC TRƯỜNG QUAN TRỌNG ══════════════════════════════════════
-- Người thường ghi hồ sơ của mình thì tiền, VIP, quyền, trạng thái khoá luôn giữ như cũ;
-- giải thưởng sự kiện không tự đặt được; bấm thích bình luận người khác chỉ đổi được lượt thích của mình.
-- Admin, máy chủ (service_role), các hàm dp_* bên dưới và SQL Editor không bị giới hạn.
-- (Bản cũ có lỗi: web lưu hồ sơ kiểu "ghi đè" — vd đổi giao diện — thì số dư bị đặt về 0. Đã sửa.)
drop trigger if exists dp_guard_users on public.firestore_docs;
drop function if exists public.dp_guard_users();

create or replace function public.dp_guard_docs() returns trigger
language plpgsql set search_path = public as $$
declare
  me text;
  likes jsonb;
  prot text[] := array['balance', 'role', 'isBanned', 'vipTier', 'vipExpiry',
                       'vipKeyRedeemed', 'vipKeyRedeemedCode', 'vipKeyRedeemedAt'];
  k text;
begin
  -- KHÔNG dùng security definer cho hàm này: cần biết ai đang ghi (anon/authenticated = người dùng web)
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if public.dp_is_admin() then return new; end if;
  me := auth.uid()::text;
  new.data := coalesce(new.data, '{}'::jsonb);

  if new.collection_path = 'users' then
    new.data := new.data - prot;
    if tg_op = 'INSERT' then
      new.data := new.data || '{"balance": 0, "role": "user", "isBanned": false}'::jsonb;
    else
      foreach k in array prot loop
        if old.data ? k then new.data := new.data || jsonb_build_object(k, old.data->k); end if;
      end loop;
    end if;

  elsif new.collection_path = 'ny2027_entries' then
    new.data := new.data - 'prize' - 'wonAt';
    if tg_op = 'UPDATE' then
      if old.data ? 'prize' then new.data := new.data || jsonb_build_object('prize', old.data->'prize'); end if;
      if old.data ? 'wonAt' then new.data := new.data || jsonb_build_object('wonAt', old.data->'wonAt'); end if;
    end if;

  elsif new.collection_path = 'comments' and tg_op = 'UPDATE' then
    if coalesce(old.data->>'uid', '') <> coalesce(me, '') then
      select coalesce(jsonb_agg(x), '[]'::jsonb) into likes
        from jsonb_array_elements(case when jsonb_typeof(old.data->'likes') = 'array' then old.data->'likes' else '[]'::jsonb end) x
        where x <> to_jsonb(me);
      if jsonb_typeof(new.data->'likes') = 'array' and (new.data->'likes') ? me then
        likes := likes || jsonb_build_array(me);
      end if;
      new.data := jsonb_set(old.data, '{likes}', likes);
    elsif old.data ? 'uid' then
      new.data := jsonb_set(new.data, '{uid}', old.data->'uid');
    end if;
  end if;
  return new;
end $$;

drop trigger if exists dp_guard_docs on public.firestore_docs;
create trigger dp_guard_docs before insert or update on public.firestore_docs
  for each row execute function public.dp_guard_docs();

-- ═══ 3. CÁC HÀM CHẠY TRÊN MÁY CHỦ ═════════════════════════════════════════════

-- 3a. Admin cộng / trừ tiền (khoá dòng → không lệch số khi bấm nhanh, ghi lịch sử giao dịch)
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
    'createdAt', public.dp_now_ms(), 'status', 'success', 'by', auth.uid()::text));
  return nb;
end $$;
revoke all on function public.admin_adjust_balance(text, bigint, text) from public, anon;
grant execute on function public.admin_adjust_balance(text, bigint, text) to authenticated;

-- 3b. Mua gói VIP bằng số dư (giá lấy từ cài đặt site_config/vip_prices, mặc định 9k/19k/49k)
create or replace function public.dp_buy_vip(p_tier text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me text := auth.uid()::text;
  days int; price numeric; pr jsonb; u jsonb; bal numeric; nexp bigint; tx text; now_ms bigint := public.dp_now_ms();
begin
  if me is null then raise exception 'NOT_LOGGED_IN' using errcode = '42501'; end if;
  days := case p_tier when 'UVIP' then 3 when 'SVIP' then 7 when 'SSVIP' then 30 end;
  if days is null then raise exception 'BAD_TIER'; end if;

  select data into pr from public.firestore_docs where collection_path = 'site_config' and doc_id = 'vip_prices';
  price := case when pr ? p_tier and jsonb_typeof(pr->p_tier) in ('number', 'string') and public.dp_num(pr->p_tier) >= 0
                     and (jsonb_typeof(pr->p_tier) = 'number' or (pr->>p_tier) ~ '^\s*\d')
                then public.dp_num(pr->p_tier)
                else case p_tier when 'UVIP' then 9000 when 'SVIP' then 19000 else 49000 end end;

  select data into u from public.firestore_docs where collection_path = 'users' and doc_id = me for update;
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  if coalesce(u->>'isBanned', 'false') = 'true' then raise exception 'BANNED'; end if;

  bal := public.dp_num(u->'balance');
  if bal < price then raise exception 'NOT_ENOUGH' using detail = price::text || '|' || bal::text; end if;

  nexp := greatest(public.dp_num(u->'vipExpiry')::bigint, now_ms) + days::bigint * 86400000;
  update public.firestore_docs
     set data = data || jsonb_build_object('balance', bal - price, 'vipTier', p_tier, 'vipExpiry', nexp), updated_at = now()
   where collection_path = 'users' and doc_id = me;

  tx := 'tx_' || replace(gen_random_uuid()::text, '-', '');
  insert into public.firestore_docs (collection_path, doc_id, data) values ('transactions', tx, jsonb_build_object(
    'id', tx, 'uid', me, 'type', 'vip_purchase', 'amount', -price, 'balanceBefore', bal, 'balanceAfter', bal - price,
    'note', 'Mua gói ' || p_tier || ' (' || days || ' ngày)', 'createdAt', now_ms, 'status', 'success',
    'vipTier', p_tier, 'vipExpiry', nexp));
  return jsonb_build_object('balance', bal - price, 'vipTier', p_tier, 'vipExpiry', nexp);
end $$;
revoke all on function public.dp_buy_vip(text) from public, anon;
grant execute on function public.dp_buy_vip(text) to authenticated;

-- 3c. Đổi mã VIP (mỗi mã giới hạn lượt dùng, mỗi tài khoản chỉ đổi 1 mã)
create or replace function public.dp_redeem_vip_key(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me text := auth.uid()::text;
  code text := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
  k jsonb; u jsonb; used numeric; maxu numeric; mins numeric; nexp bigint; now_ms bigint := public.dp_now_ms();
begin
  if code = '' then raise exception 'EMPTY_CODE'; end if;
  if me is null then raise exception 'NOT_LOGGED_IN' using errcode = '42501'; end if;

  select data into k from public.firestore_docs where collection_path = 'vip_keys' and doc_id = code for update;
  if not found then raise exception 'KEY_NOT_FOUND'; end if;
  if coalesce(k->>'active', 'false') <> 'true' then raise exception 'KEY_INACTIVE'; end if;
  used := public.dp_num(k->'usedCount'); maxu := public.dp_num(k->'maxUses');
  if used >= maxu then raise exception 'KEY_USED_UP'; end if;
  if jsonb_typeof(k->'redeemedBy') = 'array' and (k->'redeemedBy') ? me then raise exception 'KEY_ALREADY_USED'; end if;

  select data into u from public.firestore_docs where collection_path = 'users' and doc_id = me for update;
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  if coalesce(u->>'isBanned', 'false') = 'true' then raise exception 'BANNED'; end if;
  if coalesce(u->>'vipKeyRedeemed', 'false') = 'true' then raise exception 'ALREADY_REDEEMED_ONE'; end if;

  mins := public.dp_num(k->'durationMinutes');
  nexp := greatest(public.dp_num(u->'vipExpiry')::bigint, now_ms) + (mins * 60000)::bigint;

  update public.firestore_docs set data = data || jsonb_build_object(
      'vipTier', k->'tier', 'vipExpiry', nexp, 'vipKeyRedeemed', true,
      'vipKeyRedeemedCode', code, 'vipKeyRedeemedAt', now_ms), updated_at = now()
   where collection_path = 'users' and doc_id = me;

  update public.firestore_docs set data = data || jsonb_build_object(
      'usedCount', used + 1,
      'redeemedBy', (case when jsonb_typeof(data->'redeemedBy') = 'array' then data->'redeemedBy' else '[]'::jsonb end) || jsonb_build_array(me),
      'active', (used + 1) < maxu), updated_at = now()
   where collection_path = 'vip_keys' and doc_id = code;

  return jsonb_build_object('tier', k->'tier', 'minutesAdded', mins, 'newExpiry', nexp);
end $$;
revoke all on function public.dp_redeem_vip_key(text) from public, anon;
grant execute on function public.dp_redeem_vip_key(text) to authenticated;

-- 3d. Chấm sao phim ở trang xem (cộng dồn tổng điểm, ai cũng chấm được như trước)
create or replace function public.dp_vote_movie(p_slug text, p_star int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_slug is null or length(p_slug) = 0 or length(p_slug) > 200 or position('/' in p_slug) > 0 then raise exception 'BAD_SLUG'; end if;
  if p_star is null or p_star < 1 or p_star > 5 then raise exception 'BAD_STAR'; end if;
  insert into public.firestore_docs (collection_path, doc_id, data)
       values ('movie_ratings', p_slug, jsonb_build_object('sum', p_star, 'count', 1))
  on conflict (collection_path, doc_id) do update
     set data = public.firestore_docs.data || jsonb_build_object(
           'sum', public.dp_num(public.firestore_docs.data->'sum') + p_star,
           'count', public.dp_num(public.firestore_docs.data->'count') + 1),
         updated_at = now();
end $$;
revoke all on function public.dp_vote_movie(text, int) from public;
grant execute on function public.dp_vote_movie(text, int) to anon, authenticated;

-- 3e. Kiểm tra thẻ cào đã được gửi chưa (chống nạp trùng) — chỉ trả về trạng thái, không lộ thông tin thẻ
create or replace function public.dp_card_status(p_col text, p_serial text, p_code text)
returns text language sql stable security definer set search_path = public as $$
  select data->>'status' from public.firestore_docs
   where p_col in ('topup_requests', 'manual_topup_requests') and collection_path = p_col
     and data->>'serial' = trim(p_serial) and data->>'code' = trim(p_code)
   order by case data->>'status' when 'success' then 0 when 'approved' then 0 when 'pending' then 1 else 2 end
   limit 1;
$$;
revoke all on function public.dp_card_status(text, text, text) from public, anon;
grant execute on function public.dp_card_status(text, text, text) to authenticated;

-- ═══ 4. KHO ẢNH (Storage "media"): phải đăng nhập mới tải lên; chỉ chủ ảnh hoặc admin sửa/xoá ═══
do $$
begin
  if to_regclass('storage.objects') is null then return; end if;
  execute 'drop policy if exists "media insert" on storage.objects';
  execute 'create policy "media insert" on storage.objects for insert to authenticated with check (bucket_id = ''media'')';
  execute 'drop policy if exists "media update" on storage.objects';
  execute 'drop policy if exists "media delete" on storage.objects';
  begin
    execute 'create policy "media update" on storage.objects for update using (bucket_id = ''media'' and (owner_id = auth.uid()::text or public.dp_is_admin()))';
    execute 'create policy "media delete" on storage.objects for delete using (bucket_id = ''media'' and (owner_id = auth.uid()::text or public.dp_is_admin()))';
  exception when undefined_column then
    execute 'create policy "media update" on storage.objects for update using (bucket_id = ''media'' and (owner = auth.uid() or public.dp_is_admin()))';
    execute 'create policy "media delete" on storage.objects for delete using (bucket_id = ''media'' and (owner = auth.uid() or public.dp_is_admin()))';
  end;
end $$;

-- Số dư ghi ở giao dịch gần nhất của 1 thành viên (dùng cho mục 5c) — chỉ chạy trong SQL Editor
create or replace function public.dp_last_balance(p_uid text) returns numeric
language sql stable set search_path = public as $$
  select public.dp_num(data->'balanceAfter') from public.firestore_docs
   where collection_path = 'transactions' and data->>'uid' = p_uid
   order by public.dp_num(data->'createdAt') desc limit 1;
$$;
revoke all on function public.dp_last_balance(text) from public, anon, authenticated;

-- Báo API nạp lại danh sách hàm mới
notify pgrst, 'reload schema';

-- ═══ 5. TIỆN ÍCH (bỏ dấu -- ở đầu dòng rồi Run riêng) ═════════════════════════

-- a) Xem tài khoản nào đang là admin:
-- select data->>'username' as ten, data->>'email' as email from public.firestore_docs where collection_path = 'users' and data->>'role' = 'admin';

-- b) Cấp quyền admin cho 1 tài khoản (thay TEN_TAI_KHOAN):
-- update public.firestore_docs set data = jsonb_set(data, '{role}', '"admin"') where collection_path = 'users' and data->>'username' = 'TEN_TAI_KHOAN';

-- c) NẾU bạn đã chạy file supabase_admin_balance.sql bản cũ: bản đó có lỗi làm số dư về 0 khi thành viên
--    đổi giao diện/cập nhật hồ sơ. Xem ai có thể bị mất (số dư hiện 0, giao dịch gần nhất ghi số dư sau > 0):
-- select doc_id, data->>'username' as ten, public.dp_last_balance(doc_id) as so_du_truoc_do from public.firestore_docs where collection_path = 'users' and public.dp_num(data->'balance') = 0 and public.dp_last_balance(doc_id) > 0;
--
--    Kiểm tra danh sách trên rồi mới trả lại số dư cho họ:
-- update public.firestore_docs set data = jsonb_set(data, '{balance}', to_jsonb(public.dp_last_balance(doc_id))) where collection_path = 'users' and public.dp_num(data->'balance') = 0 and public.dp_last_balance(doc_id) > 0;
