import {
  PAGE_DIMENSIONS,
  type InkPage,
  type InkPdfBackground,
  type InkStroke,
  type PaperOrientation,
  type PdfLayoutMode,
  type PdfSliceItem,
} from './types';

export const MARGIN_RIGHT_WIDTH_MULTIPLIER = 1.45;
export const SLICE_CONTIGUITY_EPSILON = 0.05;

function makeSliceId(): string {
  return `slice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Tính bề rộng trang hiệu dụng (mặc định theo hướng giấy, hoặc mở rộng +45% cho chế độ Lề nháp phải).
 */
export function getEffectivePageWidth(
  page: Pick<InkPage, 'pageWidth' | 'pdfBackground'>,
  orientation: PaperOrientation = 'portrait',
): number {
  if (
    typeof page.pageWidth === 'number' &&
    Number.isFinite(page.pageWidth) &&
    page.pageWidth > 100
  ) {
    return Math.round(page.pageWidth);
  }
  const baseW = PAGE_DIMENSIONS[orientation].width;
  if (page.pdfBackground?.layoutMode === 'margin-right') {
    return Math.round(baseW * MARGIN_RIGHT_WIDTH_MULTIPLIER);
  }
  return baseW;
}

/**
 * Tính chiều cao trang hiệu dụng (tự động co giãn theo lát PdfSlice + khoảng trống đã chèn).
 */
export function getEffectivePageHeight(
  page: Pick<InkPage, 'pageHeight' | 'pdfBackground'>,
  orientation: PaperOrientation = 'portrait',
): number {
  const baseH = PAGE_DIMENSIONS[orientation].height;
  let maxBottom = baseH;
  if (typeof page.pageHeight === 'number' && Number.isFinite(page.pageHeight)) {
    maxBottom = Math.max(maxBottom, page.pageHeight);
  }
  const slices = page.pdfBackground?.slices ?? [];
  for (let i = 0; i < slices.length; i += 1) {
    const sl = slices[i]!;
    maxBottom = Math.max(maxBottom, sl.yCanvas + sl.sh);
  }
  return Math.round(maxBottom);
}

/**
 * Tạo cấu trúc nền `InkPdfBackground` khởi đầu (1 lát nguyên vẹn) cho trang vừa nhập từ PDF.
 */
export function createInitialPdfBackground(params: {
  readonly assetId: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  readonly basePageWidth: number;
  readonly layoutMode: PdfLayoutMode;
}): {
  readonly pdfBackground: InkPdfBackground;
  readonly pageWidth: number;
  readonly pageHeight: number;
} {
  const safeNatW = Math.max(1, params.naturalWidth);
  const safeNatH = Math.max(1, params.naturalHeight);
  const drawWidth = params.basePageWidth;
  const drawHeight = Math.round((safeNatH / safeNatW) * drawWidth);
  const pageWidth =
    params.layoutMode === 'margin-right'
      ? Math.round(params.basePageWidth * MARGIN_RIGHT_WIDTH_MULTIPLIER)
      : params.basePageWidth;

  return {
    pdfBackground: {
      assetId: params.assetId,
      naturalWidth: safeNatW,
      naturalHeight: safeNatH,
      drawWidth,
      drawX: 0,
      layoutMode: params.layoutMode,
      slices: [
        {
          id: makeSliceId(),
          sy: 0,
          sh: drawHeight,
          yCanvas: 0,
        },
      ],
    },
    pageWidth,
    pageHeight: drawHeight,
  };
}

/**
 * Hợp nhất hai lát PDF liền kề khi khe trống giữa chúng bằng 0 và tọa độ nguồn nối tiếp khớp nhau.
 */
export function mergeContiguousSlices(slices: readonly PdfSliceItem[]): PdfSliceItem[] {
  if (slices.length <= 1) return [...slices];
  const merged: PdfSliceItem[] = [slices[0]!];

  for (let i = 1; i < slices.length; i += 1) {
    const prev = merged[merged.length - 1]!;
    const cur = slices[i]!;
    const canvasTouching =
      Math.abs(prev.yCanvas + prev.sh - cur.yCanvas) <= SLICE_CONTIGUITY_EPSILON;
    const sourceContiguous = Math.abs(prev.sy + prev.sh - cur.sy) <= SLICE_CONTIGUITY_EPSILON;

    if (canvasTouching && sourceContiguous) {
      merged[merged.length - 1] = {
        id: prev.id,
        sy: prev.sy,
        sh: prev.sh + cur.sh,
        yCanvas: prev.yCanvas,
      };
    } else {
      merged.push(cur);
    }
  }

  return merged;
}

function getStrokeCenterY(stroke: InkStroke): number | null {
  if (stroke.points.length === 0) return null;
  let minY = stroke.points[0]!.y;
  let maxY = stroke.points[0]!.y;
  for (let i = 1; i < stroke.points.length; i += 1) {
    const y = stroke.points[i]!.y;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return (minY + maxY) / 2;
}

/**
 * Thuật toán cắt lát `PdfSlice` bất biến (immutable):
 * - **Mở rộng (`deltaY > 0`):** Nếu `yCut` cắt ngang một lát hiện có, tách làm 2 lát bảo toàn tổng `sh`
 *   (không tạo ảnh mới), dịch `yCanvas += deltaY` cho các lát phía dưới.
 * - **Thu gọn (`deltaY < 0`):** Chỉ thu hẹp khe trống xuống tối thiểu `0` (cấm để 2 lát đè lên nhau);
 *   tự hợp nhất (merge) 2 lát liền kề nếu khe trống về `0` và `sy + sh` nối tiếp.
 * - **Dịch chuyển đồng bộ đối tượng dưới đường cắt:** Chỉ tịnh tiến đối tượng có tâm Y (`(minY+maxY)/2`)
 *   nằm hẳn phía dưới `yCut` theo đúng `effectiveDelta` (tránh làm méo đối tượng vắt ngang đường cắt).
 */
export function applySpaceCut(
  page: InkPage,
  yCut: number,
  deltaY: number,
  minPageHeight = PAGE_DIMENSIONS.portrait.height,
): InkPage {
  if (!Number.isFinite(yCut) || !Number.isFinite(deltaY) || Math.abs(deltaY) < 0.01) {
    return page;
  }

  const currentHeight = getEffectivePageHeight(page);
  let effectiveDelta = deltaY;
  let nextPdfBg: InkPdfBackground | null | undefined = page.pdfBackground;

  if (page.pdfBackground && page.pdfBackground.slices.length > 0) {
    const sorted = [...page.pdfBackground.slices].sort((a, b) => a.yCanvas - b.yCanvas);

    if (deltaY > 0) {
      const nextSlices: PdfSliceItem[] = [];
      for (let i = 0; i < sorted.length; i += 1) {
        const sl = sorted[i]!;
        const slBottom = sl.yCanvas + sl.sh;

        if (slBottom <= yCut + SLICE_CONTIGUITY_EPSILON) {
          // Hoàn toàn phía trên đường cắt
          nextSlices.push(sl);
        } else if (sl.yCanvas >= yCut - SLICE_CONTIGUITY_EPSILON) {
          // Hoàn toàn phía dưới đường cắt
          nextSlices.push({
            ...sl,
            yCanvas: sl.yCanvas + deltaY,
          });
        } else {
          // Đường cắt đi xuyên qua lát này -> tách làm 2 lát bảo toàn tổng sh
          const topH = yCut - sl.yCanvas;
          const bottomH = sl.sh - topH;
          nextSlices.push(
            {
              id: sl.id,
              sy: sl.sy,
              sh: topH,
              yCanvas: sl.yCanvas,
            },
            {
              id: makeSliceId(),
              sy: sl.sy + topH,
              sh: bottomH,
              yCanvas: yCut + deltaY,
            },
          );
        }
      }
      nextPdfBg = {
        ...page.pdfBackground,
        slices: nextSlices,
      };
    } else {
      // Thu gọn (deltaY < 0): tìm khe trống ngay tại hoặc phía trên lát kế tiếp để thu hẹp an toàn >= 0
      const nextSliceIdx = sorted.findIndex((sl) => sl.yCanvas >= yCut - SLICE_CONTIGUITY_EPSILON);
      if (nextSliceIdx === -1) {
        // yCut nằm dưới lát cuối cùng: chỉ cho phép thu phần lề trống cuối trang
        const last = sorted[sorted.length - 1]!;
        const trailingSpace = Math.max(
          0,
          currentHeight - Math.max(minPageHeight, last.yCanvas + last.sh),
        );
        effectiveDelta = -Math.min(Math.abs(deltaY), trailingSpace);
      } else {
        const targetSlice = sorted[nextSliceIdx]!;
        const prevBottom =
          nextSliceIdx > 0 ? sorted[nextSliceIdx - 1]!.yCanvas + sorted[nextSliceIdx - 1]!.sh : 0;
        const availableGap = Math.max(0, targetSlice.yCanvas - prevBottom);
        if (availableGap <= SLICE_CONTIGUITY_EPSILON) {
          // Không còn khe trống để thu gọn (ngăn chồng lát PDF)
          return page;
        }
        effectiveDelta = -Math.min(Math.abs(deltaY), availableGap);
        const shifted = sorted.map((sl, idx) =>
          idx >= nextSliceIdx ? { ...sl, yCanvas: sl.yCanvas + effectiveDelta } : sl,
        );
        nextPdfBg = {
          ...page.pdfBackground,
          slices: mergeContiguousSlices(shifted),
        };
      }
    }
  } else if (deltaY < 0) {
    // Trang giấy thường không có PDF: tránh thu ngắn quá kích thước tối thiểu hoặc kéo âm
    const maxShrink = Math.max(0, yCut);
    effectiveDelta = -Math.min(Math.abs(deltaY), maxShrink);
  }

  if (Math.abs(effectiveDelta) < 0.01) {
    return page;
  }

  // Dịch chuyển đồng bộ toàn bộ đối tượng có tâm Y nằm hẳn phía dưới yCut
  const nextStrokes = page.strokes.map((st) => {
    const cy = getStrokeCenterY(st);
    if (cy === null || cy <= yCut) return st;
    return {
      ...st,
      points: st.points.map((p) => ({ ...p, y: p.y + effectiveDelta })),
    };
  });

  const nextShapes = page.shapes.map((sh) => {
    const cy = (sh.y1 + sh.y2) / 2;
    if (cy <= yCut) return sh;
    return { ...sh, y1: sh.y1 + effectiveDelta, y2: sh.y2 + effectiveDelta };
  });

  const nextSolids = page.solids3d.map((s) =>
    s.y + s.height / 2 > yCut ? { ...s, y: s.y + effectiveDelta } : s,
  );

  const nextGraphs = page.graphs.map((g) =>
    g.y + g.height / 2 > yCut ? { ...g, y: g.y + effectiveDelta } : g,
  );

  const nextTables = (page.variationTables ?? []).map((t) =>
    t.y + t.height / 2 > yCut ? { ...t, y: t.y + effectiveDelta } : t,
  );

  const nextAlgebraDiagrams = (page.algebraDiagrams ?? []).map((d) =>
    d.y + d.height / 2 > yCut ? { ...d, y: d.y + effectiveDelta } : d,
  );

  const nextTexts = page.texts.map((t) => (t.y > yCut ? { ...t, y: t.y + effectiveDelta } : t));

  const nextImages = page.images.map((im) =>
    im.y + im.height / 2 > yCut ? { ...im, y: im.y + effectiveDelta } : im,
  );

  const nextGeoObjects = (page.geoObjects ?? []).map((obj) =>
    obj.kind === 'geo-point' && obj.pointMode === 'free' && obj.y > yCut
      ? { ...obj, y: Number((obj.y + effectiveDelta).toFixed(2)) }
      : obj,
  );

  const sliceMaxBottom = (nextPdfBg?.slices ?? []).reduce(
    (acc, sl) => Math.max(acc, sl.yCanvas + sl.sh),
    0,
  );
  const nextPageHeight = Math.round(
    Math.max(minPageHeight, currentHeight + effectiveDelta, sliceMaxBottom),
  );

  return {
    ...page,
    pdfBackground: nextPdfBg,
    strokes: nextStrokes,
    shapes: nextShapes,
    solids3d: nextSolids,
    graphs: nextGraphs,
    variationTables: nextTables,
    algebraDiagrams: nextAlgebraDiagrams,
    texts: nextTexts,
    images: nextImages,
    geoObjects: nextGeoObjects,
    pageHeight: nextPageHeight,
  };
}

/**
 * Tính các điểm ngắt trang an toàn khi xuất PDF một trang dài đã chèn nhiều khoảng trống:
 * ưu tiên cắt tại giữa khe trống giữa hai lát PDF để không cắt đôi dòng chữ đề bài.
 */
export function computeSafePaginationBands(
  page: Pick<InkPage, 'pageHeight' | 'pdfBackground'>,
  standardPageHeight: number,
): readonly { readonly yStart: number; readonly height: number }[] {
  const totalH = getEffectivePageHeight(page);
  if (totalH <= standardPageHeight + 4) {
    return [{ yStart: 0, height: totalH }];
  }

  const slices = [...(page.pdfBackground?.slices ?? [])].sort((a, b) => a.yCanvas - b.yCanvas);
  const gapCenters: number[] = [];
  for (let i = 0; i < slices.length - 1; i += 1) {
    const aBottom = slices[i]!.yCanvas + slices[i]!.sh;
    const bTop = slices[i + 1]!.yCanvas;
    if (bTop - aBottom >= 12) {
      gapCenters.push((aBottom + bTop) / 2);
    }
  }

  const bands: { readonly yStart: number; readonly height: number }[] = [];
  let cursor = 0;

  while (cursor < totalH - 2) {
    const remaining = totalH - cursor;
    if (remaining <= standardPageHeight + 4) {
      bands.push({ yStart: cursor, height: remaining });
      break;
    }

    const idealCut = cursor + standardPageHeight;
    // Tìm khe trống an toàn gần `idealCut` trong khoảng [cursor + 45% * H, idealCut]
    const minCut = cursor + standardPageHeight * 0.45;
    let bestCut = idealCut;
    let bestGapDist = Number.POSITIVE_INFINITY;
    for (const gapY of gapCenters) {
      if (gapY >= minCut && gapY <= idealCut) {
        const d = idealCut - gapY;
        if (d < bestGapDist) {
          bestGapDist = d;
          bestCut = gapY;
        }
      }
    }

    const bandH = Math.max(120, Math.round(bestCut - cursor));
    bands.push({ yStart: cursor, height: bandH });
    cursor += bandH;
  }

  return bands;
}
