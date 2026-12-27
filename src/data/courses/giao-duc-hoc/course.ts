import type { CompiledLessonModule } from '@/content-runtime/loader';
import { createElement, type FC } from 'react';
import { GOOGLE_DRIVE_DOCS_URL } from '@/shared/config/routes';
import { GIAO_DUC_HOC_SUBJECT } from './metadata';

export { GIAO_DUC_HOC_SUBJECT };

// ============================================================================
// 0. SIÊU DỮ LIỆU ĐỀ CƯƠNG CHI TIẾT HỌC PHẦN EDUC2802 (K50-51) & HỆ THỐNG 9 CLO
// ============================================================================

export interface Educ2802CloItem {
  readonly code: string;
  readonly group: 'Kiến thức' | 'Kỹ năng' | 'Mức tự chủ và trách nhiệm';
  readonly description: string;
  readonly chapters: string;
}

export const EDUC2802_SYLLABUS_META = {
  courseName: 'Giáo dục học',
  courseCode: 'EDUC2802',
  cohort: 'K50–51',
  credits: '04 tín chỉ',
  classHours: '80 tiết trên lớp (40 Lý thuyết, 20 Thảo luận, 20 Thực hành)',
  selfStudyHours: '120 giờ tự học',
  structureSummary: '5 Chương Lý thuyết & 3 Bài Thực hành Nghiệp vụ',
  textbookTitle: 'Giáo trình Giáo dục học — Trường Đại học Sư phạm Thành phố Hồ Chí Minh (HCMUE)',
} as const;

export const EDUC2802_CLOS: readonly Educ2802CloItem[] = [
  {
    code: 'CLO1',
    group: 'Kiến thức',
    description:
      'Trình bày và phân tích được các kiến thức nền tảng về hoạt động sư phạm, nhân cách người giáo viên và những vấn đề chung của khoa học Giáo dục học.',
    chapters: 'Chương 1, Chương 2',
  },
  {
    code: 'CLO2',
    group: 'Kiến thức',
    description:
      'Xác định được yêu cầu về phẩm chất, năng lực theo Chuẩn nghề nghiệp giáo viên phổ thông (Thông tư 20/2018/TT-BGDĐT) và định hướng phát triển nghề nghiệp giáo viên.',
    chapters: 'Chương 1',
  },
  {
    code: 'CLO3',
    group: 'Kiến thức',
    description:
      'Phân tích được bản chất hiện tượng xã hội của giáo dục, mục đích, nguyên lí giáo dục Việt Nam và khái quát hệ thống giáo dục phổ thông theo Luật Giáo dục 2019 & CT GDPT 2018.',
    chapters: 'Chương 2, Chương 3',
  },
  {
    code: 'CLO4',
    group: 'Kỹ năng',
    description:
      'Vận dụng được bản chất, đặc điểm, hệ thống 6 nguyên tắc, cấu trúc thành tố, phương pháp và hình thức đánh giá hoạt động giáo dục ở nhà trường phổ thông.',
    chapters: 'Chương 3, Thực hành 1',
  },
  {
    code: 'CLO5',
    group: 'Kỹ năng',
    description:
      'Phân tích và giải quyết hiệu quả các tình huống giáo dục thực tiễn ở trường phổ thông theo đúng quy trình 5 bước chuẩn mực.',
    chapters: 'Chương 3, Thực hành 1',
  },
  {
    code: 'CLO6',
    group: 'Kỹ năng',
    description:
      'Thực hiện được chức năng, nhiệm vụ của người giáo viên chủ nhiệm lớp; tìm hiểu học sinh, xây dựng tập thể học sinh tự quản và phối hợp các lực lượng giáo dục.',
    chapters: 'Chương 4, Thực hành 2',
  },
  {
    code: 'CLO7',
    group: 'Kỹ năng',
    description:
      'Thiết kế được kế hoạch giáo dục lớp chủ nhiệm theo quy trình 6 bước, kịch bản tiết Sinh hoạt lớp và xây dựng môi trường lớp học an toàn, lành mạnh.',
    chapters: 'Chương 4, Thực hành 2',
  },
  {
    code: 'CLO8',
    group: 'Mức tự chủ và trách nhiệm',
    description:
      'Phân tích được bản chất, mục tiêu năng lực đặc thù, 4 mạch nội dung, phương thức, loại hình tổ chức và đánh giá kết quả Hoạt động trải nghiệm, hướng nghiệp.',
    chapters: 'Chương 5, Thực hành 3',
  },
  {
    code: 'CLO9',
    group: 'Mức tự chủ và trách nhiệm',
    description:
      'Thiết kế và tổ chức được kế hoạch chủ đề Hoạt động trải nghiệm, hướng nghiệp ở trường trung học với tinh thần trách nhiệm, đạo đức nghề nghiệp và tự chủ chuyên môn.',
    chapters: 'Chương 5, Thực hành 3',
  },
];

// ============================================================================
// 1. DANH MỤC 20 TÀI LIỆU HỌC PHẦN & VĂN BẢN PHÁP QUY SƯ PHẠM (EDUC2802)
// ============================================================================

export interface PedagogyDocument {
  readonly id: string;
  readonly title: string;
  readonly category: 'curriculum' | 'legal' | 'handbook' | string;
  readonly categoryLabel: string;
  readonly path: string;
  readonly url?: string;
  readonly filename: string;
  readonly description: string;
  readonly badge: string;
  readonly pages?: string;
  readonly size?: string;
}

export const PEDAGOGY_DOCUMENTS: readonly PedagogyDocument[] = [
  // Nhóm 1: Giáo trình & Đề cương chính thức EDUC2802
  {
    id: 'gt-gdh-hcmue',
    title: 'Giáo trình Giáo dục học HCMUE (Chính thức)',
    category: 'curriculum',
    categoryLabel: 'Giáo trình chuẩn',
    path: 'https://drive.google.com/file/d/1Jc3J6XZd7HKHOCsJu9w6C84FIsCNS3iM/view?usp=drive_link',
    url: 'https://drive.google.com/file/d/1Jc3J6XZd7HKHOCsJu9w6C84FIsCNS3iM/view?usp=drive_link',
    filename: 'Giao_trinh_GDH_HCMUE.pdf',
    size: '84.3 MB',
    description:
      'Giáo trình chính thức của Trường ĐH Sư phạm TP.HCM (Tr. 1–124). Hệ thống hóa 5 chương lý thuyết: Hoạt động sư phạm & nhân cách GV, Những vấn đề chung của GDH, Lý luận HĐGD ở trường phổ thông, Công tác GVCN lớp và Tổ chức Hoạt động trải nghiệm, hướng nghiệp.',
    badge: 'HCMUE Official',
    pages: 'Tr. 1–124 (5 Chương)',
  },
  {
    id: 'gioi-thieu-hp-gdh',
    title: 'Đề cương chi tiết học phần Giáo dục học',
    category: 'curriculum',
    categoryLabel: 'Đề cương học phần',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Chi tiết học phần Giáo dục học (K50-51).pdf',
    size: '871 KB',
    description:
      'Đề cương chi tiết học phần Giáo dục học (K50-51): 04 tín chỉ (80 tiết trên lớp: 40 Lý thuyết, 20 Thảo luận, 20 Thực hành; 120 giờ tự học), hệ thống 9 chuẩn đầu ra (CLO1–CLO9) và ma trận đánh giá học phần.',
    badge: '04 Tín chỉ · Đề cương',
    pages: 'Đề cương K50–51',
  },

  // Nhóm 2: Hệ thống Văn bản Quy phạm Pháp luật Giáo dục
  {
    id: 'luat-giao-duc-2019',
    title: 'Luật Giáo dục 2019 (Luật số 43/2019/QH14)',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Luat_Giao_duc_2019.pdf',
    size: '5.1 MB',
    description:
      'Đạo luật nền tảng quy định mục tiêu, tính chất, nguyên lí giáo dục (Điều 2, 3); hệ thống giáo dục quốc dân; mục tiêu giáo dục phổ thông (Điều 29); vị trí, chuẩn trình độ và nhiệm vụ nhà giáo (Điều 66, 67, 69, 70, 72).',
    badge: 'Luật số 43/2019',
  },
  {
    id: 'du-thao-luat-nha-giao',
    title: 'Dự thảo Luật Nhà giáo',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Luat_Nha_giao.pdf',
    size: '888 KB',
    description:
      'Cập nhật định hướng chính sách mới nhất về vị thế pháp lý, chuẩn nghề nghiệp, quyền tự chủ chuyên môn, chế độ đãi ngộ và đạo đức nghề nghiệp của đội ngũ nhà giáo.',
    badge: 'Dự thảo Quốc hội',
  },
  {
    id: 'ct-gdpt-2018-tong-the',
    title: 'Chương trình GDPT 2018 Tổng thể (Thông tư 32/2018/TT-BGDĐT)',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'CT_GDPT_2018_Tong_the.pdf',
    size: '563 KB',
    description:
      'Chương trình giáo dục phổ thông tổng thể ban hành kèm Thông tư 32/2018/TT-BGDĐT: quy định 5 phẩm chất chủ yếu, 10 năng lực cốt lõi và kế hoạch giáo dục 2 giai đoạn (Giáo dục cơ bản & Giáo dục định hướng nghề nghiệp).',
    badge: 'Thông tư 32/2018',
  },
  {
    id: 'ct-hoat-dong-trai-nghiem',
    title: 'Chương trình Hoạt động trải nghiệm và HĐTN, hướng nghiệp 2018',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'CT_Hoat_dong_trai_nghiem.pdf',
    size: '465 KB',
    description:
      'Quy chuẩn hoạt động giáo dục bắt buộc (105 tiết/năm học): 3 năng lực đặc thù (Thích ứng với cuộc sống, Thiết kế và tổ chức hoạt động, Định hướng nghề nghiệp), 4 mạch nội dung và 4 loại hình tổ chức.',
    badge: 'CT HĐTN 2018',
  },
  {
    id: 'dieu-le-truong-trung-hoc-tt32',
    title: 'Điều lệ trường THCS, THPT và trường phổ thông có nhiều cấp học (TT 32/2020)',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Dieu_le_truong_trung_hoc_TT32.pdf',
    size: '13.3 MB',
    description:
      'Quy định cơ cấu tổ chức bộ máy nhà trường phổ thông, nhiệm vụ và quyền hạn của giáo viên bộ môn, giáo viên chủ nhiệm (Điều 27, 29, 30, 31) và khen thưởng, kỷ luật học sinh (Điều 38).',
    badge: 'Thông tư 32/2020',
  },
  {
    id: 'chuan-nghe-nghiep-gv-tt20',
    title: 'Chuẩn nghề nghiệp giáo viên phổ thông (Thông tư 20/2018/TT-BGDĐT)',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Chuan_nghe_nghiep_GV_TT20.pdf',
    size: '11.8 MB',
    description:
      'Hệ thống 5 tiêu chuẩn và 15 tiêu chí đánh giá chuẩn nghề nghiệp giáo viên cơ sở giáo dục phổ thông theo 3 mức (Đạt, Khá, Tốt): Phẩm chất nhà giáo, Phát triển chuyên môn nghiệp vụ, Xây dựng môi trường GD, Phối hợp gia đình - xã hội, Ngoại ngữ & CNTT.',
    badge: 'Thông tư 20/2018',
  },
  {
    id: 'tt17-sua-doi-ctgdpt',
    title: 'Thông tư 17/2025 Sửa đổi CT GDPT & Quy chế đánh giá TT 27/2020, TT 22/2021',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'TT17_Sua_doi_CTGDPT.pdf',
    size: '8.2 MB',
    description:
      'Cập nhật sửa đổi Chương trình GDPT và quy định đánh giá học sinh Tiểu học (Thông tư 27/2020/TT-BGDĐT), đánh giá kết quả rèn luyện và học tập của học sinh THCS, THPT (Thông tư 22/2021/TT-BGDĐT).',
    badge: 'TT 27 & TT 22',
  },
  {
    id: 'doc-chien-luoc-phat-trien-gd',
    title: 'Chiến lược phát triển giáo dục Việt Nam & Khung cơ cấu QĐ 1981/QĐ-TTg',
    category: 'legal',
    categoryLabel: 'Văn bản pháp quy',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Chien_luoc_phat_trien_giao_duc.pdf',
    size: '1.1 MB',
    description:
      'Định hướng chiến lược phát triển giáo dục và Khung cơ cấu hệ thống giáo dục quốc dân theo Quyết định 1981/QĐ-TTg của Thủ tướng Chính phủ.',
    badge: 'QĐ 1981/QĐ-TTg',
  },

  // Nhóm 3: Tài liệu Bồi dưỡng Mô đun 2, Cẩm nang Sư phạm & Công cụ Nghiên cứu
  {
    id: 'doc-hdtn-thcs-modun-2',
    title: 'Tài liệu bồi dưỡng giáo viên cốt cán Mô đun 2 THCS',
    category: 'handbook',
    categoryLabel: 'Tài liệu Mô đun 2',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: '11.HDTN_tai-lieu-THCS_9.10.20.20-24h.pdf',
    size: '2.2 MB',
    description:
      'Tài liệu bồi dưỡng giáo viên cốt cán Mô đun 2 cấp THCS: Sử dụng phương pháp dạy học và giáo dục phát triển phẩm chất, năng lực học sinh trong Hoạt động trải nghiệm, hướng nghiệp.',
    badge: 'Mô đun 2 THCS',
  },
  {
    id: 'doc-hdtn-thpt-modun-2',
    title: 'Tài liệu bồi dưỡng giáo viên cốt cán Mô đun 2 THPT',
    category: 'handbook',
    categoryLabel: 'Tài liệu Mô đun 2',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: '12.HDTN_tai-lieu-THPT_9.10.20-24h.pdf',
    size: '2.4 MB',
    description:
      'Tài liệu bồi dưỡng giáo viên cốt cán Mô đun 2 cấp THPT: Tổ chức các phương thức trải nghiệm và thiết kế kế hoạch chủ đề Hoạt động trải nghiệm, hướng nghiệp cấp THPT.',
    badge: 'Mô đun 2 THPT',
  },
  {
    id: 'doc-hdtnhn-thcs-modun-4',
    title: 'Tài liệu Mô đun 4 HĐTN, HN cấp THCS',
    category: 'handbook',
    categoryLabel: 'Cẩm nang & Nghiên cứu',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'HDTNHN_THCS_Modun_4.pdf',
    size: '2.5 MB',
    description:
      'Tài liệu tập huấn Bộ GD&ĐT: Xây dựng kế hoạch giáo dục nhà trường và kế hoạch tổ chức Hoạt động trải nghiệm, hướng nghiệp cấp THCS.',
    badge: 'Mô đun 4 THCS',
  },
  {
    id: 'doc-hdtnhn-thpt-modun-4',
    title: 'Tài liệu Mô đun 4 HĐTN, HN cấp THPT',
    category: 'handbook',
    categoryLabel: 'Cẩm nang & Nghiên cứu',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'HDTNHN_THPT_Modun_4.pdf',
    size: '2.5 MB',
    description:
      'Tài liệu tập huấn Bộ GD&ĐT: Xây dựng kế hoạch tổ chức Hoạt động trải nghiệm, hướng nghiệp phát triển phẩm chất, năng lực học sinh cấp THPT.',
    badge: 'Mô đun 4 THPT',
  },
  {
    id: 'doc-phuong-thuc-to-chuc-hdtn',
    title: 'Phương thức tổ chức Hoạt động trải nghiệm ở trường phổ thông',
    category: 'handbook',
    categoryLabel: 'Cẩm nang & Nghiên cứu',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Phuong_thuc_to_chuc_HDTN.pdf',
    size: '745 KB',
    description:
      'Hệ thống hóa 4 nhóm phương thức tổ chức HĐTN (Khám phá, Thể nghiệm - tương tác, Cống hiến, Nghiên cứu) và quy trình chi tiết từng phương pháp.',
    badge: 'Phương thức HĐTN',
  },
  {
    id: 'doc-quy-trinh-thiet-ke-chu-de-hdtn',
    title: 'Quy trình thiết kế kế hoạch chủ đề tổ chức HĐTN, hướng nghiệp',
    category: 'handbook',
    categoryLabel: 'Cẩm nang & Nghiên cứu',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Quy_trinh_thiet_ke_chu_de_HDTN.pdf',
    size: '646 KB',
    description:
      'Hướng dẫn quy trình thiết kế kế hoạch chủ đề HĐTN, hướng nghiệp theo chuỗi hoạt động Khám phá – Kết nối – Thực hành/Luyện tập – Vận dụng/Mở rộng.',
    badge: 'Thiết kế Chủ đề',
  },
  {
    id: 'ky-luat-tich-cuc',
    title: 'Cẩm nang Phương pháp Giáo dục Kỷ luật tích cực',
    category: 'handbook',
    categoryLabel: 'Nghiệp vụ thực hành',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Ky_luat_tich_cuc.pdf',
    size: '233 KB',
    description:
      'Hệ thống giải pháp giáo dục kỷ luật tích cực trong công tác chủ nhiệm lớp, thay thế hình phạt xúc phạm nhân phẩm bằng sự tôn trọng, khích lệ và tự chịu trách nhiệm.',
    badge: 'Kỷ luật tích cực',
  },
  {
    id: 'thang-bloom',
    title: 'Thang đo nhận thức Bloom trong thiết kế mục tiêu giáo dục',
    category: 'handbook',
    categoryLabel: 'Công cụ đánh giá',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Thang_Bloom.pdf',
    size: '326 KB',
    description:
      '6 mức độ nhận thức của Bloom ứng dụng trong việc xác định yêu cầu cần đạt và thiết kế công cụ đánh giá hoạt động giáo dục.',
    badge: 'Bloom Taxonomy',
  },
  {
    id: 'tra-cuu-nghe-ilo',
    title: 'Sách tra cứu nghề nghiệp (Phân loại chuẩn ILO)',
    category: 'handbook',
    categoryLabel: 'Tư vấn hướng nghiệp',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Tra_cuu_nghe_ILO.pdf',
    size: '1.5 MB',
    description:
      'Danh mục và bản đồ nghề nghiệp chuẩn quốc tế ILO phục vụ mạch nội dung Hoạt động hướng nghiệp ở cấp THCS và THPT.',
    badge: 'Tiêu chuẩn ILO',
  },
  {
    id: 'nghien-cuu-su-pham-bo-tro',
    title: 'Tài liệu Phương pháp nghiên cứu khoa học Giáo dục học',
    category: 'handbook',
    categoryLabel: 'Nghiên cứu khoa học',
    path: GOOGLE_DRIVE_DOCS_URL,
    url: GOOGLE_DRIVE_DOCS_URL,
    filename: 'Nghien_cuu_su_pham_bo_tro.pdf',
    size: '276 KB',
    description:
      'Hệ thống 3 nhóm phương pháp nghiên cứu Giáo dục học (Nghiên cứu lý luận, Nghiên cứu thực tiễn, Thống kê toán học) và quy trình 8 bước nghiên cứu khoa học của học sinh.',
    badge: 'NCKH Giáo dục',
  },
];

export const documents = PEDAGOGY_DOCUMENTS;

// ============================================================================
// 2. MA TRẬN 6 NGUYÊN TẮC HOẠT ĐỘNG GIÁO DỤC (GIÁO TRÌNH HCMUE TR. 43–47)
// ============================================================================

export interface EducationalPrinciple {
  readonly id: number;
  readonly name: string;
  readonly essence: string;
  readonly requirements: readonly string[];
  readonly commonPitfalls: readonly string[];
  readonly caseExample: string;
}

export const EDUCATIONAL_PRINCIPLES: readonly EducationalPrinciple[] = [
  {
    id: 1,
    name: 'Nguyên tắc đảm bảo tính mục đích trong hoạt động giáo dục',
    essence:
      'Mọi hoạt động giáo dục ở nhà trường phổ thông phải quán triệt và hướng tới mục tiêu phát triển toàn diện phẩm chất và năng lực người học theo Luật Giáo dục 2019 và Chương trình GDPT 2018 (Giáo trình HCMUE tr. 43–44).',
    requirements: [
      'Xác định rõ mục tiêu phẩm chất và năng lực cần hình thành cho học sinh trước khi tổ chức bất kỳ hoạt động giáo dục nào.',
      'Lựa chọn nội dung, phương pháp và hình thức tổ chức phù hợp với mục tiêu đã xác định.',
      'Chuyển hóa mục tiêu giáo dục từ bên ngoài thành mục tiêu tự giáo dục, tự rèn luyện có ý thức của chính học sinh.',
    ],
    commonPitfalls: [
      'Tổ chức hoạt động chạy theo phong trào hình thức, chỉ chú trọng vui chơi bề nổi mà bỏ quên mục tiêu giáo dục nhân cách.',
      'Áp đặt mục tiêu hành chính một chiều khiến học sinh tham gia đối phó, thụ động.',
    ],
    caseExample:
      'Khi tổ chức hoạt động lao động vệ sinh trường lớp, giáo viên không chỉ kiểm tra bề mặt sạch sẽ mà định hướng để học sinh hình thành phẩm chất chăm chỉ, trách nhiệm và tôn trọng giá trị lao động.',
  },
  {
    id: 2,
    name: 'Nguyên tắc hoạt động giáo dục gắn với đời sống, với thực tiễn xã hội',
    essence:
      'Hoạt động giáo dục phải gắn kết chặt chẽ với đời sống thực tiễn kinh tế, văn hóa, xã hội của đất nước và địa phương, thực hiện nguyên lí học đi đôi với hành, lí luận gắn liền với thực tiễn (Giáo trình HCMUE tr. 44).',
    requirements: [
      'Đưa các vấn đề thời sự, thực tiễn cuộc sống và văn hóa địa phương vào nội dung sinh hoạt giáo dục.',
      'Tổ chức cho học sinh trực tiếp tham gia các hoạt động lao động công ích, tình nguyện cộng đồng và trải nghiệm nghề nghiệp.',
      'Hướng dẫn học sinh vận dụng chuẩn mực đạo đức, pháp luật đã học để giải quyết các tình huống thực tế.',
    ],
    commonPitfalls: [
      'Thuyết giảng đạo đức khép kín, giáo điều, tách rời môi trường sống thực tế và tâm lý thời đại của học sinh.',
      'Tổ chức hoạt động xa rời điều kiện thực tiễn của địa phương và khả năng tham gia của học sinh.',
    ],
    caseExample:
      'Tổ chức chủ đề giáo dục văn hóa giao thông và văn minh không gian mạng gắn trực tiếp với các tình huống học sinh đang gặp hàng ngày tại cổng trường và trên mạng xã hội.',
  },
  {
    id: 3,
    name: 'Nguyên tắc đảm bảo sự thống nhất giữa ý thức và hành vi trong hoạt động giáo dục',
    essence:
      'Nhân cách học sinh chỉ thực sự hình thành khi nhận thức đúng đắn về chuẩn mực xã hội chuyển hóa thành niềm tin nội tâm và biểu hiện nhất quán qua hành vi, thói quen ứng xử hàng ngày (Giáo trình HCMUE tr. 44–45).',
    requirements: [
      'Kết hợp chặt chẽ giữa việc nâng cao nhận thức, bồi dưỡng tình cảm với việc tổ chức cho học sinh luyện tập hành vi thực tế.',
      'Tạo lập môi trường rèn luyện thường xuyên để hành vi đúng đắn lặp đi lặp lại thành thói quen bền vững.',
      'Khắc phục tình trạng học sinh nói đúng lý thuyết đạo đức nhưng hành xử ngược lại trong đời sống.',
    ],
    commonPitfalls: [
      'Chỉ dừng lại ở việc giảng giải lý thuyết suông mà thiếu tổ chức hoạt động để học sinh rèn luyện hành vi.',
      'Chỉ ép buộc học sinh làm theo mệnh lệnh bên ngoài mà không giải thích để các em hiểu và đồng tình về mặt nhận thức.',
    ],
    caseExample:
      'Trong chủ đề "Tôn trọng sự khác biệt", giáo viên không chỉ thảo luận khái niệm mà còn thiết lập quy tắc ứng xử lắng nghe, không phán xét ngay trong các hoạt động nhóm hàng ngày của lớp.',
  },
  {
    id: 4,
    name: 'Nguyên tắc giáo dục trong tập thể và bằng tập thể',
    essence:
      'Tập thể học sinh vừa là môi trường, vừa là phương tiện giáo dục hữu hiệu. Dư luận tập thể lành mạnh và hệ thống tự quản giúp điều chỉnh hành vi cá nhân một cách tự nhiên, sâu sắc (Giáo trình HCMUE tr. 45).',
    requirements: [
      'Xây dựng tập thể lớp đoàn kết, có mục tiêu chung, có kỷ cương dân chủ và dư luận tập thể lành mạnh.',
      'Phát huy năng lực tự quản của đội ngũ cán bộ lớp và sự tương trợ giữa các thành viên.',
      'Kết hợp tác động trực tiếp của giáo viên với tác động song hành thông qua tập thể học sinh.',
    ],
    commonPitfalls: [
      'Giáo viên làm thay toàn bộ công việc của ban cán sự lớp, biến tập thể thành đám đông thụ động.',
      'Sử dụng áp lực số đông để phê phán nặng nề, cô lập hoặc xúc phạm cá nhân học sinh mắc lỗi.',
    ],
    caseExample:
      'Khi lớp có học sinh gặp khó khăn trong học tập và hòa nhập, GVCN hướng dẫn các tổ học tập phân công đôi bạn cùng tiến đồng hành hỗ trợ thay vì chỉ phê bình cá nhân trước lớp.',
  },
  {
    id: 5,
    name: 'Nguyên tắc tôn trọng nhân cách học sinh kết hợp với yêu cầu hợp lí',
    essence:
      'Tôn trọng phẩm giá, quyền lợi và tiềm năng của học sinh là cơ sở tạo dựng niềm tin sư phạm; đồng thời đặt ra những yêu cầu vừa sức, nâng dần mức độ để thúc đẩy học sinh vươn lên (Giáo trình HCMUE tr. 45–46).',
    requirements: [
      'Lắng nghe, thấu cảm, bảo vệ danh dự và tuyệt đối không có hành vi xúc phạm nhân phẩm, thân thể học sinh.',
      'Luôn tin tưởng vào khả năng hướng thiện và tiến bộ của mọi học sinh, kể cả học sinh đang vi phạm kỷ luật.',
      'Đưa ra hệ thống yêu cầu rõ ràng, công bằng, vừa sức và kiên trì hướng dẫn học sinh hoàn thành.',
    ],
    commonPitfalls: [
      'Buông lỏng kỷ luật, chiều chuộng dễ dãi hoặc bỏ mặc học sinh dưới danh nghĩa tôn trọng tự do cá nhân.',
      'Độc đoán, áp đặt yêu cầu quá cao vượt khả năng hoặc dùng lời lẽ miệt thị khi học sinh chưa đạt yêu cầu.',
    ],
    caseExample:
      'Khi học sinh vi phạm nội quy, giáo viên mời em trao đổi riêng với thái độ điềm tĩnh, lắng nghe nguyên nhân, khẳng định niềm tin vào sự sửa đổi của em và cùng thống nhất cam kết khắc phục cụ thể.',
  },
  {
    id: 6,
    name: 'Nguyên tắc đảm bảo tính hệ thống, kế thừa và phù hợp đặc điểm cá nhân học sinh',
    essence:
      'Hoạt động giáo dục phải được tiến hành liên tục, đồng bộ giữa các lực lượng giáo dục (Nhà trường - Gia đình - Xã hội), đồng thời sát hợp với đặc điểm tâm sinh lí lứa tuổi và hoàn cảnh cá nhân từng học sinh (Giáo trình HCMUE tr. 46–47).',
    requirements: [
      'Thiết kế hoạt động giáo dục có tính kế thừa theo từng cấp học, năm học và thống nhất yêu cầu giữa các lực lượng giáo dục.',
      'Nắm vững đặc điểm tâm sinh lí lứa tuổi học sinh Tiểu học, THCS, THPT để chọn phương thức tác động thích hợp.',
      'Tìm hiểu kỹ hoàn cảnh gia đình, khí chất, năng lực và nhu cầu riêng để cá biệt hóa biện pháp giáo dục.',
    ],
    commonPitfalls: [
      'Tổ chức giáo dục ngắt quãng, thiếu sự phối hợp thống nhất giữa giáo viên chủ nhiệm, giáo viên bộ môn và cha mẹ học sinh.',
      'Áp dụng máy móc một biện pháp xử lí giống hệt nhau cho mọi học sinh có tính cách và hoàn cảnh khác nhau.',
    ],
    caseExample:
      'Với học sinh trầm tính và có hoàn cảnh gia đình nhạy cảm, giáo viên lựa chọn hình thức khích lệ riêng tư và giao nhiệm vụ vừa sức trước khi khuyến khích em phát biểu trước đám đông.',
  },
];

// ============================================================================
// 3. NGÂN HÀNG 20 TÌNH HUỐNG SƯ PHẠM VÀ QUY TRÌNH 5 BƯỚC XỬ LÝ KHOA HỌC
// ============================================================================

export interface PedagogicalCaseStudy {
  readonly id: number;
  readonly title: string;
  readonly context: string;
  readonly question: string;
  readonly principlesApplied: readonly string[];
  readonly solutionSteps: readonly {
    readonly step: number;
    readonly title: string;
    readonly content: string;
  }[];
  readonly pitfallsToAvoid: readonly string[];
  readonly coreLesson: string;
}

export type PedagogyChapterNumber = 1 | 2 | 3 | 4 | 5 | 6;

let cachedCaseStudiesPromise: Promise<readonly PedagogicalCaseStudy[]> | null = null;

/**
 * Nạp lazy ngân hàng 20 tình huống sư phạm (chỉ tải `chapter-6` + `gdhPracticalData` khi cần).
 */
export function loadPedagogyCaseStudies(): Promise<readonly PedagogicalCaseStudy[]> {
  if (!cachedCaseStudiesPromise) {
    cachedCaseStudiesPromise = import('./chapter-6').then((mod) => mod.PEDAGOGICAL_20_CASE_STUDIES);
  }
  return cachedCaseStudiesPromise;
}

// ============================================================================
// 4. TRÌNH NẠP BÀI HỌC SƯ PHẠM ĐỘNG (DYNAMIC PEDAGOGY LESSON LOADER)
// ============================================================================

function resolvePedagogyChapterNumber(lessonId: string): {
  readonly chapterNumber: PedagogyChapterNumber | null;
  readonly lessonItem: (typeof GIAO_DUC_HOC_SUBJECT.chapters)[number]['lessons'][number] | null;
} {
  for (const chapter of GIAO_DUC_HOC_SUBJECT.chapters) {
    for (const lesson of chapter.lessons) {
      if (lesson.id === lessonId || lesson.slug === lessonId || lesson.aliases.includes(lessonId)) {
        const chapterNum = chapter.number as PedagogyChapterNumber;
        return { chapterNumber: chapterNum, lessonItem: lesson };
      }
    }
  }

  // Fallback theo tiền tố định danh legacy của học phần Giáo dục học
  if (lessonId.startsWith('gdh-th-') || lessonId.startsWith('thuc-hanh-')) {
    return { chapterNumber: 6, lessonItem: null };
  }
  const chapterPrefixMatch = lessonId.match(/^gdh-c([1-6])-/);
  if (chapterPrefixMatch?.[1]) {
    return {
      chapterNumber: Number(chapterPrefixMatch[1]) as PedagogyChapterNumber,
      lessonItem: null,
    };
  }

  return { chapterNumber: null, lessonItem: null };
}

/**
 * Nạp lazy đúng module chương của Giáo dục học theo số chương (1..6).
 */
export async function loadPedagogyChapterLessonModule(
  chapterNumber: PedagogyChapterNumber,
  lessonId: string,
): Promise<CompiledLessonModule | null> {
  switch (chapterNumber) {
    case 1:
      return (await import('./chapter-1')).getChapter1LessonModule(lessonId);
    case 2:
      return (await import('./chapter-2')).getChapter2LessonModule(lessonId);
    case 3:
      return (await import('./chapter-3')).getChapter3LessonModule(lessonId);
    case 4:
      return (await import('./chapter-4')).getChapter4LessonModule(lessonId);
    case 5:
      return (await import('./chapter-5')).getChapter5LessonModule(lessonId);
    case 6:
      return (await import('./chapter-6')).getChapter6LessonModule(lessonId);
  }
}

/**
 * Nạp lazy module bài học cho các bài thuộc học phần Giáo dục học (EDUC2802).
 * Trả về `null` ngay lập tức (không tải chunk chương nào) nếu `lessonId` không thuộc Giáo dục học.
 */
export async function loadPedagogyLessonModule(
  lessonId: string,
): Promise<CompiledLessonModule | null> {
  const { chapterNumber, lessonItem } = resolvePedagogyChapterNumber(lessonId);

  if (chapterNumber !== null) {
    const chapterMod = await loadPedagogyChapterLessonModule(chapterNumber, lessonId);
    if (chapterMod) {
      return chapterMod;
    }
  }

  if (!lessonItem) {
    return null;
  }

  const LessonComponent: FC = () => {
    return createElement(
      'div',
      { className: 'space-y-6' },
      createElement(
        'div',
        {
          className:
            'rounded-2xl border border-[#CFDADB] bg-[#F7FAFA] p-6 text-[#29383D] shadow-xs',
        },
        createElement(
          'div',
          { className: 'flex items-center gap-2 text-xs font-bold text-[#3F6570] uppercase' },
          createElement('span', null, 'Học phần Giáo dục học · 04 Tín chỉ'),
        ),
        createElement(
          'h2',
          { className: 'mt-2 font-serif text-2xl font-bold text-[#29383D]' },
          lessonItem.title,
        ),
        createElement(
          'p',
          { className: 'mt-2 text-sm leading-relaxed text-[#55676B]' },
          lessonItem.description,
        ),
      ),
    );
  };

  return {
    default: LessonComponent,
    frontmatter: {
      title: lessonItem.title,
      description: lessonItem.description,
      level: lessonItem.level,
      tags: lessonItem.tags,
    },
    lessonMeta: {
      chapterNumber: chapterNumber ?? 1,
      lessonNumber: lessonItem.number,
      headings: [],
      blocks: [],
    },
  };
}

/**
 * Alias tương thích cho trình nạp bài học Giáo dục học bất đồng bộ.
 */
export const getPedagogyLessonModule = loadPedagogyLessonModule;
