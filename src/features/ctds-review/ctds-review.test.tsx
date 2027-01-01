import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import katex from 'katex';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ctdsReviewGuideJson from '@/data/ctds-review-guide.json';
import type { SyncSafeStorage } from '@/utils/safeStorage';
import { CtdsReviewWorkspace } from './CtdsReviewWorkspace';
import { buildReviewLessonHref } from './reviewLinks';
import { CTDS_REVIEW_COURSE_CONFIG } from './reviewCourses';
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
    version: '1.1.0',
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
      workedExample: {
        title: 'Kiểm tra tính chuẩn tắc của $A_3$ trong $S_3$',
        problem: 'Chứng minh $A_3 \\trianglelefteq S_3$.',
        solution: '1. Chỉ số: $[S_3 : A_3] = 6 / 3 = 2$.\nVậy $A_3 \\trianglelefteq S_3$.',
      },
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
      fullProof:
        '1. Phân hoạch: Chia $G$ thành $[G:H]$ lớp kề trái rời nhau.\nVậy $|G| = [G:H]|H|$.',
      keyWarning: 'Đảo của định lý Lagrange không đúng (ví dụ $A_4$ không có nhóm con cấp $6$).',
      applicationExample: {
        title: 'Nhóm cấp nguyên tố là nhóm cyclic',
        problem: 'Cho $|G| = p$ nguyên tố. Chứng minh $G$ cyclic.',
        solution:
          '1. Lấy $a \\ne e$, $\\operatorname{ord}(a) \\mid p \\implies \\operatorname{ord}(a) = p$.\nVậy $G = \\langle a \\rangle$.',
      },
      chapterSlug: 'lop-ke-va-dinh-ly-lagrange',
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
      solution:
        '1. Với mọi $z \\in Z(G)$ và $g \\in G$, ta có $gzg^{-1} = z \\in Z(G)$.\nVậy $Z(G) \\trianglelefteq G$.',
      trapNote: 'Đừng quên kiểm tra $Z(G) \\neq \\emptyset$.',
      extraExample: {
        title: 'Tâm nhóm đối xứng $Z(S_3)$',
        problem: 'Tìm $Z(S_3)$.',
        solution:
          '1. Không hoán vị khác $\\operatorname{id}$ nào giao hoán với cả $(12)$ và $(13)$.\nVậy $Z(S_3) = \\{\\operatorname{id}\\}$.',
      },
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

describe('ReviewMathText & reviewCloze', () => {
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
      expect(chip.textContent).toContain('gHg');
    });

    fireEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveTextContent('Chạm để hiện');
  });

  it('trình bày chuẩn sách in cho các bước 1-2, ý (a)-(b), danh sách gạch đầu dòng và khối Kết luận kèm ∎', () => {
    render(
      <ReviewMathText
        showQed
        text={
          '1. Tính đóng: Với mọi $a, b \\in G$:\n$$a * b = a + b + ab$$\n- Kiểm tra biên $a \\ne -1$.\n2. Đơn vị: Chọn $e = 0$.\nKết luận: $(G, *)$ là một nhóm giao hoán.'
        }
      />,
    );

    expect(screen.getByText('Tính đóng:')).toBeInTheDocument();
    expect(screen.getByText('Đơn vị:')).toBeInTheDocument();
    expect(screen.getByText('Kết luận:')).toBeInTheDocument();
    expect(screen.getByLabelText('Kết thúc chứng minh')).toHaveTextContent('∎');
  });

  it('buildReviewLessonHref dựng đúng liên kết sâu tới bài giảng kèm #anchorId', () => {
    expect(
      buildReviewLessonHref('cau-truc-dai-so', {
        chapterSlug: '04-nhom-con-chuan-tac-nhom-thuong',
        lessonSlug: 'phep-lien-hop-va-tieu-chuan-chuan-tac',
        anchorId: 'thm-c4-b1-tieu-chuan-tuong-duong',
      }),
    ).toBe(
      '/mon-hoc/cau-truc-dai-so/nhom-con-chuan-tac-nhom-thuong/phep-lien-hop-va-tieu-chuan-chuan-tac#thm-c4-b1-tieu-chuan-tuong-duong',
    );
  });
});

describe('reviewStorage', () => {
  it('đọc/ghi chính xác và fallback sạch khi dữ liệu localStorage bị hỏng hoặc lệch version', () => {
    const mem = createMemoryStorage();
    const key = 'test-ctds-review-v1';

    mem.setItem(key, '{bad json');
    expect(loadReviewProgress(key, mem)).toEqual(createEmptyReviewProgress());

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

  it('nhảy từ chip relatedExerciseIds ở Tab 4 sang đúng bài ở Tab 3, mở ví dụ từng bài và toggle Đã thuộc ở Tab 2', () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MemoryRouter>
        <CtdsReviewWorkspace course={CTDS_REVIEW_COURSE_CONFIG} initialData={MOCK_REVIEW_DATA} />
      </MemoryRouter>,
    );

    // Tab 1: mở lời giải mẫu của ví dụ minh họa và kiểm tra deep-link bài giảng gốc
    expect(screen.getByRole('link', { name: /Mở bài giảng gốc/i })).toHaveAttribute(
      'href',
      '/mon-hoc/cau-truc-dai-so/nhom-con-chuan-tac-nhom-thuong/phep-lien-hop-va-tieu-chuan-chuan-tac#thm-c4-b1-tieu-chuan-tuong-duong',
    );
    fireEvent.click(screen.getByRole('button', { name: /Xem lời giải mẫu/i }));
    expect(screen.getByText(/Chỉ số:/)).toBeInTheDocument();

    // Vào Tab 3 và bật bộ lọc chỉ xem G1 (ẩn ex-19 thuộc R2), mở Ví dụ tương tự của ex-01
    fireEvent.click(screen.getByRole('tab', { name: /Xưởng Kiểm tra & Bác bỏ/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ví dụ tương tự/i }));
    expect(screen.getByText(/Tâm nhóm đối xứng/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'G1' }));
    expect(screen.getByTestId('review-exercise-ex-01')).toBeInTheDocument();
    expect(screen.queryByTestId('review-exercise-ex-19')).not.toBeInTheDocument();

    // Chuyển sang Tab 4 và bấm chip ex-19 trong thẻ bẫy thi
    fireEvent.click(screen.getByRole('tab', { name: /Đối chiếu & Bẫy thi/i }));
    fireEvent.click(screen.getByTestId('trap-exercise-chip-ex-19'));

    const targetCard = screen.getByTestId('review-exercise-ex-19');
    expect(targetCard).toBeInTheDocument();
    expect(targetCard).toHaveAttribute('data-highlighted', 'true');
    expect(targetCard.className).toContain('ring-2');

    // Chuyển sang Tab 2, mở ví dụ áp dụng và toggle nút Đã thuộc chứng minh
    fireEvent.click(screen.getByRole('tab', { name: /Khung Chứng minh/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xem lời giải ví dụ/i }));
    expect(screen.getByText(/Nhóm cấp nguyên tố là nhóm cyclic/)).toBeInTheDocument();

    const masterBtn = screen.getByTestId('proof-master-toggle-proof-lagrange');
    fireEvent.click(masterBtn);
    expect(masterBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('review-progress-proofs')).toHaveTextContent(
      'Đã thuộc 1/1 chứng minh',
    );

    const persisted = loadReviewProgress(CTDS_REVIEW_COURSE_CONFIG.storageKey);
    expect(persisted.masteredProofIds).toContain('proof-lagrange');
  });
});

describe('Kiểm chuẩn dữ liệu thật ctds-review-guide.json', () => {
  it('bao phủ đủ 6 chuyên đề G1–R3 ở cả Khái niệm, Chứng minh, Bài tập; 100% bài có ví dụ mẫu và 100% công thức KaTeX hợp lệ', () => {
    const guide = ctdsReviewGuideJson as unknown as CourseReviewGuideData;
    const moduleIds = ['G1', 'G2', 'G3', 'R1', 'R2', 'R3'] as const;

    expect(guide.concepts.length).toBeGreaterThanOrEqual(22);
    expect(guide.proofs.length).toBeGreaterThanOrEqual(15);
    expect(guide.exercises.length).toBeGreaterThanOrEqual(30);

    for (const modId of moduleIds) {
      expect(guide.concepts.some((c) => c.moduleId === modId)).toBe(true);
      expect(guide.proofs.some((p) => p.moduleId === modId)).toBe(true);
      expect(guide.exercises.some((e) => e.moduleId === modId)).toBe(true);
    }

    for (const concept of guide.concepts) {
      expect(concept.workedExample).toBeDefined();
    }
    for (const proof of guide.proofs) {
      expect(proof.applicationExample).toBeDefined();
    }
    for (const ex of guide.exercises) {
      expect(ex.extraExample).toBeDefined();
    }

    // Biên dịch KaTeX throwOnError: true cho mọi chuỗi trong JSON
    let compiled = 0;
    const walk = (node: unknown) => {
      if (typeof node === 'string') {
        const cleaned = node.replace(/\{\{([\s\S]+?)\}\}/g, '$1');
        let i = 0;
        while (i < cleaned.length) {
          if (cleaned[i] === '\\' && cleaned[i + 1] === '$') {
            i += 2;
            continue;
          }
          if (cleaned.startsWith('$$', i)) {
            const end = cleaned.indexOf('$$', i + 2);
            expect(end).toBeGreaterThan(i);
            katex.renderToString(cleaned.slice(i + 2, end).trim(), {
              displayMode: true,
              throwOnError: true,
              strict: 'ignore',
            });
            compiled += 1;
            i = end + 2;
            continue;
          }
          if (cleaned[i] === '$') {
            let end = i + 1;
            while (end < cleaned.length) {
              if (cleaned[end] === '\\' && cleaned[end + 1] === '$') {
                end += 2;
                continue;
              }
              if (cleaned[end] === '$') break;
              end += 1;
            }
            expect(end).toBeLessThan(cleaned.length);
            katex.renderToString(cleaned.slice(i + 1, end).trim(), {
              displayMode: false,
              throwOnError: true,
              strict: 'ignore',
            });
            compiled += 1;
            i = end + 1;
            continue;
          }
          i += 1;
        }
        return;
      }
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      if (node && typeof node === 'object') {
        Object.values(node as Record<string, unknown>).forEach(walk);
      }
    };

    walk(guide);
    expect(compiled).toBeGreaterThan(4500);
  });
});
