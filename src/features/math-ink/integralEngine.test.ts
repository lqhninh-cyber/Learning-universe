import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InkFloatingToolbar } from '@/components/math-ink/TeachStudioBar';
import {
  advanceIntegralAnimationFrame,
  applySpaceCut,
  clearIntegralMetricsCache,
  computeIntegralMetrics,
  createBlankInkPage,
  createDefaultIntegralVisual,
  createInitialIntegralAnimationState,
  DEFAULT_PEN_PRESETS,
  duplicateUnifiedSelectionOnPage,
  formatIntegralValue,
  getCachedIntegralBundle,
  getEditableObjectKind,
  getIntegralCacheSize,
  hitTestPageObjects,
  INTEGRAL_VISUAL_PRESETS,
  integrateSimpson,
  parseIntegralBound,
  renderIntegralVisual,
  RIEMANN_ANIM_STEPS,
  scaleUnifiedSelectionOnPage,
  selectActiveInkPage,
  useInkNotebookStore,
  type InkIntegralVisualItem,
  type InkPage,
} from '@/features/math-ink';
import { MathInkPage } from '@/pages/math-ink/MathInkPage';

describe('integralEngine — Ứng dụng Tích phân (S & V) & Tinh gọn menu Σ Toán', () => {
  beforeEach(() => {
    useInkNotebookStore.getState().resetInkStore();
    window.localStorage.clear();
  });

  it('tính chính xác tích phân số Simpson, diện tích phẳng, thể tích tròn xoay Ox/Oy, diện tích mặt tròn xoay và thiết diện S(x) với sai số < 1e-3', () => {
    // 1. ∫_0^1 x^2 dx = 1/3 và đảo cận a > b
    const intX2 = integrateSimpson((x) => x * x, 0, 1);
    expect(intX2).not.toBeNull();
    expect(Math.abs(intX2! - 1 / 3)).toBeLessThan(1e-3);

    const reversed = integrateSimpson((x) => x * x, 1, 0);
    expect(Math.abs(reversed! + 1 / 3)).toBeLessThan(1e-3);

    // 2. ∫_0^{2π} |sin(x)| dx = 4 (tích phân có dấu = 0)
    expect(parseIntegralBound('2*pi')).toBeCloseTo(2 * Math.PI, 6);
    const sinMetrics = computeIntegralMetrics({
      fExpr: 'sin(x)',
      gExpr: '0',
      aExpr: '0',
      bExpr: '2*pi',
      crossSectionShape: 'square',
    });
    expect(sinMetrics.ok).toBe(true);
    expect(Math.abs(sinMetrics.area! - 4)).toBeLessThan(1e-3);
    expect(Math.abs(sinMetrics.signedIntegral!)).toBeLessThan(1e-3);

    // 3. Hình nón f(x) = x trên [0, 1] quay quanh Ox => V = π/3, S_xq = π√2; quanh Oy => V_y = 2π/3
    const coneMetrics = computeIntegralMetrics({
      fExpr: 'x',
      gExpr: '0',
      aExpr: '0',
      bExpr: '1',
      crossSectionShape: 'square',
    });
    expect(coneMetrics.ok).toBe(true);
    expect(Math.abs(coneMetrics.volumeOx! - Math.PI / 3)).toBeLessThan(1e-3);
    expect(Math.abs(coneMetrics.surfaceAreaOx! - Math.PI * Math.SQRT2)).toBeLessThan(1e-3);
    expect(Math.abs(coneMetrics.volumeOy! - (2 * Math.PI) / 3)).toBeLessThan(1e-3);

    // 4. Vành khăn f(x) = sqrt(x), g(x) = x^2 trên [0, 1] => V_x = 3π/10
    const washerMetrics = computeIntegralMetrics({
      fExpr: 'sqrt(x)',
      gExpr: 'x^2',
      aExpr: '0',
      bExpr: '1',
      crossSectionShape: 'square',
    });
    expect(washerMetrics.ok).toBe(true);
    expect(Math.abs(washerMetrics.volumeOx! - (3 * Math.PI) / 10)).toBeLessThan(1e-3);
    expect(formatIntegralValue(washerMetrics.volumeOx, true)).toContain('3π/10');

    // 5. Thiết diện vuông f = 1, g = 0 trên [0, 2] => V = 2
    const sqCrossMetrics = computeIntegralMetrics({
      fExpr: '1',
      gExpr: '0',
      aExpr: '0',
      bExpr: '2',
      crossSectionShape: 'square',
    });
    expect(sqCrossMetrics.ok).toBe(true);
    expect(Math.abs(sqCrossMetrics.crossSectionVolume! - 2)).toBeLessThan(1e-3);

    // 6. Thiết diện tam giác đều trên đĩa tròn bán kính 2: V = ∫_{-2}^2 (√3/4)(2√(4-x²))² dx = 32√3 / 3
    const triCrossMetrics = computeIntegralMetrics({
      fExpr: 'sqrt(4 - x^2)',
      gExpr: '-sqrt(4 - x^2)',
      aExpr: '-2',
      bExpr: '2',
      crossSectionShape: 'equilateral',
    });
    expect(triCrossMetrics.ok).toBe(true);
    expect(Math.abs(triCrossMetrics.crossSectionVolume! - (32 * Math.sqrt(3)) / 3)).toBeLessThan(
      1e-3,
    );
  });

  it('renderIntegralVisual kết xuất không lỗi và không sinh NaN ở cả 5 preset (Light & Smart Dark Board)', () => {
    for (const preset of INTEGRAL_VISUAL_PRESETS) {
      for (const isDark of [false, true]) {
        const nums: number[] = [];
        const rec = (...args: unknown[]) => {
          for (const a of args) {
            if (typeof a === 'number') nums.push(a);
          }
        };
        const mockCtx = {
          save: () => {},
          restore: () => {},
          beginPath: () => {},
          closePath: () => {},
          clip: () => {},
          stroke: () => {},
          fill: () => {},
          setLineDash: () => {},
          moveTo: rec,
          lineTo: rec,
          quadraticCurveTo: rec,
          arc: rec,
          fillRect: rec,
          strokeRect: rec,
          fillText: rec,
          measureText: (t: string) => ({ width: t.length * 6.5 }),
          strokeStyle: '',
          fillStyle: '',
          lineWidth: 1,
          lineCap: 'round',
          lineJoin: 'round',
          font: '',
          textAlign: 'left',
          textBaseline: 'top',
          globalAlpha: 1,
        } as unknown as CanvasRenderingContext2D;

        renderIntegralVisual(
          mockCtx,
          {
            id: `render-${preset.id}`,
            x: 20,
            y: 30,
            ...createDefaultIntegralVisual(preset.id),
          },
          isDark,
        );
        expect(nums.length).toBeGreaterThan(0);
        expect(nums.every((n) => Number.isFinite(n))).toBe(true);
      }
    }
  });

  it('applySpaceCut dịch chuyển integralVisuals dưới yCut và unifiedSelectionEngine hit-test/resize/duplicate trọn vẹn', () => {
    const base = createBlankInkPage('pg-intg');
    const page: InkPage = {
      ...base,
      integralVisuals: [
        {
          id: 'iv-above',
          x: 60,
          y: 60,
          ...createDefaultIntegralVisual('parabola-line'),
          width: 300,
          height: 200, // centerY = 160 <= 400
        },
        {
          id: 'iv-below',
          x: 60,
          y: 440,
          ...createDefaultIntegralVisual('washer-ox'),
          width: 300,
          height: 200, // centerY = 540 > 400
        },
      ],
    };

    const cutPage = applySpaceCut(page, 400, 150, 1358);
    expect(cutPage.integralVisuals!.find((v) => v.id === 'iv-above')!.y).toBe(60);
    expect(cutPage.integralVisuals!.find((v) => v.id === 'iv-below')!.y).toBe(590);

    // Hit-test & editable kind
    expect(hitTestPageObjects(page, { x: 180, y: 140 })).toEqual({
      id: 'iv-above',
      kind: 'integralVisual',
    });
    expect(getEditableObjectKind(page, 'iv-above')).toBe('integral');

    // Resize & Duplicate
    const resized = scaleUnifiedSelectionOnPage(
      page,
      new Set(['iv-above']),
      { minX: 60, minY: 60, maxX: 360, maxY: 260, width: 300, height: 200 },
      { minX: 60, minY: 60, maxX: 480, maxY: 340, width: 420, height: 280 },
    );
    expect(resized.integralVisuals![0]!.width).toBe(420);
    expect(resized.integralVisuals![0]!.height).toBe(280);

    const dup = duplicateUnifiedSelectionOnPage(resized, new Set(['iv-above']), { x: 24, y: 24 });
    expect(dup).not.toBeNull();
    expect(dup!.nextPage.integralVisuals).toHaveLength(3);
  });

  it('TeachStudioBar bỏ Biểu đồ Đại số & 2 mục trùng, hiển thị Ứng dụng Tích phân (S & V) (Alt+I) và chèn/sửa được trên MathInkPage', async () => {
    const onOpenMathTool = vi.fn();
    const { unmount } = render(
      createElement(InkFloatingToolbar, {
        isDrawerOpen: false,
        onToggleDrawer: vi.fn(),
        canUndo: false,
        canRedo: false,
        onUndo: vi.fn(),
        onRedo: vi.fn(),
        penPresets: DEFAULT_PEN_PRESETS,
        activePenPreset: DEFAULT_PEN_PRESETS[0]!,
        onSelectPenPreset: vi.fn(),
        onUpdateActivePenPreset: vi.fn(),
        activeTool: 'pen',
        selectionMode: 'lasso',
        eraserMode: 'stroke',
        eraserSize: 16,
        onSelectTool: vi.fn(),
        onSelectLassoTool: vi.fn(),
        onSelectSelectionMode: vi.fn(),
        onSelectEraserMode: vi.fn(),
        onChangeEraserSize: vi.fn(),
        onClearActivePage: vi.fn(),
        onOpenMathTool,
        rulerVisible: false,
        isZenMode: false,
        onToggleZenMode: vi.fn(),
      }),
    );

    // 2 nút bên trái giữ phím tắt Alt+F / Alt+G trong title
    expect(screen.getByTestId('ink-formula-btn').getAttribute('title')).toContain('Alt+F');
    expect(screen.getByTestId('ink-geo-quick-btn').getAttribute('title')).toContain('Alt+G');

    fireEvent.click(screen.getByTestId('ink-math-menu-btn'));
    expect(screen.queryByTestId('ink-algebra-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ink-formula-menu-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ink-geo-btn')).not.toBeInTheDocument();

    const integralBtn = screen.getByTestId('ink-integral-btn');
    expect(integralBtn).toHaveTextContent('Ứng dụng Tích phân (S & V)');
    expect(integralBtn).toHaveTextContent('Alt+I');
    expect(screen.getByTestId('ink-shapes-btn')).toHaveTextContent('Hình 2D & Vectơ nhanh');

    fireEvent.click(integralBtn);
    expect(onOpenMathTool).toHaveBeenCalledWith('integral');
    unmount();

    // Tích hợp đầu-cuối trên MathInkPage: nhấn Alt+I mở IntegralVisualizerPopover, chọn preset và chèn vào trang
    render(
      createElement(MemoryRouter, { initialEntries: ['/bang-viet'] }, createElement(MathInkPage)),
    );

    fireEvent.keyDown(window, { key: 'i', altKey: true });
    expect(await screen.findByTestId('integral-visualizer-popover')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('integral-preset-washer-ox'));
    fireEvent.click(screen.getByTestId('insert-integral-visual-confirm'));

    const inserted = selectActiveInkPage(useInkNotebookStore.getState()).integralVisuals ?? [];
    expect(inserted).toHaveLength(1);
    expect(inserted[0]!.mode).toBe('revolution-3d');
    expect(inserted[0]!.fExpr).toBe('sqrt(x)');
    expect(inserted[0]!.gExpr).toBe('x^2');

    // Kích hoạt Chế độ Trình diễn 60fps ngay trên thẻ vừa chèn -> thanh điều khiển Portal zIndex 9990 -> tua & chốt khung hình (1 mốc Undo)
    const undoBeforeLive = useInkNotebookStore.getState().undoStack.length;
    fireEvent.click(screen.getByTestId('object-mini-live-btn'));
    expect(screen.getByTestId('integral-live-stage-overlay')).toBeInTheDocument();

    const controlBar = screen.getByTestId('integral-live-control-bar');
    expect(controlBar.parentElement).toBe(document.body);
    expect(controlBar.style.zIndex).toBe('9990');

    fireEvent.click(screen.getByTestId('live-integral-speed-btn'));
    expect(screen.getByTestId('live-integral-speed-btn')).toHaveTextContent('2×');

    fireEvent.change(screen.getByTestId('live-integral-scrubber'), { target: { value: '180' } });
    fireEvent.click(screen.getByTestId('live-integral-commit-btn'));

    expect(screen.queryByTestId('integral-live-stage-overlay')).not.toBeInTheDocument();
    const afterCommit = selectActiveInkPage(useInkNotebookStore.getState()).integralVisuals![0]!;
    expect(afterCommit.sweepAngle).toBe(180);
    expect(useInkNotebookStore.getState().undoStack.length).toBe(undoBeforeLive + 1);
  });

  it('formatIntegralValue: nhận diện đúng bội π và π², triệt tiêu hoàn toàn phân số giả như 22π/7 hay 101π/11', () => {
    const piSq = formatIntegralValue(Math.PI * Math.PI, true);
    expect(piSq).toContain('(π²)');
    expect(piSq).not.toContain('22π/7');

    expect(formatIntegralValue((Math.PI * Math.PI) / 2, true)).toContain('(π²/2)');
    expect(formatIntegralValue((2 * Math.PI * Math.PI) / 3, true)).toContain('(2π²/3)');

    // Giá trị vô tỉ không phải bội đẹp của π / π² -> chỉ hiển thị số thập phân gọn
    const irr = formatIntegralValue(28.85, true);
    expect(irr).toBe('28.85');
    expect(irr).not.toContain('π');
    expect(irr).not.toContain('101π/11');

    // Các bội đẹp kinh điển của π
    expect(formatIntegralValue((3 * Math.PI) / 10, true)).toContain('(3π/10)');
    expect(formatIntegralValue(Math.PI / 3, true)).toContain('(π/3)');
    expect(formatIntegralValue(4 * Math.PI, true)).toContain('(4π)');

    // Kiểm tra trực tiếp trường hợp thực chiến: f(x) = sin(x) trên [0, 2π] quay quanh Ox => Vx = π² ≈ 9.87 (π²)
    const sinVol = computeIntegralMetrics({
      fExpr: 'sin(x)',
      gExpr: '0',
      aExpr: '0',
      bExpr: '2*pi',
      crossSectionShape: 'square',
    });
    expect(formatIntegralValue(sinVol.volumeOx, true)).toBe('9.87 (π²)');
  });

  it('cache mẫu hàm & metrics 60fps + bộ tiến hóa khung hình advanceIntegralAnimationFrame cho cả 3 chế độ', () => {
    clearIntegralMetricsCache();
    expect(getIntegralCacheSize()).toBe(0);

    const revItem: InkIntegralVisualItem = {
      id: 'anim-rev',
      x: 0,
      y: 0,
      ...createDefaultIntegralVisual('washer-ox'),
      sweepAngle: 350,
      sliceT: 0.2,
      yaw: 30,
    };

    const first = getCachedIntegralBundle(revItem);
    expect(first.cacheHit).toBe(false);
    expect(first.samples).not.toBeNull();
    expect(getIntegralCacheSize()).toBe(1);

    // Đổi góc xoay yaw/sweepAngle -> vẫn hit cache, không tính lại Simpson
    const rotatedRev: InkIntegralVisualItem = { ...revItem, yaw: 120, sweepAngle: 90 };
    const second = getCachedIntegralBundle(rotatedRev);
    expect(second.cacheHit).toBe(true);
    expect(getIntegralCacheSize()).toBe(1);

    // 1. revolution-3d: sweep tăng lên 360° và giữ pause 0.8s rồi lặp về 0°
    let anim = createInitialIntegralAnimationState();
    const stepSweep1 = advanceIntegralAnimationFrame(revItem, anim, 0.1);
    expect(stepSweep1.nextItem.sweepAngle).toBe(360);
    expect(stepSweep1.nextAnim.holdSec).toBeCloseTo(0.8, 3);
    // Sau đúng 9 nhịp 0.09s (0.81s > 0.8s hold) -> đặt lại về 0°, nhịp tiếp theo tăng lại từ 0°
    let heldItem = stepSweep1.nextItem;
    let heldAnim = stepSweep1.nextAnim;
    for (let k = 0; k < 9; k += 1) {
      const next = advanceIntegralAnimationFrame(heldItem, heldAnim, 0.09);
      heldItem = next.nextItem;
      heldAnim = next.nextAnim;
    }
    expect(heldItem.sweepAngle).toBe(0);
    const restarted = advanceIntegralAnimationFrame(heldItem, heldAnim, 0.09);
    expect(restarted.nextItem.sweepAngle).toBeGreaterThan(0);
    expect(restarted.nextItem.sweepAngle).toBeLessThan(20);

    // revolution-3d: slice & orbit
    const sliceStep = advanceIntegralAnimationFrame(revItem, { ...anim, revKind: 'slice' }, 0.1);
    expect(sliceStep.nextItem.sliceEnabled).toBe(true);
    expect(sliceStep.nextItem.sliceT).toBeGreaterThan(revItem.sliceT!);

    const orbitStep = advanceIntegralAnimationFrame(
      revItem,
      { ...anim, revKind: 'orbit', speed: 2 },
      0.1,
    );
    expect(orbitStep.nextItem.yaw).toBeGreaterThan(revItem.yaw!);

    // 2. area-2d: tự bật Riemann và tăng theo bậc RIEMANN_ANIM_STEPS
    const areaItem: InkIntegralVisualItem = {
      id: 'anim-area',
      x: 0,
      y: 0,
      ...createDefaultIntegralVisual('sin-sign-change'),
      riemannEnabled: false,
      riemannCount: RIEMANN_ANIM_STEPS[0],
    };
    let aItem = areaItem;
    let aAnim = createInitialIntegralAnimationState();
    for (let k = 0; k < 8; k += 1) {
      const next = advanceIntegralAnimationFrame(aItem, aAnim, 0.09);
      aItem = next.nextItem;
      aAnim = next.nextAnim;
    }
    expect(aItem.riemannEnabled).toBe(true);
    expect(aItem.riemannCount).toBe(RIEMANN_ANIM_STEPS[1]);

    // 3. cross-section-3d: trượt lát cắt & dựng dần revealRatio
    const crossItem: InkIntegralVisualItem = {
      id: 'anim-cross',
      x: 0,
      y: 0,
      ...createDefaultIntegralVisual('equilateral-cross'),
      sliceT: 0.25,
    };
    const crossSlice = advanceIntegralAnimationFrame(
      crossItem,
      { ...anim, crossKind: 'slice' },
      0.1,
    );
    expect(crossSlice.nextItem.sliceT).toBeGreaterThan(0.25);

    anim = { ...anim, crossKind: 'build', revealRatio: 0.2 };
    const crossBuild = advanceIntegralAnimationFrame(crossItem, anim, 0.1);
    expect(crossBuild.nextAnim.revealRatio).toBeGreaterThan(0.2);
  });
});
