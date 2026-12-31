import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getLessonBySlug } from '@/content-runtime';
import ctdsReviewGuideJson from '@/data/ctds-review-guide.json';
import type { SyncSafeStorage } from '@/utils/safeStorage';
import { CtdsReviewWorkspace } from './CtdsReviewWorkspace';
import { CTDS_REVIEW_COURSE_CONFIG } from './reviewCourses';
import { buildReviewLessonHref } from './reviewLinks';
import {
  createEmptyReviewProgress,
  loadReviewProgress,
  saveReviewProgress,
  toggleExerciseChecklistItem,
  toggleProofMastered,
} from './reviewStorage';
import { ReviewMathText } from './ReviewMathText';
import { REVIEW_STORAGE_VERSION, type CourseReviewGuideData } from './types';

function createMemoryStorage(): SyncSafeStorage {
  const map = new Map<string, string>();
  return {
    getItem: (name) => map.get(name) ?? null,
    setItem: (name, value) => {
      map.set(name, value);
    },
    removeItem: (name) => {
      map.delete(name);
    },
  };
}

const MOCK_REVIEW_DATA: CourseReviewGuideData = {
  meta: {
    courseId: 'ctds',
    subjectSlug: 'cau-truc-dai-so',
    courseCode: 'MATH1301',
    title: 'Ôn tập cuối kỳ Cấu trúc đại số',
    subtitle: 'Hệ thống hóa Nhóm và Vành theo giáo trình chuẩn',
    version: '1.0.0',
    scopeNote: 'Trọng tâm Nhóm $G$ và Vành $R$ (không thi Trường).',
    conventions: [
      {
        id: 'conv-1',
        label: 'Vành tổng quát không nhất thiết có đơn vị',
        detail: 'Luôn kiểm tra rõ giả thiết có đơn vị $1_R$ hay không.',
      },
    ],
    modules: [
      {
        id: 'G1',
        cluster: 'group',
        code: 'G1',
        title: 'Nhóm & Nhóm con',
        shortTitle: 'Nhóm con',
        chapterRefs: ['01', '02'],
        examScope: 'Thi cuối kỳ',
      },
      {
        id: 'R2',
        cluster: 'ring',
        code: 'R2',
        title: 'Idean & Vành thương',
        shortTitle: 'Idean',
        chapterRefs: ['07'],
        examScope: 'Thi cuối kỳ',
      },
    ],
  },
  concepts: [
    {
      id: 'c-normal',
      moduleId: 'G1',
      title: 'Nhóm con chuẩn tắc',
      badge: 'Định nghĩa cốt lõi',
      definition: 'Nhóm con $H \\le G$ chuẩn tắc khi {{$gHg^{-1} = H$ với mọi $g \\in G$}}.',
      keyPoints: ['Ký hiệu {{$H \\triangleleft G$}}.'],
      examples: ['Mọi nhóm con của nhóm abel đều chuẩn tắc.'],
      counterExamples: ['$\\langle (12) \\rangle$ không chuẩn tắc trong $S_3$.'],
      sourceRef: 'Chương 4, mục 4.1',
      chapterSlug: 'nhom-con-chuan-tac-nhom-thuong',
      lessonSlug: 'phep-lien-hop-va-tieu-chuan-chuan-tac',
      anchorId: 'thm-c4-b1-tieu-chuan-tuong-duong',
    },
  ],
  proofs: [
    {
      id: 'proof-lagrange',
      moduleId: 'G1',
      title: 'Định lý Lagrange',
      theoremRef: 'Định lý 3.2',
      statement: 'Nếu $G$ hữu hạn và $H \\le G$ thì $|H|$ chia hết $|G|$.',
      steps: [
        {
          stepNumber: 1,
          label: 'Phân hoạch theo lớp kề trái',
          prompt: 'Các lớp kề trái có rời nhau không?',
          detail: 'Hai lớp kề trái hoặc trùng nhau hoặc rời nhau, hợp bằng $G$.',
        },
        {
          stepNumber: 2,
          label: 'Lực lượng mỗi lớp kề',
          prompt: 'Dựng song ánh từ $H$ sang $gH$.',
          detail: 'Ánh xạ $h \\mapsto gh$ là song ánh nên $|gH| = |H|$.',
        },
      ],
      fullProof: 'Phân hoạch $G$ thành $[G:H]$ lớp kề trái rời nhau, mỗi lớp có $|H|$ phần tử.',
      keyWarning: 'Đảo của định lý Lagrange không đúng (ví dụ $A_4$ không có nhóm con cấp $6$).',
      chapterSlug: 'lop-ke-va-dinh-ly-lagrange',
      lessonSlug: 'dinh-ly-lagrange-va-ung-dung-so-hoc',
      anchorId: 'thm-c3-b2-lagrange',
    },
  ],
  exercises: [
    {
      id: 'ex-01',
      moduleId: 'G1',
      verdict: 'verify-true',
      verdictLabel: 'Chứng minh ĐÚNG',
      title: 'Kiểm tra nhóm con tâm $Z(G)$',
      sourceRef: 'Chương 4',
      prompt: 'Chứng minh $Z(G)$ là nhóm con chuẩn tắc của $G$.',
      checklist: ['Chứng minh $e \\in Z(G)$', 'Kiểm tra đóng với $ab^{-1}$'],
      hint: 'Dùng định nghĩa phần tử giao hoán với mọi $g \\in G$.',
      solution: 'Với mọi $z \\in Z(G)$ và $g \\in G$, ta có $gzg^{-1} = z \\in Z(G)$.',
      trapNote: 'Đừng quên kiểm tra $Z(G) \\neq \\emptyset$.',
    },
    {
      id: 'ex-19',
      moduleId: 'R2',
      verdict: 'disprove-false',
      verdictLabel: 'Bác bỏ (Phản ví dụ)',
      title: 'Hợp hai idean không nhất thiết là idean',
      sourceRef: 'Chương 7',
      prompt: 'Xét xem $2\\mathbb{Z} \\cup 3\\mathbb{Z}$ có phải là idean của $\\mathbb{Z}$ không.',
      checklist: ['Chọn $a \\in 2\\mathbb{Z}$ và $b \\in 3\\mathbb{Z}$', 'Kiểm tra $a + b$'],
      hint: 'Thử với $2$ và $3$.',
      solution:
        '$2 \\in 2\\mathbb{Z} \\cup 3\\mathbb{Z}$ và $3 \\in 2\\mathbb{Z} \\cup 3\\mathbb{Z}$ nhưng $2 + 3 = 5 \\notin 2\\mathbb{Z} \\cup 3\\mathbb{Z}$.',
      trapNote: 'Giao hai idean luôn là idean, nhưng hợp nói chung không phải.',
    },
  ],
  comparisonRows: [
    {
      id: 'cmp-1',
      aspect: 'Cấu trúc thương',
      groupSide: 'Cần nhóm con chuẩn tắc $N \\triangleleft G$.',
      ringSide: 'Cần idean hai phía $I \\triangleleft R$.',
      examDiff: 'Vành con không đủ để lập vành thương — bắt buộc phải có tính hấp thụ nhân.',
    },
  ],
  traps: [
    {
      id: 'trap-union',
      moduleId: 'R2',
      title: 'Nhầm hợp hai idean là idean',
      misconception: 'Nghĩ rằng $I \\cup J$ luôn là idean như $I \\cap J$.',
      correction: 'Hợp $I \\cup J$ chỉ là idean khi $I \\subseteq J$ hoặc $J \\subseteq I$.',
      relatedExerciseIds: ['ex-19'],
    },
  ],
};

describe('ReviewMathText', () => {
  it('tách đúng {{keyword}} chứa công thức $...$, ẩn/hiện khi click và an toàn với văn bản thuần', async () => {
    const { rerender } = render(
      <ReviewMathText text="Văn bản thuần không có markup hay toán học." />,
    );
    expect(screen.getByText('Văn bản thuần không có markup hay toán học.')).toBeInTheDocument();

    rerender(
      <ReviewMathText
        text="Điều kiện chuẩn tắc là {{$gHg^{-1} = H$}} với mọi $g \\in G$."
        enableCloze
        hideKeywords
        keyPrefix="test-cloze"
      />,
    );

    const chip = screen.getByTestId('review-cloze-chip');
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveTextContent('Chạm để hiện');

    fireEvent.click(chip);

    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(chip).not.toHaveTextContent('Chạm để hiện');

    await waitFor(() => {
      // Sau khi mở chip, nội dung công thức $gHg^{-1} = H$ hiển thị (KaTeX HTML hoặc fallback)
      expect(chip.textContent).toContain('gHg');
    });

    // Click lần nữa để che lại
    fireEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveTextContent('Chạm để hiện');
  });
});

describe('reviewStorage', () => {
  it('đọc/ghi chính xác và fallback sạch khi dữ liệu localStorage bị hỏng hoặc lệch version', () => {
    const mem = createMemoryStorage();
    const key = 'test-ctds-review-v1';

    // 1. JSON hỏng -> fallback rỗng
    mem.setItem(key, '{bad json');
    expect(loadReviewProgress(key, mem)).toEqual(createEmptyReviewProgress());

    // 2. Sai version -> fallback rỗng
    mem.setItem(
      key,
      JSON.stringify({
        version: 99,
        masteredProofIds: ['proof-lagrange'],
        completedExerciseIds: ['ex-01'],
        flaggedExerciseIds: [],
        checkedChecklistByExercise: {},
      }),
    );
    expect(loadReviewProgress(key, mem)).toEqual(createEmptyReviewProgress());

    // 3. Ghi & đọc hợp lệ (kèm khử trùng lặp và lọc dữ liệu bẩn)
    let state = createEmptyReviewProgress();
    state = toggleProofMastered(state, 'proof-lagrange');
    state = toggleExerciseChecklistItem(state, 'ex-19', 1);
    state = toggleExerciseChecklistItem(state, 'ex-19', 0);
    saveReviewProgress(key, state, mem);

    const loaded = loadReviewProgress(key, mem);
    expect(loaded).toEqual({
      version: REVIEW_STORAGE_VERSION,
      masteredProofIds: ['proof-lagrange'],
      completedExerciseIds: [],
      flaggedExerciseIds: [],
      checkedChecklistByExercise: { 'ex-19': [0, 1] },
    });

    // 4. Dữ liệu bẩn trong trường hợp cùng version vẫn được sanitize an toàn
    mem.setItem(
      key,
      JSON.stringify({
        version: REVIEW_STORAGE_VERSION,
        masteredProofIds: ['proof-lagrange', '', 123, 'proof-lagrange'],
        completedExerciseIds: 'not-an-array',
        flaggedExerciseIds: ['ex-19'],
        checkedChecklistByExercise: {
          'ex-19': [2, -1, 1.5, 'x', 0, 2],
        },
      }),
    );
    expect(loadReviewProgress(key, mem)).toEqual({
      version: REVIEW_STORAGE_VERSION,
      masteredProofIds: ['proof-lagrange'],
      completedExerciseIds: [],
      flaggedExerciseIds: ['ex-19'],
      checkedChecklistByExercise: { 'ex-19': [0, 2] },
    });
  });
});

describe('CtdsReviewWorkspace', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('nhảy từ chip relatedExerciseIds ở Tab 4 sang đúng bài ở Tab 3 (tự reset bộ lọc) và toggle Đã thuộc ở Tab 2', () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MemoryRouter>
        <CtdsReviewWorkspace course={CTDS_REVIEW_COURSE_CONFIG} initialData={MOCK_REVIEW_DATA} />
      </MemoryRouter>,
    );

    // 1. Vào Tab 3 và bật bộ lọc chỉ xem G1 (ẩn ex-19 thuộc R2)
    fireEvent.click(screen.getByRole('tab', { name: /Xưởng Kiểm tra & Bác bỏ/i }));
    expect(screen.getByTestId('review-exercise-ex-01')).toBeInTheDocument();
    expect(screen.getByTestId('review-exercise-ex-19')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'G1' }));
    expect(screen.getByTestId('review-exercise-ex-01')).toBeInTheDocument();
    expect(screen.queryByTestId('review-exercise-ex-19')).not.toBeInTheDocument();

    // 2. Chuyển sang Tab 4 và bấm chip ex-19 trong thẻ bẫy thi
    fireEvent.click(screen.getByRole('tab', { name: /Đối chiếu & Bẫy thi/i }));
    const chipEx19 = screen.getByTestId('trap-exercise-chip-ex-19');
    fireEvent.click(chipEx19);

    // Tự động chuyển về Tab 3, reset bộ lọc nên ex-19 hiện ra và được highlight ring-2
    const targetCard = screen.getByTestId('review-exercise-ex-19');
    expect(targetCard).toBeInTheDocument();
    expect(targetCard).toHaveAttribute('data-highlighted', 'true');
    expect(targetCard.className).toContain('ring-2');

    // 3. Chuyển sang Tab 2 và toggle nút Đã thuộc chứng minh
    fireEvent.click(screen.getByRole('tab', { name: /Khung Chứng minh/i }));
    expect(screen.getByTestId('review-progress-proofs')).toHaveTextContent(
      'Đã thuộc 0/1 chứng minh',
    );

    const masterBtn = screen.getByTestId('proof-master-toggle-proof-lagrange');
    expect(masterBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(masterBtn);

    expect(masterBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('review-progress-proofs')).toHaveTextContent(
      'Đã thuộc 1/1 chứng minh',
    );

    // Xác minh đã lưu xuống localStorage
    const persisted = loadReviewProgress(CTDS_REVIEW_COURSE_CONFIG.storageKey);
    expect(persisted.masteredProofIds).toContain('proof-lagrange');
  });

  it('gắn đúng đường dẫn sâu tới bài giảng và anchorId ở Tab Khái niệm và Tab Chứng minh', () => {
    render(
      <MemoryRouter>
        <CtdsReviewWorkspace course={CTDS_REVIEW_COURSE_CONFIG} initialData={MOCK_REVIEW_DATA} />
      </MemoryRouter>,
    );

    const conceptLink = screen.getByTestId('concept-lesson-link-c-normal');
    expect(conceptLink).toHaveAttribute(
      'href',
      '/mon-hoc/cau-truc-dai-so/nhom-con-chuan-tac-nhom-thuong/phep-lien-hop-va-tieu-chuan-chuan-tac#thm-c4-b1-tieu-chuan-tuong-duong',
    );
    expect(conceptLink).toHaveTextContent('Mở bài giảng');

    fireEvent.click(screen.getByRole('tab', { name: /Khung Chứng minh/i }));
    const proofLink = screen.getByTestId('proof-lesson-link-proof-lagrange');
    expect(proofLink).toHaveAttribute(
      'href',
      '/mon-hoc/cau-truc-dai-so/lop-ke-va-dinh-ly-lagrange/dinh-ly-lagrange-va-ung-dung-so-hoc#thm-c3-b2-lagrange',
    );
  });
});

describe('reviewLinks & ctds-review-guide deep links', () => {
  it('tạo đúng URL bài giảng kèm anchorId, chuẩn hóa tiền tố số và fallback về chương khi thiếu lessonSlug', () => {
    expect(
      buildReviewLessonHref('cau-truc-dai-so', {
        chapterSlug: '01-nhom-va-cac-vi-du-co-ban',
        lessonSlug: '01-nua-nhom-vi-nhom-va-tien-de-nhom',
        anchorId: 'def-c1-b1-nua-nhom-vi-nhom-nhom',
      }),
    ).toBe(
      '/mon-hoc/cau-truc-dai-so/nhom-va-cac-vi-du-co-ban/nua-nhom-vi-nhom-va-tien-de-nhom#def-c1-b1-nua-nhom-vi-nhom-nhom',
    );

    expect(
      buildReviewLessonHref('cau-truc-dai-so', {
        chapterSlug: '04-nhom-con-chuan-tac-nhom-thuong',
      }),
    ).toBe('/mon-hoc/cau-truc-dai-so?chapter=nhom-con-chuan-tac-nhom-thuong');
  });

  it('mọi khái niệm và chứng minh trong ctds-review-guide.json đều trỏ tới bài học có thật trong manifest', () => {
    const guide = ctdsReviewGuideJson as CourseReviewGuideData;
    const targets = [...guide.concepts, ...guide.proofs];
    expect(targets.length).toBeGreaterThan(0);

    for (const item of targets) {
      expect(item.chapterSlug).toBeTruthy();
      expect(item.lessonSlug).toBeTruthy();
      expect(item.anchorId).toBeTruthy();

      const resolved = getLessonBySlug(
        guide.meta.subjectSlug,
        item.chapterSlug,
        item.lessonSlug ?? '',
      );
      expect(
        resolved,
        `Không tìm thấy bài học cho ${item.id}: ${item.chapterSlug}/${item.lessonSlug}`,
      ).toBeDefined();
    }
  });
});
