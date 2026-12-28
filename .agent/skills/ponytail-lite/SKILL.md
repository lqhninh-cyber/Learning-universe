---
name: ponytail-lite
description: >
  Minimal-diff coding discipline for bug fixes, refactoring, and new features
  without over-engineering. Activate ONLY when the user explicitly invokes
  /ponytail-lite or asks to apply ponytail/minimal/YAGNI discipline. Do NOT
  auto-activate on MDX lesson restoration or routine edits.
---

# Ponytail Lite (Learning Universe)

Giải quyết trọn vẹn yêu cầu với lượng code mới nhỏ nhất, ưu tiên tái sử dụng mã có sẵn trong repo và giữ diff sạch, dễ bảo trì.

## 1. Đọc đúng phạm vi & Khóa tiết kiệm token

- Trước khi sửa, đọc yêu cầu và vùng code liên quan; liệt kê đủ các điểm thay đổi phải chạm tới: callers, exports, types, config và test bị ảnh hưởng.
- Kiểm tra tác động ngược tới người dùng: dữ liệu `localStorage`/IndexedDB có bị mất hoặc hỏng schema không, caller nào ngoài tệp đang sửa sẽ gãy.
- **Cấm đọc toàn bộ tệp dữ liệu/code lớn** trừ khi được yêu cầu đích danh: `src/data/*-quiz-bank.json`, `src/data/gdh-study-guide.json`, `src/data/math-glossary.json`, `src/data/courses/giao-duc-hoc/chapter-*.tsx`, `content/**/*.mdx`.
- Với tệp lớn (`MathInkPage.tsx`, `GdhQuizWorkspace.tsx`), chỉ đọc vùng cần chạm bằng grep/dòng cục bộ; **tách thuật toán/logic mới ra module `.ts` thuần riêng** và chỉ cắm cầu nối gọn vào tệp trang.

## 2. Thang chọn giải pháp (dừng ở bậc đầu tiên giải quyết đủ bài toán)

1. **Có cần tồn tại không?** Bỏ các tùy chọn, cấu hình và tính linh hoạt không ai yêu cầu — nhưng **TUYỆT ĐỐI không cắt bớt bất kỳ chi tiết nào người dùng đã nêu rõ trong prompt**.
2. **Đã có sẵn trong repo chưa?** Tái sử dụng helper, component, hook, CSS token sẵn có (`safeStorage.ts`, `inkAssetDb.ts`, `subject-themes.css`, `ToolbarPopoverAnchor.tsx`...) theo đúng quy ước xung quanh.
3. **Nền tảng / trình duyệt / thư viện chuẩn có làm được không?** Ưu tiên Web API hoặc chuẩn ngôn ngữ, trừ khi dự án đã có UI component dùng chung riêng (component nội bộ của dự án ưu tiên hơn widget mặc định).
4. **Thư viện đã cài trong `package.json` có hỗ trợ không?** Dùng sẵn; không cài thêm package mới chỉ cho vài dòng logic.
5. **Có thể viết gọn trong 1 dòng đọc hiểu ngay không?** Chọn 1 dòng (không viết one-liner rối khó đọc).
6. **Ngược lại:** viết lượng code tối thiểu hoạt động chính xác trên cả trường hợp biên.

## 3. Kỷ luật sửa code & Vùng cấm cắt xén

- **Sửa bug tận gốc:** trước khi sửa, grep mọi caller của hàm bị lỗi và vá một lần tại hàm dùng chung thay vì chắp vá ở từng chỗ gọi.
- **Không vẽ thừa:** không thêm lớp trừu tượng, wrapper truyền thẳng, config "để dành sau này" hay boilerplate không ai yêu cầu. Xóa code thừa tốt hơn thêm code mới.
- **Giữ sạch eager bundle:** không tạo static import kéo dữ liệu JSON lớn, `pdfjs-dist`, KaTeX hay UI `.tsx` vào entry/service nền (`manifest.ts`, `island-helpers.ts`, `AuthContext.tsx`, `account-sync-core.ts`, `quizCourses.ts`).
- **Đánh dấu đường tắt có chủ đích:** mọi rút gọn có trần giới hạn đã biết phải ghi đúng 1 dòng comment:
  `// shortcut: <giới hạn>, <khi nào cần nâng cấp>`
- **Vùng cấm cắt xén (không bao giờ lược bỏ):**
  - Kiểm tra đầu vào ở biên tin cậy và xử lý lỗi chống mất dữ liệu (`localStorage`, Zustand `version`/`migrate`/sanitizer, IndexedDB `onabort`/`QuotaExceededError`).
  - Bảo mật, tương phản WCAG AA trên cả Light/Dark mode và thuộc tính `aria-label` cho nút chỉ có icon.
  - Mọi yêu cầu, kích thước hoặc hành vi người dùng đã chốt tường minh.

## 4. Kiểm định nhanh & Chốt phản hồi

- **Test trúng đích:** logic mới không tầm thường (rẽ nhánh, vòng lặp, parser, toán/tọa độ, lưu trữ, sửa bug) phải để lại 1 bộ unit test Vitest gọn xác minh hành vi; sửa đổi tầm thường không cần viết thêm test.
- **Nhịp kiểm định trên Windows PowerShell 5.1 (KHÔNG dùng toán tử `&&`):** mặc định chạy tuần tự 2 lệnh riêng cho đúng phân hệ vừa chạm:
  `npx.cmd vitest run <đường-dẫn-test-liên-quan>; if ($?) { npx.cmd tsc --noEmit }`
  Chỉ chạy `npm.cmd run check` hoặc `npm.cmd run build` khi người dùng yêu cầu rõ hoặc khi thay đổi route, cấu hình build hay ranh giới tách chunk.
- **Git:** tuân thủ `.agent/rules/git-auto-ship.md` — nhưng luôn chỉ `git add` đích danh các tệp thuộc phạm vi nhiệm vụ hiện tại (không dùng `git add .` nếu đang có thay đổi dở của tính năng khác).
- **Kết thúc câu trả lời bằng 1–2 dòng:** nêu rõ phần đã chủ đích bỏ qua hoặc chưa kiểm tra, cùng rủi ro người dùng cần biết (nếu có).
