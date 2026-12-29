import { Check, RotateCcw, X } from 'lucide-react';
import { type FC, type PointerEvent as ReactPointerEvent, useEffect, useState } from 'react';
import {
  clampNormalizedCrop,
  computeFullUncroppedImageFrame,
  type InkImageItem,
  type NormalizedImageCrop,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { resolveMediaDataUrl } from '@/utils/mediaDb';

export interface InkImageCropOverlayProps {
  readonly image: InkImageItem;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard?: boolean;
  readonly onApplyCrop: (crop: NormalizedImageCrop) => void;
  readonly onResetCrop: () => void;
  readonly onCancel: () => void;
}

type CropHandleKind = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';

export const InkImageCropOverlay: FC<InkImageCropOverlayProps> = ({
  image,
  pageWidth,
  pageHeight,
  zoom,
  smartDarkBoard = false,
  onApplyCrop,
  onResetCrop,
  onCancel,
}) => {
  const [draftCrop, setDraftCrop] = useState<NormalizedImageCrop>(() =>
    clampNormalizedCrop(image.crop),
  );
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    image.dataUrl.startsWith('data:image/') ? image.dataUrl : null,
  );

  useEffect(() => {
    let cancelled = false;
    void resolveMediaDataUrl(image.dataUrl).then((src) => {
      if (!cancelled && src) setResolvedSrc(src);
    });
    return () => {
      cancelled = true;
    };
  }, [image.dataUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onApplyCrop(draftCrop);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [draftCrop, onApplyCrop, onCancel]);

  const { fullX, fullY, fullWidth, fullHeight } = computeFullUncroppedImageFrame(image);

  const startHandleDrag = (handle: CropHandleKind, e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const init = { ...draftCrop };
    const safeFullW = Math.max(24, fullWidth);
    const safeFullH = Math.max(24, fullHeight);
    const minFrac = 0.08;

    const onMove = (ev: PointerEvent) => {
      const dxNorm = (ev.clientX - startClientX) / Math.max(0.2, zoom) / safeFullW;
      const dyNorm = (ev.clientY - startClientY) / Math.max(0.2, zoom) / safeFullH;

      if (handle === 'move') {
        const nx = Math.max(0, Math.min(1 - init.w, init.x + dxNorm));
        const ny = Math.max(0, Math.min(1 - init.h, init.y + dyNorm));
        setDraftCrop(clampNormalizedCrop({ x: nx, y: ny, w: init.w, h: init.h }));
        return;
      }

      let left = init.x;
      let right = init.x + init.w;
      let top = init.y;
      let bottom = init.y + init.h;

      if (handle.includes('w')) {
        left = Math.max(0, Math.min(right - minFrac, init.x + dxNorm));
      }
      if (handle.includes('e')) {
        right = Math.min(1, Math.max(left + minFrac, init.x + init.w + dxNorm));
      }
      if (handle.includes('n')) {
        top = Math.max(0, Math.min(bottom - minFrac, init.y + dyNorm));
      }
      if (handle.includes('s')) {
        bottom = Math.min(1, Math.max(top + minFrac, init.y + init.h + dyNorm));
      }

      setDraftCrop(
        clampNormalizedCrop({
          x: left,
          y: top,
          w: right - left,
          h: bottom - top,
        }),
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const cropBoxTopInPage = fullY + draftCrop.y * fullHeight;

  return (
    <div
      data-testid="ink-image-crop-overlay"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        left: `${(fullX / pageWidth) * 100}%`,
        top: `${(fullY / pageHeight) * 100}%`,
        width: `${(fullWidth / pageWidth) * 100}%`,
        height: `${(fullHeight / pageHeight) * 100}%`,
      }}
      className="pointer-events-auto absolute z-28 select-none"
    >
      {/* Bản xem mờ của toàn bộ ảnh gốc chưa cắt giúp căn mở rộng vùng cắt trực quan */}
      {resolvedSrc && (
        <img
          src={resolvedSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-35"
        />
      )}

      {/* 4 dải che tối vùng ngoài cửa sổ cắt */}
      <div
        style={{ height: `${draftCrop.y * 100}%` }}
        className="pointer-events-none absolute inset-x-0 top-0 bg-black/50"
      />
      <div
        style={{ top: `${(draftCrop.y + draftCrop.h) * 100}%` }}
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/50"
      />
      <div
        style={{
          top: `${draftCrop.y * 100}%`,
          height: `${draftCrop.h * 100}%`,
          width: `${draftCrop.x * 100}%`,
        }}
        className="pointer-events-none absolute left-0 bg-black/50"
      />
      <div
        style={{
          top: `${draftCrop.y * 100}%`,
          height: `${draftCrop.h * 100}%`,
          left: `${(draftCrop.x + draftCrop.w) * 100}%`,
        }}
        className="pointer-events-none absolute right-0 bg-black/50"
      />

      {/* Cửa sổ vùng cắt đang hoạt động */}
      <div
        data-testid="image-crop-window"
        onPointerDown={(e) => startHandleDrag('move', e)}
        style={{
          left: `${draftCrop.x * 100}%`,
          top: `${draftCrop.y * 100}%`,
          width: `${draftCrop.w * 100}%`,
          height: `${draftCrop.h * 100}%`,
        }}
        className="absolute cursor-move border-2 border-[var(--accent-os)] shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
      >
        {/* Lưới 1/3 mảnh giúp căn thẳng dòng chữ đề bài */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="border border-white/25" />
          ))}
        </div>

        {/* 4 tay nắm góc */}
        <button
          type="button"
          data-testid="crop-handle-nw"
          aria-label="Kéo góc trên trái vùng cắt"
          onPointerDown={(e) => startHandleDrag('nw', e)}
          className="absolute -top-2 -left-2 h-4 w-4 cursor-nwse-resize rounded-xs border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-115"
        />
        <button
          type="button"
          data-testid="crop-handle-ne"
          aria-label="Kéo góc trên phải vùng cắt"
          onPointerDown={(e) => startHandleDrag('ne', e)}
          className="absolute -top-2 -right-2 h-4 w-4 cursor-nesw-resize rounded-xs border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-115"
        />
        <button
          type="button"
          data-testid="crop-handle-sw"
          aria-label="Kéo góc dưới trái vùng cắt"
          onPointerDown={(e) => startHandleDrag('sw', e)}
          className="absolute -bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-xs border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-115"
        />
        <button
          type="button"
          data-testid="crop-handle-se"
          aria-label="Kéo góc dưới phải vùng cắt"
          onPointerDown={(e) => startHandleDrag('se', e)}
          className="absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-xs border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-115"
        />

        {/* 4 thanh nắm cạnh */}
        <button
          type="button"
          data-testid="crop-handle-n"
          aria-label="Kéo cạnh trên vùng cắt"
          onPointerDown={(e) => startHandleDrag('n', e)}
          className="absolute -top-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 cursor-ns-resize rounded-full border border-white bg-[var(--accent-os)] shadow-sm"
        />
        <button
          type="button"
          data-testid="crop-handle-s"
          aria-label="Kéo cạnh dưới vùng cắt"
          onPointerDown={(e) => startHandleDrag('s', e)}
          className="absolute -bottom-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 cursor-ns-resize rounded-full border border-white bg-[var(--accent-os)] shadow-sm"
        />
        <button
          type="button"
          data-testid="crop-handle-w"
          aria-label="Kéo cạnh trái vùng cắt"
          onPointerDown={(e) => startHandleDrag('w', e)}
          className="absolute top-1/2 -left-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-white bg-[var(--accent-os)] shadow-sm"
        />
        <button
          type="button"
          data-testid="crop-handle-e"
          aria-label="Kéo cạnh phải vùng cắt"
          onPointerDown={(e) => startHandleDrag('e', e)}
          className="absolute top-1/2 -right-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-white bg-[var(--accent-os)] shadow-sm"
        />

        {/* Thanh hành động xác nhận cắt */}
        <div
          data-testid="image-crop-action-bar"
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            'absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-2.5 py-1 whitespace-nowrap shadow-xl backdrop-blur-md',
            cropBoxTopInPage < 60 ? '-bottom-11' : '-top-11',
            smartDarkBoard
              ? 'border-slate-700 bg-[#1B222D]/96 text-slate-100'
              : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 text-[var(--text-main)]',
          )}
        >
          <button
            type="button"
            data-testid="image-crop-apply-btn"
            onClick={() => onApplyCrop(draftCrop)}
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-[var(--accent-os)] px-2.5 text-[11px] font-semibold text-white transition-transform hover:-translate-y-[1px] active:scale-[0.98]"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>Áp dụng cắt</span>
          </button>
          <button
            type="button"
            data-testid="image-crop-reset-btn"
            onClick={onResetCrop}
            title="Khôi phục toàn bộ ảnh gốc chưa cắt"
            className={cn(
              'inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors',
              smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
            )}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Ảnh gốc</span>
          </button>
          <button
            type="button"
            data-testid="image-crop-cancel-btn"
            onClick={onCancel}
            aria-label="Hủy cắt ảnh (Escape)"
            title="Hủy (Esc)"
            className={cn(
              'inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition-colors',
              smartDarkBoard
                ? 'text-slate-300 hover:bg-slate-700'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InkImageCropOverlay;
