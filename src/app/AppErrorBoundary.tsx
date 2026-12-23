import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';

function extractErrorMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${error.status} ${error.statusText || 'Lỗi điều hướng'}`.trim();
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error;
  }
  return 'Đã xảy ra sự cố không mong muốn trong quá trình hiển thị trang.';
}

function isChunkLoadFailure(error: unknown): boolean {
  const message = extractErrorMessage(error).toLowerCase();
  return (
    message.includes('failed to fetch dynamically imported module') ||
    message.includes('importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('loading chunk') ||
    message.includes('mime type')
  );
}

async function clearRuntimeCachesAndReload(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister()));
    }
  } catch {
    // Bỏ qua nếu môi trường chặn API bộ nhớ đệm
  }
  window.location.reload();
}

interface ErrorRecoveryViewProps {
  readonly error: unknown;
  readonly onReset?: () => void;
}

export function ErrorRecoveryView({ error, onReset }: ErrorRecoveryViewProps) {
  const isChunkError = isChunkLoadFailure(error);
  const errorMessage = extractErrorMessage(error);

  const handleReload = () => {
    if (isChunkError) {
      void clearRuntimeCachesAndReload();
      return;
    }
    if (onReset) {
      onReset();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  const handleGoHome = () => {
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  return (
    <div
      role="alert"
      data-testid="app-error-boundary-fallback"
      className="flex min-h-screen w-full items-center justify-center bg-[var(--bg-workspace,#EEF1EE)] px-4 py-12 text-[var(--text-main,#17332C)]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline,#D5DDD9)] bg-[var(--bg-surface,#FFFFFF)] p-6 shadow-lg sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8F3D35]/25 bg-[#FBF4F3] text-[#8F3D35] dark:border-[#DF7B70]/30 dark:bg-[#2A1816] dark:text-[#F29B91]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <h1 className="font-serif text-xl font-bold text-[var(--text-main,#17332C)]">
              {isChunkError
                ? 'Ứng dụng vừa được cập nhật phiên bản mới'
                : 'Không thể hiển thị trang hiện tại'}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary,#475A54)]">
              {isChunkError
                ? 'Tài nguyên cũ trong bộ nhớ đệm trình duyệt không còn khớp với bản triển khai mới. Hãy tải lại để làm mới toàn bộ tệp ứng dụng.'
                : 'Hệ thống vừa phát hiện lỗi hiển thị ngoài dự kiến. Tiến độ học tập của bạn vẫn được bảo toàn; bạn có thể tải lại trang hoặc quay về Trang chủ.'}
            </p>
          </div>
        </div>

        <details className="mt-4 rounded-xl border border-[var(--border-hairline,#D5DDD9)] bg-[var(--bg-workspace,#F6F8F7)] px-3.5 py-2.5 text-xs text-[var(--text-secondary,#475A54)]">
          <summary className="cursor-pointer font-semibold text-[var(--text-main,#17332C)]">
            Chi tiết kỹ thuật
          </summary>
          <p className="mt-2 font-mono break-words">{errorMessage}</p>
        </details>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="error-boundary-reload-btn"
            onClick={handleReload}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0F7656] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D664A] focus-visible:ring-2 focus-visible:ring-[#0F7656] focus-visible:outline-none"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isChunkError ? 'Tải lại phiên bản mới' : 'Tải lại trang'}</span>
          </button>

          <button
            type="button"
            data-testid="error-boundary-home-btn"
            onClick={handleGoHome}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline,#D5DDD9)] bg-[var(--bg-workspace,#F6F8F7)] px-4 py-2 text-sm font-semibold text-[var(--text-main,#17332C)] transition-colors hover:border-[var(--border-strong,#A6B5AF)] focus-visible:ring-2 focus-visible:ring-[#0F7656] focus-visible:outline-none"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Về trang chủ</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly hasError: boolean;
  readonly error: unknown;
}

/**
 * Ranh giới bắt lỗi cấp ứng dụng: chặn tuyệt đối tình trạng trắng trang khi phát sinh lỗi runtime.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  public override state: AppErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (import.meta.env.MODE !== 'test') {
      console.error('[Learning Universe] Lỗi runtime chưa được bắt:', error, errorInfo);
    }
  }

  private readonly handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorRecoveryView error={this.state.error} onReset={this.handleReset} />;
    }
    return this.props.children;
  }
}

export function RouteErrorBoundary() {
  const error = useRouteError();
  return <ErrorRecoveryView error={error} />;
}
