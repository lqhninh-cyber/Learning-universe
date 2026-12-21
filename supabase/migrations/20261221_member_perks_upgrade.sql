-- ==============================================================================
-- Learning Universe — Mở rộng Quyền lợi Tài khoản Học viên (Giai đoạn 2)
-- File: supabase/migrations/20261221_member_perks_upgrade.sql
--
-- Bổ sung 3 cột đồng bộ đám mây vào `public.user_account_sync`:
-- 1. `exam_problem_status`: Trạng thái tự giải bài toán trong Ngân hàng Đề thi
--    (`problemId -> 'review' | 'done'`)
-- 2. `glossary_mastery`: Tủ Thuật ngữ cá nhân (`termId -> 'pinned' | 'mastered'`)
-- 3. `ink_workspace`: Vở Bảng viết Math Ink (thư mục & trang vector nét vẽ/3D/đồ thị)
-- ==============================================================================

alter table public.user_account_sync
  add column if not exists exam_problem_status jsonb not null default '{}'::jsonb,
  add column if not exists glossary_mastery jsonb not null default '{}'::jsonb,
  add column if not exists ink_workspace jsonb;
