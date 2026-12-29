import { ClipboardCopy, Copy, Frame, Pencil, Trash2 } from 'lucide-react';
import { type FC, useState } from 'react';
import {
  mapColorForSmartDarkBoard,
  type InkTextBoxStyle,
  type InkTextItem,
} from '@/features/math-ink';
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
  readonly onCycleBoxStyle?: (textId: string, nextStyle: InkTextBoxStyle) => void;
  readonly onCopyFormulaPng?: (textId: string) => void;
  readonly onDuplicateFormula?: (textId: string) => void;
  readonly onDeleteFormula?: (textId: string) => void;
}

const NEXT_BOX_STYLE: Readonly<Record<InkTextBoxStyle, InkTextBoxStyle>> = {
  none: 'box',
  box: 'callout',
  callout: 'none',
};

const BOX_STYLE_LABEL: Readonly<Record<InkTextBoxStyle, string>> = {
  none: 'Không khung',
  box: 'Khung đáp số',
  callout: 'Thẻ Callout',
};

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
  onCycleBoxStyle,
  onCopyFormulaPng,
  onDuplicateFormula,
  onDeleteFormula,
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
        const showSingleMiniBar =
          isInteractiveMode && isSelected && selectedIds.size === 1 && !dragging;
        const effX = dragging?.id === t.id ? dragging.x : t.x;
        const effY = dragging?.id === t.id ? dragging.y : t.y;
        const displayColor = mapColorForSmartDarkBoard(t.color, smartDarkBoard);
        const boxStyle: InkTextBoxStyle = t.boxStyle ?? 'none';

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
              color: displayColor,
              fontSize: `${Math.max(11, Math.round(t.fontSize * zoom))}px`,
              borderColor: boxStyle !== 'none' ? displayColor : undefined,
              backgroundColor:
                boxStyle === 'callout'
                  ? smartDarkBoard
                    ? 'rgba(30, 41, 59, 0.9)'
                    : `${t.color}16`
                  : boxStyle === 'box'
                    ? smartDarkBoard
                      ? 'rgba(20, 24, 31, 0.92)'
                      : 'rgba(255, 255, 255, 0.95)'
                    : undefined,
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
              'absolute z-10 rounded-lg transition-shadow select-none',
              boxStyle === 'none' && 'px-1.5 py-0.5',
              boxStyle === 'box' && 'border-2 px-2.5 py-1 shadow-2xs',
              boxStyle === 'callout' && 'border border-l-4 px-3 py-1.5 shadow-2xs',
              isInteractiveMode ? 'pointer-events-auto cursor-move' : 'pointer-events-none',
              isSelected
                ? 'ring-2 ring-[var(--accent-os)] ring-offset-1'
                : isInteractiveMode
                  ? 'hover:ring-1 hover:ring-[var(--accent-os)]/50'
                  : '',
              boxStyle === 'none' && isSelected && 'bg-[var(--bg-workspace)]/90 shadow-sm',
            )}
          >
            {showSingleMiniBar && (
              <div
                data-testid="formula-chip-mini-bar"
                onPointerDown={(ev) => ev.stopPropagation()}
                onDoubleClick={(ev) => ev.stopPropagation()}
                style={{ fontSize: '11px' }}
                className={cn(
                  'pointer-events-auto absolute left-1/2 z-25 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 px-2 py-1 whitespace-nowrap text-[var(--text-main)] shadow-lg backdrop-blur-md',
                  effY < 64 ? '-bottom-10' : '-top-10',
                )}
              >
                <button
                  type="button"
                  data-testid="formula-mini-edit-btn"
                  onClick={() => onEditFormula(t.id)}
                  title="Sửa công thức (hoặc nhấp đúp)"
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-os)]/12 px-2 text-[11px] font-semibold text-[var(--accent-os)] hover:bg-[var(--accent-os)] hover:text-white"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>Sửa</span>
                </button>
                {onCycleBoxStyle && (
                  <button
                    type="button"
                    data-testid="formula-mini-box-btn"
                    onClick={() => onCycleBoxStyle(t.id, NEXT_BOX_STYLE[boxStyle])}
                    title={`Đổi kiểu khung (hiện tại: ${BOX_STYLE_LABEL[boxStyle]})`}
                    className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                  >
                    <Frame className="h-3 w-3" aria-hidden="true" />
                    <span>{BOX_STYLE_LABEL[NEXT_BOX_STYLE[boxStyle]]}</span>
                  </button>
                )}
                {onCopyFormulaPng && (
                  <button
                    type="button"
                    data-testid="formula-mini-copy-png-btn"
                    onClick={() => onCopyFormulaPng(t.id)}
                    title="Chép ảnh PNG 2× nền trong suốt của công thức vào Clipboard"
                    className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                  >
                    <ClipboardCopy className="h-3 w-3" aria-hidden="true" />
                    <span>Chép PNG</span>
                  </button>
                )}
                {onDuplicateFormula && (
                  <button
                    type="button"
                    data-testid="formula-mini-duplicate-btn"
                    onClick={() => onDuplicateFormula(t.id)}
                    title="Nhân bản công thức (Ctrl+D)"
                    aria-label="Nhân bản công thức"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {onDeleteFormula && (
                  <button
                    type="button"
                    data-testid="formula-mini-delete-btn"
                    onClick={() => onDeleteFormula(t.id)}
                    title="Xóa công thức (Delete)"
                    aria-label="Xóa công thức"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#DC2626] hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
            <SmartInkMathContent text={t.text} isMath={t.isMath} />
          </div>
        );
      })}
    </>
  );
};
