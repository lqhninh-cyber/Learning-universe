import { ROUTES } from '@/shared/config/routes';
import type { SubjectThemeId } from '@/shared/theme/subject-themes';
import { gdhQuizBankLoader, pldcQuizBankLoader, type QuizBankLoader } from './quizLoader';
import { getValidScopesForCourse, isValidQuizScope, type QuizScopeSource } from './quizStorage';
import type { GdhQuizBank, QuizScopeFilter, StudyGuideData } from './types';

export { getValidScopesForCourse, isValidQuizScope, type QuizScopeSource };

let cachedGdhStudyGuide: StudyGuideData | null = null;
let inflightGdhStudyGuide: Promise<StudyGuideData> | null = null;

/** Trả về dữ liệu Tổng hợp kiến thức GDH nếu đã được nạp lazy trước đó. */
export function getCachedGdhStudyGuide(): StudyGuideData | null {
  return cachedGdhStudyGuide;
}

/**
 * Nạp lazy tệp `gdh-study-guide.json` (tách thành chunk độc lập, chỉ tải khi mở tab tóm tắt).
 */
export function loadGdhStudyGuide(): Promise<StudyGuideData> {
  if (cachedGdhStudyGuide) {
    return Promise.resolve(cachedGdhStudyGuide);
  }
  if (!inflightGdhStudyGuide) {
    inflightGdhStudyGuide = import('@/data/gdh-study-guide.json')
      .then((mod) => {
        const data = (mod.default ?? mod) as StudyGuideData;
        cachedGdhStudyGuide = data;
        return data;
      })
      .finally(() => {
        inflightGdhStudyGuide = null;
      });
  }
  return inflightGdhStudyGuide;
}

export type QuizCourseId = 'gdh' | 'pldc';

export interface QuizMockExamConfig {
  readonly questionCount: number;
  readonly durationMinutes: number;
  /** Nhãn tab chế độ thi thử, ví dụ "Thi thử A2.4". */
  readonly label: string;
}

export interface QuizFeaturedFilter {
  readonly key: 'top-100';
  readonly label: string;
  readonly tooltip?: string;
  readonly ids: readonly string[];
}

/** 100 câu trọng tâm tuyển chọn ôn thi kết thúc học phần A2.4 (giữ nguyên thứ tự tuyển chọn). */
export const GDH_TOP_100_IDS: readonly string[] = [
  'gdh-068',
  'gdh-055',
  'gdh-124',
  'gdh-044',
  'gdh-021',
  'gdh-317',
  'gdh-321',
  'gdh-402',
  'gdh-262',
  'gdh-329',
  'gdh-179',
  'gdh-185',
  'gdh-258',
  'gdh-035',
  'gdh-165',
  'gdh-053',
  'gdh-099',
  'gdh-077',
  'gdh-027',
  'gdh-010',
  'gdh-268',
  'gdh-269',
  'gdh-270',
  'gdh-150',
  'gdh-161',
  'gdh-272',
  'gdh-013',
  'gdh-015',
  'gdh-211',
  'gdh-273',
  'gdh-006',
  'gdh-214',
  'gdh-042',
  'gdh-227',
  'gdh-144',
  'gdh-351',
  'gdh-070',
  'gdh-353',
  'gdh-001',
  'gdh-275',
  'gdh-221',
  'gdh-025',
  'gdh-072',
  'gdh-228',
  'gdh-223',
  'gdh-136',
  'gdh-078',
  'gdh-358',
  'gdh-040',
  'gdh-361',
  'gdh-224',
  'gdh-281',
  'gdh-201',
  'gdh-060',
  'gdh-237',
  'gdh-226',
  'gdh-067',
  'gdh-285',
  'gdh-043',
  'gdh-059',
  'gdh-189',
  'gdh-289',
  'gdh-107',
  'gdh-159',
  'gdh-108',
  'gdh-140',
  'gdh-181',
  'gdh-188',
  'gdh-171',
  'gdh-297',
  'gdh-298',
  'gdh-299',
  'gdh-371',
  'gdh-230',
  'gdh-296',
  'gdh-198',
  'gdh-217',
  'gdh-045',
  'gdh-126',
  'gdh-176',
  'gdh-186',
  'gdh-295',
  'gdh-026',
  'gdh-081',
  'gdh-113',
  'gdh-048',
  'gdh-115',
  'gdh-168',
  'gdh-017',
  'gdh-292',
  'gdh-380',
  'gdh-293',
  'gdh-294',
  'gdh-234',
  'gdh-125',
  'gdh-382',
  'gdh-202',
  'gdh-071',
  'gdh-178',
  'gdh-233',
];

/**
 * Cấu hình theo học phần cho Quiz Engine dùng chung.
 * Toàn bộ giao diện, trạng thái và bộ máy bốc đề đều dùng chung; chỉ cấu hình này khác nhau.
 */
export interface QuizCourseConfig {
  readonly courseId: QuizCourseId;
  readonly courseCode: string;
  /** Danh sách slug / alias hợp lệ trỏ tới học phần (so khớp không phân biệt hoa/thường). */
  readonly slugs: readonly string[];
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
  /** Danh sách phần/chương tùy chọn để sinh phạm vi động (nếu chưa có sẽ dùng `bankSummary.partCount`). */
  readonly parts?: readonly { readonly id: number }[];
  /** Hiển thị nút lọc "Trọng tâm" (chỉ khi một phần nội dung không thi cuối kỳ). */
  readonly showFinalFocusFilter: boolean;
  readonly finalFocusLabel: string;
  readonly finalFocusTooltip: string;
  /** Bộ lọc tuyển chọn theo danh sách ID riêng của học phần (ví dụ Top 100 GDH). */
  readonly featuredFilter?: QuizFeaturedFilter;
  /** Phạm vi mặc định khi chưa có tùy chọn nào được lưu. */
  readonly defaultScope: QuizScopeFilter;
  /** Slug chủ đề giao diện (màu nền, khí quyển, biến CSS `--subject-*`). */
  readonly themeSlug: SubjectThemeId;
  /** Nhãn phạm vi "Tất cả" (tooltip). */
  readonly allScopeTooltip: string;
  /** Cờ nhẹ báo học phần có tab Tổng hợp kiến thức hay không (không cần nạp JSON trước). */
  readonly hasStudyGuide: boolean;
  /** Bộ nạp lazy dữ liệu tổng hợp kiến thức cuối kỳ (chỉ tải khi người dùng mở tab). */
  readonly loadStudyGuide?: () => Promise<StudyGuideData>;
  readonly getCachedStudyGuide?: () => StudyGuideData | null;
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
  slugs: ['giao-duc-hoc', 'gdh', 'educ2802', 'pedagogy'],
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
  featuredFilter: {
    key: 'top-100',
    label: 'Top 100',
    tooltip: '100 câu trọng tâm tuyển chọn ôn thi kết thúc học phần A2.4',
    ids: GDH_TOP_100_IDS,
  },
  defaultScope: 'final-focus',
  themeSlug: 'giao-duc-hoc',
  allScopeTooltip: 'Toàn bộ ngân hàng câu hỏi EDUC2802',
  hasStudyGuide: true,
  loadStudyGuide: loadGdhStudyGuide,
  getCachedStudyGuide: getCachedGdhStudyGuide,
  ...fromLoader(gdhQuizBankLoader),
};

export const PLDC_COURSE_CONFIG: QuizCourseConfig = {
  courseId: 'pldc',
  courseCode: 'POLI1903',
  slugs: ['phap-luat-dai-cuong', 'pldc', 'poli1903'],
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
  themeSlug: 'phap-luat-dai-cuong',
  allScopeTooltip: 'Toàn bộ ngân hàng câu hỏi POLI1903',
  hasStudyGuide: false,
  ...fromLoader(pldcQuizBankLoader),
};

export const QUIZ_COURSE_CONFIGS: Readonly<Record<QuizCourseId, QuizCourseConfig>> = {
  gdh: GDH_COURSE_CONFIG,
  pldc: PLDC_COURSE_CONFIG,
};

/**
 * Tra cứu cấu hình học phần trắc nghiệm theo `subjectSlug` hoặc mã học phần (không phân biệt hoa/thường).
 * Trả về `null` nếu học phần chưa đăng ký ngân hàng trắc nghiệm (tuyệt đối không fallback về GDH).
 */
export function getQuizCourseBySlug(subjectSlug?: string | null): QuizCourseConfig | null {
  const normalized = subjectSlug?.trim().toLowerCase();
  if (!normalized) return null;

  for (const config of Object.values(QUIZ_COURSE_CONFIGS)) {
    if (
      config.courseId.toLowerCase() === normalized ||
      config.courseCode.toLowerCase() === normalized ||
      config.themeSlug.toLowerCase() === normalized ||
      config.slugs.some((slug) => slug.toLowerCase() === normalized)
    ) {
      return config;
    }
  }

  return null;
}
