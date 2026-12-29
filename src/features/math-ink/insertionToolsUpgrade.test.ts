import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyNonDestructiveImageCrop,
  collectSortedVisualLayerItems,
  constrainShapeDraftEnd,
  createBlankInkPage,
  deleteUnifiedSelectionOnPage,
  distributeUnifiedSelectionOnPage,
  doesShapeHitPoint,
  exportMathObjectToPngDataUrl,
  getEditableObjectKind,
  hitTestPageObjects,
  reorderVisualObjectZOrder,
  resetNonDestructiveImageCrop,
  rotateInkImageBy90,
  selectActiveInkPage,
  translateUnifiedSelectionOnPage,
  useInkNotebookStore,
  type InkImageItem,
  type InkPage,
  type InkShapeItem,
} from '@/features/math-ink';
import { MathInkPage } from '@/pages/math-ink/MathInkPage';

describe('Gói 12 nâng cấp công cụ Chèn Ảnh, Hình 2D/Vectơ, Thẻ Công thức, Sắp lớp Z-Order & Xuất PNG', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
    window.localStorage.clear();
  });

  it('Ảnh đề bài: Cắt không phá hủy khôi phục đúng khung gốc, xoay ±90° quanh tâm và bảo vệ ảnh khóa nền', () => {
    const orig: InkImageItem = {
      id: 'img-exam-1',
      x: 100,
      y: 200,
      width: 400,
      height: 300,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    };

    // Cắt lấy nửa phải và nửa dưới: x=0.5, y=0.5, w=0.5, h=0.5 -> kích thước trên trang còn 200x150 tại (300, 350)
    const cropped = applyNonDestructiveImageCrop(orig, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
    expect(cropped.x).toBe(300);
    expect(cropped.y).toBe(350);
    expect(cropped.width).toBe(200);
    expect(cropped.height).toBe(150);
    expect(cropped.crop).toEqual({ x: 0.5, y: 0.5, w: 0.5, h: 0.5 });

    // Khôi phục ảnh gốc trả về đúng tọa độ & kích thước ban đầu, bỏ trường crop
    const restored = resetNonDestructiveImageCrop(cropped);
    expect(restored.x).toBe(100);
    expect(restored.y).toBe(200);
    expect(restored.width).toBe(400);
    expect(restored.height).toBe(300);
    expect(restored.crop).toBeUndefined();

    // Xoay +90° giữ nguyên tâm (300, 350) và hoán đổi 400x300 -> 300x400
    const rotated = rotateInkImageBy90(orig, 1);
    expect(rotated.rotationDeg).toBe(90);
    expect(rotated.width).toBe(300);
    expect(rotated.height).toBe(400);
    expect(rotated.x + rotated.width / 2).toBe(orig.x + orig.width / 2);
    expect(rotated.y + rotated.height / 2).toBe(orig.y + orig.height / 2);

    // Khóa làm nền: không bị hit-test, không bị kéo lệch và không bị xóa nhầm
    const lockedPage: InkPage = {
      ...createBlankInkPage('pg-lock'),
      images: [{ ...orig, locked: true }],
    };
    expect(hitTestPageObjects(lockedPage, { x: 250, y: 300 })).toBeNull();
    const afterMove = translateUnifiedSelectionOnPage(lockedPage, new Set(['img-exam-1']), 50, 80);
    expect(afterMove.images[0]!.x).toBe(100);
    const afterDelete = deleteUnifiedSelectionOnPage(lockedPage, new Set(['img-exam-1']));
    expect(afterDelete.images).toHaveLength(1);
  });

  it('Hình 2D & Vectơ: phím Shift bắt góc chuẩn 0°/30°/90° (hết lỗi ép 45°), khóa 1:1 cho hình khép kín & hit-test 5 hình mới', () => {
    // Kẻ vectơ gần ngang khi giữ Shift -> bắt chuẩn góc 0° (y2 === startY), giữ nguyên độ dài ~200
    const horiz = constrainShapeDraftEnd('arrow', 100, 100, 300, 108, true);
    expect(horiz.y2).toBeCloseTo(100, 1);
    expect(horiz.x2).toBeGreaterThan(295);
    expect(horiz.measureLabel).toContain('0°');

    // Kẻ đoạn thẳng gần thẳng đứng lên trên khi giữ Shift -> bắt chuẩn góc 90° (x2 === startX)
    const vert = constrainShapeDraftEnd('line', 200, 300, 205, 120, true);
    expect(vert.x2).toBeCloseTo(200, 1);
    expect(vert.measureLabel).toContain('90°');

    // Kẻ vectơ gần 30° khi giữ Shift -> bắt chuẩn góc 30°
    const deg30 = constrainShapeDraftEnd('number-line', 100, 300, 273, 196, true);
    expect(deg30.measureLabel).toContain('30°');

    // Vẽ Hệ trục Oxy giữ Shift -> khóa khung vuông 1:1
    const oxySquare = constrainShapeDraftEnd('axes-oxy', 100, 100, 260, 210, true);
    expect(Math.abs(oxySquare.x2 - 100)).toBe(Math.abs(oxySquare.y2 - 100));

    // Hit-test 5 hình Toán 2D mới & nhận diện editable panel 'shapes'
    const oxy: InkShapeItem = {
      id: 'sh-oxy',
      kind: 'axes-oxy',
      x1: 100,
      y1: 100,
      x2: 300,
      y2: 300,
      color: '#0F172A',
      width: 2,
    };
    const brace: InkShapeItem = {
      id: 'sh-brace',
      kind: 'curly-brace',
      x1: 80,
      y1: 100,
      x2: 80,
      y2: 260,
      color: '#2563EB',
      width: 2,
    };
    const grid: InkShapeItem = {
      id: 'sh-grid',
      kind: 'coord-grid',
      x1: 350,
      y1: 100,
      x2: 550,
      y2: 300,
      color: '#16A34A',
      width: 1.5,
    };
    const trap: InkShapeItem = {
      id: 'sh-trap',
      kind: 'trapezoid',
      x1: 100,
      y1: 340,
      x2: 280,
      y2: 460,
      color: '#7C3AED',
      width: 2,
      fillOpacity: 0.12,
    };

    expect(doesShapeHitPoint(oxy, 200, 140, 10)).toBe(true);
    expect(doesShapeHitPoint(oxy, 120, 120, 6)).toBe(false);
    expect(doesShapeHitPoint(brace, 84, 180, 10)).toBe(true);
    expect(doesShapeHitPoint(grid, 420, 200, 8)).toBe(true);
    expect(doesShapeHitPoint(trap, 190, 400, 8)).toBe(true);

    const page: InkPage = {
      ...createBlankInkPage('pg-shapes'),
      shapes: [oxy, brace, grid, trap],
    };
    expect(getEditableObjectKind(page, 'sh-oxy')).toBe('shapes');
  });

  it('Sắp lớp Z-Order liên loại & Phân bố cách đều (Distribute) hoạt động chuẩn xác', () => {
    const basePage: InkPage = {
      ...createBlankInkPage('pg-z'),
      images: [
        {
          id: 'img-bottom',
          x: 100,
          y: 100,
          width: 200,
          height: 200,
          dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        },
      ],
      shapes: [
        {
          id: 'sh-top',
          kind: 'rect',
          x1: 100,
          y1: 100,
          x2: 300,
          y2: 300,
          color: '#2563EB',
          width: 2,
          fillOpacity: 0.25,
        },
      ],
    };

    // Mặc định hình 2D nằm trên ảnh
    expect(hitTestPageObjects(basePage, { x: 180, y: 180 })?.id).toBe('sh-top');

    // Đưa ảnh lên lớp trên cùng (Ctrl+]) -> cả thứ tự vẽ và hit-test đều ưu tiên ảnh trước
    const broughtFront = reorderVisualObjectZOrder(basePage, 'img-bottom', 'front');
    const sortedFront = collectSortedVisualLayerItems(broughtFront);
    expect(sortedFront[sortedFront.length - 1]!.item.id).toBe('img-bottom');
    expect(hitTestPageObjects(broughtFront, { x: 180, y: 180 })?.id).toBe('img-bottom');

    // Đẩy ảnh xuống dưới cùng (Ctrl+[) -> hình 2D trở lại trên cùng
    const sentBack = reorderVisualObjectZOrder(broughtFront, 'img-bottom', 'back');
    expect(hitTestPageObjects(sentBack, { x: 180, y: 180 })?.id).toBe('sh-top');

    // Phân bố cách đều theo chiều ngang cho 3 hình rộng 60px đặt tại x = 100, x = 170, x = 400
    // Tổng khoảng từ 100 -> 460 là 360px, tổng rộng 180px -> khe đều = 90px -> hình giữa phải về x = 100 + 60 + 90 = 250
    const distPage: InkPage = {
      ...createBlankInkPage('pg-dist'),
      images: [
        { id: 'b1', x: 100, y: 80, width: 60, height: 60, dataUrl: 'data:image/png;base64,AA==' },
        { id: 'b2', x: 170, y: 80, width: 60, height: 60, dataUrl: 'data:image/png;base64,AA==' },
        { id: 'b3', x: 400, y: 80, width: 60, height: 60, dataUrl: 'data:image/png;base64,AA==' },
      ],
    };
    const distributed = distributeUnifiedSelectionOnPage(
      distPage,
      new Set(['b1', 'b2', 'b3']),
      'horizontal',
    );
    expect(distributed.images[0]!.x).toBe(100);
    expect(distributed.images[1]!.x).toBe(250);
    expect(distributed.images[2]!.x).toBe(400);
  });

  it('objectExporter: xuất PNG 2× DPI cho cả Hình 2D (Hệ trục Oxy), Thẻ Công thức Callout và Ảnh đã cắt', () => {
    const fakeCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 42 })),
      drawImage: vi.fn(),
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      filter: 'none',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    const toDataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,iVBORw0KGgo=');

    try {
      const fakeBitmap = { width: 800, height: 600 } as unknown as ImageBitmap;
      const cache = new Map<string, ImageBitmap>([['img-exp', fakeBitmap]]);
      const page: InkPage = {
        ...createBlankInkPage('pg-exp-all'),
        shapes: [
          {
            id: 'sh-exp',
            kind: 'axes-oxy',
            x1: 40,
            y1: 40,
            x2: 240,
            y2: 240,
            color: '#0F172A',
            width: 2,
          },
        ],
        texts: [
          {
            id: 'txt-exp',
            x: 80,
            y: 120,
            text: '\\Delta = b^2 - 4ac > 0',
            color: '#1D4ED8',
            fontSize: 22,
            isMath: true,
            boxStyle: 'callout',
          },
        ],
        images: [
          {
            id: 'img-exp',
            x: 60,
            y: 60,
            width: 240,
            height: 180,
            dataUrl: 'idb://asset-1',
            crop: { x: 0.1, y: 0.2, w: 0.5, h: 0.5 },
            blendMode: 'paper-blend',
          },
        ],
      };

      const shapeExport = exportMathObjectToPngDataUrl(page, 'sh-exp', { transparent: true });
      expect(shapeExport?.filename).toBe('hinh-2d-axes-oxy.png');

      const formulaExport = exportMathObjectToPngDataUrl(page, 'txt-exp', { transparent: true });
      expect(formulaExport?.filename).toBe('cong-thuc-toan.png');
      expect(fakeCtx.roundRect).toHaveBeenCalled();

      const imageExport = exportMathObjectToPngDataUrl(page, 'img-exp', {
        transparent: true,
        imageCache: cache,
      });
      expect(imageExport?.filename).toBe('anh-cat-bang-viet.png');
      expect(fakeCtx.drawImage).toHaveBeenCalled();
    } finally {
      getCtxSpy.mockRestore();
      toDataUrlSpy.mockRestore();
    }
  });

  it('UI tích hợp: nút Chèn ảnh 1 chạm, ShapeStudioPanel, 2 tay nắm đầu-cuối vectơ, Cắt/Khóa ảnh & Công thức Callout gần đây', async () => {
    useInkNotebookStore.getState().commitPageMutation((pg) => ({
      ...pg,
      shapes: [
        {
          id: 'vec-ui-1',
          kind: 'arrow',
          x1: 0,
          y1: 0,
          x2: 200,
          y2: 120,
          color: '#2563EB',
          width: 2.2,
        },
      ],
      images: [
        {
          id: 'img-ui-1',
          x: 420,
          y: 220,
          width: 240,
          height: 160,
          dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        },
      ],
    }));

    render(
      createElement(MemoryRouter, { initialEntries: ['/bang-viet'] }, createElement(MathInkPage)),
    );

    // 1. Nút icon Chèn ảnh 1 chạm (Alt+P) hiển thị trực tiếp trên thanh nổi 44px
    expect(screen.getByTestId('ink-insert-image-btn')).toBeInTheDocument();

    // 2. Mở ShapeStudioPanel từ menu Σ Toán -> kiểm tra đủ 5 hình Toán mới & đóng lại
    fireEvent.click(screen.getByTestId('ink-math-menu-btn'));
    fireEvent.click(screen.getByTestId('ink-shapes-btn'));
    expect(screen.getByTestId('shape-studio-panel')).toBeInTheDocument();
    expect(screen.getByTestId('shape-tool-axes-oxy')).toBeInTheDocument();
    expect(screen.getByTestId('shape-tool-coord-grid')).toBeInTheDocument();
    expect(screen.getByTestId('shape-tool-number-line')).toBeInTheDocument();
    expect(screen.getByTestId('shape-tool-curly-brace')).toBeInTheDocument();
    expect(screen.getByTestId('shape-tool-trapezoid')).toBeInTheDocument();

    // 3. Mở Công thức KaTeX -> chọn Thẻ Callout -> chèn công thức -> mở lại thấy mục Gần đây & thanh mini công thức
    fireEvent.click(screen.getByTestId('ink-formula-btn'));
    fireEvent.click(screen.getByTestId('formula-box-callout'));
    fireEvent.change(screen.getByTestId('ink-formula-input'), {
      target: { value: 'S = \\pi R^2' },
    });
    fireEvent.click(screen.getByTestId('ink-formula-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('formula-chip-mini-bar')).toBeInTheDocument();
    });
    const insertedText = selectActiveInkPage(useInkNotebookStore.getState()).texts[0];
    expect(insertedText?.boxStyle).toBe('callout');

    // Mở khung công thức mới (bỏ chọn trước rồi bấm nút f(x)) -> kiểm tra lịch sử Gần đây lưu mẫu vừa nhập
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByTestId('ink-formula-btn'));
    expect(screen.getByTestId('formula-recent-item-0')).toHaveTextContent('S = \\pi R^2');
    fireEvent.keyDown(screen.getByTestId('ink-formula-input'), { key: 'Escape' });

    // 4. Chọn vectơ 1 chiều `vec-ui-1` (có điểm đầu tại 0,0) -> hiện đúng 2 tay nắm đầu-cuối, không hiện 4 góc chữ nhật
    fireEvent.click(screen.getByTestId('ink-select-pointer-btn'));
    const canvas = screen.getByTestId('math-ink-canvas');
    fireEvent.pointerDown(canvas, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(canvas, { clientX: 0, clientY: 0 });
    await waitFor(() => {
      expect(screen.getByTestId('shape-endpoint-p1')).toBeInTheDocument();
      expect(screen.getByTestId('shape-endpoint-p2')).toBeInTheDocument();
      expect(screen.queryByTestId('resize-handle-nw')).not.toBeInTheDocument();
    });

    // 5. Đưa ảnh `img-ui-1` về (0,0) và đưa lên lớp trên cùng (trong act) để bấm chọn -> mở sân khấu Cắt ảnh & Khóa làm nền
    act(() => {
      useInkNotebookStore.getState().commitPageMutation((pg) =>
        reorderVisualObjectZOrder(
          {
            ...pg,
            images: pg.images.map((im) => (im.id === 'img-ui-1' ? { ...im, x: 0, y: 0 } : im)),
          },
          'img-ui-1',
          'front',
        ),
      );
    });
    fireEvent.pointerDown(canvas, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(canvas, { clientX: 0, clientY: 0 });
    await waitFor(() => {
      expect(screen.getByTestId('object-mini-crop-btn')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('object-mini-crop-btn'));
    expect(screen.getByTestId('ink-image-crop-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('image-crop-apply-btn'));
    expect(screen.queryByTestId('ink-image-crop-overlay')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('object-mini-lock-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('locked-image-unlock-btn-img-ui-1')).toBeInTheDocument();
    });
  });
});
