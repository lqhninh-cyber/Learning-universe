import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  compileMathExpression,
  createBlankInkPage,
  createDefaultIntegralVisual,
  exportMathObjectToPngDataUrl,
  generateVariationTableFromExpression,
  selectActiveInkPage,
  useInkNotebookStore,
  type InkPage,
} from '@/features/math-ink';
import { MathInkPage } from '@/pages/math-ink/MathInkPage';

describe('Nâng cấp tối ưu Bảng viết: Tham số m, Tự lập BBT, Live 3D/Đồ thị & Xuất PNG 2×', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
    window.localStorage.clear();
  });

  it('compileMathExpression hỗ trợ tham số trượt m (kể cả nhân ngầm mx) mà không ảnh hưởng hàm 1 biến x', () => {
    const cubicM = compileMathExpression('x^3 - 3x + m');
    expect(cubicM.ok).toBe(true);
    if (!cubicM.ok) return;
    expect(cubicM.usesParamM).toBe(true);
    expect(cubicM.evaluate(1, 5)).toBeCloseTo(3, 6);
    expect(cubicM.evaluate(1, -2)).toBeCloseTo(-4, 6);
    expect(cubicM.evaluate(1)).toBeCloseTo(-2, 6);

    const lineM = compileMathExpression('mx + 1');
    expect(lineM.ok).toBe(true);
    if (!lineM.ok) return;
    expect(lineM.usesParamM).toBe(true);
    expect(lineM.evaluate(2, 3)).toBeCloseTo(7, 6);

    const plain = compileMathExpression('x^2 + 1');
    expect(plain.ok).toBe(true);
    if (plain.ok) {
      expect(plain.usesParamM).toBe(false);
    }
  });

  it('generateVariationTableFromExpression tự tìm cực trị, tiệm cận đứng ||, dấu y′ và giới hạn tại ±∞', () => {
    // 1. Hàm bậc 3: y = x^3 - 3x + 2 -> cực trị tại x = -1 (y = 4) và x = 1 (y = 0)
    const cubic = generateVariationTableFromExpression('x^3 - 3x + 2');
    expect(cubic.ok).toBe(true);
    if (!cubic.ok) return;
    expect(cubic.xPoints).toEqual(['-∞', '-1', '1', '+∞']);
    expect(cubic.pointMarkers).toEqual(['zero', 'zero']);
    expect(cubic.intervalSigns).toEqual(['+', '-', '+']);
    expect(cubic.yValues).toEqual(['-∞', '4', '0', '+∞']);

    // 2. Hàm phân thức nhất biến: y = (2x - 1)/(x - 1) -> TCĐ x = 1 (||), TCN y = 2, nghịch biến trên 2 khoảng
    const rational = generateVariationTableFromExpression('(2x - 1)/(x - 1)');
    expect(rational.ok).toBe(true);
    if (!rational.ok) return;
    expect(rational.xPoints).toEqual(['-∞', '1', '+∞']);
    expect(rational.pointMarkers).toEqual(['double-bar']);
    expect(rational.intervalSigns).toEqual(['-', '-']);
    expect(rational.yValues[0]).toBe('2');
    expect(rational.yValues[2]).toBe('2');
    expect(rational.yValues[1]).toContain('-∞');
    expect(rational.yValues[1]).toContain('+∞');

    // 3. Biểu thức sai -> trả về ok: false an toàn
    const invalid = generateVariationTableFromExpression('x^2 + * @');
    expect(invalid.ok).toBe(false);
  });

  it('exportMathObjectToPngDataUrl kết xuất sắc nét 2× DPI cho Hình 3D, Đồ thị, BBT và Tích phân', () => {
    const fakeCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      roundRect: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      strokeText: vi.fn(),
      measureText: vi.fn((t: string) => ({ width: t.length * 6.5 })),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    const toDataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,AAAA');

    try {
      const page: InkPage = {
        ...createBlankInkPage('pg-export'),
        solids3d: [
          {
            id: 's3d-exp',
            preset: 'cube',
            x: 20,
            y: 20,
            width: 240,
            height: 220,
            yaw: 30,
            pitch: 20,
            color: '#111827',
            lineWidth: 2,
            showLabels: true,
            showAuxLines: true,
            dashedHidden: true,
          },
        ],
        graphs: [
          {
            id: 'gr-exp',
            x: 20,
            y: 20,
            width: 320,
            height: 220,
            xMin: -5,
            xMax: 5,
            yMin: -5,
            yMax: 5,
            showGrid: true,
            showSpecialPoints: true,
            functions: [{ id: 'f1', expression: 'x^3 - 3x', color: '#1D4ED8', visible: true }],
            paramM: { enabled: true, value: 1, min: -4, max: 4, showHorizontalLine: true },
          },
        ],
        integralVisuals: [
          {
            id: 'intg-exp',
            x: 20,
            y: 20,
            ...createDefaultIntegralVisual('washer-ox'),
          },
        ],
      };

      const solidRes = exportMathObjectToPngDataUrl(page, 's3d-exp', { scale: 2 });
      expect(solidRes).not.toBeNull();
      expect(solidRes!.filename).toBe('hinh-3d-cube.png');
      expect(solidRes!.dataUrl).toBe('data:image/png;base64,AAAA');

      const graphRes = exportMathObjectToPngDataUrl(page, 'gr-exp', { scale: 2 });
      expect(graphRes!.filename).toBe('do-thi-ham-so.png');

      const intgRes = exportMathObjectToPngDataUrl(page, 'intg-exp', { scale: 2 });
      expect(intgRes!.filename).toBe('tich-phan-revolution-3d.png');

      expect(exportMathObjectToPngDataUrl(page, 'missing-id')).toBeNull();
    } finally {
      getCtxSpy.mockRestore();
      toDataUrlSpy.mockRestore();
    }
  });

  it('UI tích hợp: Live Xoay 3D (1 mốc Undo), Live Đồ thị trượt tham số m (1 mốc Undo) & Tự lập BBT trong VariationTablePopover', async () => {
    useInkNotebookStore.getState().commitPageMutation((pg) => ({
      ...pg,
      solids3d: [
        {
          id: 'solid-live-1',
          preset: 'frustum-quad',
          x: 0,
          y: 0,
          width: 260,
          height: 240,
          yaw: 30,
          pitch: 20,
          color: '#111827',
          lineWidth: 2,
          showLabels: true,
          showAuxLines: true,
          dashedHidden: true,
          frustumRatio: 0.55,
        },
      ],
      graphs: [
        {
          id: 'graph-live-1',
          x: 400,
          y: 0,
          width: 340,
          height: 240,
          xMin: -5,
          xMax: 5,
          yMin: -5,
          yMax: 5,
          showGrid: true,
          showSpecialPoints: true,
          functions: [{ id: 'f1', expression: 'x^3 - 3x', color: '#1D4ED8', visible: true }],
        },
      ],
    }));

    render(
      createElement(MemoryRouter, { initialEntries: ['/bang-viet'] }, createElement(MathInkPage)),
    );

    // 1. Chọn khối 3D ở (0,0) -> thấy nút Xoay 3D & nút Tải PNG -> vào Live 3D -> tắt nhãn đỉnh & chốt (1 mốc Undo)
    fireEvent.click(screen.getByTestId('ink-select-pointer-btn'));
    const canvas = screen.getByTestId('math-ink-canvas');
    fireEvent.pointerDown(canvas, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(canvas, { clientX: 0, clientY: 0 });

    expect(screen.getByTestId('object-mini-export-png-btn')).toBeInTheDocument();
    const undoBeforeSolid = useInkNotebookStore.getState().undoStack.length;
    fireEvent.click(screen.getByTestId('object-mini-live-btn'));
    expect(screen.getByTestId('solid3d-live-stage-overlay')).toBeInTheDocument();

    const solidBar = screen.getByTestId('solid3d-live-control-bar');
    expect(solidBar.parentElement).toBe(document.body);
    expect(solidBar.style.zIndex).toBe('9990');

    fireEvent.click(screen.getByTestId('live-solid-labels-toggle'));
    fireEvent.change(screen.getByTestId('live-solid-frustum-slider'), { target: { value: '0.7' } });
    fireEvent.click(screen.getByTestId('live-solid-commit-btn'));

    expect(screen.queryByTestId('solid3d-live-stage-overlay')).not.toBeInTheDocument();
    const updatedSolid = selectActiveInkPage(useInkNotebookStore.getState()).solids3d[0]!;
    expect(updatedSolid.showLabels).toBe(false);
    expect(updatedSolid.frustumRatio).toBeCloseTo(0.7, 2);
    expect(useInkNotebookStore.getState().undoStack.length).toBe(undoBeforeSolid + 1);

    // 2. Mở VariationTablePopover bằng Alt+B -> gõ x^3 - 3x + 2 -> bấm Tự điền -> chèn vào trang
    fireEvent.keyDown(window, { key: 'b', altKey: true });
    const exprInput = await screen.findByTestId('vt-auto-expr-input');
    fireEvent.change(exprInput, { target: { value: 'x^3 - 3x + 2' } });
    fireEvent.click(screen.getByTestId('vt-auto-generate-btn'));
    fireEvent.click(screen.getByTestId('insert-variation-table-confirm'));

    const insertedTables = selectActiveInkPage(useInkNotebookStore.getState()).variationTables;
    expect(insertedTables).toHaveLength(1);
    expect(insertedTables[0]!.xPoints).toEqual(['-∞', '-1', '1', '+∞']);
    expect(insertedTables[0]!.yValues).toEqual(['-∞', '4', '0', '+∞']);

    // 3. Mở FunctionGraphPopover bằng Alt+D -> bật Tham số trượt m -> chèn -> vào Live Đồ thị -> trượt m = 2.5 -> chốt (1 mốc Undo)
    fireEvent.keyDown(window, { key: 'd', altKey: true });
    fireEvent.click(await screen.findByTestId('graph-param-m-toggle'));
    fireEvent.click(screen.getByTestId('insert-graph-confirm'));

    const undoBeforeGraphLive = useInkNotebookStore.getState().undoStack.length;
    fireEvent.click(screen.getByTestId('object-mini-live-btn'));
    expect(screen.getByTestId('graph-live-stage-overlay')).toBeInTheDocument();

    const graphBar = screen.getByTestId('graph-live-control-bar');
    expect(graphBar.parentElement).toBe(document.body);
    expect(graphBar.style.zIndex).toBe('9990');

    fireEvent.change(screen.getByTestId('live-graph-scrubber'), { target: { value: '2.5' } });
    fireEvent.click(screen.getByTestId('live-graph-commit-btn'));

    expect(screen.queryByTestId('graph-live-stage-overlay')).not.toBeInTheDocument();
    const lastGraph = selectActiveInkPage(useInkNotebookStore.getState()).graphs.slice(-1)[0]!;
    expect(lastGraph.paramM?.enabled).toBe(true);
    expect(lastGraph.paramM?.value).toBeCloseTo(2.5, 2);
    expect(useInkNotebookStore.getState().undoStack.length).toBe(undoBeforeGraphLive + 1);
  });
});
