export type GdhPartId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type GdhTier = 1 | 2;
export type GdhOptionIndex = 0 | 1 | 2 | 3;
export type GdhOptionLetter = 'A' | 'B' | 'C' | 'D';

export interface GdhQuizPartMeta {
  readonly id: GdhPartId;
  readonly code: string;
  readonly title: string;
  readonly clo: readonly string[];
  readonly isFinalFocus: boolean;
  readonly count: number;
}

export interface GdhQuizMeta {
  readonly courseCode: string;
  readonly courseName: string;
  readonly institution: string;
  readonly version: string;
  readonly totalQuestions: number;
  readonly tier1Count: number;
  readonly tier2Count: number;
  readonly finalFocusCount: number;
  readonly flaggedCount?: number;
  readonly correctedFromSourceCount: number;
  readonly parts: readonly GdhQuizPartMeta[];
}

export interface GdhQuizQuestion {
  readonly id: string;
  readonly part: GdhPartId;
  readonly clo: string;
  readonly isFinalFocus: boolean;
  readonly tier: GdhTier;
  readonly sourceExam: string;
  readonly sourceQuestion: number;
  readonly question: string;
  readonly options: readonly [string, string, string, string];
  readonly answerIndex: GdhOptionIndex;
  readonly explanation: string;
  readonly sourceCorrected: boolean;
  readonly flagged?: boolean;
  readonly flaggedNote?: string | null;
}

export interface GdhQuizBank {
  readonly meta: GdhQuizMeta;
  readonly questions: readonly GdhQuizQuestion[];
}

export type QuizMode = 'practice' | 'exam' | 'study-guide';

export interface StudyGuideMeta {
  readonly courseCode: string;
  readonly courseName: string;
  readonly institution: string;
  readonly examCode: string;
  readonly examTitle: string;
  readonly examWeight: string;
  readonly cloFocus: readonly string[];
  readonly version: string;
  readonly totalParts: number;
  readonly totalFinalQuestions: number;
  readonly totalQuestions?: number;
  readonly extendedClo?: readonly string[];
  readonly scopeNote?: string;
  readonly markupHint: string;
}

export interface StudyGuideTable {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface StudyGuideTrap {
  readonly title: string;
  readonly detail: string;
  readonly relatedIds: readonly string[];
}

export interface StudyGuideSection {
  readonly id: string;
  readonly title: string;
  readonly sourceRef: string;
  readonly bullets: readonly string[];
  readonly table?: StudyGuideTable;
  readonly traps: readonly StudyGuideTrap[];
}

export interface StudyGuidePart {
  readonly part: number;
  readonly code: string;
  readonly title: string;
  readonly isFinalFocus: boolean;
  readonly clo: readonly string[];
  readonly questionCount: number;
  readonly summary: string;
  readonly sections: readonly StudyGuideSection[];
}

export interface StudyGuideData {
  readonly meta: StudyGuideMeta;
  readonly parts: readonly StudyGuidePart[];
}

export type QuizScopeFilter =
  | 'all'
  | 'final-focus'
  | 'top-100'
  | 'tier-1'
  | 'supplemental-new'
  | `part-${GdhPartId}`
  | 'wrong-book';

export interface QuizFilterConfig {
  readonly scope: QuizScopeFilter;
  readonly hideFlagged: boolean;
  readonly shuffleQuestions: boolean;
  readonly shuffleOptions: boolean;
  /** Luyện tập: đẩy các câu đang nằm trong Sổ tay câu sai lên đầu bộ đề. */
  readonly wrongFirst?: boolean;
  /** Danh sách ID tuyển chọn theo thứ tự cho bộ lọc nổi bật (ví dụ Top 100 GDH). */
  readonly featuredIds?: readonly string[];
}

/**
 * Câu hỏi đã sẵn sàng hiển thị (đã làm sạch tiền tố A/B/C/D thừa nếu có
 * và ánh xạ lại `answerIndex` chính xác sau khi xáo trộn đáp án).
 */
export interface PreparedQuizQuestion extends GdhQuizQuestion {
  readonly originalAnswerIndex: GdhOptionIndex;
  readonly optionOrder: readonly [GdhOptionIndex, GdhOptionIndex, GdhOptionIndex, GdhOptionIndex];
  readonly isOptionsShuffled: boolean;
}

export interface QuizPartBreakdownItem {
  readonly partId: GdhPartId;
  readonly code: string;
  readonly title: string;
  readonly isFinalFocus: boolean;
  readonly total: number;
  readonly answered: number;
  readonly correct: number;
  readonly accuracyPercent: number;
}

export interface QuizCloBreakdownItem {
  readonly clo: string;
  readonly total: number;
  readonly answered: number;
  readonly correct: number;
  readonly accuracyPercent: number;
}

export interface QuizQuestionReviewItem {
  readonly question: PreparedQuizQuestion;
  readonly selectedOption: GdhOptionIndex | null;
  readonly isAnswered: boolean;
  readonly isCorrect: boolean;
}

export interface MockExamGradeReport {
  readonly totalQuestions: number;
  readonly answeredCount: number;
  readonly correctCount: number;
  readonly wrongCount: number;
  readonly unansweredCount: number;
  /** Điểm quy đổi thang 10 làm tròn 2 chữ số thập phân. */
  readonly scoreOn10: number;
  /** Tỉ lệ đúng (%) làm tròn 1 chữ số thập phân. */
  readonly accuracyPercent: number;
  readonly durationSecondsUsed: number;
  readonly partBreakdown: readonly QuizPartBreakdownItem[];
  readonly cloBreakdown: readonly QuizCloBreakdownItem[];
  readonly items: readonly QuizQuestionReviewItem[];
}

export interface PersistedPracticeAnswer {
  readonly selectedOption: GdhOptionIndex;
  readonly isCorrect: boolean;
  readonly updatedAt: string;
}

export interface MockExamHistoryEntry {
  readonly id: string;
  readonly completedAt: string;
  readonly scope: QuizScopeFilter;
  readonly hideFlagged: boolean;
  readonly durationSecondsUsed: number;
  readonly totalQuestions: number;
  readonly correctCount: number;
  readonly wrongCount: number;
  readonly unansweredCount: number;
  readonly scoreOn10: number;
  readonly accuracyPercent: number;
  readonly partBreakdown: readonly QuizPartBreakdownItem[];
  readonly cloBreakdown: readonly QuizCloBreakdownItem[];
}

export interface GdhQuizPreferences {
  readonly lastMode: QuizMode;
  readonly scope: QuizScopeFilter;
  readonly hideFlagged: boolean;
  readonly shuffleEnabled: boolean;
  readonly focusMode: boolean;
  readonly lastPracticeQuestionId: string | null;
}

export interface GdhQuizPersistedState {
  readonly schemaVersion: 1;
  readonly preferences: GdhQuizPreferences;
  readonly practiceAnswers: Readonly<Record<string, PersistedPracticeAnswer>>;
  readonly wrongQuestionIds: readonly string[];
  /** Số lần làm đúng liên tiếp của một câu đang nằm trong `wrongQuestionIds` (đủ 2 lần sẽ tự gỡ). */
  readonly wrongRecoveryStreaks: Readonly<Record<string, number>>;
  readonly mockExamHistory: readonly MockExamHistoryEntry[];
}

/** Bộ lọc xem lại bài thi thử sau khi nộp. */
export type ExamReviewFilter = 'all' | 'wrong' | 'unanswered' | 'flagged' | 'correct-flagged';

export type GdhOptionOrder = readonly [
  GdhOptionIndex,
  GdhOptionIndex,
  GdhOptionIndex,
  GdhOptionIndex,
];

/** Cấu hình đề thi thử đang làm dở (đủ để dựng lại đúng bộ đề). */
export interface ExamSessionConfig {
  readonly scope: QuizScopeFilter;
  readonly hideFlagged: boolean;
  readonly shuffleOptions: boolean;
}

/** Phiên thi thử đang mở, lưu để tải lại trang vẫn khôi phục nguyên trạng. */
export interface ExamSessionSnapshot {
  readonly schemaVersion: 1;
  readonly questionIds: readonly string[];
  /** Thứ tự đáp án đã xáo của từng câu để khôi phục chính xác ánh xạ nswerIndex. */
  readonly optionOrders: Readonly<Record<string, GdhOptionOrder>>;
  /** Đáp án đã chọn (theo vị trí hiển thị A/B/C/D) của từng câu. */
  readonly answers: Readonly<Record<string, GdhOptionIndex>>;
  readonly flaggedIds: readonly string[];
  readonly remainingSeconds: number;
  readonly startedAt: string;
  readonly savedAt: string;
  readonly config: ExamSessionConfig;
}

/** Tệp sao lưu tiến độ học tập GDH (.json). */
export interface GdhProgressBackup {
  /** Định danh ứng dụng/học phần của tệp sao lưu (khác nhau theo từng học phần). */
  readonly app: string;
  readonly schemaVersion: 1;
  readonly exportedAt: string;
  readonly wrongQuestionIds: readonly string[];
  readonly wrongRecoveryStreaks: Readonly<Record<string, number>>;
  readonly practiceAnswers: Readonly<Record<string, PersistedPracticeAnswer>>;
  readonly mockExamHistory: readonly MockExamHistoryEntry[];
}
