import type { StudyGuideData, StudyGuidePart, StudyGuideSection, StudyGuideTrap } from './types';

export type StudyGuideToken =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'keyword'; readonly value: string }
  | { readonly type: 'code'; readonly value: string };

export type KeyedStudyGuideToken =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'keyword'; readonly value: string; readonly key: string }
  | { readonly type: 'code'; readonly value: string };

export interface ParsedStudyGuideTrap {
  readonly title: string;
  readonly detailTokens: readonly KeyedStudyGuideToken[];
  readonly relatedIds: readonly string[];
}

export interface ParsedStudyGuideTable {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly (readonly KeyedStudyGuideToken[])[])[];
}

export interface ParsedStudyGuideSection {
  readonly id: string;
  readonly title: string;
  readonly sourceRef: string;
  readonly bullets: readonly (readonly KeyedStudyGuideToken[])[];
  readonly table?: ParsedStudyGuideTable;
  readonly traps: readonly ParsedStudyGuideTrap[];
  readonly keywordKeys: readonly string[];
  /** Văn bản đã loại bỏ markup để phục vụ tìm kiếm nhanh không phân biệt dấu. */
  readonly searchText: string;
}

export interface ParsedStudyGuidePart {
  readonly part: number;
  readonly code: string;
  readonly title: string;
  readonly isFinalFocus: boolean;
  readonly clo: readonly string[];
  readonly questionCount: number;
  readonly summary: string;
  readonly sections: readonly ParsedStudyGuideSection[];
  readonly keywordKeys: readonly string[];
}

const TOKEN_PATTERN = /\{\{([\s\S]+?)\}\}|`([^`]+)`/g;

/**
 * Tách văn bản chứa cú pháp từ khóa `{{keyword}}` và inline code `` `gdh-xxx` ``
 * thành mảng token có kiểu tường minh (không dùng HTML thô / `dangerouslySetInnerHTML`).
 */
export function parseStudyGuideText(text: string): readonly StudyGuideToken[] {
  if (!text) return [];

  const tokens: StudyGuideToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, matchIndex) });
    }

    const keywordContent = match[1];
    const codeContent = match[2];

    if (keywordContent !== undefined) {
      tokens.push({ type: 'keyword', value: keywordContent });
    } else if (codeContent !== undefined) {
      tokens.push({ type: 'code', value: codeContent });
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Gỡ bỏ ký hiệu `{{...}}` và `` `...` `` để lấy văn bản thuần cho bộ lọc tìm kiếm.
 */
export function stripStudyGuideMarkup(text: string): string {
  if (!text) return '';
  return text.replace(TOKEN_PATTERN, (_full, keyword?: string, code?: string) => {
    if (keyword !== undefined) return keyword;
    if (code !== undefined) return code;
    return '';
  });
}

function attachKeywordKeys(
  text: string,
  slotPrefix: string,
  collector: string[],
): readonly KeyedStudyGuideToken[] {
  const rawTokens = parseStudyGuideText(text);
  let keywordPos = 0;

  return rawTokens.map((token): KeyedStudyGuideToken => {
    if (token.type === 'keyword') {
      const key = `${slotPrefix}:k${keywordPos}`;
      keywordPos += 1;
      collector.push(key);
      return { type: 'keyword', value: token.value, key };
    }
    return token;
  });
}

function parseSection(section: StudyGuideSection): ParsedStudyGuideSection {
  const keywordKeys: string[] = [];
  const searchChunks: string[] = [section.title, section.sourceRef];

  const bullets = section.bullets.map((bullet, bulletIdx) => {
    searchChunks.push(stripStudyGuideMarkup(bullet));
    return attachKeywordKeys(bullet, `${section.id}:b${bulletIdx}`, keywordKeys);
  });

  let table: ParsedStudyGuideTable | undefined;
  if (section.table) {
    searchChunks.push(...section.table.headers);
    const rows = section.table.rows.map((row, rowIdx) =>
      row.map((cell, cellIdx) => {
        searchChunks.push(stripStudyGuideMarkup(cell));
        return attachKeywordKeys(cell, `${section.id}:t${rowIdx}-${cellIdx}`, keywordKeys);
      }),
    );
    table = {
      headers: section.table.headers,
      rows,
    };
  }

  const traps: ParsedStudyGuideTrap[] = section.traps.map((trap: StudyGuideTrap, trapIdx) => {
    searchChunks.push(trap.title, stripStudyGuideMarkup(trap.detail), ...trap.relatedIds);
    return {
      title: trap.title,
      detailTokens: attachKeywordKeys(trap.detail, `${section.id}:tr${trapIdx}`, keywordKeys),
      relatedIds: trap.relatedIds,
    };
  });

  return {
    id: section.id,
    title: section.title,
    sourceRef: section.sourceRef,
    bullets,
    table,
    traps,
    keywordKeys,
    searchText: searchChunks.join(' '),
  };
}

function parsePart(part: StudyGuidePart): ParsedStudyGuidePart {
  const sections = part.sections.map(parseSection);
  const keywordKeys = sections.flatMap((section) => section.keywordKeys);

  return {
    part: part.part,
    code: part.code,
    title: part.title,
    isFinalFocus: part.isFinalFocus,
    clo: part.clo,
    questionCount: part.questionCount,
    summary: part.summary,
    sections,
    keywordKeys,
  };
}

/**
 * Tiền phân tích toàn bộ dữ liệu Tổng hợp A2.4 một lần duy nhất (dùng trong `useMemo`)
 * để gắn khóa ổn định (`sectionId + vị trí`) và tránh re-parse khi lật từng chip Active Recall.
 */
export function parseStudyGuideData(studyGuide: StudyGuideData): readonly ParsedStudyGuidePart[] {
  return studyGuide.parts.map(parsePart);
}
