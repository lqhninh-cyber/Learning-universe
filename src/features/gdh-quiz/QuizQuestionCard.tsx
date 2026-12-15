import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkMinus,
  CheckCircle2,
  Flag,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { type FC } from 'react';
import { cn } from '@/shared/lib/cn';
import { OPTION_LETTERS } from './quizEngine';
import type { GdhOptionIndex, PreparedQuizQuestion } from './types';

export interface QuizQuestionCardProps {
  readonly question: PreparedQuizQuestion;
  readonly questionNumber: number;
  readonly totalQuestions: number;
  readonly selectedOption: GdhOptionIndex | null;
  /** Hiển thị đúng/sai, giải thích, huy hiệu hiệu đính và cảnh báo câu cắm cờ. */
  readonly revealAnswer: boolean;
  /** Cho phép đổi đáp án (true khi đang làm Thi thử chưa nộp, hoặc chưa chọn ở Luyện tập). */
  readonly canSelect: boolean;
  readonly onSelectOption: (optionIndex: GdhOptionIndex) => void;
  /** Chế độ Thi thử: gắn cờ xem lại câu hiện tại trên bảng 1–50. */
  readonly isMarkedForReview?: boolean;
  readonly onToggleMarkForReview?: () => void;
  /** Chế độ Luyện tập: làm lại câu hiện tại. */
  readonly onRetryQuestion?: () => void;
  /** Trạng thái trong Sổ tay câu hay sai. */
  readonly isInWrongBook?: boolean;
  readonly wrongRecoveryStreak?: number;
  readonly justGraduatedFromWrongBook?: boolean;
  readonly onRemoveFromWrongBook?: () => void;
}

export const QuizQuestionCard: FC<QuizQuestionCardProps> = ({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  revealAnswer,
  canSelect,
  onSelectOption,
  isMarkedForReview = false,
  onToggleMarkForReview,
  onRetryQuestion,
  isInWrongBook = false,
  wrongRecoveryStreak = 0,
  justGraduatedFromWrongBook = false,
  onRemoveFromWrongBook,
}) => {
  const isAnswered = selectedOption !== null;
  const isUserCorrect = isAnswered && selectedOption === question.answerIndex;
  const correctLetter = OPTION_LETTERS[question.answerIndex];
  const originalLetter = OPTION_LETTERS[question.originalAnswerIndex];

  return (
    <article
      data-testid="gdh-quiz-question-card"
      data-question-id={question.id}
      aria-label={`Câu hỏi ${questionNumber} trên ${totalQuestions}`}
      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-5 shadow-xs transition-colors sm:p-7"
    >
      {/* Hàng siêu dữ liệu câu hỏi */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-[#8F3D35]/12 px-2.5 py-1 font-mono text-xs font-bold text-[#8F3D35] tabular-nums dark:bg-[#DF7B70]/16 dark:text-[#F29B91]">
            Câu {questionNumber}/{totalQuestions}
          </span>

          <span className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--text-main)]">
            ND{question.part} · {question.clo}
          </span>

          <span className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
            Tầng {question.tier}
          </span>

          {question.isFinalFocus && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-600/30 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/12 dark:text-amber-200">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Trọng tâm A2.4</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {question.sourceExam} · Câu {question.sourceQuestion} ({question.id})
          </span>

          {onToggleMarkForReview && (
            <button
              type="button"
              data-testid="toggle-review-flag-btn"
              onClick={onToggleMarkForReview}
              aria-pressed={isMarkedForReview}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]',
                isMarkedForReview
                  ? 'border-amber-600 bg-amber-500/15 text-amber-900 dark:border-amber-400 dark:bg-amber-400/18 dark:text-amber-200'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
              )}
            >
              <Flag
                className={cn('h-3.5 w-3.5 shrink-0', isMarkedForReview && 'fill-current')}
                aria-hidden="true"
              />
              <span>{isMarkedForReview ? 'Đã cắm cờ xem lại' : 'Cắm cờ xem lại'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Dải trạng thái Sổ tay câu hay sai (nếu có) */}
      {(isInWrongBook || justGraduatedFromWrongBook) && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          {justGraduatedFromWrongBook ? (
            <span
              data-testid="wrong-book-graduated-banner"
              className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E4A] dark:text-[#6EE7B7]"
            >
              <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đã tự động gỡ khỏi Sổ tay câu hay sai (làm đúng 2 lần liên tiếp).</span>
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                <BookmarkCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#8F3D35] dark:text-[#DF7B70]"
                  aria-hidden="true"
                />
                <span>
                  Đang lưu trong Sổ tay câu hay sai · Chuỗi đúng liên tiếp:{' '}
                  <strong className="font-mono text-[var(--text-main)]">
                    {wrongRecoveryStreak}/2
                  </strong>
                </span>
              </span>

              {onRemoveFromWrongBook && (
                <button
                  type="button"
                  data-testid="remove-wrong-book-btn"
                  onClick={onRemoveFromWrongBook}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                >
                  <BookmarkMinus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Gỡ khỏi sổ tay</span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Nội dung dẫn câu hỏi */}
      <div className="mt-5">
        <h2 className="text-base leading-relaxed font-semibold text-[var(--text-main)] sm:text-[17.5px] sm:leading-[1.65]">
          {question.question}
        </h2>
      </div>

      {/* 4 Phương án A / B / C / D */}
      <div
        role="radiogroup"
        aria-label={`Các phương án trả lời câu ${questionNumber}`}
        className="mt-5 space-y-2.5"
      >
        {([0, 1, 2, 3] as const).map((optIdx) => {
          const letter = OPTION_LETTERS[optIdx];
          const optionText = question.options[optIdx];
          const isSelected = selectedOption === optIdx;
          const isCorrectOption = question.answerIndex === optIdx;

          let cardStateClass =
            'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:-translate-y-[1px] hover:border-[var(--border-strong)] hover:bg-[var(--bg-workspace)]';
          let badgeStateClass =
            'border-[var(--border-strong)] bg-[var(--bg-workspace)] text-[var(--text-main)]';

          if (revealAnswer) {
            if (isCorrectOption) {
              cardStateClass =
                'border-[#1B5E4A] bg-[#1B5E4A]/[0.08] text-[var(--text-main)] dark:border-[#52B394] dark:bg-[#52B394]/[0.14]';
              badgeStateClass =
                'border-[#1B5E4A] bg-[#1B5E4A] text-white dark:border-[#52B394] dark:bg-[#52B394] dark:text-[#0D1110]';
            } else if (isSelected) {
              cardStateClass =
                'border-[#8F3D35] bg-[#8F3D35]/[0.08] text-[var(--text-main)] dark:border-[#DF7B70] dark:bg-[#DF7B70]/[0.14]';
              badgeStateClass =
                'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#0D1110]';
            } else {
              cardStateClass =
                'border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 text-[var(--text-secondary)] opacity-85';
              badgeStateClass =
                'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-muted)]';
            }
          } else if (isSelected) {
            cardStateClass =
              'border-[var(--accent-os)] bg-[var(--accent-os)]/[0.08] text-[var(--text-main)] ring-1 ring-[var(--accent-os)] dark:bg-[var(--accent-os)]/[0.16]';
            badgeStateClass = 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white';
          }

          return (
            <button
              key={letter}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={!canSelect}
              data-testid={`quiz-option-${letter}`}
              onClick={() => {
                if (canSelect) {
                  onSelectOption(optIdx);
                }
              }}
              className={cn(
                'group flex min-h-12 w-full items-start gap-3.5 rounded-xl border px-4 py-3 text-left text-sm leading-relaxed transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none sm:text-[15px]',
                canSelect ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default',
                cardStateClass,
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors',
                  badgeStateClass,
                )}
              >
                {letter}
              </span>

              <span className="min-w-0 flex-1 pt-0.5">{optionText}</span>

              {revealAnswer && isCorrectOption && (
                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1B5E4A]/15 px-2.5 py-0.5 text-xs font-bold text-[#1B5E4A] dark:bg-[#52B394]/22 dark:text-[#6EE7B7]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Đúng</span>
                </span>
              )}

              {revealAnswer && isSelected && !isCorrectOption && (
                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#8F3D35]/15 px-2.5 py-0.5 text-xs font-bold text-[#8F3D35] dark:bg-[#DF7B70]/22 dark:text-[#FCA5A5]">
                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Bạn chọn</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Khối phản hồi kết quả, giải thích trích nguồn, huy hiệu hiệu đính và hộp cảnh báo hổ phách */}
      {revealAnswer && (
        <div
          data-testid="quiz-answer-feedback"
          className="mt-6 space-y-3.5 border-t border-[var(--border-hairline)] pt-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {isAnswered ? (
                isUserCorrect ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B5E4A]/14 px-3 py-1 text-xs font-bold text-[#1B5E4A] dark:bg-[#52B394]/20 dark:text-[#6EE7B7]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Chính xác · Đáp án {correctLetter}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#8F3D35]/14 px-3 py-1 text-xs font-bold text-[#8F3D35] dark:bg-[#DF7B70]/20 dark:text-[#FCA5A5]">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Chưa đúng (bạn chọn {OPTION_LETTERS[selectedOption]}) · Đáp án đúng:{' '}
                      {correctLetter}
                    </span>
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)]">
                  <span>Câu bỏ trống · Đáp án đúng: {correctLetter}</span>
                </span>
              )}

              {question.isOptionsShuffled && correctLetter !== originalLetter && (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  (vị trí gốc trước xáo trộn: {originalLetter})
                </span>
              )}

              {question.sourceCorrected && (
                <span
                  data-testid="source-corrected-badge"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/35 bg-teal-600/12 px-2.5 py-1 text-xs font-bold text-teal-900 dark:border-teal-400/35 dark:bg-teal-400/15 dark:text-teal-200"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Đã hiệu đính đáp án gốc</span>
                </span>
              )}
            </div>

            {onRetryQuestion && (
              <button
                type="button"
                data-testid="retry-question-btn"
                onClick={onRetryQuestion}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-main)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Làm lại câu này</span>
              </button>
            )}
          </div>

          {/* Giải thích trích nguồn */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed text-[var(--text-main)]">
            <p className="mb-1 font-mono text-[11px] font-bold tracking-wider text-[var(--text-secondary)] uppercase">
              Giải thích &amp; Căn cứ học thuật
            </p>
            <p className="whitespace-pre-line">{question.explanation}</p>
          </div>

          {/* Hộp cảnh báo màu hổ phách hiển thị flaggedNote nếu flagged === true */}
          {question.flagged && (
            <div
              role="note"
              data-testid="flagged-question-warning"
              className="flex items-start gap-3 rounded-xl border border-amber-500/45 bg-amber-500/12 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-100"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-[11px] font-bold tracking-wider text-amber-900 uppercase dark:text-amber-200">
                  Lưu ý câu hỏi cắm cờ thẩm định
                </p>
                <p className="whitespace-pre-line">
                  {question.flaggedNote ??
                    'Câu hỏi này thuộc nhóm 15 câu cắm cờ cần lưu ý cách diễn đạt trong ngân hàng đề tham khảo.'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
};
