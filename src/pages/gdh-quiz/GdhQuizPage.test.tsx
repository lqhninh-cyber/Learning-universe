import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router';
import {
  GDH_COURSE_CONFIG,
  getQuizCourseBySlug,
  getValidScopesForCourse,
  loadGdhStudyGuide,
  PLDC_COURSE_CONFIG,
} from '@/features/gdh-quiz';
import { MotionProvider } from '@/shared/motion/MotionProvider';
import {
  isSubjectThemeId,
  resolveSubjectThemeId,
  SUBJECT_THEMES,
} from '@/shared/theme/subject-themes';
import { TooltipProvider } from '@/shared/ui/Tooltip';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <MotionProvider>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </MotionProvider>,
  );
}

describe('Dynamic Quiz Route P0 Guard, PLDC Subject Theme, Dynamic Scopes & Lazy Study Guide', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('truy cập /mon-hoc/hinh-hoc-afin-va-euclide/trac-nghiem hiển thị empty state, TUYỆT ĐỐI không mở ngân hàng Giáo dục học', async () => {
    renderAt('/mon-hoc/hinh-hoc-afin-va-euclide/trac-nghiem');

    const emptyState = await screen.findByTestId('quiz-course-unavailable');
    expect(emptyState).toBeInTheDocument();
    expect(emptyState).toHaveTextContent(/Chưa có ngân hàng trắc nghiệm/i);
    expect(screen.queryByText(/EDUC2802/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('gdh-quiz-workspace')).not.toBeInTheDocument();

    const backSubjectLink = screen.getByRole('link', { name: /Quay lại trang học phần/i });
    expect(backSubjectLink).toHaveAttribute('href', '/mon-hoc/hinh-hoc-afin-va-euclide');
    const backSpaceLink = screen.getByRole('link', { name: /Về Không gian học tập/i });
    expect(backSpaceLink).toHaveAttribute('href', '/learning-space');
  });

  it('truy cập /mon-hoc/cau-truc-dai-so/trac-nghiem hiển thị tên học phần Toán và không rò rỉ ngân hàng GDH', async () => {
    renderAt('/mon-hoc/cau-truc-dai-so/trac-nghiem');

    const emptyState = await screen.findByTestId('quiz-course-unavailable');
    expect(emptyState).toHaveTextContent(/Cấu trúc đại số/i);
    expect(screen.queryByText(/EDUC2802/i)).not.toBeInTheDocument();
  });

  it('getQuizCourseBySlug phân giải đúng GDH & PLĐC (không phân biệt hoa/thường) với themeSlug riêng và trả null cho môn chưa có quiz', () => {
    const gdh = getQuizCourseBySlug('giao-duc-hoc');
    expect(gdh).toBe(GDH_COURSE_CONFIG);
    expect(gdh?.themeSlug).toBe('giao-duc-hoc');
    expect(getQuizCourseBySlug('EDUC2802')).toBe(GDH_COURSE_CONFIG);

    const pldc = getQuizCourseBySlug('phap-luat-dai-cuong');
    expect(pldc).toBe(PLDC_COURSE_CONFIG);
    expect(pldc?.themeSlug).toBe('phap-luat-dai-cuong');
    expect(getQuizCourseBySlug('POLI1903')).toBe(PLDC_COURSE_CONFIG);
    expect(getQuizCourseBySlug('  PlDc  ')).toBe(PLDC_COURSE_CONFIG);

    expect(getQuizCourseBySlug('hinh-hoc-afin-va-euclide')).toBeNull();
    expect(getQuizCourseBySlug('cau-truc-dai-so')).toBeNull();
    expect(getQuizCourseBySlug('')).toBeNull();
    expect(getQuizCourseBySlug(null)).toBeNull();

    // Kiểm tra theme riêng cho Pháp luật đại cương
    expect(isSubjectThemeId('phap-luat-dai-cuong')).toBe(true);
    expect(SUBJECT_THEMES['phap-luat-dai-cuong'].shortName).toBe('PLĐC');
    expect(resolveSubjectThemeId('phap-luat-dai-cuong')).toBe('phap-luat-dai-cuong');
    expect(resolveSubjectThemeId('POLI1903')).toBe('phap-luat-dai-cuong');
  });

  it('getValidScopesForCourse sinh phạm vi động theo cấu hình môn học, không khóa cứng part-1..8', () => {
    const gdhScopes = getValidScopesForCourse(GDH_COURSE_CONFIG);
    expect(gdhScopes.has('final-focus')).toBe(true);
    expect(gdhScopes.has('top-100')).toBe(true);
    expect(gdhScopes.has('part-5')).toBe(true);
    expect(gdhScopes.has('part-6')).toBe(false);

    const pldcScopes = getValidScopesForCourse(PLDC_COURSE_CONFIG);
    expect(pldcScopes.has('final-focus')).toBe(false);
    expect(pldcScopes.has('top-100')).toBe(false);
    expect(pldcScopes.has('part-8')).toBe(true);
    expect(pldcScopes.has('part-9')).toBe(false);

    // Môn học giả định có 12 chương -> tự động sinh tới part-12
    const twelvePartScopes = getValidScopesForCourse({
      parts: Array.from({ length: 12 }, (_, idx) => ({ id: idx + 1 })),
      showFinalFocusFilter: false,
    });
    expect(twelvePartScopes.has('part-1')).toBe(true);
    expect(twelvePartScopes.has('part-9')).toBe(true);
    expect(twelvePartScopes.has('part-12')).toBe(true);
    expect(twelvePartScopes.has('part-13')).toBe(false);
  });

  it('loadStudyGuide tải lazy thành công cho GDH (có cache) và không tồn tại ở PLĐC', async () => {
    expect(GDH_COURSE_CONFIG.hasStudyGuide).toBe(true);
    expect(typeof GDH_COURSE_CONFIG.loadStudyGuide).toBe('function');
    expect(PLDC_COURSE_CONFIG.hasStudyGuide).toBe(false);
    expect(PLDC_COURSE_CONFIG.loadStudyGuide).toBeUndefined();

    const first = await loadGdhStudyGuide();
    const second = await GDH_COURSE_CONFIG.loadStudyGuide!();
    expect(first.parts.length).toBe(5);
    expect(second).toBe(first);
  });
});
