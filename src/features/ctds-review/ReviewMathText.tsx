import { Eye } from 'lucide-react';
import { type FC, Fragment, useCallback, useMemo, useState } from 'react';
import { QuizMathText } from '@/features/gdh-quiz/QuizMathText';
import { parseStudyGuideText } from '@/features/gdh-quiz/studyGuideParser';
import { cn } from '@/shared/lib/cn';
import { splitReviewParagraphs } from './reviewCloze';

export interface ReviewMathTextProps {
  readonly text: string;
  readonly className?: string;
  /** Render dạng nội tuyến (`<span>`) thay vì tách khối đoạn `<p>`. */
  readonly inline?: boolean;
  /** Bật chế độ Active Recall tách từ khóa `{{...}}` thành nút chip ẩn/hiện. */
  readonly enableCloze?: boolean;
  /** Khi `enableCloze = true`, che các từ khóa chưa có trong `revealedKeys`. */
  readonly hideKeywords?: boolean;
  /** Tập khóa từ khóa đã được lật mở (controlled). Nếu bỏ trống, component tự giữ state cục bộ. */
  readonly revealedKeys?: ReadonlySet<string>;
  /** Callback khi người dùng chạm vào một chip từ khóa. */
  readonly onToggleKey?: (key: string) => void;
  /** Tiền tố khóa ổn định cho từng vị trí hiển thị. */
  readonly keyPrefix?: string;
}

function renderMultilineMath(value: string, keyBase: string) {
  const lines = value.split(/\r?\n/);
  if (lines.length === 1) {
    return <QuizMathText text={value} />;
  }
  return (
    <>
      {lines.map((line, lineIdx) => (
        <Fragment key={`${keyBase}-l-${lineIdx}`}>
          {lineIdx > 0 && <br />}
          <QuizMathText text={line} />
        </Fragment>
      ))}
    </>
  );
}

/**
 * Bộ hiển thị văn bản toán học hỗ trợ lazy KaTeX (`QuizMathText`) và Active Recall (`{{...}}`).
 * - `enableCloze = false`: tách đoạn (`\n\n`) và xuống dòng (`\n`), tự nạp KaTeX khi có `$...$` / `$$...$$`.
 * - `enableCloze = true`: mỗi từ khóa `{{...}}` trở thành nút chip tương tác giữ nguyên công thức KaTeX bên trong.
 */
export const ReviewMathText: FC<ReviewMathTextProps> = ({
  text,
  className,
  inline = false,
  enableCloze = false,
  hideKeywords = false,
  revealedKeys,
  onToggleKey,
  keyPrefix = 'cloze',
}) => {
  const [localRevealed, setLocalRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const effectiveRevealed = revealedKeys ?? localRevealed;

  const handleToggle = useCallback(
    (tokenKey: string) => {
      if (revealedKeys === undefined) {
        setLocalRevealed((prev) => {
          const next = new Set(prev);
          if (next.has(tokenKey)) {
            next.delete(tokenKey);
          } else {
            next.add(tokenKey);
          }
          return next;
        });
      }
      onToggleKey?.(tokenKey);
    },
    [revealedKeys, onToggleKey],
  );

  const paragraphs = useMemo(() => splitReviewParagraphs(text), [text]);

  if (paragraphs.length === 0) {
    return null;
  }

  const renderParagraphBody = (paragraph: string, pIdx: number) => {
    const hasMarkup = paragraph.includes('{{') || paragraph.includes('`');
    if (!enableCloze && !hasMarkup) {
      return renderMultilineMath(paragraph, `${keyPrefix}-p${pIdx}`);
    }

    const tokens = parseStudyGuideText(paragraph);
    let keywordIdx = 0;

    return tokens.map((token, tIdx) => {
      if (token.type === 'text') {
        return (
          <Fragment key={`${keyPrefix}-p${pIdx}-t${tIdx}`}>
            {renderMultilineMath(token.value, `${keyPrefix}-p${pIdx}-t${tIdx}`)}
          </Fragment>
        );
      }

      if (token.type === 'code') {
        return (
          <code
            key={`${keyPrefix}-p${pIdx}-c${tIdx}`}
            className="mx-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-[var(--text-main)]"
          >
            {token.value}
          </code>
        );
      }

      const tokenKey = `${keyPrefix}:p${pIdx}:k${keywordIdx}`;
      keywordIdx += 1;

      if (!enableCloze) {
        return (
          <strong key={tokenKey} className="font-semibold text-[var(--subject-accent-ink)]">
            {renderMultilineMath(token.value, tokenKey)}
          </strong>
        );
      }

      const isRevealed = !hideKeywords || effectiveRevealed.has(tokenKey);

      return (
        <button
          key={tokenKey}
          type="button"
          data-testid="review-cloze-chip"
          data-cloze-key={tokenKey}
          data-revealed={isRevealed ? 'true' : 'false'}
          aria-pressed={isRevealed}
          aria-label={
            isRevealed ? 'Từ khóa đang hiện, chạm để che lại' : 'Từ khóa đang che, chạm để hiện'
          }
          onClick={() => handleToggle(tokenKey)}
          className={cn(
            'mx-0.5 inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-left align-baseline text-[0.95em] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
            isRevealed
              ? 'border-[var(--subject-accent)]/45 bg-[var(--subject-tint)] font-semibold text-[var(--subject-accent-ink)] hover:border-[var(--subject-accent)]'
              : 'border-dashed border-[var(--subject-accent)]/60 bg-[var(--subject-tint)] font-medium text-[var(--subject-accent-ink)] hover:-translate-y-[1px] hover:border-[var(--subject-accent)]',
          )}
        >
          {isRevealed ? (
            <span>{renderMultilineMath(token.value, `${tokenKey}-v`)}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight">
              <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Chạm để hiện</span>
            </span>
          )}
        </button>
      );
    });
  };

  if (inline || paragraphs.length === 1) {
    const content = paragraphs.map((paragraph, pIdx) => (
      <Fragment key={`${keyPrefix}-inline-${pIdx}`}>
        {pIdx > 0 && ' '}
        {renderParagraphBody(paragraph, pIdx)}
      </Fragment>
    ));
    return className ? <span className={cn(className)}>{content}</span> : <>{content}</>;
  }

  return (
    <div className={cn('space-y-2.5', className)}>
      {paragraphs.map((paragraph, pIdx) => (
        <p key={`${keyPrefix}-para-${pIdx}`} className="leading-relaxed">
          {renderParagraphBody(paragraph, pIdx)}
        </p>
      ))}
    </div>
  );
};
