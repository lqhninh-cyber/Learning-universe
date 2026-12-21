import { ROUTES } from '@/shared/config/routes';
import { gdhQuizBankLoader, pldcQuizBankLoader, type QuizBankLoader } from './quizLoader';
import type { GdhQuizBank, QuizScopeFilter } from './types';

export type QuizCourseId = 'gdh' | 'pldc';

export interface QuizMockExamConfig {
  readonly questionCount: number;
  readonly durationMinutes: number;
  /** Nhãn tab chế độ thi thử, ví dụ "Thi thử A2.4". */
  readonly label: string;
}

/**
 * Cấu hình theo học phần cho Quiz Engine dùng chung.
 * Toàn bộ giao diện, trạng thái và bộ máy bốc đề đều dùng chung; chỉ cấu hình này khác nhau.
 */
export interface QuizCourseConfig {
  readonly courseId: QuizCourseId;
  readonly courseCode: string;
  readonly title: string;
  readonly backLink: string;
  readonly backLabel: string;
  /** Tiền tố khóa `localStorage`; khóa thực tế là `<prefix>-quiz-v1` và `<prefix>-exam-session-v1`. */
  readonly storagePrefix: string;
  /** Định danh ứng dụng trong tệp sao lưu tiến độ `.json`. */
  readonly backupAppId: string;
  /** Tiền tố tên tệp sao lưu tải về. */
  readonly backupFilePrefix: string;
  readonly mockExamConfig: QuizMockExamConfig;
  /** Số liệu tóm tắt hiển thị ở thẻ học phần (không cần nạp tệp JSON; có test đối chiếu với ngân hàng). */
  readonly bankSummary: { readonly totalQuestions: number; readonly partCount: number };
  /** Hiển thị nút lọc "Trọng tâm" (chỉ khi một phần nội dung không thi cuối kỳ). */
  readonly showFinalFocusFilter: boolean;
  readonly finalFocusLabel: string;
  readonly finalFocusTooltip: string;
  /** Phạm vi mặc định khi chưa có tùy chọn nào được lưu. */
  readonly defaultScope: QuizScopeFilter;
  /** Slug chủ đề giao diện (màu nền, khí quyển). */
  readonly themeSlug: 'giao-duc-hoc';
  /** Nhãn phạm vi "Tất cả" (tooltip). */
  readonly allScopeTooltip: string;
  readonly loadBank: () => Promise<GdhQuizBank>;
  readonly getCachedBank: () => GdhQuizBank | null;
}

export interface QuizCourseStorageKeys {
  readonly state: string;
  readonly examSession: string;
}

export function getQuizStorageKeys(config: Pick<QuizCourseConfig, 'storagePrefix'>) {
  return {
    state: `${config.storagePrefix}-quiz-v1`,
    examSession: `${config.storagePrefix}-exam-session-v1`,
  } satisfies QuizCourseStorageKeys;
}

export function getMockExamDurationSeconds(config: Pick<QuizCourseConfig, 'mockExamConfig'>) {
  return config.mockExamConfig.durationMinutes * 60;
}

function fromLoader(loader: QuizBankLoader) {
  return { loadBank: loader.load, getCachedBank: loader.getCached };
}

export const GDH_COURSE_CONFIG: QuizCourseConfig = {
  courseId: 'gdh',
  courseCode: 'EDUC2802',
  title: 'Giáo dục học',
  backLink: ROUTES.subjectOverview('giao-duc-hoc'),
  backLabel: 'Giáo dục học',
  // GIỮ NGUYÊN khóa cũ: learning-universe-gdh-quiz-v1 / learning-universe-gdh-exam-session-v1
  storagePrefix: 'learning-universe-gdh',
  backupAppId: 'learning-universe-gdh-quiz',
  backupFilePrefix: 'gdh-tien-do-hoc-tap',
  mockExamConfig: { questionCount: 50, durationMinutes: 45, label: 'Thi thử A2.4' },
  bankSummary: { totalQuestions: 400, partCount: 5 },
  showFinalFocusFilter: true,
  finalFocusLabel: 'Trọng tâm A2.4',
  finalFocusTooltip: 'Câu trọng tâm thi kết thúc học phần A2.4 (ND2, ND3, ND4)',
  defaultScope: 'final-focus',
  themeSlug: 'giao-duc-hoc',
  allScopeTooltip: 'Toàn bộ ngân hàng câu hỏi EDUC2802',
  ...fromLoader(gdhQuizBankLoader),
};

export const PLDC_COURSE_CONFIG: QuizCourseConfig = {
  courseId: 'pldc',
  courseCode: 'POLI1903',
  title: 'Pháp luật đại cương',
  backLink: ROUTES.learningSpace,
  backLabel: 'Không gian học tập',
  storagePrefix: 'learning-universe-pldc',
  backupAppId: 'learning-universe-pldc-quiz',
  backupFilePrefix: 'pldc-tien-do-hoc-tap',
  mockExamConfig: { questionCount: 40, durationMinutes: 45, label: 'Thi thử A.2.1' },
  bankSummary: { totalQuestions: 334, partCount: 8 },
  // Cả 8 chương đều thi cuối kỳ nên ẩn nút lọc trọng tâm cho gọn thanh lọc.
  showFinalFocusFilter: false,
  finalFocusLabel: 'Thi cuối kỳ',
  finalFocusTooltip: 'Câu thi kết thúc học phần',
  defaultScope: 'all',
  themeSlug: 'giao-duc-hoc',
  allScopeTooltip: 'Toàn bộ ngân hàng câu hỏi POLI1903',
  ...fromLoader(pldcQuizBankLoader),
};

export const QUIZ_COURSE_CONFIGS: Readonly<Record<QuizCourseId, QuizCourseConfig>> = {
  gdh: GDH_COURSE_CONFIG,
  pldc: PLDC_COURSE_CONFIG,
};
