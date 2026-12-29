import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  alignUnifiedSelectionOnPage,
  computeDragSnapAdjustment,
  copyMathObjectPngToClipboard,
  createBlankInkPage,
  formatRulerLengthCm,
  RULER_PX_PER_CM,
  selectActiveNotebook,
  snapRulerAngleDeg,
  useInkNotebookStore,
  type InkPage,
} from '@/features/math-ink';
import { MathInkPage } from '@/pages/math-ink/MathInkPage';

describe('Nhánh A UX Bảng viết: Lưới toàn trang, Thước bắt góc & đo cm, Snap Guides, Align & Chép PNG Clipboard', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
    window.localStorage.clear();
  });

  it('ink-store: insertPageAt chèn đúng giữa các trang và duplicatePageAt nhân bản trang chỉ định', () => {
    const store = useInkNotebookStore.getState();
    store.addText({
      id: 'txt-p1',
      x: 100,
      y: 100,
      text: 'Trang 1',
      color: '#111827',
      fontSize: 18,
      isMath: false,
    });
    store.addPage();
    store.addText({
      id: 'txt-p2',
      x: 100,
      y: 100,
      text: 'Trang 2',
      color: '#111827',
      fontSize: 18,
      isMath: false,
    });
    expect(selectActiveNotebook(useInkNotebookStore.getState()).pages).toHaveLength(2);

    // Chèn trang trống vào ngay sau Trang 1 (index 0 -> trở thành index 1)
    useInkNotebookStore.getState().insertPageAt(0);
    const nbAfterInsert = selectActiveNotebook(useInkNotebookStore.getState());
    expect(nbAfterInsert.pages).toHaveLength(3);
    expect(nbAfterInsert.activePageIndex).toBe(1);
    expect(nbAfterInsert.pages[0]!.texts[0]!.text).toBe('Trang 1');
    expect(nbAfterInsert.pages[1]!.texts).toHaveLength(0);
    expect(nbAfterInsert.pages[2]!.texts[0]!.text).toBe('Trang 2');

    // Nhân bản đích danh Trang 1 (index 0 -> tạo bản sao tại index 1)
    useInkNotebookStore.getState().duplicatePageAt(0);
    const nbAfterDup = selectActiveNotebook(useInkNotebookStore.getState());
    expect(nbAfterDup.pages).toHaveLength(4);
    expect(nbAfterDup.pages[1]!.texts[0]!.text).toBe('Trang 1');
    expect(nbAfterDup.pages[1]!.id).not.toBe(nbAfterDup.pages[0]!.id);
  });

  it('InkCanvasRuler: bắt góc từ tính ±2.5° vào bội 15° chuẩn, bỏ hít khi giữ Alt và quy đổi chuẩn A4 cm', () => {
    expect(snapRulerAngleDeg(14)).toEqual({ angleDeg: 15, snapped: true });
    expect(snapRulerAngleDeg(46.5)).toEqual({ angleDeg: 45, snapped: true });
    expect(snapRulerAngleDeg(89)).toEqual({ angleDeg: 90, snapped: true });
    expect(snapRulerAngleDeg(358.2)).toEqual({ angleDeg: 0, snapped: true });
    expect(snapRulerAngleDeg(22)).toEqual({ angleDeg: 22, snapped: false });

    // Giữ Alt -> tắt hít, giữ nguyên góc làm tròn 1°
    expect(snapRulerAngleDeg(14, true)).toEqual({ angleDeg: 14, snapped: false });

    // Quy đổi độ dài A4 chuẩn (960px = 21.0 cm)
    expect(formatRulerLengthCm(RULER_PX_PER_CM * 6.4)).toBe('6.4 cm');
    expect(formatRulerLengthCm(960)).toBe('21.0 cm');
  });

  it('snapGuidesEngine: hít ±6px vào trục giữa trang & mép đối tượng khác, tắt hít khi disabled và align bảo toàn bất biến', () => {
    const page: InkPage = {
      ...createBlankInkPage('pg-snap'),
      solids3d: [
        {
          id: 's-target',
          preset: 'cube',
          x: 100,
          y: 120,
          width: 200,
          height: 180,
          yaw: 30,
          pitch: 20,
          color: '#111827',
          lineWidth: 2,
          showLabels: true,
          showAuxLines: true,
          dashedHidden: true,
        },
        {
          id: 's-mover',
          preset: 'pyramid-quad',
          x: 340,
          y: 400,
          width: 200,
          height: 180,
          yaw: 30,
          pitch: 20,
          color: '#111827',
          lineWidth: 2,
          showLabels: true,
          showAuxLines: true,
          dashedHidden: true,
        },
      ],
    };

    // 1. Kéo s-mover sao cho tâm X (340 + 100 + dx = 440 + dx) gần trục giữa trang (960 / 2 = 480) ở khoảng cách 3px
    const snapCenter = computeDragSnapAdjustment(
      page,
      new Set(['s-mover']),
      37, // 440 + 37 = 477 -> cách 480 đúng 3px <= 6px -> hít về dx = 40
      10,
      { width: 960, height: 1358 },
    );
    expect(snapCenter.snappedDx).toBe(40);
    expect(snapCenter.guides.some((g) => g.orientation === 'vertical' && g.isPageCenter)).toBe(
      true,
    );

    // 2. Kéo s-mover về gần mép trái s-target (x = 100) ở khoảng cách 4px -> hít đúng x = 100 (dx = -240)
    const snapEdge = computeDragSnapAdjustment(page, new Set(['s-mover']), -236, 0, {
      width: 960,
      height: 1358,
    });
    expect(snapEdge.snappedDx).toBe(-240);
    expect(snapEdge.guides.some((g) => g.orientation === 'vertical' && g.position === 100)).toBe(
      true,
    );

    // 3. Tắt hít khi giữ Alt (`disabled: true`)
    const noSnap = computeDragSnapAdjustment(
      page,
      new Set(['s-mover']),
      37,
      10,
      { width: 960, height: 1358 },
      { disabled: true },
    );
    expect(noSnap.snappedDx).toBe(37);
    expect(noSnap.guides).toHaveLength(0);

    // 4. Căn trái & căn giữa 2 đối tượng bảo toàn bất biến
    const alignedLeft = alignUnifiedSelectionOnPage(page, new Set(['s-target', 's-mover']), 'left');
    expect(page.solids3d[1]!.x).toBe(340);
    expect(alignedLeft.solids3d[0]!.x).toBe(100);
    expect(alignedLeft.solids3d[1]!.x).toBe(100);

    const alignedCenter = alignUnifiedSelectionOnPage(
      page,
      new Set(['s-target', 's-mover']),
      'center-x',
    );
    expect(alignedCenter.solids3d[0]!.x).toBe(220);
    expect(alignedCenter.solids3d[1]!.x).toBe(220);
  });

  it('copyMathObjectPngToClipboard: ghi ClipboardItem image/png khi trình duyệt hỗ trợ và fallback tải file khi bị chặn', async () => {
    const fakeCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      fillRect: vi.fn(),
      clearRect: vi.fn(),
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
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    const toDataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,iVBORw0KGgo=');

    const writeMock = vi.fn().mockResolvedValue(undefined);
    const origClipboard = navigator.clipboard;
    const origClipboardItem = globalThis.ClipboardItem;

    Object.defineProperty(navigator, 'clipboard', {
      value: { write: writeMock },
      configurable: true,
    });
    (globalThis as unknown as { ClipboardItem: unknown }).ClipboardItem = class MockClipboardItem {
      readonly items: Record<string, Blob>;
      constructor(items: Record<string, Blob>) {
        this.items = items;
      }
    };

    try {
      const page: InkPage = {
        ...createBlankInkPage('pg-clip'),
        solids3d: [
          {
            id: 's-clip',
            preset: 'cube',
            x: 0,
            y: 0,
            width: 220,
            height: 200,
            yaw: 30,
            pitch: 20,
            color: '#111827',
            lineWidth: 2,
            showLabels: true,
            showAuxLines: true,
            dashedHidden: true,
          },
        ],
      };

      const okRes = await copyMathObjectPngToClipboard(page, 's-clip');
      expect(okRes.ok).toBe(true);
      expect(okRes.method).toBe('clipboard');
      expect(writeMock).toHaveBeenCalledTimes(1);

      // Giả lập trình duyệt từ chối Clipboard -> fallback sang tải file an toàn
      writeMock.mockRejectedValueOnce(new Error('NotAllowedError'));
      const fallbackRes = await copyMathObjectPngToClipboard(page, 's-clip');
      expect(fallbackRes.ok).toBe(true);
      expect(fallbackRes.method).toBe('download-fallback');
    } finally {
      getCtxSpy.mockRestore();
      toDataUrlSpy.mockRestore();
      Object.defineProperty(navigator, 'clipboard', {
        value: origClipboard,
        configurable: true,
      });
      (globalThis as unknown as { ClipboardItem: unknown }).ClipboardItem = origClipboardItem;
    }
  });

  it('UI tích hợp: mở Modal Lưới toàn trang chèn trang tại chỗ, bật Thước nâng cấp & bấm Chép PNG trên thanh mini', async () => {
    useInkNotebookStore.getState().commitPageMutation((pg) => ({
      ...pg,
      solids3d: [
        {
          id: 's-ui-copy',
          preset: 'cube',
          x: 0,
          y: 0,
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
    }));

    render(
      createElement(MemoryRouter, { initialEntries: ['/bang-viet'] }, createElement(MathInkPage)),
    );

    // 1. Mở popover Trang -> bấm nút Lưới -> mở InkPageOverviewModal -> chèn trang trống sau Trang 1
    fireEvent.click(screen.getByTestId('hud-pages-toggle'));
    fireEvent.click(screen.getByTestId('hud-pages-overview-btn'));
    expect(screen.getByTestId('ink-page-overview-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('overview-insert-after-0'));
    expect(selectActiveNotebook(useInkNotebookStore.getState()).pages).toHaveLength(2);
    fireEvent.click(screen.getByTestId('overview-close-btn'));
    expect(screen.queryByTestId('ink-page-overview-modal')).not.toBeInTheDocument();

    // Quay lại Trang 1 để kiểm tra thước & nút Chép PNG
    useInkNotebookStore.getState().selectPage(0);

    // 2. Bật Thước kẻ nâng cấp -> kiểm tra 2 tay nắm xoay và nút +15°
    fireEvent.click(screen.getByTestId('ink-math-menu-btn'));
    fireEvent.click(screen.getByTestId('ink-ruler-toggle'));
    expect(screen.getByTestId('ink-canvas-ruler')).toBeInTheDocument();
    expect(screen.getByTestId('ruler-rotate-handle-left')).toBeInTheDocument();
    expect(screen.getByTestId('ruler-rotate-handle-right')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ruler-rot-plus15'));
    expect(screen.getByTestId('ruler-angle-readout')).toHaveTextContent('15°');
    fireEvent.click(screen.getByTestId('ruler-close-btn'));
    expect(screen.queryByTestId('ink-canvas-ruler')).not.toBeInTheDocument();

    // 3. Chọn khối 3D ở (0,0) -> thấy nút Chép PNG 1 chạm bên cạnh Tải PNG
    fireEvent.click(screen.getByTestId('ink-select-pointer-btn'));
    const canvas = screen.getByTestId('math-ink-canvas');
    fireEvent.pointerDown(canvas, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(canvas, { clientX: 0, clientY: 0 });
    await waitFor(() => {
      expect(screen.getByTestId('object-mini-copy-png-btn')).toBeInTheDocument();
      expect(screen.getByTestId('object-mini-export-png-btn')).toBeInTheDocument();
    });
  });
});
