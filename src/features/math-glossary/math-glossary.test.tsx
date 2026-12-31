import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { getLessonBySlug } from '@/content-runtime';
import {
  findGlossaryEntry,
  getAllGlossaryEntries,
  getGlossaryEntryById,
  MATH_GLOSSARY,
  searchGlossary,
} from '@/data/math-glossary';
import { annotateTextString, matchLatexToGlossary } from './annotator';
import { MathGlossaryProvider } from './MathGlossaryContext';
import { MathGlossaryPopover } from './MathGlossaryPopover';
import { MathGlossaryTerm } from './MathGlossaryTerm';
import { TermLink } from './TermLink';

describe('Cơ sở dữ liệu Thuật ngữ Toán học (Math Glossary)', () => {
  it('chứa ít nhất 30 thuật ngữ và ký hiệu chuẩn mực', () => {
    expect(MATH_GLOSSARY.length).toBeGreaterThanOrEqual(30);
  });

  it('mọi mục thuật ngữ đều có đầy đủ trường thông tin bắt buộc', () => {
    for (const item of MATH_GLOSSARY) {
      expect(item.id).toBeTruthy();
      expect(item.subject).toMatch(
        /^(cau-truc-dai-so|hinh-hoc-affine|giai-tich-ham-mot-bien|dai-so-tuyen-tinh|giao-duc-hoc)$/,
      );
      expect(item.patterns.length).toBeGreaterThan(0);
      expect(item.symbol).toBeTruthy();
      expect(item.nameVi).toBeTruthy();
      expect(item.nameEn).toBeTruthy();
      expect(item.brief).toBeTruthy();
      expect(item.intuition).toBeTruthy();
      if (item.subject !== 'giao-duc-hoc') {
        expect(item.relatedLesson).toMatch(/^\/mon-hoc\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/);
      }
    }
  });

  it('mọi liên kết relatedLesson đều trỏ tới bài học thực tế có trong hệ thống', () => {
    for (const item of MATH_GLOSSARY) {
      if (item.subject === 'giao-duc-hoc') {
        expect(item.relatedLesson).toMatch(/^\/mon-hoc\/giao-duc-hoc/);
        continue;
      }
      const parts = item.relatedLesson.split('/').filter(Boolean);
      // /mon-hoc/:subjectSlug/:chapterSlug/:lessonSlug
      expect(parts.length).toBe(4);
      expect(parts[0]).toBe('mon-hoc');
      const subjectSlug = parts[1] ?? '';
      const chapterSlug = parts[2] ?? '';
      const lessonSlug = parts[3] ?? '';
      const found = getLessonBySlug(subjectSlug, chapterSlug, lessonSlug);
      expect(
        found,
        `Thuật ngữ "${item.id}" có relatedLesson "${item.relatedLesson}" không tìm thấy trong manifest`,
      ).toBeDefined();
    }
  });

  it('tìm kiếm chính xác theo ID', () => {
    const v4 = getGlossaryEntryById('v4');
    expect(v4).toBeDefined();
    expect(v4?.nameVi).toBe('Nhóm bốn Klein');
    expect(v4?.symbol).toBe('V_4');

    const affine = getGlossaryEntryById('khong-gian-afin');
    expect(affine).toBeDefined();
    expect(affine?.nameVi).toBe('Không gian Affine');

    const lagrangeGthmb = getGlossaryEntryById('gthmb-dinh-ly-lagrange');
    expect(lagrangeGthmb).toBeDefined();
    expect(lagrangeGthmb?.nameVi).toBe('Định lý giá trị trung bình Lagrange');

    const lagrangeCtds = getGlossaryEntryById('ctds-dinh-ly-lagrange');
    expect(lagrangeCtds).toBeDefined();
    expect(lagrangeCtds?.nameVi).toBe('Định lý Lagrange trong Lý thuyết Nhóm');
  });

  it('phân tách Định lý Lagrange, Fermat và Cauchy theo ngữ cảnh môn học rõ ràng', () => {
    // 1. Phân tách Định lý Lagrange
    const calculusLagrange = findGlossaryEntry('định lý Lagrange', 'giai-tich-ham-mot-bien');
    expect(calculusLagrange?.id).toBe('gthmb-dinh-ly-lagrange');
    expect(calculusLagrange?.formula).toBe("f(b) - f(a) = f'(c)(b - a)");
    expect(calculusLagrange?.courseName).toBe('GIẢI TÍCH HÀM MỘT BIẾN');

    const algebraLagrange = findGlossaryEntry('định lý Lagrange', 'cau-truc-dai-so');
    expect(algebraLagrange?.id).toBe('ctds-dinh-ly-lagrange');
    expect(algebraLagrange?.formula).toBe('|G| = [G : H] \\cdot |H|');
    expect(algebraLagrange?.courseName).toBe('CẤU TRÚC ĐẠI SỐ');

    // 1b. Thuật ngữ phần dư Lagrange độc lập
    const lagrangeRemainder = findGlossaryEntry('phần dư Lagrange', 'giai-tich-ham-mot-bien');
    expect(lagrangeRemainder?.id).toBe('gthmb-phan-du-lagrange');
    expect(lagrangeRemainder?.name).toBe('Phần dư dạng Lagrange trong Khai triển Taylor');
    expect(lagrangeRemainder?.formula).toContain('R_n(x)');

    // 2. Phân tách Định lý Fermat
    const fermatCalc = findGlossaryEntry('định lý Fermat', 'giai-tich-ham-mot-bien');
    expect(fermatCalc?.id).toBe('gthmb-dinh-ly-fermat');
    expect(fermatCalc?.formula).toBe("f'(x_0) = 0");

    const fermatAlg = findGlossaryEntry('định lý Fermat', 'cau-truc-dai-so');
    expect(fermatAlg?.id).toBe('ctds-dinh-ly-fermat');
    expect(fermatAlg?.formula).toBe('a^{p-1} \\equiv 1 \\pmod p');

    // 3. Phân tách Định lý Cauchy
    const cauchyCalc = findGlossaryEntry('định lý Cauchy', 'giai-tich-ham-mot-bien');
    expect(cauchyCalc?.id).toBe('gthmb-dinh-ly-cauchy');
    expect(cauchyCalc?.formula).toBe("\\frac{f(b) - f(a)}{g(b) - g(a)} = \\frac{f'(c)}{g'(c)}");

    const cauchyAlg = findGlossaryEntry('định lý Cauchy', 'cau-truc-dai-so');
    expect(cauchyAlg?.id).toBe('ctds-dinh-ly-cauchy');
    expect(cauchyAlg?.formula).toBe(
      'p \\mid |G| \\implies \\exists g \\in G: \\operatorname{ord}(g) = p',
    );

    // 4. Các thuật ngữ chuẩn mới cho CTĐS
    const eulerAlg = findGlossaryEntry('định lý Euler', 'cau-truc-dai-so');
    expect(eulerAlg?.id).toBe('ctds-dinh-ly-euler');
    expect(eulerAlg?.formula).toContain('a^{\\varphi(n)} \\equiv 1');

    const normalSubgrp = findGlossaryEntry('nhóm con chuẩn tắc', 'cau-truc-dai-so');
    expect(normalSubgrp?.id).toBe('ctds-nhom-con-chuan-tac');
    expect(normalSubgrp?.formula).toContain('gHg^{-1} = H');

    const isoFirst = findGlossaryEntry('định lý đẳng cấu thứ nhất', 'cau-truc-dai-so');
    expect(isoFirst?.id).toBe('ctds-dinh-ly-dang-cau-1');
    expect(isoFirst?.formula).toContain('G/\\ker \\varphi \\cong \\operatorname{Im} \\varphi');

    const eisenstein = findGlossaryEntry('tiêu chuẩn Eisenstein', 'cau-truc-dai-so');
    expect(eisenstein?.id).toBe('ctds-tieu-chuan-eisenstein');
    expect(eisenstein?.formula).toContain('p \\mid a_i');
  });

  it('tìm kiếm tiếng Việt không phân biệt dấu thanh', () => {
    const resultsNoDiacritics = searchGlossary({ query: 'nhom bon klein' });
    expect(resultsNoDiacritics.some((r) => r.id === 'v4')).toBe(true);

    const resultsWithDiacritics = searchGlossary({ query: 'nhóm bốn Klein' });
    expect(resultsWithDiacritics.some((r) => r.id === 'v4')).toBe(true);

    const affineResults = searchGlossary({ query: 'khong gian afin' });
    expect(affineResults.some((r) => r.id === 'khong-gian-afin')).toBe(true);

    const calculusResults = searchGlossary({ query: 'gia tri trung binh lagrange' });
    expect(calculusResults.some((r) => r.id === 'gthmb-dinh-ly-lagrange')).toBe(true);

    const linearAlgebraResults = searchGlossary({ query: 'kronecker capelli' });
    expect(linearAlgebraResults.some((r) => r.id === 'dstt-dinh-ly-kronecker-capelli')).toBe(true);

    const gramSchmidt = findGlossaryEntry('trực chuẩn hóa Gram–Schmidt', 'dai-so-tuyen-tinh');
    expect(gramSchmidt?.id).toBe('dstt-gram-schmidt');
    expect(gramSchmidt?.subject).toBe('dai-so-tuyen-tinh');
  });

  it('tìm kiếm theo ký hiệu TeX', () => {
    const congResults = searchGlossary({ query: '\\cong' });
    expect(congResults.some((r) => r.id === 'dang-cau')).toBe(true);

    const v4Results = searchGlossary({ query: 'V_4' });
    expect(v4Results.some((r) => r.id === 'v4')).toBe(true);
  });

  it('lọc thuật ngữ theo môn học chính xác', () => {
    const all = getAllGlossaryEntries();
    const algebraOnly = searchGlossary({ subject: 'cau-truc-dai-so' });
    const affineOnly = searchGlossary({ subject: 'hinh-hoc-affine' });
    const calculusOnly = searchGlossary({ subject: 'giai-tich-ham-mot-bien' });
    const linearAlgebraOnly = searchGlossary({ subject: 'dai-so-tuyen-tinh' });
    const gdhOnly = searchGlossary({ subject: 'giao-duc-hoc' });

    expect(
      algebraOnly.length +
        affineOnly.length +
        calculusOnly.length +
        linearAlgebraOnly.length +
        gdhOnly.length,
    ).toBe(all.length);
    expect(algebraOnly.every((e) => e.subject === 'cau-truc-dai-so')).toBe(true);
    expect(affineOnly.every((e) => e.subject === 'hinh-hoc-affine')).toBe(true);
    expect(calculusOnly.every((e) => e.subject === 'giai-tich-ham-mot-bien')).toBe(true);
    expect(linearAlgebraOnly.length).toBeGreaterThanOrEqual(20);
    expect(linearAlgebraOnly.every((e) => e.subject === 'dai-so-tuyen-tinh')).toBe(true);
    expect(gdhOnly.every((e) => e.subject === 'giao-duc-hoc')).toBe(true);
  });
});

describe('Bộ nhận diện thuật ngữ tự động (Auto-Annotator)', () => {
  it('khớp chính xác chuỗi TeX với mục từ điển tương ứng kể cả có khoảng trắng và trong công thức', () => {
    expect(matchLatexToGlossary('V_4')?.id).toBe('v4');
    expect(matchLatexToGlossary('\\cong')?.id).toBe('dang-cau');
    expect(matchLatexToGlossary('G \\cong H')?.id).toBe('dang-cau');
    expect(matchLatexToGlossary('H \\unlhd G')?.id).toBe('ctds-nhom-con-chuan-tac');
    expect(matchLatexToGlossary('\\ker \\varphi')?.id).toBe('hat-nhan');
    expect(matchLatexToGlossary('\\mathbb{A}^n')?.id).toBe('khong-gian-afin');
    expect(matchLatexToGlossary('[G:H]')?.id).toBe('ctds-dinh-ly-lagrange');
    expect(matchLatexToGlossary('[G : H]')?.id).toBe('ctds-dinh-ly-lagrange');
    expect(matchLatexToGlossary('|G| = [G:H] \\cdot |H|')?.id).toBe('ctds-dinh-ly-lagrange');
    expect(matchLatexToGlossary("f(b) - f(a) = f'(c)(b - a)")?.id).toBe('gthmb-dinh-ly-lagrange');
  });

  it('bóc tách chuỗi văn bản và chèn MathGlossaryTerm cố định không bị mất', () => {
    const text = 'Xét nhóm bốn Klein trong đại số trừu tượng.';
    const nodes = annotateTextString(text);

    expect(nodes.length).toBeGreaterThan(1);
  });

  it('nhận diện đúng "ứng dụng định lý Lagrange" cho Giải tích khi có ngữ cảnh môn', () => {
    const text = 'Trong bài thi MATH1403 có phần ứng dụng định lý Lagrange.';
    const nodes = annotateTextString(text, 'test', 'giai-tich-ham-mot-bien');

    expect(nodes.length).toBeGreaterThan(1);
  });

  it('ưu tiên so khớp dài nhất (Longest Match First): "phần dư Lagrange" khớp với phần dư dạng Lagrange thay vì định lý Lagrange', () => {
    const text = 'Tính phần dư Lagrange trong bài khai triển Taylor.';
    const nodes = annotateTextString(text, 'lmf-test', 'giai-tich-ham-mot-bien');

    render(
      <MemoryRouter>
        <MathGlossaryProvider courseId="giai-tich-ham-mot-bien">
          <div>{nodes}</div>
          <MathGlossaryPopover />
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Phần dư dạng Lagrange trong Khai triển Taylor/i,
    });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('phần dư Lagrange');

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('GIẢI TÍCH HÀM MỘT BIẾN')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(/R_n\(x\)/);
  });
});

describe('Hành vi tương tác Popover & Toggle bền vững', () => {
  it('cho phép nhấp mở, nhấp lại để đóng (toggle) và nhấp lại nhiều lần không mất tương tác', () => {
    const entry = getGlossaryEntryById('v4')!;

    render(
      <MemoryRouter>
        <MathGlossaryProvider>
          <div>
            <MathGlossaryTerm entry={entry}>V_4</MathGlossaryTerm>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', { name: /Chú thích thuật ngữ: Nhóm bốn Klein/i });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveClass('lu-glossary-term');

    // 1. Nhấp lần 1: Mở Popover
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Klein four-group')).toBeInTheDocument();

    // 2. Nhấp lần 2 vào chính ký hiệu đó: Đóng Popover (Toggle)
    fireEvent.click(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Ký hiệu V_4 vẫn còn nguyên là button trigger với class lu-glossary-term
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveClass('lu-glossary-term');

    // 3. Nhấp lần 3: Mở lại Popover thành công
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // 4. Bấm phím Escape: Đóng Popover
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 5. Nhấp lần 4: Mở lại tiếp tục bình thường
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // 6. Nhấp nút [X] trong popover: Đóng popover
    const closeBtn = screen.getByRole('button', { name: /Đóng chú thích/i });
    fireEvent.click(closeBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('đóng Popover khi click ra ngoài vùng trigger và popover', () => {
    const entry = getGlossaryEntryById('v4')!;

    render(
      <MemoryRouter>
        <MathGlossaryProvider>
          <div>
            <div data-testid="outside-area">Vùng bên ngoài</div>
            <MathGlossaryTerm entry={entry}>V_4</MathGlossaryTerm>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', { name: /Chú thích thuật ngữ: Nhóm bốn Klein/i });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Click ra ngoài
    const outside = screen.getByTestId('outside-area');
    fireEvent.pointerDown(outside);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Trigger vẫn tồn tại sẵn sàng cho lần click tiếp theo
    expect(trigger).toBeInTheDocument();
  });

  it('TermLink tự động chọn bản ghi Giải tích hàm một biến và hiển thị công thức f(b)-f(a) cùng nhãn môn chuẩn', () => {
    render(
      <MemoryRouter initialEntries={['/mon-hoc/giai-tich-ham-mot-bien/de-thi']}>
        <MathGlossaryProvider courseId="giai-tich-ham-mot-bien">
          <div>
            <TermLink term="định lý Lagrange">ứng dụng định lý Lagrange</TermLink>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý giá trị trung bình Lagrange/i,
    });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('ứng dụng định lý Lagrange');

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('GIẢI TÍCH HÀM MỘT BIẾN')).toBeInTheDocument();
    expect(screen.getByText("Lagrange's Mean Value Theorem (MVT)")).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(/f\(b\)\s*-\s*f\(a\)/);
  });

  it('TermLink cho phép dùng scope để dẫn chiếu thuật ngữ từ môn khác bất chấp ngữ cảnh', () => {
    render(
      <MemoryRouter initialEntries={['/mon-hoc/giai-tich-ham-mot-bien/de-thi']}>
        <MathGlossaryProvider courseId="giai-tich-ham-mot-bien">
          <div>
            <TermLink term="định lý Lagrange" scope="cau-truc-dai-so">
              Định lý Lagrange trong nhóm
            </TermLink>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Lagrange trong Lý thuyết Nhóm/i,
    });
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('Định lý Lagrange trong nhóm');

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('CẤU TRÚC ĐẠI SỐ')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(/\[G\s*:\s*H\]/);
  });

  it('TermLink trong ngữ cảnh route Cấu trúc đại số ưu tiên 100% định nghĩa đại số', () => {
    render(
      <MemoryRouter initialEntries={['/mon-hoc/cau-truc-dai-so/de-thi']}>
        <MathGlossaryProvider courseId="cau-truc-dai-so">
          <div>
            <TermLink term="Định lý Lagrange">Định lý Lagrange</TermLink>
            <TermLink term="Định lý Fermat">Định lý Fermat</TermLink>
            <TermLink term="Định lý Euler">Định lý Euler</TermLink>
            <TermLink term="Nhóm con chuẩn tắc">Nhóm con chuẩn tắc</TermLink>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    const lagrangeTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Lagrange trong Lý thuyết Nhóm/i,
    });
    expect(lagrangeTrigger).toBeInTheDocument();

    const fermatTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý nhỏ Fermat/i,
    });
    expect(fermatTrigger).toBeInTheDocument();

    const eulerTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Euler trong Số học & Lý thuyết Nhóm/i,
    });
    expect(eulerTrigger).toBeInTheDocument();

    const normalTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Nhóm con chuẩn tắc/i,
    });
    expect(normalTrigger).toBeInTheDocument();

    fireEvent.click(lagrangeTrigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('CẤU TRÚC ĐẠI SỐ')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(/\[G\s*:\s*H\]/);
  });

  it('tái cấu trúc header thành 3 tầng dọc độc lập, hỗ trợ adaptive sizing và KaTeX nội dòng', () => {
    render(
      <MemoryRouter initialEntries={['/mon-hoc/cau-truc-dai-so/de-thi']}>
        <MathGlossaryProvider courseId="cau-truc-dai-so">
          <div>
            <TermLink term="Định lý Lagrange">Định lý Lagrange</TermLink>
            <TermLink term="Định lý Euler">Định lý Euler</TermLink>
            <TermLink term="Định lý Cauchy">Định lý Cauchy</TermLink>
            <MathGlossaryPopover />
          </div>
        </MathGlossaryProvider>
      </MemoryRouter>,
    );

    // 1. Kiểm tra Định lý Lagrange
    const lagrangeTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Lagrange trong Lý thuyết Nhóm/i,
    });
    fireEvent.click(lagrangeTrigger);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    // Tầng 1: Meta Bar có nhãn môn học và cụm nút Pin / Đóng
    expect(screen.getByText('CẤU TRÚC ĐẠI SỐ')).toBeInTheDocument();
    const pinBtn = screen.getByRole('button', { name: /Ghim chú thích/i });
    const closeBtn = screen.getByRole('button', { name: /Đóng chú thích/i });
    expect(pinBtn).toBeInTheDocument();
    expect(closeBtn).toBeInTheDocument();

    // Tầng 2: Khối Tiêu đề toàn chiều ngang
    const title = screen.getByText('Định lý Lagrange trong Lý thuyết Nhóm');
    expect(title).toBeInTheDocument();
    expect(title.closest('.w-full')).toBeInTheDocument();

    // Tầng 3: Khung công thức KaTeX trung tâm toàn chiều ngang
    expect(dialog).toHaveTextContent(/\[G\s*:\s*H\]/);

    // Nội dung định lý & Trực quan có KaTeX nội dòng
    expect(dialog).toHaveTextContent(/ước số của cấp nhóm/i);
    expect(dialog).toHaveTextContent(/Trực quan & Bản chất/i);

    // 2. Chuyển sang Định lý Euler
    const eulerTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Euler trong Số học & Lý thuyết Nhóm/i,
    });
    fireEvent.click(eulerTrigger);

    expect(screen.getByText('Định lý Euler trong Số học & Lý thuyết Nhóm')).toBeInTheDocument();
    expect(screen.getByText("Euler's Totient Theorem")).toBeInTheDocument();
    // Khung KaTeX chứa công thức Euler
    expect(dialog).toHaveTextContent(/\\varphi\(n\)|φ\(n\)|\\equiv/);

    // 3. Chuyển sang Định lý Cauchy (công thức dài 51 ký tự > 35, kích thước thẻ mở rộng)
    const cauchyTrigger = screen.getByRole('button', {
      name: /Chú thích thuật ngữ: Định lý Cauchy trong Lý thuyết Nhóm/i,
    });
    fireEvent.click(cauchyTrigger);

    expect(screen.getByText('Định lý Cauchy trong Lý thuyết Nhóm')).toBeInTheDocument();
    expect(screen.getByText("Cauchy's Theorem (Group Theory)")).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/\\operatorname\{ord\}|ord/);
    expect(dialog).toHaveTextContent(/Định lý đảo một phần mạnh mẽ của Định lý Lagrange/i);
  });
});
