import { CheckCircle2, Eye } from 'lucide-react';
import { type FC, Fragment, type ReactNode, useCallback, useMemo, useState } from 'react';
import { QuizMathText } from '@/features/gdh-quiz/QuizMathText';
import { parseStudyGuideText } from '@/features/gdh-quiz/studyGuideParser';
import { cn } from '@/shared/lib/cn';

export interface ReviewMathTextProps {
  readonly text: string;
  readonly className?: string;
  /** Render dạng nội tuyến (`<span>`) thay vì tách khối cấu trúc. */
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
  /** Hiển thị ký hiệu kết thúc chứng minh `∎` ở cuối khối. */
  readonly showQed?: boolean;
}

type KeyedInlineToken =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'code'; readonly value: string }
  | { readonly type: 'keyword'; readonly value: string; readonly key: string };

interface TokenizedLeadLine {
  readonly labelTokens: readonly KeyedInlineToken[] | null;
  readonly restTokens: readonly KeyedInlineToken[];
}

type StructuredAtom =
  | { readonly kind: 'paragraph'; readonly tokens: readonly KeyedInlineToken[] }
  | { readonly kind: 'display-math'; readonly expr: string }
  | { readonly kind: 'bullets'; readonly items: readonly TokenizedLeadLine[] }
  | {
      readonly kind: 'conclusion';
      readonly label: string;
      readonly isVayLine: boolean;
      readonly bodyTokens: readonly KeyedInlineToken[];
    };

type StructuredBlock =
  | { readonly kind: 'atom'; readonly atom: StructuredAtom }
  | {
      readonly kind: 'numbered-step';
      readonly stepNumber: string;
      readonly lead: TokenizedLeadLine;
      readonly children: readonly StructuredAtom[];
    }
  | {
      readonly kind: 'lettered-part';
      readonly partLabel: string;
      readonly lead: TokenizedLeadLine;
      readonly children: readonly StructuredAtom[];
    };

const NUMBERED_STEP_RE = /^\s*(\d+)\.\s+(.+)$/;
const LETTERED_PART_RE = /^\s*\(([a-z])\)\s+(.+)$/;
const BULLET_LINE_RE = /^\s*-\s+(.+)$/;
const CONCLUSION_PREFIX_RE = /^\s*(?:\*\*)?(Kết luận|Tóm lại)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.+)$/i;
const FINAL_VAY_RE = /^\s*Vậy\s+(.+)$/;

/**
 * Tách nhãn đầu dòng trước dấu `:` (chỉ xét dấu `:` nằm ngoài `$...$` và `{{...}}`, độ dài hợp lý)
 * để in đậm tên bước như `Tính đóng:`, `Xác định tốt và đơn ánh:`, `Cấp $q = 1$:`.
 */
function splitOutsideMathColon(line: string): {
  readonly label: string | null;
  readonly rest: string;
} {
  let inMath = false;
  let clozeDepth = 0;
  const maxScan = Math.min(line.length, 76);

  for (let i = 0; i < maxScan; i += 1) {
    if (line[i] === '\\' && i + 1 < line.length) {
      i += 1;
      continue;
    }
    if (!inMath && line[i] === '{' && line[i + 1] === '{') {
      clozeDepth += 1;
      i += 1;
      continue;
    }
    if (!inMath && clozeDepth > 0 && line[i] === '}' && line[i + 1] === '}') {
      clozeDepth -= 1;
      i += 1;
      continue;
    }
    if (line[i] === '$') {
      inMath = !inMath;
      continue;
    }
    if (!inMath && clozeDepth === 0 && line[i] === ':') {
      const after = line[i + 1];
      if (after === undefined || /\s/.test(after)) {
        const rawLabel = line.slice(0, i).trim();
        const rest = line.slice(i + 1).trim();
        if (rawLabel.length >= 2 && rawLabel.length <= 68 && rest.length > 0) {
          return { label: rawLabel.replace(/^\*\*|\*\*$/g, ''), rest };
        }
      }
      break;
    }
  }

  return { label: null, rest: line };
}

function tokenizeInline(
  segment: string,
  keyPrefix: string,
  counter: { current: number },
): readonly KeyedInlineToken[] {
  if (!segment) return [];
  if (!segment.includes('{{') && !segment.includes('`')) {
    return [{ type: 'text', value: segment }];
  }

  const rawTokens = parseStudyGuideText(segment);
  return rawTokens.map((token): KeyedInlineToken => {
    if (token.type === 'keyword') {
      const key = `${keyPrefix}:k${counter.current}`;
      counter.current += 1;
      return { type: 'keyword', value: token.value, key };
    }
    return token;
  });
}

function tokenizeLead(
  line: string,
  keyPrefix: string,
  counter: { current: number },
): TokenizedLeadLine {
  const { label, rest } = splitOutsideMathColon(line);
  if (!label) {
    return { labelTokens: null, restTokens: tokenizeInline(line, keyPrefix, counter) };
  }
  return {
    labelTokens: tokenizeInline(label, keyPrefix, counter),
    restTokens: tokenizeInline(rest, keyPrefix, counter),
  };
}

/**
 * Tách chuỗi văn bản (có thể chứa `$$...$$` xen giữa dòng) thành dãy dòng logic và khối `$$...$$`.
 */
function extractRawUnits(
  rawText: string,
): ReadonlyArray<
  | { readonly type: 'blank' }
  | { readonly type: 'display'; readonly expr: string }
  | { readonly type: 'line'; readonly text: string }
> {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const units: Array<
    | { readonly type: 'blank' }
    | { readonly type: 'display'; readonly expr: string }
    | { readonly type: 'line'; readonly text: string }
  > = [];

  const displaySplit = normalized.split(/(\$\$[\s\S]+?\$\$)/g);

  for (const chunk of displaySplit) {
    if (!chunk) continue;
    if (chunk.startsWith('$$') && chunk.endsWith('$$') && chunk.length > 4) {
      const expr = chunk.slice(2, -2).trim();
      if (expr.length > 0) {
        units.push({ type: 'display', expr });
        continue;
      }
    }

    const lines = chunk.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const trimmed = (lines[i] ?? '').trim();
      if (trimmed.length === 0) {
        const isEdgeOfDisplay =
          (i === 0 && units[units.length - 1]?.type === 'display') ||
          (i === lines.length - 1 && displaySplit.length > 1);
        if (!isEdgeOfDisplay && units[units.length - 1]?.type !== 'blank') {
          units.push({ type: 'blank' });
        }
      } else {
        units.push({ type: 'line', text: trimmed });
      }
    }
  }

  while (units[units.length - 1]?.type === 'blank') {
    units.pop();
  }

  return units;
}

/**
 * Tiền phân tích bất biến văn bản nhiều dòng thành cấu trúc sách in kèm khóa Cloze ổn định.
 */
function parseStructuredReviewBlocks(
  rawText: string,
  keyPrefix: string,
): readonly StructuredBlock[] {
  const units = extractRawUnits(rawText);
  if (units.length === 0) return [];

  const counter = { current: 0 };
  const hasStructuredSteps = units.some(
    (u) => u.type === 'line' && (NUMBERED_STEP_RE.test(u.text) || LETTERED_PART_RE.test(u.text)),
  );

  const blocks: StructuredBlock[] = [];
  let activeContainer:
    | {
        kind: 'numbered-step';
        stepNumber: string;
        lead: TokenizedLeadLine;
        children: StructuredAtom[];
      }
    | {
        kind: 'lettered-part';
        partLabel: string;
        lead: TokenizedLeadLine;
        children: StructuredAtom[];
      }
    | null = null;
  let pendingBullets: TokenizedLeadLine[] = [];

  const flushBulletsTo = (target: StructuredAtom[] | null) => {
    if (pendingBullets.length === 0) return;
    const atom: StructuredAtom = { kind: 'bullets', items: pendingBullets };
    pendingBullets = [];
    if (target) {
      target.push(atom);
    } else {
      blocks.push({ kind: 'atom', atom });
    }
  };

  const flushContainer = () => {
    if (!activeContainer) return;
    flushBulletsTo(activeContainer.children);
    blocks.push(activeContainer);
    activeContainer = null;
  };

  const pushAtom = (atom: StructuredAtom) => {
    if (activeContainer) {
      flushBulletsTo(activeContainer.children);
      activeContainer.children.push(atom);
    } else {
      flushBulletsTo(null);
      blocks.push({ kind: 'atom', atom });
    }
  };

  for (let idx = 0; idx < units.length; idx += 1) {
    const unit = units[idx]!;
    const isLastNonBlank = units.slice(idx + 1).every((u) => u.type === 'blank');

    if (unit.type === 'blank') {
      if (activeContainer) {
        flushBulletsTo(activeContainer.children);
      } else {
        flushBulletsTo(null);
      }
      continue;
    }

    if (unit.type === 'display') {
      pushAtom({ kind: 'display-math', expr: unit.expr });
      continue;
    }

    const line = unit.text;

    const conclMatch = line.match(CONCLUSION_PREFIX_RE);
    if (conclMatch && conclMatch[1] && conclMatch[2]) {
      flushContainer();
      flushBulletsTo(null);
      blocks.push({
        kind: 'atom',
        atom: {
          kind: 'conclusion',
          label: conclMatch[1],
          isVayLine: false,
          bodyTokens: tokenizeInline(conclMatch[2], keyPrefix, counter),
        },
      });
      continue;
    }

    if (hasStructuredSteps && isLastNonBlank && FINAL_VAY_RE.test(line)) {
      flushContainer();
      flushBulletsTo(null);
      blocks.push({
        kind: 'atom',
        atom: {
          kind: 'conclusion',
          label: 'Kết luận',
          isVayLine: true,
          bodyTokens: tokenizeInline(line, keyPrefix, counter),
        },
      });
      continue;
    }

    const stepMatch = line.match(NUMBERED_STEP_RE);
    if (stepMatch && stepMatch[1] && stepMatch[2]) {
      flushContainer();
      flushBulletsTo(null);
      activeContainer = {
        kind: 'numbered-step',
        stepNumber: stepMatch[1],
        lead: tokenizeLead(stepMatch[2], keyPrefix, counter),
        children: [],
      };
      continue;
    }

    const partMatch = line.match(LETTERED_PART_RE);
    if (partMatch && partMatch[1] && partMatch[2]) {
      flushContainer();
      flushBulletsTo(null);
      activeContainer = {
        kind: 'lettered-part',
        partLabel: partMatch[1],
        lead: tokenizeLead(partMatch[2], keyPrefix, counter),
        children: [],
      };
      continue;
    }

    const bulletMatch = line.match(BULLET_LINE_RE);
    if (bulletMatch && bulletMatch[1]) {
      pendingBullets.push(tokenizeLead(bulletMatch[1], keyPrefix, counter));
      continue;
    }

    pushAtom({ kind: 'paragraph', tokens: tokenizeInline(line, keyPrefix, counter) });
  }

  flushContainer();
  flushBulletsTo(null);

  return blocks;
}

/**
 * Tách văn bản thường (ngoài `{{...}}` và `` `...` ``) theo cặp in đậm `**...**` nằm ngoài `$...$`.
 */
function renderBoldAndMath(text: string, keyBase: string): ReactNode {
  if (!text.includes('**')) {
    return <QuizMathText text={text} />;
  }

  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyBase}-b-${idx}`} className="font-bold text-[var(--text-main)]">
          <QuizMathText text={part.slice(2, -2)} />
        </strong>
      );
    }
    return part ? <QuizMathText key={`${keyBase}-m-${idx}`} text={part} /> : null;
  });
}

/**
 * Bộ hiển thị văn bản toán học chuẩn sách in có hỗ trợ lazy KaTeX (`QuizMathText`) và Active Recall (`{{...}}`).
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
  showQed = false,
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

  const inlineTokens = useMemo(
    () => (inline && text ? tokenizeInline(text, keyPrefix, { current: 0 }) : []),
    [inline, text, keyPrefix],
  );

  const structuredBlocks = useMemo(
    () => (!inline && text ? parseStructuredReviewBlocks(text, keyPrefix) : []),
    [inline, text, keyPrefix],
  );

  if (!text) {
    return null;
  }

  const renderTokens = (tokens: readonly KeyedInlineToken[], spanKey: string): ReactNode =>
    tokens.map((token, tIdx) => {
      if (token.type === 'text') {
        return (
          <Fragment key={`${spanKey}-t${tIdx}`}>
            {renderBoldAndMath(token.value, `${spanKey}-t${tIdx}`)}
          </Fragment>
        );
      }

      if (token.type === 'code') {
        return (
          <code
            key={`${spanKey}-c${tIdx}`}
            className="mx-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-[var(--text-main)]"
          >
            {token.value}
          </code>
        );
      }

      if (!enableCloze) {
        return (
          <strong key={token.key} className="font-semibold text-[var(--subject-accent-ink)]">
            {renderBoldAndMath(token.value, token.key)}
          </strong>
        );
      }

      const isRevealed = !hideKeywords || effectiveRevealed.has(token.key);

      return (
        <button
          key={token.key}
          type="button"
          data-testid="review-cloze-chip"
          data-cloze-key={token.key}
          data-revealed={isRevealed ? 'true' : 'false'}
          aria-pressed={isRevealed}
          aria-label={
            isRevealed ? 'Từ khóa đang hiện, chạm để che lại' : 'Từ khóa đang che, chạm để hiện'
          }
          onClick={() => handleToggle(token.key)}
          className={cn(
            'mx-0.5 inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-left align-baseline text-[0.95em] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
            isRevealed
              ? 'border-[var(--subject-accent)]/45 bg-[var(--subject-tint)] font-semibold text-[var(--subject-accent-ink)] hover:border-[var(--subject-accent)]'
              : 'border-dashed border-[var(--subject-accent)]/60 bg-[var(--subject-tint)] font-medium text-[var(--subject-accent-ink)] hover:-translate-y-[1px] hover:border-[var(--subject-accent)]',
          )}
        >
          {isRevealed ? (
            <span>{renderBoldAndMath(token.value, `${token.key}-v`)}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight">
              <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Chạm để hiện</span>
            </span>
          )}
        </button>
      );
    });

  const renderLead = (lead: TokenizedLeadLine, lineKey: string): ReactNode => {
    if (!lead.labelTokens) {
      return renderTokens(lead.restTokens, lineKey);
    }
    return (
      <>
        <strong className="font-bold text-[var(--text-main)]">
          {renderTokens(lead.labelTokens, `${lineKey}-lbl`)}:
        </strong>{' '}
        {renderTokens(lead.restTokens, `${lineKey}-rst`)}
      </>
    );
  };

  if (inline) {
    const content = renderTokens(inlineTokens, `${keyPrefix}-inline`);
    return className ? <span className={cn(className)}>{content}</span> : <>{content}</>;
  }

  // Đường đi gọn cho văn bản 1 đoạn đơn giản không có danh sách/công thức khối
  if (
    structuredBlocks.length === 1 &&
    structuredBlocks[0]?.kind === 'atom' &&
    structuredBlocks[0].atom.kind === 'paragraph' &&
    !showQed
  ) {
    const content = renderTokens(structuredBlocks[0].atom.tokens, `${keyPrefix}-single`);
    return className ? <span className={cn(className)}>{content}</span> : <>{content}</>;
  }

  const renderAtom = (atom: StructuredAtom, atomKey: string): ReactNode => {
    if (atom.kind === 'display-math') {
      return (
        <div
          key={atomKey}
          className="my-2 overflow-x-auto rounded-xl border border-[var(--subject-border)]/80 bg-[var(--subject-tint)]/55 px-4 py-2.5 text-center text-[var(--text-main)]"
        >
          <QuizMathText text={`$$${atom.expr}$$`} />
        </div>
      );
    }

    if (atom.kind === 'bullets') {
      return (
        <ul key={atomKey} className="space-y-1.5 pl-1">
          {atom.items.map((item, itemIdx) => (
            <li
              key={`${atomKey}-li-${itemIdx}`}
              className="flex items-start gap-2.5 leading-relaxed"
            >
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--subject-accent)]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">{renderLead(item, `${atomKey}-li-${itemIdx}`)}</div>
            </li>
          ))}
        </ul>
      );
    }

    if (atom.kind === 'conclusion') {
      return (
        <div
          key={atomKey}
          className="flex items-start gap-2.5 rounded-xl border border-l-[3px] border-[var(--subject-border)] border-l-[var(--subject-accent-solid)] bg-[var(--subject-tint)]/75 px-3.5 py-2.5 text-[var(--text-main)]"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--subject-accent-ink)]"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 leading-relaxed">
            {atom.isVayLine ? (
              <span className="font-medium">{renderTokens(atom.bodyTokens, `${atomKey}-c`)}</span>
            ) : (
              <>
                <strong className="font-bold text-[var(--subject-accent-ink)]">
                  {atom.label}:
                </strong>{' '}
                <span className="font-medium">{renderTokens(atom.bodyTokens, `${atomKey}-c`)}</span>
              </>
            )}
          </div>
        </div>
      );
    }

    return (
      <p key={atomKey} className="leading-relaxed">
        {renderTokens(atom.tokens, atomKey)}
      </p>
    );
  };

  return (
    <div className={cn('space-y-3', className)}>
      {structuredBlocks.map((block, bIdx) => {
        const blockKey = `${keyPrefix}-blk-${bIdx}`;

        if (block.kind === 'atom') {
          return renderAtom(block.atom, blockKey);
        }

        if (block.kind === 'numbered-step') {
          return (
            <div
              key={blockKey}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-3.5"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5.5 min-w-5.5 shrink-0 items-center justify-center rounded-md bg-[var(--subject-accent-solid)] px-1.5 font-mono text-xs font-bold text-white">
                  {block.stepNumber}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="leading-relaxed">
                    {renderLead(block.lead, `${blockKey}-lead`)}
                  </div>
                  {block.children.map((child, cIdx) => renderAtom(child, `${blockKey}-ch-${cIdx}`))}
                </div>
              </div>
            </div>
          );
        }

        return (
          <div
            key={blockKey}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-3.5"
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded-md border border-[var(--subject-border)] bg-[var(--subject-tint)] px-1.5 font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                ({block.partLabel})
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="leading-relaxed">{renderLead(block.lead, `${blockKey}-lead`)}</div>
                {block.children.map((child, cIdx) => renderAtom(child, `${blockKey}-ch-${cIdx}`))}
              </div>
            </div>
          </div>
        );
      })}

      {showQed && (
        <div
          className="flex justify-end pt-0.5 font-mono text-sm font-bold text-[var(--subject-accent-ink)]"
          aria-label="Kết thúc chứng minh"
        >
          ∎
        </div>
      )}
    </div>
  );
};
