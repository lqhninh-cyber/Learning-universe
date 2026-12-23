import type {
  ExamReviewFilter,
  ExamSessionSnapshot,
  GdhOptionIndex,
  GdhOptionLetter,
  GdhOptionOrder,
  GdhPartId,
  GdhQuizPartMeta,
  GdhQuizQuestion,
  MockExamGradeReport,
  PreparedQuizQuestion,
  QuizCloBreakdownItem,
  QuizFilterConfig,
  QuizPartBreakdownItem,
  QuizQuestionReviewItem,
  QuizScopeFilter,
} from './types';

export const OPTION_LETTERS: readonly [
  GdhOptionLetter,
  GdhOptionLetter,
  GdhOptionLetter,
  GdhOptionLetter,
] = ['A', 'B', 'C', 'D'];

export const MOCK_EXAM_DEFAULT_QUESTION_COUNT = 50;
export const MOCK_EXAM_DURATION_SECONDS = 45 * 60;

export const DEFAULT_GDH_PARTS: readonly GdhQuizPartMeta[] = [
  {
    id: 1,
    code: 'ND1',
    title: 'Nhập môn nghề giáo',
    clo: ['CLO1', 'CLO2', 'CLO3'],
    isFinalFocus: false,
    count: 52,
  },
  {
    id: 2,
    code: 'ND2',
    title: 'Những vấn đề chung của Giáo dục học',
    clo: ['CLO4'],
    isFinalFocus: true,
    count: 71,
  },
  {
    id: 3,
    code: 'ND3',
    title: 'Hoạt động giáo dục trong nhà trường phổ thông',
    clo: ['CLO5', 'CLO6'],
    isFinalFocus: true,
    count: 70,
  },
  {
    id: 4,
    code: 'ND4',
    title: 'Công tác chủ nhiệm lớp ở trường phổ thông',
    clo: ['CLO7'],
    isFinalFocus: true,
    count: 58,
  },
  {
    id: 5,
    code: 'ND5',
    title: 'Tổ chức Hoạt động trải nghiệm, hướng nghiệp',
    clo: ['CLO8', 'CLO9'],
    isFinalFocus: false,
    count: 49,
  },
];

export type RandomFn = () => number;

/**
 * Gỡ bỏ nhãn tiền tố A./B./C./D. nếu dữ liệu gốc đã đính sẵn ở đầu phương án,
 * tránh lặp "A. C. ..." sau khi xáo trộn thứ tự đáp án.
 */
export function stripLeadingOptionLabel(rawOption: string): string {
  return rawOption.replace(/^\s*[A-Da-d][.):]\s+/, '').trim();
}

/**
 * Xáo trộn mảng bất biến theo thuật toán Fisher–Yates.
 */
export function shuffleArray<T>(items: readonly T[], rng: RandomFn = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const rand = Math.min(0.999999999, Math.max(0, rng()));
    const j = Math.floor(rand * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

function parsePartScope(scope: QuizScopeFilter): GdhPartId | null {
  const match = /^part-([1-8])$/.exec(scope);
  return match ? (Number(match[1]) as GdhPartId) : null;
}

export function getScopeLabel(scope: QuizScopeFilter, parts?: readonly GdhQuizPartMeta[]): string {
  if (typeof scope !== 'string' || scope.length === 0) {
    return 'Tất cả ngân hàng';
  }
  if (parts) {
    const partId = parsePartScope(scope);
    const meta = partId === null ? undefined : parts.find((p) => p.id === partId);
    if (meta) return `${meta.code} · ${meta.title}`;
  }
  switch (scope) {
    case 'all':
      return 'Tất cả ngân hàng';
    case 'final-focus':
      return 'Trọng tâm cuối kỳ A2.4 (ND2, 3, 4)';
    case 'top-100':
      return 'Top 100 trọng tâm A2.4';
    case 'tier-1':
      return 'Chuẩn HCMUE Tầng 1';
    case 'supplemental-new':
      return 'Bổ trợ bổ sung';
    case 'part-1':
      return 'ND1 · Nhập môn nghề giáo';
    case 'part-2':
      return 'ND2 · Vấn đề chung GDH';
    case 'part-3':
      return 'ND3 · Hoạt động giáo dục';
    case 'part-4':
      return 'ND4 · Công tác chủ nhiệm';
    case 'part-5':
      return 'ND5 · HĐ trải nghiệm, HN';
    case 'wrong-book':
      return 'Sổ tay câu hay sai';
    default:
      return `Phần ${scope.replace('part-', '')}`;
  }
}

/** Câu thuộc bộ bổ sung mới (nhận diện qua sourceExam bắt đầu bằng Bổ trợ). */
export function isSupplementalNewQuestion(question: GdhQuizQuestion): boolean {
  return typeof question.sourceExam === 'string' && question.sourceExam.startsWith('Bổ trợ');
}

export function matchesQuizScope(
  question: GdhQuizQuestion,
  scope: QuizScopeFilter,
  wrongIdSet: ReadonlySet<string>,
  featuredIdSet?: ReadonlySet<string>,
): boolean {
  if (scope === 'all') return true;
  if (scope === 'final-focus') return question.isFinalFocus;
  if (scope === 'top-100') return featuredIdSet ? featuredIdSet.has(question.id) : false;
  if (scope === 'tier-1') return question.tier === 1;
  if (scope === 'supplemental-new') return isSupplementalNewQuestion(question);
  if (scope === 'wrong-book') return wrongIdSet.has(question.id);

  const partId = parsePartScope(scope);
  if (partId !== null) {
    return question.part === partId;
  }
  return true;
}

/**
 * Lọc danh sách câu hỏi theo phạm vi (scope) và tùy chọn ẩn câu cắm cờ (`hideFlagged`).
 * Với `top-100`, giữ nguyên thứ tự tuyển chọn trong `featuredIds`.
 */
export function filterQuizQuestions(
  questions: readonly GdhQuizQuestion[],
  filter: Pick<QuizFilterConfig, 'scope' | 'hideFlagged' | 'featuredIds'>,
  wrongQuestionIds: readonly string[] = [],
): GdhQuizQuestion[] {
  if (filter.scope === 'top-100') {
    const featuredIds = filter.featuredIds;
    if (!featuredIds || featuredIds.length === 0) {
      return [];
    }
    const byId = new Map<string, GdhQuizQuestion>();
    for (const question of questions) {
      if (filter.hideFlagged && question.flagged) continue;
      byId.set(question.id, question);
    }
    const ordered: GdhQuizQuestion[] = [];
    const seen = new Set<string>();
    for (const id of featuredIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const matched = byId.get(id);
      if (matched) {
        ordered.push(matched);
      }
    }
    return ordered;
  }

  const wrongSet = new Set(wrongQuestionIds);
  return questions.filter((question) => {
    if (filter.hideFlagged && question.flagged) {
      return false;
    }
    return matchesQuizScope(question, filter.scope, wrongSet);
  });
}

/**
 * Thống kê nhanh số câu khả dụng của từng bộ lọc phạm vi để hiển thị badge chính xác theo `hideFlagged`.
 */
export function countQuestionsByScope(
  questions: readonly GdhQuizQuestion[],
  hideFlagged: boolean,
  wrongQuestionIds: readonly string[] = [],
  featuredIds?: readonly string[],
): Readonly<Record<QuizScopeFilter, number>> {
  const wrongSet = new Set(wrongQuestionIds);
  const featuredSet = featuredIds ? new Set(featuredIds) : null;
  const counts: Record<QuizScopeFilter, number> = {
    all: 0,
    'final-focus': 0,
    'top-100': 0,
    'tier-1': 0,
    'supplemental-new': 0,
    'part-1': 0,
    'part-2': 0,
    'part-3': 0,
    'part-4': 0,
    'part-5': 0,
    'part-6': 0,
    'part-7': 0,
    'part-8': 0,
    'wrong-book': 0,
  };

  for (const q of questions) {
    if (hideFlagged && q.flagged) continue;
    counts.all += 1;
    if (q.isFinalFocus) counts['final-focus'] += 1;
    if (featuredSet?.has(q.id)) counts['top-100'] += 1;
    if (q.tier === 1) counts['tier-1'] += 1;
    if (isSupplementalNewQuestion(q)) counts['supplemental-new'] += 1;
    const partKey = `part-${q.part}` as QuizScopeFilter;
    counts[partKey] += 1;
    if (wrongSet.has(q.id)) counts['wrong-book'] += 1;
  }

  return counts;
}

/**
 * Chuẩn bị 1 câu hỏi để hiển thị: chuẩn hóa văn bản đáp án và xáo trộn A/B/C/D kèm ánh xạ lại `answerIndex`.
 */
export function prepareQuestion(
  question: GdhQuizQuestion,
  shuffleOptions: boolean,
  rng: RandomFn = Math.random,
): PreparedQuizQuestion {
  const baseIndices: readonly [GdhOptionIndex, GdhOptionIndex, GdhOptionIndex, GdhOptionIndex] = [
    0, 1, 2, 3,
  ];

  const optionOrder: readonly [GdhOptionIndex, GdhOptionIndex, GdhOptionIndex, GdhOptionIndex] =
    shuffleOptions
      ? (shuffleArray(baseIndices, rng) as unknown as [
          GdhOptionIndex,
          GdhOptionIndex,
          GdhOptionIndex,
          GdhOptionIndex,
        ])
      : baseIndices;

  const cleanedOptions: readonly [string, string, string, string] = [
    stripLeadingOptionLabel(question.options[optionOrder[0]]),
    stripLeadingOptionLabel(question.options[optionOrder[1]]),
    stripLeadingOptionLabel(question.options[optionOrder[2]]),
    stripLeadingOptionLabel(question.options[optionOrder[3]]),
  ];

  const remappedAnswerIndex = optionOrder.indexOf(question.answerIndex) as GdhOptionIndex;
  const isOptionsShuffled = optionOrder.some((origIdx, idx) => origIdx !== idx);

  return {
    ...question,
    options: cleanedOptions,
    answerIndex: remappedAnswerIndex,
    originalAnswerIndex: question.answerIndex,
    optionOrder,
    isOptionsShuffled,
  };
}

/**
 * Sinh bộ câu hỏi cho chế độ Luyện tập (Practice) theo cấu hình lọc và xáo trộn.
 */
export function preparePracticeDeck(
  questions: readonly GdhQuizQuestion[],
  config: QuizFilterConfig,
  wrongQuestionIds: readonly string[] = [],
  rng: RandomFn = Math.random,
): PreparedQuizQuestion[] {
  const filtered = filterQuizQuestions(questions, config, wrongQuestionIds);
  const shuffled = config.shuffleQuestions ? shuffleArray(filtered, rng) : filtered;
  const ordered = config.wrongFirst ? sortWrongFirst(shuffled, wrongQuestionIds) : shuffled;
  return ordered.map((question) => prepareQuestion(question, config.shuffleOptions, rng));
}

/**
 * Đẩy các câu nằm trong Sổ tay câu sai lên đầu, giữ nguyên thứ tự tương đối (ổn định).
 */
export function sortWrongFirst<T extends { readonly id: string }>(
  questions: readonly T[],
  wrongQuestionIds: readonly string[],
): T[] {
  const wrongSet = new Set(wrongQuestionIds);
  return [
    ...questions.filter((q) => wrongSet.has(q.id)),
    ...questions.filter((q) => !wrongSet.has(q.id)),
  ];
}

/**
 * Dựng lại câu hỏi đã chuẩn bị từ thứ tự đáp án đã lưu (khôi phục phiên thi),
 * ánh xạ lại chính xác `answerIndex`. Trả về `null` nếu thứ tự không phải hoán vị hợp lệ.
 */
export function restorePreparedQuestion(
  question: GdhQuizQuestion,
  optionOrder: GdhOptionOrder,
): PreparedQuizQuestion | null {
  if (new Set(optionOrder).size !== 4) return null;
  const cleaned = optionOrder.map((origIdx) => stripLeadingOptionLabel(question.options[origIdx]));
  return {
    ...question,
    options: cleaned as unknown as readonly [string, string, string, string],
    answerIndex: optionOrder.indexOf(question.answerIndex) as GdhOptionIndex,
    originalAnswerIndex: question.answerIndex,
    optionOrder,
    isOptionsShuffled: optionOrder.some((origIdx, idx) => origIdx !== idx),
  };
}

/**
 * Dựng lại toàn bộ bộ đề thi thử từ phiên đã lưu. Trả về `null` nếu ngân hàng câu hỏi
 * không còn đủ các câu của phiên (khi đó nên bỏ phiên cũ).
 */
export function restoreExamDeck(
  questions: readonly GdhQuizQuestion[],
  session: Pick<ExamSessionSnapshot, 'questionIds' | 'optionOrders'>,
): PreparedQuizQuestion[] | null {
  const byId = new Map(questions.map((q) => [q.id, q] as const));
  const deck: PreparedQuizQuestion[] = [];
  for (const id of session.questionIds) {
    const raw = byId.get(id);
    const order = session.optionOrders[id];
    if (!raw || !order) return null;
    const prepared = restorePreparedQuestion(raw, order);
    if (!prepared) return null;
    deck.push(prepared);
  }
  return deck.length > 0 ? deck : null;
}

export interface FilteredNavigationTargets {
  readonly prevIndex: number | null;
  readonly nextIndex: number | null;
}

/**
 * Tính chỉ số câu trước (`prevIndex`) và câu tiếp (`nextIndex`) trong bộ đề đầy đủ
 * dựa trên vị trí hiện tại (`currentDeckIndex`) và mảng chỉ số tăng dần của bộ lọc hiện hành
 * (`filteredDeckIndices`).
 *
 * Không dùng `indexOf(currentDeckIndex)` để tránh lỗi mất vị trí khi câu hiện tại vừa bị loại
 * khỏi bộ lọc (ví dụ vừa trả lời xong câu ở nhóm "Chưa làm" hoặc vừa làm đúng câu ở nhóm "Sai").
 */
export function resolveFilteredNavigation(
  currentDeckIndex: number,
  filteredDeckIndices: readonly number[],
): FilteredNavigationTargets {
  let prevIndex: number | null = null;
  let nextIndex: number | null = null;

  for (const idx of filteredDeckIndices) {
    if (idx < currentDeckIndex) {
      prevIndex = idx;
    } else if (idx > currentDeckIndex) {
      nextIndex = idx;
      break;
    }
  }

  return { prevIndex, nextIndex };
}

/**
 * Kiểm tra 1 mục xem lại có khớp bộ lọc sau thi hay không.
 * `correct-flagged` = làm đúng nhưng đã cắm cờ xem lại (nghi đoán may).
 */
export function matchesExamReviewFilter(
  item: QuizQuestionReviewItem,
  isFlagged: boolean,
  filter: ExamReviewFilter,
): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'wrong':
      return item.isAnswered && !item.isCorrect;
    case 'unanswered':
      return !item.isAnswered;
    case 'flagged':
      return isFlagged;
    case 'correct-flagged':
      return item.isCorrect && isFlagged;
  }
}

export function filterReviewItems(
  items: readonly QuizQuestionReviewItem[],
  flaggedIds: ReadonlySet<string>,
  filter: ExamReviewFilter,
): number[] {
  const indices: number[] = [];
  items.forEach((item, idx) => {
    if (matchesExamReviewFilter(item, flaggedIds.has(item.question.id), filter)) {
      indices.push(idx);
    }
  });
  return indices;
}

/**
 * Tìm mục có tỉ lệ đúng thấp nhất (chỉ xét nhóm có câu hỏi); `null` nếu không có điểm yếu rõ rệt
 * (chỉ 1 nhóm hoặc tất cả cùng tỉ lệ).
 */
export function findWeakestKey<
  T extends { readonly total: number; readonly accuracyPercent: number },
>(items: readonly T[], getKey: (item: T) => string): string | null {
  const active = items.filter((item) => item.total > 0);
  if (active.length < 2) return null;
  const lowest = Math.min(...active.map((item) => item.accuracyPercent));
  const highest = Math.max(...active.map((item) => item.accuracyPercent));
  if (lowest === highest) return null;
  const weakest = active.find((item) => item.accuracyPercent === lowest);
  return weakest ? getKey(weakest) : null;
}

/**
 * Phân bổ số lượng phần tử theo tỉ lệ phần dư lớn nhất (Hamilton / Largest Remainder)
 * nhằm bảo đảm tổng bằng đúng `targetTotal` và không vượt quá sức chứa của từng nhóm.
 */
function allocateProportionalQuotas(
  capacities: readonly number[],
  targetTotal: number,
  rng: RandomFn,
  preferEarlierOnTie = false,
): number[] {
  const totalAvailable = capacities.reduce((sum, count) => sum + count, 0);
  if (totalAvailable === 0 || targetTotal <= 0) {
    return capacities.map(() => 0);
  }
  if (targetTotal >= totalAvailable) {
    return [...capacities];
  }

  const quotas = capacities.map((cap) => (cap / totalAvailable) * targetTotal);
  const allocations = quotas.map((q, idx) => Math.min(capacities[idx]!, Math.floor(q)));
  let remaining = targetTotal - allocations.reduce((sum, count) => sum + count, 0);

  const candidates = quotas.map((q, idx) => ({
    idx,
    remainder: q - Math.floor(q),
    tieBreak: preferEarlierOnTie ? -idx : rng(),
  }));

  candidates.sort((a, b) => {
    if (Math.abs(b.remainder - a.remainder) > 1e-9) {
      return b.remainder - a.remainder;
    }
    return b.tieBreak - a.tieBreak;
  });

  for (const candidate of candidates) {
    if (remaining <= 0) break;
    if (allocations[candidate.idx]! < capacities[candidate.idx]!) {
      allocations[candidate.idx]! += 1;
      remaining -= 1;
    }
  }

  return allocations;
}

/**
 * Bốc ngẫu nhiên đề Thi thử chuẩn A2.4 (mặc định 50 câu):
 * - Ưu tiên phân tầng theo tỷ lệ Nội dung (ND1–ND5) có mặt trong bộ lọc đã chọn.
 * - Trong mỗi Nội dung, phân tầng cân đối giữa Tầng 1 (chuẩn HCMUE) và Tầng 2 (ưu tiên Tầng 1 khi lẻ).
 */
export function sampleMockExamQuestions(
  questions: readonly GdhQuizQuestion[],
  config: QuizFilterConfig,
  wrongQuestionIds: readonly string[] = [],
  targetCount: number = MOCK_EXAM_DEFAULT_QUESTION_COUNT,
  rng: RandomFn = Math.random,
): PreparedQuizQuestion[] {
  const pool = filterQuizQuestions(questions, config, wrongQuestionIds);
  if (pool.length === 0 || targetCount <= 0) {
    return [];
  }

  const finalCount = Math.min(targetCount, pool.length);
  let selectedRaw: GdhQuizQuestion[];

  if (pool.length <= finalCount) {
    selectedRaw = [...pool];
  } else {
    const partIds: readonly GdhPartId[] = [...new Set(pool.map((q) => q.part))].sort(
      (a, b) => a - b,
    );
    const partBuckets = partIds
      .map((partId) => ({
        partId,
        items: pool.filter((q) => q.part === partId),
      }))
      .filter((bucket) => bucket.items.length > 0);

    const partAllocations = allocateProportionalQuotas(
      partBuckets.map((b) => b.items.length),
      finalCount,
      rng,
      false,
    );

    selectedRaw = [];
    partBuckets.forEach((bucket, index) => {
      const partNeed = partAllocations[index] ?? 0;
      if (partNeed <= 0) return;

      const tier1Items = bucket.items.filter((q) => q.tier === 1);
      const tier2Items = bucket.items.filter((q) => q.tier === 2);

      const [tier1Quota, tier2Quota] = allocateProportionalQuotas(
        [tier1Items.length, tier2Items.length],
        partNeed,
        rng,
        true,
      );

      const pickedTier1 = shuffleArray(tier1Items, rng).slice(0, tier1Quota ?? 0);
      const pickedTier2 = shuffleArray(tier2Items, rng).slice(0, tier2Quota ?? 0);
      selectedRaw.push(...pickedTier1, ...pickedTier2);
    });
  }

  const ordered = config.shuffleQuestions
    ? shuffleArray(selectedRaw, rng)
    : config.scope === 'top-100' && config.featuredIds
      ? (() => {
          const orderMap = new Map(config.featuredIds.map((id, idx) => [id, idx] as const));
          return [...selectedRaw].sort(
            (a, b) => (orderMap.get(a.id) ?? Infinity) - (orderMap.get(b.id) ?? Infinity),
          );
        })()
      : selectedRaw.sort((a, b) => a.part - b.part || a.id.localeCompare(b.id));

  return ordered.map((question) => prepareQuestion(question, config.shuffleOptions, rng));
}

/**
 * Trích xuất danh sách mã CLO chuẩn hóa (ví dụ "CLO1", "CLO4, CLO5" -> ["CLO4", "CLO5"]).
 */
export function extractCloCodes(cloRaw: string): string[] {
  if (typeof cloRaw !== 'string') return ['CLO'];
  const matches = cloRaw.match(/CLO\s*\d+/gi);
  if (matches && matches.length > 0) {
    const unique = new Set(matches.map((token) => token.replace(/\s+/g, '').toUpperCase()));
    return [...unique];
  }
  const fallback = cloRaw.trim();
  return [fallback.length > 0 ? fallback : 'CLO'];
}

function roundPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function toPreparedQuestion(
  question: GdhQuizQuestion | PreparedQuizQuestion,
): PreparedQuizQuestion {
  if ('originalAnswerIndex' in question && 'optionOrder' in question) {
    return question;
  }
  return {
    ...question,
    originalAnswerIndex: question.answerIndex,
    optionOrder: [0, 1, 2, 3],
    isOptionsShuffled: false,
  };
}

/**
 * Chấm điểm bài thi thử theo thang điểm 10 kèm bảng phân tích tỉ lệ đúng theo từng ND1–ND5 và CLO.
 */
export function gradeMockExam(
  questions: readonly (GdhQuizQuestion | PreparedQuizQuestion)[],
  answers: Readonly<Record<string, GdhOptionIndex | null | undefined>>,
  metaParts: readonly GdhQuizPartMeta[] = DEFAULT_GDH_PARTS,
  durationSecondsUsed = 0,
): MockExamGradeReport {
  const totalQuestions = questions.length;
  let answeredCount = 0;
  let correctCount = 0;

  const partMetaById = new Map<GdhPartId, GdhQuizPartMeta>();
  const sourceParts = metaParts.length > 0 ? metaParts : DEFAULT_GDH_PARTS;
  for (const metaPart of sourceParts) {
    partMetaById.set(metaPart.id, metaPart);
  }
  for (const rawQuestion of questions) {
    if (!partMetaById.has(rawQuestion.part)) {
      const fallback = DEFAULT_GDH_PARTS.find((p) => p.id === rawQuestion.part);
      partMetaById.set(
        rawQuestion.part,
        fallback ?? {
          id: rawQuestion.part,
          code: `C${rawQuestion.part}`,
          title: `Phần ${rawQuestion.part}`,
          clo: [],
          isFinalFocus: false,
          count: 0,
        },
      );
    }
  }
  const partIds: readonly GdhPartId[] = [...partMetaById.keys()].sort((a, b) => a - b);

  const partCounters = new Map<GdhPartId, { total: number; answered: number; correct: number }>();
  for (const p of partIds) {
    partCounters.set(p, { total: 0, answered: 0, correct: 0 });
  }

  const cloCounters = new Map<string, { total: number; answered: number; correct: number }>();
  const items: QuizQuestionReviewItem[] = [];

  for (const rawQuestion of questions) {
    const question = toPreparedQuestion(rawQuestion);
    const rawSelected = answers[question.id];
    const selectedOption: GdhOptionIndex | null =
      rawSelected === 0 || rawSelected === 1 || rawSelected === 2 || rawSelected === 3
        ? rawSelected
        : null;
    const isAnswered = selectedOption !== null;
    const isCorrect = isAnswered && selectedOption === question.answerIndex;

    if (isAnswered) answeredCount += 1;
    if (isCorrect) correctCount += 1;

    const partStat = partCounters.get(question.part);
    if (partStat) {
      partStat.total += 1;
      if (isAnswered) partStat.answered += 1;
      if (isCorrect) partStat.correct += 1;
    }

    for (const cloCode of extractCloCodes(question.clo)) {
      const cloStat = cloCounters.get(cloCode) ?? { total: 0, answered: 0, correct: 0 };
      cloStat.total += 1;
      if (isAnswered) cloStat.answered += 1;
      if (isCorrect) cloStat.correct += 1;
      cloCounters.set(cloCode, cloStat);
    }

    items.push({
      question,
      selectedOption,
      isAnswered,
      isCorrect,
    });
  }

  const wrongCount = answeredCount - correctCount;
  const unansweredCount = totalQuestions - answeredCount;
  const scoreOn10 =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 100 : 0;
  const accuracyPercent = roundPercent(correctCount, totalQuestions);

  const partBreakdown: QuizPartBreakdownItem[] = partIds.map((partId) => {
    const meta = partMetaById.get(partId)!;
    const stat = partCounters.get(partId) ?? { total: 0, answered: 0, correct: 0 };
    return {
      partId,
      code: meta.code,
      title: meta.title,
      isFinalFocus: meta.isFinalFocus,
      total: stat.total,
      answered: stat.answered,
      correct: stat.correct,
      accuracyPercent: roundPercent(stat.correct, stat.total),
    };
  });

  const cloBreakdown: QuizCloBreakdownItem[] = [...cloCounters.entries()]
    .sort(([cloA], [cloB]) => cloA.localeCompare(cloB, undefined, { numeric: true }))
    .map(([clo, stat]) => ({
      clo,
      total: stat.total,
      answered: stat.answered,
      correct: stat.correct,
      accuracyPercent: roundPercent(stat.correct, stat.total),
    }));

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    unansweredCount,
    scoreOn10,
    accuracyPercent,
    durationSecondsUsed: Math.max(0, Math.round(durationSecondsUsed)),
    partBreakdown,
    cloBreakdown,
    items,
  };
}
