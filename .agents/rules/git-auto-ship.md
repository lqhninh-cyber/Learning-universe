---
trigger: always_on
description: Quy tắc tự động commit cô lập và push an toàn sau khi vượt qua toàn bộ cổng kiểm định
---

# Quy tắc tự động Commit & Push an toàn (`git-auto-ship`)

Áp dụng bắt buộc ở cuối **mọi lượt làm việc có chỉnh sửa/tạo/xóa tệp** trong kho mã nguồn:

1. **Điều kiện bỏ qua (KHÔNG commit/push):**
   - Tác vụ chỉ đọc, hỏi đáp hoặc khảo sát không làm thay đổi tệp nào trong repo.
   - Người dùng ghi rõ `no-commit` trong prompt (bỏ qua cả commit và push); hoặc ghi rõ `no-push` (chỉ commit cục bộ sau khi đạt cổng kiểm định, không push).
   - Bất kỳ lệnh kiểm định nào thất bại hoặc phát hiện tệp tạm chưa được dọn sạch.

2. **Cổng kiểm định bắt buộc trước khi commit:**
   - Nếu lượt có chỉnh sửa tệp trong `content/`: bắt buộc PASS `node scripts/audit-mdx-katex.mjs` với `0` lỗi.
   - Luôn bắt buộc PASS cả `npm.cmd run check` và `npm.cmd run build` với `0` lỗi (trên Windows PowerShell 5.1 chạy tuần tự và kiểm tra `$LASTEXITCODE -eq 0`).

3. **Cơ chế Staging cô lập (CẤM `git add .` / `git add -A` mù):**
   - Chạy `git status --short` để rà soát toàn bộ thay đổi trước khi stage.
   - Chỉ `git add -- <path...>` đích danh các tệp do lượt hiện tại tạo/sửa (bao gồm tệp đồng bộ sinh tự động như `content.lock.json`, `glossaryBacklinks.json`).
   - Tuyệt đối **KHÔNG** stage: `.env*`, khóa bí mật, tệp tạm `verify_*.py`, ảnh PNG/PDF ngoài phạm vi, hoặc tệp đang sửa dở từ luồng khác.

4. **Quy chuẩn Commit & Nhịp Push chống spam Vercel:**
   - Dùng Conventional Commits 1 dòng súc tích: `content(<scope>): ...`, `feat(<scope>): ...`, `fix(<scope>): ...`, `chore(<scope>): ...`.
   - **Tự động `git commit` + `git push origin HEAD`:** Khi hoàn thành trọn gói 1 bài học, 1 tính năng UI, 1 bản vá lỗi hoặc lượt kiểm toán (trừ khi người dùng ghi `no-push` / `no-commit`).
   - **Chỉ `git commit` (CHƯA push):** Khi lượt hiện tại là bước trung gian chưa xong bài (ví dụ Phần A / B1 trong bài tách nhiều nhịp) nhằm tiết kiệm lượt build Vercel; tự động `git push origin HEAD` toàn bộ ở lượt chốt bài đó (trừ khi người dùng ghi rõ `push-now`).

5. **Quy tắc chống phá hủy lịch sử Git:**
   - **CẤM tuyệt đối** `--force`, `--force-with-lease`, `git reset --hard`, `git push -f`, hoặc tự chỉnh sửa `.git/config`.
   - Nếu `git push` bị từ chối do lệch remote hoặc hết hạn credential, dừng ngay, giữ nguyên commit cục bộ và báo chính xác nguyên nhân để người dùng xử lý.
