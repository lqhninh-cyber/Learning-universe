import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { BibliographyEntry } from '@schemas/index';
import { DiagramRenderer } from '@/components/diagrams/DiagramRenderer';
import { Chapter0KnowledgeMap } from './components/Chapter0KnowledgeMap';
import { Chapter1KnowledgeMap } from './components/Chapter1KnowledgeMap';
import { Chapter3KnowledgeMap } from './components/Chapter3KnowledgeMap';
import { Chapter5KnowledgeMap } from './components/Chapter5KnowledgeMap';
import { Chapter6KnowledgeMap } from './components/Chapter6KnowledgeMap';
import { Chapter7KnowledgeMap } from './components/Chapter7KnowledgeMap';
import {
  CayleyTable,
  Cite,
  Definition,
  getLessonById,
  getLessonBySlug,
  getManifest,
  getSubjects,
  LessonMdxView,
  LessonProvider,
  loadLessonModule,
} from '@/content-runtime';
import { TooltipProvider } from '@/shared/ui';

describe('Giai đoạn 2 — Runtime Content Engine, KaTeX & Academic Components', () => {
  it('nạp đúng thư mục tài liệu và nguồn giáo trình đã khai báo', () => {
    const manifest = getManifest();
    expect(manifest.bibliography.length).toBeGreaterThanOrEqual(1);
    expect(manifest.bibliography.some((b) => b.id === 'gt-ctds-hvk-2026')).toBe(true);

    const ctds = getSubjects().find((s) => s.id === 'algebraic-structures');
    expect(ctds?.sources.primary).toBe('gt-ctds-hvk-2026');

    const affine = getSubjects().find((s) => s.id === 'affine-geometry');
    expect(affine?.sources.primary).toBe('gt-hhcc-nmh-2004');
  });

  it('nạp và hiển thị bài học mẫu Cấu trúc đại số với đầy đủ số hiệu, KaTeX, Ref và Proof', async () => {
    const user = userEvent.setup();
    const location = getLessonBySlug(
      'algebraic-structures',
      'nhom-va-cac-vi-du-co-ban',
      'nua-nhom-vi-nhom-va-tien-de-nhom',
    );
    expect(location).toBeDefined();
    expect(getLessonById('nua-nhom-vi-nhom-va-tien-de-nhom')?.lesson.title).toBe(
      'Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên',
    );

    const compiled = await loadLessonModule('nua-nhom-vi-nhom-va-tien-de-nhom');
    expect(compiled.lessonMeta.blocks.map((b) => b.label)).toEqual([
      'Định nghĩa 1.1.1',
      'Ví dụ 1.1.1',
      'Phản ví dụ 1.1.2',
      'Định lý 1.1.2',
      'Hệ quả 1.1.3',
      'Bài tập 1.1.1',
      'Bài tập 1.1.2',
      'Bài tập 1.1.3',
      'Bài tập 1.1.4',
    ]);

    const { container } = render(
      <LessonMdxView Content={compiled.default} lessonMeta={compiled.lessonMeta} />,
    );

    // Kiểm tra KaTeX đã kết xuất HTML tinh gọn kèm data-tex gốc và hiển thị tiếng Việt trong \text{...}
    expect(container.querySelector('.katex-html')).not.toBeNull();
    expect(container.querySelector('[data-tex]')).not.toBeNull();
    expect(container.querySelector('.katex-mathml')).toBeNull();
    expect(container.textContent).toContain('với mọi');

    // Kiểm tra các nhãn khối đã đánh số tự động (bao gồm cả thẻ khối và tham chiếu <Ref />)
    expect(screen.getAllByText('Định nghĩa 1.1.1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Định lý 1.1.2').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Ví dụ 1.1.1')).toBeInTheDocument();
    expect(screen.getByText('Phản ví dụ 1.1.2')).toBeInTheDocument();
    expect(screen.getByText('Bài tập 1.1.1')).toBeInTheDocument();

    // Kiểm tra tham chiếu chéo <Ref to="def-c1-b1-nua-nhom-vi-nhom-nhom" />
    const refLinks = screen.getAllByRole('link', { name: 'Định nghĩa 1.1.1' });
    expect(refLinks.length).toBeGreaterThan(0);
    expect(refLinks[0]).toHaveAttribute('href', '#def-c1-b1-nua-nhom-vi-nhom-nhom');

    // Kiểm tra đóng/mở chứng minh của Hệ quả 1.1.3
    const proofTrigger = screen.getByRole('button', {
      name: /Chứng minh \(Hệ quả 1\.1\.3\)/i,
    });
    await user.click(proofTrigger);
    expect(screen.getAllByLabelText('Kết thúc chứng minh').length).toBeGreaterThan(0);
  }, 30000);

  it('nạp và hiển thị bài học mẫu Hình học Affine với macro \\Aff và \\vect', async () => {
    const compiled = await loadLessonModule('khong-gian-affine');
    expect(compiled.lessonMeta.blocks.map((b) => b.label)).toEqual([
      'Định nghĩa 1.1.1',
      'Ví dụ 1.1.1',
      'Ví dụ 1.1.2',
      'Ví dụ 1.1.3',
      'Bổ đề 1.1.2',
      'Định lý 1.1.3',
      'Mệnh đề 1.1.4',
      'Định nghĩa 1.1.5',
      'Định lý 1.1.6',
      'Bài tập 1.1.1',
      'Bài tập 1.1.2',
      'Bài tập 1.1.3',
    ]);

    const { container } = render(
      <LessonMdxView Content={compiled.default} lessonMeta={compiled.lessonMeta} />,
    );

    expect(container.querySelector('.katex-html')).not.toBeNull();
    expect(container.querySelector('[data-tex]')).not.toBeNull();
    expect(screen.getByText('Quy tắc hình bình hành trong không gian Affine')).toBeInTheDocument();
  });

  it('hiển thị đối chiếu nguồn giáo trình và <Cite /> khi dùng dữ liệu fixture', () => {
    const fixtureBib: readonly BibliographyEntry[] = [
      {
        id: 'nguon-kiem-thu',
        type: 'textbook',
        title: '[DỮ LIỆU KIỂM THỬ] Giáo trình giả lập',
        authors: ['Tác giả kiểm thử'],
        year: 2000,
        publisher: 'Nhà xuất bản kiểm thử',
      },
    ];

    render(
      <TooltipProvider>
        <LessonProvider bibliography={fixtureBib}>
          <Definition
            id="def-fixture"
            number="1.1.1"
            anchorId="def-fixture"
            title="Khái niệm kiểm thử"
            original="Định nghĩa 1.1"
            source="nguon-kiem-thu"
            page="10"
          >
            Nội dung tham khảo <Cite source="nguon-kiem-thu" page="10" />.
          </Definition>
        </LessonProvider>
      </TooltipProvider>,
    );

    expect(
      screen.getByText('Định nghĩa 1.1 · Tác giả kiểm thử (2000) · tr. 10'),
    ).toBeInTheDocument();
    expect(screen.getByText('[Tác giả kiểm thử, 2000, tr. 10]')).toBeInTheDocument();
  });

  it('kết xuất khung Bản đồ tri thức SVG gọn nhẹ, không còn nút xem mã nguồn và không còn khối text thô', () => {
    const diagramCode = `flowchart TD
      A["Vành"] --> B["Miền nguyên"]
      B --> C["Trường"]`;

    const { container } = render(<DiagramRenderer chart={diagramCode} />);

    // Kiểm tra đã kết xuất khung Bản đồ tri thức SVG với tiêu đề mặc định
    expect(screen.getByTestId('diagram-renderer')).toBeInTheDocument();
    expect(screen.getByText('Bản đồ tri thức')).toBeInTheDocument();
    expect(container.querySelector('svg[viewBox]')).not.toBeNull();
    expect(screen.getByText('Vành')).toBeInTheDocument();
    expect(screen.getByText('Miền nguyên')).toBeInTheDocument();
    expect(screen.getByText('Trường')).toBeInTheDocument();

    // Không còn nút chuyển đổi xem mã nguồn
    expect(screen.queryByRole('button', { name: /Xem mã nguồn/i })).toBeNull();
    // Không còn hộp đen pre code hiển thị cú pháp thô
    expect(screen.queryByText(/flowchart TD/)).toBeNull();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 0 (Chapter0KnowledgeMap) với 4 tầng khái niệm', () => {
    render(<Chapter0KnowledgeMap />);

    expect(screen.getByTestId('chapter0-knowledge-map')).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 1 · ĐỐI TƯỢNG & QUAN HỆ CƠ SỞ/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 2 · CƠ CHẾ PHÂN HOẠCH & TẬP THƯƠNG/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 3 · TRỌNG TÂM ĐẠI SỐ: TÍNH XÁC ĐỊNH TỐT/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 4 · HAI NHÁNH PHÂN CẤP KẾT QUẢ/i)).toBeInTheDocument();
    expect(screen.getByText(/Chương 0 · Ngôn ngữ & Công cụ Đại số/i)).toBeInTheDocument();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 1 (Chapter1KnowledgeMap) với 4 tầng tiên đề và các họ nhóm', () => {
    render(<Chapter1KnowledgeMap />);

    expect(screen.getByTestId('chapter1-knowledge-map')).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 1 · THANG BẬC TIÊN ĐỀ MỘT PHÉP TOÁN/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 2 · BỐN HỌ NHÓM MẪU MỰC KINH ĐIỂN/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 3 · CÁC KẾT QUẢ ĐẠI SỐ CĂN BẢN/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 4 · PHÂN LOẠI CẤU TRÚC NHÓM CẤP NHỎ/i)).toBeInTheDocument();
    expect(screen.getByText(/Chương 1 · Nhóm & các Ví dụ Cơ bản/i)).toBeInTheDocument();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 3 (Chapter3KnowledgeMap) với 4 tầng lớp kề và Lagrange', () => {
    render(<Chapter3KnowledgeMap />);

    expect(screen.getByTestId('chapter3-knowledge-map')).toBeInTheDocument();
    expect(
      screen.getByText(/TẦNG 1 · QUAN HỆ TƯƠNG ĐƯƠNG & KHÁI NIỆM LỚP KỀ/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/TẦNG 2 · PHÂN HOẠCH RỜI NHAU & ĐẲNG THẾ TUYỆT ĐỐI/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 3 · ĐỊNH LÝ LAGRANGE — TRỤ CỘT ĐỊNH LƯỢNG/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 4 · HAI ĐỈNH CAO ỨNG DỤNG SỐ HỌC/i)).toBeInTheDocument();
    expect(screen.getByText(/Chương 3 · Lớp kề & Định lý Lagrange/i)).toBeInTheDocument();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 5 (Chapter5KnowledgeMap) với 4 tầng đồng cấu và đẳng cấu', () => {
    render(<Chapter5KnowledgeMap />);

    expect(screen.getByTestId('chapter5-knowledge-map')).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 1 · ĐỒNG CẤU NHÓM & HAI TRỤ CỘT KER/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 2 · NGUYÊN LÝ PHÂN TÍCH QUA NHÓM THƯƠNG/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 3 · BỘ BA ĐỊNH LÝ ĐẲNG CẤU KINH ĐIỂN/i)).toBeInTheDocument();
    expect(
      screen.getByText(/TẦNG 4 · ĐỊNH LÝ TƯƠNG ỨNG & ĐỊNH LÝ NHÚNG CAYLEY/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Chương 5 · Đồng cấu Nhóm & Đẳng cấu/i)).toBeInTheDocument();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 6 (Chapter6KnowledgeMap) với 4 tầng logic', () => {
    render(<Chapter6KnowledgeMap />);

    expect(screen.getByTestId('chapter6-knowledge-map')).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 1 · NỀN TẢNG HAI PHÉP TOÁN/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 2 · VÀNH TỔNG QUÁT \(RING\)/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 3 · THANG BẬC PHÂN HÓA CẤU TRÚC/i)).toBeInTheDocument();
    expect(screen.getByText(/TẦNG 4 · ĐỈNH CAO CẤU TRÚC — TRƯỜNG \(FIELD\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Chương 6 · Vành & các Cấu trúc/i)).toBeInTheDocument();
  });

  it('kết xuất thành công Bản đồ tri thức native Chương 7 (Chapter7KnowledgeMap) với 4 khối cấu trúc', () => {
    render(<Chapter7KnowledgeMap />);

    expect(screen.getByTestId('chapter7-knowledge-map')).toBeInTheDocument();
    expect(screen.getByText('1. Khái niệm & Phép toán Iđêan')).toBeInTheDocument();
    expect(screen.getByText('2. Vành thương & Tính toán')).toBeInTheDocument();
    expect(screen.getByText('3. Phân loại Iđêan (R giao hoán có 1)')).toBeInTheDocument();
    expect(screen.getByText('4. Các Định lý Sâu sắc')).toBeInTheDocument();
    expect(screen.getByText('Chương 7 · Cấu trúc đại số')).toBeInTheDocument();
  });

  it('kết xuất thành công bảng Cayley chuẩn hóa với container bo tròn và nổi bật phần tử đơn vị', () => {
    const { container } = render(
      <CayleyTable preset="v4" caption="Bảng Cayley Nhóm bốn Klein V₄" />,
    );

    expect(container.querySelector('[data-testid="cayley-table"]')).not.toBeNull();
    expect(screen.getByText('Bảng Cayley Nhóm bốn Klein V₄')).toBeInTheDocument();
    // Kiểm tra class bo góc và viền chuẩn container
    expect(
      container.querySelector('.overflow-x-auto.rounded-xl.border.border-stone-200\\/90'),
    ).not.toBeNull();
  });

  it('nạp và kết xuất thành công bài tổng kết các Chương 0, 1, 3, 5, 6, 7', async () => {
    // 1. Kiểm tra Bài tổng kết Chương 0 (Native Knowledge Map — nạp lazy)
    const moduleC0 = await loadLessonModule('bai-tap-va-tong-ket-chuong-0');
    expect(moduleC0).toBeDefined();
    const { container: containerC0 } = render(
      <LessonMdxView Content={moduleC0.default} lessonMeta={moduleC0.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC0.querySelector('[data-testid="chapter0-knowledge-map"]')).not.toBeNull();
    });

    // 2. Kiểm tra Bài tổng kết Chương 1 (Native Knowledge Map — nạp lazy)
    const moduleC1 = await loadLessonModule('bai-tap-va-tong-ket-chuong-1');
    expect(moduleC1).toBeDefined();
    const { container: containerC1 } = render(
      <LessonMdxView Content={moduleC1.default} lessonMeta={moduleC1.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC1.querySelector('[data-testid="chapter1-knowledge-map"]')).not.toBeNull();
    });

    // 3. Kiểm tra Bài tổng kết Chương 3 (Native Knowledge Map — nạp lazy)
    const moduleC3 = await loadLessonModule('bai-tap-va-tong-ket-chuong-3');
    expect(moduleC3).toBeDefined();
    const { container: containerC3 } = render(
      <LessonMdxView Content={moduleC3.default} lessonMeta={moduleC3.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC3.querySelector('[data-testid="chapter3-knowledge-map"]')).not.toBeNull();
    });

    // 4. Kiểm tra Bài tổng kết Chương 5 (Native Knowledge Map — nạp lazy)
    const moduleC5 = await loadLessonModule('bai-tap-chuong-5-va-tong-ket-phan-nhom');
    expect(moduleC5).toBeDefined();
    const { container: containerC5 } = render(
      <LessonMdxView Content={moduleC5.default} lessonMeta={moduleC5.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC5.querySelector('[data-testid="chapter5-knowledge-map"]')).not.toBeNull();
    });

    // 5. Kiểm tra Bài tổng kết Chương 6 (Native Knowledge Map — nạp lazy)
    const moduleC6 = await loadLessonModule('bai-tap-va-tong-ket-chuong-6');
    expect(moduleC6).toBeDefined();
    const { container: containerC6 } = render(
      <LessonMdxView Content={moduleC6.default} lessonMeta={moduleC6.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC6.querySelector('[data-testid="chapter6-knowledge-map"]')).not.toBeNull();
    });

    // 6. Kiểm tra Bài tổng kết Chương 7 (Native Knowledge Map — nạp lazy)
    const moduleC7 = await loadLessonModule('bai-tap-va-tong-ket-chuong-7');
    expect(moduleC7).toBeDefined();
    const { container: containerC7 } = render(
      <LessonMdxView Content={moduleC7.default} lessonMeta={moduleC7.lessonMeta} />,
    );
    await waitFor(() => {
      expect(containerC7.querySelector('[data-testid="chapter7-knowledge-map"]')).not.toBeNull();
    });
  }, 45000);
});
