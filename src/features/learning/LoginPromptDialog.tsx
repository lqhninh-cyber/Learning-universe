import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  FileEdit,
  LogIn,
  Pin,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth';
import { Button } from '@/shared/ui';
import { type PendingLearningActionType, useLearningStore } from './learning-store';

const ACTION_LABELS: Record<
  PendingLearningActionType,
  {
    readonly title: string;
    readonly description: string;
    readonly Icon: typeof CheckCircle2;
  }
> = {
  complete: {
    title: 'Lưu tiến độ hoàn thành bài học',
    description:
      'Đăng nhập để đánh dấu bài học đã hoàn thành, tính % tiến độ theo từng chương và đồng bộ xuyên thiết bị.',
    Icon: CheckCircle2,
  },
  bookmark: {
    title: 'Lưu vào danh sách bài học yêu thích',
    description:
      'Đăng nhập để lưu các bài học trọng tâm vào Hồ sơ cá nhân, giúp ôn tập nhanh trước kỳ thi trên mọi thiết bị.',
    Icon: Bookmark,
  },
  note: {
    title: 'Ghi chú cá nhân theo bài học',
    description:
      'Đăng nhập để viết nhận xét, ý tưởng chứng minh và xuất toàn bộ Sổ ghi chú ra tệp Markdown (.md).',
    Icon: FileEdit,
  },
  'exam-problem': {
    title: 'Theo dõi tiến độ giải Ngân hàng Đề thi',
    description:
      'Đăng nhập để đánh dấu câu đề thi đã tự giải hoặc cần ôn lại, mở khóa Huy hiệu Chinh phục Đề thi và đồng bộ xuyên thiết bị.',
    Icon: ClipboardCheck,
  },
  glossary: {
    title: 'Lưu vào Tủ Thuật ngữ cá nhân',
    description:
      'Đăng nhập để ghim thuật ngữ khó hoặc đánh dấu đã thuộc, lọc nhanh khi ôn thi và đồng bộ trên mọi thiết bị.',
    Icon: Pin,
  },
};

export function LoginPromptDialog() {
  const pendingAction = useLearningStore((state) => state.pendingPromptAction);
  const dismissPrompt = useLearningStore((state) => state.dismissPrompt);
  const { user, isPending, isAuthModalOpen, openAuthModal } = useAuth();

  // Giữ pendingAction trong store khi chuyển sang AuthModal để sau khi đăng nhập sẽ tự hoàn tất thao tác
  const open = pendingAction !== null && !isAuthModalOpen;
  const meta = pendingAction ? ACTION_LABELS[pendingAction.type] : ACTION_LABELS.complete;
  const IconComponent = isPending ? Clock : meta.Icon;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(isOpen) => !isOpen && dismissPrompt()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6 text-[var(--text-main)] shadow-xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isPending
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'bg-[var(--bg-surface)] text-[var(--accent-os)]'
              }`}
            >
              <IconComponent className="h-5 w-5" aria-hidden="true" />
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Đóng hộp thoại"
                className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </DialogPrimitive.Close>
          </div>

          {isPending ? (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>Tài khoản {user?.email}</span>
              </div>
              <DialogPrimitive.Title className="mt-2 text-lg font-semibold text-[var(--text-main)]">
                Tài khoản của bạn đang chờ phê duyệt
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Tài khoản của bạn đang chờ phê duyệt. Bạn hiện có thể đọc công khai toàn bộ tài liệu
                lý thuyết, định lý và bài tập.
              </DialogPrimitive.Description>
              <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                Tính năng lưu tiến độ, ghi chú cá nhân và bài học yêu thích sẽ được mở khóa tự động
                ngay khi tài khoản được kích hoạt.
              </div>
              <div className="mt-6 flex justify-end">
                <Button variant="subject" size="sm" onClick={dismissPrompt}>
                  Tiếp tục đọc bài học
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogPrimitive.Title className="mt-4 text-lg font-semibold text-[var(--text-main)]">
                {meta.title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {meta.description}
              </DialogPrimitive.Description>

              <div className="mt-4 space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--text-main)]">
                  <Cloud className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
                  <span>Đặc quyền khi đăng nhập (Kích hoạt ngay):</span>
                </div>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Tự động hoàn tất thao tác bạn vừa chọn & đồng bộ xuyên thiết bị.</li>
                  <li>
                    Gộp toàn bộ bài tập, Vở Bảng viết Math Ink, lịch sử thi thử &amp; Sổ tay câu sai
                    trên máy này vào tài khoản.
                  </li>
                  <li>
                    Mở khóa 8 Huy hiệu Học thuật, Tủ Thuật ngữ cá nhân và xuất Sổ ghi chú / Học bạ
                    Markdown (.md) tại /ho-so.
                  </li>
                </ul>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-heritage)]"
                  aria-hidden="true"
                />
                <span>
                  Theo <strong>Quyết định D1</strong>, bạn vẫn luôn có thể đọc miễn phí 100% bài học
                  công khai mà không cần đăng nhập.
                </span>
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" size="sm" onClick={dismissPrompt}>
                  Để sau (Chế độ Khách)
                </Button>
                <Button
                  variant="subject"
                  size="sm"
                  onClick={() => openAuthModal()}
                  className="gap-1.5"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Đăng nhập với Google</span>
                </Button>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
