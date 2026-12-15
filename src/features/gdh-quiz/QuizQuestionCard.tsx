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
import { type FC, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { DEFAULT_GDH_PARTS, OPTION_LETTERS } from './quizEngine';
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
  /** Tiến độ hoàn thành (0..100) của bộ câu hỏi hiện tại để hiển thị thanh mảnh sát mép trên phiếu. */
  readonly deckProgressPercent?: number;
  /** Nhãn tiến độ phụ góc phải đầu phiếu (chế độ Luyện tập). */
  readonly headerRightAddon?: ReactNode;
  /** Chân phiếu điều hướng hợp nhất (Câu trước / Nhảy nhanh / Câu tiếp). */
  readonly footerSlot?: ReactNode;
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

const PART_SHORT_TITLES: Readonly<Record<number, string>> = Object.fromEntries(
  DEFAULT_GDH_PARTS.map((p) => [p.id, p.title]),
);

export const QuizQuestionCard: FC<QuizQuestionCardProps> = ({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  revealAnswer,
  canSelect,
  onSelectOption,
  deckProgressPercent,
  headerRightAddon,
  footerSlot,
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
  const partTitle = PART_SHORT_TITLES[question.part] ?? `Nội dung ${question.part}`;

  return (
    <article
      data-testid="gdh-quiz-question-card"
      data-question-id={question.id}
      aria-label={`Câu hỏi ${questionNumber} trên ${totalQuestions}`}
      className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] shadow-[var(--shadow-card-mineral)] transition-colors"
    >
      {/* Thanh mảnh tiến độ 3px sát mép trên của phiếu câu hỏi */}
      {deckProgressPercent !== undefined && (
        <div
          aria-hidden="true"
          className="h-[3px] w-full overflow-hidden bg-[var(--border-hairline)]/75"
        >
          <div
            className="h-full bg-gradient-to-r from-[#8F3D35] via-[#B8594E] to-[#1B5E4A] transition-all duration-300 dark:from-[#DF7B70] dark:to-[#52B394]"
            style={{ width: `${Math.min(100, Math.max(0, deckProgressPercent))}%` }}
          />
        </div>
      )}

      {/* Dải tiêu đề học thuật đầu phiếu */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-5 py-3.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg border border-[#E4CCC9] bg-[#FBF4F3] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#8F3D35] tabular-nums dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
            CÂU {String(questionNumber).padStart(2, '0')} / {totalQuestions}
          </span>

          <span
            title={partTitle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-xs font-semibold text-[var(--text-main)]"
          >
            <span className="font-mono font-bold text-[#8F3D35] dark:text-[#DF7B70]">
              ND{question.part}
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <span className="font-mono">{question.clo}</span>
          </span>

          <span className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
            Tầng {question.tier}
          </span>

          {question.isFinalFocus && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-600/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/14 dark:text-amber-200">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Trọng tâm A2.4</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {question.sourceExam} · Câu {question.sourceQuestion}
          </span>

          {headerRightAddon}

          {onToggleMarkForReview && (
            <button
              type="button"
              data-testid="toggle-review-flag-btn"
              onClick={onToggleMarkForReview}
              aria-pressed={isMarkedForReview}
              title="Phím tắt: F"
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                isMarkedForReview
                  ? 'border-amber-600 bg-amber-500/15 text-amber-900 dark:border-amber-400 dark:bg-amber-400/20 dark:text-amber-200'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
              )}
            >
              <Flag
                className={cn('h-3.5 w-3.5 shrink-0', isMarkedForReview && 'fill-current')}
                aria-hidden="true"
              />
              <span>{isMarkedForReview ? 'Đã cắm cờ' : 'Cắm cờ xem lại'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Dải thông báo Sổ tay câu hay sai (gọn sát dưới header phiếu) */}
      {(isInWrongBook || justGraduatedFromWrongBook) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[#FBF4F3]/60 px-5 py-2.5 text-xs sm:px-7 dark:bg-[#211514]/55">
          {justGraduatedFromWrongBook ? (
            <span
              data-testid="wrong-book-graduated-banner"
              className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E4A] dark:text-[#6EE7B7]"
            >
              <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đã tự động gỡ khỏi Sổ tay câu hay sai sau 2 lần trả lời đúng liên tiếp.</span>
            </span>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
                <BookmarkCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#8F3D35] dark:text-[#DF7B70]"
                  aria-hidden="true"
                />
                <span className="font-medium">Đang lưu trong Sổ tay câu sai</span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span>Chuỗi gỡ sai:</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        wrongRecoveryStreak >= 1
                          ? 'bg-[#1B5E4A] dark:bg-[#52B394]'
                          : 'bg-[var(--border-strong)]',
                      )}
                    />
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        wrongRecoveryStreak >= 2
                          ? 'bg-[#1B5E4A] dark:bg-[#52B394]'
                          : 'bg-[var(--border-strong)]',
                      )}
                    />
                  </span>
                  <strong className="font-mono text-[var(--text-main)]">
                    {wrongRecoveryStreak}/2
                  </strong>
                </span>
              </div>

              {onRemoveFromWrongBook && (
                <button
                  type="button"
                  data-testid="remove-wrong-book-btn"
                  onClick={onRemoveFromWrongBook}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                >
                  <BookmarkMinus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Gỡ khỏi sổ tay</span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Vùng thân phiếu: Câu dẫn + 4 Phương án + Lời giải học thuật */}
      <div className="px-5 py-6 sm:px-8 sm:py-7">
        <p className="mb-2 font-mono text-[11px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
          Chuyên đề {question.part}: {partTitle}
        </p>

        <h2 className="font-serif text-[18px] leading-[1.6] font-semibold tracking-[-0.01em] text-[var(--text-main)] sm:text-[20px]">
          {question.question}
        </h2>

        {/* 4 Phương án A / B / C / D thiết kế dạng thẻ phím bấm xúc giác */}
        <div
          role="radiogroup"
          aria-label={`Các phương án trả lời câu ${questionNumber}`}
          className="mt-6 space-y-2.5"
        >
          {([0, 1, 2, 3] as const).map((optIdx) => {
            const letter = OPTION_LETTERS[optIdx];
            const optionText = question.options[optIdx];
            const isSelected = selectedOption === optIdx;
            const isCorrectOption = question.answerIndex === optIdx;

            let cardStateClass =
              'border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 text-[var(--text-main)] hover:-translate-y-[1px] hover:border-[#8F3D35]/45 hover:bg-[var(--bg-workspace)] hover:shadow-2xs dark:hover:border-[#DF7B70]/45';
            let keycapClass =
              'border-[var(--border-strong)] bg-[var(--bg-workspace)] text-[var(--text-main)] shadow-2xs group-hover:border-[#8F3D35] group-hover:text-[#8F3D35] dark:group-hover:border-[#DF7B70] dark:group-hover:text-[#F29B91]';
            let leftBarClass = 'bg-transparent';

            if (revealAnswer) {
              if (isCorrectOption) {
                cardStateClass =
                  'border-[#1B5E4A]/65 bg-[#F2F9F6] text-[var(--text-main)] shadow-2xs dark:border-[#52B394]/60 dark:bg-[#11221C]';
                keycapClass =
                  'border-[#1B5E4A] bg-[#1B5E4A] text-white dark:border-[#52B394] dark:bg-[#52B394] dark:text-[#0D1110]';
                leftBarClass = 'bg-[#1B5E4A] dark:bg-[#52B394]';
              } else if (isSelected) {
                cardStateClass =
                  'border-[#8F3D35]/65 bg-[#FBF4F3] text-[var(--text-main)] dark:border-[#DF7B70]/60 dark:bg-[#231514]';
                keycapClass =
                  'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#0D1110]';
                leftBarClass = 'bg-[#8F3D35] dark:bg-[#DF7B70]';
              } else {
                cardStateClass =
                  'border-[var(--border-hairline)] bg-[var(--bg-surface)]/45 text-[var(--text-secondary)] opacity-75';
                keycapClass =
                  'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-muted)]';
              }
            } else if (isSelected) {
              cardStateClass =
                'border-[#8F3D35] bg-[#FBF4F3]/90 text-[var(--text-main)] shadow-2xs dark:border-[#DF7B70] dark:bg-[#241615]';
              keycapClass =
                'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]';
              leftBarClass = 'bg-[#8F3D35] dark:bg-[#DF7B70]';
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
                  'group relative flex min-h-13 w-full items-center gap-3.5 overflow-hidden rounded-xl border px-4 py-3 text-left text-sm leading-relaxed transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none sm:px-5 sm:text-[15px]',
                  canSelect ? 'cursor-pointer active:scale-[0.995]' : 'cursor-default',
                  cardStateClass,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('absolute inset-y-0 left-0 w-1 transition-colors', leftBarClass)}
                />

                <span
                  className={cn(
                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors',
                    keycapClass,
                  )}
                >
                  {letter}
                </span>

                <span className="min-w-0 flex-1 font-medium">{optionText}</span>

                {!revealAnswer && canSelect && !isSelected && (
                  <kbd
                    aria-hidden="true"
                    className="hidden shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block"
                  >
                    {optIdx + 1}
                  </kbd>
                )}

                {revealAnswer && isCorrectOption && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1B5E4A]/30 bg-[#1B5E4A]/14 px-2.5 py-0.5 text-xs font-bold text-[#1B5E4A] dark:border-[#52B394]/35 dark:bg-[#52B394]/22 dark:text-[#6EE7B7]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Đúng</span>
                  </span>
                )}

                {revealAnswer && isSelected && !isCorrectOption && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#8F3D35]/30 bg-[#8F3D35]/14 px-2.5 py-0.5 text-xs font-bold text-[#8F3D35] dark:border-[#DF7B70]/35 dark:bg-[#DF7B70]/22 dark:text-[#FCA5A5]">
                    <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Bạn chọn</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Khối Callout Học thuật hợp nhất: Kết luận Đúng/Sai + Căn cứ giải thích + Hiệu đính + Cảnh báo hổ phách */}
        {revealAnswer && (
          <div data-testid="quiz-answer-feedback" className="mt-6 space-y-3.5">
            <div
              className={cn(
                'rounded-xl border border-l-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5',
                isAnswered
                  ? isUserCorrect
                    ? 'border-l-[#1B5E4A] dark:border-l-[#52B394]'
                    : 'border-l-[#8F3D35] dark:border-l-[#DF7B70]'
                  : 'border-l-[var(--border-strong)]',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {isAnswered ? (
                    isUserCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B5E4A] sm:text-[13px] dark:text-[#6EE7B7]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Chính xác · Đáp án {correctLetter}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8F3D35] sm:text-[13px] dark:text-[#FCA5A5]">
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Chưa đúng (bạn chọn {OPTION_LETTERS[selectedOption]}) · Đáp án đúng:{' '}
                          {correctLetter}
                        </span>
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                      <span>Câu bỏ trống · Đáp án đúng: {correctLetter}</span>
                    </span>
                  )}

                  {question.isOptionsShuffled && correctLetter !== originalLetter && (
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      (vị trí gốc: {originalLetter})
                    </span>
                  )}

                  {question.sourceCorrected && (
                    <span
                      data-testid="source-corrected-badge"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-700/35 bg-teal-600/12 px-2 py-0.5 text-[11px] font-bold text-teal-900 dark:border-teal-400/35 dark:bg-teal-400/16 dark:text-teal-200"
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
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Làm lại câu này</span>
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-1 text-sm leading-relaxed text-[var(--text-main)]">
                <p className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  Giải thích &amp; Căn cứ học thuật ({question.id})
                </p>
                <p className="whitespace-pre-line">{question.explanation}</p>
              </div>
            </div>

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
                    Lưu ý thẩm định câu hỏi cắm cờ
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
      </div>

      {/* Chân phiếu điều hướng liền khối */}
      {footerSlot && (
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 px-5 py-3.5 sm:px-7">
          {footerSlot}
        </footer>
      )}
    </article>
  );
};
