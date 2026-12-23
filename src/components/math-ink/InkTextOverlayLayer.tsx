import { type FC, useState } from 'react';
import { mapColorForSmartDarkBoard, type InkTextItem } from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { SmartInkMathContent } from './InkFormulaEditorPopover';

export interface InkTextOverlayLayerProps {
  readonly texts: readonly InkTextItem[];
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly selectedIds: ReadonlySet<string>;
  readonly isInteractiveMode: boolean;
  readonly smartDarkBoard: boolean;
  readonly onSelectSingle: (textId: string) => void;
  readonly onEditFormula: (textId: string) => void;
  readonly onCommitMove: (textId: string, nextX: number, nextY: number) => void;
}

/**
 * Lớp phủ công thức KaTeX & nhãn văn bản tương tác:
 * Dùng trạng thái kéo cục bộ (`draggingOffset`) trong suốt quá trình `pointermove`
 * để đạt 60fps mượt mà và CHỈ ghi đúng 1 mốc Undo duy nhất vào store tại `pointerup`.
 */
export const InkTextOverlayLayer: FC<InkTextOverlayLayerProps> = ({
  texts,
  pageWidth,
  pageHeight,
  zoom,
  selectedIds,
  isInteractiveMode,
  smartDarkBoard,
  onSelectSingle,
  onEditFormula,
  onCommitMove,
}) => {
  const [dragging, setDragging] = useState<{
    readonly id: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);

  return (
    <>
      {texts.map((t) => {
        const isSelected = selectedIds.has(t.id);
        const effX = dragging?.id === t.id ? dragging.x : t.x;
        const effY = dragging?.id === t.id ? dragging.y : t.y;

        return (
          <div
            key={t.id}
            data-testid={`ink-text-chip-${t.id}`}
            title={
              isInteractiveMode ? 'Kéo để di chuyển · Nhấp đúp để chỉnh sửa công thức' : undefined
            }
            style={{
              left: `${(effX / pageWidth) * 100}%`,
              top: `${((effY - t.fontSize * 0.92) / pageHeight) * 100}%`,
              color: mapColorForSmartDarkBoard(t.color, smartDarkBoard),
              fontSize: `${Math.max(11, Math.round(t.fontSize * zoom))}px`,
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onEditFormula(t.id);
            }}
            onPointerDown={(e) => {
              if (!isInteractiveMode) return;
              e.stopPropagation();
              onSelectSingle(t.id);
              const startClientX = e.clientX;
              const startClientY = e.clientY;
              const initX = t.x;
              const initY = t.y;
              let moved = false;
              let latestX = initX;
              let latestY = initY;

              const onMove = (ev: PointerEvent) => {
                const dx = (ev.clientX - startClientX) / Math.max(0.2, zoom);
                const dy = (ev.clientY - startClientY) / Math.max(0.2, zoom);
                if (Math.hypot(dx, dy) < 2 && !moved) return;
                moved = true;
                latestX = Math.max(12, Math.min(pageWidth - 40, Math.round(initX + dx)));
                latestY = Math.max(24, Math.min(pageHeight - 20, Math.round(initY + dy)));
                setDragging({ id: t.id, x: latestX, y: latestY });
              };

              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                setDragging(null);
                if (moved && (latestX !== initX || latestY !== initY)) {
                  onCommitMove(t.id, latestX, latestY);
                }
              };

              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
            className={cn(
              'absolute z-10 rounded-md px-1.5 py-0.5 transition-shadow select-none',
              isInteractiveMode ? 'pointer-events-auto cursor-move' : 'pointer-events-none',
              isSelected
                ? 'bg-[var(--bg-workspace)]/90 shadow-sm ring-2 ring-[var(--accent-os)]'
                : isInteractiveMode
                  ? 'hover:bg-[var(--bg-workspace)]/75 hover:ring-1 hover:ring-[var(--accent-os)]/50'
                  : 'bg-transparent',
            )}
          >
            <SmartInkMathContent text={t.text} isMath={t.isMath} />
          </div>
        );
      })}
    </>
  );
};
