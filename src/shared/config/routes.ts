/**
 * Hằng số đường dẫn tiếng Việt không dấu (kebab-case) theo quyết định D8.
 */
export const ROUTES = {
  home: '/',
  learningSpace: '/learning-space',
  subjects: '/mon-hoc',
  courses: '/courses',
  subjectOverview: (subjectSlug: string) => `/mon-hoc/${subjectSlug}`,
  courseOverview: (courseSlug: string) => `/courses/${courseSlug}`,
  subjectExams: (subjectSlug: string) => `/mon-hoc/${subjectSlug}/de-thi`,
  coursesExams: (subjectSlug: string) => `/courses/${subjectSlug}/de-thi`,
  subjectReview: (subjectSlug: string) => `/mon-hoc/${subjectSlug}/on-tap`,
  coursesReview: (subjectSlug: string) => `/courses/${subjectSlug}/on-tap`,
  gdhQuiz: '/mon-hoc/giao-duc-hoc/trac-nghiem',
  gdhQuizDirect: '/giao-duc-hoc/trac-nghiem',
  pldcQuiz: '/mon-hoc/phap-luat-dai-cuong/trac-nghiem',
  pldcQuizCourses: '/courses/phap-luat-dai-cuong/trac-nghiem',
  pldcQuizDirect: '/phap-luat-dai-cuong/trac-nghiem',
  subjectQuiz: (subjectSlug: string) => `/mon-hoc/${subjectSlug}/trac-nghiem`,
  coursesQuiz: (subjectSlug: string) => `/courses/${subjectSlug}/trac-nghiem`,
  lesson: (subjectSlug: string, chapterSlug: string, lessonSlug: string) =>
    `/mon-hoc/${subjectSlug}/${chapterSlug}/${lessonSlug}`,
  lessonShortcut: (lessonOrChapterSlug: string) => `/bai-hoc/${lessonOrChapterSlug}`,
  glossary: '/thuat-ngu',
  mathInk: '/bang-viet',
  sanctuary: '/thu-gian',
  sanctuaryTab: (tab: 'di-san' | 'bida') => `/thu-gian?tab=${tab}`,
  adminUsers: '/admin/users',
  profile: '/ho-so',
  account: {
    root: '/ca-nhan',
  },
  devUi: '/dev/ui',
  devMdx: '/dev/mdx',
  devPreview: '/dev/preview',
  devFigures: '/dev/figures',
  uiPreview: '/ui-preview',
  colorSystemPreview: '/color-system-preview',
} as const;

/**
 * Liên kết mặc định tới tệp PDF giáo trình chính thức (không bao giờ trỏ vào thư mục Drive chung).
 */
export const GOOGLE_DRIVE_DOCS_URL =
  'https://drive.google.com/file/d/1Jc3J6XZd7HKHOCsJu9w6C84FIsCNS3iM/view?usp=drive_link';

/**
 * Liên kết xem trực tiếp tệp PDF giáo trình chính và tài liệu ôn tập trên Google Drive.
 */
export const COURSE_DIRECT_PDF_LINKS: Record<string, string> = {
  'cau-truc-dai-so':
    'https://drive.google.com/file/d/17drWozpQN-4jt4si1hhCHoXslUFkYtKm/view?usp=drive_link',
  'hinh-hoc-affine':
    'https://drive.google.com/file/d/1_8iCwa-pkqmD8wNyMwKiqMKJwq4m9hxw/view?usp=drive_link',
  'giai-tich-ham-mot-bien':
    'https://drive.google.com/file/d/1VWzmofOUrvvHF_Jz7vViVy3zLNZPhL7Z/view?usp=drive_link',
  'dai-so-tuyen-tinh':
    'https://drive.google.com/file/d/1mw7_nZCsX77PQUmCri5Lm0CIPyiz378h/view?usp=drive_link',
  'bg-kgtt-ttnam-2025':
    'https://drive.google.com/file/d/1mw7_nZCsX77PQUmCri5Lm0CIPyiz378h/view?usp=drive_link',
  'gt-dstt-mvq-2004':
    'https://drive.google.com/file/d/1rnszc4ovz4VaXyGlbcTGUEjZscRbu8Y_/view?usp=drive_link',
  'sach-dstt-mvq-2004':
    'https://drive.google.com/file/d/1SL7ONM1pwpveE9v79c_Nj1KaWouQhEGB/view?usp=drive_link',
  'bg-dstt-ttnam-2025':
    'https://drive.google.com/file/d/1ZRsCh9HDXoJVmEP1jssauO0ZLiS4fjM3/view?usp=drive_link',
  'giao-duc-hoc':
    'https://drive.google.com/file/d/1Jc3J6XZd7HKHOCsJu9w6C84FIsCNS3iM/view?usp=drive_link',
};

export const EXTERNAL_LINKS = {
  googleDriveDocs: GOOGLE_DRIVE_DOCS_URL,
  cauTrucDaiSoPdf: COURSE_DIRECT_PDF_LINKS['cau-truc-dai-so'],
  hinhHocAffinePdf: COURSE_DIRECT_PDF_LINKS['hinh-hoc-affine'],
  giaiTichHamMotBienPdf: COURSE_DIRECT_PDF_LINKS['giai-tich-ham-mot-bien'],
  giaiTichDeCuongPdf:
    'https://drive.google.com/file/d/1DPL759PtZj44I7VcCCTjfN2kkRYNZoVK/view?usp=drive_link',
  daiSoTuyenTinhSlidePdf: COURSE_DIRECT_PDF_LINKS['bg-kgtt-ttnam-2025'],
  daiSoTuyenTinhGiaoTrinhMvqPdf: COURSE_DIRECT_PDF_LINKS['gt-dstt-mvq-2004'],
  daiSoTuyenTinhSachMvqPdf: COURSE_DIRECT_PDF_LINKS['sach-dstt-mvq-2004'],
  daiSoTuyenTinhBaiGiangTtnamPdf: COURSE_DIRECT_PDF_LINKS['bg-dstt-ttnam-2025'],
  giaoDucHocPdf: COURSE_DIRECT_PDF_LINKS['giao-duc-hoc'],
} as const;
