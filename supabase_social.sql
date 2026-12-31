-- ═══════════════════════════════════════════════════════════════════════════
-- ĐẢO PHIM — KẾT BẠN + NHẮN TIN RIÊNG (kiểu Messenger)
-- Chạy SAU supabase_schema.sql: Supabase Dashboard → SQL Editor → New query → dán TOÀN BỘ → Run.
-- Chạy lại nhiều lần vẫn an toàn (idempotent).
-- Bản 1.29: nhắn tin KHÔNG cần kết bạn (vẫn chặn được), chống spam 20 tin/phút → chạy lại toàn bộ file này.
--
-- Khác với bảng chung firestore_docs (ai cũng đọc được), các bảng dưới đây có Row Level
-- Security chặt: CHỈ 2 người trong cuộc trò chuyện mới đọc được tin nhắn của nhau.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── 1) Quan hệ bạn bè ──────────────────────────────────────────────────────
-- status: pending (đã gửi lời mời) | accepted (là bạn) | blocked (requester chặn addressee)
create table if not exists public.friendships (
  id          uuid primary key default gen_random_uuid(),
  requester   uuid not null references auth.users(id) on delete cascade,
  addressee   uuid not null references auth.users(id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint friendships_not_self check (requester <> addressee)
);
-- Mỗi cặp người dùng chỉ có 1 dòng, bất kể ai gửi trước
create unique index if not exists friendships_pair_uidx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee_idx on public.friendships (addressee, status);
create index if not exists friendships_requester_idx on public.friendships (requester, status);

alter table public.friendships enable row level security;

drop policy if exists "fr select" on public.friendships;
create policy "fr select" on public.friendships for select
  using (auth.uid() in (requester, addressee));

drop policy if exists "fr insert" on public.friendships;
create policy "fr insert" on public.friendships for insert
  with check (requester = auth.uid() and status in ('pending','blocked'));

-- Chỉ người NHẬN lời mời mới được chấp nhận
drop policy if exists "fr update" on public.friendships;
create policy "fr update" on public.friendships for update
  using (addressee = auth.uid() and status = 'pending')
  with check (addressee = auth.uid() and status = 'accepted');

-- Hủy kết bạn / hủy lời mời / từ chối: cả hai bên. Riêng dòng "chặn" thì chỉ người chặn được gỡ.
drop policy if exists "fr delete" on public.friendships;
create policy "fr delete" on public.friendships for delete
  using (requester = auth.uid() or (addressee = auth.uid() and status <> 'blocked'));

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and least(requester, addressee) = least(a, b)
      and greatest(requester, addressee) = greatest(a, b)
  );
$$;

-- Hai người có đang chặn nhau không (bất kể ai chặn ai)
create or replace function public.dm_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships
    where status = 'blocked'
      and least(requester, addressee) = least(a, b)
      and greatest(requester, addressee) = greatest(a, b)
  );
$$;

-- ─── 2) Cuộc trò chuyện 1-1 ─────────────────────────────────────────────────
-- id = '<uuid nhỏ hơn>_<uuid lớn hơn>' → 2 người luôn có đúng 1 cuộc trò chuyện
create table if not exists public.dm_conversations (
  id           text primary key,
  user_a       uuid not null references auth.users(id) on delete cascade,
  user_b       uuid not null references auth.users(id) on delete cascade,
  last_message text,
  last_sender  uuid,
  last_kind    text,
  last_at      timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  constraint dm_conv_order check (user_a < user_b),
  constraint dm_conv_id check (id = user_a::text || '_' || user_b::text)
);
create index if not exists dm_conv_a_idx on public.dm_conversations (user_a, last_at desc);
create index if not exists dm_conv_b_idx on public.dm_conversations (user_b, last_at desc);

alter table public.dm_conversations enable row level security;

drop policy if exists "dmc select" on public.dm_conversations;
create policy "dmc select" on public.dm_conversations for select
  using (auth.uid() in (user_a, user_b));

drop policy if exists "dmc insert" on public.dm_conversations;
create policy "dmc insert" on public.dm_conversations for insert
  with check (auth.uid() in (user_a, user_b) and not public.dm_blocked(user_a, user_b));

-- ─── 3) Tin nhắn ────────────────────────────────────────────────────────────
create table if not exists public.dm_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id text not null references public.dm_conversations(id) on delete cascade,
  sender          uuid not null references auth.users(id) on delete cascade,
  recipient       uuid not null references auth.users(id) on delete cascade,
  body            text not null default '' check (char_length(body) <= 4000),
  kind            text not null default 'text' check (kind in ('text','image','movie','sticker')),
  meta            jsonb not null default '{}'::jsonb,   -- ảnh: {url,w,h} · phim: {slug,name,poster,year}
  reactions       jsonb not null default '{}'::jsonb,   -- {"❤️": ["uid1","uid2"]}
  reply_to        uuid references public.dm_messages(id) on delete set null,
  read_at         timestamptz,
  deleted         boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists dm_msg_conv_idx on public.dm_messages (conversation_id, created_at desc);
create index if not exists dm_msg_unread_idx on public.dm_messages (recipient) where read_at is null;

alter table public.dm_messages enable row level security;
alter table public.dm_messages replica identity full;

drop policy if exists "dmm select" on public.dm_messages;
create policy "dmm select" on public.dm_messages for select
  using (auth.uid() in (sender, recipient));

-- Nhắn được cho MỌI thành viên (không cần kết bạn), trừ khi một trong hai đã chặn người kia
drop policy if exists "dmm insert" on public.dm_messages;
create policy "dmm insert" on public.dm_messages for insert
  with check (
    sender = auth.uid()
    and sender <> recipient
    and conversation_id = least(sender, recipient)::text || '_' || greatest(sender, recipient)::text
    and not public.dm_blocked(sender, recipient)
    and deleted = false and read_at is null and reactions = '{}'::jsonb
  );
-- KHÔNG có policy update/delete: mọi thay đổi đi qua các hàm bên dưới (kiểm soát chặt)

-- Chống spam: tối đa 20 tin / phút và 300 tin / giờ mỗi người (admin không giới hạn)
create or replace function public.dm_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare n_min integer; n_hour integer;
begin
  if exists (select 1 from public.firestore_docs where collection_path = 'users' and doc_id = new.sender::text and data->>'role' = 'admin') then
    return new;
  end if;
  select count(*) filter (where created_at > now() - interval '1 minute'), count(*)
    into n_min, n_hour
    from public.dm_messages where sender = new.sender and created_at > now() - interval '1 hour';
  if n_min >= 20 or n_hour >= 300 then
    raise exception 'DP_RATE_LIMIT: Bạn gửi tin quá nhanh, đợi một chút rồi thử lại';
  end if;
  return new;
end $$;
drop trigger if exists dm_rate_limit_trg on public.dm_messages;
create trigger dm_rate_limit_trg before insert on public.dm_messages
  for each row execute function public.dm_rate_limit();
create index if not exists dm_msg_sender_idx on public.dm_messages (sender, created_at desc);

-- Cập nhật "tin cuối" của cuộc trò chuyện mỗi khi có tin mới
create or replace function public.dm_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.dm_conversations
     set last_message = case new.kind when 'image' then '📷 Hình ảnh' when 'movie' then '🎬 ' || coalesce(new.meta->>'name','Chia sẻ phim') when 'sticker' then new.body else left(new.body, 200) end,
         last_sender = new.sender, last_kind = new.kind, last_at = new.created_at
   where id = new.conversation_id;
  return new;
end $$;
drop trigger if exists dm_after_insert_trg on public.dm_messages;
create trigger dm_after_insert_trg after insert on public.dm_messages
  for each row execute function public.dm_after_insert();

-- Đánh dấu đã xem toàn bộ tin người kia gửi trong 1 cuộc trò chuyện
create or replace function public.dm_mark_read(conv text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.dm_messages set read_at = now()
   where conversation_id = conv and recipient = auth.uid() and read_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- Thả / bỏ cảm xúc
create or replace function public.dm_toggle_reaction(msg uuid, emoji text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb; arr jsonb; me text := auth.uid()::text;
begin
  if char_length(emoji) > 16 then raise exception 'emoji too long'; end if;
  select reactions into r from public.dm_messages where id = msg and auth.uid() in (sender, recipient) for update;
  if not found then raise exception 'not allowed'; end if;
  arr := coalesce(r->emoji, '[]'::jsonb);
  if arr ? me then
    arr := (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements_text(arr) x where x <> me);
  else
    arr := arr || to_jsonb(me);
  end if;
  if jsonb_array_length(arr) = 0 then r := r - emoji; else r := jsonb_set(r, array[emoji], arr); end if;
  update public.dm_messages set reactions = r where id = msg;
  return r;
end $$;

-- Thu hồi tin nhắn (chỉ người gửi)
create or replace function public.dm_unsend(msg uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.dm_messages set deleted = true, body = '', meta = '{}'::jsonb
   where id = msg and sender = auth.uid();
end $$;

revoke all on function public.dm_mark_read(text) from public, anon;
revoke all on function public.dm_toggle_reaction(uuid, text) from public, anon;
revoke all on function public.dm_unsend(uuid) from public, anon;
grant execute on function public.dm_mark_read(text) to authenticated;
grant execute on function public.dm_toggle_reaction(uuid, text) to authenticated;
grant execute on function public.dm_unsend(uuid) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.dm_blocked(uuid, uuid) to authenticated;

-- ─── 4) Quyền truy cập API + Realtime ───────────────────────────────────────
grant select, insert, delete on public.friendships to authenticated;
revoke update on public.friendships from authenticated;
grant update (status, updated_at) on public.friendships to authenticated; -- chỉ được đổi trạng thái, không đổi người
grant select, insert on public.dm_conversations to authenticated;
grant select, insert on public.dm_messages to authenticated;

do $$ begin alter publication supabase_realtime add table public.friendships;      exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.dm_conversations; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.dm_messages;      exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';
