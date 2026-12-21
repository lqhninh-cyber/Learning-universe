-- ==============================================================================
-- Learning Universe — Nâng cấp Đặc quyền Tài khoản & Đồng bộ Đám mây Toàn diện
-- File: supabase/migrations/20261221_account_benefits_upgrade.sql
--
-- Thay đổi chính:
-- 1. Tự động kích hoạt (status = 'approved') ngay cho tài khoản mới để học viên
--    sử dụng ngay đặc quyền đồng bộ mà không bị kẹt chờ duyệt thủ công.
-- 2. Tạo bảng `public.user_account_sync` lưu đồng bộ xuyên thiết bị:
--    - Trạng thái bài tập tự luận (`exercise_status`)
--    - Vị trí bài đọc gần nhất theo môn & toàn hệ thống (`last_visited_*`)
--    - Tiến độ trắc nghiệm, Sổ tay câu sai & Lịch sử thi thử GDH / PLĐC (`quiz_states`)
--    - Cài đặt trình đọc & giao diện (`reading_settings`)
--    - Bố cục Dashboard & lịch ôn tập ngắt quãng (`dashboard_layout`, `reviewed_lessons`)
-- ==============================================================================

-- 1. Tự động kích hoạt tài khoản mới (status default = 'approved')
alter table public.profiles
  alter column status set default 'approved';

-- Duyệt tự động các tài khoản đang ở trạng thái chờ duyệt trước đó (nếu có)
update public.profiles
set status = 'approved',
    updated_at = now()
where status = 'pending';

-- Cập nhật trigger tạo hồ sơ mới để kích hoạt ngay quyền Học viên
create or replace function public.handle_new_user()
returns trigger as $$
declare
  v_full_name text;
  v_avatar_url text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(new.email, '@', 1)
  );
  v_avatar_url := coalesce(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture',
    ''
  );

  insert into public.profiles (id, email, full_name, avatar_url, role, status)
  values (
    new.id,
    new.email,
    v_full_name,
    v_avatar_url,
    'student',
    'approved'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    status = case
      when public.profiles.status = 'pending' then 'approved'
      else public.profiles.status
    end;

  return new;
end;
$$ language plpgsql security definer;

-- 2. Bảng đồng bộ trạng thái học tập mở rộng (1 dòng / tài khoản)
create table if not exists public.user_account_sync (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  exercise_status jsonb not null default '{}'::jsonb,
  last_visited_by_subject jsonb not null default '{}'::jsonb,
  last_visited_global jsonb,
  quiz_states jsonb not null default '{}'::jsonb,
  reading_settings jsonb not null default '{}'::jsonb,
  dashboard_layout jsonb,
  reviewed_lessons jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace trigger set_user_account_sync_updated_at
before update on public.user_account_sync
for each row
execute function public.handle_updated_at();

-- 3. Row Level Security (RLS) — Mỗi học viên chỉ đọc/ghi dữ liệu của chính mình
alter table public.user_account_sync enable row level security;

drop policy if exists "account_sync_owner_all" on public.user_account_sync;

create policy "account_sync_owner_all"
on public.user_account_sync for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
