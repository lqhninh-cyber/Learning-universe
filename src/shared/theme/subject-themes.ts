import { createContext, useContext } from 'react';

export type SubjectThemeId =
  | 'default'
  | 'algebraic-structures'
  | 'affine-geometry'
  | 'single-variable-calculus'
  | 'linear-algebra'
  | 'giao-duc-hoc'
  | 'phap-luat-dai-cuong';

export interface SubjectThemeMeta {
  readonly id: SubjectThemeId;
  readonly name: string;
  readonly shortName: string;
  readonly hue: number;
  readonly description: string;
}

export const SUBJECT_THEMES: Record<SubjectThemeId, SubjectThemeMeta> = {
  default: {
    id: 'default',
    name: 'Mặc định (Hệ thống)',
    shortName: 'Mặc định',
    hue: 260,
    description: 'Bảng màu trung tính dùng cho Trang chủ và các trang chung.',
  },
  'algebraic-structures': {
    id: 'algebraic-structures',
    name: 'Cấu trúc đại số',
    shortName: 'CTĐS',
    hue: 68,
    description:
      'Tông Đá Hổ Phách & Đồng Nâu thể hiện tính trừu tượng, cấu trúc và suy luận logic.',
  },
  'affine-geometry': {
    id: 'affine-geometry',
    name: 'Hình học Affine và hình học Euclide',
    shortName: 'HHAVE',
    hue: 232,
    description: 'Tông Đá Lam Phiến thể hiện không gian hình học, trực quan và biến đổi.',
  },
  'single-variable-calculus': {
    id: 'single-variable-calculus',
    name: 'Giải tích hàm một biến',
    shortName: 'GTHMB',
    hue: 162,
    description:
      'Tông Đá Ngọc Bích thể hiện sự biến thiên liên tục, giới hạn và phép tính vi tích phân.',
  },
  'linear-algebra': {
    id: 'linear-algebra',
    name: 'Đại số tuyến tính và Không gian tuyến tính',
    shortName: 'ĐSTT',
    hue: 334,
    description:
      'Tông Tím Mận Thạch Anh thể hiện cấu trúc ma trận, không gian vectơ, phổ trị riêng và trực giao.',
  },
  'giao-duc-hoc': {
    id: 'giao-duc-hoc',
    name: 'Giáo dục học',
    shortName: 'GDH',
    hue: 32,
    description:
      'Tông Đá Đất Nung thể hiện lý luận nhân cách, chuẩn nghề nghiệp và nghiệp vụ sư phạm.',
  },
  'phap-luat-dai-cuong': {
    id: 'phap-luat-dai-cuong',
    name: 'Pháp luật đại cương',
    shortName: 'PLĐC',
    hue: 248,
    description:
      'Tông Chàm Lam Pháp Lý (Legal Indigo–Cobalt) thể hiện tính chuẩn mực, minh bạch và kỷ cương pháp quyền.',
  },
} as const;

export const SubjectThemeContext = createContext<SubjectThemeId>('default');

const SLUG_TO_THEME_ID: Readonly<Record<string, SubjectThemeId>> = {
  default: 'default',
  'algebraic-structures': 'algebraic-structures',
  'cau-truc-dai-so': 'algebraic-structures',
  'affine-geometry': 'affine-geometry',
  'hinh-hoc-affine': 'affine-geometry',
  'single-variable-calculus': 'single-variable-calculus',
  'giai-tich-ham-mot-bien': 'single-variable-calculus',
  'linear-algebra': 'linear-algebra',
  'dai-so-tuyen-tinh': 'linear-algebra',
  dstt: 'linear-algebra',
  math1304: 'linear-algebra',
  'giao-duc-hoc': 'giao-duc-hoc',
  gdh: 'giao-duc-hoc',
  educ2802: 'giao-duc-hoc',
  pedagogy: 'giao-duc-hoc',
  'phap-luat-dai-cuong': 'phap-luat-dai-cuong',
  pldc: 'phap-luat-dai-cuong',
  poli1903: 'phap-luat-dai-cuong',
};

export function isSubjectThemeId(value: string): value is SubjectThemeId {
  return Object.hasOwn(SUBJECT_THEMES, value);
}

/**
 * Phân giải `id` hoặc `slug` tiếng Việt không dấu của môn học về `SubjectThemeId`.
 */
export function resolveSubjectThemeId(subjectOrSlug?: string | null): SubjectThemeId {
  if (!subjectOrSlug) {
    return 'default';
  }
  const normalized = subjectOrSlug.trim().toLowerCase();
  return SLUG_TO_THEME_ID[normalized] ?? 'default';
}

export function useSubjectTheme(): SubjectThemeMeta {
  const themeId = useContext(SubjectThemeContext);
  return SUBJECT_THEMES[themeId];
}
