import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildSafeLuinkFilename,
  computeUnifiedSelectionBounds,
  createBlankInkPage,
  createDefaultIntegralVisual,
  deleteUnifiedSelectionOnPage,
  duplicateUnifiedSelectionOnPage,
  extractClipboardFromSelection,
  INTEGRAL_VISUAL_PRESETS,
  LUINK_ARCHIVE_MAGIC,
  parseLuinkJsonToNotebook,
  pasteClipboardOntoPage,
  recolorUnifiedSelectionOnPage,
  renderIntegralVisual,
  rotateUnifiedSelectionOnPage,
  scaleUnifiedSelectionOnPage,
  selectActiveInkPage,
  selectActiveNotebook,
  serializeNotebookToLuinkJson,
  translateUnifiedSelectionOnPage,
  useInkNotebookStore,
  type GeoLineObject,
  type InkPage,
} from './index';

function createMockCanvas2DContext(): CanvasRenderingContext2D {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    roundRect: vi.fn(),
    rect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    setLineDash: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: vi.fn((txt: string) => ({ width: txt.length * 7 })),
    clearRect: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    font: '12px serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;
}

describe('Nâng cấp lớn Bảng viết Toán học (4 Trụ cột)', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
  });

  describe('Trụ cột 1: Chọn hợp nhất đa đối tượng & Clipboard liên trang', () => {
    const buildRichPage = (): InkPage => ({
      ...createBlankInkPage('page-rich'),
      strokes: [
        {
          id: 'st-1',
          penKind: 'ballpoint',
          lineStyle: 'dashed',
          color: '#0F172A',
          width: 2,
          opacity: 1,
          points: [
            { x: 100, y: 100 },
            { x: 160, y: 100 },
          ],
        },
      ],
      texts: [
        {
          id: 'txt-1',
          x: 120,
          y: 140,
          text: '\\int_0^1 x^2 dx = \\frac{1}{3}',
          color: '#0F172A',
          fontSize: 20,
          isMath: true,
        },
      ],
      graphs: [
        {
          id: 'gr-1',
          x: 200,
          y: 200,
          width: 320,
          height: 220,
          xMin: -4,
          xMax: 4,
          yMin: -4,
          yMax: 4,
          showGrid: true,
          showSpecialPoints: true,
          showAsymptotes: true,
          functions: [{ id: 'f1', expression: '(2x-1)/(x-1)', color: '#2563EB', visible: true }],
          tangent: { enabled: true, funcIndex: 0, x0: 2 },
        },
      ],
      integralVisuals: [
        {
          id: 'intg-1',
          x: 140,
          y: 440,
          ...createDefaultIntegralVisual('parabola-line'),
        },
      ],
      geoObjects: [
        {
          id: 'gp-1',
          kind: 'geo-point',
          pointMode: 'free',
          x: 80,
          y: 80,
          label: 'A',
          color: '#1D4ED8',
        },
        {
          id: 'gp-2',
          kind: 'geo-point',
          pointMode: 'free',
          x: 180,
          y: 80,
          label: 'B',
          color: '#1D4ED8',
        },
        {
          id: 'gl-1',
          kind: 'geo-line',
          lineMode: 'segment',
          p1Id: 'gp-1',
          p2Id: 'gp-2',
          style: 'solid',
          color: '#1D4ED8',
          width: 2,
        },
      ],
    });

    it('tính khung bao hợp nhất và dịch chuyển, đổi màu, thu phóng, xoay, nhân bản, xóa trọn cụm đa đối tượng', () => {
      const page = buildRichPage();
      const selected = new Set(['st-1', 'txt-1', 'gr-1', 'intg-1']);

      const bounds = computeUnifiedSelectionBounds(page, selected, 8);
      expect(bounds).not.toBeNull();
      expect(bounds!.minX).toBeLessThanOrEqual(99);
      expect(bounds!.maxX).toBeGreaterThanOrEqual(520);
      expect(bounds!.maxY).toBeGreaterThanOrEqual(680);

      // Dịch chuyển cả nét + KaTeX + đồ thị + Ứng dụng Tích phân
      const moved = translateUnifiedSelectionOnPage(page, selected, 30, -20);
      expect(moved.strokes[0]!.points[0]!.x).toBe(130);
      expect(moved.texts[0]!.x).toBe(150);
      expect(moved.graphs[0]!.x).toBe(230);
      expect(moved.integralVisuals![0]!.y).toBe(420);

      // Đổi màu đồng bộ
      const recolored = recolorUnifiedSelectionOnPage(moved, selected, '#DC2626');
      expect(recolored.strokes[0]!.color).toBe('#DC2626');
      expect(recolored.texts[0]!.color).toBe('#DC2626');
      expect(recolored.integralVisuals![0]!.color).toBe('#DC2626');

      // Thu phóng khung chọn
      const targetBox = {
        minX: bounds!.minX,
        minY: bounds!.minY,
        maxX: bounds!.minX + bounds!.width * 1.25,
        maxY: bounds!.minY + bounds!.height * 1.25,
        width: bounds!.width * 1.25,
        height: bounds!.height * 1.25,
      };
      const scaled = scaleUnifiedSelectionOnPage(page, selected, bounds!, targetBox);
      expect(scaled.graphs[0]!.width).toBe(400);
      expect(scaled.texts[0]!.fontSize).toBeGreaterThan(20);

      // Xoay nét 90 độ quanh tâm
      const rotated = rotateUnifiedSelectionOnPage(page, new Set(['st-1']), 90);
      expect(
        Math.abs(rotated.strokes[0]!.points[0]!.x - rotated.strokes[0]!.points[1]!.x),
      ).toBeLessThan(1e-4);

      // Nhân bản tại chỗ toàn bộ cụm (Ctrl+D)
      const dup = duplicateUnifiedSelectionOnPage(page, selected, { x: 20, y: 20 });
      expect(dup).not.toBeNull();
      expect(dup!.duplicatedIds.size).toBe(4);
      expect(dup!.nextPage.strokes).toHaveLength(2);
      expect(dup!.nextPage.texts).toHaveLength(2);
      expect(dup!.nextPage.graphs).toHaveLength(2);
      expect(dup!.nextPage.integralVisuals).toHaveLength(2);

      // Xóa đồng bộ toàn bộ cụm
      const afterDelete = deleteUnifiedSelectionOnPage(page, selected);
      expect(afterDelete.strokes).toHaveLength(0);
      expect(afterDelete.texts).toHaveLength(0);
      expect(afterDelete.graphs).toHaveLength(0);
      expect(afterDelete.integralVisuals).toHaveLength(0);
    });

    it('sao chép & dán liên trang bảo toàn đồ thị con GeoGebra với bộ ID ánh xạ mới hoàn toàn', () => {
      const page1 = buildRichPage();
      // Chỉ chọn gl-1 -> collectClosedGeoSubgraph phải tự kéo theo 2 đỉnh phụ thuộc gp-1, gp-2!
      const clip = extractClipboardFromSelection(page1, new Set(['txt-1', 'gl-1']));
      expect(clip).not.toBeNull();
      expect(clip!.geoObjects).toHaveLength(3);

      const blankPage2 = createBlankInkPage('page-2');
      const { nextPage, pastedIds } = pasteClipboardOntoPage(blankPage2, clip!, {
        offset: { x: 40, y: 50 },
      });

      expect(pastedIds.size).toBe(4); // 1 text + 3 geoObjects
      expect(nextPage.texts).toHaveLength(1);
      expect(nextPage.texts[0]!.id).not.toBe('txt-1');
      expect(nextPage.texts[0]!.x).toBe(160);

      expect(nextPage.geoObjects).toHaveLength(3);
      const clonedLine = nextPage.geoObjects!.find((g) => g.kind === 'geo-line') as GeoLineObject;
      const clonedPointIds = new Set(
        nextPage.geoObjects!.filter((g) => g.kind === 'geo-point').map((g) => g.id),
      );
      expect(clonedLine.id).not.toBe('gl-1');
      if ('p1Id' in clonedLine && 'p2Id' in clonedLine) {
        expect(clonedPointIds.has(clonedLine.p1Id)).toBe(true);
        expect(clonedPointIds.has(clonedLine.p2Id)).toBe(true);
      }
    });
  });

  describe('Trụ cột 1 & 2: Bảo toàn Lịch sử Undo/Redo theo từng trang & Đồ thị 2 chiều', () => {
    it('giữ nguyên lịch sử Undo/Redo riêng của Trang 1 sau khi lật sang Trang 2 chỉnh sửa rồi quay lại', () => {
      const store = useInkNotebookStore.getState();

      // Vẽ 2 nét trên Trang 1
      store.addStroke({
        id: 'p1-s1',
        penKind: 'ballpoint',
        color: '#0F172A',
        width: 2,
        opacity: 1,
        points: [
          { x: 10, y: 10 },
          { x: 40, y: 40 },
        ],
      });
      store.addGraph({
        id: 'p1-g1',
        x: 80,
        y: 80,
        width: 300,
        height: 200,
        xMin: -5,
        xMax: 5,
        yMin: -5,
        yMax: 5,
        showGrid: true,
        showSpecialPoints: true,
        functions: [{ id: 'fn-1', expression: 'x^2', color: '#2563EB', visible: true }],
      });
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(2);

      // Thêm Trang 2 và chèn Ứng dụng Tích phân trên Trang 2
      useInkNotebookStore.getState().addPage();
      expect(selectActiveNotebook(useInkNotebookStore.getState()).activePageIndex).toBe(1);
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(0);

      useInkNotebookStore.getState().addIntegralVisual({
        id: 'p2-intg',
        x: 100,
        y: 120,
        ...createDefaultIntegralVisual('washer-ox'),
      });
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(1);

      // Quay lại Trang 1 -> lịch sử 2 bước Undo của Trang 1 vẫn còn nguyên!
      useInkNotebookStore.getState().selectPage(0);
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(2);

      // Cập nhật đồ thị 2 chiều trên Trang 1 rồi Undo
      useInkNotebookStore.getState().updateGraph('p1-g1', {
        showAsymptotes: true,
        tangent: { enabled: true, funcIndex: 0, x0: 1.5 },
      });
      expect(selectActiveInkPage(useInkNotebookStore.getState()).graphs[0]!.tangent?.x0).toBe(1.5);
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(3);

      useInkNotebookStore.getState().undo();
      expect(
        selectActiveInkPage(useInkNotebookStore.getState()).graphs[0]!.tangent,
      ).toBeUndefined();

      // Lật lại sang Trang 2 -> lịch sử Undo của Trang 2 cũng vẫn nguyên vẹn!
      useInkNotebookStore.getState().selectPage(1);
      expect(useInkNotebookStore.getState().undoStack).toHaveLength(1);
      expect(selectActiveInkPage(useInkNotebookStore.getState()).integralVisuals).toHaveLength(1);
    });
  });

  describe('Trụ cột 2 & 3: Động cơ Ứng dụng Tích phân & Đóng gói tệp vở .luink', () => {
    it('khởi tạo và kết xuất sạch cả 5 mẫu Ứng dụng Tích phân lên Canvas 2D', () => {
      expect(INTEGRAL_VISUAL_PRESETS).toHaveLength(5);

      const ctx = createMockCanvas2DContext();
      for (const meta of INTEGRAL_VISUAL_PRESETS) {
        const visual = {
          id: `test-${meta.id}`,
          x: 40,
          y: 50,
          ...createDefaultIntegralVisual(meta.id),
        };
        expect(() => renderIntegralVisual(ctx, visual, false)).not.toThrow();
        expect(() => renderIntegralVisual(ctx, visual, true)).not.toThrow();
      }
      expect(ctx.stroke).toHaveBeenCalled();
      expect(ctx.fillText).toHaveBeenCalled();
    });

    it('xuất và nhập lại trọn vẹn tệp vở .luink (round-trip) bảo toàn toàn bộ đối tượng Toán & tương thích ngược tệp cũ', async () => {
      const store = useInkNotebookStore.getState();
      store.renameActiveNotebook('Giáo án Tích phân & Hình học');
      store.addIntegralVisual({
        id: 'intg-iso',
        x: 120,
        y: 160,
        ...createDefaultIntegralVisual('washer-ox'),
      });
      store.addText({
        id: 'txt-iso',
        x: 120,
        y: 90,
        text: '\\int_0^1 x^2\\,dx = \\frac{1}{3}',
        color: '#0F172A',
        fontSize: 22,
        isMath: true,
      });

      const activeNb = selectActiveNotebook(useInkNotebookStore.getState());
      expect(buildSafeLuinkFilename(activeNb.title)).toBe('giao-an-tich-phan-hinh-hoc.luink');

      const jsonText = await serializeNotebookToLuinkJson(activeNb);
      expect(jsonText).toContain(LUINK_ARCHIVE_MAGIC);

      const parsed = await parseLuinkJsonToNotebook(jsonText);
      expect(parsed.title).toBe('Giáo án Tích phân & Hình học');
      expect(parsed.pages).toHaveLength(1);
      expect(parsed.pages[0]!.integralVisuals).toHaveLength(1);
      expect(parsed.pages[0]!.texts).toHaveLength(1);

      const imported = useInkNotebookStore.getState().importNotebookSnapshot(parsed);
      expect(imported.id).not.toBe(activeNb.id);
      expect(imported.pages[0]!.integralVisuals![0]!.mode).toBe('revolution-3d');

      // Tương thích ngược: tệp .luink cũ còn trường algebraDiagrams phải nhập được không lỗi
      const legacyJson = JSON.stringify({
        magic: LUINK_ARCHIVE_MAGIC,
        version: 1,
        exportedAt: '2026-01-01T00:00:00.000Z',
        notebook: {
          id: 'legacy-nb',
          title: 'Vở cũ',
          pages: [{ id: 'p-old', strokes: [], algebraDiagrams: [{ id: 'old-alg' }] }],
        },
      });
      const legacyParsed = await parseLuinkJsonToNotebook(legacyJson);
      expect(legacyParsed.pages).toHaveLength(1);
      expect(legacyParsed.pages[0]!.integralVisuals).toEqual([]);

      await expect(parseLuinkJsonToNotebook('{"invalid":true}')).rejects.toThrow();
    });
  });
});
