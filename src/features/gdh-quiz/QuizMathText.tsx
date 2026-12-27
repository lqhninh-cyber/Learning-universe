import { type FC, Fragment, useEffect, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';

type KatexApi = {
  renderToString: (
    tex: string,
    options?: {
      displayMode?: boolean;
      throwOnError?: boolean;
      strict?: 'warn' | 'ignore' | 'error' | boolean;
    },
  ) => string;
};

export type QuizMathSegment =
  | { readonly type: 'text'; readonly value: string }
  | {
      readonly type: 'math';
      readonly expr: string;
      readonly raw: string;
      readonly display: boolean;
    };

let cachedKatex: KatexApi | null = null;
let inflightKatex: Promise<KatexApi> | null = null;

/** Nạp lazy module `katex` và cache lại ở cấp module để không gộp tĩnh vào bundle trắc nghiệm. */
export function loadQuizKatex(): Promise<KatexApi> {
  if (cachedKatex) {
    return Promise.resolve(cachedKatex);
  }
  if (!inflightKatex) {
    inflightKatex = import('katex')
      .then((mod) => {
        const api = (mod.default ?? mod) as KatexApi;
        cachedKatex = api;
        return api;
      })
      .catch((err: unknown) => {
        inflightKatex = null;
        throw err;
      });
  }
  return inflightKatex;
}

/** Chỉ phục vụ kiểm thử đơn vị khi cần reset cache module. */
export function __resetQuizKatexCacheForTest(): void {
  cachedKatex = null;
  inflightKatex = null;
}

function isWhitespace(ch: string | undefined): boolean {
  return ch !== undefined && /\s/.test(ch);
}

function isDigit(ch: string | undefined): boolean {
  return ch !== undefined && ch >= '0' && ch <= '9';
}

function isEscaped(text: string, index: number): boolean {
  let backslashes = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

/**
 * Tách chuỗi đầu vào thành các đoạn văn bản thường và công thức toán (`$...$` hoặc `$$...$$`).
 * Tránh nhận nhầm khoảng trắng sát dấu `$` hoặc giá trị tiền tệ như `$50`, `$50 và $100`, `$50-$100`.
 */
export function splitQuizMathSegments(text: string): readonly QuizMathSegment[] {
  if (!text || !text.includes('$')) {
    return text ? [{ type: 'text', value: text }] : [];
  }

  const segments: QuizMathSegment[] = [];
  let textStart = 0;
  let i = 0;

  const pushText = (end: number) => {
    if (end > textStart) {
      const value = text.slice(textStart, end);
      const prev = segments[segments.length - 1];
      if (prev && prev.type === 'text') {
        segments[segments.length - 1] = { type: 'text', value: prev.value + value };
      } else {
        segments.push({ type: 'text', value });
      }
    }
  };

  while (i < text.length) {
    if (text[i] !== '$' || isEscaped(text, i)) {
      i += 1;
      continue;
    }

    // 1. Block math: $$ ... $$
    if (text[i + 1] === '$') {
      let closeIdx = -1;
      for (let j = i + 2; j < text.length - 1; j += 1) {
        if (text[j] === '$' && text[j + 1] === '$' && !isEscaped(text, j)) {
          closeIdx = j;
          break;
        }
      }

      if (closeIdx !== -1) {
        const expr = text.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          pushText(i);
          segments.push({
            type: 'math',
            expr,
            raw: text.slice(i, closeIdx + 2),
            display: true,
          });
          i = closeIdx + 2;
          textStart = i;
          continue;
        }
      }
      i += 2;
      continue;
    }

    // 2. Inline math: $...$ (không có khoảng trắng ngay sau dấu mở hoặc ngay trước dấu đóng,
    //    không vượt dòng, và dấu đóng không theo sau bởi chữ số như "$50-$100")
    const firstInner = text[i + 1];
    if (firstInner === undefined || isWhitespace(firstInner) || firstInner === '$') {
      i += 1;
      continue;
    }

    let closeIdx = -1;
    for (let j = i + 1; j < text.length; j += 1) {
      const ch = text[j];
      if (ch === '\n' || ch === '\r') {
        break;
      }
      if (ch === '$' && !isEscaped(text, j)) {
        const lastInner = text[j - 1];
        const afterClose = text[j + 1];
        if (!isWhitespace(lastInner) && !isDigit(afterClose) && afterClose !== '$') {
          closeIdx = j;
        }
        break;
      }
    }

    if (closeIdx !== -1) {
      const expr = text.slice(i + 1, closeIdx);
      if (expr.length > 0) {
        pushText(i);
        segments.push({
          type: 'math',
          expr,
          raw: text.slice(i, closeIdx + 1),
          display: false,
        });
        i = closeIdx + 1;
        textStart = i;
        continue;
      }
    }

    i += 1;
  }

  pushText(text.length);
  return segments;
}

/** Kiểm tra nhanh xem chuỗi có chứa biểu thức toán học hợp lệ hay không. */
export function hasQuizMathSyntax(text: string): boolean {
  if (!text || !text.includes('$')) return false;
  return splitQuizMathSegments(text).some((seg) => seg.type === 'math');
}

export interface QuizMathTextProps {
  readonly text: string;
  readonly className?: string;
}

/**
 * Hiển thị nội dung câu hỏi / phương án / giải thích có hỗ trợ KaTeX dạng lazy.
 * - Đường đi nhanh: khi chuỗi không có cú pháp toán, render trực tiếp text thuần (0 import KaTeX).
 * - Khi có `$...$` hoặc `$$...$$`: nạp động `katex` và render an toàn với fallback text thô.
 */
export const QuizMathText: FC<QuizMathTextProps> = ({ text, className }) => {
  const segments = useMemo(() => splitQuizMathSegments(text), [text]);
  const hasMath = useMemo(() => segments.some((seg) => seg.type === 'math'), [segments]);
  const [katexApi, setKatexApi] = useState<KatexApi | null>(() => (hasMath ? cachedKatex : null));

  useEffect(() => {
    if (!hasMath || katexApi) return;
    let cancelled = false;
    void loadQuizKatex()
      .then((api) => {
        if (!cancelled) {
          setKatexApi(api);
        }
      })
      .catch(() => {
        // Giữ fallback text thô nếu nạp KaTeX thất bại
      });
    return () => {
      cancelled = true;
    };
  }, [hasMath, katexApi]);

  // Đường đi nhanh (0 chi phí) cho câu hỏi thuần văn bản (GDH, PLĐC...)
  if (!hasMath) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const content = segments.map((seg, idx) => {
    if (seg.type === 'text') {
      return <Fragment key={`t-${idx}`}>{seg.value}</Fragment>;
    }

    if (!katexApi) {
      return (
        <span
          key={`m-fallback-${idx}`}
          className={seg.display ? 'my-2 block font-mono text-[0.92em]' : 'font-mono text-[0.95em]'}
        >
          {seg.raw}
        </span>
      );
    }

    try {
      const html = katexApi.renderToString(seg.expr, {
        displayMode: seg.display,
        throwOnError: false,
        strict: 'ignore',
      });
      return seg.display ? (
        <span
          key={`m-${idx}`}
          className="my-2 block overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <span key={`m-${idx}`} dangerouslySetInnerHTML={{ __html: html }} />
      );
    } catch {
      return (
        <span key={`m-err-${idx}`} className="font-mono text-[0.95em]">
          {seg.raw}
        </span>
      );
    }
  });

  return className ? <span className={cn(className)}>{content}</span> : <>{content}</>;
};
