import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Award,
  Bookmark,
  CheckCircle2,
  Cloud,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useLearningStore } from '@/features/learning';
import { Button } from '@/shared/ui';
import { DEMO_ADMIN, DEMO_APPROVED_STUDENT, DEMO_PENDING_STUDENT } from './mock-users';
import { useAuth } from './useAuth';

function GoogleIcon({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

const ACCOUNT_BENEFITS = [
  {
    Icon: Cloud,
    title: 'Đồng bộ đám mây Bài học, Bài tập & Vở Bảng viết Math Ink',
    detail:
      'Tiến độ học phần, vị trí đọc tiếp, giao diện và vở viết vector (nét vẽ, hình 3D, đồ thị) tự động theo bạn xuyên thiết bị.',
  },
  {
    Icon: Trophy,
    title: 'Chinh phục Ngân hàng Đề thi & Trắc nghiệm GDH / PLĐC',
    detail:
      'Đánh dấu câu đề thi tự luận đã giải, bảo toàn Sổ tay câu sai và lịch sử thi thử không lo mất khi đổi trình duyệt.',
  },
  {
    Icon: Bookmark,
    title: 'Tủ Thuật ngữ, Bài yêu thích & Sổ ghi chú xuất Markdown (.md)',
    detail:
      'Ghim thuật ngữ khó, viết ghi chú công thức LaTeX và tải xuống toàn bộ sổ ôn tập hoặc Học bạ tiến độ chỉ với 1 nhấn.',
  },
  {
    Icon: Award,
    title: 'Huy hiệu Học thuật & Tự động gộp dữ liệu Khách',
    detail:
      'Mở khóa 8 danh hiệu học thuật tại /ho-so và tự động gộp toàn bộ dữ liệu làm dở trên máy này ngay khi đăng nhập.',
  },
] as const;

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, signInWithGoogle, setMockUser, isMockMode } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDismiss = () => {
    closeAuthModal();
    useLearningStore.getState().dismissPrompt();
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await signInWithGoogle();
      closeAuthModal();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể kết nối đến Google OAuth';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DialogPrimitive.Root
      open={isAuthModalOpen}
      onOpenChange={(open) => {
        if (!open) handleDismiss();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6 text-[var(--text-main)] shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xs">
                <GraduationCap className="h-6 w-6 text-[var(--accent-os)]" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-os)]/30 bg-[var(--accent-os)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-os)]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Kích hoạt tức thì
              </span>
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Đóng hộp thoại đăng nhập"
                className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </DialogPrimitive.Close>
          </div>

          <DialogPrimitive.Title className="mt-4 font-serif text-xl font-bold tracking-tight text-[var(--text-main)]">
            Đăng nhập Không gian Học viên
          </DialogPrimitive.Title>

          <DialogPrimitive.Description className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            Sử dụng tài khoản Google để kích hoạt ngay đồng bộ đám mây và mở khóa Hồ sơ Học tập cá
            nhân.
          </DialogPrimitive.Description>

          {/* Danh sách 3 lợi ích nổi bật */}
          <ul className="mt-4 space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
            {ACCOUNT_BENEFITS.map(({ Icon, title, detail }) => (
              <li key={title} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-os)]/12 text-[var(--accent-os)]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-main)]">{title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {errorMessage && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="mt-5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-[var(--accent-os)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:opacity-95 focus:ring-2 focus:ring-[var(--accent-os)]/40 focus:outline-none active:scale-[0.98] disabled:opacity-60"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                <GoogleIcon className="h-4 w-4 shrink-0" />
              </span>
              <span>{isSubmitting ? 'Đang kết nối...' : 'Đăng nhập với Google'}</span>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-shell)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-main)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
              <span>Chính sách Học thuật Mở (Quyết định D1):</span>
            </div>
            <p className="mt-1">
              Bạn luôn có thể đọc và tra cứu tự do 100% nội dung lý thuyết, định lý và bài tập mà
              không cần đăng nhập. Khi đăng nhập, dữ liệu bạn vừa học trên trình duyệt này sẽ được
              tự động gộp và đồng bộ an toàn.
            </p>
          </div>

          {(isMockMode || import.meta.env.DEV) && (
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Chuyển nhanh tài khoản mẫu (Kiểm thử & Phát triển):
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    setMockUser(DEMO_ADMIN);
                    closeAuthModal();
                  }}
                >
                  Quản trị viên
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
                  onClick={() => {
                    setMockUser(DEMO_APPROVED_STUDENT);
                    closeAuthModal();
                  }}
                >
                  Học viên duyệt
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs text-amber-700 hover:text-amber-800 dark:text-amber-400"
                  onClick={() => {
                    setMockUser(DEMO_PENDING_STUDENT);
                    closeAuthModal();
                  }}
                >
                  Chờ duyệt
                </Button>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
