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
  const safeId = typeof section.id === 'string' ? section.id : 'section';
  const safeTitle = typeof section.title === 'string' ? section.title : '';
  const safeSourceRef = typeof section.sourceRef === 'string' ? section.sourceRef : '';
  const searchChunks: string[] = [safeTitle, safeSourceRef];

  const rawBullets = Array.isArray(section.bullets) ? section.bullets : [];
  const bullets = rawBullets.map((bullet, bulletIdx) => {
    const safeBullet = typeof bullet === 'string' ? bullet : '';
    searchChunks.push(stripStudyGuideMarkup(safeBullet));
    return attachKeywordKeys(safeBullet, `${safeId}:b${bulletIdx}`, keywordKeys);
  });

  let table: ParsedStudyGuideTable | undefined;
  if (section.table && Array.isArray(section.table.headers) && Array.isArray(section.table.rows)) {
    const safeHeaders = section.table.headers.map((h) => (typeof h === 'string' ? h : ''));
    searchChunks.push(...safeHeaders);
    const rows = section.table.rows
      .filter((row): row is readonly string[] => Array.isArray(row))
      .map((row, rowIdx) =>
        row.map((cell, cellIdx) => {
          const safeCell = typeof cell === 'string' ? cell : '';
          searchChunks.push(stripStudyGuideMarkup(safeCell));
          return attachKeywordKeys(safeCell, `${safeId}:t${rowIdx}-${cellIdx}`, keywordKeys);
        }),
      );
    table = {
      headers: safeHeaders,
      rows,
    };
  }

  const rawTraps = Array.isArray(section.traps) ? section.traps : [];
  const traps: ParsedStudyGuideTrap[] = rawTraps.map((trap: StudyGuideTrap, trapIdx) => {
    const safeTrapTitle = typeof trap?.title === 'string' ? trap.title : '';
    const safeTrapDetail = typeof trap?.detail === 'string' ? trap.detail : '';
    const safeRelatedIds = Array.isArray(trap?.relatedIds)
      ? trap.relatedIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];
    searchChunks.push(safeTrapTitle, stripStudyGuideMarkup(safeTrapDetail), ...safeRelatedIds);
    return {
      title: safeTrapTitle,
      detailTokens: attachKeywordKeys(safeTrapDetail, `${safeId}:tr${trapIdx}`, keywordKeys),
      relatedIds: safeRelatedIds,
    };
  });

  return {
    id: safeId,
    title: safeTitle,
    sourceRef: safeSourceRef,
    bullets,
    table,
    traps,
    keywordKeys,
    searchText: searchChunks.join(' '),
  };
}

function parsePart(part: StudyGuidePart): ParsedStudyGuidePart {
  const rawSections = Array.isArray(part.sections) ? part.sections : [];
  const sections = rawSections.map(parseSection);
  const keywordKeys = sections.flatMap((section) => section.keywordKeys);
  const safeClo = Array.isArray(part.clo)
    ? part.clo.filter((code): code is string => typeof code === 'string' && code.length > 0)
    : [];

  return {
    part: typeof part.part === 'number' && Number.isFinite(part.part) ? part.part : 1,
    code: typeof part.code === 'string' ? part.code : `ND${part.part ?? 1}`,
    title: typeof part.title === 'string' ? part.title : '',
    isFinalFocus: Boolean(part.isFinalFocus),
    clo: safeClo,
    questionCount:
      typeof part.questionCount === 'number' && Number.isFinite(part.questionCount)
        ? part.questionCount
        : 0,
    summary: typeof part.summary === 'string' ? part.summary : '',
    sections,
    keywordKeys,
  };
}

/**
 * Tiền phân tích toàn bộ dữ liệu Tổng hợp A2.4 một lần duy nhất (dùng trong `useMemo`)
 * để gắn khóa ổn định (`sectionId + vị trí`) và tránh re-parse khi lật từng chip Active Recall.
 */
export function parseStudyGuideData(
  studyGuide: StudyGuideData | null | undefined,
): readonly ParsedStudyGuidePart[] {
  if (!studyGuide || !Array.isArray(studyGuide.parts)) return [];
  return studyGuide.parts.map(parsePart);
}
