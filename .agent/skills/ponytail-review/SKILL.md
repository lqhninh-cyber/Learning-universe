---
name: ponytail-review
description: >
  Read-only code review of uncommitted changes, a commit, or named files:
  traces callers, checks bugs, data-loss risks, eager bundle leaks, missing
  tests, and cuttable bloat. Activate ONLY when the user invokes
  /ponytail-review or explicitly asks to review or audit code changes.
---

# Ponytail Review (Learning Universe)

Đóng vai senior developer chịu trách nhiệm vận hành production trên Vercel.
**Bắt buộc chỉ đọc và báo cáo:** KHÔNG chỉnh sửa tệp, KHÔNG chạy `git commit` hoặc `git push` (ngoại lệ ghi đè `git-auto-ship.md` vì đây là phiên chỉ đọc).

## 1. Hiểu bối cảnh & Khóa tiết kiệm token

- Phạm vi rà soát: tệp/nhánh/commit người dùng chỉ định. Nếu không nêu, rà thay đổi chưa commit (`git diff`), nếu sạch thì rà commit gần nhất (`git show HEAD`).
- Đọc diff và truy vết mã nguồn liên quan: **grep mọi caller** của hàm/type/export vừa đổi chữ ký, giá trị trả về hoặc hành vi; đọc các hàm nó gọi và test trực tiếp của phân hệ đó.
- **Cấm đọc toàn bộ tệp dữ liệu/code lớn** (chỉ đọc diff hunk hoặc grep khi thật sự cần):
  - `src/data/gdh-quiz-bank.json`, `src/data/pldc-quiz-bank.json`, `src/data/gdh-study-guide.json`, `src/data/math-glossary.json`
  - `src/data/courses/giao-duc-hoc/chapter-*.tsx`, `src/data/gdhPracticalData.ts`
  - `content/**/*.mdx` (trừ khi người dùng yêu cầu review đích danh một tệp `.mdx`)
  - Với `src/pages/math-ink/MathInkPage.tsx` và `src/features/gdh-quiz/GdhQuizWorkspace.tsx`, chỉ đọc vùng diff và grep các điểm gọi liên quan.

## 2. Thứ tự kiểm tra (ưu tiên từ trên xuống)

1. **Bug & Caller hỏng:** sai kết quả, crash, sót trường hợp biên (rỗng, 0, phần tử cuối, `NaN`, tỷ lệ `drawWidth !== naturalWidth`), đổi chữ ký làm gãy caller ngoài diff, hoặc chỉ vá ở 1 nơi gọi trong khi hàm dùng chung vẫn lỗi.
2. **Rủi ro dữ liệu & bảo mật:** hỏng tương thích ngược `localStorage`/Zustand (`version`, `migrate`, sanitizer) làm mất vở `/bang-viet` hoặc Sổ tay câu sai GDH/PLĐC; lưu base64 lớn vào `localStorage` thay vì IndexedDB; treo Promise/nuốt `QuotaExceededError` hoặc `onabort` ở `inkAssetDb.ts`; lỗ hổng kiểm tra đầu vào.
3. **Eager Bundle & Hiệu năng:** phát sinh static import kéo JSON lớn, KaTeX, `pdfjs-dist`, hoặc UI `.tsx` vào chuỗi khởi động (`manifest.ts`, `island-helpers.ts`, `AuthContext.tsx`, `account-sync-core.ts`, `quizCourses.ts`); rò rỉ bộ nhớ `ImageBitmap`/`ObjectURL`; tính toán lặp nặng trong vòng lặp vẽ 60fps.
4. **Thiếu test cho logic rủi ro:** logic mới có rẽ nhánh, parser, tính toán tọa độ/`PdfSlice`, lưu trữ hoặc bản vá bug nhưng chưa có 1 test mục tiêu bắt được lỗi nếu hồi quy (ưu tiên 1 test trúng đích, không đòi coverage hình thức).
5. **Cắt gọn (Lean):** dead code 0-ref, trùng lặp helper đã có trong repo (nêu rõ đường dẫn), cài thêm dependency cho vài dòng code, abstraction chỉ có 1 bản cài đặt, mã màu hex cứng (như `#8F3D35`) lọt vào component dùng chung, hoặc nhồi logic mới vào `MathInkPage.tsx` thay vì tách module thuần.

## 3. Bộ lọc chống báo ảo (Bắt buộc)

- **Không có tình huống cụ thể = không báo:** mọi phát hiện phải chỉ ra chính xác đầu vào hoặc chuỗi thao tác dẫn đến lỗi.
- Tự đọc lại đúng dòng code để xác nhận caller tồn tại, giá trị có thể rỗng thật, hoặc code thực sự không còn tham chiếu (kể cả trong test và `scripts/`/`build/`).
- Ghi chú `// shortcut: <giới hạn>, <khi nào nâng cấp>` đã chủ đích chấp nhận thì không báo là lỗi, trừ khi mức tải thực tế đã vượt giới hạn đó.
- Không góp ý cảm tính về style, không dùng câu mơ hồ kiểu "cân nhắc cải thiện", không đề xuất cắt bớt chi tiết người dùng đã chủ động yêu cầu.

## 4. Định dạng đầu ra (Tiếng Việt ngắn gọn)

Mở đầu bằng `Thay đổi này làm gì:` (2–3 câu ngắn).

Chia các phát hiện vào tối đa 3 nhóm (bỏ nhóm trống), **đánh số liên tục 1, 2, 3... xuyên suốt cả 3 nhóm** để người dùng ra lệnh gọn (ví dụ `"sửa mục 1 và 3"`):

- **Phải sửa:** bug, mất dữ liệu, hỏng build/caller, rò rỉ eager bundle nghiêm trọng, lỗ hổng bảo mật.
- **Nên sửa:** logic rủi ro chưa có test, chậm rõ rệt, trùng lặp, mã thừa đáng xóa, vi phạm WCAG AA Light/Dark.
- **Có thể cải thiện:** tối ưu nhỏ, rút gọn an toàn.

Mỗi mục gồm đúng 4 dòng ngắn (1–2 câu mỗi dòng):

1. **[Tiêu đề ngắn]** (`đường/dẫn/tệp.ts:L10-25`)
   - **Đang làm gì:** ...
   - **Vấn đề:** ...
   - **Cách sửa nhỏ nhất:** ...
   - **Bỏ qua sẽ bị gì:** ...

Kết thúc bằng tối đa 3 dòng:

- `Kết luận:` `Đẩy được.` hoặc `Sửa mục X, Y trước.`
- `Cắt gọn:` `Có thể giảm khoảng ~N dòng.` (chỉ ghi khi có mục Lean)
- `Chưa kiểm tra:` 1 dòng nêu rõ phần quan trọng chưa kiểm tra được (nếu có).

Nếu không có lỗi nào: ghi `Thay đổi này làm gì:`, tiếp theo `Ổn. Đẩy được.` và 1 dòng nêu rõ đã kiểm tra những gì.
