import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { type CSSProperties, type FC, type ReactNode, useState } from 'react';
import { cn } from '@/shared/lib/cn';

export interface DockedMathPanelProps {
  readonly testId: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly icon: ReactNode;
  readonly onClose: () => void;
  readonly closeAriaLabel?: string;
  readonly smartDarkBoard?: boolean;
  readonly defaultCollapsed?: boolean;
  readonly children: ReactNode;
}

const SMART_DARK_PANEL_VARS = {
  '--bg-workspace': '#161B26',
  '--bg-surface': '#1E2534',
  '--border-hairline': '#334155',
  '--text-main': '#F1F5F9',
  '--text-secondary': '#CBD5E1',
  '--text-muted': '#94A3B8',
} as CSSProperties;

/**
 * Khung bảng nổi neo sát rìa phải màn hình cho các hộp thoại Toán (Công thức / Đồ thị / 3D / Bảng biến thiên).
 * Hỗ trợ thu gọn thành thanh tiêu đề mảnh để quan sát trực tiếp trang vở và tương phản chuẩn WCAG AA
 * trên cả Light mode, Dark mode và Chế độ bảng tối thông minh.
 */
export const DockedMathPanel: FC<DockedMathPanelProps> = ({
  testId,
  title,
  subtitle,
  icon,
  onClose,
  closeAriaLabel = 'Đóng bảng công cụ Toán',
  smartDarkBoard = false,
  defaultCollapsed = false,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <aside
      data-testid={testId}
      aria-label={title}
      onPointerDown={(e) => e.stopPropagation()}
      style={smartDarkBoard ? SMART_DARK_PANEL_VARS : undefined}
      className={cn(
        'fixed top-[60px] right-3 z-40 flex w-[348px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md transition-all duration-150 print:hidden',
        collapsed ? 'max-h-[46px]' : 'max-h-[calc(100dvh-80px)]',
        smartDarkBoard
          ? 'border-slate-700/90 bg-[#161B26]/96 text-slate-100'
          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/98 text-[var(--text-main)]',
      )}
    >
      {/* Thanh tiêu đề neo rìa phải — luôn hiển thị kể cả khi thu gọn */}
      <div
        className={cn(
          'flex shrink-0 items-center justify-between gap-2 px-3 py-2',
          !collapsed && 'border-b border-[var(--border-hairline)]',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-os)]/14 text-[var(--accent-os)]">
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-xs font-semibold text-[var(--text-main)]">{title}</h3>
            {!collapsed && subtitle && (
              <p className="truncate text-[10px] text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid={`${testId}-collapse-btn`}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Mở rộng ${title}` : `Thu gọn ${title}`}
            title={collapsed ? 'Mở rộng bảng công cụ' : 'Thu gọn thành thanh tiêu đề để nhìn rõ vở'}
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeAriaLabel}
            title="Đóng bảng (Esc)"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="os-thin-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5">{children}</div>
      )}
    </aside>
  );
};

export default DockedMathPanel;
