import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  compileMathExpression,
  computeAutoFitYRange,
  computeGeoLengthCm,
  computePolygonAreaCm2,
  computeProtractorArcSweepDeg,
  createBlankInkPage,
  evaluateSolidConstructions,
  exportGeoSceneToPngDataUrl,
  findCurveIntersections,
  generateVariationTableFromExpression,
  getSolidPresetSchema,
  parsePageRangeInput,
  RULER_PX_PER_CM,
  selectActiveInkPage,
  selectActiveNotebook,
  snapPointToRulerEdge,
  SOLID_3D_EXAM_TEMPLATES,
  useInkNotebookStore,
  type InkPage,
} from '@/features/math-ink';
import { MathInkPage } from '@/pages/math-ink/MathInkPage';

describe('Đợt 3 Nâng cấp sâu /bang-viet: Đồ thị f=g, BBT [a;b], Mẫu 3D, GeoGebra đo động, Thước 180°, Màn che 3 chế độ & Xuất PDF', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
    window.localStorage.clear();
  });

  it('Đồ thị & BBT: tìm đúng giao điểm x^2 = x + 2, cắt tỉa tiệm cận khi Tự căn trục và khảo sát BBT trên đoạn [-1; 3]', () => {
    const f1 = compileMathExpression('x^2');
    const f2 = compileMathExpression('x + 2');
    expect(f1.ok && f2.ok).toBe(true);
    if (!f1.ok || !f2.ok) return;

    const inters = findCurveIntersections(
      (x) => f1.evaluate(x),
      (x) => f2.evaluate(x),
      -4,
      4,
      -5,
      6,
    );
    expect(inters).toHaveLength(2);
    expect(inters[0]!.x).toBeCloseTo(-1, 2);
    expect(inters[0]!.y).toBeCloseTo(1, 2);
    expect(inters[1]!.x).toBeCloseTo(2, 2);
    expect(inters[1]!.y).toBeCloseTo(4, 2);

    // Không nhận nhầm điểm gián đoạn 1/x tại x = 0 là giao điểm với y = 0
    const inv = compileMathExpression('1/x');
    if (inv.ok) {
      const poleInters = findCurveIntersections(
        (x) => inv.evaluate(x),
        () => 0,
        -3,
        3,
        -5,
        5,
      );
      expect(poleInters).toHaveLength(0);
    }

    // Tự căn trục cho hàm phân thức (2x-1)/(x-1) không bị nổ khung bởi tiệm cận đứng x = 1
    const rat = compileMathExpression('(2x - 1)/(x - 1)');
    if (rat.ok) {
      const fitted = computeAutoFitYRange([(x) => rat.evaluate(x)], -5, 5);
      expect(fitted.yMax - fitted.yMin).toBeLessThan(40);
      expect(fitted.yMax).toBeGreaterThan(2);
    }

    // Khảo sát y = x^3 - 3x + 2 trên đoạn đóng [-1; 3] -> cực đại f(-1)=4, cực tiểu f(1)=0, đầu mút f(3)=20
    const vtClosed = generateVariationTableFromExpression('x^3 - 3x + 2', -10, 10, {
      a: -1,
      b: 3,
    });
    expect(vtClosed.ok).toBe(true);
    if (!vtClosed.ok) return;
    expect(vtClosed.xPoints).toEqual(['-1', '1', '3']);
    expect(vtClosed.yValues).toEqual(['4', '0', '20']);
    expect(vtClosed.extremaSummary).toEqual({ maxLabel: '20', minLabel: '0' });
  });

  it('Hình 3D & GeoGebra: 5 mẫu bài toán kinh điển hợp lệ (SA ⊥ đáy thẳng đứng) & GeoGebra đo cm/cm² + xuất PNG 2×', () => {
    expect(SOLID_3D_EXAM_TEMPLATES).toHaveLength(5);

    const saQuadSchema = getSolidPresetSchema('pyramid-quad-sa');
    const vS = saQuadSchema.vertices.find((v) => v.id === 'S')!;
    const vA = saQuadSchema.vertices.find((v) => v.id === 'A')!;
    // Đỉnh S nằm thẳng đứng ngay trên A để SA ⊥ (ABCD) chuẩn SGK
    expect(vS.pos.x).toBeCloseTo(vA.pos.x, 5);
    expect(vS.pos.z).toBeCloseTo(vA.pos.z, 5);
    expect(vS.pos.y).toBeGreaterThan(vA.pos.y);

    for (const tpl of SOLID_3D_EXAM_TEMPLATES) {
      const sc = getSolidPresetSchema(tpl.preset);
      const evaluated = evaluateSolidConstructions(sc, tpl.constructions, '#111827');
      expect(evaluated.constructedPoints.length).toBeGreaterThan(0);
      for (const pt of evaluated.allPoints3D.values()) {
        expect(Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)).toBe(true);
      }
    }

    // Đo độ dài & diện tích tam giác vuông 3 cm × 4 cm -> diện tích = 6 cm²
    const pA = { x: 0, y: 0 };
    const pB = { x: 3 * RULER_PX_PER_CM, y: 0 };
    const pC = { x: 0, y: 4 * RULER_PX_PER_CM };
    expect(computeGeoLengthCm(pA, pB)).toBeCloseTo(3, 3);
    expect(computePolygonAreaCm2([pA, pB, pC])).toBeCloseTo(6, 3);

    // Xuất hình dựng GeoGebra thành PNG 2× nền trong suốt
    const fakeCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      translate: vi.fn(),
      clip: vi.fn(),
      rect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      strokeText: vi.fn(),
      measureText: vi.fn(() => ({ width: 28 })),
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    const toDataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,iVBORw0KGgo=');

    try {
      const geoPage: InkPage = {
        ...createBlankInkPage('pg-geo-exp'),
        geoObjects: [
          {
            id: 'gp-a',
            kind: 'geo-point',
            pointMode: 'free',
            x: 100,
            y: 100,
            label: 'A',
            color: '#1D4ED8',
          },
          {
            id: 'gp-b',
            kind: 'geo-point',
            pointMode: 'free',
            x: 240,
            y: 100,
            label: 'B',
            color: '#1D4ED8',
          },
          {
            id: 'gl-ab',
            kind: 'geo-line',
            lineMode: 'segment',
            p1Id: 'gp-a',
            p2Id: 'gp-b',
            style: 'solid',
            color: '#1D4ED8',
            width: 2,
            showMeasure: true,
          },
        ],
      };
      const exported = exportGeoSceneToPngDataUrl(geoPage, { scale: 2, transparent: true });
      expect(exported?.filename).toBe('hinh-dung-geogebra.png');
      expect(exported?.width).toBeGreaterThan(140);
    } finally {
      getCtxSpy.mockRestore();
      toDataUrlSpy.mockRestore();
    }
  });

  it('Thước đo độ 180° & Khoảng trang PDF: hút điểm lên vành cung R, tính góc quét Δθ = 90° & parse khoảng trang chuẩn', () => {
    const protractor = {
      x: 400,
      y: 500,
      angleDeg: 0,
      length: 420,
      mode: 'protractor' as const,
      protractorRadius: 160,
    };

    // Điểm ở góc 90° cách tâm 168px (sát vành R=160) -> hút chính xác về (400, 340)
    const snappedTop = snapPointToRulerEdge(400, 500 - 168, protractor);
    expect(snappedTop).not.toBeNull();
    expect(snappedTop!.x).toBeCloseTo(400, 2);
    expect(snappedTop!.y).toBeCloseTo(340, 2);

    // Điểm sát đường kính đáy (460, 506) -> hút thẳng về y = 500
    const snappedBase = snapPointToRulerEdge(460, 506, protractor);
    expect(snappedBase).not.toBeNull();
    expect(snappedBase!.x).toBeCloseTo(460, 2);
    expect(snappedBase!.y).toBeCloseTo(500, 2);

    // Góc quét cung từ 0° (560, 500) lên 90° (400, 340) đúng bằng 90°
    const sweep = computeProtractorArcSweepDeg({ x: 560, y: 500 }, { x: 400, y: 340 }, protractor);
    expect(sweep).toBe(90);

    // Phân tích khoảng trang PDF "1-3, 5, 2, 99" trên vở 6 trang -> [0, 1, 2, 4]
    expect(parsePageRangeInput('1-3, 5, 2, 99', 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRangeInput('4-2', 5)).toEqual([1, 2, 3]);
  });

  it('UI tích hợp: chuyển Thước cm ↔ Đo độ 180°, Màn che 3 chế độ, Giấy 3 cỡ ô li/4 màu, PdfExportModal & Chèn kèm BBT từ Đồ thị', async () => {
    render(
      createElement(MemoryRouter, { initialEntries: ['/bang-viet'] }, createElement(MathInkPage)),
    );

    // 1. Bật Thước -> bấm chuyển sang Thước đo độ 180° -> kiểm tra kim ngắm ∠60° rồi chuyển về Thước cm
    fireEvent.click(screen.getByTestId('ink-math-menu-btn'));
    fireEvent.click(screen.getByTestId('ink-ruler-toggle'));
    expect(screen.getByTestId('ink-canvas-ruler')).toHaveAttribute('data-mode', 'ruler');
    fireEvent.click(screen.getByTestId('ruler-mode-toggle-btn'));
    expect(screen.getByTestId('ink-canvas-ruler')).toHaveAttribute('data-mode', 'protractor');
    expect(screen.getByTestId('protractor-arm-readout')).toHaveTextContent('∠60°');
    fireEvent.click(screen.getByTestId('ruler-close-btn'));

    // 2. Nhấn Alt+R bật Màn che bài giảng -> chuyển giữa Rèm dọc, Cột phải và Đèn rọi Spotlight
    fireEvent.keyDown(window, { key: 'r', altKey: true });
    expect(screen.getByTestId('ink-teaching-curtain')).toHaveAttribute(
      'data-curtain-mode',
      'vertical',
    );
    fireEvent.click(screen.getByTestId('curtain-mode-right-column'));
    expect(screen.getByTestId('ink-teaching-curtain')).toHaveAttribute(
      'data-curtain-mode',
      'right-column',
    );
    fireEvent.click(screen.getByTestId('curtain-mode-spotlight'));
    expect(screen.getByTestId('curtain-spotlight-window')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ink-curtain-close'));
    expect(screen.queryByTestId('ink-teaching-curtain')).not.toBeInTheDocument();

    // 3. Mở Ngăn kéo (≡) -> chọn Ô li nhỏ + Màu giấy Kem dịu mắt -> bấm Xuất PDF mở PdfExportModal
    fireEvent.click(screen.getByTestId('ink-drawer-toggle'));
    fireEvent.click(screen.getByTestId('paper-pattern-math-sm'));
    fireEvent.click(screen.getByTestId('paper-tint-cream'));
    const nb = selectActiveNotebook(useInkNotebookStore.getState());
    expect(nb.paper.pattern).toBe('math-sm');
    expect(nb.paper.backgroundColor).toBe('#FCFBF7');
    expect(screen.getByTestId('ink-copy-page-png')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('ink-export-pdf'));
    await waitFor(() => {
      expect(screen.getByTestId('pdf-export-modal')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('pdf-range-custom'));
    expect(screen.getByTestId('pdf-range-input')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });

    // 4. Mở Đồ thị hàm số f(x) -> bấm "+ Chèn kèm BBT" -> chèn đồng thời cả Đồ thị và Bảng biến thiên vào trang
    fireEvent.click(screen.getByTestId('ink-math-menu-btn'));
    fireEvent.click(screen.getByTestId('ink-graph-btn'));
    const withBbtBtn = await screen.findByTestId('graph-insert-with-bbt-btn');
    fireEvent.click(withBbtBtn);

    const activePg = selectActiveInkPage(useInkNotebookStore.getState());
    expect(activePg.graphs).toHaveLength(1);
    expect(activePg.variationTables).toHaveLength(1);
  });
});
