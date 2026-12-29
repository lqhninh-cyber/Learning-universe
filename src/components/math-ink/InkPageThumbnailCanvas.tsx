import { type FC, memo, useEffect, useRef } from 'react';
import {
  getEffectivePageHeight,
  getEffectivePageWidth,
  renderInkPageToCanvas,
  type InkPage,
  type PaperConfig,
} from '@/features/math-ink';

export interface InkPageThumbnailCanvasProps {
  readonly page: InkPage;
  readonly paper: PaperConfig;
  readonly smartDarkBoard?: boolean;
}

/**
 * Ảnh thu nhỏ trực quan (Thumbnail 52×72 px) của từng trang vở trong popover Quản lý trang.
 */
export const InkPageThumbnailCanvas: FC<InkPageThumbnailCanvasProps> = memo(
  ({ page, paper, smartDarkBoard = false }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      let ctx: CanvasRenderingContext2D | null;
      try {
        ctx = canvas.getContext('2d');
      } catch {
        return;
      }
      if (!ctx) return;

      const pageW = getEffectivePageWidth(page, paper.orientation);
      const pageH = getEffectivePageHeight(page, paper.orientation);
      const thumbW = 52;
      const thumbH = Math.max(38, Math.min(82, Math.round((pageH / Math.max(1, pageW)) * thumbW)));

      canvas.width = thumbW * 2;
      canvas.height = thumbH * 2;
      const scale = (thumbW * 2) / Math.max(1, pageW);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      renderInkPageToCanvas(ctx, {
        width: pageW,
        height: pageH,
        paper,
        page,
        smartDarkBoard,
        dpr: 1,
      });
    }, [page, paper, smartDarkBoard]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="h-[64px] w-[46px] shrink-0 rounded border border-[var(--border-hairline)] bg-white object-cover shadow-2xs"
      />
    );
  },
);
InkPageThumbnailCanvas.displayName = 'InkPageThumbnailCanvas';
