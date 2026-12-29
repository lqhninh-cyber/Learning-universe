import { Keyboard, X } from 'lucide-react';
import { type FC, useEffect } from 'react';
import { cn } from '@/shared/lib/cn';

export interface InkShortcutGuideModalProps {
  readonly open: boolean;
  readonly smartDarkBoard?: boolean;
  readonly onClose: () => void;
}

const SHORTCUT_SECTIONS: ReadonlyArray<{
  readonly title: string;
  readonly items: ReadonlyArray<{ readonly keys: string; readonly desc: string }>;
}> = [
  {
    title: 'Viết tay & Chuyển công cụ nhanh',
    items: [
      { keys: '1 / P · 2 · 3', desc: 'Đổi nhanh Bút mực · Bút dạ quang · Bút nét đứt' },
      { keys: 'E', desc: 'Chọn Tẩy (bấm lần 2 đảo Tẩy nguyên nét ↔ Tẩy từng phần)' },
      { keys: '[ / ]', desc: 'Giảm / tăng nhanh cỡ ngòi bút hoặc kích thước đầu tẩy' },
      { keys: 'H · T', desc: 'Bàn tay kéo trang (H) · Chèn chữ/công thức tại điểm bấm (T)' },
      {
        keys: 'Vẽ + Giữ 0.45s',
        desc: 'Tự nắn nét tay thành Đoạn thẳng, Tròn, Elip, Tam giác, Chữ nhật',
      },
      { keys: 'Space + Kéo', desc: 'Trượt (Pan) mặt giấy nhanh khi đang cầm bất kỳ công cụ nào' },
      { keys: 'Ctrl + Lăn chuột', desc: 'Thu phóng mượt 60fps neo đúng tâm con trỏ (35% – 300%)' },
      {
        keys: 'Ctrl+Z / Ctrl+Y',
        desc: 'Hoàn tác / Làm lại (bảo toàn lịch sử riêng cho từng trang)',
      },
    ],
  },
  {
    title: 'Chọn hợp nhất & Clipboard liên trang',
    items: [
      { keys: 'V', desc: 'Khoanh chọn Lasso đa đối tượng (Nét + KaTeX + Đồ thị + 3D + Sơ đồ)' },
      { keys: 'Ctrl+C / Ctrl+X', desc: 'Sao chép / Cắt toàn bộ cụm đối tượng đang chọn' },
      { keys: 'Ctrl+V', desc: 'Dán cụm đối tượng sang trang bất kỳ hoặc dán ảnh từ Clipboard' },
      {
        keys: 'Ctrl+] / Ctrl+[',
        desc: 'Đưa hình chèn lên lớp trên cùng / đẩy xuống lớp dưới cùng',
      },
      { keys: 'Ctrl+D / Delete', desc: 'Nhân bản nhanh tại chỗ hoặc xóa trọn cụm đang chọn' },
    ],
  },
  {
    title: 'Công cụ Toán học 1 chạm',
    items: [
      {
        keys: 'Alt+P',
        desc: 'Chèn nhanh một hoặc nhiều ảnh đề bài (Cắt, Hòa trộn giấy, Khóa nền)',
      },
      { keys: 'Alt+F', desc: 'Mở khung soạn thảo Công thức Toán KaTeX (Khung đáp số / Callout)' },
      { keys: 'Alt+G', desc: 'Bật / tắt thanh Dựng hình động kiểu GeoGebra' },
      { keys: 'Alt+D', desc: 'Đồ thị hàm số f(x) (cực trị, tiệm cận, tiếp tuyến x₀, tích phân)' },
      { keys: 'Alt+3', desc: 'Hình học không gian 3D & Mặt phẳng thiết diện' },
      { keys: 'Alt+B', desc: 'Bảng biến thiên & Bảng xét dấu' },
      {
        keys: 'Alt+I',
        desc: 'Ứng dụng Tích phân (S phẳng, Riemann, Tròn xoay 3D & Thiết diện S(x))',
      },
      {
        keys: 'Alt+H · Shift+Kéo',
        desc: 'Hình 2D, Oxy, Trục số, Ngoặc { (giữ Shift bắt góc 15° / tỉ lệ 1:1)',
      },
    ],
  },
  {
    title: 'Sư phạm, Trình chiếu & Tệp vở',
    items: [
      { keys: 'L', desc: 'Bút Laser trình chiếu tự tan sau 1.2 giây' },
      { keys: 'S', desc: 'Cắt lát đề PDF chèn / thu khoảng trống làm bài (PdfSlice)' },
      { keys: 'Alt+R', desc: 'Bật / tắt Màn che bài giảng mở từng bước chứng minh' },
      { keys: 'Ctrl+B', desc: 'Mở ngăn kéo Thư mục, Lưu/Mở tệp vở .luink & Xuất PDF' },
    ],
  },
];

export const InkShortcutGuideModal: FC<InkShortcutGuideModalProps> = ({
  open,
  smartDarkBoard = false,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng tra cứu phím tắt và cử chỉ Bảng viết"
      data-testid="ink-shortcut-guide-modal"
      onClick={onClose}
      className="fixed inset-0 z-55 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-5 shadow-2xl',
          smartDarkBoard
            ? 'border-slate-700 bg-[#1B222D] text-slate-100'
            : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
        )}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4.5 w-4.5 text-[var(--accent-os)]" aria-hidden="true" />
            <h2 className="text-sm font-bold">Phím tắt & Thao tác nhanh trên Bảng viết</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg opacity-75 hover:bg-[var(--bg-surface)] hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {SHORTCUT_SECTIONS.map((sec) => (
            <div key={sec.title} className="space-y-2">
              <h3 className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--accent-os)] uppercase">
                {sec.title}
              </h3>
              <div className="space-y-1.5">
                {sec.items.map((it) => (
                  <div
                    key={it.keys}
                    className={cn(
                      'flex items-start justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs',
                      smartDarkBoard
                        ? 'border-slate-700/80 bg-slate-800/60'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/65',
                    )}
                  >
                    <span className="leading-snug opacity-90">{it.desc}</span>
                    <kbd
                      className={cn(
                        'shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap',
                        smartDarkBoard
                          ? 'border-slate-600 bg-slate-900 text-sky-300'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
                      )}
                    >
                      {it.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
