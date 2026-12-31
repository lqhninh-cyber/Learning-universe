import type { MathGlossaryEntry } from './glossary-extra-entries';

export const LINEAR_ALGEBRA_GLOSSARY_ENTRIES: readonly MathGlossaryEntry[] = [
  {
    id: 'dstt-dinh-thuc',
    slug: 'dinh-thuc',
    term: 'Định thức',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'dinh thuc cua ma tran',
      'định thức của ma trận',
      'định thức ma trận vuông',
      'determinant',
      '\\det(A)',
      '\\det A',
      '\\det(AB) = \\det(A)\\det(B)',
    ],
    symbol: '\\det(A)',
    formula:
      '\\det(A) = \\sum_{\\sigma \\in S_n} \\operatorname{sgn}(\\sigma) \\prod_{i=1}^{n} a_{i,\\sigma(i)}',
    nameVi: 'Định thức của ma trận vuông',
    name: 'Định thức',
    nameEn: 'Determinant',
    englishName: 'Determinant of a Square Matrix',
    brief:
      'Hàm vô hướng gắn với mỗi ma trận vuông $A = (a_{ij}) \\in M_n(K)$, đa tuyến tính thay phiên theo các dòng (hoặc cột) và thỏa $\\det(I_n) = 1$, $\\det(AB) = \\det(A)\\det(B)$.',
    intuition:
      'Về mặt hình học trong $\\mathbb{R}^n$, $|\\det(A)|$ là hệ số phóng đại thể tích định hướng dưới phép biến đổi tuyến tính $A$, còn $\\det(A) = 0$ báo hiệu không gian bị sụp chiều.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/dinh-thuc',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/dinh-thuc',
  },
  {
    id: 'dstt-khai-trien-laplace',
    slug: 'khai-trien-laplace',
    term: 'Khai triển Laplace & Phần bù đại số',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'khai trien laplace',
      'khai triển laplace',
      'phan bu dai so',
      'phần bù đại số',
      'laplace expansion',
      'cofactor',
    ],
    symbol: 'A_{ij} = (-1)^{i+j} M_{ij}',
    formula: '\\det(A) = \\sum_{j=1}^{n} a_{ij} A_{ij} = \\sum_{i=1}^{n} a_{ij} A_{ij}',
    nameVi: 'Khai triển Laplace & Phần bù đại số',
    name: 'Khai triển Laplace',
    nameEn: 'Laplace Expansion & Cofactor',
    englishName: 'Laplace Expansion and Cofactor',
    brief:
      'Công thức hạ cấp định thức cấp $n$ về tổng có trọng số của các định thức cấp $n-1$ dọc theo dòng $i$ hoặc cột $j$, trong đó phần bù đại số $A_{ij} = (-1)^{i+j} M_{ij}$ với $M_{ij}$ là định thức con bỏ dòng $i$, cột $j$.',
    intuition:
      'Chọn dòng hoặc cột có nhiều số $0$ nhất (hoặc tạo số $0$ bằng phép biến đổi sơ cấp trước) giúp rút gọn mạnh phép tính định thức.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/dinh-thuc',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/dinh-thuc',
  },
  {
    id: 'dstt-dinh-thuc-vandermonde',
    slug: 'dinh-thuc-vandermonde',
    term: 'Định thức Vandermonde',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'dinh thuc vandermonde',
      'định thức vandermonde',
      'vandermonde determinant',
      'vandermonde',
    ],
    symbol: 'V(x_1, \\dots, x_n)',
    formula: 'V(x_1, \\dots, x_n) = \\prod_{1 \\le i < j \\le n} (x_j - x_i)',
    nameVi: 'Định thức Vandermonde',
    name: 'Định thức Vandermonde',
    nameEn: 'Vandermonde Determinant',
    englishName: 'Vandermonde Determinant',
    brief:
      'Định thức cấp $n$ có các dòng (hoặc cột) lập thành cấp số nhân $(1, x_k, x_k^2, \\dots, x_k^{n-1})$, có giá trị đóng bằng tích tất cả các hiệu $\\prod_{1 \\le i < j \\le n} (x_j - x_i)$.',
    intuition:
      'Định thức Vandermonde khác $0$ khi và chỉ khi $x_1, \\dots, x_n$ đôi một phân biệt — nền tảng của tính duy nhất trong bài toán nội suy đa thức.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/cac-phuong-phap-tinh-dinh-thuc-cap-n',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/cac-phuong-phap-tinh-dinh-thuc-cap-n',
  },
  {
    id: 'dstt-hang-ma-tran',
    slug: 'hang-ma-tran',
    term: 'Hạng của ma trận',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'hang cua ma tran',
      'hạng của ma trận',
      'hang ma tran',
      'hạng ma trận',
      'rank of a matrix',
      '\\operatorname{rank}(A)',
      'r(A)',
    ],
    symbol: '\\operatorname{rank}(A)',
    formula:
      '\\operatorname{rank}(A) = \\max \\{ k : \\exists \\text{ định thức con cấp } k \\text{ khác } 0 \\}',
    nameVi: 'Hạng của ma trận',
    name: 'Hạng của ma trận',
    nameEn: 'Rank of a Matrix',
    englishName: 'Matrix Rank',
    brief:
      'Cấp lớn nhất của các định thức con khác $0$ của ma trận $A$, đồng thời bằng số dòng khác $0$ sau khi khử Gauss về dạng bậc thang và bằng số dòng (hay cột) độc lập tuyến tính cực đại.',
    intuition:
      'Hạng đo lượng thông tin tuyến tính thực sự độc lập chứa trong ma trận; các phép biến đổi sơ cấp theo dòng hoặc cột luôn bảo toàn hạng.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/hang-cua-ma-tran',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/hang-cua-ma-tran',
  },
  {
    id: 'dstt-ma-tran-kha-nghich',
    slug: 'ma-tran-kha-nghich',
    term: 'Ma trận khả nghịch',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'ma tran kha nghich',
      'ma trận khả nghịch',
      'ma tran nghich dao',
      'ma trận nghịch đảo',
      'invertible matrix',
      'inverse matrix',
      'A^{-1}',
    ],
    symbol: 'A^{-1}',
    formula:
      'AA^{-1} = A^{-1}A = I_n \\iff \\det(A) \\ne 0,\\quad A^{-1} = \\frac{1}{\\det(A)}\\operatorname{adj}(A)',
    nameVi: 'Ma trận khả nghịch (Ma trận nghịch đảo)',
    name: 'Ma trận khả nghịch',
    nameEn: 'Invertible Matrix',
    englishName: 'Invertible Matrix',
    brief:
      'Ma trận vuông $A \\in M_n(K)$ khả nghịch nếu tồn tại duy nhất ma trận $A^{-1}$ sao cho $AA^{-1} = A^{-1}A = I_n$. Điều kiện cần và đủ là $\\det(A) \\ne 0$ (tương đương $\\operatorname{rank}(A) = n$).',
    intuition:
      'Có hai phương pháp chuẩn để tìm $A^{-1}$: dùng ma trận phụ hợp $\\operatorname{adj}(A)$ cho cấp nhỏ và khử Gauss–Jordan $[A \\mid I_n] \\to [I_n \\mid A^{-1}]$ cho cấp lớn.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/ma-tran-kha-nghich',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/ma-tran-kha-nghich',
  },
  {
    id: 'dstt-dinh-ly-kronecker-capelli',
    slug: 'dinh-ly-kronecker-capelli',
    term: 'Định lý Kronecker–Capelli',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'kronecker-capelli',
      'kronecker capelli',
      'dinh ly kronecker',
      'định lý kronecker',
      'rouche-capelli',
      'he phuong trinh tuyen tinh co nghiem',
    ],
    symbol: 'r(A) = r(\\overline{A})',
    formula:
      'AX = B \\text{ có nghiệm} \\iff \\operatorname{rank}(A) = \\operatorname{rank}(\\overline{A})',
    nameVi: 'Định lý Kronecker–Capelli',
    name: 'Định lý Kronecker–Capelli',
    nameEn: 'Kronecker–Capelli Theorem',
    englishName: 'Kronecker–Capelli (Rouché–Capelli) Theorem',
    brief:
      'Hệ phương trình tuyến tính $AX = B$ ($n$ ẩn) có nghiệm khi và chỉ khi hạng của ma trận hệ số $A$ bằng hạng của ma trận bổ sung $\\overline{A} = (A \\mid B)$. Hệ có nghiệm duy nhất khi $r(A) = r(\\overline{A}) = n$, và vô số nghiệm phụ thuộc $n - r$ tham số tự do khi $r < n$.',
    intuition:
      'Tiêu chuẩn tối hậu để biện luận số nghiệm của mọi hệ phương trình tuyến tính theo tham số sau khi đưa ma trận bổ sung về dạng bậc thang.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/he-phuong-trinh-tuyen-tinh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran-va-he-phuong-trinh-tuyen-tinh/he-phuong-trinh-tuyen-tinh',
  },
  {
    id: 'dstt-khong-gian-vecto',
    slug: 'khong-gian-vecto',
    term: 'Không gian vectơ',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'khong gian vecto',
      'không gian vectơ',
      'khong gian tuyen tinh',
      'không gian tuyến tính',
      'vector space',
    ],
    symbol: '(V, +, \\cdot)',
    formula:
      'V \\text{ trên trường } K : (V, +) \\text{ nhóm Abel} \\land 4 \\text{ tiên đề nhân vô hướng}',
    nameVi: 'Không gian vectơ (Không gian tuyến tính)',
    name: 'Không gian vectơ',
    nameEn: 'Vector Space (Linear Space)',
    englishName: 'Vector Space',
    brief:
      'Tập hợp khác rỗng $V$ trang bị phép cộng hai vectơ và phép nhân vô hướng với phần tử thuộc trường $K$ thỏa mãn $8$ tiên đề (tính giao hoán, kết hợp, phần tử không, vectơ đối và $4$ tiên đề phân phối – kết hợp của phép nhân vô hướng).',
    intuition:
      'Tổng quát hóa mọi đối tượng có thể cộng và co giãn tuyến tính: bộ số $\\mathbb{R}^n$, đa thức $P_n[x]$, ma trận $M_{m \\times n}(K)$, và không gian hàm liên tục.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-vecto-doc-lap-va-phu-thuoc-tuyen-tinh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-vecto-doc-lap-va-phu-thuoc-tuyen-tinh',
  },
  {
    id: 'dstt-doc-lap-tuyen-tinh',
    slug: 'doc-lap-tuyen-tinh',
    term: 'Độc lập tuyến tính & Phụ thuộc tuyến tính',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'doc lap tuyen tinh',
      'độc lập tuyến tính',
      'phu thuoc tuyen tinh',
      'phụ thuộc tuyến tính',
      'linear independence',
      'linearly independent',
    ],
    symbol: '\\sum_{i=1}^{k} c_i v_i = 0',
    formula: '\\sum_{i=1}^{k} c_i v_i = \\theta \\implies c_1 = c_2 = \\dots = c_k = 0',
    nameVi: 'Độc lập tuyến tính & Phụ thuộc tuyến tính',
    name: 'Độc lập tuyến tính',
    nameEn: 'Linear Independence & Dependence',
    englishName: 'Linear Independence',
    brief:
      'Hệ vectơ $\\{v_1, \\dots, v_k\\}$ độc lập tuyến tính nếu tổ hợp tuyến tính $\\sum_{i=1}^k c_i v_i = \\theta$ chỉ có nghiệm tầm thường $c_1 = \\dots = c_k = 0$; ngược lại, hệ phụ thuộc tuyến tính nếu có ít nhất một vectơ là tổ hợp tuyến tính của các vectơ còn lại.',
    intuition:
      'Hệ độc lập tuyến tính không chứa vectơ dư thừa nào — mỗi vectơ mở ra một phương mới thực sự trong không gian.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-vecto-doc-lap-va-phu-thuoc-tuyen-tinh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-vecto-doc-lap-va-phu-thuoc-tuyen-tinh',
  },
  {
    id: 'dstt-co-so-so-chieu',
    slug: 'co-so-so-chieu',
    term: 'Cơ sở & Số chiều',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'co so va so chieu',
      'cơ sở và số chiều',
      'so chieu cua khong gian',
      'số chiều của không gian',
      'basis and dimension',
      '\\dim V',
    ],
    symbol: '\\dim V = n',
    formula:
      'B = \\{e_1, \\dots, e_n\\} \\text{ là cơ sở} \\iff B \\text{ ĐLTT và } \\operatorname{Span}(B) = V',
    nameVi: 'Cơ sở & Số chiều của không gian vectơ',
    name: 'Cơ sở & Số chiều',
    nameEn: 'Basis and Dimension',
    englishName: 'Basis and Dimension of a Vector Space',
    brief:
      'Cơ sở $B$ của không gian vectơ $V$ là một hệ sinh độc lập tuyến tính. Mọi cơ sở của $V$ đều có cùng số phần tử, gọi là số chiều $\\dim V$; khi đó mỗi vectơ $x \\in V$ biểu diễn duy nhất qua $B$ bằng cột tọa độ $[x]_B$.',
    intuition:
      'Cơ sở là "hệ trục tọa độ tối giản" giúp chuyển mọi bài toán trừu tượng trong không gian $n$ chiều về tính toán trên bộ số $K^n$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
  },
  {
    id: 'dstt-cong-thuc-grassmann',
    slug: 'cong-thuc-grassmann',
    term: 'Công thức số chiều Grassmann',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'cong thuc grassmann',
      'công thức grassmann',
      'dinh ly grassmann',
      'grassmann formula',
      '\\dim(U + W)',
    ],
    symbol: '\\dim(U + W)',
    formula: '\\dim(U + W) = \\dim U + \\dim W - \\dim(U \\cap W)',
    nameVi: 'Công thức số chiều Grassmann',
    name: 'Công thức Grassmann',
    nameEn: 'Grassmann Dimension Formula',
    englishName: 'Grassmann Formula',
    brief:
      'Với hai không gian con hữu hạn chiều $U, W$ của không gian vectơ $V$, số chiều của không gian tổng liên hệ với số chiều giao qua đẳng thức $\\dim(U + W) = \\dim U + \\dim W - \\dim(U \\cap W)$.',
    intuition:
      'Tương tự nguyên lý bù trừ cho tập hữu hạn: khi $U \\cap W = \\{\\theta\\}$ ta có tổng trực tiếp $U \\oplus W$ với $\\dim(U \\oplus W) = \\dim U + \\dim W$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
  },
  {
    id: 'dstt-ma-tran-chuyen-co-so',
    slug: 'ma-tran-chuyen-co-so',
    term: 'Ma trận chuyển cơ sở',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'ma tran chuyen co so',
      'ma trận chuyển cơ sở',
      'cong thuc doi toa do',
      'công thức đổi tọa độ',
      'change of basis matrix',
      'transition matrix',
    ],
    symbol: "P_{B \\to B'}",
    formula: "[x]_B = P_{B \\to B'} [x]_{B'},\\quad [x]_{B'} = P_{B \\to B'}^{-1} [x]_B",
    nameVi: 'Ma trận chuyển cơ sở',
    name: 'Ma trận chuyển cơ sở',
    nameEn: 'Change-of-Basis Matrix',
    englishName: 'Change-of-Basis (Transition) Matrix',
    brief:
      "Ma trận khả nghịch $P_{B \\to B'}$ có cột thứ $j$ là cột tọa độ của vectơ cơ sở mới $e'_j \\in B'$ theo cơ sở cũ $B$. Tọa độ của mọi vectơ $x$ biến đổi ngược chiều theo công thức $[x]_B = P_{B \\to B'} [x]_{B'}$.",
    intuition:
      'Ghi nhớ quy tắc "cũ bằng $P$ nhân mới": viết cơ sở mới theo cột của $P$, khi đổi tọa độ từ cũ sang mới thì nhân với $P^{-1}$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-con-co-so-so-chieu-toa-do-doi-co-so',
  },
  {
    id: 'dstt-he-nghiem-co-ban',
    slug: 'he-nghiem-co-ban',
    term: 'Không gian nghiệm & Hệ nghiệm cơ bản',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'he nghiem co ban',
      'hệ nghiệm cơ bản',
      'khong gian nghiem',
      'không gian nghiệm',
      'fundamental solution set',
      'solution space',
    ],
    symbol: '\\dim S = n - r',
    formula: 'S = \\{x \\in K^n : Ax = 0\\},\\quad \\dim S = n - \\operatorname{rank}(A)',
    nameVi: 'Không gian nghiệm & Hệ nghiệm cơ bản',
    name: 'Hệ nghiệm cơ bản',
    nameEn: 'Solution Space & Fundamental System of Solutions',
    englishName: 'Solution Space and Fundamental System of Solutions',
    brief:
      'Tập nghiệm $S$ của hệ phương trình tuyến tính thuần nhất $Ax = 0$ là một không gian con của $K^n$ có số chiều $n - \\operatorname{rank}(A)$. Một cơ sở của $S$ gọi là hệ nghiệm cơ bản của hệ.',
    intuition:
      'Nghiệm tổng quát của hệ không thuần nhất $Ax = b$ luôn có cấu trúc phẳng affine: bằng một nghiệm riêng $x_0$ cộng với toàn bộ không gian nghiệm $S$ của hệ thuần nhất liên kết.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-nghiem-he-pttt-thuan-nhat',
    lessonUrl: '/mon-hoc/dai-so-tuyen-tinh/khong-gian-vecto/khong-gian-nghiem-he-pttt-thuan-nhat',
  },
  {
    id: 'dstt-anh-xa-tuyen-tinh',
    slug: 'anh-xa-tuyen-tinh',
    term: 'Ánh xạ tuyến tính',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'anh xa tuyen tinh',
      'ánh xạ tuyến tính',
      'toan tu tuyen tinh',
      'toán tử tuyến tính',
      'linear map',
      'linear transformation',
    ],
    symbol: 'f : V \\to W',
    formula:
      'f(\\alpha x + \\beta y) = \\alpha f(x) + \\beta f(y),\\quad \\forall x, y \\in V,\\; \\forall \\alpha, \\beta \\in K',
    nameVi: 'Ánh xạ tuyến tính',
    name: 'Ánh xạ tuyến tính',
    nameEn: 'Linear Map (Linear Transformation)',
    englishName: 'Linear Transformation',
    brief:
      'Ánh xạ $f : V \\to W$ giữa hai không gian vectơ trên cùng trường $K$ bảo toàn phép cộng vectơ và phép nhân vô hướng: $f(\\alpha x + \\beta y) = \\alpha f(x) + \\beta f(y)$. Khi $V = W$, $f$ gọi là phép biến đổi (toán tử) tuyến tính.',
    intuition:
      'Ánh xạ tuyến tính hoàn toàn được xác định duy nhất một khi biết ảnh của các vectơ trong một cơ sở của $V$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/anh-xa-tuyen-tinh-hat-nhan-va-anh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/anh-xa-tuyen-tinh-hat-nhan-va-anh',
  },
  {
    id: 'dstt-dinh-ly-so-chieu-axtt',
    slug: 'dinh-ly-so-chieu-axtt',
    term: 'Định lý số chiều (Hạt nhân & Ảnh)',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'dinh ly so chieu',
      'định lý số chiều',
      'rank-nullity',
      'rank nullity theorem',
      '\\dim \\ker f + \\dim \\operatorname{Im} f',
      'hat nhan va anh',
      'hạt nhân và ảnh',
    ],
    symbol: '\\dim V = \\dim \\ker f + \\dim \\operatorname{Im} f',
    formula: '\\dim V = \\dim \\ker(f) + \\dim \\operatorname{Im}(f)',
    nameVi: 'Định lý số chiều (Hạt nhân & Ảnh)',
    name: 'Định lý số chiều',
    nameEn: 'Rank–Nullity Theorem',
    englishName: 'Rank–Nullity Theorem',
    brief:
      'Với mọi ánh xạ tuyến tính $f : V \\to W$ từ không gian hữu hạn chiều $V$, tổng số chiều của hạt nhân $\\ker(f) = \\{x \\in V : f(x) = \\theta_W\\}$ và ảnh $\\operatorname{Im}(f) = f(V)$ luôn bằng $\\dim V$.',
    intuition:
      'Bảo toàn số chiều: phần chiều bị "nén về $0$" ($\\dim \\ker f$) cộng phần chiều còn sống sót sau biến đổi ($\\dim \\operatorname{Im} f$) đúng bằng số chiều ban đầu của $V$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/anh-xa-tuyen-tinh-hat-nhan-va-anh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/anh-xa-tuyen-tinh-hat-nhan-va-anh',
  },
  {
    id: 'dstt-ma-tran-dong-dang',
    slug: 'ma-tran-dong-dang',
    term: 'Ma trận đồng dạng',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'ma tran dong dang',
      'ma trận đồng dạng',
      'similar matrices',
      'matrix similarity',
      'P^{-1} A P',
      'P^{-1}AP',
    ],
    symbol: 'B = P^{-1} A P',
    formula: 'B = P^{-1} A P \\quad (\\det P \\ne 0)',
    nameVi: 'Ma trận đồng dạng',
    name: 'Ma trận đồng dạng',
    nameEn: 'Similar Matrices',
    englishName: 'Similar Matrices',
    brief:
      'Hai ma trận vuông $A, B \\in M_n(K)$ đồng dạng nếu tồn tại ma trận khả nghịch $P$ sao cho $B = P^{-1}AP$. Đây chính là các ma trận biểu diễn cùng một phép biến đổi tuyến tính $f : V \\to V$ trong hai cơ sở khác nhau.',
    intuition:
      'Hai ma trận đồng dạng chia sẻ mọi bất biến nội tại của toán tử: định thức, vết $\\operatorname{tr}$, hạng, đa thức đặc trưng và tập trị riêng.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/ma-tran-cua-anh-xa-tuyen-tinh',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/ma-tran-cua-anh-xa-tuyen-tinh',
  },
  {
    id: 'dstt-tri-rieng-vecto-rieng',
    slug: 'tri-rieng-vecto-rieng',
    term: 'Trị riêng, Vectơ riêng & Đa thức đặc trưng',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'tri rieng',
      'trị riêng',
      'gia tri rieng',
      'giá trị riêng',
      'vecto rieng',
      'vectơ riêng',
      'da thuc dac trung',
      'đa thức đặc trưng',
      'eigenvalue',
      'eigenvector',
      'characteristic polynomial',
    ],
    symbol: 'Av = \\lambda v',
    formula: 'Av = \\lambda v \\; (v \\ne 0),\\quad P_A(\\lambda) = \\det(A - \\lambda I_n) = 0',
    nameVi: 'Trị riêng, Vectơ riêng & Đa thức đặc trưng',
    name: 'Trị riêng & Vectơ riêng',
    nameEn: 'Eigenvalues, Eigenvectors & Characteristic Polynomial',
    englishName: 'Eigenvalues and Eigenvectors',
    brief:
      'Số $\\lambda \\in K$ là trị riêng của ma trận vuông $A$ nếu tồn tại vectơ khác không $v$ (gọi là vectơ riêng ứng với $\\lambda$) thỏa $Av = \\lambda v$. Các trị riêng chính là nghiệm của đa thức đặc trưng $P_A(\\lambda) = \\det(A - \\lambda I_n)$.',
    intuition:
      'Vectơ riêng chỉ những phương bất biến dưới phép biến đổi $A$: dọc theo phương đó, phép biến đổi chỉ đơn giản kéo giãn hoặc đảo chiều với hệ số $\\lambda$.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/tri-rieng-vecto-rieng-va-cheo-hoa-ma-tran-vuong',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/tri-rieng-vecto-rieng-va-cheo-hoa-ma-tran-vuong',
  },
  {
    id: 'dstt-cheo-hoa-ma-tran',
    slug: 'cheo-hoa-ma-tran',
    term: 'Chéo hóa ma trận vuông',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'cheo hoa ma tran',
      'chéo hóa ma trận',
      'ma tran cheo hoa duoc',
      'chéo hóa được',
      'diagonalization',
      'diagonalizable matrix',
      'P^{-1} A P = D',
    ],
    symbol: 'P^{-1} A P = D',
    formula:
      'A \\text{ chéo hóa được} \\iff \\exists P \\text{ khả nghịch} : P^{-1}AP = \\operatorname{diag}(\\lambda_1, \\dots, \\lambda_n)',
    nameVi: 'Chéo hóa ma trận vuông',
    name: 'Chéo hóa ma trận',
    nameEn: 'Matrix Diagonalization',
    englishName: 'Matrix Diagonalization',
    brief:
      'Ma trận vuông $A \\in M_n(K)$ chéo hóa được nếu đồng dạng với một ma trận đường chéo $D$. Điều kiện cần và đủ là $A$ có đủ $n$ vectơ riêng độc lập tuyến tính (tương đương $P_A(\\lambda)$ tách hết thành nhân tử bậc nhất và với mỗi trị riêng, bội hình học bằng bội đại số).',
    intuition:
      'Khi $A = PDP^{-1}$, việc tính lũy thừa bậc cao $A^k = PD^k P^{-1}$ và giải hệ phương trình vi phân tuyến tính trở nên tức thì.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/tri-rieng-vecto-rieng-va-cheo-hoa-ma-tran-vuong',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/anh-xa-tuyen-tinh-tri-rieng-va-cheo-hoa/tri-rieng-vecto-rieng-va-cheo-hoa-ma-tran-vuong',
  },
  {
    id: 'dstt-dang-toan-phuong',
    slug: 'dang-toan-phuong',
    term: 'Dạng song tuyến tính & Dạng toàn phương',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'dang song tuyen tinh',
      'dạng song tuyến tính',
      'dang toan phuong',
      'dạng toàn phương',
      'bilinear form',
      'quadratic form',
    ],
    symbol: 'q(x) = X^T A X',
    formula: 'q(x) = \\varphi(x, x) = [x]_B^T A [x]_B \\quad (A^T = A)',
    nameVi: 'Dạng song tuyến tính & Dạng toàn phương',
    name: 'Dạng toàn phương',
    nameEn: 'Bilinear Form & Quadratic Form',
    englishName: 'Bilinear and Quadratic Forms',
    brief:
      "Dạng song tuyến tính $\\varphi : V \\times V \\to \\mathbb{R}$ tuyến tính theo từng biến. Khi $\\varphi$ đối xứng, hàm $q(x) = \\varphi(x, x)$ là dạng toàn phương, biểu diễn duy nhất qua ma trận đối xứng $A$ bằng $q(x) = [x]_B^T A [x]_B$; khi đổi cơ sở, $A' = P^T A P$ (ma trận tương đẳng).",
    intuition:
      'Dạng toàn phương là đa thức thuần nhất bậc $2$ theo các tọa độ — công cụ đại số phân loại đường bậc hai, mặt bậc hai và khảo sát cực trị nhiều biến.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dang-song-tuyen-tinh-va-dang-toan-phuong/dang-song-tuyen-tinh-dang-toan-phuong-va-ma-tran',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dang-song-tuyen-tinh-va-dang-toan-phuong/dang-song-tuyen-tinh-dang-toan-phuong-va-ma-tran',
  },
  {
    id: 'dstt-luat-quan-tinh-sylvester',
    slug: 'luat-quan-tinh-sylvester',
    term: 'Luật quán tính & Tiêu chuẩn Sylvester',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'luat quan tinh',
      'luật quán tính',
      'tieu chuan sylvester',
      'tiêu chuẩn sylvester',
      'xac dinh duong',
      'xác định dương',
      'sylvester criterion',
      'law of inertia',
    ],
    symbol: '\\Delta_k > 0',
    formula:
      'q \\text{ xác định dương} \\iff \\Delta_1 > 0,\\; \\Delta_2 > 0,\\; \\dots,\\; \\Delta_n > 0',
    nameVi: 'Luật quán tính & Tiêu chuẩn Sylvester',
    name: 'Luật quán tính & Tiêu chuẩn Sylvester',
    nameEn: "Sylvester's Law of Inertia & Criterion",
    englishName: "Sylvester's Law of Inertia and Criterion",
    brief:
      'Luật quán tính khẳng định chỉ số quán tính dương $p$ và âm $q$ của dạng toàn phương thực không phụ thuộc cách đưa về dạng chính tắc. Theo tiêu chuẩn Sylvester, $q$ xác định dương khi và chỉ khi mọi định thức con chính góc trên trái $\\Delta_k > 0$ ($k = 1, \\dots, n$).',
    intuition:
      'Kiểm tra nhanh tính xác định dương của ma trận đối xứng (cũng là điều kiện tích vô hướng hoặc cực tiểu địa phương) mà không cần tìm trị riêng.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/dang-song-tuyen-tinh-va-dang-toan-phuong/dang-chinh-tac-luat-quan-tinh-va-tieu-chuan-sylvester',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/dang-song-tuyen-tinh-va-dang-toan-phuong/dang-chinh-tac-luat-quan-tinh-va-tieu-chuan-sylvester',
  },
  {
    id: 'dstt-gram-schmidt',
    slug: 'gram-schmidt',
    term: 'Thuật toán trực chuẩn hóa Gram–Schmidt',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'gram-schmidt',
      'gram schmidt',
      'truc chuan hoa',
      'trực chuẩn hóa',
      'truc giao hoa',
      'trực giao hóa',
      'gram-schmidt process',
    ],
    symbol: 'e_k = \\frac{v_k}{\\|v_k\\|}',
    formula:
      'v_k = u_k - \\sum_{j=1}^{k-1} \\frac{\\langle u_k, v_j \\rangle}{\\|v_j\\|^2} v_j,\\quad e_k = \\frac{v_k}{\\|v_k\\|}',
    nameVi: 'Thuật toán trực chuẩn hóa Gram–Schmidt',
    name: 'Trực chuẩn hóa Gram–Schmidt',
    nameEn: 'Gram–Schmidt Orthonormalization Process',
    englishName: 'Gram–Schmidt Process',
    brief:
      'Quy trình truy hồi biến đổi một hệ vectơ độc lập tuyến tính $\\{u_1, \\dots, u_m\\}$ trong không gian Euclide thành hệ trực giao $\\{v_1, \\dots, v_m\\}$ rồi chia cho chuẩn để thu được cơ sở trực chuẩn $\\{e_1, \\dots, e_m\\}$ cùng bao tuyến tính.',
    intuition:
      'Ở mỗi bước, trừ đi hình chiếu của vectơ mới lên các phương đã trực giao trước đó — đảm bảo phần còn lại vuông góc hoàn toàn với mọi vectơ đi trước.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/khong-gian-euclide-truc-giao-va-gram-schmidt',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/khong-gian-euclide-truc-giao-va-gram-schmidt',
  },
  {
    id: 'dstt-hinh-chieu-phan-bu-truc-giao',
    slug: 'hinh-chieu-phan-bu-truc-giao',
    term: 'Hình chiếu trực giao & Phần bù trực giao',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'hinh chieu truc giao',
      'hình chiếu trực giao',
      'phan bu truc giao',
      'phần bù trực giao',
      'orthogonal projection',
      'orthogonal complement',
      'L^\\perp',
    ],
    symbol: 'E = L \\oplus L^\\perp',
    formula:
      'x = \\operatorname{pr}_L(x) + h,\\quad \\operatorname{pr}_L(x) = \\sum_{i=1}^{k} \\langle x, e_i \\rangle e_i,\\; h \\in L^\\perp',
    nameVi: 'Hình chiếu trực giao & Phần bù trực giao',
    name: 'Hình chiếu & Phần bù trực giao',
    nameEn: 'Orthogonal Projection & Complement',
    englishName: 'Orthogonal Projection and Orthogonal Complement',
    brief:
      'Phần bù trực giao $L^\\perp = \\{y \\in E : \\langle y, u \\rangle = 0,\\; \\forall u \\in L\\}$ phân hoạch không gian Euclide hữu hạn chiều thành $E = L \\oplus L^\\perp$. Hình chiếu trực giao $\\operatorname{pr}_L(x)$ là vectơ gần $x$ nhất trong $L$.',
    intuition:
      'Là mở rộng trực tiếp của phép hạ đường vuông góc trong hình học sơ cấp, đồng thời là nguyên lý toán học của phương pháp bình phương tối thiểu.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/co-so-truc-chuan-hinh-chieu-va-ma-tran-truc-giao',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/co-so-truc-chuan-hinh-chieu-va-ma-tran-truc-giao',
  },
  {
    id: 'dstt-cheo-hoa-truc-giao',
    slug: 'cheo-hoa-truc-giao',
    term: 'Ma trận trực giao & Chéo hóa trực giao',
    subject: 'dai-so-tuyen-tinh',
    courseId: 'dai-so-tuyen-tinh',
    courseName: 'Đại số tuyến tính',
    patterns: [
      'cheo hoa truc giao',
      'chéo hóa trực giao',
      'ma tran truc giao',
      'ma trận trực giao',
      'dinh ly pho',
      'định lý phổ',
      'orthogonal matrix',
      'orthogonal diagonalization',
      'P^T A P = D',
    ],
    symbol: 'P^T A P = D',
    formula:
      'P^T P = I_n \\quad (P^{-1} = P^T),\\quad A^T = A \\iff \\exists P \\text{ trực giao} : P^T A P = D',
    nameVi: 'Ma trận trực giao & Chéo hóa trực giao',
    name: 'Chéo hóa trực giao',
    nameEn: 'Orthogonal Matrix & Orthogonal Diagonalization',
    englishName: 'Orthogonal Matrix and Orthogonal Diagonalization',
    brief:
      'Ma trận thực $P$ trực giao khi $P^T P = I_n$ (các cột lập thành cơ sở trực chuẩn của $\\mathbb{R}^n$). Theo Định lý phổ thực, ma trận $A$ chéo hóa trực giao được ($P^T A P = D$) khi và chỉ khi $A$ đối xứng thực ($A^T = A$).',
    intuition:
      'Mọi dạng toàn phương thực đều đưa được về dạng chính tắc chỉ bằng một phép quay/đối xứng trục tọa độ trực chuẩn mà không làm biến dạng độ dài hay góc.',
    relatedLesson:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/cheo-hoa-truc-giao-va-phep-bien-doi-truc-giao-doi-xung',
    lessonUrl:
      '/mon-hoc/dai-so-tuyen-tinh/khong-gian-euclide-va-cheo-hoa-truc-giao/cheo-hoa-truc-giao-va-phep-bien-doi-truc-giao-doi-xung',
  },
];
