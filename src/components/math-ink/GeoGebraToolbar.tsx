import {
  Check,
  ChevronDown,
  ClipboardCopy,
  Eraser,
  Eye,
  EyeOff,
  Lock,
  MousePointer2,
  Ruler,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  formatRatioLabel,
  parseRatioInput,
  resolveEffectiveSegmentMark,
  type GeoObject,
  type GeoSegmentMarkKind,
  type GeoToolKind,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface GeoGebraToolbarProps {
  readonly activeGeoTool: GeoToolKind;
  readonly onSelectGeoTool: (tool: GeoToolKind) => void;
  readonly lineStyle: 'solid' | 'dashed';
  readonly onChangeLineStyle: (style: 'solid' | 'dashed') => void;
  readonly color: string;
  readonly onChangeColor: (color: string) => void;
  readonly stepHint: string;
  readonly pendingCount: number;
  readonly onCancelPending: () => void;
  readonly onClosePolygon?: () => void;
  readonly selectedObject: GeoObject | null;
  /** Bán kính hiện tại của đường tròn đang chọn (dùng ghi `lockedRadius` khi bật Khóa R) */
  readonly selectedCircleRadius?: number | null;
  readonly onUpdateSelected: (patch: Partial<GeoObject>) => void;
  readonly onDeleteSelected: () => void;
  readonly onExitGeoMode: () => void;
  readonly hasGeoObjects?: boolean;
  readonly onCopyGeoPng?: () => void;
  readonly smartDarkBoard?: boolean;
}

interface GeoToolDef {
  readonly id: GeoToolKind;
  readonly label: string;
  readonly shortHint: string;
}

interface GeoToolGroup {
  readonly id: string;
  readonly label: string;
  readonly tools: readonly GeoToolDef[];
}

const GEO_TOOL_GROUPS: readonly GeoToolGroup[] = [
  {
    id: 'points',
    label: 'Điểm',
    tools: [
      { id: 'point-free', label: 'Điểm tự do (A)', shortHint: 'Chạm bất kỳ đâu để đặt điểm' },
      {
        id: 'point-on-object',
        label: 'Điểm trên cạnh / tỉ lệ',
        shortHint: 'Rê dọc đoạn thẳng hoặc đường tròn để đặt điểm ở mọi tỉ số k',
      },
      { id: 'midpoint', label: 'Trung điểm / Tâm', shortHint: 'Chạm 1 đoạn thẳng hoặc 2 điểm' },
      {
        id: 'centroid',
        label: 'Trọng tâm (3 điểm)',
        shortHint: 'Chọn 3 điểm bất kỳ để dựng trọng tâm G kèm trung tuyến',
      },
      {
        id: 'intersect',
        label: 'Giao điểm (I)',
        shortHint: 'Chạm chỗ giao nhau của 2 đường / đường tròn',
      },
    ],
  },
  {
    id: 'lines',
    label: 'Đường',
    tools: [
      {
        id: 'segment',
        label: 'Đoạn thẳng AB',
        shortHint: 'Chọn 2 điểm hoặc nhấn-kéo-thả (nét liền / đứt)',
      },
      {
        id: 'line',
        label: 'Đường thẳng',
        shortHint: 'Đường thẳng kéo dài vô hạn đi qua 2 điểm',
      },
      { id: 'ray', label: 'Tia AB', shortHint: 'Tia xuất phát từ A đi qua B' },
      { id: 'vector', label: 'Vectơ →', shortHint: 'Vectơ có mũi tên từ điểm đầu tới điểm cuối' },
    ],
  },
  {
    id: 'construct',
    label: 'Vuông / Song song',
    tools: [
      {
        id: 'altitude',
        label: 'Đoạn vuông góc / Đường cao (AH)',
        shortHint: 'Chỉ vẽ đoạn thẳng vuông góc từ điểm hạ xuống cạnh + góc vuông ∟ & chân H',
      },
      {
        id: 'perpendicular',
        label: 'Đường thẳng vuông góc (d ⊥ Δ)',
        shortHint: 'Vẽ đường thẳng vô hạn đi qua 1 điểm và vuông góc với đường chuẩn',
      },
      { id: 'parallel', label: 'Đường song song', shortHint: 'Chọn 1 điểm rồi chọn 1 đường/đoạn' },
      {
        id: 'perp-bisector',
        label: 'Đường trung trực',
        shortHint: 'Chạm 1 đoạn thẳng hoặc chọn 2 điểm mút',
      },
      {
        id: 'angle-bisector',
        label: 'Phân giác góc',
        shortHint: 'Chọn 3 điểm A, B, C (B là đỉnh góc)',
      },
      {
        id: 'tangent',
        label: 'Tiếp tuyến đường tròn',
        shortHint: '1 tiếp tuyến khi P nằm trên (O), 2 tiếp tuyến PT₁, PT₂ khi P ngoài (O)',
      },
      {
        id: 'angle',
        label: 'Góc động (∠ABC · tự ⊥ 90°)',
        shortHint: 'Chọn 3 điểm A, B, C (B là đỉnh) · tự chuyển ô vuông ở 90° ± 0.5°',
      },
      {
        id: 'reflect-line',
        label: 'Đối xứng trục',
        shortHint: 'Chọn đối tượng (điểm / đoạn / tròn / đa giác) rồi chọn đường trục',
      },
      {
        id: 'reflect-point',
        label: 'Đối xứng tâm',
        shortHint: 'Chọn đối tượng rồi chọn điểm tâm đối xứng O',
      },
    ],
  },
  {
    id: 'polygon',
    label: 'Đa giác / Mẫu',
    tools: [
      {
        id: 'polygon',
        label: 'Đa giác / Mặt phẳng tự do',
        shortHint: 'Chạm lần lượt các đỉnh rồi chạm đỉnh đầu (hoặc bấm Khép kín)',
      },
      {
        id: 'poly-equilateral',
        label: 'Tam giác đều',
        shortHint: 'Chọn hoặc kéo 2 đỉnh cạnh đáy để dựng tam giác đều chuẩn',
      },
      {
        id: 'poly-square',
        label: 'Hình vuông',
        shortHint: 'Chọn hoặc kéo 2 đỉnh cạnh đáy để dựng hình vuông',
      },
      {
        id: 'poly-rhombus',
        label: 'Hình thoi',
        shortHint: 'Chọn hoặc kéo 2 đầu đường chéo để dựng hình thoi',
      },
      {
        id: 'poly-trapezoid',
        label: 'Hình thang cân',
        shortHint: 'Chọn hoặc kéo 2 đầu đáy lớn để dựng hình thang cân',
      },
      {
        id: 'poly-hexagon',
        label: 'Lục giác đều',
        shortHint: 'Chọn tâm rồi kéo tới đỉnh đầu tiên để dựng lục giác đều',
      },
    ],
  },
  {
    id: 'conics',
    label: 'Tròn / Cung / Parabol',
    tools: [
      {
        id: 'circle-center-point',
        label: 'Đường tròn (Tâm & Điểm)',
        shortHint: 'Chọn tâm O rồi kéo ra biên (giữ Shift hoặc bật Khóa R để xoay góc θ)',
      },
      {
        id: 'circle-3pts',
        label: 'Đường tròn ngoại tiếp (3 đỉnh)',
        shortHint: 'Chọn 3 đỉnh A, B, C để dựng đường tròn ngoại tiếp tam giác',
      },
      {
        id: 'incircle',
        label: 'Đường tròn nội tiếp tam giác',
        shortHint: 'Chọn 3 đỉnh A, B, C để dựng đường tròn nội tiếp động',
      },
      {
        id: 'semicircle',
        label: 'Nửa đường tròn',
        shortHint: 'Chọn 2 đầu đường kính A, B (tự tính tâm trung điểm và bán kính)',
      },
      {
        id: 'arc',
        label: 'Cung tròn (O, A, B)',
        shortHint: 'Chọn tâm O, điểm đầu A, rồi điểm cuối B xác định góc quét',
      },
      {
        id: 'parabola',
        label: 'Parabol hình học',
        shortHint: 'Chọn đỉnh V rồi chọn 1 điểm P parabol đi qua',
      },
      {
        id: 'ellipse',
        label: 'Elip (Tâm & 2 bán trục)',
        shortHint: 'Chọn tâm O, đỉnh trục lớn A, rồi độ rộng trục nhỏ B',
      },
    ],
  },
];

const SEGMENT_MARK_OPTIONS: ReadonlyArray<{
  readonly id: GeoSegmentMarkKind;
  readonly label: string;
  readonly title: string;
}> = [
  { id: 'none', label: 'Không', title: 'Bỏ ký hiệu trên đoạn thẳng' },
  { id: 'tick-1', label: '|', title: '1 vạch (đoạn bằng nhau)' },
  { id: 'tick-2', label: '||', title: '2 vạch (đoạn bằng nhau)' },
  { id: 'tick-3', label: '|||', title: '3 vạch (đoạn bằng nhau)' },
  { id: 'parallel-1', label: '>', title: '1 mũi tên song song' },
  { id: 'parallel-2', label: '>>', title: '2 mũi tên song song' },
];

const GEO_COLORS = ['#1D4ED8', '#111827', '#DC2626', '#1B5E4A', '#D97706', '#7C3AED'] as const;

const GeoToolGlyph: FC<{ readonly tool: GeoToolKind }> = ({ tool }) => {
  if (tool === 'point-free' || tool === 'point-on-object') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        {tool === 'point-on-object' && (
          <line
            x1="2"
            y1="16"
            x2="18"
            y2="4"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity="0.6"
          />
        )}
        <circle cx="9.5" cy="10.5" r="3.1" fill="currentColor" />
        <text x="12.5" y="8" fontSize="8" fontStyle="italic" fill="currentColor" fontWeight="700">
          A
        </text>
      </svg>
    );
  }
  if (tool === 'midpoint' || tool === 'centroid') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <line x1="3" y1="15" x2="17" y2="5" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
        <circle cx="4" cy="14.3" r="2.1" fill="currentColor" opacity="0.7" />
        <circle cx="16" cy="5.7" r="2.1" fill="currentColor" opacity="0.7" />
        <circle cx="10" cy="10" r="2.8" fill="#DC2626" />
      </svg>
    );
  }
  if (tool === 'intersect') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <line x1="3" y1="16" x2="17" y2="4" stroke="currentColor" strokeWidth="1.6" />
        <line x1="3" y1="5" x2="17" y2="15" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="10" cy="10" r="2.8" fill="#DC2626" />
      </svg>
    );
  }
  if (tool === 'segment' || tool === 'line' || tool === 'ray' || tool === 'vector') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <line x1="3" y1="15" x2="17" y2="5" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="5" cy="13.5" r="2.1" fill="currentColor" />
        {tool === 'vector' ? (
          <path d="M13 4.8 L17.4 4.8 L15.8 8.8" stroke="currentColor" strokeWidth="1.7" />
        ) : (
          <circle cx="15" cy="6.5" r="2.1" fill="currentColor" />
        )}
      </svg>
    );
  }
  if (tool === 'altitude') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <line x1="2" y1="15.5" x2="18" y2="15.5" stroke="currentColor" strokeWidth="1.6" />
        <line x1="10" y1="4" x2="10" y2="15.5" stroke="#DC2626" strokeWidth="1.8" />
        <circle cx="10" cy="4" r="2" fill="currentColor" />
        <circle cx="10" cy="15.5" r="1.8" fill="#DC2626" />
        <path d="M10 12 H13.5 V15.5" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (
    tool === 'perpendicular' ||
    tool === 'parallel' ||
    tool === 'perp-bisector' ||
    tool === 'angle-bisector' ||
    tool === 'tangent'
  ) {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        {tool === 'parallel' ? (
          <>
            <line x1="2" y1="13" x2="16" y2="4" stroke="currentColor" strokeWidth="1.6" />
            <line x1="4" y1="17" x2="18" y2="8" stroke="currentColor" strokeWidth="1.6" />
          </>
        ) : (
          <>
            <line
              x1="2"
              y1="14"
              x2="18"
              y2="14"
              stroke="currentColor"
              strokeWidth="1.6"
              opacity="0.7"
            />
            <line x1="10" y1="2.5" x2="10" y2="18" stroke="#DC2626" strokeWidth="1.7" />
            <path d="M10 10.5 H13.5 V14" stroke="currentColor" strokeWidth="1.3" />
          </>
        )}
      </svg>
    );
  }
  if (tool === 'polygon') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <polygon
          points="10,3 17,15 3,15"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle cx="10" cy="3" r="1.9" fill="currentColor" />
        <circle cx="17" cy="15" r="1.9" fill="currentColor" />
        <circle cx="3" cy="15" r="1.9" fill="currentColor" />
      </svg>
    );
  }
  if (tool === 'angle') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <path d="M16 15H4L13 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M9.8 15a5.8 5.8 0 0 0-2.1-4.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (tool === 'semicircle' || tool === 'arc') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <path
          d={tool === 'semicircle' ? 'M3 13a7 7 0 0 1 14 0' : 'M4 14a7 7 0 0 1 11-7'}
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="10" cy="13" r="1.6" fill="currentColor" />
      </svg>
    );
  }
  if (tool === 'parabola') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <path d="M3 4Q10 21 17 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="10" cy="12.5" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  if (tool === 'reflect-line' || tool === 'reflect-point') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        {tool === 'reflect-line' ? (
          <line
            x1="10"
            y1="2"
            x2="10"
            y2="18"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="2 2"
          />
        ) : (
          <circle cx="10" cy="10" r="2" fill="currentColor" />
        )}
        <circle cx="4.5" cy="7" r="2.2" fill="currentColor" />
        <circle
          cx="15.5"
          cy={tool === 'reflect-line' ? '7' : '13'}
          r="2.2"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  if (
    tool === 'poly-equilateral' ||
    tool === 'poly-square' ||
    tool === 'poly-rhombus' ||
    tool === 'poly-trapezoid' ||
    tool === 'poly-hexagon'
  ) {
    const pts =
      tool === 'poly-equilateral'
        ? '10,3 17,16 3,16'
        : tool === 'poly-square'
          ? '4,4 16,4 16,16 4,16'
          : tool === 'poly-rhombus'
            ? '10,3 17,10 10,17 3,10'
            : tool === 'poly-trapezoid'
              ? '6,5 14,5 17,15 3,15'
              : '10,2.5 16.5,6.2 16.5,13.8 10,17.5 3.5,13.8 3.5,6.2';
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
        <polygon
          points={pts}
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none">
      {tool === 'ellipse' ? (
        <ellipse cx="10" cy="10" rx="7.5" ry="4.8" stroke="currentColor" strokeWidth="1.6" />
      ) : (
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      )}
      {tool === 'incircle' ? (
        <polygon points="10,2 18,16 2,16" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
      ) : (
        <circle cx="10" cy="10" r="1.9" fill="currentColor" />
      )}
    </svg>
  );
};

export const GeoGebraToolbar: FC<GeoGebraToolbarProps> = ({
  activeGeoTool,
  onSelectGeoTool,
  lineStyle,
  onChangeLineStyle,
  color,
  onChangeColor,
  stepHint,
  pendingCount,
  onCancelPending,
  onClosePolygon,
  selectedObject,
  selectedCircleRadius = null,
  onUpdateSelected,
  onDeleteSelected,
  onExitGeoMode,
  hasGeoObjects = false,
  onCopyGeoPng,
  smartDarkBoard = false,
}) => {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [ratioDraft, setRatioDraft] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocPointerDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenGroupId(null);
      }
    };
    window.addEventListener('pointerdown', onDocPointerDown);
    return () => window.removeEventListener('pointerdown', onDocPointerDown);
  }, []);

  const currentSegmentMark: GeoSegmentMarkKind =
    selectedObject?.kind === 'geo-line' ? resolveEffectiveSegmentMark(selectedObject) : 'none';

  return (
    <div
      ref={barRef}
      data-testid="geogebra-toolbar"
      className={cn(
        'relative z-40 flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2 text-[13px]',
        smartDarkBoard
          ? 'border-slate-700/80 bg-[#141A24] text-slate-100'
          : 'border-[#1D4ED8]/20 bg-[#F3F7FD] dark:border-[#60A5FA]/20 dark:bg-[#111B26]',
      )}
    >
      {/* TRÁI: Di chuyển · Tẩy nhanh · 5 nhóm công cụ dựng hình động kiểu GeoGebra */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="geo-tool-move"
          onClick={() => {
            onSelectGeoTool('move');
            setOpenGroupId(null);
          }}
          title="Di chuyển điểm động HOẶC kéo nguyên đoạn thẳng AB, đường tròn, đa giác cùng lúc"
          className={cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold transition-all',
            activeGeoTool === 'move'
              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs'
              : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)] hover:border-[#1D4ED8]/50',
          )}
        >
          <MousePointer2 className="h-4 w-4" aria-hidden="true" />
          <span>Di chuyển</span>
        </button>

        <button
          type="button"
          data-testid="geo-tool-eraser"
          onClick={() => {
            onSelectGeoTool('eraser');
            setOpenGroupId(null);
          }}
          title="Chạm hoặc kéo qua điểm / đường / hình bất kỳ để xóa ngay"
          className={cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-semibold transition-all',
            activeGeoTool === 'eraser'
              ? 'border-[#B91C1C] bg-[#B91C1C] text-white shadow-xs'
              : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[#B91C1C]/45 hover:text-[#B91C1C]',
          )}
        >
          <Eraser className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Xóa nhanh</span>
        </button>

        {GEO_TOOL_GROUPS.map((group) => {
          const activeToolInGroup = group.tools.find((t) => t.id === activeGeoTool);
          const isSingle = group.tools.length === 1;
          const displayTool = activeToolInGroup ?? group.tools[0]!;
          const isOpen = openGroupId === group.id;

          return (
            <div key={group.id} className="relative">
              <button
                type="button"
                data-testid={`geo-group-${group.id}`}
                onClick={() => {
                  if (isSingle) {
                    onSelectGeoTool(displayTool.id);
                    setOpenGroupId(null);
                  } else {
                    setOpenGroupId((prev) => (prev === group.id ? null : group.id));
                  }
                }}
                title={displayTool.shortHint}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-all',
                  activeToolInGroup
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)] hover:border-[#1D4ED8]/45',
                )}
              >
                <GeoToolGlyph tool={displayTool.id} />
                <span>
                  {activeToolInGroup ? activeToolInGroup.label.split(' (')[0] : group.label}
                </span>
                {!isSingle && <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />}
              </button>

              {isOpen && !isSingle && (
                <div className="absolute top-10 left-0 z-50 w-76 space-y-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2 shadow-2xl">
                  {group.tools.map((tool) => {
                    const isPicked = activeGeoTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        data-testid={`geo-tool-${tool.id}`}
                        onClick={() => {
                          onSelectGeoTool(tool.id);
                          setOpenGroupId(null);
                        }}
                        className={cn(
                          'flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                          isPicked
                            ? 'bg-[#1D4ED8] text-white'
                            : 'text-[var(--text-main)] hover:bg-[var(--bg-surface)]',
                        )}
                      >
                        <span className="mt-0.5">
                          <GeoToolGlyph tool={tool.id} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold">{tool.label}</span>
                          <span
                            className={cn(
                              'block text-[11.5px] leading-snug',
                              isPicked ? 'text-white/85' : 'text-[var(--text-muted)]',
                            )}
                          >
                            {tool.shortHint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div className="mx-0.5 h-6 w-px bg-[var(--border-hairline)]" />

        {/* Nét liền / Nét đứt rõ ràng */}
        <div className="inline-flex h-9 items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-0.5 text-xs">
          <button
            type="button"
            data-testid="geo-style-solid"
            onClick={() => {
              onChangeLineStyle('solid');
              if (
                selectedObject &&
                (selectedObject.kind === 'geo-line' || selectedObject.kind === 'geo-conic')
              ) {
                onUpdateSelected({ style: 'solid' });
              } else if (selectedObject?.kind === 'geo-polygon') {
                onUpdateSelected({ borderStyle: 'solid' });
              }
            }}
            className={cn(
              'h-7 cursor-pointer rounded-lg px-2.5 font-semibold transition-colors',
              lineStyle === 'solid' ? 'bg-[#17332C] text-white' : 'text-[var(--text-secondary)]',
            )}
          >
            Liền
          </button>
          <button
            type="button"
            data-testid="geo-style-dashed"
            onClick={() => {
              onChangeLineStyle('dashed');
              if (
                selectedObject &&
                (selectedObject.kind === 'geo-line' || selectedObject.kind === 'geo-conic')
              ) {
                onUpdateSelected({ style: 'dashed' });
              } else if (selectedObject?.kind === 'geo-polygon') {
                onUpdateSelected({ borderStyle: 'dashed' });
              }
            }}
            className={cn(
              'h-7 cursor-pointer rounded-lg px-2.5 font-semibold transition-colors',
              lineStyle === 'dashed' ? 'bg-[#17332C] text-white' : 'text-[var(--text-secondary)]',
            )}
          >
            Đứt
          </button>
        </div>

        {/* Bảng màu nhanh cỡ lớn dễ chọn */}
        <div className="flex items-center gap-1.5 pl-1">
          {GEO_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Chọn màu hình học ${hex}`}
              onClick={() => {
                onChangeColor(hex);
                if (selectedObject) onUpdateSelected({ color: hex });
              }}
              style={{ backgroundColor: hex }}
              className={cn(
                'h-5 w-5 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110',
                color === hex && 'ring-2 ring-[#1D4ED8] ring-offset-1',
              )}
            />
          ))}
        </div>
      </div>

      {/* PHẢI: Bộ thanh tra đối tượng đang chọn HOẶC Gợi ý bước dựng hình */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedObject && activeGeoTool === 'move' ? (
          <div
            data-testid="geo-selected-inspector"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1D4ED8]/30 bg-[var(--bg-workspace)] px-2.5 py-1 text-xs shadow-2xs"
          >
            {selectedObject.kind === 'geo-point' && (
              <>
                <span className="font-medium text-[var(--text-secondary)]">Điểm:</span>
                <input
                  type="text"
                  maxLength={5}
                  value={selectedObject.label}
                  onChange={(e) => onUpdateSelected({ label: e.target.value })}
                  aria-label="Đổi tên điểm"
                  className="h-7 w-12 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 text-center font-serif text-[13px] font-bold italic"
                />
                <button
                  type="button"
                  data-testid="geo-toggle-point-label"
                  onClick={() =>
                    onUpdateSelected({ showLabel: selectedObject.showLabel === false })
                  }
                  title={selectedObject.showLabel === false ? 'Hiện tên điểm' : 'Ẩn tên điểm'}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-main)]"
                >
                  {selectedObject.showLabel === false ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đang ẩn</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tên</span>
                    </>
                  )}
                </button>
              </>
            )}

            {selectedObject.kind === 'geo-point' && selectedObject.pointMode === 'on-segment' && (
              <>
                <span className="font-medium text-[var(--text-secondary)]">Tỉ số k:</span>
                <input
                  type="range"
                  data-testid="geo-point-ratio-slider"
                  min={0.03}
                  max={0.97}
                  step={0.01}
                  value={selectedObject.t}
                  onChange={(e) => {
                    setRatioDraft(null);
                    onUpdateSelected({ t: Number(e.target.value) });
                  }}
                  className="w-24 accent-[#1D4ED8]"
                />
                <input
                  type="text"
                  data-testid="geo-point-ratio-input"
                  value={ratioDraft ?? formatRatioLabel(selectedObject.t)}
                  onChange={(e) => setRatioDraft(e.target.value)}
                  onBlur={() => {
                    if (ratioDraft !== null) {
                      const parsed = parseRatioInput(ratioDraft);
                      if (parsed !== null) onUpdateSelected({ t: parsed });
                    }
                    setRatioDraft(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (ratioDraft !== null) {
                        const parsed = parseRatioInput(ratioDraft);
                        if (parsed !== null) onUpdateSelected({ t: parsed });
                      }
                      setRatioDraft(null);
                    }
                  }}
                  title="Nhập phân số (VD: 1/3, 2/5) hoặc thập phân (0.35)"
                  className="h-7 w-14 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 text-center font-mono text-xs"
                />
              </>
            )}

            {selectedObject.kind === 'geo-line' && (
              <>
                {(selectedObject.lineMode === 'altitude' ||
                  selectedObject.lineMode === 'perpendicular') && (
                  <button
                    type="button"
                    data-testid="geo-toggle-altitude-mode"
                    onClick={() =>
                      onUpdateSelected({
                        lineMode:
                          selectedObject.lineMode === 'altitude' ? 'perpendicular' : 'altitude',
                      })
                    }
                    title="Chuyển đổi qua lại giữa Đoạn thẳng vuông góc (AH) và Đường thẳng vuông góc vô hạn"
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#1D4ED8]/35 bg-[#EFF5FE] px-2.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#E0ECFD]"
                  >
                    {selectedObject.lineMode === 'altitude'
                      ? 'Đang: Đoạn vuông góc'
                      : 'Đang: Đường vô hạn'}
                  </button>
                )}

                {(selectedObject.lineMode === 'segment' ||
                  selectedObject.lineMode === 'altitude' ||
                  selectedObject.lineMode === 'vector') && (
                  <>
                    <div
                      data-testid="geo-segment-mark-group"
                      className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
                    >
                      {SEGMENT_MARK_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`geo-segment-mark-${opt.id}`}
                          onClick={() =>
                            onUpdateSelected({
                              segmentMark: opt.id,
                              tickMarks:
                                opt.id === 'tick-1'
                                  ? 1
                                  : opt.id === 'tick-2'
                                    ? 2
                                    : opt.id === 'tick-3'
                                      ? 3
                                      : 0,
                            })
                          }
                          title={opt.title}
                          className={cn(
                            'h-6 cursor-pointer rounded-md px-1.5 font-mono text-[11px] font-semibold transition-colors',
                            currentSegmentMark === opt.id
                              ? 'bg-[#1D4ED8] text-white'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={selectedObject.label ?? ''}
                      placeholder="Nhãn (a, h)"
                      onChange={(e) => onUpdateSelected({ label: e.target.value })}
                      aria-label="Nhãn đoạn thẳng"
                      className="h-7 w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-center font-serif text-xs italic"
                    />
                  </>
                )}
              </>
            )}

            {selectedObject.kind === 'geo-conic' &&
              selectedObject.conicMode === 'circle-center-point' && (
                <button
                  type="button"
                  data-testid="geo-lock-radius-btn"
                  aria-pressed={Boolean(selectedObject.radiusLocked)}
                  onClick={() => {
                    const nextLocked = !selectedObject.radiusLocked;
                    onUpdateSelected({
                      radiusLocked: nextLocked,
                      lockedRadius: nextLocked
                        ? (selectedCircleRadius ?? selectedObject.lockedRadius ?? 80)
                        : undefined,
                    });
                  }}
                  title="Khóa bán kính R cố định — kéo điểm trên biên chỉ xoay góc θ (hoặc giữ Shift khi kéo)"
                  className={cn(
                    'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors',
                    selectedObject.radiusLocked
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[#1D4ED8]',
                  )}
                >
                  {selectedObject.radiusLocked ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{selectedObject.radiusLocked ? 'Đã khóa R' : 'Khóa R'}</span>
                </button>
              )}

            {selectedObject.kind === 'geo-conic' && selectedObject.conicMode === 'semicircle' && (
              <button
                type="button"
                onClick={() => onUpdateSelected({ flip: !selectedObject.flip })}
                title="Đảo phía vẽ nửa đường tròn"
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[#1D4ED8]"
              >
                Đảo chiều cung
              </button>
            )}

            {selectedObject.kind === 'geo-conic' && selectedObject.conicMode === 'parabola' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSelected({
                    axisOrientation:
                      (selectedObject.axisOrientation ?? 'vertical') === 'vertical'
                        ? 'horizontal'
                        : 'vertical',
                  })
                }
                title="Chuyển trục đối xứng Parabol giữa thẳng đứng và nằm ngang"
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[#1D4ED8]"
              >
                Trục:{' '}
                {(selectedObject.axisOrientation ?? 'vertical') === 'vertical' ? 'Đứng' : 'Ngang'}
              </button>
            )}

            {selectedObject.kind === 'geo-angle' && (
              <>
                <span className="font-medium text-[var(--text-secondary)]">Cung:</span>
                <div className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
                  {([1, 2, 3] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`geo-angle-arcs-${cnt}`}
                      onClick={() => onUpdateSelected({ arcCount: cnt })}
                      title={`Đánh dấu ${cnt} cung đồng tâm`}
                      className={cn(
                        'h-6 cursor-pointer rounded-md px-2 font-mono text-[11px] font-semibold',
                        (selectedObject.arcCount ?? 1) === cnt
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                      )}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="geo-angle-toggle-degrees"
                  aria-pressed={selectedObject.showDegrees !== false}
                  onClick={() =>
                    onUpdateSelected({ showDegrees: selectedObject.showDegrees === false })
                  }
                  title="Bật/tắt hiển thị số đo độ của góc"
                  className={cn(
                    'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold',
                    selectedObject.showDegrees !== false
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/12 text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
                  )}
                >
                  {selectedObject.showDegrees !== false ? 'Hiện độ' : 'Ẩn độ'}
                </button>
              </>
            )}

            {selectedObject.kind === 'geo-polygon' && (
              <>
                <span className="font-medium text-[var(--text-secondary)]">Nhãn MP:</span>
                <input
                  type="text"
                  maxLength={6}
                  value={selectedObject.label ?? ''}
                  placeholder="α, P..."
                  onChange={(e) => onUpdateSelected({ label: e.target.value })}
                  className="h-7 w-14 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 text-center font-serif text-[13px] italic"
                />
              </>
            )}

            {((selectedObject.kind === 'geo-line' &&
              (selectedObject.lineMode === 'segment' ||
                selectedObject.lineMode === 'altitude' ||
                selectedObject.lineMode === 'vector')) ||
              (selectedObject.kind === 'geo-conic' &&
                (selectedObject.conicMode === 'circle-center-point' ||
                  selectedObject.conicMode === 'circle-3pts' ||
                  selectedObject.conicMode === 'incircle' ||
                  selectedObject.conicMode === 'semicircle' ||
                  selectedObject.conicMode === 'arc')) ||
              selectedObject.kind === 'geo-polygon') && (
              <button
                type="button"
                data-testid="geo-toggle-measure-btn"
                aria-pressed={Boolean(selectedObject.showMeasure)}
                onClick={() => onUpdateSelected({ showMeasure: !selectedObject.showMeasure })}
                title="Bật/tắt hiển thị số đo động (cm / bán kính R / diện tích cm²) tự cập nhật khi kéo đỉnh"
                className={cn(
                  'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors',
                  selectedObject.showMeasure
                    ? 'border-[#1B5E4A] bg-[#1B5E4A] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[#1B5E4A]',
                )}
              >
                <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{selectedObject.showMeasure ? 'Đang đo' : 'Số đo'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="geo-delete-selected-btn"
              onClick={onDeleteSelected}
              title="Xóa đối tượng hình học đang chọn (Delete)"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-[#FDF2F2] px-2.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] dark:bg-[#261414] dark:text-[#FCA5A5]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xóa</span>
            </button>
          </div>
        ) : (
          <span
            data-testid="geo-step-hint"
            className="text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD]"
          >
            {stepHint}
          </span>
        )}

        {activeGeoTool === 'polygon' && pendingCount >= 3 && onClosePolygon && (
          <button
            type="button"
            data-testid="geo-close-polygon-btn"
            onClick={onClosePolygon}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#1B5E4A] px-3 text-xs font-semibold text-white shadow-xs hover:bg-[#174E3D]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Khép kín ({pendingCount} đỉnh)</span>
          </button>
        )}

        {pendingCount > 0 && (
          <button
            type="button"
            onClick={onCancelPending}
            className="h-8 cursor-pointer rounded-xl border border-[#1D4ED8]/35 bg-[var(--bg-workspace)] px-2.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF5FE]"
          >
            Hủy bước ({pendingCount})
          </button>
        )}

        {hasGeoObjects && onCopyGeoPng && (
          <button
            type="button"
            data-testid="geo-copy-png-btn"
            onClick={onCopyGeoPng}
            title="Chép toàn bộ hình dựng GeoGebra thành ảnh PNG 2× nền trong suốt vào Clipboard"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#1B5E4A]/35 bg-[#1B5E4A]/10 px-2.5 text-xs font-semibold text-[#1B5E4A] transition-colors hover:bg-[#1B5E4A] hover:text-white dark:text-emerald-300"
          >
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chép PNG 2×</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExitGeoMode}
          title="Đóng thanh Dựng hình về Bút viết"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-black/5 hover:text-[var(--text-main)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default GeoGebraToolbar;
