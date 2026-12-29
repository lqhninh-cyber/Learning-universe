import { type FC, memo, type RefObject, useEffect, useRef } from 'react';
import {
  renderInkPageToCanvas,
  SMART_DARK_BOARD_BG,
  type InkPage,
  type PaperConfig,
} from '@/features/math-ink';

export interface InkPassivePageCanvasProps {
  readonly page: InkPage;
  readonly pageIndex: number;
  readonly width: number;
  readonly height: number;
  readonly zoom: number;
  readonly paper: PaperConfig;
  readonly smartDarkBoard: boolean;
  readonly isNearViewport: boolean;
  readonly imageCacheRef: RefObject<ReadonlyMap<string, HTMLImageElement>>;
  readonly imageCacheTick: number;
  readonly pdfAssetCacheRef?: RefObject<ReadonlyMap<string, ImageBitmap | HTMLImageElement>>;
  readonly pdfAssetTick?: number;
  readonly onActivate: (pageIndex: number) => void;
}

/**
 * Kết xuất trang không hoạt động trong dòng cuộn dọc liền mạch:
 * - Chỉ vẽ canvas đầy đủ khi nằm trong vùng nhìn + vùng đệm ±1 trang để giữ 60fps.
 * - Các trang xa giữ khung kích thước chính xác, chạm vào sẽ kích hoạt ngay trang đó.
 */
export const InkPassivePageCanvas: FC<InkPassivePageCanvasProps> = memo(
  ({
    page,
    pageIndex,
    width,
    height,
    zoom,
    paper,
    smartDarkBoard,
    isNearViewport,
    imageCacheRef,
    imageCacheTick,
    pdfAssetCacheRef,
    pdfAssetTick = 0,
    onActivate,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      if (!isNearViewport) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxSafe = Math.min(3072 / width, 3072 / height);
      const scale = Math.min(dpr, maxSafe);
      const targetW = Math.round(width * scale);
      const targetH = Math.round(height * scale);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      renderInkPageToCanvas(ctx, {
        width,
        height,
        paper,
        page,
        imageCache: imageCacheRef.current,
        pdfAssetCache: pdfAssetCacheRef?.current,
        dpr: scale,
        smartDarkBoard,
        skipScreenMathTexts: false,
      });
    }, [
      height,
      imageCacheRef,
      imageCacheTick,
      isNearViewport,
      page,
      paper,
      pdfAssetCacheRef,
      pdfAssetTick,
      smartDarkBoard,
      width,
    ]);

    const visualBg = smartDarkBoard ? SMART_DARK_BOARD_BG : paper.backgroundColor;

    return (
      <div
        data-testid={`math-ink-passive-page-${pageIndex}`}
        onPointerDown={() => onActivate(pageIndex)}
        style={{
          width: Math.round(width * zoom),
          height: Math.round(height * zoom),
          backgroundColor: visualBg,
        }}
        className="relative cursor-pointer overflow-hidden rounded-lg border border-[var(--border-hairline)] shadow-[0_14px_34px_-22px_rgba(17,26,24,0.28)] transition-shadow hover:ring-1 hover:ring-[var(--accent-os)]/40"
      >
        {isNearViewport ? (
          <canvas ref={canvasRef} className="block h-full w-full select-none" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[var(--text-muted)]">
            Trang {pageIndex + 1}
          </div>
        )}
        <span className="pointer-events-none absolute right-2.5 bottom-2 rounded-md bg-black/45 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
          Trang {pageIndex + 1}
        </span>
      </div>
    );
  },
);
InkPassivePageCanvas.displayName = 'InkPassivePageCanvas';

export default InkPassivePageCanvas;
