import { describe, expect, it } from 'vitest';
import { createBlankInkPage, selectActiveInkPage, useInkNotebookStore } from './ink-store';
import {
  applySpaceCut,
  computeSafePaginationBands,
  convertWorksheetToPdfBackground,
  createInitialPdfBackground,
  getEffectivePageHeight,
  getEffectivePageWidth,
  getPdfSliceDisplayScale,
} from './pdfSliceEngine';
import type { InkPage } from './types';

function makePdfPage(height = 1200, layoutMode: 'fit' | 'margin-right' = 'fit'): InkPage {
  const { pdfBackground, pageWidth, pageHeight } = createInitialPdfBackground({
    assetId: 'asset-pdf-1',
    naturalWidth: 960,
    naturalHeight: height,
    basePageWidth: 960,
    layoutMode,
  });
  return {
    ...createBlankInkPage('pg-pdf-1'),
    pdfBackground,
    pageWidth,
    pageHeight,
    strokes: [
      {
        id: 'st-above',
        penKind: 'ballpoint',
        color: '#111827',
        width: 2,
        opacity: 1,
        points: [
          { x: 100, y: 120 },
          { x: 200, y: 180 },
        ],
      },
      {
        id: 'st-straddle-above-center',
        penKind: 'ballpoint',
        color: '#111827',
        width: 2,
        opacity: 1,
        points: [
          { x: 100, y: 340 },
          { x: 200, y: 420 }, // centerY = 380 <= 400 -> giữ nguyên
        ],
      },
      {
        id: 'st-below',
        penKind: 'ballpoint',
        color: '#DC2626',
        width: 2,
        opacity: 1,
        points: [
          { x: 100, y: 500 },
          { x: 200, y: 560 }, // centerY = 530 > 400 -> dịch chuyển
        ],
      },
    ],
    texts: [
      {
        id: 'txt-above',
        x: 80,
        y: 200,
        text: 'Câu 1',
        color: '#111827',
        fontSize: 16,
        isMath: false,
      },
      {
        id: 'txt-below',
        x: 80,
        y: 600,
        text: 'Câu 2',
        color: '#111827',
        fontSize: 16,
        isMath: false,
      },
    ],
    geoObjects: [
      {
        id: 'gp-above',
        kind: 'geo-point',
        pointMode: 'free',
        x: 100,
        y: 250,
        label: 'A',
        color: '#1D4ED8',
      },
      {
        id: 'gp-below',
        kind: 'geo-point',
        pointMode: 'free',
        x: 100,
        y: 520,
        label: 'B',
        color: '#1D4ED8',
      },
    ],
    integralVisuals: [
      {
        id: 'intg-above',
        mode: 'area-2d',
        x: 120,
        y: 80,
        width: 240,
        height: 120, // centerY = 140 <= 400 -> giữ nguyên
        fExpr: 'x^2',
        gExpr: '0',
        aExpr: '0',
        bExpr: '1',
        color: '#2563EB',
        showStats: true,
      },
      {
        id: 'intg-below',
        mode: 'area-2d',
        x: 120,
        y: 480,
        width: 240,
        height: 120, // centerY = 540 > 400 -> dịch +180
        fExpr: 'x^2',
        gExpr: '0',
        aExpr: '0',
        bExpr: '1',
        color: '#2563EB',
        showStats: true,
      },
    ],
  };
}

describe('pdfSliceEngine', () => {
  it('hỗ trợ đúng 2 chế độ bố cục Vừa khít trang (fit) và Lề nháp phải +45% (margin-right)', () => {
    const fitPage = makePdfPage(1200, 'fit');
    expect(getEffectivePageWidth(fitPage)).toBe(960);
    expect(fitPage.pdfBackground?.drawWidth).toBe(960);

    const marginPage = makePdfPage(1200, 'margin-right');
    expect(getEffectivePageWidth(marginPage)).toBe(Math.round(960 * 1.45));
    expect(marginPage.pdfBackground?.drawWidth).toBe(960);
    expect(marginPage.pdfBackground?.drawX).toBe(0);
  });

  it('tách lát giữa ảnh bảo toàn tổng sh, cập nhật pageHeight và dịch chính xác đối tượng tâm phía dưới yCut', () => {
    const orig = makePdfPage(1358);
    const expanded = applySpaceCut(orig, 400, 180);

    // Tính bất biến: không mutate trang gốc
    expect(orig.pdfBackground?.slices).toHaveLength(1);
    expect(expanded.pdfBackground?.slices).toHaveLength(2);

    const [top, bottom] = expanded.pdfBackground!.slices;
    expect(top!.sy).toBe(0);
    expect(top!.sh).toBe(400);
    expect(top!.yCanvas).toBe(0);

    expect(bottom!.sy).toBe(400);
    expect(bottom!.sh).toBe(958);
    expect(bottom!.yCanvas).toBe(580);
    // Bảo toàn tổng chiều cao nguồn sh
    expect(top!.sh + bottom!.sh).toBe(1358);

    // Cập nhật chiều cao trang
    expect(getEffectivePageHeight(expanded)).toBe(1538);

    // Đối tượng tâm phía trên yCut giữ nguyên, tâm phía dưới dịch +180
    expect(expanded.strokes.find((s) => s.id === 'st-above')!.points[0]!.y).toBe(120);
    expect(expanded.strokes.find((s) => s.id === 'st-straddle-above-center')!.points[0]!.y).toBe(
      340,
    );
    expect(expanded.strokes.find((s) => s.id === 'st-below')!.points[0]!.y).toBe(680);

    expect(expanded.texts.find((t) => t.id === 'txt-above')!.y).toBe(200);
    expect(expanded.texts.find((t) => t.id === 'txt-below')!.y).toBe(780);

    const gpAbove = expanded.geoObjects!.find((g) => g.id === 'gp-above');
    const gpBelow = expanded.geoObjects!.find((g) => g.id === 'gp-below');
    expect(gpAbove?.kind === 'geo-point' && gpAbove.pointMode === 'free' ? gpAbove.y : 0).toBe(250);
    expect(gpBelow?.kind === 'geo-point' && gpBelow.pointMode === 'free' ? gpBelow.y : 0).toBe(700);

    // Đối tượng Ứng dụng Tích phân có tâm dưới yCut phải dịch chuyển đồng bộ +180, phía trên giữ nguyên
    expect(expanded.integralVisuals!.find((d) => d.id === 'intg-above')!.y).toBe(80);
    expect(expanded.integralVisuals!.find((d) => d.id === 'intg-below')!.y).toBe(660);
  });

  it('thu gọn khe trống không bao giờ cho 2 lát PDF đè lên nhau và tự hợp nhất (merge) khi khe về 0', () => {
    const orig = makePdfPage(1358);
    const expanded = applySpaceCut(orig, 400, 150);
    expect(expanded.pdfBackground?.slices).toHaveLength(2);

    // Thu gọn 60px -> còn khe 90px
    const partial = applySpaceCut(expanded, 420, -60);
    expect(partial.pdfBackground?.slices).toHaveLength(2);
    expect(partial.pdfBackground!.slices[1]!.yCanvas).toBe(490);
    expect(partial.strokes.find((s) => s.id === 'st-below')!.points[0]!.y).toBe(590);

    // Cố thu quá đà -400px -> chỉ thu tối đa 90px còn lại về đúng 0 và tự merge lại thành 1 lát duy nhất!
    const collapsed = applySpaceCut(partial, 420, -400);
    expect(collapsed.pdfBackground?.slices).toHaveLength(1);
    expect(collapsed.pdfBackground!.slices[0]!.sy).toBe(0);
    expect(collapsed.pdfBackground!.slices[0]!.sh).toBe(1358);
    expect(collapsed.pdfBackground!.slices[0]!.yCanvas).toBe(0);
    // Nét phía dưới trở về đúng tung độ gốc 500
    expect(collapsed.strokes.find((s) => s.id === 'st-below')!.points[0]!.y).toBe(500);
    expect(getEffectivePageHeight(collapsed)).toBe(1358);
  });

  it('phân trang xuất PDF ưu tiên cắt tại khe trống giữa hai lát để không xén đôi dòng đề bài', () => {
    const orig = makePdfPage(1358);
    // Mở khe 400px tại y=1100 -> tổng chiều cao 1758 > 1358, khe trống nằm trong [1100, 1500] (tâm 1300)
    const expanded = applySpaceCut(orig, 1100, 400);
    const bands = computeSafePaginationBands(expanded, 1358);
    expect(bands.length).toBe(2);
    expect(bands[0]!.yStart).toBe(0);
    expect(bands[0]!.height).toBe(1300); // Cắt đúng giữa khe trống [1100..1500]!
    expect(bands[1]!.yStart).toBe(1300);
    expect(bands[0]!.height + bands[1]!.height).toBe(1758);
  });

  it('clearActivePage bảo toàn nền PDF, khổ lề nháp phải +45% và chỉ xóa sạch nội dung viết, kèm 1 mốc Undo', () => {
    const store = useInkNotebookStore.getState();
    store.resetInkStore();

    const { pdfBackground, pageWidth, pageHeight } = createInitialPdfBackground({
      assetId: 'asset-pdf-keep',
      naturalWidth: 960,
      naturalHeight: 1358,
      basePageWidth: 960,
      layoutMode: 'margin-right',
    });

    store.addPagesWithPdfBackgrounds([{ pdfBackground, pageWidth, pageHeight }]);
    store.addStroke({
      id: 'st-pdf-note',
      penKind: 'ballpoint',
      color: '#111827',
      width: 2,
      opacity: 1,
      points: [
        { x: 1000, y: 200 },
        { x: 1120, y: 240 },
      ],
    });
    store.addIntegralVisual({
      id: 'intg-pdf-1',
      mode: 'area-2d',
      x: 980,
      y: 300,
      width: 240,
      height: 160,
      fExpr: 'x^2',
      gExpr: '0',
      aExpr: '0',
      bExpr: '1',
      color: '#2563EB',
      showStats: true,
    });

    const undoBefore = useInkNotebookStore.getState().undoStack.length;
    store.clearActivePage();

    const cleared = selectActiveInkPage(useInkNotebookStore.getState());
    expect(cleared.strokes).toHaveLength(0);
    expect(cleared.integralVisuals ?? []).toHaveLength(0);
    expect(cleared.pdfBackground?.assetId).toBe('asset-pdf-keep');
    expect(cleared.pageWidth).toBe(pageWidth);
    expect(cleared.pageHeight).toBe(pageHeight);
    expect(useInkNotebookStore.getState().undoStack.length).toBe(undoBefore + 1);

    // Undo khôi phục nguyên vẹn nét viết & hình tích phân trên trang PDF
    store.undo();
    const restored = selectActiveInkPage(useInkNotebookStore.getState());
    expect(restored.strokes).toHaveLength(1);
    expect(restored.integralVisuals ?? []).toHaveLength(1);
    expect(restored.pdfBackground?.assetId).toBe('asset-pdf-keep');
  });

  it('applySpaceCut quy đổi đúng tọa độ nguồn 2x DPI (1600x2260 vẽ trên drawWidth=800): bảo toàn tổng sh === naturalHeight, đúng khe deltaY và tăng pageHeight', () => {
    const { pdfBackground, pageWidth, pageHeight } = createInitialPdfBackground({
      assetId: 'asset-pdf-2x',
      naturalWidth: 1600,
      naturalHeight: 2260,
      basePageWidth: 800,
      layoutMode: 'fit',
    });

    expect(pageWidth).toBe(800);
    expect(pageHeight).toBe(1130);
    expect(pdfBackground.slices).toHaveLength(1);
    expect(pdfBackground.slices[0]!.sh).toBe(2260);

    const page2x: InkPage = {
      ...createBlankInkPage('pg-pdf-2x'),
      pdfBackground,
      pageWidth,
      pageHeight,
    };

    // Cắt tại yCut = 400 (tọa độ canvas) với khe deltaY = 180, minPageHeight = 1130
    const expanded = applySpaceCut(page2x, 400, 180, 1130);
    const slices = expanded.pdfBackground!.slices;
    expect(slices).toHaveLength(2);

    const [top, bottom] = slices;
    const scale = getPdfSliceDisplayScale(expanded.pdfBackground!);
    expect(scale).toBeCloseTo(0.5, 6);

    // Lát trên cắt đúng 400 / 0.5 = 800px ảnh nguồn, lát dưới giữ nguyên 1460px ảnh nguồn -> tổng đúng 2260
    expect(top!.sy).toBeCloseTo(0, 4);
    expect(top!.sh).toBeCloseTo(800, 4);
    expect(top!.yCanvas).toBeCloseTo(0, 4);

    expect(bottom!.sy).toBeCloseTo(800, 4);
    expect(bottom!.sh).toBeCloseTo(1460, 4);
    expect(bottom!.yCanvas).toBeCloseTo(580, 4);

    expect(top!.sh + bottom!.sh).toBeCloseTo(2260, 4);
    // Khe giấy trắng giữa đáy lát 1 (0 + 800 * 0.5 = 400) và đỉnh lát 2 (580) đúng bằng deltaY = 180
    const gapCanvas = bottom!.yCanvas - (top!.yCanvas + top!.sh * scale);
    expect(gapCanvas).toBeCloseTo(180, 4);
    // Chiều cao trang dãn đúng +180 (1130 -> 1310)
    expect(expanded.pageHeight).toBe(1310);

    // Thu gọn khe về 0 -> hợp nhất lại 1 lát duy nhất bảo toàn đủ 2260px nguồn
    const collapsed = applySpaceCut(expanded, 420, -250, 1130);
    expect(collapsed.pdfBackground!.slices).toHaveLength(1);
    expect(collapsed.pdfBackground!.slices[0]!.sh).toBeCloseTo(2260, 4);
    expect(collapsed.pageHeight).toBe(1130);

    // Chuyển đổi nền worksheetBackground cũ sang slices cũng tách đôi được bình thường
    const wsPage: InkPage = {
      ...createBlankInkPage('pg-ws', {
        id: 'ws-legacy',
        title: 'Đề cũ',
        dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        opacity: 1,
        fitMode: 'contain',
        locked: true,
      }),
    };
    const converted = convertWorksheetToPdfBackground(wsPage, 1600, 2000, 960, 1358);
    expect(converted.pdfBackground?.assetId).toBe('ws-legacy');
    expect(converted.worksheetBackground).toBeNull();
    const splitWs = applySpaceCut(converted, 300, 120, 1358);
    expect(splitWs.pdfBackground?.slices).toHaveLength(2);
  });
});
