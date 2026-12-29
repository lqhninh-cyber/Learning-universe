import type { CourseExamBank, ExamPaper } from '../exam-bank-types';

const MATH1302_SHEET_NOTES = [
  'Không được sử dụng tài liệu.',
  'Được sử dụng máy tính cầm tay.',
  'Cán bộ coi thi không giải thích gì thêm.',
] as const;

const MATH1302_HK1_2026_SHEET_NOTES = ['Không sử dụng tài liệu.'] as const;

export const MATH1302_OFFICIAL_HK1_PAPER: ExamPaper = {
  id: 'hhave-official-2025-2026-hk1',
  year: '2025 - 2026',
  semester: 'Học kỳ I',
  examCourseCode: '2512MATH18221',
  allowedMaterials: 'Được dùng máy tính cầm tay',
  durationMinutes: 90,
  questionPrefix: 'Bài',
  title: 'Đề thi Chính thức HK1 (2025 - 2026) — Hình học Affine và Euclid',
  description:
    'Mã học phần đề thi: 2512MATH18221 · Thời gian làm bài: 90 phút (Được sử dụng máy tính cầm tay). Cấu trúc 3 bài tự luận (3.0đ – 4.0đ – 3.0đ).',
  sheetHeader: {
    leftLines: [
      'TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM',
      'KHOA TOÁN – TIN HỌC',
      'Đề số 1',
      '(Đề thi gồm có 01 trang)',
    ],
    rightTitle: 'ĐỀ THI KẾT THỨC HỌC PHẦN',
    rightSubtitle: 'HÌNH HỌC AFFINE VÀ HÌNH HỌC EUCLID',
    metaRows: [
      'Mã học phần: 2512MATH18221 — ĐVHT: 2',
      'Năm học: 2025-2026 — Học kỳ: 1',
      'Thời gian làm bài: 90 phút',
    ],
  },
  endMarker: '---HẾT---',
  sheetNotesHeading: 'Chú ý:',
  sheetNotes: MATH1302_SHEET_NOTES,
  problems: [
    {
      id: 'hhave-2025-2026-hk1-b1',
      number: 1,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 1 (3.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Tính đúng các đạo hàm riêng chia đôi: 1.5 điểm · Lập đúng phương trình siêu phẳng kính liên hợp: 1.5 điểm.',
      statement:
        'Trong không gian afin $A^3$, cho siêu mặt bậc hai $(S)$ có phương trình đối với mục tiêu cho trước là\n$$\nx^2 - 2y^2 + z^2 + 4xy - 8xz - 4yz - 14x - 4y + 14z + 16 = 0.\n$$\nViết phương trình siêu phẳng kính liên hợp với phương $\\vec{c} = (1, 2, 3)$.',
      hint: "Tính các đa thức đạo hàm riêng chia đôi $F'_1, F'_2, F'_3$ rồi lập tổ hợp tuyến tính $c_1 F'_1 + c_2 F'_2 + c_3 F'_3 = 0$.",
      solution:
        "Đặt $F(x, y, z)$ là vế trái phương trình. Ta có các đa thức đạo hàm riêng chia đôi:\n$$\nF'_1 = x + 2y - 4z - 7, \\quad F'_2 = 2x - 2y - 2z - 2, \\quad F'_3 = -4x - 2y + z + 7.\n$$\nPhương trình siêu phẳng kính liên hợp với phương $\\vec{c} = (1, 2, 3)$ là:\n$$\n1 \\cdot F'_1 + 2 \\cdot F'_2 + 3 \\cdot F'_3 = 0 \\iff (x + 2y - 4z - 7) + 2(2x - 2y - 2z - 2) + 3(-4x - 2y + z + 7) = 0\n$$\n$$\n\\iff -7x - 8y - 5z + 10 = 0 \\iff 7x + 8y + 5z - 10 = 0.\n$$",
    },
    {
      id: 'hhave-2025-2026-hk1-b2',
      number: 2,
      points: 4.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 2 (4.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric: 'Ý 1: 2.5 điểm · Ý 2: 1.5 điểm.',
      statement:
        'Trong không gian Euclid $E^4$ với mục tiêu trực chuẩn cho trước, cho điểm $M(2, -1, 3, 1)$ và phẳng $\\alpha$ có phương trình tổng quát là:\n$$\n\\begin{cases} x_1 + x_2 + x_3 - x_4 + 1 = 0 \\\\ 2x_1 + x_2 - 2x_3 + x_4 + 2 = 0 \\end{cases}\n$$',
      parts: [
        {
          label: '1',
          statement: "Tìm tọa độ hình chiếu vuông góc $M'$ của $M$ trên $\\alpha$.",
          hint: 'Dùng phương pháp tham số hóa phẳng bù trực giao $\\beta$ đi qua $M$ nhận $\\vec{n}_1, \\vec{n}_2$ làm cơ sở của phương $\\vec{\\alpha}^\\perp$.',
          solution:
            "Hai vectơ pháp tuyến $\\vec{n}_1 = (1, 1, 1, -1)$ và $\\vec{n}_2 = (2, 1, -2, 1)$ tạo thành cơ sở của $\\vec{\\alpha}^\\perp$. Phẳng $\\beta$ đi qua $M(2, -1, 3, 1)$ và vuông góc hoàn toàn với $\\alpha$ có phương trình tham số:\n$$\n\\begin{cases} x_1 = 2 + t + 2s \\\\ x_2 = -1 + t + s \\\\ x_3 = 3 + t - 2s \\\\ x_4 = 1 - t + s \\end{cases} \\quad (t, s \\in \\mathbb{R}).\n$$\nThay vào hệ phương trình của $\\alpha$, ta được:\n$$\n\\begin{cases} 4t + 4 = 0 \\\\ 10s = 0 \\end{cases} \\iff \\begin{cases} t = -1 \\\\ s = 0 \\end{cases} \\implies M'(1, -2, 2, 2).\n$$",
        },
        {
          label: '2',
          statement: 'Tính khoảng cách từ $M$ đến phẳng $\\alpha$.',
          solution:
            "Ta có $\\overrightarrow{MM'} = (-1, -1, -1, 1)$. Khoảng cách từ $M$ đến $\\alpha$ là:\n$$\nd(M, \\alpha) = |\\overrightarrow{MM'}| = \\sqrt{(-1)^2 + (-1)^2 + (-1)^2 + 1^2} = 2.\n$$",
        },
      ],
    },
    {
      id: 'hhave-2025-2026-hk1-b3',
      number: 3,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 3 (3.0 điểm). *(Đề gốc ghi Bài 1)*',
      inlineSheetHeading: false,
      solutionRubric:
        "Lập bao afin $A = \\operatorname{af}(N), A' = \\operatorname{af}(N')$: 1.0 điểm · Chứng minh chéo nhau hoàn toàn: 2.0 điểm.",
      statement:
        "Trong không gian afin $A^n$, cho tập hợp $M = \\{A_0, A_1, \\dots, A_m\\}$ gồm $m + 1$ điểm độc lập. Gọi $N$ và $N'$ là hai tập con khác rỗng và không giao nhau của $M$. Chứng minh rằng có hai cái phẳng $A$ và $A'$ chéo nhau hoàn toàn lần lượt chứa $N$ và $N'$.",
      hint: "Chọn $A = \\operatorname{af}(N)$ và $A' = \\operatorname{af}(N')$. Từ giả thiết $M$ độc lập afin, kiểm tra $\\vec{A} \\cap \\vec{A'} = \\{\\vec{0}\\}$ và $\\overrightarrow{P_0 Q_0} \\notin \\vec{A} + \\vec{A'}$.",
      solution:
        "Giả sử $N = \\{P_0, \\dots, P_k\\}$ và $N' = \\{Q_0, \\dots, Q_l\\}$ với $N \\cap N' = \\emptyset$. Vì $N \\cup N' \\subseteq M$ và $M$ độc lập afin nên hệ điểm $\\{P_0, \\dots, P_k, Q_0, \\dots, Q_l\\}$ độc lập afin.\n\nĐặt $A = \\operatorname{af}(N)$ và $A' = \\operatorname{af}(N')$, suy ra $N \\subseteq A, N' \\subseteq A'$.\n\nDo hệ điểm độc lập afin nên hệ vectơ:\n$$\nS = \\{\\overrightarrow{P_0 P_1}, \\dots, \\overrightarrow{P_0 P_k}, \\overrightarrow{Q_0 Q_1}, \\dots, \\overrightarrow{Q_0 Q_l}, \\overrightarrow{P_0 Q_0}\\}\n$$\nđộc lập tuyến tính.\n\nSuy ra $\\vec{A} \\cap \\vec{A'} = \\{\\vec{0}\\}$ và $\\overrightarrow{P_0 Q_0} \\notin \\vec{A} + \\vec{A'} \\implies A \\cap A' = \\emptyset$. Vậy $A$ và $A'$ chéo nhau hoàn toàn.",
    },
  ],
};

export const MATH1302_OFFICIAL_HK1_2026_PAPER: ExamPaper = {
  id: 'hhave-official-2025-2026-hk1-dot-2026',
  year: '2025 - 2026',
  semester: 'Học kỳ 1 · Đợt thi 2026',
  allowedMaterials: 'Không sử dụng tài liệu',
  durationMinutes: 90,
  questionPrefix: 'Bài',
  title: 'Đề chính thức HK1 (2025 - 2026) · Đợt thi năm 2026 — Hình học Affine và Euclid',
  description:
    'Đề thi kết thúc học phần Hình học Affine và Euclid — Học kỳ 1 năm học 2025 - 2026 (Đợt thi: năm 2026). Thời gian làm bài: 90 phút, không sử dụng tài liệu. Cấu trúc 5 bài tự luận (2.0 điểm/bài, tổng 10.0 điểm).',
  sheetHeader: {
    leftLines: ['TRƯỜNG ĐHSP TP.HCM', 'KHOA TOÁN - TIN', 'Đề chính thức'],
    rightTitle: 'ĐỀ THI KẾT THÚC HỌC PHẦN',
    rightSubtitle: 'HÌNH HỌC AFFINE VÀ EUCLID',
    metaRows: [
      'Học kỳ 1 — Năm học: 2025 - 2026 (Đợt thi: năm 2026)',
      'Thời gian làm bài: 90 phút (không kể thời gian phát đề)',
      'Không sử dụng tài liệu',
    ],
  },
  endMarker: '--- HẾT ---',
  sheetNotesHeading: 'Lưu ý:',
  sheetNotes: MATH1302_HK1_2026_SHEET_NOTES,
  problems: [
    {
      id: 'hhave-2025-2026-hk1-dot-2026-b1',
      number: 1,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 1 (2.0 điểm).',
      inlineSheetHeading: false,
      partDelimiter: ')',
      solutionRubric:
        'Ý a: 0.75 điểm (dùng ánh xạ tuyến tính liên kết trực giao) · Ý b: 1.25 điểm (bảo toàn tích vô hướng qua đồng nhất thức phân cực 0.5đ, chứng minh tính tuyến tính 0.5đ, kết luận ánh xạ đẳng cự 0.25đ).',
      parts: [
        {
          label: 'a',
          points: 0.75,
          statement:
            "Cho ánh xạ $f : E \\to E'$ giữa các không gian Euclid $E$ và $E'$ là ánh xạ đẳng cự. Nếu với mọi cặp điểm $M, N$ trong $E$, ta có $M' = f(M)$, $N' = f(N)$. Chứng minh rằng $d(M', N') = d(M, N)$.",
          hint: "Sử dụng định nghĩa ánh xạ đẳng cự: $f$ là ánh xạ affine có ánh xạ tuyến tính liên kết $\\vec{f} : \\overrightarrow{E} \\to \\overrightarrow{E'}$ bảo toàn tích vô hướng (do đó bảo toàn độ dài vectơ).",
          solution:
            "Vì $f : E \\to E'$ là ánh xạ đẳng cự nên $f$ là một ánh xạ affine có ánh xạ tuyến tính liên kết $\\vec{f} : \\overrightarrow{E} \\to \\overrightarrow{E'}$ là ánh xạ tuyến tính trực giao, nghĩa là bảo toàn tích vô hướng:\n$$\n\\langle \\vec{f}(\\vec{u}), \\vec{f}(\\vec{v}) \\rangle = \\langle \\vec{u}, \\vec{v} \\rangle \\qquad (\\forall \\vec{u}, \\vec{v} \\in \\overrightarrow{E}).\n$$\nĐặc biệt, với mọi $\\vec{u} \\in \\overrightarrow{E}$ ta có:\n$$\n\\|\\vec{f}(\\vec{u})\\|^2 = \\langle \\vec{f}(\\vec{u}), \\vec{f}(\\vec{u}) \\rangle = \\langle \\vec{u}, \\vec{u} \\rangle = \\|\\vec{u}\\|^2 \\implies \\|\\vec{f}(\\vec{u})\\| = \\|\\vec{u}\\|.\n$$\nVới mọi cặp điểm $M, N \\in E$ và ảnh $M' = f(M)$, $N' = f(N)$, do $f$ là ánh xạ affine liên kết với $\\vec{f}$ nên $\\overrightarrow{M'N'} = \\overrightarrow{f(M)f(N)} = \\vec{f}(\\overrightarrow{MN})$. Suy ra:\n$$\nd(M', N') = \\|\\overrightarrow{M'N'}\\| = \\|\\vec{f}(\\overrightarrow{MN})\\| = \\|\\overrightarrow{MN}\\| = d(M, N).\n$$\nVậy ánh xạ đẳng cự bảo toàn khoảng cách giữa hai điểm bất kì.",
        },
        {
          label: 'b',
          points: 1.25,
          statement:
            "Ngược lại, nếu mọi ánh xạ $f : E \\to E'$ giữa các không gian Euclid có tính chất bảo toàn khoảng cách giữa hai điểm bất kì tức là $d(f(M), f(N)) = d(M, N)$ thì $f$ là ánh xạ đẳng cự.",
          hint: "Chọn cố định gốc $O \\in E$, đặt $O' = f(O)$ và xét $\\varphi(\\overrightarrow{OM}) = \\overrightarrow{O'f(M)}$. Dùng đồng nhất thức phân cực để suy ra $\\varphi$ bảo toàn tích vô hướng, rồi khai triển $\\|\\varphi(\\alpha\\vec{u} + \\beta\\vec{v}) - \\alpha\\varphi(\\vec{u}) - \\beta\\varphi(\\vec{v})\\|^2 = 0$ để chứng minh $\\varphi$ tuyến tính.",
          solution:
            "*Ghi chú về câu chữ đề gốc:* Cụm từ *\"mọi ánh xạ $f : E \\to E'$...\"* trong đề gốc được hiểu theo nghĩa *\"một ánh xạ $f : E \\to E'$ bất kì có tính chất bảo toàn khoảng cách thì $f$ là ánh xạ đẳng cự\"*.\n\n**Bước 1. Dựng ánh xạ $\\varphi : \\overrightarrow{E} \\to \\overrightarrow{E'}$ và chứng minh bảo toàn chuẩn, hiệu vectơ.**\nChọn cố định một điểm gốc $O \\in E$ và đặt $O' = f(O) \\in E'$. Với mỗi vectơ $\\vec{u} \\in \\overrightarrow{E}$, tồn tại duy nhất điểm $M \\in E$ sao cho $\\overrightarrow{OM} = \\vec{u}$; ta định nghĩa:\n$$\n\\varphi(\\vec{u}) = \\varphi(\\overrightarrow{OM}) = \\overrightarrow{O'f(M)}.\n$$\nLấy hai vectơ bất kì $\\vec{u}, \\vec{v} \\in \\overrightarrow{E}$ và gọi $M, N \\in E$ là các điểm duy nhất thỏa mãn $\\overrightarrow{OM} = \\vec{u}$, $\\overrightarrow{ON} = \\vec{v}$, đặt $M' = f(M)$, $N' = f(N)$. Do $f$ bảo toàn khoảng cách:\n- $\\|\\varphi(\\vec{u})\\| = \\|\\overrightarrow{O'M'}\\| = d(O', M') = d(f(O), f(M)) = d(O, M) = \\|\\overrightarrow{OM}\\| = \\|\\vec{u}\\|$.\n- Tương tự $\\|\\varphi(\\vec{v})\\| = \\|\\vec{v}\\|$, và theo quy tắc Chasles $\\overrightarrow{MN} = \\vec{v} - \\vec{u}$, $\\overrightarrow{M'N'} = \\varphi(\\vec{v}) - \\varphi(\\vec{u})$:\n$$\n\\|\\varphi(\\vec{u}) - \\varphi(\\vec{v})\\| = \\|\\varphi(\\vec{v}) - \\varphi(\\vec{u})\\| = \\|\\overrightarrow{M'N'}\\| = d(M', N') = d(M, N) = \\|\\overrightarrow{MN}\\| = \\|\\vec{u} - \\vec{v}\\|.\n$$\n\n**Bước 2. Chứng minh $\\varphi$ bảo toàn tích vô hướng bằng đồng nhất thức phân cực.**\nVới mọi $\\vec{u}, \\vec{v} \\in \\overrightarrow{E}$, áp dụng đồng nhất thức phân cực $\\langle \\vec{x}, \\vec{y} \\rangle = \\frac{1}{2}\\bigl(\\|\\vec{x}\\|^2 + \\|\\vec{y}\\|^2 - \\|\\vec{x} - \\vec{y}\\|^2\\bigr)$, ta có:\n$$\n\\begin{aligned}\n\\langle \\varphi(\\vec{u}), \\varphi(\\vec{v}) \\rangle\n&= \\frac{1}{2}\\bigl(\\|\\varphi(\\vec{u})\\|^2 + \\|\\varphi(\\vec{v})\\|^2 - \\|\\varphi(\\vec{u}) - \\varphi(\\vec{v})\\|^2\\bigr) \\\\\n&= \\frac{1}{2}\\bigl(\\|\\vec{u}\\|^2 + \\|\\vec{v}\\|^2 - \\|\\vec{u} - \\vec{v}\\|^2\\bigr) = \\langle \\vec{u}, \\vec{v} \\rangle.\n\\end{aligned}\n$$\n\n**Bước 3. Chứng minh $\\varphi$ là ánh xạ tuyến tính.**\nVới mọi $\\vec{u}, \\vec{v} \\in \\overrightarrow{E}$ và mọi $\\alpha, \\beta \\in \\mathbb{R}$, đặt $\\vec{w} = \\varphi(\\alpha\\vec{u} + \\beta\\vec{v}) - \\alpha\\varphi(\\vec{u}) - \\beta\\varphi(\\vec{v})$. Khai triển $\\|\\vec{w}\\|^2 = \\langle \\vec{w}, \\vec{w} \\rangle$ và thay $\\langle \\varphi(\\vec{x}), \\varphi(\\vec{y}) \\rangle = \\langle \\vec{x}, \\vec{y} \\rangle$:\n$$\n\\begin{aligned}\n\\|\\vec{w}\\|^2\n&= \\|\\varphi(\\alpha\\vec{u} + \\beta\\vec{v})\\|^2 + \\alpha^2\\|\\varphi(\\vec{u})\\|^2 + \\beta^2\\|\\varphi(\\vec{v})\\|^2 \\\\\n&\\quad - 2\\alpha\\langle \\varphi(\\alpha\\vec{u} + \\beta\\vec{v}), \\varphi(\\vec{u}) \\rangle - 2\\beta\\langle \\varphi(\\alpha\\vec{u} + \\beta\\vec{v}), \\varphi(\\vec{v}) \\rangle + 2\\alpha\\beta\\langle \\varphi(\\vec{u}), \\varphi(\\vec{v}) \\rangle \\\\\n&= \\|\\alpha\\vec{u} + \\beta\\vec{v}\\|^2 + \\alpha^2\\|\\vec{u}\\|^2 + \\beta^2\\|\\vec{v}\\|^2 \\\\\n&\\quad - 2\\alpha\\langle \\alpha\\vec{u} + \\beta\\vec{v}, \\vec{u} \\rangle - 2\\beta\\langle \\alpha\\vec{u} + \\beta\\vec{v}, \\vec{v} \\rangle + 2\\alpha\\beta\\langle \\vec{u}, \\vec{v} \\rangle \\\\\n&= \\|(\\alpha\\vec{u} + \\beta\\vec{v}) - \\alpha\\vec{u} - \\beta\\vec{v}\\|^2 = 0.\n\\end{aligned}\n$$\nDo tích vô hướng xác định dương nên $\\vec{w} = \\vec{0}$, tức là $\\varphi(\\alpha\\vec{u} + \\beta\\vec{v}) = \\alpha\\varphi(\\vec{u}) + \\beta\\varphi(\\vec{v})$. Vậy $\\varphi$ là ánh xạ tuyến tính bảo toàn tích vô hướng.\n\n**Bước 4. Kết luận.**\nVới mọi $M, N \\in E$, ta có:\n$$\n\\overrightarrow{f(M)f(N)} = \\overrightarrow{O'f(N)} - \\overrightarrow{O'f(M)} = \\varphi(\\overrightarrow{ON}) - \\varphi(\\overrightarrow{OM}) = \\varphi(\\overrightarrow{ON} - \\overrightarrow{OM}) = \\varphi(\\overrightarrow{MN}).\n$$\nDo đó $f$ là ánh xạ affine có ánh xạ tuyến tính liên kết $\\vec{f} = \\varphi$ bảo toàn tích vô hướng, suy ra $f$ là ánh xạ đẳng cự.\n\n*(Chú thích: Nếu định nghĩa phép đẳng cự đòi hỏi tính song ánh thì cần bổ sung giả thiết $\\dim E = \\dim E' < \\infty$, khi đó đơn ánh tuyến tính $\\vec{f}$ tự động là đẳng cấu tuyến tính và $f$ là song ánh.)*",
        },
      ],
    },
    {
      id: 'hhave-2025-2026-hk1-dot-2026-b2',
      number: 2,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 2 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Xác định cơ sở trực giao của phương pháp tuyến: 0.5 điểm · Lập hệ tìm hình chiếu vuông góc $H$: 1.0 điểm · Tính đúng khoảng cách $d(M, (P)) = 2$: 0.5 điểm.',
      statement:
        'Trong không gian $\\mathbb{E}^4$ với mục tiêu trực chuẩn cho trước, cho phẳng $(P)$ có phương trình là\n$$\n\\begin{cases} x_1 + x_2 + x_3 - x_4 = -1 \\\\ 2x_1 + x_2 - 2x_3 + x_4 = -2. \\end{cases}\n$$\nHãy tìm khoảng cách từ điểm $M(2, -1, 3, 1)$ đến phẳng $(P)$.',
      hint: 'Đọc hai vectơ pháp tuyến $\\vec{n}_1 = (1, 1, 1, -1)$ và $\\vec{n}_2 = (2, 1, -2, 1)$ của $(P)$, kiểm tra tính trực giao rồi viết hình chiếu vuông góc $H = M - \\alpha\\vec{n}_1 - \\beta\\vec{n}_2 \\in (P)$.',
      solution:
        '**Cách 1 (Tìm hình chiếu vuông góc qua phẳng bù trực giao).**\nTrong mục tiêu trực chuẩn của $\\mathbb{E}^4$, hai vectơ pháp tuyến của phẳng $(P)$ là:\n$$\n\\vec{n}_1 = (1, 1, 1, -1), \\qquad \\vec{n}_2 = (2, 1, -2, 1).\n$$\nTa kiểm tra tích vô hướng và bình phương độ dài của hai vectơ này:\n$$\n\\langle \\vec{n}_1, \\vec{n}_2 \\rangle = 1 \\cdot 2 + 1 \\cdot 1 + 1 \\cdot (-2) + (-1) \\cdot 1 = 0,\n$$\n$$\n\\|\\vec{n}_1\\|^2 = 1^2 + 1^2 + 1^2 + (-1)^2 = 4, \\qquad \\|\\vec{n}_2\\|^2 = 2^2 + 1^2 + (-2)^2 + 1^2 = 10.\n$$\nVì $\\vec{n}_1 \\perp \\vec{n}_2$ và khác $\\vec{0}$ nên $\\{\\vec{n}_1, \\vec{n}_2\\}$ là một cơ sở trực giao của không gian vectơ bù trực giao $\\overrightarrow{P}^\\perp$.\n\nGọi $H$ là hình chiếu vuông góc của $M(2, -1, 3, 1)$ lên $(P)$. Khi đó $\\overrightarrow{HM} \\in \\overrightarrow{P}^\\perp$, nên tồn tại duy nhất $\\alpha, \\beta \\in \\mathbb{R}$ sao cho $\\overrightarrow{HM} = \\alpha\\vec{n}_1 + \\beta\\vec{n}_2$, tức là $H = M - \\alpha\\vec{n}_1 - \\beta\\vec{n}_2$:\n$$\n\\begin{cases} x_1 = 2 - \\alpha - 2\\beta \\\\ x_2 = -1 - \\alpha - \\beta \\\\ x_3 = 3 - \\alpha + 2\\beta \\\\ x_4 = 1 + \\alpha - \\beta. \\end{cases}\n$$\nThay tọa độ của $H$ vào hệ phương trình của $(P)$, ta thu được:\n$$\n\\begin{cases} (2 - \\alpha - 2\\beta) + (-1 - \\alpha - \\beta) + (3 - \\alpha + 2\\beta) - (1 + \\alpha - \\beta) = -1 \\\\ 2(2 - \\alpha - 2\\beta) + (-1 - \\alpha - \\beta) - 2(3 - \\alpha + 2\\beta) + (1 + \\alpha - \\beta) = -2 \\end{cases}\n$$\n$$\n\\iff \\begin{cases} 3 - 4\\alpha = -1 \\\\ -2 - 10\\beta = -2 \\end{cases} \\iff \\begin{cases} 4\\alpha = 4 \\\\ 10\\beta = 0 \\end{cases} \\iff \\begin{cases} \\alpha = 1 \\\\ \\beta = 0. \\end{cases}\n$$\nSuy ra hình chiếu vuông góc là $H(1, -2, 2, 2)$ và $\\overrightarrow{HM} = (1, 1, 1, -1)$. Vậy khoảng cách cần tìm là:\n$$\nd\\bigl(M, (P)\\bigr) = \\|\\overrightarrow{HM}\\| = \\sqrt{1^2 + 1^2 + 1^2 + (-1)^2} = \\sqrt{4} = 2.\n$$\n\n**Kiểm tra nhanh bằng tỉ số định thức Gram.**\nChọn $x_3 = x_4 = 0$ trong hệ của $(P)$ được điểm $P_0(-1, 0, 0, 0) \\in (P)$, khi đó $\\overrightarrow{P_0 M} = (3, -1, 3, 1)$. Giải hệ thuần nhất tương ứng cho cơ sở phương của $\\overrightarrow{P}$ gồm $\\vec{u}_1 = (3, -4, 1, 0)$ và $\\vec{u}_2 = (-2, 3, 0, 1)$. Ta tính:\n$$\n\\det G(\\vec{u}_1, \\vec{u}_2) = \\begin{vmatrix} 26 & -18 \\\\ -18 & 14 \\end{vmatrix} = 40, \\qquad \\det G(\\vec{u}_1, \\vec{u}_2, \\overrightarrow{P_0 M}) = \\begin{vmatrix} 26 & -18 & 16 \\\\ -18 & 14 & -8 \\\\ 16 & -8 & 20 \\end{vmatrix} = 160.\n$$\nDo đó $d\\bigl(M, (P)\\bigr) = \\sqrt{\\dfrac{\\det G(\\vec{u}_1, \\vec{u}_2, \\overrightarrow{P_0 M})}{\\det G(\\vec{u}_1, \\vec{u}_2)}} = \\sqrt{\\dfrac{160}{40}} = 2$.',
    },
    {
      id: 'hhave-2025-2026-hk1-dot-2026-b3',
      number: 3,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 3 (2.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric:
        'Ý a: 1.0 điểm (nêu cơ sở phương $\\{\\overrightarrow{A_0 A_i}\\}$ và viết đúng phương trình tham số tọa độ, có xét trường hợp $m = 0$) · Ý b: 1.0 điểm (nêu đúng định nghĩa $m$-đơn hình và chứng minh $(1 - t)P + tQ \\in S$ với mọi $t \\in [0, 1]$).',
      statement:
        'Trong không gian affine $n$ chiều $\\mathbb{A}^n$, cho $m + 1$ điểm độc lập $A_0, A_1, \\dots, A_m$ với $0 \\le m \\le n$. Giả sử với một mục tiêu cho trước các điểm $A_i$ có tọa độ là $A_i(a_{i1}, a_{i2}, \\dots, a_{in})$ với $i = 0, 1, \\dots, m$.',
      parts: [
        {
          label: 'a',
          points: 1.0,
          statement:
            'Viết phương trình tham số $m$-phẳng $\\mathbb{A}^m$ đi qua các điểm $A_i$ đó.',
          hint: 'Dùng điều kiện $M \\in \\mathbb{A}^m \\iff \\overrightarrow{A_0 M} = \\sum_{i=1}^m t_i \\overrightarrow{A_0 A_i}$ ($t_i \\in \\mathbb{R}$) và lưu ý trường hợp biên $m = 0$.',
          solution:
            '- **Trường hợp biên $m = 0$:** Hệ chỉ gồm một điểm $A_0$, nên $0$-phẳng là tập đơn điểm $\\mathbb{A}^0 = \\{A_0\\}$ có phương trình $x_k = a_{0k}$ với $k = 1, 2, \\dots, n$.\n- **Trường hợp $1 \\le m \\le n$:** Vì $m + 1$ điểm $A_0, A_1, \\dots, A_m$ độc lập affine nên $m$ vectơ $\\overrightarrow{A_0 A_1}, \\overrightarrow{A_0 A_2}, \\dots, \\overrightarrow{A_0 A_m}$ độc lập tuyến tính và tạo thành một cơ sở của không gian vectơ phương $\\overrightarrow{\\mathbb{A}^m}$.\n\nTrong mục tiêu đã cho, tọa độ của mỗi vectơ $\\overrightarrow{A_0 A_i}$ ($i = 1, \\dots, m$) là $(a_{i1} - a_{01}, a_{i2} - a_{02}, \\dots, a_{in} - a_{0n})$. Điểm $M(x_1, x_2, \\dots, x_n) \\in \\mathbb{A}^m$ khi và chỉ khi tồn tại các tham số $t_1, t_2, \\dots, t_m \\in \\mathbb{R}$ sao cho:\n$$\n\\overrightarrow{A_0 M} = \\sum_{i=1}^m t_i \\overrightarrow{A_0 A_i}.\n$$\nChuyển sang tọa độ, ta thu được phương trình tham số của $m$-phẳng $\\mathbb{A}^m$:\n$$\nx_k = a_{0k} + \\sum_{i=1}^m t_i (a_{ik} - a_{0k}) \\qquad (k = 1, 2, \\dots, n;\\; t_1, \\dots, t_m \\in \\mathbb{R}).\n$$\n\n*Dạng tọa độ tỉ cự tương đương:* Đặt $t_0 = 1 - \\sum_{i=1}^m t_i$, phương trình trên viết gọn lại (đúng cho cả trường hợp $m = 0$) thành:\n$$\nx_k = \\sum_{i=0}^m t_i a_{ik} \\qquad (k = 1, 2, \\dots, n), \\quad \\text{với } t_0, t_1, \\dots, t_m \\in \\mathbb{R} \\text{ và } \\sum_{i=0}^m t_i = 1.\n$$',
        },
        {
          label: 'b',
          points: 1.0,
          statement:
            'Chứng minh rằng $m$-đơn hình xác định từ $m + 1$ điểm độc lập như trên là một tập lồi.',
          hint: 'Viết $P = \\sum_{i=0}^m \\lambda_i A_i$, $Q = \\sum_{i=0}^m \\mu_i A_i \\in S$ rồi kiểm tra các hệ số tỉ cự của $R = (1 - t)P + tQ$ với $t \\in [0, 1]$.',
          solution:
            'Theo định nghĩa, $m$-đơn hình $S$ xác định bởi $m + 1$ điểm độc lập $A_0, A_1, \\dots, A_m$ là tập hợp:\n$$\nS = \\left\\{ \\sum_{i=0}^m \\lambda_i A_i \\;\\middle|\\; \\lambda_i \\ge 0 \\text{ với mọi } i = 0, 1, \\dots, m \\text{ và } \\sum_{i=0}^m \\lambda_i = 1 \\right\\}\n$$\n(tức là với gốc $O$ tùy ý, $M \\in S \\iff \\overrightarrow{OM} = \\sum_{i=0}^m \\lambda_i \\overrightarrow{OA_i}$ với $\\lambda_i \\ge 0$ và $\\sum_{i=0}^m \\lambda_i = 1$).\n\nLấy hai điểm bất kì $P, Q \\in S$. Khi đó tồn tại các số thực $\\lambda_0, \\dots, \\lambda_m \\ge 0$ và $\\mu_0, \\dots, \\mu_m \\ge 0$ thỏa mãn $\\sum_{i=0}^m \\lambda_i = 1$, $\\sum_{i=0}^m \\mu_i = 1$ sao cho:\n$$\nP = \\sum_{i=0}^m \\lambda_i A_i, \\qquad Q = \\sum_{i=0}^m \\mu_i A_i.\n$$\nLấy một điểm $R$ bất kì thuộc đoạn thẳng $PQ$, nghĩa là tồn tại $t \\in [0, 1]$ sao cho $R = (1 - t)P + tQ$. Thay biểu diễn của $P$ và $Q$ vào, ta có:\n$$\nR = (1 - t)\\sum_{i=0}^m \\lambda_i A_i + t\\sum_{i=0}^m \\mu_i A_i = \\sum_{i=0}^m \\gamma_i A_i,\n$$\nvới $\\gamma_i = (1 - t)\\lambda_i + t\\mu_i$ ($i = 0, 1, \\dots, m$). Ta kiểm tra:\n- Vì $t \\in [0, 1]$ nên $1 - t \\ge 0$, $t \\ge 0$, kết hợp $\\lambda_i \\ge 0$, $\\mu_i \\ge 0$ suy ra $\\gamma_i = (1 - t)\\lambda_i + t\\mu_i \\ge 0$ với mọi $i = 0, 1, \\dots, m$.\n- Tổng các hệ số là:\n$$\n\\sum_{i=0}^m \\gamma_i = (1 - t)\\sum_{i=0}^m \\lambda_i + t\\sum_{i=0}^m \\mu_i = (1 - t) \\cdot 1 + t \\cdot 1 = 1.\n$$\nSuy ra $R \\in S$ với mọi $t \\in [0, 1]$, tức là đoạn thẳng $PQ$ nằm hoàn toàn trong $S$. Vậy $m$-đơn hình $S$ là một tập lồi.',
        },
      ],
    },
    {
      id: 'hhave-2025-2026-hk1-dot-2026-b4',
      number: 4,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 4 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        "Chứng minh $\\{A, B, C\\}$ độc lập affine: 0.75 điểm · Chứng minh $\\{A', B', C'\\}$ độc lập affine: 0.75 điểm · Kết luận tồn tại duy nhất phép biến đổi affine theo Định lí cơ bản: 0.5 điểm.",
      statement:
        "Trong mặt phẳng affine $\\mathbb{A}^2$, đối với mục tiêu đã chọn, cho các điểm $A(1, 0)$, $B(0, 2)$, $C(-3, 0)$, $A'(2, 3)$, $B'(-1, 4)$ và $C'(-2, -1)$. Có tồn tại hay không phép biến đổi affine biến $A$ thành $A'$, biến $B$ thành $B'$, biến $C$ thành $C'$? Giải thích.",
      hint: "Áp dụng Định lí cơ bản về phép biến đổi affine trong $\\mathbb{A}^2$: cần và đủ là hai bộ ba điểm $\\{A, B, C\\}$ và $\\{A', B', C'\\}$ đều độc lập affine (tức là ba điểm không thẳng hàng).",
      solution:
        "**Bước 1. Kiểm tra tính độc lập affine của hệ điểm $\\{A, B, C\\}$.**\nTa tính các vectơ gốc $A$:\n$$\n\\overrightarrow{AB} = (0 - 1,\\; 2 - 0) = (-1, 2), \\qquad \\overrightarrow{AC} = (-3 - 1,\\; 0 - 0) = (-4, 0).\n$$\nXét định thức lập từ tọa độ hai vectơ trên:\n$$\n\\det(\\overrightarrow{AB}, \\overrightarrow{AC}) = \\begin{vmatrix} -1 & -4 \\\\ 2 & 0 \\end{vmatrix} = (-1) \\cdot 0 - (-4) \\cdot 2 = 8 \\ne 0.\n$$\nSuy ra $\\overrightarrow{AB}, \\overrightarrow{AC}$ độc lập tuyến tính, do đó hệ ba điểm $\\{A, B, C\\}$ độc lập affine (lập thành một mục tiêu affine của $\\mathbb{A}^2$).\n\n**Bước 2. Kiểm tra tính độc lập affine của hệ điểm $\\{A', B', C'\\}$.**\nTương tự, ta tính các vectơ gốc $A'$:\n$$\n\\overrightarrow{A'B'} = (-1 - 2,\\; 4 - 3) = (-3, 1), \\qquad \\overrightarrow{A'C'} = (-2 - 2,\\; -1 - 3) = (-4, -4).\n$$\nXét định thức:\n$$\n\\det(\\overrightarrow{A'B'}, \\overrightarrow{A'C'}) = \\begin{vmatrix} -3 & -4 \\\\ 1 & -4 \\end{vmatrix} = (-3)(-4) - (-4) \\cdot 1 = 16 \\ne 0.\n$$\nSuy ra $\\overrightarrow{A'B'}, \\overrightarrow{A'C'}$ độc lập tuyến tính, do đó hệ ba điểm $\\{A', B', C'\\}$ cũng độc lập affine (lập thành một mục tiêu affine của $\\mathbb{A}^2$).\n\n**Bước 3. Kết luận.**\nTheo Định lí cơ bản về ánh xạ affine (phép biến đổi affine), vì cả hai bộ ba điểm $\\{A, B, C\\}$ và $\\{A', B', C'\\}$ đều độc lập affine trong $\\mathbb{A}^2$, nên **tồn tại duy nhất** phép biến đổi affine $f : \\mathbb{A}^2 \\to \\mathbb{A}^2$ biến $A, B, C$ lần lượt thành $A', B', C'$.\n\n**Công thức tường minh (tham khảo kiểm chứng).**\nĐặt $x' = ax + by + c$, $y' = dx + ey + g$. Thay lần lượt $f(A) = A'$, $f(B) = B'$, $f(C) = C'$ ta được hệ:\n$$\n\\begin{cases} a + c = 2 \\\\ 2b + c = -1 \\\\ -3a + c = -2 \\end{cases} \\implies \\begin{cases} a = 1 \\\\ b = -1 \\\\ c = 1, \\end{cases} \\qquad \\begin{cases} d + g = 3 \\\\ 2e + g = 4 \\\\ -3d + g = -1 \\end{cases} \\implies \\begin{cases} d = 1 \\\\ e = 1 \\\\ g = 2. \\end{cases}\n$$\nVậy phép biến đổi affine duy nhất đó có biểu thức tọa độ:\n$$\n\\begin{cases} x' = x - y + 1 \\\\ y' = x + y + 2, \\end{cases}\n$$\nvới ma trận phần tuyến tính $T = \\begin{pmatrix} 1 & -1 \\\\ 1 & 1 \\end{pmatrix}$ thỏa mãn $\\det T = 2 \\ne 0$. Kiểm tra lại cả ba điểm:\n- $f(1, 0) = (1 - 0 + 1,\\; 1 + 0 + 2) = (2, 3) = A'$.\n- $f(0, 2) = (0 - 2 + 1,\\; 0 + 2 + 2) = (-1, 4) = B'$.\n- $f(-3, 0) = (-3 - 0 + 1,\\; -3 + 0 + 2) = (-2, -1) = C'$.",
    },
    {
      id: 'hhave-2025-2026-hk1-dot-2026-b5',
      number: 5,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 5 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Chuyển về điều kiện độc lập tuyến tính của $n$ vectơ $\\overrightarrow{B_0 B_i}$ và định thức cấp $n$ khác $0$: 0.75 điểm · Biến đổi sơ cấp hàng $R_i \\leftarrow R_i - R_0$ và khai triển cột cuối suy ra $\\Delta = (-1)^n D$: 1.0 điểm · Kết luận tương đương $\\Delta \\ne 0 \\iff D \\ne 0$: 0.25 điểm.',
      statement:
        'Trong $\\mathbb{A}^n$ với mục tiêu cho trước, cho $n + 1$ điểm $B_0, B_1, \\dots, B_n$ với $B_i(b_{i1}, b_{i2}, \\dots, b_{in})$ với $i = 0, 1, \\dots, n$. Chứng minh rằng hệ $n + 1$ điểm $B_0, B_1, \\dots, B_n$ độc lập khi và chỉ khi\n$$\n\\begin{vmatrix} b_{01} & \\dots & b_{0n} & 1 \\\\ b_{11} & \\dots & b_{1n} & 1 \\\\ \\vdots & \\ddots & \\vdots & \\vdots \\\\ b_{n1} & \\dots & b_{nn} & 1 \\end{vmatrix} \\ne 0.\n$$',
      hint: 'Đưa điều kiện $n + 1$ điểm độc lập affine về điều kiện định thức cấp $n$ của các vectơ $\\overrightarrow{B_0 B_1}, \\dots, \\overrightarrow{B_0 B_n}$ khác $0$, rồi dùng phép biến đổi hàng $R_i \\leftarrow R_i - R_0$ ($i = 1, \\dots, n$) và khai triển theo cột cuối.',
      solution:
        '**Bước 1. Quy về điều kiện định thức cấp $n$ của hệ vectơ $\\{\\overrightarrow{B_0 B_i}\\}$.**\nTheo định nghĩa, hệ $n + 1$ điểm $B_0, B_1, \\dots, B_n$ trong $\\mathbb{A}^n$ độc lập affine khi và chỉ khi hệ $n$ vectơ\n$$\n\\overrightarrow{B_0 B_1},\\; \\overrightarrow{B_0 B_2},\\; \\dots,\\; \\overrightarrow{B_0 B_n}\n$$\nđộc lập tuyến tính trong không gian vectơ $n$ chiều $\\overrightarrow{\\mathbb{A}^n}$.\n\nTrong mục tiêu đã cho, tọa độ của mỗi vectơ $\\overrightarrow{B_0 B_i}$ ($i = 1, 2, \\dots, n$) là:\n$$\n\\overrightarrow{B_0 B_i} = (b_{i1} - b_{01},\\; b_{i2} - b_{02},\\; \\dots,\\; b_{in} - b_{0n}).\n$$\nDo số vectơ bằng đúng số chiều $n$ của $\\overrightarrow{\\mathbb{A}^n}$, hệ $n$ vectơ trên độc lập tuyến tính khi và chỉ khi định thức cấp $n$ lập từ các tọa độ của chúng khác $0$:\n$$\nD = \\begin{vmatrix} b_{11} - b_{01} & \\dots & b_{1n} - b_{0n} \\\\ b_{21} - b_{01} & \\dots & b_{2n} - b_{0n} \\\\ \\vdots & \\ddots & \\vdots \\\\ b_{n1} - b_{01} & \\dots & b_{nn} - b_{0n} \\end{vmatrix} \\ne 0.\n$$\n\n**Bước 2. Biến đổi sơ cấp hàng trên định thức cấp $n + 1$.**\nĐặt\n$$\n\\Delta = \\begin{vmatrix} b_{01} & \\dots & b_{0n} & 1 \\\\ b_{11} & \\dots & b_{1n} & 1 \\\\ \\vdots & \\ddots & \\vdots & \\vdots \\\\ b_{n1} & \\dots & b_{nn} & 1 \\end{vmatrix}.\n$$\nKí hiệu các hàng của $\\Delta$ lần lượt là $R_0, R_1, \\dots, R_n$ (tương ứng vị trí hàng $1, 2, \\dots, n + 1$). Thực hiện liên tiếp $n$ phép biến đổi sơ cấp hàng $R_i \\leftarrow R_i - R_0$ với mọi $i = 1, 2, \\dots, n$. Vì phép cộng bội của một hàng vào hàng khác không làm thay đổi giá trị định thức, ta được:\n$$\n\\Delta = \\begin{vmatrix} b_{01} & \\dots & b_{0n} & 1 \\\\ b_{11} - b_{01} & \\dots & b_{1n} - b_{0n} & 0 \\\\ \\vdots & \\ddots & \\vdots & \\vdots \\\\ b_{n1} - b_{01} & \\dots & b_{nn} - b_{0n} & 0 \\end{vmatrix}.\n$$\n\n**Bước 3. Khai triển theo cột cuối và kết luận.**\nKhai triển định thức vừa thu được theo cột cuối cùng (cột thứ $n + 1$, chỉ có phần tử ở hàng $1$, cột $n + 1$ bằng $1$, các phần tử còn lại đều bằng $0$):\n$$\n\\Delta = 1 \\cdot (-1)^{1 + (n + 1)} \\begin{vmatrix} b_{11} - b_{01} & \\dots & b_{1n} - b_{0n} \\\\ \\vdots & \\ddots & \\vdots \\\\ b_{n1} - b_{01} & \\dots & b_{nn} - b_{0n} \\end{vmatrix} = (-1)^{n + 2} D = (-1)^n D.\n$$\nVì $(-1)^n \\in \\{-1, 1\\}$ luôn khác $0$, ta suy ra:\n$$\nB_0, B_1, \\dots, B_n \\text{ độc lập affine} \\iff D \\ne 0 \\iff \\Delta \\ne 0.\n$$\nĐiều phải chứng minh.',
    },
  ],
};

export const MATH1302_MOCK_EXAM_1: ExamPaper = {
  id: 'hhave-mock-01',
  year: 'Đề ôn tập tự biên soạn',
  semester: 'Đề ôn tập số 1',
  allowedMaterials: 'Được dùng máy tính cầm tay',
  durationMinutes: 90,
  questionPrefix: 'Bài',
  title: 'Đề ôn tập số 1 — Hình học Affine và Euclid',
  description:
    'Đề biên soạn mô phỏng cấu trúc cố định 3 bài (3.0đ – 4.0đ – 3.0đ): tìm tâm và tiếp diện siêu mặt bậc hai trong $A^3$, hình chiếu, đối xứng, khoảng cách trong $E^4$ và cặp phẳng song song trong $A^n$.',
  isMockExam: true,
  mockBannerLabel: 'ĐỀ BIÊN SOẠN ÔN TẬP (MÔ PHỎNG CẤU TRÚC ĐỀ CHÍNH THỨC)',
  sheetHeader: {
    leftLines: [
      'TÀI LIỆU ÔN TẬP NỘI BỘ',
      'HỌC PHẦN: HÌNH HỌC AFFINE VÀ EUCLID',
      'Đề biên soạn số 1',
      '(Gồm có 01 trang)',
    ],
    rightTitle: 'ĐỀ ÔN TẬP MÔ PHỎNG THI KẾT THÚC HỌC PHẦN',
    rightSubtitle: 'HÌNH HỌC AFFINE VÀ HÌNH HỌC EUCLID',
    metaRows: [
      'Cấu trúc mô phỏng: 3 bài (3.0đ – 4.0đ – 3.0đ)',
      'Năm học: 2025-2026 — Học kỳ: 1',
      'Thời gian làm bài gợi ý: 90 phút',
    ],
  },
  endMarker: '---HẾT---',
  sheetNotesHeading: 'Chú ý:',
  sheetNotes: MATH1302_SHEET_NOTES,
  problems: [
    {
      id: 'hhave-mock-01-b1',
      number: 1,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 1 (3.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric: 'Ý 1: 1.5 điểm · Ý 2: 1.5 điểm.',
      statement:
        'Trong $A^3$, cho siêu mặt bậc hai $(S): x^2 + 2y^2 - z^2 - 2xy + 4xz - 2x + 6y - 8z + 5 = 0$.',
      parts: [
        {
          label: '1',
          statement: 'Tìm tọa độ tâm của $(S)$.',
          solution:
            "Ta có các đa thức đạo hàm riêng chia đôi:\n$$\nF'_1 = x - y + 2z - 1, \\quad F'_2 = -x + 2y + 3, \\quad F'_3 = 2x - z - 4, \\quad F'_0 = -x + 3y - 4z + 5.\n$$\nGiải hệ $F'_1 = F'_2 = F'_3 = 0$, ta thu được tọa độ tâm của $(S)$:\n$$\nI\\left(\\frac{5}{3}, -\\frac{2}{3}, -\\frac{2}{3}\\right).\n$$",
        },
        {
          label: '2',
          statement: 'Viết phương trình siêu phẳng tiếp diện của $(S)$ tại $P(1, -1, 1) \\in (S)$.',
          solution:
            "Tại $P(1, -1, 1)$, ta tính được:\n$$\nF'_1(P) = 3, \\quad F'_2(P) = 0, \\quad F'_3(P) = -3, \\quad F'_0(P) = -3.\n$$\nSuy ra phương trình siêu phẳng tiếp diện là:\n$$\n3x - 3z - 3 = 0 \\iff x - z - 1 = 0.\n$$",
        },
      ],
    },
    {
      id: 'hhave-mock-01-b2',
      number: 2,
      points: 4.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 2 (4.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric: "Ý 1: 2.5 điểm (tìm đúng $M'$ 1.5đ, $M''$ 1.0đ) · Ý 2: 1.5 điểm.",
      statement:
        'Trong $E^4$ với mục tiêu trực chuẩn, cho $M(1, 2, -1, 3)$ và phẳng $\\alpha$:\n$$\n\\begin{cases} x_1 - x_2 + x_3 + x_4 - 2 = 0 \\\\ x_1 + x_2 - x_3 + x_4 - 4 = 0 \\end{cases}\n$$',
      parts: [
        {
          label: '1',
          statement: "Tìm hình chiếu vuông góc $M'$ và điểm đối xứng $M''$ của $M$ qua $\\alpha$.",
          solution:
            "Hai vectơ pháp tuyến là $\\vec{n}_1 = (1, -1, 1, 1)$ và $\\vec{n}_2 = (1, 1, -1, 1)$. Tham số hóa phẳng bù trực giao $\\beta$ qua $M$:\n$$\n\\begin{cases} x_1 = 1 + t + s \\\\ x_2 = 2 - t + s \\\\ x_3 = -1 + t - s \\\\ x_4 = 3 + t + s \\end{cases}\n$$\nThay vào $\\alpha$ được $4t - 1 = 0 \\implies t = \\frac{1}{4}$ và $4s + 3 = 0 \\implies s = -\\frac{3}{4}$.\n\nSuy ra:\n$$\nM'\\left(\\frac{1}{2}, 1, 0, \\frac{5}{2}\\right), \\quad M''(0, 0, 1, 2).\n$$",
        },
        {
          label: '2',
          statement: 'Tính khoảng cách $d(M, \\alpha)$.',
          solution:
            "Ta có $\\overrightarrow{MM'} = \\left(-\\frac{1}{2}, -1, 1, -\\frac{1}{2}\\right)$, suy ra:\n$$\nd(M, \\alpha) = |\\overrightarrow{MM'}| = \\frac{\\sqrt{10}}{2}.\n$$",
        },
      ],
    },
    {
      id: 'hhave-mock-01-b3',
      number: 3,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 3 (3.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric: 'Chứng minh tồn tại: 1.5 điểm · Chứng minh duy nhất: 1.5 điểm.',
      statement:
        "Trong $A^n$, cho hai phẳng $P, Q$ chéo nhau. Chứng minh tồn tại duy nhất cặp phẳng $(P', Q')$ sao cho $P \\subseteq P', Q \\subseteq Q'$, $\\dim P' = \\dim Q' = \\dim P + \\dim Q$ và $P' \\parallel Q'$.",
      solution:
        "Vì $P, Q$ chéo nhau nên $P \\cap Q = \\emptyset$ và $\\vec{P} \\cap \\vec{Q} = \\{\\vec{0}\\}$. Chọn $P'$ qua $A \\in P$ và $Q'$ qua $B \\in Q$ cùng có phương:\n$$\n\\vec{W} = \\vec{P} \\oplus \\vec{Q}.\n$$\nKhi đó $\\dim P' = \\dim Q' = \\dim P + \\dim Q$, $P' \\cap Q' = \\emptyset$ nên $P' \\parallel Q'$.\n\nTính duy nhất suy trực tiếp từ việc mọi phẳng chứa $P$ và song song với phẳng chứa $Q$ có số chiều $\\dim P + \\dim Q$ đều buộc phải nhận $\\vec{P} \\oplus \\vec{Q}$ làm phương.",
    },
  ],
};

export const MATH1302_MOCK_EXAM_2: ExamPaper = {
  id: 'hhave-mock-02',
  year: 'Đề ôn tập tự biên soạn',
  semester: 'Đề ôn tập số 2',
  allowedMaterials: 'Được dùng máy tính cầm tay',
  durationMinutes: 90,
  questionPrefix: 'Bài',
  title: 'Đề ôn tập số 2 — Hình học Affine và Euclid',
  description:
    'Đề biên soạn mở rộng theo ma trận 3 bài (3.0đ – 4.0đ – 3.0đ): kính liên hợp siêu mặt bậc hai trong $A^3$, hình chiếu vuông góc và khoảng cách trong $E^4$, và tính chéo nhau từ hai phẳng chéo nhau hoàn toàn trong $A^n$.',
  isMockExam: true,
  mockBannerLabel: 'ĐỀ BIÊN SOẠN ÔN TẬP (MÔ PHỎNG CẤU TRÚC ĐỀ CHÍNH THỨC)',
  sheetHeader: {
    leftLines: [
      'TÀI LIỆU ÔN TẬP NỘI BỘ',
      'HỌC PHẦN: HÌNH HỌC AFFINE VÀ EUCLID',
      'Đề biên soạn số 2',
      '(Gồm có 01 trang)',
    ],
    rightTitle: 'ĐỀ ÔN TẬP MÔ PHỎNG THI KẾT THÚC HỌC PHẦN',
    rightSubtitle: 'HÌNH HỌC AFFINE VÀ HÌNH HỌC EUCLID',
    metaRows: [
      'Cấu trúc mô phỏng: 3 bài (3.0đ – 4.0đ – 3.0đ)',
      'Năm học: 2025-2026 — Học kỳ: 1',
      'Thời gian làm bài gợi ý: 90 phút',
    ],
  },
  endMarker: '---HẾT---',
  sheetNotesHeading: 'Chú ý:',
  sheetNotes: MATH1302_SHEET_NOTES,
  problems: [
    {
      id: 'hhave-mock-02-b1',
      number: 1,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 1 (3.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Tính đúng các đạo hàm riêng chia đôi: 1.5 điểm · Viết đúng phương trình siêu phẳng kính: 1.5 điểm.',
      statement:
        'Trong không gian afin $A^3$, cho siêu mặt bậc hai $(S)$ có phương trình đối với mục tiêu cho trước là\n$$\n2x^2 + y^2 - z^2 + 2xy - 2xz + 4yz - 4x + 2y + 6z - 5 = 0.\n$$\nViết phương trình siêu phẳng kính liên hợp với phương $\\vec{c} = (1, -1, 2)$.',
      solution:
        "Đặt $F(x, y, z)$ là vế trái phương trình. Các đa thức đạo hàm riêng chia đôi lần lượt là:\n$$\nF'_1 = 2x + y - z - 2, \\quad F'_2 = x + y + 2z + 1, \\quad F'_3 = -x + 2y - z + 3.\n$$\nKiểm tra với $\\vec{c} = (1, -1, 2)$, ta có phương trình siêu phẳng kính liên hợp:\n$$\n1 \\cdot F'_1 - 1 \\cdot F'_2 + 2 \\cdot F'_3 = 0 \\iff (2x + y - z - 2) - (x + y + 2z + 1) + 2(-x + 2y - z + 3) = 0\n$$\n$$\n\\iff -x + 4y - 5z + 3 = 0 \\iff x - 4y + 5z - 3 = 0.\n$$",
    },
    {
      id: 'hhave-mock-02-b2',
      number: 2,
      points: 4.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 2 (4.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric: 'Ý 1: 2.5 điểm · Ý 2: 1.5 điểm.',
      statement:
        'Trong không gian Euclid $E^4$ với mục tiêu trực chuẩn cho trước, cho điểm $M(1, 0, 2, -1)$ và phẳng $\\alpha$ có phương trình tổng quát là:\n$$\n\\begin{cases} x_1 + x_2 - x_3 + x_4 - 2 = 0 \\\\ x_1 - x_2 + x_3 + x_4 + 2 = 0 \\end{cases}\n$$',
      parts: [
        {
          label: '1',
          statement: "Tìm tọa độ hình chiếu vuông góc $M'$ của $M$ trên $\\alpha$.",
          solution:
            "Hai vectơ pháp tuyến $\\vec{n}_1 = (1, 1, -1, 1)$ và $\\vec{n}_2 = (1, -1, 1, 1)$ lập thành cơ sở của $\\vec{\\alpha}^\\perp$. Phẳng bù trực giao $\\beta$ đi qua $M(1, 0, 2, -1)$ có phương trình tham số:\n$$\n\\begin{cases} x_1 = 1 + t + s \\\\ x_2 = t - s \\\\ x_3 = 2 - t + s \\\\ x_4 = -1 + t + s \\end{cases} \\quad (t, s \\in \\mathbb{R}).\n$$\nThay vào hệ phương trình của $\\alpha$, ta thu được:\n$$\n\\begin{cases} 4t - 4 = 0 \\\\ 4s + 4 = 0 \\end{cases} \\iff \\begin{cases} t = 1 \\\\ s = -1 \\end{cases} \\implies M'(1, 2, 0, -1).\n$$",
        },
        {
          label: '2',
          statement: 'Tính khoảng cách từ $M$ đến phẳng $\\alpha$.',
          solution:
            "Ta có $\\overrightarrow{MM'} = (0, 2, -2, 0)$. Khoảng cách từ $M$ đến phẳng $\\alpha$ là:\n$$\nd(M, \\alpha) = |\\overrightarrow{MM'}| = \\sqrt{0^2 + 2^2 + (-2)^2 + 0^2} = 2\\sqrt{2}.\n$$",
        },
      ],
    },
    {
      id: 'hhave-mock-02-b3',
      number: 3,
      points: 3.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 3 (3.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Thiết lập vectơ và điều kiện chéo nhau hoàn toàn: 1.5 điểm · Chứng minh độc lập tuyến tính suy ra hai đường thẳng chéo nhau: 1.5 điểm.',
      statement:
        'Trong không gian afin $A^n$, cho hai cái phẳng $P$ và $Q$ chéo nhau hoàn toàn, mỗi phẳng có số chiều lớn hơn hoặc bằng $1$. Trên $P$ lấy hai điểm phân biệt $A_1, A_2$, trên $Q$ lấy hai điểm phân biệt $B_1, B_2$. Chứng minh rằng hai đường thẳng $A_1 B_1$ và $A_2 B_2$ chéo nhau.',
      solution:
        'Đặt $\\vec{u} = \\overrightarrow{A_1 A_2} \\in \\vec{P} \\setminus \\{\\vec{0}\\}$, $\\vec{v} = \\overrightarrow{B_1 B_2} \\in \\vec{Q} \\setminus \\{\\vec{0}\\}$ và $\\vec{w} = \\overrightarrow{A_1 B_1}$. Khi đó $\\overrightarrow{A_2 B_2} = -\\vec{u} + \\vec{w} + \\vec{v}$.\n\nVì $P$ và $Q$ chéo nhau hoàn toàn nên $\\vec{P} \\cap \\vec{Q} = \\{\\vec{0}\\}$ và $\\vec{w} = \\overrightarrow{A_1 B_1} \\notin \\vec{P} + \\vec{Q}$.\n\nXét tổ hợp tuyến tính $\\lambda \\overrightarrow{A_1 B_1} + \\mu \\overrightarrow{A_2 B_2} + \\nu \\overrightarrow{A_1 A_2} = \\vec{0}$, ta viết lại:\n$$\n(\\lambda + \\mu)\\vec{w} = -(\\nu - \\mu)\\vec{u} - \\mu\\vec{v} \\in \\vec{P} + \\vec{Q}.\n$$\nDo $\\vec{w} \\notin \\vec{P} + \\vec{Q}$ nên $\\lambda + \\mu = 0$. Khi đó $(\\nu - \\mu)\\vec{u} = -\\mu\\vec{v} \\in \\vec{P} \\cap \\vec{Q} = \\{\\vec{0}\\}$. Vì $\\vec{u} \\neq \\vec{0}$ và $\\vec{v} \\neq \\vec{0}$, suy ra $\\mu = 0$, kéo theo $\\lambda = 0$ và $\\nu = 0$.\n\nVậy hệ vectơ $\\{\\overrightarrow{A_1 B_1}, \\overrightarrow{A_2 B_2}, \\overrightarrow{A_1 A_2}\\}$ độc lập tuyến tính, nghĩa là bốn điểm $A_1, A_2, B_1, B_2$ độc lập afin. Do đó hai đường thẳng $A_1 B_1$ và $A_2 B_2$ chéo nhau.',
    },
  ],
};

export const MATH1302_SAMPLE_EXAM_PAPER: ExamPaper = {
  id: 'hhave-de-minh-hoa',
  year: 'Đề minh họa học phần',
  semester: 'Đề minh họa',
  allowedMaterials: 'Không sử dụng tài liệu',
  durationMinutes: 90,
  questionPrefix: 'Bài',
  title: 'Đề minh họa — Hình học Affine và Euclid',
  description:
    'Đề minh họa kết thúc học phần Hình học Affine và Euclid gồm 5 bài tự luận (2.0 điểm/bài, tổng 10.0 điểm): hình chiếu vuông góc trong $E^5$, phương tiệm cận đường bậc hai trong $A^2$, rút gọn chính tắc siêu mặt bậc hai trong $E^3$, công thức số chiều phẳng tổng trong $A^n$ và phân loại afin 9 đường bậc hai trong $A^2$.',
  isMockExam: true,
  mockBannerLabel: 'ĐỀ MINH HỌA HỌC PHẦN — HÌNH HỌC AFFINE VÀ EUCLID (5 BÀI · 10.0 ĐIỂM)',
  sheetHeader: {
    leftLines: ['TÀI LIỆU ÔN TẬP HỌC PHẦN', 'HÌNH HỌC AFFINE VÀ EUCLID', 'Đề minh họa'],
    rightTitle: 'ĐỀ MINH HỌA THI KẾT THÚC HỌC PHẦN',
    rightSubtitle: 'HÌNH HỌC AFFINE VÀ EUCLID',
    metaRows: [
      'Cấu trúc: 5 bài tự luận (2.0 điểm/bài — Tổng 10.0 điểm)',
      'Thời gian làm bài gợi ý: 90 phút',
    ],
  },
  endMarker: '--- HẾT ---',
  sheetNotesHeading: 'Lưu ý:',
  sheetNotes: MATH1302_HK1_2026_SHEET_NOTES,
  problems: [
    {
      id: 'hhave-de-minh-hoa-b1',
      number: 1,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 1 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Rút gọn hệ và xác định cơ sở của $\\vec{\\alpha}^\\perp$: 0.5 điểm · Lập và giải đúng hệ tìm tham số $u, v$: 1.0 điểm · Kết luận đúng tọa độ hình chiếu vuông góc $H$: 0.5 điểm.',
      statement:
        'Trong không gian Euclid $E^5$, tìm tọa độ hình chiếu vuông góc của điểm $M(5; 4; 3; 2; 1)$ trên cái phẳng $\\alpha$ được cho bởi phương trình tổng quát sau:\n$$\n\\begin{cases} 5x_1 + 6x_2 - 2x_3 + 7x_4 + 4x_5 - 3 = 0, \\\\ 2x_1 + 3x_2 - x_3 + 4x_4 + 2x_5 - 6 = 0. \\end{cases}\n$$',
      hint: 'Rút gọn hệ phương trình của $\\alpha$ bằng phép lấy $(1) - 2 \\cdot (2)$ để được vectơ pháp tuyến gọn $\\vec{m}_1 = (1, 0, 0, -1, 0)$, rồi viết hình chiếu vuông góc $H = M - u\\vec{m}_1 - v\\vec{m}_2 \\in \\alpha$.',
      solution:
        '**Bước 1. Rút gọn hệ phương trình của phẳng $\\alpha$ và xác định cơ sở của $\\vec{\\alpha}^\\perp$.**\nLấy phương trình thứ nhất trừ đi $2$ lần phương trình thứ hai, ta đưa hệ phương trình của $\\alpha$ về dạng tương đương gọn hơn:\n$$\n\\begin{cases} x_1 - x_4 + 9 = 0, \\\\ 2x_1 + 3x_2 - x_3 + 4x_4 + 2x_5 - 6 = 0. \\end{cases}\n$$\nTrong mục tiêu trực chuẩn của $E^5$, không gian vectơ bù trực giao $\\vec{\\alpha}^\\perp$ có cơ sở gồm hai vectơ pháp tuyến:\n$$\n\\vec{m}_1 = (1, 0, 0, -1, 0), \\qquad \\vec{m}_2 = (2, 3, -1, 4, 2).\n$$\nTa tính các tích vô hướng giữa chúng:\n$$\n\\langle \\vec{m}_1, \\vec{m}_1 \\rangle = 1^2 + (-1)^2 = 2, \\qquad \\langle \\vec{m}_1, \\vec{m}_2 \\rangle = 1 \\cdot 2 + (-1) \\cdot 4 = -2,\n$$\n$$\n\\langle \\vec{m}_2, \\vec{m}_2 \\rangle = 2^2 + 3^2 + (-1)^2 + 4^2 + 2^2 = 34.\n$$\nĐịnh thức Gram của $\\{\\vec{m}_1, \\vec{m}_2\\}$ là $\\det G = 2 \\cdot 34 - (-2)^2 = 64 \\ne 0$, khẳng định hai vectơ độc lập tuyến tính.\n\n**Bước 2. Thiết lập điều kiện hình chiếu vuông góc $H$.**\nGọi $H$ là hình chiếu vuông góc của $M(5; 4; 3; 2; 1)$ trên $\\alpha$. Khi đó $H \\in \\alpha$ và $\\overrightarrow{HM} \\in \\vec{\\alpha}^\\perp$, nên tồn tại duy nhất $u, v \\in \\mathbb{R}$ sao cho $\\overrightarrow{HM} = u\\vec{m}_1 + v\\vec{m}_2$, tức là $H = M - u\\vec{m}_1 - v\\vec{m}_2$:\n$$\n\\begin{cases} x_1 = 5 - u - 2v \\\\ x_2 = 4 - 3v \\\\ x_3 = 3 + v \\\\ x_4 = 2 + u - 4v \\\\ x_5 = 1 - 2v. \\end{cases}\n$$\nGiá trị hai vế trái của hệ rút gọn tại điểm $M(5; 4; 3; 2; 1)$ lần lượt là:\n- $5 - 2 + 9 = 12$.\n- $2(5) + 3(4) - 3 + 4(2) + 2(1) - 6 = 23$.\n\nThay tọa độ của $H$ vào hệ rút gọn của $\\alpha$, ta thu được hệ phương trình theo $u, v$:\n$$\n\\begin{cases} 12 - \\langle \\vec{m}_1, \\vec{m}_1 \\rangle u - \\langle \\vec{m}_1, \\vec{m}_2 \\rangle v = 0 \\\\ 23 - \\langle \\vec{m}_2, \\vec{m}_1 \\rangle u - \\langle \\vec{m}_2, \\vec{m}_2 \\rangle v = 0 \\end{cases} \\iff \\begin{cases} 2u - 2v = 12 \\\\ -2u + 34v = 23. \\end{cases}\n$$\nCộng hai phương trình vế theo vế được $32v = 35 \\implies v = \\dfrac{35}{32}$, suy ra $u = v + 6 = \\dfrac{35}{32} + 6 = \\dfrac{227}{32}$.\n\n**Bước 3. Tính tọa độ hình chiếu vuông góc $H$.**\nThay $u = \\dfrac{227}{32}$ và $v = \\dfrac{35}{32}$ vào công thức tọa độ của $H$:\n$$\n\\begin{aligned}\nx_1 &= 5 - \\frac{227}{32} - 2 \\cdot \\frac{35}{32} = \\frac{160 - 227 - 70}{32} = -\\frac{137}{32}, \\\\\nx_2 &= 4 - 3 \\cdot \\frac{35}{32} = \\frac{128 - 105}{32} = \\frac{23}{32}, \\\\\nx_3 &= 3 + \\frac{35}{32} = \\frac{131}{32}, \\\\\nx_4 &= 2 + \\frac{227}{32} - 4 \\cdot \\frac{35}{32} = \\frac{64 + 227 - 140}{32} = \\frac{151}{32}, \\\\\nx_5 &= 1 - 2 \\cdot \\frac{35}{32} = -\\frac{38}{32} = -\\frac{19}{16}.\n\\end{aligned}\n$$\nVậy hình chiếu vuông góc cần tìm là:\n$$\nH\\left(-\\frac{137}{32};\\; \\frac{23}{32};\\; \\frac{131}{32};\\; \\frac{151}{32};\\; -\\frac{19}{16}\\right).\n$$',
    },
    {
      id: 'hhave-de-minh-hoa-b2',
      number: 2,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 2 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Xác định đúng dạng toàn phương bậc hai $\\varphi(u_1, u_2)$ và điều kiện phương tiệm cận: 0.75 điểm · Phân tích nhân tử và giải đúng hai phương tiệm cận: 1.25 điểm.',
      statement:
        'Trong $A^2$ hãy tìm phương tiệm cận của đường bậc hai $(S)$ có phương trình đối với một mục tiêu afin cho trước là:\n$$\n3x^2 - 2xy - y^2 + 2x - 4y + 1 = 0.\n$$',
      hint: 'Vectơ $\\vec{u} = (u_1, u_2) \\ne (0, 0)$ xác định một phương tiệm cận của $(S)$ khi và chỉ khi $\\varphi(u_1, u_2) = 0$, với $\\varphi$ là phần dạng toàn phương bậc hai của phương trình $(S)$.',
      solution:
        'Phần dạng toàn phương bậc hai của đường bậc hai $(S)$ trong mục tiêu afin đã cho là:\n$$\n\\varphi(u_1, u_2) = 3u_1^2 - 2u_1 u_2 - u_2^2.\n$$\nTheo định nghĩa, một vectơ khác không $\\vec{u} = (u_1, u_2) \\ne (0, 0)$ xác định một phương tiệm cận của $(S)$ khi và chỉ khi $\\varphi(u_1, u_2) = 0$. Ta phân tích thành nhân tử:\n$$\n\\varphi(u_1, u_2) = 3u_1^2 - 2u_1 u_2 - u_2^2 = (u_1 - u_2)(3u_1 + u_2) = 0\n$$\n$$\n\\iff u_2 = u_1 \\quad \\text{hoặc} \\quad u_2 = -3u_1.\n$$\n- Với $u_2 = u_1$ (chọn $u_1 = 1$), ta được vectơ chỉ phương $\\vec{u} = (1, 1)$.\n- Với $u_2 = -3u_1$ (chọn $u_1 = 1$), ta được vectơ chỉ phương $\\vec{v} = (1, -3)$.\n\n**Kết luận:** Đường bậc hai $(S)$ có đúng hai phương tiệm cận phân biệt, lần lượt sinh bởi các vectơ $\\vec{u} = (1, 1)$ và $\\vec{v} = (1, -3)$, tức là hai không gian vectơ con một chiều $\\operatorname{Span}\\{(1, 1)\\}$ và $\\operatorname{Span}\\{(1, -3)\\}$.',
    },
    {
      id: 'hhave-de-minh-hoa-b3',
      number: 3,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 3 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        "Tìm đúng trị riêng và cơ sở trực chuẩn mới $\\{\\vec{e}_1', \\vec{e}_2', \\vec{e}_3'\\}$: 1.0 điểm · Đổi tọa độ trực giao, tịnh tiến tìm gốc $O'$: 0.5 điểm · Viết đúng phương trình chính tắc và nêu dạng mặt: 0.5 điểm.",
      statement:
        'Trong $E^3$ với mục tiêu trực chuẩn $\\{O; \\vec{e}_1, \\vec{e}_2, \\vec{e}_3\\}$, cho siêu mặt bậc hai $(S)$ có phương trình:\n$$\nx_1^2 + x_2^2 + 4x_3^2 + 2x_1 x_2 + 4x_1 x_3 + 4x_2 x_3 - 6x_3 + 1 = 0.\n$$\nHãy tìm mục tiêu trực chuẩn sao cho $(S)$ có dạng chính tắc và viết phương trình chính tắc đó.',
      hint: "Lập ma trận đối xứng $A$ của dạng toàn phương (hạng $1$), tìm trị riêng $\\lambda_1 = 6$, $\\lambda_2 = \\lambda_3 = 0$, dựng cơ sở trực chuẩn thuận $\\{\\vec{e}_1', \\vec{e}_2', \\vec{e}_3'\\}$ sao cho $\\vec{e}_2'$ khử hệ số tuyến tính theo biến thứ ba, rồi tịnh tiến gốc về $O'$.",
      solution:
        "**Bước 1. Tìm trị riêng và dựng cơ sở trực chuẩn mới.**\nMa trận đối xứng của dạng toàn phương bậc hai là:\n$$\nA = \\begin{pmatrix} 1 & 1 & 2 \\\\ 1 & 1 & 2 \\\\ 2 & 2 & 4 \\end{pmatrix}\n$$\n(dễ thấy $\\operatorname{rank} A = 1$ và $\\operatorname{tr} A = 6$). Phương trình đặc trưng của $A$ là:\n$$\n\\det(A - \\lambda I) = -\\lambda^2(\\lambda - 6) = 0 \\implies \\lambda_1 = 6 \\text{ (bội } 1\\text{)}, \\quad \\lambda_2 = \\lambda_3 = 0 \\text{ (bội } 2\\text{)}.\n$$\n- **Ứng với $\\lambda_1 = 6$:** Giải $(A - 6I)\\vec{v} = \\vec{0}$ thu được vectơ riêng $(1, 1, 2)$. Chuẩn hóa ta được:\n$$\n\\vec{e}_1' = \\left(\\frac{1}{\\sqrt{6}},\\; \\frac{1}{\\sqrt{6}},\\; \\frac{2}{\\sqrt{6}}\\right).\n$$\n- **Ứng với $\\lambda_2 = \\lambda_3 = 0$:** Không gian riêng là mặt phẳng $\\ker A : x_1 + x_2 + 2x_3 = 0$. Để khử ngay biến $y_3$ khỏi phần tuyến tính $-6x_3$, ta chọn $\\vec{e}_2' \\in \\ker A$ cùng phương với hình chiếu vuông góc của vectơ $(0, 0, 1)$ lên $\\ker A$:\n$$\n(0, 0, 1) - \\frac{2}{6}(1, 1, 2) = \\left(-\\frac{1}{3},\\; -\\frac{1}{3},\\; \\frac{1}{3}\\right) \\implies \\vec{e}_2' = \\left(-\\frac{1}{\\sqrt{3}},\\; -\\frac{1}{\\sqrt{3}},\\; \\frac{1}{\\sqrt{3}}\\right).\n$$\nChọn $\\vec{e}_3' = \\vec{e}_1' \\times \\vec{e}_2'$ (vuông góc với cả $\\vec{e}_1', \\vec{e}_2'$ và đảm bảo $\\det P = +1$):\n$$\n\\vec{e}_3' = \\left(\\frac{1}{\\sqrt{2}},\\; -\\frac{1}{\\sqrt{2}},\\; 0\\right).\n$$\n\n**Bước 2. Phép đổi tọa độ trực giao $X = P Y$.**\nVới ma trận trực giao $P = \\begin{pmatrix} \\frac{1}{\\sqrt{6}} & -\\frac{1}{\\sqrt{3}} & \\frac{1}{\\sqrt{2}} \\\\ \\frac{1}{\\sqrt{6}} & -\\frac{1}{\\sqrt{3}} & -\\frac{1}{\\sqrt{2}} \\\\ \\frac{2}{\\sqrt{6}} & \\frac{1}{\\sqrt{3}} & 0 \\end{pmatrix}$ ($\\det P = +1$), ta có:\n$$\nx_3 = \\frac{2}{\\sqrt{6}}\\,y_1 + \\frac{1}{\\sqrt{3}}\\,y_2.\n$$\nThay vào phương trình của $(S)$ (phần bậc hai trở thành $\\lambda_1 y_1^2 = 6y_1^2$ và $-6x_3 = -2\\sqrt{6}\\,y_1 - 2\\sqrt{3}\\,y_2$):\n$$\n6y_1^2 - 2\\sqrt{6}\\,y_1 - 2\\sqrt{3}\\,y_2 + 1 = 0 \\iff 6\\left(y_1 - \\frac{1}{\\sqrt{6}}\\right)^2 - 2\\sqrt{3}\\,y_2 = 0.\n$$\n\n**Bước 3. Phép tịnh tiến gốc tọa độ và kết luận.**\nThực hiện phép tịnh tiến hệ trục:\n$$\n\\begin{cases} X_1 = y_1 - \\dfrac{1}{\\sqrt{6}} \\\\ X_2 = y_2 \\\\ X_3 = y_3. \\end{cases}\n$$\nGốc tọa độ mới $O'$ ứng với $(y_1, y_2, y_3) = \\left(\\dfrac{1}{\\sqrt{6}}, 0, 0\\right)$ có tọa độ trong mục tiêu ban đầu là:\n$$\nO' = O + \\frac{1}{\\sqrt{6}}\\vec{e}_1' = \\left(\\frac{1}{6};\\; \\frac{1}{6};\\; \\frac{1}{3}\\right).\n$$\n**Kết luận:** Trong mục tiêu trực chuẩn $\\{O'; \\vec{e}_1', \\vec{e}_2', \\vec{e}_3'\\}$ với\n$$\nO'\\left(\\frac{1}{6};\\; \\frac{1}{6};\\; \\frac{1}{3}\\right), \\quad \\vec{e}_1' = \\left(\\frac{1}{\\sqrt{6}}, \\frac{1}{\\sqrt{6}}, \\frac{2}{\\sqrt{6}}\\right), \\quad \\vec{e}_2' = \\left(-\\frac{1}{\\sqrt{3}}, -\\frac{1}{\\sqrt{3}}, \\frac{1}{\\sqrt{3}}\\right), \\quad \\vec{e}_3' = \\left(\\frac{1}{\\sqrt{2}}, -\\frac{1}{\\sqrt{2}}, 0\\right),\n$$\nsiêu mặt bậc hai $(S)$ có phương trình chính tắc:\n$$\nX_1^2 = \\frac{\\sqrt{3}}{3}\\,X_2\n$$\n(đây là **mặt trụ parabol** với tham số $p = \\dfrac{\\sqrt{3}}{6}$).",
    },
    {
      id: 'hhave-de-minh-hoa-b4',
      number: 4,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 4 (2.0 điểm).',
      inlineSheetHeading: true,
      partDelimiter: ')',
      solutionRubric:
        'Ý a: 0.75 điểm (chứng minh $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta}$, $\\overrightarrow{\\alpha \\cap \\beta} = \\vec{\\alpha} \\cap \\vec{\\beta}$ và áp dụng Grassmann) · Ý b: 1.25 điểm (chứng minh $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta} + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$ và phản chứng $\\overrightarrow{AB} \\notin \\vec{\\alpha} + \\vec{\\beta}$).',
      statement:
        'Trong không gian afin $A^n$, cho hai cái phẳng $\\alpha$ và $\\beta$ lần lượt có phương là $\\vec{\\alpha}$ và $\\vec{\\beta}$. Chứng minh rằng:',
      parts: [
        {
          label: 'a',
          points: 0.75,
          statement:
            'Nếu $\\alpha$ và $\\beta$ cắt nhau thì $\\dim(\\alpha + \\beta) = \\dim \\alpha + \\dim \\beta - \\dim(\\alpha \\cap \\beta)$.',
          hint: 'Chọn một điểm chung $O \\in \\alpha \\cap \\beta$, xác định phương của $\\alpha \\cap \\beta$ và $\\alpha + \\beta$ rồi áp dụng công thức Grassmann cho hai không gian vectơ con $\\vec{\\alpha}, \\vec{\\beta}$.',
          solution:
            'Vì $\\alpha$ và $\\beta$ cắt nhau nên $\\alpha \\cap \\beta \\ne \\emptyset$. Chọn cố định một điểm chung $O \\in \\alpha \\cap \\beta$.\n\n- **Xác định phương của $\\alpha \\cap \\beta$:** Với mọi điểm $M \\in A^n$, ta có:\n$$\nM \\in \\alpha \\cap \\beta \\iff (M \\in \\alpha \\text{ và } M \\in \\beta) \\iff (\\overrightarrow{OM} \\in \\vec{\\alpha} \\text{ và } \\overrightarrow{OM} \\in \\vec{\\beta}) \\iff \\overrightarrow{OM} \\in \\vec{\\alpha} \\cap \\vec{\\beta}.\n$$\nDo đó $\\alpha \\cap \\beta$ là phẳng đi qua $O$ có phương $\\overrightarrow{\\alpha \\cap \\beta} = \\vec{\\alpha} \\cap \\vec{\\beta}$, suy ra $\\dim(\\alpha \\cap \\beta) = \\dim(\\vec{\\alpha} \\cap \\vec{\\beta})$.\n\n- **Xác định phương của phẳng tổng $\\alpha + \\beta$:** Xét phẳng $\\gamma$ đi qua $O$ có phương $\\vec{\\alpha} + \\vec{\\beta}$. Vì $O \\in \\alpha \\cap \\beta$ và $\\vec{\\alpha}, \\vec{\\beta} \\subseteq \\vec{\\alpha} + \\vec{\\beta}$ nên $\\alpha \\subseteq \\gamma$ và $\\beta \\subseteq \\gamma$, suy ra $\\alpha + \\beta \\subseteq \\gamma$. Ngược lại, mọi phẳng chứa cả $\\alpha$ và $\\beta$ đều đi qua $O$ và có phương chứa cả $\\vec{\\alpha}$ lẫn $\\vec{\\beta}$, do đó chứa $\\vec{\\alpha} + \\vec{\\beta}$, tức là chứa $\\gamma$. Vậy $\\alpha + \\beta = \\gamma$, hay $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta}$.\n\n- **Áp dụng công thức Grassmann** cho hai không gian vectơ con $\\vec{\\alpha}, \\vec{\\beta}$ của $\\overrightarrow{A^n}$:\n$$\n\\dim(\\alpha + \\beta) = \\dim(\\vec{\\alpha} + \\vec{\\beta}) = \\dim \\vec{\\alpha} + \\dim \\vec{\\beta} - \\dim(\\vec{\\alpha} \\cap \\vec{\\beta}) = \\dim \\alpha + \\dim \\beta - \\dim(\\alpha \\cap \\beta).\n$$',
        },
        {
          label: 'b',
          points: 1.25,
          statement:
            'Nếu $\\alpha$ và $\\beta$ không cắt nhau thì $\\dim(\\alpha + \\beta) = \\dim \\alpha + \\dim \\beta - \\dim(\\vec{\\alpha} \\cap \\vec{\\beta}) + 1$.',
          hint: 'Lấy $A \\in \\alpha$, $B \\in \\beta$, chứng minh $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta} + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$ và dùng phản chứng để chỉ ra $\\overrightarrow{AB} \\notin \\vec{\\alpha} + \\vec{\\beta}$.',
          solution:
            'Vì $\\alpha$ và $\\beta$ là các phẳng khác rỗng, ta lấy $A \\in \\alpha$ và $B \\in \\beta$.\n\n**Bước 1. Chứng minh $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta} + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$.**\nĐặt $W = \\vec{\\alpha} + \\vec{\\beta} + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$ và gọi $\\gamma$ là phẳng đi qua $A$ có phương $W$.\n- Do $A \\in \\gamma$ và $\\vec{\\alpha} \\subseteq W$ nên $\\alpha \\subseteq \\gamma$.\n- Do $\\overrightarrow{AB} \\in W$ nên $B \\in \\gamma$; kết hợp $\\vec{\\beta} \\subseteq W$ suy ra $\\beta \\subseteq \\gamma$.\nSuy ra $\\alpha + \\beta \\subseteq \\gamma$. Ngược lại, mọi phẳng chứa cả $\\alpha$ và $\\beta$ đều chứa $A, B$ cùng hai phương $\\vec{\\alpha}, \\vec{\\beta}$, nên phương của nó phải chứa $\\vec{\\alpha}$, $\\vec{\\beta}$ và $\\overrightarrow{AB}$, tức là chứa $W$. Vì vậy $\\alpha + \\beta = \\gamma$ và $\\overrightarrow{\\alpha + \\beta} = \\vec{\\alpha} + \\vec{\\beta} + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$.\n\n**Bước 2. Chứng minh $\\overrightarrow{AB} \\notin \\vec{\\alpha} + \\vec{\\beta}$ bằng phản chứng.**\nGiả sử trái lại rằng $\\overrightarrow{AB} \\in \\vec{\\alpha} + \\vec{\\beta}$. Khi đó tồn tại $\\vec{u} \\in \\vec{\\alpha}$ và $\\vec{v} \\in \\vec{\\beta}$ sao cho $\\overrightarrow{AB} = \\vec{u} + \\vec{v}$.\nXét điểm $C = A + \\vec{u}$ (tức $\\overrightarrow{AC} = \\vec{u} \\in \\vec{\\alpha}$), suy ra $C \\in \\alpha$. Mặt khác:\n$$\n\\overrightarrow{BC} = \\overrightarrow{BA} + \\overrightarrow{AC} = -(\\vec{u} + \\vec{v}) + \\vec{u} = -\\vec{v} \\in \\vec{\\beta},\n$$\nsuy ra $C \\in \\beta$. Khi đó $C \\in \\alpha \\cap \\beta$, mâu thuẫn với giả thiết $\\alpha \\cap \\beta = \\emptyset$. Vậy $\\overrightarrow{AB} \\notin \\vec{\\alpha} + \\vec{\\beta}$.\n\n**Bước 3. Kết luận công thức số chiều.**\nVì $\\overrightarrow{AB} \\notin \\vec{\\alpha} + \\vec{\\beta}$ nên tổng $(\\vec{\\alpha} + \\vec{\\beta}) + \\operatorname{Span}\\{\\overrightarrow{AB}\\}$ là tổng trực tiếp, kéo theo:\n$$\n\\dim(\\alpha + \\beta) = \\dim(\\vec{\\alpha} + \\vec{\\beta}) + 1.\n$$\nÁp dụng công thức Grassmann cho hai không gian vectơ con $\\vec{\\alpha}$ và $\\vec{\\beta}$, ta được:\n$$\n\\dim(\\alpha + \\beta) = \\dim \\vec{\\alpha} + \\dim \\vec{\\beta} - \\dim(\\vec{\\alpha} \\cap \\vec{\\beta}) + 1 = \\dim \\alpha + \\dim \\beta - \\dim(\\vec{\\alpha} \\cap \\vec{\\beta}) + 1.\n$$',
        },
      ],
    },
    {
      id: 'hhave-de-minh-hoa-b5',
      number: 5,
      points: 2.0,
      labelPrefix: 'Bài',
      sheetHeading: 'Bài 5 (2.0 điểm).',
      inlineSheetHeading: true,
      solutionRubric:
        'Nêu nguyên tắc rút gọn về ba dạng chuẩn tắc (I), (II), (III) với bất biến $(r, k)$: 0.5 điểm · Liệt kê đúng và đủ 9 phương trình chuẩn tắc cùng tên gọi tương ứng: 1.5 điểm.',
      statement:
        'Trong không gian afin $A^2$, siêu mặt bậc hai còn được gọi là đường bậc hai và có phương trình tổng quát là:\n$$\na_{11}x_1^2 + a_{22}x_2^2 + 2a_{12}x_1 x_2 + 2a_1 x_1 + 2a_2 x_2 + a_0 = 0.\n$$\nDựa vào phương trình chuẩn tắc của chúng, hãy phân loại đường bậc hai sau đây và nêu tên gọi tương ứng.',
      hint: 'Dùng phép đổi mục tiêu afin đưa đường bậc hai về đúng một trong ba dạng chuẩn tắc (I), (II), (III) theo hạng phần bậc hai $r \\in \\{1, 2\\}$ và chỉ số quán tính âm $k$, liệt kê đủ 9 loại đường bậc hai trong $A^2$.',
      solution:
        'Trong không gian afin thực $A^2$, xét đường bậc hai $(S)$ có phương trình tổng quát (với hạng ma trận phần toàn phương $r = \\operatorname{rank} A \\in \\{1, 2\\}$). Bằng phép đổi mục tiêu afin thích hợp (chéo hóa dạng toàn phương, tịnh tiến gốc tọa độ và đổi tỉ lệ trục), mọi đường bậc hai đều đưa được về đúng **1 trong 3 dạng chuẩn tắc** với cặp bất biến afin $(r, k)$:\n- **Dạng (I):** $-x_1^2 - \\dots - x_k^2 + x_{k+1}^2 + \\dots + x_r^2 = 1$\n- **Dạng (II):** $-x_1^2 - \\dots - x_k^2 + x_{k+1}^2 + \\dots + x_r^2 = 0$\n- **Dạng (III):** $x_1^2 = 2x_2$ (hay tương đương $x_1^2 - x_2 = 0$, ứng với $r = 1 < 2$).\n\nTừ đó thu được bảng phân loại afin đầy đủ gồm **9 loại đường bậc hai** trong $A^2$:\n\n| STT | Phương trình chuẩn tắc (dạng $= 0$) | Dạng chuẩn tắc / $(r, k)$ | Tên gọi tương ứng |\n| :-: | :--------------------------------- | :-----------------------: | :---------------- |\n| 1 | $x_1^2 + x_2^2 - 1 = 0$ | (I), $(2, 0)$ | **Elip** (đường elip thực) |\n| 2 | $x_1^2 + x_2^2 + 1 = 0$ | (I), $(2, 2)$ | **Elip ảo** (đường elip ảo) |\n| 3 | $x_1^2 + x_2^2 = 0$ | (II), $(2, 0)$ | **Cặp đường thẳng ảo cắt nhau** (tại một điểm thực) |\n| 4 | $x_1^2 - x_2^2 - 1 = 0$ | (I), $(2, 1)$ | **Hypebol** (đường hypebol) |\n| 5 | $x_1^2 - x_2^2 = 0$ | (II), $(2, 1)$ | **Cặp đường thẳng thực cắt nhau** |\n| 6 | $x_1^2 - x_2 = 0$ *(hoặc $x_1^2 - 2x_2 = 0$)* | (III), $(1, 0)$ | **Parabol** (đường parabol) |\n| 7 | $x_1^2 - 1 = 0$ | (I), $(1, 0)$ | **Cặp đường thẳng thực song song** (phân biệt) |\n| 8 | $x_1^2 + 1 = 0$ | (I), $(1, 1)$ | **Cặp đường thẳng ảo song song** |\n| 9 | $x_1^2 = 0$ | (II), $(1, 0)$ | **Cặp đường thẳng (thực) trùng nhau** |\n\n*Lưu ý:* Hai đường bậc hai trong $A^2$ tương đương afin với nhau khi và chỉ khi chúng có cùng phương trình chuẩn tắc (thuộc cùng một trong 9 loại trên).',
    },
  ],
};

export const MATH1302_EXAM_BANK: CourseExamBank = {
  subjectSlug: 'hinh-hoc-affine',
  courseCode: 'MATH1302',
  examCourseCode: '2512MATH18221',
  courseTitle: 'Hình học Affine và hình học Euclide',
  subtitle: '2 đề thi chính thức HK1 (2025 - 2026), phân tích cấu trúc và bộ đề biên soạn ôn tập',
  officialExams: [MATH1302_OFFICIAL_HK1_PAPER, MATH1302_OFFICIAL_HK1_2026_PAPER],
  matrixAnalysis: {
    headline: 'Phân tích cấu trúc & Chiến lược ôn tập Hình học Affine và Euclid',
    summary:
      'Đề thi 2512MATH18221 tuân theo cấu trúc cố định 3 bài (3.0đ – 4.0đ – 3.0đ) trong 90 phút, kiểm tra cân bằng giữa hình học giải tích trên $A^3$, tính toán trực chuẩn trong $E^4$ và lập luận tiên đề đại cương trên $A^n$.',
    structureSummary:
      'Cấu trúc cố định 3 bài: 3.0đ – 4.0đ – 3.0đ · 90 phút · Được dùng máy tính cầm tay',
    distribution: [
      {
        id: 'hhave-b1-30',
        label: 'Bài 1: Siêu mặt bậc hai trong $A^3$',
        percentage: 30,
        pointsSummary: '3.0 điểm',
        description:
          'Tìm tâm, siêu phẳng kính liên hợp phương $\\vec{c}$, phương tiệm cận và siêu phẳng tiếp diện.',
        tone: 'primary',
      },
      {
        id: 'hhave-b2-40',
        label: 'Bài 2: Hình học Euclid $E^4$ trực chuẩn',
        percentage: 40,
        pointsSummary: '4.0 điểm',
        description:
          "Tìm hình chiếu vuông góc $M'$, điểm đối xứng $M''$, khoảng cách từ điểm đến $2$-phẳng bằng phẳng bù trực giao $\\beta$.",
        tone: 'secondary',
      },
      {
        id: 'hhave-b3-30',
        label: 'Bài 3: Chứng minh đại cương $A^n$',
        percentage: 30,
        pointsSummary: '3.0 điểm',
        description:
          'Hệ điểm độc lập afin, bao afin $\\operatorname{af}(N)$, vị trí tương đối giữa hai phẳng (chéo nhau, chéo nhau hoàn toàn, song song).',
        tone: 'accent',
      },
    ],
    specificationRows: [
      {
        id: 'hhave-spec-b1',
        itemLabel: 'Bài 1',
        points: '3.0 điểm (30%)',
        topic: 'Siêu mặt bậc hai trong $A^3$',
        coreSkills:
          "Lập đa thức đạo hàm riêng chia đôi $F'_1, F'_2, F'_3, F'_0$; tìm tâm, viết siêu phẳng kính liên hợp phương $\\vec{c}$, phương tiệm cận và tiếp diện.",
        examStrategy:
          "Kiểm tra kỹ hệ số chia đôi của các số hạng chéo $xy, xz, yz$ và $x, y, z$ trước khi nhân tổ hợp $c_1 F'_1 + c_2 F'_2 + c_3 F'_3 = 0$.",
      },
      {
        id: 'hhave-spec-b2',
        itemLabel: 'Bài 2',
        points: '4.0 điểm (40%)',
        topic: 'Hình học Euclid $E^4$ trực chuẩn',
        coreSkills:
          "Tìm hình chiếu vuông góc $M'$, điểm đối xứng $M''$ qua $2$-phẳng $\\alpha$ và tính khoảng cách $d(M, \\alpha)$ trong mục tiêu trực chuẩn.",
        examStrategy:
          'Dùng phương pháp tham số hóa phẳng bù trực giao $\\beta = M + \\operatorname{span}\\{\\vec{n}_1, \\vec{n}_2\\}$; thay vào hệ của $\\alpha$ để giải $t, s$ cực nhanh.',
      },
      {
        id: 'hhave-spec-b3',
        itemLabel: 'Bài 3',
        points: '3.0 điểm (30%)',
        topic: 'Chứng minh đại cương trong $A^n$',
        coreSkills:
          'Vận dụng định nghĩa hệ điểm độc lập afin, bao afin $\\operatorname{af}(N)$ và tiêu chuẩn hai phẳng chéo nhau / chéo nhau hoàn toàn / song song.',
        examStrategy:
          "Chuyển điều kiện hình học của phẳng về phương vectơ $\\vec{A}, \\vec{A'}$ và vectơ nối gốc $\\overrightarrow{P_0 Q_0}$ để dùng độc lập tuyến tính.",
      },
    ],
    focusChecklists: [
      {
        id: 'hhave-check-b1',
        title: 'Trọng tâm Bài 1 (3.0đ) — Siêu mặt bậc hai trong $A^3$',
        badge: 'Bài 1 · $A^3$',
        items: [
          {
            id: 'hhave-item-center-diameter',
            title: 'Tâm, kính liên hợp, phương tiệm cận & tiếp diện',
            summary:
              "Thành thạo bộ công thức đạo hàm riêng chia đôi $F'_1, F'_2, F'_3, F'_0$: tìm tâm giải hệ $F'_i = 0$; kính liên hợp phương $\\vec{c}$ là $\\sum c_i F'_i = 0$; tiếp diện tại $P \\in (S)$ là $\\sum F'_i(P) x_i + F'_0(P) = 0$.",
            keyFormulas: [
              "c_1 F'_1 + c_2 F'_2 + c_3 F'_3 = 0",
              "F'_1(P)x + F'_2(P)y + F'_3(P)z + F'_0(P) = 0",
            ],
          },
        ],
      },
      {
        id: 'hhave-check-b2',
        title: 'Trọng tâm Bài 2 (4.0đ) — Hình học Euclid $E^4$ trực chuẩn',
        badge: 'Bài 2 · $E^4$',
        items: [
          {
            id: 'hhave-item-ortho-proj',
            title: "Tham số hóa phẳng bù trực giao $\\beta$ tìm $M', M''$ và $d(M, \\alpha)$",
            summary:
              "Từ $2$ phương trình của $\\alpha$, đọc ngay cơ sở trực giao $\\vec{n}_1, \\vec{n}_2 \\in \\vec{\\alpha}^\\perp$, viết tham số $\\beta$ đi qua $M$, giải giao điểm $M' = \\beta \\cap \\alpha$, suy ra $M'' = 2M' - M$ và $d(M, \\alpha) = |\\overrightarrow{MM'}|$.",
            keyFormulas: [
              'X = M + t\\vec{n}_1 + s\\vec{n}_2',
              "M'' = 2M' - M, \\quad d(M, \\alpha) = |\\overrightarrow{MM'}|",
            ],
          },
        ],
      },
      {
        id: 'hhave-check-b3',
        title: 'Trọng tâm Bài 3 (3.0đ) — Chứng minh đại cương $A^n$',
        badge: 'Bài 3 · $A^n$',
        items: [
          {
            id: 'hhave-item-affine-positions',
            title: 'Độc lập afin, bao afin và vị trí tương đối giữa hai phẳng',
            summary:
              "Nắm chắc tương đương giữa độc lập afin của $\\{P_0, \\dots, P_k\\}$ và độc lập tuyến tính của $\\{\\overrightarrow{P_0 P_i}\\}$, cùng các tiêu chuẩn chéo nhau ($A \\cap A' = \\emptyset, \\vec{A} \\cap \\vec{A'} = \\{\\vec{0}\\}$), chéo nhau hoàn toàn và song song.",
            keyFormulas: [
              "\\vec{A} \\cap \\vec{A'} = \\{\\vec{0}\\}, \\quad \\overrightarrow{P_0 Q_0} \\notin \\vec{A} + \\vec{A'}",
              "\\dim P' = \\dim Q' = \\dim P + \\dim Q",
            ],
          },
        ],
      },
    ],
  },
  mockExams: [MATH1302_MOCK_EXAM_1, MATH1302_MOCK_EXAM_2, MATH1302_SAMPLE_EXAM_PAPER],
};
