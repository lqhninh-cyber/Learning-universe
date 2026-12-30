export type PaperPattern = 'blank' | 'ruled' | 'math' | 'math-sm' | 'math-lg' | 'dotted';

export type PaperOrientation = 'portrait' | 'landscape';

export interface PaperConfig {
  readonly pattern: PaperPattern;
  readonly orientation: PaperOrientation;
  readonly backgroundColor: string;
  readonly showBorderLines: boolean;
}

export type PenKind = 'ballpoint' | 'fountain' | 'pencil' | 'highlighter';

export type StrokeLineStyle = 'solid' | 'dashed';

export type InkRecognitionMode = 'ink' | 'shape' | 'line' | 'shape-and-line';

export type EraserMode = 'stroke' | 'segment-sm' | 'segment-md' | 'segment-lg';

export type SelectionMode = 'rect' | 'lasso' | 'spacer';

export type ShapeToolKind =
  | 'line'
  | 'dashed-line'
  | 'dash-dot-line'
  | 'arrow'
  | 'double-arrow'
  | 'curly-brace'
  | 'axes-oxy'
  | 'coord-grid'
  | 'number-line'
  | 'circle'
  | 'ellipse'
  | 'rect'
  | 'trapezoid'
  | 'parallelogram'
  | 'triangle'
  | 'right-triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon';

export type InkActiveTool =
  'pen' | 'shape' | 'eraser' | 'select' | 'pan' | 'text' | 'laser' | 'geo' | 'space-cut';

export type GeoSegmentMarkKind =
  'none' | 'tick-1' | 'tick-2' | 'tick-3' | 'parallel-1' | 'parallel-2';

export type GeoQuickPolygonPreset =
  'poly-equilateral' | 'poly-square' | 'poly-rhombus' | 'poly-trapezoid' | 'poly-hexagon';

export type GeoToolKind =
  | 'move'
  | 'eraser'
  | 'point-free'
  | 'point-on-object'
  | 'midpoint'
  | 'centroid'
  | 'intersect'
  | 'segment'
  | 'line'
  | 'ray'
  | 'vector'
  | 'altitude'
  | 'perpendicular'
  | 'parallel'
  | 'perp-bisector'
  | 'angle-bisector'
  | 'tangent'
  | 'polygon'
  | 'circle-center-point'
  | 'circle-3pts'
  | 'incircle'
  | 'semicircle'
  | 'arc'
  | 'parabola'
  | 'ellipse'
  | 'reflect-line'
  | 'reflect-point'
  | 'angle'
  | GeoQuickPolygonPreset;

export type GeoPointObject =
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'free';
      readonly x: number;
      readonly y: number;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'on-segment';
      /** ID của đối tượng GeoLineObject mà điểm trượt dọc theo */
      readonly targetId: string;
      /** Tỉ số chia đoạn t ∈ [0.02, 0.98] (cho đoạn/tia/đường thẳng) */
      readonly t: number;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'on-circle';
      /** ID của đối tượng GeoConicObject (đường tròn/elip) */
      readonly targetId: string;
      readonly angleRad: number;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'midpoint';
      readonly p1Id: string;
      readonly p2Id: string;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'centroid';
      readonly pointIds: readonly string[];
      readonly showMedians?: boolean;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'intersection';
      readonly obj1Id: string;
      readonly obj2Id: string;
      readonly branch?: 0 | 1;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'projection';
      readonly sourcePointId: string;
      readonly lineId: string;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'tangent-touch';
      readonly throughPointId: string;
      readonly circleId: string;
      readonly branch: 0 | 1;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'reflect-line';
      readonly sourcePointId: string;
      readonly axisLineId: string;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-point';
      readonly pointMode: 'reflect-point';
      readonly sourcePointId: string;
      readonly centerPointId: string;
      readonly label: string;
      readonly color: string;
      readonly showLabel?: boolean;
    };

export type GeoLineObject =
  | {
      readonly id: string;
      readonly kind: 'geo-line';
      readonly lineMode: 'segment' | 'line' | 'ray' | 'vector' | 'perp-bisector';
      readonly p1Id: string;
      readonly p2Id: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly label?: string;
      /** Số vạch ký hiệu đoạn thẳng bằng nhau (tương thích ngược vở cũ) */
      readonly tickMarks?: 0 | 1 | 2 | 3;
      /** Ký hiệu đoạn thẳng động (|, ||, |||, >, >>) */
      readonly segmentMark?: GeoSegmentMarkKind;
      /** Bật hiển thị số đo độ dài thực (cm) tự cập nhật khi kéo đỉnh */
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-line';
      readonly lineMode: 'altitude' | 'perpendicular' | 'parallel';
      readonly throughPointId: string;
      readonly refLineId: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly label?: string;
      readonly tickMarks?: 0 | 1 | 2 | 3;
      readonly segmentMark?: GeoSegmentMarkKind;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-line';
      readonly lineMode: 'angle-bisector';
      readonly p1Id: string;
      readonly vertexId: string;
      readonly p3Id: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly label?: string;
      readonly segmentMark?: GeoSegmentMarkKind;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-line';
      readonly lineMode: 'tangent';
      readonly throughPointId: string;
      readonly circleId: string;
      readonly branch: 0 | 1;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly label?: string;
      readonly segmentMark?: GeoSegmentMarkKind;
      readonly showMeasure?: boolean;
    };

export type GeoConicObject =
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'circle-center-point';
      readonly centerId: string;
      readonly throughId: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly fillOpacity?: number;
      /** Khóa bán kính R cố định — kéo điểm trên biên chỉ xoay góc θ quanh tâm O */
      readonly radiusLocked?: boolean;
      readonly lockedRadius?: number;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'circle-3pts' | 'incircle';
      readonly p1Id: string;
      readonly p2Id: string;
      readonly p3Id: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly fillOpacity?: number;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'semicircle';
      readonly p1Id: string;
      readonly p2Id: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly fillOpacity?: number;
      /** Lật chiều nửa đường tròn (mặc định chiều dương ngược kim đồng hồ) */
      readonly flip?: boolean;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'arc';
      readonly centerId: string;
      readonly startId: string;
      readonly endId: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly fillOpacity?: number;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'parabola';
      readonly vertexId: string;
      readonly passId: string;
      /** Hướng trục đối xứng: 'vertical' (thẳng đứng), 'horizontal' (nằm ngang) hoặc góc quay tự do (độ) */
      readonly axisOrientation?: 'vertical' | 'horizontal' | 'free';
      readonly axisAngleDeg?: number;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly showMeasure?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'geo-conic';
      readonly conicMode: 'ellipse';
      readonly centerId: string;
      readonly axis1Id: string;
      readonly axis2Id: string;
      readonly style: 'solid' | 'dashed';
      readonly color: string;
      readonly width: number;
      readonly fillOpacity?: number;
      readonly showMeasure?: boolean;
    };

export interface GeoAngleObject {
  readonly id: string;
  readonly kind: 'geo-angle';
  readonly p1Id: string;
  readonly vertexId: string;
  readonly p3Id: string;
  readonly color: string;
  /** Số cung đồng tâm biểu thị góc bằng nhau (1, 2 hoặc 3; tự chuyển ô vuông ở 90° ± 0.5°) */
  readonly arcCount?: 1 | 2 | 3;
  /** Bật/tắt hiển thị số đo độ (VD: 60°, 90°) */
  readonly showDegrees?: boolean;
  readonly label?: string;
}

export interface GeoPolygonObject {
  readonly id: string;
  readonly kind: 'geo-polygon';
  readonly pointIds: readonly string[];
  readonly color: string;
  readonly fillOpacity: number;
  readonly borderStyle: 'solid' | 'dashed';
  readonly width: number;
  readonly label?: string;
  /** Bật hiển thị diện tích thực (cm²) động khi kéo đỉnh */
  readonly showMeasure?: boolean;
}

export type GeoObject =
  GeoPointObject | GeoLineObject | GeoConicObject | GeoPolygonObject | GeoAngleObject;

export type VariationTableMode = 'variation' | 'sign';
export type VariationMarkerKind = 'zero' | 'double-bar' | 'bar' | 'none';
export type VariationSignValue = '+' | '-' | '0';

export interface InkVariationTableItem {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly mode: VariationTableMode;
  readonly color: string;
  readonly xLabel: string;
  readonly derivativeLabel: string;
  readonly valueLabel: string;
  /** Các mốc giá trị trên dòng x (tối thiểu 2 mốc, VD: ['-∞', '-1', '1', '+∞']) */
  readonly xPoints: readonly string[];
  /** Ký hiệu tại các mốc bên trong (chỉ số 1..xPoints.length-2): 0, ||, |, hoặc trống */
  readonly pointMarkers: readonly VariationMarkerKind[];
  /** Dấu trên từng khoảng giữa hai mốc liên tiếp (độ dài = xPoints.length - 1) */
  readonly intervalSigns: readonly VariationSignValue[];
  /** Giá trị trên dòng y tại mỗi mốc (độ dài = xPoints.length; với || có thể ghi dạng 'trái | phải', VD: '+∞ | -∞') */
  readonly yValues: readonly string[];
  readonly zOrder?: number;
}

export type GeometryStampKind =
  | 'right-angle'
  | 'tick-1'
  | 'tick-2'
  | 'tick-3'
  | 'angle-arc-1'
  | 'angle-arc-2'
  | 'parallel-1'
  | 'parallel-2'
  | 'dot-point';

export interface InkStampItem {
  readonly id: string;
  readonly kind: GeometryStampKind;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly rotationDeg: number;
  readonly color: string;
  readonly lineWidth: number;
  readonly label?: string;
}

export type WorksheetFitMode = 'contain' | 'top-half' | 'full-width';

export interface InkWorksheetBackground {
  readonly id: string;
  readonly title: string;
  readonly dataUrl: string;
  readonly opacity: number;
  readonly fitMode: WorksheetFitMode;
  readonly locked: boolean;
}

export type Solid3DPresetKind =
  | 'pyramid-tri'
  | 'pyramid-tri-sa'
  | 'pyramid-quad'
  | 'pyramid-quad-sa'
  | 'frustum-tri'
  | 'frustum-quad'
  | 'prism-tri'
  | 'prism-hex'
  | 'box'
  | 'cube'
  | 'octahedron'
  | 'cone'
  | 'frustum-cone'
  | 'cylinder'
  | 'sphere'
  | 'oxyz'
  | 'plane-alpha'
  | 'intersecting-planes';

export interface InkPoint {
  readonly x: number;
  readonly y: number;
  readonly pressure?: number;
  readonly timestamp?: number;
}

export type InkPointerType = 'pen' | 'mouse' | 'touch';

export interface InkStroke {
  readonly id: string;
  readonly penKind: PenKind;
  readonly lineStyle?: StrokeLineStyle;
  readonly color: string;
  readonly width: number;
  readonly opacity: number;
  readonly points: readonly InkPoint[];
  /** Hệ số làm mượt đường cong chữ viết (0 -> 0.9, mặc định 0.55) */
  readonly streamline?: number;
  /** Loại thiết bị đầu vào gốc (tùy chọn, tương thích ngược dữ liệu cũ) */
  readonly pointerType?: InkPointerType;
}

export interface InkShapeItem {
  readonly id: string;
  readonly kind: ShapeToolKind;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly color: string;
  readonly width: number;
  readonly borderStyle?: 'solid' | 'dashed';
  readonly fillOpacity?: number;
  readonly zOrder?: number;
}

export type Solid3DConstruction =
  | {
      readonly id: string;
      readonly kind: 'midpoint';
      readonly fromVertex: string;
      readonly toVertex: string;
      readonly label: string;
      readonly color?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'ratio-point';
      /** ID điểm bắt đầu (đỉnh gốc hoặc điểm đã dựng) */
      readonly fromPoint: string;
      /** ID điểm kết thúc (đỉnh gốc hoặc điểm đã dựng) */
      readonly toPoint: string;
      /** Tỉ số chia đoạn AM/AB = ratio (0.05 -> 0.95, VD: 1/3, 2/3, 1/4, 3/4) */
      readonly ratio: number;
      readonly label: string;
      readonly color?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'free-point';
      /** Các điểm neo tổ hợp affine (VD: ['A', 'B', 'C'] để đặt điểm thuộc mặt phẳng (ABC)) */
      readonly anchorPoints: readonly string[];
      /** Trọng số tương ứng với anchorPoints (nếu bỏ trống sẽ tự chia đều) */
      readonly weights?: readonly number[];
      /** Độ lệch 3D bổ sung trong hệ tọa độ khối */
      readonly offset3D?: { readonly x: number; readonly y: number; readonly z: number };
      readonly label: string;
      readonly color?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'centroid';
      readonly vertices: readonly string[];
      readonly label: string;
      readonly color?: string;
      /** Tự động kẻ các đường trung tuyến / hai đường chéo nét đứt giao nhau tại tâm */
      readonly showMedians?: boolean;
    }
  | {
      readonly id: string;
      readonly kind: 'altitude';
      readonly apexVertex: string;
      /** `'base-plane'` = hạ vuông góc xuống mặt đáy, hoặc ID của điểm mục tiêu (đỉnh/trung điểm/trọng tâm) */
      readonly footTarget: string;
      /** Nếu có targetEdgeTo, hạ hình chiếu vuông góc từ apexVertex xuống đoạn [footTarget, targetEdgeTo] */
      readonly targetEdgeTo?: string;
      readonly footLabel: string;
      readonly showRightAngle?: boolean;
      readonly color?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'segment';
      readonly fromPoint: string;
      readonly toPoint: string;
      readonly style: 'solid' | 'dashed';
      readonly color?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'plane';
      /** Danh sách 3 đến 6 điểm tạo thành mặt phẳng / thiết diện (VD: ['M', 'N', 'P'] hoặc ['S', 'A', 'C']) */
      readonly points: readonly string[];
      /** Nhãn góc mặt phẳng (VD: 'α', 'β', 'P', 'Q', '(MNP)') */
      readonly label?: string;
      readonly color?: string;
      /** Độ đậm màu tô mặt phẳng (0.08 -> 0.45, mặc định 0.22) */
      readonly fillOpacity?: number;
      /** Kiểu viền bao mặt phẳng: 'auto' | 'solid' | 'dashed' */
      readonly borderStyle?: 'auto' | 'solid' | 'dashed';
      /** Hiển thị cung góc ký hiệu tên mặt phẳng chuẩn sách giáo khoa */
      readonly showPlaneArc?: boolean;
    };

export interface Ink3DSolidItem {
  readonly id: string;
  readonly preset: Solid3DPresetKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly color: string;
  readonly lineWidth: number;
  readonly showLabels: boolean;
  readonly showAuxLines: boolean;
  readonly dashedHidden: boolean;
  /** Bảng đổi tên đỉnh tùy chỉnh theo ID đỉnh (VD: `{ S: 'P', A: 'M', B: 'N' }`) */
  readonly customLabels?: Readonly<Record<string, string>>;
  /** Danh sách các yếu tố dựng hình phụ: trung điểm, trọng tâm, đường cao, đoạn nối */
  readonly constructions?: readonly Solid3DConstruction[];
  /** Tỉ lệ thu nhỏ đáy trên so với đáy dưới cho chóp cụt / nón cụt (0.3–0.8, mặc định 0.55) */
  readonly frustumRatio?: number;
  /** Góc nhị diện cho 2 mặt phẳng cắt nhau (65° nhọn hoặc 90° vuông góc) */
  readonly dihedralAngleDeg?: number;
  readonly zOrder?: number;
}

export type IntegralVisualMode = 'area-2d' | 'revolution-3d' | 'cross-section-3d';
export type IntegralRiemannRule = 'left' | 'right' | 'mid';
export type IntegralRevolutionAxis = 'ox' | 'oy';
export type IntegralCrossSectionShape = 'square' | 'equilateral' | 'semicircle' | 'rect-half';

export interface InkIntegralVisualItem {
  readonly id: string;
  readonly mode: IntegralVisualMode;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly fExpr: string;
  readonly gExpr: string;
  readonly aExpr: string;
  readonly bExpr: string;
  readonly color: string;
  readonly secondaryColor?: string;
  readonly showStats: boolean;
  /** Gạch sọc vi phân dx cho miền diện tích 2D */
  readonly hatchDiff?: boolean;
  /** Minh họa Tổng Riemann cho chế độ 2D */
  readonly riemannEnabled?: boolean;
  readonly riemannCount?: number;
  readonly riemannRule?: IntegralRiemannRule;
  /** Trục xoay & góc nhìn cho khối/mặt tròn xoay 3D */
  readonly revolutionAxis?: IntegralRevolutionAxis;
  readonly yaw?: number;
  readonly pitch?: number;
  /** Góc xoay mở 0° -> 360° */
  readonly sweepAngle?: number;
  /** Lát cắt vi phân động tại x0 = a + sliceT * (b - a) */
  readonly sliceEnabled?: boolean;
  readonly sliceT?: number;
  /** Kiểu thiết diện S(x) & số lượng lát cho chế độ cross-section-3d */
  readonly crossSectionShape?: IntegralCrossSectionShape;
  readonly sliceCount?: number;
  readonly zOrder?: number;
}

export interface GraphFunctionEntry {
  readonly id: string;
  readonly expression: string;
  readonly color: string;
  readonly visible: boolean;
}

export interface InkGraphItem {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
  readonly showGrid: boolean;
  readonly showSpecialPoints: boolean;
  readonly showAsymptotes?: boolean;
  /** Tự động tìm & đánh dấu tọa độ giao điểm giữa các đường cong f(x) = g(x) */
  readonly showIntersections?: boolean;
  readonly functions: readonly GraphFunctionEntry[];
  readonly integral?: {
    readonly enabled: boolean;
    readonly funcIndex: number;
    readonly from: number;
    readonly to: number;
  };
  readonly tangent?: {
    readonly enabled: boolean;
    readonly funcIndex: number;
    readonly x0: number;
  };
  /** Tham số trượt m cho hàm chứa m (VD: x^3 - 3x + m) hoặc đường tương giao y = m */
  readonly paramM?: {
    readonly enabled: boolean;
    readonly value: number;
    readonly min: number;
    readonly max: number;
    /** Vẽ thêm đường ngang y = m và tự đánh dấu giao điểm biện luận số nghiệm f(x) = m */
    readonly showHorizontalLine?: boolean;
  };
  readonly zOrder?: number;
}

export type InkTextBoxStyle = 'none' | 'box' | 'callout';

export interface InkTextItem {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly color: string;
  readonly fontSize: number;
  readonly isMath: boolean;
  readonly boxStyle?: InkTextBoxStyle;
}

export interface NormalizedImageCrop {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type InkImageBlendMode = 'normal' | 'paper-blend';

export interface InkImageItem {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly dataUrl: string;
  readonly crop?: NormalizedImageCrop;
  readonly blendMode?: InkImageBlendMode;
  readonly opacity?: number;
  readonly rotationDeg?: number;
  readonly flipX?: boolean;
  readonly locked?: boolean;
  readonly zOrder?: number;
}

export type PdfLayoutMode = 'fit' | 'margin-right';

export interface PdfSliceItem {
  readonly id: string;
  /** Tung độ bắt đầu trên nguồn ảnh đã quy đổi về chiều cao vẽ (px) */
  readonly sy: number;
  /** Chiều cao lát (px trên mặt giấy) */
  readonly sh: number;
  /** Tung độ bắt đầu vẽ trên mặt giấy (px) */
  readonly yCanvas: number;
}

export interface InkPdfBackground {
  readonly assetId: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  readonly drawWidth: number;
  readonly drawX: number;
  readonly layoutMode: PdfLayoutMode;
  readonly slices: readonly PdfSliceItem[];
}

export interface InkPage {
  readonly id: string;
  readonly strokes: readonly InkStroke[];
  readonly shapes: readonly InkShapeItem[];
  readonly solids3d: readonly Ink3DSolidItem[];
  readonly graphs: readonly InkGraphItem[];
  readonly variationTables: readonly InkVariationTableItem[];
  /** Minh họa Ứng dụng Tích phân (Diện tích 2D, Tròn xoay 3D, Thiết diện S(x)) */
  readonly integralVisuals?: readonly InkIntegralVisualItem[];
  /** Tương thích ngược dữ liệu vở cũ (đã thay bằng ký hiệu động GeoGebra) */
  readonly stamps?: readonly InkStampItem[];
  readonly geoObjects?: readonly GeoObject[];
  readonly texts: readonly InkTextItem[];
  readonly images: readonly InkImageItem[];
  readonly worksheetBackground?: InkWorksheetBackground | null;
  /** Nền trang PDF đã cắt lát lưu nhị phân trong IndexedDB (chỉ lưu assetId) */
  readonly pdfBackground?: InkPdfBackground | null;
  /** Chiều rộng trang tùy biến (ví dụ +45% lề nháp phải) */
  readonly pageWidth?: number;
  /** Chiều cao trang tự động co giãn theo các lát PdfSlice + khoảng trống đã chèn */
  readonly pageHeight?: number;
}

export interface InkFolder {
  readonly id: string;
  readonly name: string;
  /** `null` = thư mục gốc; chuỗi ID = thư mục cha để chia nhiều cấp mục */
  readonly parentId: string | null;
  readonly color: string;
  readonly createdAt: string;
}

export interface InkNotebook {
  readonly id: string;
  readonly title: string;
  /** ID thư mục chứa vở (`null` = Chưa phân mục / thư mục gốc) */
  readonly folderId?: string | null;
  readonly paper: PaperConfig;
  readonly pages: readonly InkPage[];
  readonly activePageIndex: number;
  readonly updatedAt: string;
}

export interface PenPreset {
  readonly id: string;
  readonly penKind: PenKind;
  readonly lineStyle?: StrokeLineStyle;
  readonly color: string;
  readonly width: number;
  /** Độ mờ của nét (chủ yếu dùng cho Bút dạ quang, 0.12 -> 0.7) */
  readonly opacity?: number;
  /** Hệ số làm mượt & khử rung chữ viết tay (0 -> 0.9, mặc định 0.55) */
  readonly streamline?: number;
}

export type RulerToolMode = 'ruler' | 'protractor';

export interface RulerState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
  readonly length: number;
  readonly mode?: RulerToolMode;
  /** Bán kính thước đo độ 180° trên mặt giấy (mặc định 170px) */
  readonly protractorRadius?: number;
  /** Góc của kim ngắm đo góc trên thước đo độ (0°..180°, mặc định 60°) */
  readonly armAngleDeg?: number;
}

export type TeachingCurtainMode = 'vertical' | 'right-column' | 'spotlight';

export interface TeachingCurtainState {
  readonly mode: TeachingCurtainMode;
  readonly y: number;
  readonly x: number;
  readonly spotlight: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

export const PAGE_DIMENSIONS: Readonly<
  Record<PaperOrientation, { readonly width: number; readonly height: number }>
> = {
  portrait: { width: 960, height: 1358 },
  landscape: { width: 1358, height: 960 },
};

export const DEFAULT_PAPER_CONFIG: PaperConfig = {
  pattern: 'math',
  orientation: 'portrait',
  backgroundColor: '#FFFFFF',
  showBorderLines: true,
};

export const DEFAULT_PEN_PRESETS: readonly PenPreset[] = [
  {
    id: 'pen-black',
    penKind: 'ballpoint',
    lineStyle: 'solid',
    color: '#0F172A',
    width: 1.8,
    opacity: 1,
    streamline: 0.58,
  },
  {
    id: 'hl-amber',
    penKind: 'highlighter',
    lineStyle: 'solid',
    color: '#FACC15',
    width: 14,
    opacity: 0.34,
    streamline: 0.45,
  },
  {
    id: 'pen-dashed',
    penKind: 'ballpoint',
    lineStyle: 'dashed',
    color: '#2563EB',
    width: 2,
    opacity: 1,
    streamline: 0.55,
  },
  {
    id: 'pen-red',
    penKind: 'ballpoint',
    lineStyle: 'solid',
    color: '#DC2626',
    width: 1.8,
    opacity: 1,
    streamline: 0.58,
  },
];

export const SCRBLE_COLOR_PALETTE: readonly string[] = [
  '#111827',
  '#FFFFFF',
  '#D1D5DB',
  '#9CA3AF',
  '#6B7280',
  '#374151',
  '#9D174D',
  '#DC2626',
  '#EA580C',
  '#F59E0B',
  '#FACC15',
  '#FEF08A',
  '#84CC16',
  '#22C55E',
  '#1B5E4A',
  '#0891B2',
  '#1D4ED8',
  '#4338CA',
  '#6D28D9',
  '#581C87',
  '#FBCFE8',
  '#B45309',
  '#7C2D12',
  '#451A03',
];
