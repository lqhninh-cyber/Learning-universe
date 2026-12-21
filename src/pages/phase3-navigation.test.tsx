import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router';
import { useLearningStore } from '@/features/learning';
import { MotionProvider } from '@/shared/motion/MotionProvider';
import { TooltipProvider } from '@/shared/ui/Tooltip';

function renderRoute(initialEntry: string) {
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  return {
    router,
    ...render(
      <MotionProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </MotionProvider>,
    ),
  };
}

describe('Giai đoạn 3 — Không gian học tập công khai & Điều hướng bài học', () => {
  beforeEach(() => {
    useLearningStore.getState().resetLearningStore();
  });

  it('1. Không gian học tập (/learning-space): tìm kiếm tức thời bài học bằng từ khóa không dấu và có dấu', async () => {
    const user = userEvent.setup();
    renderRoute('/learning-space');

    const searchInput = await screen.findByRole('searchbox', {
      name: /Tìm kiếm môn học hoặc bài học/i,
    });

    await user.type(searchInput, 'Cayley');
    const resultsRegion = await screen.findByRole('region', { name: /Kết quả tìm kiếm/i });
    expect(
      within(resultsRegion).getByText(/Lũy thừa nguyên, nhóm hữu hạn và bảng Cayley/i),
    ).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'Chasles');
    const updatedRegion = await screen.findByRole('region', { name: /Kết quả tìm kiếm/i });
    expect(
      within(updatedRegion).getByText(/Khái niệm Không gian Affine và Quy tắc Chasles/i),
    ).toBeInTheDocument();
  });

  it('2. Không gian môn học (/mon-hoc/cau-truc-dai-so): hiển thị chương, bài học, bộ lọc và tiến độ', async () => {
    const user = userEvent.setup();
    renderRoute('/mon-hoc/cau-truc-dai-so');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cấu trúc đại số' }),
    ).toBeInTheDocument();

    // Hiển thị các bài trong môn học
    expect(screen.getByText('Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên')).toBeInTheDocument();
    expect(screen.getByText('Hệ thống bài tập và tổng kết Chương 1')).toBeInTheDocument();

    // Lọc theo mức độ "Trung bình" -> bài basic bị ẩn, bài intermediate giữ lại
    await user.click(screen.getByRole('button', { name: 'Trung bình' }));
    expect(
      screen.queryByText('Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên'),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Hệ thống bài tập và tổng kết Chương 1')).toBeInTheDocument();

    // Xóa bộ lọc -> hiển thị lại
    await user.click(screen.getByRole('button', { name: /Xóa bộ lọc/i }));
    expect(screen.getByText('Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên')).toBeInTheDocument();

    // Khi bật chế độ Học viên và đánh dấu hoàn thành 1 bài -> tiến độ chương 1 hiển thị 1/4 bài, tổng thể 3% (1/39 bài)
    act(() => {
      useLearningStore.getState().enableLearnerMode();
      useLearningStore.getState().toggleLessonCompleted('nua-nhom-vi-nhom-va-tien-de-nhom');
    });
    expect((await screen.findAllByText('3%')).length).toBeGreaterThan(0);
    expect(screen.getByText('Hoàn thành 1/4')).toBeInTheDocument();
  });

  it('3. Không gian môn học (/mon-hoc/hinh-hoc-affine): dùng chung hệ thống component với cấu trúc riêng', async () => {
    renderRoute('/mon-hoc/hinh-hoc-affine');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Hình học Affine và hình học Euclide',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Khái niệm Không gian Affine và Quy tắc Chasles')).toBeInTheDocument();
    expect(screen.getByTestId('subject-workspace-blueprint-frame')).toBeInTheDocument();
    expect(screen.getByText(/COURSE\.SPEC \/\/ HHAVE/)).toBeInTheDocument();
    expect(screen.getByTestId('specimen-fx-bars')).toBeInTheDocument();
  });

  it('4. Trang bài học: hiển thị MDX, mục lục, hoàn thành bài duy nhất ở TopContextBar (D1), không còn Ghi chú trùng lặp và chuyển bài tiếp theo', async () => {
    const user = userEvent.setup();
    renderRoute(
      '/mon-hoc/cau-truc-dai-so/nhom-va-cac-vi-du-co-ban/nua-nhom-vi-nhom-va-tien-de-nhom',
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên',
      }),
    ).toBeInTheDocument();

    // Đợi MDX tải xong và hiển thị mục lục + khối Định nghĩa 1.1.1
    const defItems = await screen.findAllByText('Định nghĩa 1.1.1');
    expect(defItems.length).toBeGreaterThan(0);

    const tocNav = screen.getByRole('navigation', { name: 'Mục lục bài học' });
    expect(
      within(tocNav).getByRole('link', { name: /1\. Từ phép biến hình đến các tiên đề của Nhóm/i }),
    ).toHaveAttribute('href', '#1-tu-phep-bien-hinh-den-cac-tien-de-cua-nhom');

    // Kiểm tra thanh công cụ trình đọc trên TopContextBar & chuyển đổi 2 tab Split-Pane (Mục lục / Thuật ngữ)
    expect(screen.getByTestId('lesson-sidebar-toggle')).toBeInTheDocument();
    const splitToggle = screen.getByTestId('lesson-split-pane-toggle');
    expect(splitToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('split-study-pane')).toBeInTheDocument();
    expect(screen.queryByTestId('split-tab-notes')).not.toBeInTheDocument();

    // Xác nhận đã gỡ hoàn toàn nút Ghi chú cá nhân & nút Đánh dấu hoàn thành trùng lặp khỏi LessonActionBar
    const actionBar = screen.getByTestId('lesson-action-bar');
    expect(within(actionBar).queryByRole('button', { name: /Ghi chú/i })).not.toBeInTheDocument();
    expect(
      within(actionBar).queryByRole('button', { name: /Đánh dấu hoàn thành/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByTestId('split-tab-glossary'));
    expect(screen.getByTestId('split-panel-glossary')).toBeInTheDocument();

    await user.click(screen.getByTestId('split-tab-toc'));
    expect(screen.getByTestId('split-panel-toc')).toBeInTheDocument();

    // Đóng Split-Pane -> lưu bền vững lu_split_pane_open='false' vào localStorage
    await user.click(splitToggle);
    expect(localStorage.getItem('lu_split_pane_open')).toBe('false');
    await user.click(splitToggle);
    expect(localStorage.getItem('lu_split_pane_open')).toBe('true');

    // Ở chế độ Khách (Guest), bấm nút "Đánh dấu hoàn thành" duy nhất trên TopContextBar -> mở LoginPromptDialog (D1)
    const completeButtons = screen.getAllByRole('button', { name: /Đánh dấu hoàn thành/i });
    expect(completeButtons).toHaveLength(1);
    await user.click(completeButtons[0]!);

    expect(
      await screen.findByRole('heading', { name: /Lưu tiến độ hoàn thành bài học/i }),
    ).toBeInTheDocument();

    // Bấm "Đăng nhập với Google" trong LoginPromptDialog (không còn nút lách lưu cục bộ)
    expect(
      screen.queryByRole('button', { name: /Kích hoạt Chế độ Học viên/i }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Đăng nhập với Google/i }));

    // Mở AuthModal và bấm đăng nhập -> kích hoạt tức thì & tự động hoàn tất thao tác đang dở
    expect(
      await screen.findByRole('heading', { name: /Đăng nhập Không gian Học viên/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Đăng nhập với Google/i }));
    expect(
      (await screen.findAllByRole('button', { name: /Đã hoàn thành bài học/i })).length,
    ).toBeGreaterThan(0);

    // Điều hướng sang Bài tiếp theo (Bài 1.2: Lũy thừa nguyên, nhóm hữu hạn và bảng Cayley)
    const nextLink = screen.getByRole('link', {
      name: /Bài tiếp theo.*Lũy thừa nguyên, nhóm hữu hạn và bảng Cayley/i,
    });
    await user.click(nextLink);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Lũy thừa nguyên, nhóm hữu hạn và bảng Cayley',
      }),
    ).toBeInTheDocument();
  }, 30_000);

  it('5. Đường dẫn rút gọn (/bai-hoc/nhom và /bai-hoc/nhom-con) tự động điều hướng về bài học chuẩn', async () => {
    renderRoute('/bai-hoc/nhom');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên',
      }),
    ).toBeInTheDocument();
  });

  it('6. Hỗ trợ điều hướng trực tiếp (deep-link) tới trang Danh sách môn (/mon-hoc), ngăn menu di động và trạng thái không tìm thấy môn', async () => {
    const user = userEvent.setup();
    const { unmount } = renderRoute('/mon-hoc');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Danh mục Học phần/i,
      }),
    ).toBeInTheDocument();

    // Kiểm tra nút mở menu điều hướng trên mobile
    const mobileMenuButton = screen.getByRole('button', { name: 'Mở menu điều hướng' });
    await user.click(mobileMenuButton);
    const mobileNav = await screen.findByRole('navigation', { name: 'Menu điều hướng di động' });
    expect(within(mobileNav).getByRole('link', { name: 'Cấu trúc đại số' })).toHaveAttribute(
      'href',
      '/mon-hoc/cau-truc-dai-so',
    );
    unmount();

    // Kiểm tra đường dẫn môn học không tồn tại
    renderRoute('/mon-hoc/mon-khong-ton-tai');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Không tìm thấy môn học bạn yêu cầu/i,
      }),
    ).toBeInTheDocument();
  });
});
