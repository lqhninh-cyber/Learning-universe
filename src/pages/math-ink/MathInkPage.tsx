import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignVerticalSpaceAround,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Blend,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCopy,
  ClipboardPaste,
  Compass,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  FileUp,
  FlipHorizontal2,
  ImagePlus,
  Keyboard,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  Pencil,
  Play,
  Plus,
  RotateCw,
  Scissors,
  Sigma,
  Table2,
  Trash2,
  TrendingUp,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  lazy,
  type PointerEvent as ReactPointerEvent,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import { GraphLiveStageOverlay } from '@/components/math-ink/GraphLiveStageOverlay';
import { InkCanvasRuler } from '@/components/math-ink/InkCanvasRuler';
import { InkDrawer } from '@/components/math-ink/InkDrawer';
import { InkFormulaEditorPopover } from '@/components/math-ink/InkFormulaEditorPopover';
import { InkImageCropOverlay } from '@/components/math-ink/InkImageCropOverlay';
import { InkPageOverviewModal } from '@/components/math-ink/InkPageOverviewModal';
import { InkPageThumbnailCanvas } from '@/components/math-ink/InkPageThumbnailCanvas';
import { InkPassivePageCanvas } from '@/components/math-ink/InkPassivePageCanvas';
import { InkShortcutGuideModal } from '@/components/math-ink/InkShortcutGuideModal';
import { InkTeachingCurtain } from '@/components/math-ink/InkTeachingCurtain';
import { InkTextOverlayLayer } from '@/components/math-ink/InkTextOverlayLayer';
import { IntegralLiveStageOverlay } from '@/components/math-ink/IntegralLiveStageOverlay';
import {
  ShapeStudioPanel,
  type ShapeStudioStyleDraft,
} from '@/components/math-ink/ShapeStudioPanel';
import { Solid3DLiveStageOverlay } from '@/components/math-ink/Solid3DLiveStageOverlay';
import { InkFloatingToolbar } from '@/components/math-ink/TeachStudioBar';
import { ToolbarPopoverAnchor } from '@/components/math-ink/ToolbarPopoverAnchor';
import { useLayout } from '@/context/LayoutContext';
import { buildExerciseStorageKey, useLearningStore } from '@/features/learning';
import { InlineMathText } from '@/features/math-glossary';
import { isStandalonePwa } from '@/shared/lib/pwa';
import {
  alignUnifiedSelectionOnPage,
  applyNonDestructiveImageCrop,
  applySpaceCut,
  buildQuickPolygonGeoObjects,
  buildReflectedGeoObjects,
  buildSafeLuinkFilename,
  clampZoomValue,
  computeAnchoredScrollPosition,
  computeCircleTangents,
  computeDragSnapAdjustment,
  computeProtractorArcSweepDeg,
  computeStrokePathLength,
  computeTwoFingerPinchPan,
  computeUnifiedSelectionBounds,
  computeWheelZoom,
  constrainPointToCircleRadius,
  constrainShapeDraftEnd,
  convertWorksheetToPdfBackground,
  copyGeoScenePngToClipboard,
  copyMathObjectPngToClipboard,
  createAdaptiveStrokeFilterState,
  deleteUnifiedSelectionOnPage,
  detectAndSnapShape,
  distributeUnifiedSelectionOnPage,
  doesShapeHitPoint,
  downloadLuinkFile,
  downloadMathObjectPng,
  downloadPdfFile,
  DRAW_HOLD_DURATION_MS,
  DRAW_HOLD_MAX_JITTER_PX,
  DRAW_HOLD_MIN_STROKE_LENGTH_PX,
  duplicateUnifiedSelectionOnPage,
  eraseStrokeSegment,
  evaluateGeoScene,
  exportMathObjectToPngDataUrl,
  exportNotebookToPdfBytes,
  extractClipboardFromSelection,
  extractCoalescedCanvasPoints,
  findStrokesHitByEraserSegment,
  generateVariationTableFromExpression,
  getEditableObjectKind,
  getEffectivePageHeight,
  getEffectivePageWidth,
  hitTestGeoScene,
  hitTestPageObjects,
  importImageBlobToCanvasItem,
  is1DDirectionalShape,
  isPointInPolygon,
  isPointWithinHoldJitter,
  LASER_DARK_CORE_COLOR,
  LASER_LIGHT_CORE_COLOR,
  LASER_POINT_TTL_MS,
  loadRenderableAsset,
  nextGeoPointLabel,
  ON_CIRCLE_TOLERANCE_PX,
  ON_LINE_TOLERANCE_PX,
  PAGE_DIMENSIONS,
  parseLuinkJsonToNotebook,
  pasteClipboardOntoPage,
  pushAdaptiveStrokePoint,
  recognizeInkGesture,
  recolorUnifiedSelectionOnPage,
  removeGeoObjectsWithCascade,
  renderActiveStrokeLayer,
  renderInkPageToCanvas,
  renderLaserOverlay,
  reorderVisualObjectZOrder,
  resetNonDestructiveImageCrop,
  resolveLockedCircleConstraintForPoint,
  rotateInkImageBy90,
  rotateUnifiedSelectionOnPage,
  scaleUnifiedSelectionOnPage,
  selectActiveInkBucket,
  selectActiveInkFolders,
  selectActiveInkPage,
  selectActiveNotebook,
  selectActivePenPreset,
  selectStrokesInLasso,
  serializeNotebookToLuinkJson,
  shouldCreatePerpendicularFootPoint,
  SMART_DARK_BOARD_BG,
  snapPointToRulerEdge,
  translateGeoObjectsByTargets,
  translateUnifiedSelectionOnPage,
  useInkNotebookStore,
  type AdaptiveStrokeFilterState,
  type EraserMode,
  type GeoObject,
  type GeoQuickPolygonPreset,
  type GeoSceneHit,
  type GeoToolKind,
  type Ink3DSolidItem,
  type InkActiveTool,
  type InkClipboardPayload,
  type InkGraphItem,
  type InkIntegralVisualItem,
  type InkPage,
  type InkPoint,
  type InkPointerType,
  type InkRecognitionMode,
  type InkShapeItem,
  type InkStroke,
  type InkTextBoxStyle,
  type InkTextItem,
  type InkVariationTableItem,
  type LaserColorPresetId,
  type LaserCursorPosition,
  type LaserTrail,
  type NormalizedImageCrop,
  type ObjectAlignmentKind,
  type ObjectDistributeAxis,
  type PenHoverCursorState,
  type RulerState,
  type SelectionBoundingBox,
  type SelectionMode,
  type ShapeToolKind,
  type SnapGuideLine,
  type SpaceCutPreviewState,
  type TeachingCurtainState,
  type VisualZOrderAction,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import {
  clearExerciseHandoff,
  readExerciseHandoff,
  type InkExerciseHandoff,
} from '@/utils/exerciseHandoff';
import { resolveMediaDataUrl } from '@/utils/mediaDb';

const LazySolid3DPopover = lazy(() =>
  import('@/components/math-ink/Solid3DPopover').then((m) => ({ default: m.Solid3DPopover })),
);
const LazyIntegralVisualizerPopover = lazy(() =>
  import('@/components/math-ink/IntegralVisualizerPopover').then((m) => ({
    default: m.IntegralVisualizerPopover,
  })),
);
const LazyFunctionGraphPopover = lazy(() =>
  import('@/components/math-ink/FunctionGraphPopover').then((m) => ({
    default: m.FunctionGraphPopover,
  })),
);
const LazyVariationTablePopover = lazy(() =>
  import('@/components/math-ink/VariationTablePopover').then((m) => ({
    default: m.VariationTablePopover,
  })),
);
import type { PdfExportExecutionConfig } from '@/components/math-ink/PdfExportModal';

const LazyPdfImportModal = lazy(() =>
  import('@/components/math-ink/PdfImportModal').then((m) => ({ default: m.PdfImportModal })),
);
const LazyPdfExportModal = lazy(() =>
  import('@/components/math-ink/PdfExportModal').then((m) => ({ default: m.PdfExportModal })),
);
const LazyGeoGebraToolbar = lazy(() =>
  import('@/components/math-ink/GeoGebraToolbar').then((m) => ({ default: m.GeoGebraToolbar })),
);

function MathInkPopoverFallback({
  label,
  variant = 'popover',
}: {
  readonly label: string;
  readonly variant?: 'popover' | 'modal' | 'toolbar';
}) {
  if (variant === 'modal') {
    return (
      <div
        role="status"
        aria-label={label}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px] print:hidden"
      >
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-5 py-3.5 text-sm font-medium text-[var(--text-secondary)] shadow-2xl">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--accent-os)]/25 border-t-[var(--accent-os)]"
          />
          <span>{label}…</span>
        </div>
      </div>
    );
  }
  if (variant === 'toolbar') {
    return (
      <div
        role="status"
        aria-label={label}
        className="mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] shadow-lg print:hidden"
      >
        <span
          aria-hidden="true"
          className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--accent-os)]/25 border-t-[var(--accent-os)]"
        />
        <span>{label}…</span>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-label={label}
      className="fixed top-[60px] right-3 z-40 flex w-[280px] max-w-[calc(100vw-1.5rem)] items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)] shadow-xl print:hidden"
    >
      <span
        aria-hidden="true"
        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--accent-os)]/25 border-t-[var(--accent-os)]"
      />
      <span>{label}…</span>
    </div>
  );
}

type OpenPopoverKey =
  null | 'shapes' | 'formula' | 'solid3d' | 'graph' | 'variation' | 'integral' | 'pages' | 'zoom';

const LASSO_QUICK_COLORS = [
  '#111827',
  '#DC2626',
  '#1D4ED8',
  '#15803D',
  '#D97706',
  '#7C3AED',
] as const;
const SMART_DARK_STORAGE_KEY = 'lu_math_ink_smart_dark_board';

const LASER_COLOR_OPTIONS: readonly {
  readonly id: LaserColorPresetId;
  readonly label: string;
  readonly swatch: string;
}[] = [
  { id: 'default', label: 'Đỏ laser', swatch: LASER_LIGHT_CORE_COLOR },
  { id: 'emerald', label: 'Xanh lá', swatch: '#22C55E' },
  { id: 'blue', label: 'Xanh dương', swatch: '#3B82F6' },
];

function isDarkHexColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function shiftPageItemsBelowY(page: InkPage, anchorY: number, dy: number): InkPage {
  if (Math.abs(dy) < 1) return page;
  return {
    ...page,
    strokes: page.strokes.map((st) => {
      const hasBelow = st.points.some((p) => p.y >= anchorY);
      if (!hasBelow) return st;
      return {
        ...st,
        points: st.points.map((p) => (p.y >= anchorY ? { ...p, y: p.y + dy } : p)),
      };
    }),
    shapes: page.shapes.map((sh) =>
      Math.min(sh.y1, sh.y2) >= anchorY ? { ...sh, y1: sh.y1 + dy, y2: sh.y2 + dy } : sh,
    ),
    solids3d: page.solids3d.map((s) => (s.y >= anchorY ? { ...s, y: s.y + dy } : s)),
    graphs: page.graphs.map((g) => (g.y >= anchorY ? { ...g, y: g.y + dy } : g)),
    variationTables: (page.variationTables ?? []).map((t) =>
      t.y >= anchorY ? { ...t, y: t.y + dy } : t,
    ),
    integralVisuals: (page.integralVisuals ?? []).map((iv) =>
      iv.y >= anchorY ? { ...iv, y: iv.y + dy } : iv,
    ),
    geoObjects: (page.geoObjects ?? []).map((obj) =>
      obj.kind === 'geo-point' && obj.pointMode === 'free' && obj.y >= anchorY
        ? { ...obj, y: Number((obj.y + dy).toFixed(2)) }
        : obj,
    ),
    texts: page.texts.map((t) => (t.y >= anchorY ? { ...t, y: t.y + dy } : t)),
    images: page.images.map((im) => (im.y >= anchorY ? { ...im, y: im.y + dy } : im)),
  };
}

export function MathInkPage() {
  const { setRailCollapsed, isInkZenMode, setInkZenMode } = useLayout();
  const [pinnedExercise, setPinnedExercise] = useState<InkExerciseHandoff | null>(() =>
    readExerciseHandoff(),
  );
  const [isPinnedExerciseCollapsed, setIsPinnedExerciseCollapsed] = useState(false);

  const pinnedExerciseKey = pinnedExercise
    ? buildExerciseStorageKey(pinnedExercise.lessonId, pinnedExercise.exerciseId)
    : null;
  const pinnedExerciseStatus = useLearningStore((state) =>
    pinnedExerciseKey ? (state.exerciseStatus[pinnedExerciseKey] ?? 'todo') : 'todo',
  );
  const setExerciseStatus = useLearningStore((state) => state.setExerciseStatus);

  // Tự động thu gọn LeftRail & tự bật Zen Mode khi chạy ở chế độ Standalone PWA
  const didAutoCollapseRailRef = useRef(false);
  useEffect(() => {
    if (didAutoCollapseRailRef.current) return;
    didAutoCollapseRailRef.current = true;
    if (typeof window !== 'undefined') {
      if (window.innerWidth >= 768) {
        setRailCollapsed(true);
      }
      if (isStandalonePwa()) {
        setInkZenMode(true);
      }
    }
  }, [setInkZenMode, setRailCollapsed]);

  useEffect(() => {
    return () => {
      setInkZenMode(false);
    };
  }, [setInkZenMode]);

  const bucket = useInkNotebookStore(selectActiveInkBucket);
  const folders = useInkNotebookStore(selectActiveInkFolders);
  const activeNotebook = useInkNotebookStore(selectActiveNotebook);
  const activePage = useInkNotebookStore(selectActiveInkPage);
  const penPresets = useInkNotebookStore((s) => s.penPresets);
  const activePenPreset = useInkNotebookStore(selectActivePenPreset);
  const undoCount = useInkNotebookStore((s) => s.undoStack.length);
  const redoCount = useInkNotebookStore((s) => s.redoStack.length);

  const selectNotebook = useInkNotebookStore((s) => s.selectNotebook);
  const createNotebook = useInkNotebookStore((s) => s.createNotebook);
  const renameNotebook = useInkNotebookStore((s) => s.renameNotebook);
  const deleteNotebook = useInkNotebookStore((s) => s.deleteNotebook);
  const importNotebookSnapshot = useInkNotebookStore((s) => s.importNotebookSnapshot);
  const moveNotebookToFolder = useInkNotebookStore((s) => s.moveNotebookToFolder);
  const createFolder = useInkNotebookStore((s) => s.createFolder);
  const renameFolder = useInkNotebookStore((s) => s.renameFolder);
  const deleteFolder = useInkNotebookStore((s) => s.deleteFolder);
  const updatePaperConfig = useInkNotebookStore((s) => s.updatePaperConfig);
  const selectPage = useInkNotebookStore((s) => s.selectPage);
  const addPage = useInkNotebookStore((s) => s.addPage);
  const insertPageAt = useInkNotebookStore((s) => s.insertPageAt);
  const duplicatePageAt = useInkNotebookStore((s) => s.duplicatePageAt);
  const deletePage = useInkNotebookStore((s) => s.deletePage);
  const reorderPage = useInkNotebookStore((s) => s.reorderPage);
  const clearActivePage = useInkNotebookStore((s) => s.clearActivePage);
  const commitPageMutation = useInkNotebookStore((s) => s.commitPageMutation);
  const updateActivePageLive = useInkNotebookStore((s) => s.updateActivePageLive);
  const commitPageSnapshotToUndo = useInkNotebookStore((s) => s.commitPageSnapshotToUndo);
  const addStroke = useInkNotebookStore((s) => s.addStroke);
  const addShape = useInkNotebookStore((s) => s.addShape);
  const addSolid3D = useInkNotebookStore((s) => s.addSolid3D);
  const updateSolid3D = useInkNotebookStore((s) => s.updateSolid3D);
  const addGraph = useInkNotebookStore((s) => s.addGraph);
  const updateGraph = useInkNotebookStore((s) => s.updateGraph);
  const addVariationTable = useInkNotebookStore((s) => s.addVariationTable);
  const updateVariationTable = useInkNotebookStore((s) => s.updateVariationTable);
  const addIntegralVisual = useInkNotebookStore((s) => s.addIntegralVisual);
  const updateIntegralVisual = useInkNotebookStore((s) => s.updateIntegralVisual);
  const addPagesWithPdfBackgrounds = useInkNotebookStore((s) => s.addPagesWithPdfBackgrounds);
  const addText = useInkNotebookStore((s) => s.addText);
  const updateText = useInkNotebookStore((s) => s.updateText);
  const deleteText = useInkNotebookStore((s) => s.deleteText);
  const addImage = useInkNotebookStore((s) => s.addImage);
  const undo = useInkNotebookStore((s) => s.undo);
  const redo = useInkNotebookStore((s) => s.redo);
  const selectPenPreset = useInkNotebookStore((s) => s.selectPenPreset);
  const updateActivePenPreset = useInkNotebookStore((s) => s.updateActivePenPreset);

  const [activeTool, setActiveTool] = useState<InkActiveTool>('pen');
  const [inkMode, setInkMode] = useState<InkRecognitionMode>('ink');
  const [activeShape, setActiveShape] = useState<ShapeToolKind>('line');
  const [eraserMode, setEraserMode] = useState<EraserMode>('stroke');
  const [eraserSize, setEraserSize] = useState<number>(16);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('lasso');
  const [openPopover, setOpenPopover] = useState<OpenPopoverKey>(null);
  const [editingSolidId, setEditingSolidId] = useState<string | null>(null);
  const [editingGraphId, setEditingGraphId] = useState<string | null>(null);
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [editingIntegralId, setEditingIntegralId] = useState<string | null>(null);
  const [liveIntegralId, setLiveIntegralId] = useState<string | null>(null);
  const [liveSolid3DId, setLiveSolid3DId] = useState<string | null>(null);
  const [liveGraphId, setLiveGraphId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingShapeId, setEditingShapeId] = useState<string | null>(null);
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null);
  const [isFileDragOver, setIsFileDragOver] = useState<boolean>(false);
  const [shapeContinuousDraw, setShapeContinuousDraw] = useState<boolean>(true);
  const [shapeStyleDraft, setShapeStyleDraft] = useState<ShapeStudioStyleDraft>({
    color: '#1D4ED8',
    width: 2.1,
    borderStyle: 'solid',
    fillOpacity: 0,
  });
  const [shapeMeasureHud, setShapeMeasureHud] = useState<{
    readonly x: number;
    readonly y: number;
    readonly label: string;
  } | null>(null);
  const [pageOverviewOpen, setPageOverviewOpen] = useState<boolean>(false);
  const [rulerMeasurePx, setRulerMeasurePx] = useState<number | null>(null);
  const [protractorArcDeg, setProtractorArcDeg] = useState<number | null>(null);
  const [clipboardToast, setClipboardToast] = useState<string | null>(null);
  const clipboardToastTimerRef = useRef<number | null>(null);
  const snapGuidesRef = useRef<readonly SnapGuideLine[]>([]);
  const [curtain, setCurtain] = useState<TeachingCurtainState | null>(null);
  const [pdfExportModalOpen, setPdfExportModalOpen] = useState<boolean>(false);
  const [pdfExportProgress, setPdfExportProgress] = useState<{
    readonly current: number;
    readonly total: number;
  } | null>(null);
  const [shortcutGuideOpen, setShortcutGuideOpen] = useState<boolean>(false);
  const [hasInternalClipboard, setHasInternalClipboard] = useState<boolean>(false);
  const inkClipboardRef = useRef<{
    readonly payload: InkClipboardPayload;
    readonly sourcePageId: string;
    pasteCount: number;
  } | null>(null);
  const luinkUploadRef = useRef<HTMLInputElement>(null);
  const [laserColorPreset, setLaserColorPreset] = useState<LaserColorPresetId>('default');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Ngăn kéo nổi ≡ mặc định ĐÓNG để tờ giấy chiếm 100% bề rộng
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // Chế độ bảng tối thông minh (chỉ đổi hiển thị lúc render, không đổi màu lưu trong store)
  const [smartDarkBoard, setSmartDarkBoard] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SMART_DARK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const toggleSmartDarkBoard = useCallback(() => {
    setSmartDarkBoard((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SMART_DARK_STORAGE_KEY, String(next));
      } catch {
        // Bỏ qua lỗi lưu trữ
      }
      return next;
    });
  }, []);

  // Hộp thoại nhập PDF thuần client + bộ đệm ImageBitmap LRU cho nền PDF (±2 trang)
  const [pdfImportModalOpen, setPdfImportModalOpen] = useState(false);
  const [droppedPdfFile, setDroppedPdfFile] = useState<File | null>(null);
  const pdfAssetCacheRef = useRef<Map<string, ImageBitmap | HTMLImageElement>>(new Map());
  const [pdfAssetTick, setPdfAssetTick] = useState(0);
  const spaceCutPreviewRef = useRef<SpaceCutPreviewState | null>(null);
  const spaceCutInitialPageRef = useRef<InkPage | null>(null);
  const spaceCutBasePageRef = useRef<InkPage | null>(null);
  const spaceCutRafRef = useRef<number | null>(null);

  // Trạng thái Chế độ Dựng Hình Động GeoGebra trực tiếp trên trang Bảng viết
  const [geoTool, setGeoTool] = useState<GeoToolKind>('segment');
  const [geoLineStyle, setGeoLineStyle] = useState<'solid' | 'dashed'>('solid');
  const [geoColor, setGeoColor] = useState<string>('#1D4ED8');
  const [geoPendingPts, setGeoPendingPts] = useState<readonly string[]>([]);
  const [geoPendingCurveId, setGeoPendingCurveId] = useState<string | null>(null);
  const [geoHoveredHit, setGeoHoveredHit] = useState<GeoSceneHit | null>(null);
  const [geoCursor, setGeoCursor] = useState<{ readonly x: number; readonly y: number } | null>(
    null,
  );
  const [geoSelectedId, setGeoSelectedId] = useState<string | null>(null);
  const geoDragStateRef = useRef<
    | null
    | { readonly mode: 'single-point'; readonly id: string }
    | { readonly mode: 'rigid-group'; readonly targetId: string; lastX: number; lastY: number }
    | { readonly mode: 'erase' }
  >(null);
  const geoPressStartRef = useRef<{
    readonly ptId: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);

  const pagesPillAnchorRef = useRef<HTMLDivElement>(null);
  const zoomAnchorRef = useRef<HTMLDivElement>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const pageWrapperRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const [visiblePageIndex, setVisiblePageIndex] = useState<number>(activeNotebook.activePageIndex);

  const [resizingBox, setResizingBox] = useState<{
    readonly id: string;
    readonly kind: 'solid3d' | 'graph' | 'variation' | 'integral' | 'image' | 'shape';
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } | null>(null);

  // Khung biến đổi tạm thời (kéo dời / thu phóng 4 góc) cho vùng khoanh Lasso -> chốt 1 mốc Undo
  const [lassoTransformBox, setLassoTransformBox] = useState<SelectionBoundingBox | null>(null);

  const [zoom, setZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1280 ? 1.05 : 0.95,
  );
  const [zoomInputDraft, setZoomInputDraft] = useState<string | null>(null);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [snapshotCopied, setSnapshotCopied] = useState(false);

  const [ruler, setRuler] = useState<RulerState>({
    visible: false,
    x: 420,
    y: 340,
    angleDeg: 0,
    length: 440,
  });

  // Trạng thái thao tác vẽ trực tiếp trên canvas (Dual-Layer: nét đang vẽ & Lasso nằm ở ref + Active Canvas)
  const [previewShape, setPreviewShape] = useState<InkShapeItem | null>(null);
  const [selectionRect, setSelectionRect] = useState<{
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  } | null>(null);
  const lassoPointsRef = useRef<InkPoint[]>([]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [spacerLineY, setSpacerLineY] = useState<number | null>(null);
  const [erasingHiddenIds, setErasingHiddenIds] = useState<ReadonlySet<string>>(() => new Set());
  const [settledZoom, setSettledZoom] = useState<number>(zoom);

  // Hộp nhập chữ / công thức KaTeX nổi trên trang
  const [pendingTextBox, setPendingTextBox] = useState<{
    readonly x: number;
    readonly y: number;
    readonly text: string;
    readonly isMath: boolean;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeCanvasRef = useRef<HTMLCanvasElement>(null);
  const activeCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const activeLayerRafRef = useRef<number | null>(null);
  const activeStrokeRef = useRef<InkStroke | null>(null);
  const penHoverCursorRef = useRef<PenHoverCursorState | null>(null);
  const strokeFilterStateRef = useRef<AdaptiveStrokeFilterState>(createAdaptiveStrokeFilterState());
  const drawHoldTimerRef = useRef<number | null>(null);
  const drawHoldAnchorRef = useRef<{ x: number; y: number } | null>(null);
  const isPenLockedRef = useRef<boolean>(false);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pendingEraseIdsRef = useRef<Set<string>>(new Set());
  const partialEraseInitialPageRef = useRef<InkPage | null>(null);
  const partialEraseChangedRef = useRef<boolean>(false);
  const dragSelectedInitialPageRef = useRef<InkPage | null>(null);
  const dragSelectedChangedRef = useRef<boolean>(false);
  const paperBoxRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<number>(zoom);
  const pendingZoomAnchorRef = useRef<{
    readonly oldZoom: number;
    readonly newZoom: number;
    readonly clientX: number;
    readonly clientY: number;
    readonly pageRectLeft: number;
    readonly pageRectTop: number;
    readonly extraPanX?: number;
    readonly extraPanY?: number;
  } | null>(null);
  const laserCanvasRef = useRef<HTMLCanvasElement>(null);
  const laserTrailsRef = useRef<LaserTrail[]>([]);
  const laserPointerHeadRef = useRef<LaserCursorPosition | null>(null);
  const isLaserPointerActiveRef = useRef<boolean>(false);
  const laserRafRef = useRef<number | null>(null);
  const laserColorPresetRef = useRef<LaserColorPresetId>('default');
  const paperBgColorRef = useRef<string>(activeNotebook.paper.backgroundColor);
  const pageHostRef = useRef<HTMLDivElement>(null);
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imageCacheTick, setImageCacheTick] = useState(0);

  const interactionRef = useRef<{
    mode:
      | 'none'
      | 'pan-viewport'
      | 'pinch-zoom'
      | 'draw-stroke'
      | 'draw-shape'
      | 'laser'
      | 'erase'
      | 'select-rect'
      | 'select-lasso'
      | 'drag-selected'
      | 'spacer'
      | 'space-cut'
      | 'drag-ruler';
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTimeMs: number;
    panStartClientX?: number;
    panStartClientY?: number;
    panStartScrollLeft?: number;
    panStartScrollTop?: number;
    tempPenEraser?: boolean;
    drawHoldSnapped?: boolean;
    pointerType?: InkPointerType;
    strokeDraft: InkStroke | null;
    shapeDraft: InkShapeItem | null;
    lassoDraft: InkPoint[];
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTimeMs: 0,
    strokeDraft: null,
    shapeDraft: null,
    lassoDraft: [],
  });

  const baseDims = PAGE_DIMENSIONS[activeNotebook.paper.orientation];
  const dims = useMemo(
    () => ({
      width: getEffectivePageWidth(activePage, activeNotebook.paper.orientation),
      height: getEffectivePageHeight(activePage, activeNotebook.paper.orientation),
    }),
    [activeNotebook.paper.orientation, activePage],
  );

  // Tải lười ImageBitmap từ IndexedDB (`inkAssetDb`) cho các trang nằm trong vùng nhìn + vùng đệm ±2 trang
  useEffect(() => {
    let cancelled = false;
    const pages = activeNotebook.pages;
    const minIdx = Math.max(0, visiblePageIndex - 2);
    const maxIdx = Math.min(pages.length - 1, visiblePageIndex + 2);

    for (let i = minIdx; i <= maxIdx; i += 1) {
      const assetId = pages[i]?.pdfBackground?.assetId;
      if (!assetId || pdfAssetCacheRef.current.has(assetId)) continue;
      void loadRenderableAsset(assetId).then((entry) => {
        if (cancelled || !entry) return;
        pdfAssetCacheRef.current.set(assetId, entry.source);
        setPdfAssetTick((t) => t + 1);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeNotebook.pages, visiblePageIndex]);

  // Hỗ trợ dán ảnh trực tiếp từ Clipboard (`Ctrl+V`) lưu qua IndexedDB vào trung tâm vùng nhìn hiện tại
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const items = Array.from(e.clipboardData?.items ?? []);
      const imgItem = items.find((it) => it.type.startsWith('image/'));
      if (!imgItem) return;
      const blob = imgItem.getAsFile();
      if (!blob) return;
      e.preventDefault();
      inkClipboardRef.current = null;
      setHasInternalClipboard(false);
      void importImageBlobToCanvasItem(blob).then((imported) => {
        if (!imported) return;
        const vp = scrollViewportRef.current;
        const pageRect = paperBoxRef.current?.getBoundingClientRect();
        let centerX = Math.round((dims.width - imported.width) / 2);
        let centerY = 140;
        if (vp && pageRect) {
          const vpRect = vp.getBoundingClientRect();
          const visMidX = (vpRect.left + vpRect.right) / 2;
          const visMidY = (vpRect.top + vpRect.bottom) / 2;
          centerX = Math.round(
            Math.max(
              16,
              Math.min(
                dims.width - imported.width - 16,
                (visMidX - pageRect.left) / Math.max(0.2, zoomRef.current) - imported.width / 2,
              ),
            ),
          );
          centerY = Math.round(
            Math.max(
              16,
              Math.min(
                dims.height - imported.height - 16,
                (visMidY - pageRect.top) / Math.max(0.2, zoomRef.current) - imported.height / 2,
              ),
            ),
          );
        }
        const id = makeLocalId('img');
        addImage({
          id,
          x: centerX,
          y: centerY,
          width: imported.width,
          height: imported.height,
          dataUrl: imported.dataUrl,
        });
        setActiveTool('select');
        setSelectedIds(new Set([id]));
      });
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addImage, dims.height, dims.width]);

  // Nạp ảnh đính kèm & nền phiếu bài tập (hỗ trợ cả DataURL và idb:// từ IndexedDB) vào bộ nhớ đệm Canvas
  useEffect(() => {
    let cancelled = false;

    const loadIntoCache = (id: string, rawUrl: string) => {
      if (imageCacheRef.current.has(id)) return;
      void resolveMediaDataUrl(rawUrl).then((resolved) => {
        if (cancelled || !resolved || imageCacheRef.current.has(id)) return;
        const img = new Image();
        img.onload = () => {
          if (!cancelled) setImageCacheTick((t) => t + 1);
        };
        img.src = resolved;
        imageCacheRef.current.set(id, img);
      });
    };

    for (const im of activePage.images) {
      loadIntoCache(im.id, im.dataUrl);
    }
    const bg = activePage.worksheetBackground;
    if (bg) {
      loadIntoCache(bg.id, bg.dataUrl);
    }

    return () => {
      cancelled = true;
    };
  }, [activePage.images, activePage.worksheetBackground]);

  useEffect(() => {
    laserColorPresetRef.current = laserColorPreset;
  }, [laserColorPreset]);

  useEffect(() => {
    paperBgColorRef.current = activeNotebook.paper.backgroundColor;
  }, [activeNotebook.paper.backgroundColor]);

  const stopLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) {
      window.cancelAnimationFrame(laserRafRef.current);
      laserRafRef.current = null;
    }
  }, []);

  const clearLaserOverlay = useCallback(() => {
    laserTrailsRef.current = [];
    laserPointerHeadRef.current = null;
    isLaserPointerActiveRef.current = false;
    stopLaserLoop();
    const canvas = laserCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [stopLaserLoop]);

  // Vòng kết xuất tia Laser tự tan 60fps (1200ms, 0% CPU lúc nhàn rỗi, không lưu vào vở / Undo / xuất file)
  const ensureLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;

    const tick = () => {
      const canvas = laserCanvasRef.current;
      if (!canvas) {
        laserRafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        laserRafRef.current = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetW = Math.round(dims.width * dpr);
      const targetH = Math.round(dims.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDarkUi =
        typeof document !== 'undefined' &&
        (document.documentElement.classList.contains('dark') ||
          document.documentElement.getAttribute('data-theme') === 'dark');
      const isDarkSurface = isDarkUi || isDarkHexColor(paperBgColorRef.current);

      const { aliveTrails, shouldContinue } = renderLaserOverlay(ctx, {
        width: dims.width,
        height: dims.height,
        trails: laserTrailsRef.current,
        pointerHead: laserPointerHeadRef.current,
        isPointerActive: isLaserPointerActiveRef.current,
        isDark: isDarkSurface,
        activeColorPreset: laserColorPresetRef.current,
        now: performance.now(),
        ttlMs: LASER_POINT_TTL_MS,
      });

      laserTrailsRef.current = aliveTrails;
      if (shouldContinue) {
        laserRafRef.current = window.requestAnimationFrame(tick);
      } else {
        stopLaserLoop();
      }
    };

    laserRafRef.current = window.requestAnimationFrame(tick);
  }, [dims.height, dims.width, stopLaserLoop]);

  const clearDrawHoldTimer = useCallback(() => {
    if (drawHoldTimerRef.current !== null) {
      window.clearTimeout(drawHoldTimerRef.current);
      drawHoldTimerRef.current = null;
    }
    drawHoldAnchorRef.current = null;
  }, []);

  const scheduleActiveLayerRender = useCallback(() => {
    if (activeLayerRafRef.current !== null) return;
    activeLayerRafRef.current = window.requestAnimationFrame(() => {
      activeLayerRafRef.current = null;
      const canvas = activeCanvasRef.current;
      if (!canvas) return;
      let ctx = activeCtxRef.current;
      if (!ctx || ctx.canvas !== canvas) {
        ctx = canvas.getContext('2d', { desynchronized: true }) ?? canvas.getContext('2d');
        activeCtxRef.current = ctx;
      }
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetW = Math.round(dims.width * dpr);
      const targetH = Math.round(dims.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      renderActiveStrokeLayer(ctx, {
        width: dims.width,
        height: dims.height,
        activeStroke: activeStrokeRef.current,
        penHoverCursor: penHoverCursorRef.current,
        lassoPoints: lassoPointsRef.current,
        spaceCutPreview: spaceCutPreviewRef.current,
        snapGuides: snapGuidesRef.current,
        isDarkSurface: smartDarkBoard || isDarkHexColor(paperBgColorRef.current),
        smartDarkBoard,
      });
    });
  }, [dims.height, dims.width, smartDarkBoard]);

  useEffect(() => {
    clearLaserOverlay();
    clearDrawHoldTimer();
    activeStrokeRef.current = null;
    penHoverCursorRef.current = null;
    scheduleActiveLayerRender();
  }, [
    activeNotebook.id,
    activePage.id,
    clearDrawHoldTimer,
    clearLaserOverlay,
    scheduleActiveLayerRender,
  ]);

  useEffect(() => {
    return () => {
      stopLaserLoop();
      clearDrawHoldTimer();
      if (activeLayerRafRef.current !== null) {
        window.cancelAnimationFrame(activeLayerRafRef.current);
        activeLayerRafRef.current = null;
      }
    };
  }, [clearDrawHoldTimer, stopLaserLoop]);

  // Debounce 120ms sau khi ngừng zoom để vẽ lại vector lớp tĩnh sắc nét, không răng cưa
  useEffect(() => {
    zoomRef.current = zoom;
    const timer = window.setTimeout(() => {
      setSettledZoom(zoom);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [zoom]);

  // Neo đúng tọa độ thế giới (world point) dưới vị trí con trỏ khi phóng to / thu nhỏ
  useLayoutEffect(() => {
    const anchor = pendingZoomAnchorRef.current;
    if (!anchor) return;
    pendingZoomAnchorRef.current = null;
    const vp = scrollViewportRef.current;
    const pageBox = paperBoxRef.current;
    if (!vp || !pageBox) return;

    const vpRect = vp.getBoundingClientRect();
    const newPageRect = pageBox.getBoundingClientRect();
    const nextPageContentLeft = newPageRect.left - vpRect.left + vp.scrollLeft;
    const nextPageContentTop = newPageRect.top - vpRect.top + vp.scrollTop;

    const { scrollLeft, scrollTop } = computeAnchoredScrollPosition({
      oldZoom: anchor.oldZoom,
      newZoom: anchor.newZoom,
      clientX: anchor.clientX,
      clientY: anchor.clientY,
      viewportLeft: vpRect.left,
      viewportTop: vpRect.top,
      pageRectLeft: anchor.pageRectLeft,
      pageRectTop: anchor.pageRectTop,
      nextPageContentLeft,
      nextPageContentTop,
    });

    vp.scrollLeft = Math.max(0, scrollLeft - (anchor.extraPanX ?? 0));
    vp.scrollTop = Math.max(0, scrollTop - (anchor.extraPanY ?? 0));
  }, [zoom]);

  // Lớp Tĩnh (Static Layer): CHỈ vẽ lại khi commit nét, undo/redo, đổi trang, chọn đối tượng hoặc zoom dừng 120ms
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const maxSafeScale = Math.min(4096 / dims.width, 4096 / dims.height);
    const renderScale = Math.min(Math.max(dpr, settledZoom * dpr), 4.0, maxSafeScale);
    const targetW = Math.round(dims.width * renderScale);
    const targetH = Math.round(dims.height * renderScale);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);

    const hiddenIds =
      erasingHiddenIds.size > 0 || liveIntegralId || liveSolid3DId || liveGraphId
        ? new Set([
            ...erasingHiddenIds,
            ...(liveIntegralId ? [liveIntegralId] : []),
            ...(liveSolid3DId ? [liveSolid3DId] : []),
            ...(liveGraphId ? [liveGraphId] : []),
          ])
        : undefined;

    renderInkPageToCanvas(ctx, {
      width: dims.width,
      height: dims.height,
      paper: activeNotebook.paper,
      page: activePage,
      activeStroke: null,
      previewShape,
      imageCache: imageCacheRef.current,
      pdfAssetCache: pdfAssetCacheRef.current,
      selectionRect,
      selectedIds,
      spacerLineY,
      skipScreenMathTexts: true,
      dpr: renderScale,
      smartDarkBoard,
      hiddenEraseIds: hiddenIds,
      geoOverlay:
        activeTool === 'geo' || activeTool === 'select'
          ? {
              hoveredHit: geoHoveredHit,
              selectedGeoId: geoSelectedId,
              pendingPointIds: activeTool === 'geo' ? geoPendingPts : [],
              cursor: activeTool === 'geo' ? geoCursor : null,
              activeGeoTool: activeTool === 'geo' ? geoTool : 'move',
              activeColor: geoColor,
              activeLineStyle: geoLineStyle,
            }
          : undefined,
    });
  }, [
    activeNotebook.paper,
    activePage,
    activeTool,
    dims.height,
    dims.width,
    erasingHiddenIds,
    geoColor,
    geoCursor,
    geoHoveredHit,
    geoLineStyle,
    geoPendingPts,
    geoSelectedId,
    geoTool,
    imageCacheTick,
    liveGraphId,
    liveIntegralId,
    liveSolid3DId,
    pdfAssetTick,
    previewShape,
    selectedIds,
    selectionRect,
    settledZoom,
    smartDarkBoard,
    spacerLineY,
  ]);

  const clampZoom = useCallback((nextZoom: number): number => {
    return clampZoomValue(Number(nextZoom.toFixed(4)));
  }, []);

  const fitZoomToWidth = useCallback(() => {
    const vp = scrollViewportRef.current;
    if (!vp || vp.clientWidth <= 100) {
      setZoom(1.05);
      return;
    }
    const ideal = (vp.clientWidth - 72) / dims.width;
    setZoom(clampZoom(ideal));
  }, [clampZoom, dims.width]);

  const fitZoomToPage = useCallback(() => {
    const vp = scrollViewportRef.current;
    if (!vp || vp.clientWidth <= 100 || vp.clientHeight <= 100) {
      setZoom(0.85);
      return;
    }
    const ideal = Math.min(
      (vp.clientWidth - 64) / dims.width,
      (vp.clientHeight - 56) / dims.height,
    );
    setZoom(clampZoom(ideal));
  }, [clampZoom, dims.height, dims.width]);

  // Hỗ trợ chụm 2 ngón Windows Precision Touchpad (hàm mũ mượt) & Ctrl/Meta + Lăn chuột neo đúng tâm con trỏ
  useEffect(() => {
    const vp = scrollViewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const oldZoom = zoomRef.current;
      const nextZoom = computeWheelZoom(oldZoom, {
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        ctrlKey: e.ctrlKey,
        pageHeight: vp.clientHeight,
      });
      if (Math.abs(nextZoom - oldZoom) < 1e-4) return;
      const pageRect = paperBoxRef.current?.getBoundingClientRect();
      if (pageRect) {
        pendingZoomAnchorRef.current = {
          oldZoom,
          newZoom: nextZoom,
          clientX: e.clientX,
          clientY: e.clientY,
          pageRectLeft: pageRect.left,
          pageRectTop: pageRect.top,
        };
      }
      setZoom(nextZoom);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  // Phím tắt chuyên nghiệp Ctrl+Z / Ctrl+Y / Delete / Space kéo trang / Ctrl +/- / 0
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' && !e.repeat && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 0.1));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - 0.1));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        setZoom(1);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsDrawerOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedIds.size > 0) {
        const clip = extractClipboardFromSelection(activePage, selectedIds);
        if (clip) {
          e.preventDefault();
          inkClipboardRef.current = { payload: clip, sourcePageId: activePage.id, pasteCount: 0 };
          setHasInternalClipboard(true);
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x' && selectedIds.size > 0) {
        const clip = extractClipboardFromSelection(activePage, selectedIds);
        if (clip) {
          e.preventDefault();
          inkClipboardRef.current = { payload: clip, sourcePageId: activePage.id, pasteCount: 0 };
          setHasInternalClipboard(true);
          commitPageMutation((page) => deleteUnifiedSelectionOnPage(page, selectedIds));
          setSelectedIds(new Set());
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && inkClipboardRef.current) {
        const entry = inkClipboardRef.current;
        entry.pasteCount += 1;
        const samePage = entry.sourcePageId === activePage.id;
        const step = samePage ? entry.pasteCount * 24 : (entry.pasteCount - 1) * 20;
        let nextSel = new Set<string>();
        commitPageMutation((page) => {
          const { nextPage, pastedIds } = pasteClipboardOntoPage(page, entry.payload, {
            offset: { x: step, y: step },
          });
          nextSel = new Set(pastedIds);
          return nextPage;
        });
        setActiveTool('select');
        setSelectedIds(nextSel);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedIds.size > 0) {
        const dup = duplicateUnifiedSelectionOnPage(activePage, selectedIds, { x: 24, y: 24 });
        if (dup) {
          e.preventDefault();
          commitPageMutation(() => dup.nextPage);
          setSelectedIds(new Set(dup.duplicatedIds));
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === ']' || e.key === '[') && selectedIds.size === 1) {
        const onlyId = Array.from(selectedIds)[0];
        if (onlyId) {
          e.preventDefault();
          const action: VisualZOrderAction = e.key === ']' ? 'front' : 'back';
          commitPageMutation((page) => reorderVisualObjectZOrder(page, onlyId, action));
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        redo();
      } else if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.key === '1' || e.key.toLowerCase() === 'p')
      ) {
        e.preventDefault();
        setOpenPopover(null);
        selectPenPreset('pen-black');
        setActiveTool('pen');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '2') {
        e.preventDefault();
        setOpenPopover(null);
        selectPenPreset('hl-amber');
        setActiveTool('pen');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '3') {
        e.preventDefault();
        setOpenPopover(null);
        selectPenPreset('pen-dashed');
        setActiveTool('pen');
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setOpenPopover(null);
        if (activeTool === 'eraser') {
          setEraserMode((prev) => (prev === 'stroke' ? 'segment-md' : 'stroke'));
        } else {
          setActiveTool('eraser');
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setOpenPopover(null);
        setActiveTool((prev) => (prev === 'pan' ? 'pen' : 'pan'));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setOpenPopover(null);
        setActiveTool((prev) => (prev === 'text' ? 'pen' : 'text'));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '[' || e.key === ']')) {
        e.preventDefault();
        const dir = e.key === ']' ? 1 : -1;
        if (activeTool === 'eraser') {
          setEraserSize((prev) => Math.max(6, Math.min(48, prev + dir * 4)));
        } else {
          const step = activePenPreset.penKind === 'highlighter' ? 2 : 0.5;
          const nextWidth = Number(
            Math.max(1, Math.min(24, activePenPreset.width + dir * step)).toFixed(1),
          );
          updateActivePenPreset({ width: nextWidth });
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setOpenPopover(null);
        setActiveTool((prev) => (prev === 'space-cut' ? 'pen' : 'space-cut'));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setActiveTool('select');
        setOpenPopover(null);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setOpenPopover(null);
        setActiveTool((prev) => (prev === 'laser' ? 'pen' : 'laser'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setEditingTextId(null);
        setOpenPopover((prev) => (prev === 'formula' ? null : 'formula'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setOpenPopover(null);
        setGeoPendingPts([]);
        setGeoPendingCurveId(null);
        setActiveTool((prev) => (prev === 'geo' ? 'pen' : 'geo'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setEditingGraphId(null);
        setOpenPopover((prev) => (prev === 'graph' ? null : 'graph'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === '3') {
        e.preventDefault();
        setEditingSolidId(null);
        setOpenPopover((prev) => (prev === 'solid3d' ? null : 'solid3d'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setEditingTableId(null);
        setOpenPopover((prev) => (prev === 'variation' ? null : 'variation'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setEditingIntegralId(null);
        setOpenPopover((prev) => (prev === 'integral' ? null : 'integral'));
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setCurtain((prev) =>
          prev === null
            ? {
                mode: 'vertical',
                y: Math.round(dims.height * 0.34),
                x: Math.round(dims.width * 0.56),
                spotlight: {
                  x: Math.round(dims.width * 0.16),
                  y: Math.round(dims.height * 0.18),
                  width: Math.round(dims.width * 0.68),
                  height: 220,
                },
              }
            : null,
        );
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '?') {
        e.preventDefault();
        setShortcutGuideOpen((prev) => !prev);
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setOpenPopover(null);
        imageUploadRef.current?.click();
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setEditingShapeId(null);
        setOpenPopover((prev) => (prev === 'shapes' ? null : 'shapes'));
      } else if (
        e.key === 'Escape' &&
        (activeTool === 'laser' ||
          activeTool === 'pan' ||
          activeTool === 'text' ||
          activeTool === 'space-cut')
      ) {
        setActiveTool('pen');
      } else if (e.key === 'Escape' && activeTool === 'geo') {
        if (geoPendingPts.length > 0 || geoPendingCurveId) {
          setGeoPendingPts([]);
          setGeoPendingCurveId(null);
        } else if (geoTool !== 'move') {
          setGeoTool('move');
        } else {
          setGeoSelectedId(null);
        }
      } else if (e.key === 'Escape' && activeTool === 'select') {
        setGeoSelectedId(null);
        setSelectedIds(new Set());
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        activeTool === 'geo' &&
        geoSelectedId
      ) {
        e.preventDefault();
        commitPageMutation((page) => ({
          ...page,
          geoObjects: removeGeoObjectsWithCascade(page.geoObjects, [geoSelectedId]),
        }));
        setGeoSelectedId(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.size > 0) {
        e.preventDefault();
        commitPageMutation((page) => deleteUnifiedSelectionOnPage(page, selectedIds));
        setSelectedIds(new Set());
        setGeoSelectedId(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceHeld(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activePage,
    activePenPreset.penKind,
    activePenPreset.width,
    activeTool,
    clampZoom,
    commitPageMutation,
    dims.height,
    dims.width,
    geoPendingCurveId,
    geoPendingPts.length,
    geoSelectedId,
    geoTool,
    redo,
    selectPenPreset,
    selectedIds,
    undo,
    updateActivePenPreset,
  ]);

  const toCanvasPoint = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>): InkPoint => {
      const host = paperBoxRef.current ?? canvasRef.current;
      if (!host) return { x: 0, y: 0, pressure: e.pressure || 0.5, timestamp: performance.now() };
      const rect = host.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * dims.width;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * dims.height;
      return {
        x,
        y,
        pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
        timestamp: e.timeStamp > 0 ? e.timeStamp : performance.now(),
      };
    },
    [dims.height, dims.width],
  );

  const findHitObjectId = useCallback(
    (pt: InkPoint): string | null => hitTestPageObjects(activePage, pt)?.id ?? null,
    [activePage],
  );

  const openInPlaceEditorForId = useCallback(
    (id: string): boolean => {
      const kind = getEditableObjectKind(activePage, id);
      if (!kind) return false;
      setSelectedIds(new Set([id]));
      if (kind === 'formula') {
        setEditingTextId(id);
        setOpenPopover('formula');
      } else if (kind === 'integral') {
        setEditingIntegralId(id);
        setOpenPopover('integral');
      } else if (kind === 'graph') {
        setEditingGraphId(id);
        setOpenPopover('graph');
      } else if (kind === 'variation') {
        setEditingTableId(id);
        setOpenPopover('variation');
      } else if (kind === 'solid3d') {
        setEditingSolidId(id);
        setOpenPopover('solid3d');
      } else if (kind === 'shapes') {
        setEditingShapeId(id);
        setOpenPopover('shapes');
      }
      return true;
    },
    [activePage],
  );

  // Gom tất cả đối tượng bị quẹt qua trong 1 cú Stroke Eraser (dùng AABB + đoạn-đoạn) -> chốt 1 mốc Undo khi nhả bút
  const sweepStrokeErase = useCallback(
    (segA: InkPoint, segB: InkPoint) => {
      const r = eraserSize;
      const pending = pendingEraseIdsRef.current;
      const prevSize = pending.size;

      const hitStrokeIds = findStrokesHitByEraserSegment(activePage.strokes, segA, segB, r);
      for (const id of hitStrokeIds) pending.add(id);

      const samplePts = [segB];
      if (Math.hypot(segB.x - segA.x, segB.y - segA.y) > r * 1.2) {
        samplePts.push({ x: (segA.x + segB.x) / 2, y: (segA.y + segB.y) / 2 });
      }

      const origGeo = activePage.geoObjects ?? [];
      const gScene = origGeo.length > 0 ? evaluateGeoScene(origGeo) : null;

      for (const pt of samplePts) {
        if (gScene) {
          const gHit = hitTestGeoScene(gScene, pt.x, pt.y, {
            includePolygons: true,
            pointRadius: Math.max(16, r + 4),
            curveRadius: Math.max(13, r + 2),
          });
          if (
            gHit &&
            (gHit.kind === 'point' ||
              gHit.kind === 'line' ||
              gHit.kind === 'conic' ||
              gHit.kind === 'polygon')
          ) {
            pending.add(gHit.id);
          }
        }
        for (const sh of activePage.shapes) {
          if (!pending.has(sh.id) && doesShapeHitPoint(sh, pt.x, pt.y, r)) pending.add(sh.id);
        }
        for (const s of activePage.solids3d) {
          if (
            !pending.has(s.id) &&
            pt.x >= s.x &&
            pt.x <= s.x + s.width &&
            pt.y >= s.y &&
            pt.y <= s.y + s.height
          ) {
            pending.add(s.id);
          }
        }
        for (const g of activePage.graphs) {
          if (
            !pending.has(g.id) &&
            pt.x >= g.x &&
            pt.x <= g.x + g.width &&
            pt.y >= g.y &&
            pt.y <= g.y + g.height
          ) {
            pending.add(g.id);
          }
        }
        for (const t of activePage.variationTables ?? []) {
          if (
            !pending.has(t.id) &&
            pt.x >= t.x &&
            pt.x <= t.x + t.width &&
            pt.y >= t.y &&
            pt.y <= t.y + t.height
          ) {
            pending.add(t.id);
          }
        }
        for (const iv of activePage.integralVisuals ?? []) {
          if (
            !pending.has(iv.id) &&
            pt.x >= iv.x &&
            pt.x <= iv.x + iv.width &&
            pt.y >= iv.y &&
            pt.y <= iv.y + iv.height
          ) {
            pending.add(iv.id);
          }
        }
        for (const t of activePage.texts) {
          if (
            !pending.has(t.id) &&
            pt.x >= t.x - 10 &&
            pt.x <= t.x + 180 &&
            pt.y >= t.y - 24 &&
            pt.y <= t.y + 24
          ) {
            pending.add(t.id);
          }
        }
      }

      if (pending.size !== prevSize) {
        setErasingHiddenIds(new Set(pending));
      }
    },
    [activePage, eraserSize],
  );

  const commitPendingStrokeErase = useCallback(() => {
    const pending = pendingEraseIdsRef.current;
    if (pending.size === 0) return;
    const idsToRemove = new Set(pending);
    pendingEraseIdsRef.current = new Set();
    setErasingHiddenIds(new Set());

    commitPageMutation((page) => deleteUnifiedSelectionOnPage(page, idsToRemove));
  }, [commitPageMutation]);

  const applyEraseAt = useCallback(
    (pt: InkPoint) => {
      const r = eraserSize;
      updateActivePageLive((page) => {
        const origGeo = page.geoObjects ?? [];
        let nextGeo = origGeo;
        if (origGeo.length > 0) {
          const gScene = evaluateGeoScene(origGeo);
          const gHit = hitTestGeoScene(gScene, pt.x, pt.y, {
            includePolygons: true,
            pointRadius: Math.max(16, r + 4),
            curveRadius: Math.max(13, r + 2),
          });
          if (
            gHit &&
            (gHit.kind === 'point' ||
              gHit.kind === 'line' ||
              gHit.kind === 'conic' ||
              gHit.kind === 'polygon')
          ) {
            nextGeo = removeGeoObjectsWithCascade(origGeo, [gHit.id]);
          }
        }

        // Tẩy từng đoạn nét (Segment Eraser): cập nhật trực tiếp mượt 60fps, chốt đúng 1 mốc Undo khi nhả bút
        let changed = nextGeo.length !== origGeo.length;
        const nextStrokes: InkStroke[] = [];
        for (const st of page.strokes) {
          const parts = eraseStrokeSegment(st, pt.x, pt.y, r);
          if (parts.length !== 1 || parts[0] !== st) changed = true;
          nextStrokes.push(...parts);
        }
        if (!changed) return page;
        partialEraseChangedRef.current = true;
        return { ...page, strokes: nextStrokes, geoObjects: nextGeo };
      });
    },
    [eraserSize, updateActivePageLive],
  );

  const commitPendingPartialErase = useCallback(() => {
    const initialSnapshot = partialEraseInitialPageRef.current;
    const didChange = partialEraseChangedRef.current;
    partialEraseInitialPageRef.current = null;
    partialEraseChangedRef.current = false;
    if (initialSnapshot && didChange) {
      commitPageSnapshotToUndo(initialSnapshot);
    }
  }, [commitPageSnapshotToUndo]);

  // ============================================================================
  // ĐỘNG CƠ TƯƠNG TÁC DỰNG HÌNH ĐỘNG KIỂU GEOGEBRA TRỰC TIẾP TRÊN TRANG GIẤY
  // ============================================================================
  const geoObjects = useMemo(() => activePage.geoObjects ?? [], [activePage.geoObjects]);
  const geoScene = useMemo(() => evaluateGeoScene(geoObjects), [geoObjects]);
  const selectedGeoObject = useMemo(
    () => (geoSelectedId ? (geoObjects.find((o) => o.id === geoSelectedId) ?? null) : null),
    [geoObjects, geoSelectedId],
  );
  const selectedCircleRadius = useMemo(() => {
    if (
      selectedGeoObject?.kind === 'geo-conic' &&
      selectedGeoObject.conicMode === 'circle-center-point'
    ) {
      const evaluated = geoScene.conics.get(selectedGeoObject.id);
      return evaluated ? evaluated.rx : null;
    }
    return null;
  }, [geoScene.conics, selectedGeoObject]);

  const geoStepHint = useMemo(() => {
    const pCount = geoPendingPts.length;
    if (geoTool === 'move')
      return 'Kéo điểm động HOẶC nắm kéo nguyên đoạn thẳng AB, đường tròn, đa giác cùng lúc';
    if (geoTool === 'eraser') return 'Chạm hoặc rê qua bất kỳ điểm / đường / hình nào để xóa ngay';
    if (geoTool === 'point-free')
      return 'Chạm bất kỳ đâu trên trang giấy để đặt Điểm tự do (A, B, C...)';
    if (geoTool === 'point-on-object')
      return 'Rê dọc đoạn thẳng hoặc đường tròn (tự hiển thị tỉ số k) rồi bấm để gắn điểm trượt';
    if (geoTool === 'midpoint')
      return pCount === 0
        ? 'Chạm thẳng 1 đoạn thẳng (1 chạm) hoặc chọn lần lượt 2 điểm để dựng Trung điểm'
        : 'Chọn điểm thứ hai để dựng Trung điểm';
    if (geoTool === 'centroid')
      return `Chọn đủ 3 điểm bất kỳ để dựng Trọng tâm G (đã chọn ${pCount}/3)`;
    if (geoTool === 'intersect')
      return geoPendingCurveId
        ? 'Chọn đường / đường tròn thứ hai để lấy Giao điểm'
        : 'Chạm trực tiếp vào chỗ giao nhau của 2 đường / đường tròn (hoặc chọn lần lượt 2 đường)';
    if (geoTool === 'segment' || geoTool === 'line' || geoTool === 'ray' || geoTool === 'vector') {
      return pCount === 0
        ? 'Chạm điểm đầu (hoặc nhấn-kéo-thả liền mạch tới điểm cuối)'
        : 'Chạm điểm thứ hai để hoàn tất đường';
    }
    if (geoTool === 'altitude' || geoTool === 'perpendicular' || geoTool === 'parallel') {
      if (pCount > 0) return 'Bấm vào 1 đoạn thẳng hoặc đường thẳng làm phương chuẩn';
      if (geoPendingCurveId) return 'Bấm vào 1 điểm mà đường đi qua';
      if (geoTool === 'altitude') {
        return 'Chọn 1 điểm và 1 cạnh để hạ Đoạn thẳng vuông góc (Đường cao AH ⊥ cạnh)';
      }
      return geoTool === 'perpendicular'
        ? 'Chọn 1 điểm và 1 đường thẳng để dựng Đường thẳng vuông góc vô hạn ⊥'
        : 'Chọn 1 điểm và 1 đường thẳng để dựng Đường song song';
    }
    if (geoTool === 'perp-bisector')
      return pCount === 0
        ? 'Chạm 1 đoạn thẳng hoặc chọn 2 điểm để dựng Đường trung trực'
        : 'Chọn điểm thứ hai để dựng Đường trung trực';
    if (geoTool === 'angle-bisector')
      return `Chọn 3 điểm A, B, C theo thứ tự với B là đỉnh góc (đã chọn ${pCount}/3)`;
    if (geoTool === 'tangent') {
      if (pCount > 0) return 'Bấm vào đường tròn để dựng các tiếp tuyến đi qua điểm vừa chọn';
      if (geoPendingCurveId) return 'Bấm vào 1 điểm để kẻ tiếp tuyến tới đường tròn';
      return 'Chọn 1 điểm và 1 đường tròn để dựng Tiếp tuyến';
    }
    if (geoTool === 'polygon')
      return pCount < 3
        ? `Chạm lần lượt các đỉnh của đa giác / mặt phẳng (đã chọn ${pCount})`
        : 'Chạm thêm đỉnh hoặc bấm nút Khép kín / chạm đỉnh đầu tiên để tô mặt phẳng';
    if (geoTool === 'circle-center-point')
      return pCount === 0
        ? 'Chọn tâm O (hoặc nhấn-kéo-thả từ tâm O ra điểm trên đường tròn)'
        : 'Chọn 1 điểm đi qua trên đường tròn';
    if (geoTool === 'circle-3pts')
      return `Chọn 3 điểm bất kỳ để dựng đường tròn ngoại tiếp (đã chọn ${pCount}/3)`;
    if (geoTool === 'incircle')
      return `Chọn 3 đỉnh A, B, C để dựng đường tròn nội tiếp tam giác (đã chọn ${pCount}/3)`;
    if (geoTool === 'semicircle')
      return pCount === 0
        ? 'Chọn đầu đường kính thứ nhất A (hoặc kéo tới B) để dựng Nửa đường tròn'
        : 'Chọn đầu đường kính thứ hai B';
    if (geoTool === 'arc')
      return pCount === 0
        ? 'Chọn tâm O của cung tròn'
        : pCount === 1
          ? 'Chọn điểm đầu A trên cung tròn'
          : 'Chọn điểm cuối B xác định góc quét cung tròn';
    if (geoTool === 'parabola')
      return pCount === 0
        ? 'Chọn đỉnh V của Parabol (hoặc kéo tới điểm P đi qua)'
        : 'Chọn 1 điểm P mà Parabol đi qua';
    if (geoTool === 'angle')
      return `Chọn 3 điểm A, B, C (B là đỉnh góc · tự chuyển ô vuông ở 90°) — đã chọn ${pCount}/3`;
    if (geoTool === 'reflect-line')
      return geoPendingCurveId
        ? 'Chọn đường thẳng / đoạn thẳng làm trục đối xứng'
        : 'Chọn đối tượng (điểm / đoạn / đường tròn / đa giác) cần lấy đối xứng trục';
    if (geoTool === 'reflect-point')
      return geoPendingCurveId
        ? 'Chọn điểm làm tâm đối xứng O'
        : 'Chọn đối tượng (điểm / đoạn / đường tròn / đa giác) cần lấy đối xứng tâm';
    if (
      geoTool === 'poly-equilateral' ||
      geoTool === 'poly-square' ||
      geoTool === 'poly-rhombus' ||
      geoTool === 'poly-trapezoid' ||
      geoTool === 'poly-hexagon'
    ) {
      return pCount === 0
        ? 'Chạm điểm gốc đầu tiên (hoặc nhấn-kéo-thả tới điểm thứ hai để tạo mẫu đa giác)'
        : 'Chạm điểm thứ hai để hoàn tất mẫu đa giác';
    }
    if (geoTool === 'ellipse')
      return pCount === 0
        ? 'Chọn tâm O của hình Elip'
        : pCount === 1
          ? 'Chọn đỉnh bán trục lớn A'
          : 'Chọn điểm xác định độ rộng bán trục nhỏ B';
    return 'Chọn công cụ dựng hình trên thanh GeoGebra';
  }, [geoPendingCurveId, geoPendingPts.length, geoTool]);

  const appendGeoObjects = useCallback(
    (items: readonly GeoObject[]) => {
      if (items.length === 0) return;
      commitPageMutation((page) => ({
        ...page,
        geoObjects: [...(page.geoObjects ?? []), ...items],
      }));
    },
    [commitPageMutation],
  );

  const updateGeoObject = useCallback(
    (id: string, patch: Partial<GeoObject>) => {
      commitPageMutation((page) => ({
        ...page,
        geoObjects: (page.geoObjects ?? []).map((obj) =>
          obj.id === id ? ({ ...obj, ...patch } as GeoObject) : obj,
        ),
      }));
    },
    [commitPageMutation],
  );

  const deleteGeoObject = useCallback(
    (id: string) => {
      commitPageMutation((page) => ({
        ...page,
        geoObjects: removeGeoObjectsWithCascade(page.geoObjects, [id]),
      }));
      setGeoSelectedId((prev) => (prev === id ? null : prev));
    },
    [commitPageMutation],
  );

  const closePendingGeoPolygon = useCallback(() => {
    if (geoPendingPts.length < 3) return;
    const curObjects = activePage.geoObjects ?? [];
    const polyId = makeLocalId('gpoly');
    const createdEdges: GeoObject[] = [];
    for (let i = 0; i < geoPendingPts.length; i += 1) {
      const p1Id = geoPendingPts[i]!;
      const p2Id = geoPendingPts[(i + 1) % geoPendingPts.length]!;
      const alreadyHasEdge = curObjects.some(
        (o) =>
          o.kind === 'geo-line' &&
          o.lineMode === 'segment' &&
          ((o.p1Id === p1Id && o.p2Id === p2Id) || (o.p1Id === p2Id && o.p2Id === p1Id)),
      );
      if (!alreadyHasEdge) {
        createdEdges.push({
          id: makeLocalId('gl'),
          kind: 'geo-line',
          lineMode: 'segment',
          p1Id,
          p2Id,
          style: geoLineStyle,
          color: geoColor,
          width: 2.1,
        });
      }
    }
    appendGeoObjects([
      ...createdEdges,
      {
        id: polyId,
        kind: 'geo-polygon',
        pointIds: geoPendingPts,
        color: geoColor,
        fillOpacity: 0.16,
        borderStyle: geoLineStyle,
        width: 2.1,
      },
    ]);
    setGeoPendingPts([]);
    setGeoSelectedId(polyId);
  }, [activePage.geoObjects, appendGeoObjects, geoColor, geoLineStyle, geoPendingPts]);

  const handleGeoPointerDown = (rawPt: InkPoint) => {
    const curObjects = activePage.geoObjects ?? [];
    const curScene = evaluateGeoScene(curObjects);
    const hit = hitTestGeoScene(curScene, rawPt.x, rawPt.y, {
      preferIntersection: geoTool === 'intersect',
      skipPoints: geoTool === 'point-on-object',
      includePolygons: geoTool === 'move' || geoTool === 'eraser',
    });

    // 0. Công cụ Xóa nhanh ngay trong thanh Dựng hình (chạm hoặc kéo qua là xóa)
    if (geoTool === 'eraser') {
      geoDragStateRef.current = { mode: 'erase' };
      if (
        hit &&
        (hit.kind === 'point' ||
          hit.kind === 'line' ||
          hit.kind === 'conic' ||
          hit.kind === 'polygon' ||
          hit.kind === 'angle')
      ) {
        deleteGeoObject(hit.id);
      }
      return;
    }

    // 1. Công cụ Di chuyển & Kéo nguyên đoạn thẳng AB / Đường tròn / Đa giác cùng lúc
    if (geoTool === 'move') {
      if (hit?.kind === 'angle') {
        setGeoSelectedId(hit.id);
        return;
      }
      if (hit?.kind === 'point') {
        setGeoSelectedId(hit.id);
        const ptObj = curObjects.find((o) => o.id === hit.id);
        if (
          ptObj?.kind === 'geo-point' &&
          (ptObj.pointMode === 'free' ||
            ptObj.pointMode === 'on-segment' ||
            ptObj.pointMode === 'on-circle')
        ) {
          geoDragStateRef.current = { mode: 'single-point', id: hit.id };
        } else {
          // Kéo trung điểm M hoặc trọng tâm G sẽ tịnh tiến đồng thời toàn bộ đoạn / tam giác gốc!
          geoDragStateRef.current = {
            mode: 'rigid-group',
            targetId: hit.id,
            lastX: rawPt.x,
            lastY: rawPt.y,
          };
        }
        return;
      }
      if (hit?.kind === 'line' || hit?.kind === 'conic' || hit?.kind === 'polygon') {
        setGeoSelectedId(hit.id);
        geoDragStateRef.current = {
          mode: 'rigid-group',
          targetId: hit.id,
          lastX: rawPt.x,
          lastY: rawPt.y,
        };
        return;
      }
      setGeoSelectedId(null);
      return;
    }

    // Helper: lấy ID điểm đang trúng hoặc tự tạo nhanh 1 điểm tự do mới tại vị trí chạm (giống GeoGebra!)
    const ensurePointAtCursor = (
      extraPendingObjects: GeoObject[],
      preferredLabels?: readonly string[],
    ): string => {
      if (hit?.kind === 'point') return hit.id;
      const allSoFar = [...curObjects, ...extraPendingObjects];
      const ptId = makeLocalId('gp');
      const newPt: GeoObject = {
        id: ptId,
        kind: 'geo-point',
        pointMode: 'free',
        x: Math.round(rawPt.x),
        y: Math.round(rawPt.y),
        label: nextGeoPointLabel(allSoFar, preferredLabels),
        color: geoColor,
      };
      extraPendingObjects.push(newPt);
      return ptId;
    };

    // 2. Đặt điểm tự do (tự bắt dính góc cực θ nếu chấm sát biên đường tròn/elip để giữ nguyên bán kính R!)
    if (geoTool === 'point-free') {
      const label = nextGeoPointLabel(curObjects);
      const id = makeLocalId('gp');
      if (hit?.kind === 'conic') {
        const conic = curScene.conics.get(hit.id);
        if (conic && conic.kind !== 'parabola') {
          appendGeoObjects([
            {
              id,
              kind: 'geo-point',
              pointMode: 'on-circle',
              targetId: hit.id,
              angleRad: hit.angleRad,
              label,
              color: geoColor,
            },
          ]);
          setGeoSelectedId(id);
          return;
        }
      }
      appendGeoObjects([
        {
          id,
          kind: 'geo-point',
          pointMode: 'free',
          x: Math.round(rawPt.x),
          y: Math.round(rawPt.y),
          label,
          color: geoColor,
        },
      ]);
      setGeoSelectedId(id);
      return;
    }

    // 3. Điểm trượt trên cạnh (tỉ số k linh hoạt mọi giá trị) hoặc trên đường tròn
    if (geoTool === 'point-on-object') {
      if (hit?.kind === 'line') {
        const label = nextGeoPointLabel(curObjects, ['M', 'N', 'P', 'Q', 'E', 'F']);
        const id = makeLocalId('gp');
        appendGeoObjects([
          {
            id,
            kind: 'geo-point',
            pointMode: 'on-segment',
            targetId: hit.id,
            t: hit.snappedT,
            label,
            color: geoColor,
          },
        ]);
        setGeoSelectedId(id);
      } else if (hit?.kind === 'conic') {
        const label = nextGeoPointLabel(curObjects, ['M', 'N', 'P', 'Q']);
        const id = makeLocalId('gp');
        appendGeoObjects([
          {
            id,
            kind: 'geo-point',
            pointMode: 'on-circle',
            targetId: hit.id,
            angleRad: hit.angleRad,
            label,
            color: geoColor,
          },
        ]);
        setGeoSelectedId(id);
      }
      return;
    }

    // 4. Trung điểm / Tâm (chạm thẳng 1 đoạn thẳng 1 phát HOẶC chạm 2 điểm)
    if (geoTool === 'midpoint') {
      if (geoPendingPts.length === 0 && hit?.kind === 'line') {
        const lineObj = curObjects.find((o) => o.id === hit.id);
        if (
          lineObj?.kind === 'geo-line' &&
          (lineObj.lineMode === 'segment' ||
            lineObj.lineMode === 'line' ||
            lineObj.lineMode === 'ray' ||
            lineObj.lineMode === 'vector')
        ) {
          const label = nextGeoPointLabel(curObjects, ['M', 'N', 'I', 'K', 'P']);
          appendGeoObjects([
            {
              id: makeLocalId('gp'),
              kind: 'geo-point',
              pointMode: 'midpoint',
              p1Id: lineObj.p1Id,
              p2Id: lineObj.p2Id,
              label,
              color: geoColor,
            },
          ]);
          return;
        }
      }
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.length === 0) {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
      } else if (geoPendingPts[0] !== pid) {
        const label = nextGeoPointLabel([...curObjects, ...created], ['M', 'N', 'I', 'K', 'P']);
        created.push({
          id: makeLocalId('gp'),
          kind: 'geo-point',
          pointMode: 'midpoint',
          p1Id: geoPendingPts[0]!,
          p2Id: pid,
          label,
          color: geoColor,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
      }
      return;
    }

    // 5. Trọng tâm tam giác (3 điểm bất kỳ, tự kẻ trung tuyến nét đứt)
    if (geoTool === 'centroid') {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.includes(pid)) return;
      const nextPending = [...geoPendingPts, pid];
      if (nextPending.length < 3) {
        appendGeoObjects(created);
        setGeoPendingPts(nextPending);
      } else {
        const label = nextGeoPointLabel([...curObjects, ...created], ['G', 'G₁', 'O']);
        created.push({
          id: makeLocalId('gp'),
          kind: 'geo-point',
          pointMode: 'centroid',
          pointIds: nextPending,
          showMedians: true,
          label,
          color: geoColor,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
      }
      return;
    }

    // 6. Giao điểm của 2 đường / đường tròn (1 chạm tự bắt giao điểm hoặc chọn lần lượt 2 đường)
    if (geoTool === 'intersect') {
      if (hit?.kind === 'intersection-snap') {
        const label = nextGeoPointLabel(curObjects, ['I', 'J', 'K', 'E', 'F']);
        appendGeoObjects([
          {
            id: makeLocalId('gp'),
            kind: 'geo-point',
            pointMode: 'intersection',
            obj1Id: hit.obj1Id,
            obj2Id: hit.obj2Id,
            branch: hit.branch,
            label,
            color: geoColor,
          },
        ]);
        setGeoPendingCurveId(null);
        return;
      }
      if (hit?.kind === 'line' || hit?.kind === 'conic') {
        if (!geoPendingCurveId) {
          setGeoPendingCurveId(hit.id);
        } else if (geoPendingCurveId !== hit.id) {
          const label = nextGeoPointLabel(curObjects, ['I', 'J', 'K', 'E', 'F']);
          appendGeoObjects([
            {
              id: makeLocalId('gp'),
              kind: 'geo-point',
              pointMode: 'intersection',
              obj1Id: geoPendingCurveId,
              obj2Id: hit.id,
              branch: 0,
              label,
              color: geoColor,
            },
          ]);
          setGeoPendingCurveId(null);
        }
      }
      return;
    }

    // 7. Đoạn thẳng / Đường thẳng / Tia / Vectơ / Đường trung trực
    if (
      geoTool === 'segment' ||
      geoTool === 'line' ||
      geoTool === 'ray' ||
      geoTool === 'vector' ||
      geoTool === 'perp-bisector'
    ) {
      if (geoTool === 'perp-bisector' && geoPendingPts.length === 0 && hit?.kind === 'line') {
        const lineObj = curObjects.find((o) => o.id === hit.id);
        if (
          lineObj?.kind === 'geo-line' &&
          (lineObj.lineMode === 'segment' ||
            lineObj.lineMode === 'line' ||
            lineObj.lineMode === 'ray' ||
            lineObj.lineMode === 'vector')
        ) {
          appendGeoObjects([
            {
              id: makeLocalId('gl'),
              kind: 'geo-line',
              lineMode: 'perp-bisector',
              p1Id: lineObj.p1Id,
              p2Id: lineObj.p2Id,
              style: geoLineStyle,
              color: geoColor,
              width: 2,
            },
          ]);
          return;
        }
      }

      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.length === 0) {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
        geoPressStartRef.current = { ptId: pid, x: rawPt.x, y: rawPt.y };
      } else if (geoPendingPts[0] !== pid) {
        created.push({
          id: makeLocalId('gl'),
          kind: 'geo-line',
          lineMode: geoTool,
          p1Id: geoPendingPts[0]!,
          p2Id: pid,
          style: geoLineStyle,
          color: geoColor,
          width: 2.2,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
        geoPressStartRef.current = null;
      }
      return;
    }

    // 8. Đoạn vuông góc (Đường cao AH) · Đường thẳng vuông góc vô hạn · Đường song song
    // Vá lỗi điểm H đè A: nếu khoảng cách từ A tới d < 2px thì KHÔNG sinh điểm chân H phụ, neo trực tiếp vào A!
    if (geoTool === 'altitude' || geoTool === 'perpendicular' || geoTool === 'parallel') {
      const needsFootPoint = geoTool === 'altitude' || geoTool === 'perpendicular';
      if (hit?.kind === 'line') {
        if (geoPendingPts.length > 0) {
          const throughPtId = geoPendingPts[0]!;
          const throughPos = curScene.points.get(throughPtId);
          const refLine = curScene.lines.get(hit.id);
          const createFoot =
            needsFootPoint &&
            (!throughPos ||
              !refLine ||
              shouldCreatePerpendicularFootPoint(
                throughPos,
                refLine.p1,
                refLine.p2,
                ON_LINE_TOLERANCE_PX,
              ));
          const newObjs: GeoObject[] = [
            {
              id: makeLocalId('gl'),
              kind: 'geo-line',
              lineMode: geoTool,
              throughPointId: throughPtId,
              refLineId: hit.id,
              style: geoLineStyle,
              color: geoColor,
              width: 2.1,
            },
          ];
          if (createFoot) {
            newObjs.push({
              id: makeLocalId('gp'),
              kind: 'geo-point',
              pointMode: 'projection',
              sourcePointId: throughPtId,
              lineId: hit.id,
              label: nextGeoPointLabel(curObjects, ['H', 'K', 'H₁']),
              color: geoColor,
            });
          }
          appendGeoObjects(newObjs);
          setGeoPendingPts([]);
          setGeoPendingCurveId(null);
        } else {
          setGeoPendingCurveId(hit.id);
        }
        return;
      }

      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingCurveId) {
        const throughPos = curScene.points.get(pid) ?? { x: rawPt.x, y: rawPt.y };
        const refLine = curScene.lines.get(geoPendingCurveId);
        const createFoot =
          needsFootPoint &&
          (!refLine ||
            shouldCreatePerpendicularFootPoint(
              throughPos,
              refLine.p1,
              refLine.p2,
              ON_LINE_TOLERANCE_PX,
            ));
        created.push({
          id: makeLocalId('gl'),
          kind: 'geo-line',
          lineMode: geoTool,
          throughPointId: pid,
          refLineId: geoPendingCurveId,
          style: geoLineStyle,
          color: geoColor,
          width: 2.1,
        });
        if (createFoot) {
          created.push({
            id: makeLocalId('gp'),
            kind: 'geo-point',
            pointMode: 'projection',
            sourcePointId: pid,
            lineId: geoPendingCurveId,
            label: nextGeoPointLabel([...curObjects, ...created], ['H', 'K', 'H₁']),
            color: geoColor,
          });
        }
        appendGeoObjects(created);
        setGeoPendingPts([]);
        setGeoPendingCurveId(null);
      } else {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
      }
      return;
    }

    // 9. Phân giác góc (3 điểm A, B, C)
    if (geoTool === 'angle-bisector') {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.includes(pid)) return;
      const nextPending = [...geoPendingPts, pid];
      if (nextPending.length < 3) {
        appendGeoObjects(created);
        setGeoPendingPts(nextPending);
      } else {
        created.push({
          id: makeLocalId('gl'),
          kind: 'geo-line',
          lineMode: 'angle-bisector',
          p1Id: nextPending[0]!,
          vertexId: nextPending[1]!,
          p3Id: nextPending[2]!,
          style: geoLineStyle,
          color: geoColor,
          width: 2,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
      }
      return;
    }

    // 10. Tiếp tuyến đường tròn (1 tiếp tuyến vuông góc OP khi P trên (O); 2 tiếp tuyến PT1, PT2 + 2 tiếp điểm khi P ngoài (O))
    if (geoTool === 'tangent') {
      const commitTangentsFor = (
        throughPtId: string,
        circleId: string,
        extraObjects: GeoObject[],
      ) => {
        const ptPos = curScene.points.get(throughPtId) ?? { x: rawPt.x, y: rawPt.y };
        const circle = curScene.conics.get(circleId);
        if (!circle || circle.kind !== 'circle') {
          setGeoPendingPts([]);
          setGeoPendingCurveId(null);
          return;
        }
        const sol = computeCircleTangents(
          ptPos,
          { cx: circle.cx, cy: circle.cy, r: circle.rx },
          ON_CIRCLE_TOLERANCE_PX,
        );
        if (sol.mode === 'inside') {
          setGeoPendingPts([]);
          setGeoPendingCurveId(null);
          return;
        }
        if (sol.mode === 'on-circle') {
          extraObjects.push({
            id: makeLocalId('gl'),
            kind: 'geo-line',
            lineMode: 'tangent',
            throughPointId: throughPtId,
            circleId,
            branch: 0,
            style: geoLineStyle,
            color: geoColor,
            width: 2,
          });
        } else {
          const t1Label = nextGeoPointLabel([...curObjects, ...extraObjects], ['T₁', 'T', 'M']);
          const t1Obj: GeoObject = {
            id: makeLocalId('gp'),
            kind: 'geo-point',
            pointMode: 'tangent-touch',
            throughPointId: throughPtId,
            circleId,
            branch: 0,
            label: t1Label,
            color: geoColor,
          };
          const t2Label = nextGeoPointLabel(
            [...curObjects, ...extraObjects, t1Obj],
            ['T₂', 'N', 'K'],
          );
          extraObjects.push(
            t1Obj,
            {
              id: makeLocalId('gp'),
              kind: 'geo-point',
              pointMode: 'tangent-touch',
              throughPointId: throughPtId,
              circleId,
              branch: 1,
              label: t2Label,
              color: geoColor,
            },
            {
              id: makeLocalId('gl'),
              kind: 'geo-line',
              lineMode: 'tangent',
              throughPointId: throughPtId,
              circleId,
              branch: 0,
              style: geoLineStyle,
              color: geoColor,
              width: 2,
            },
            {
              id: makeLocalId('gl'),
              kind: 'geo-line',
              lineMode: 'tangent',
              throughPointId: throughPtId,
              circleId,
              branch: 1,
              style: geoLineStyle,
              color: geoColor,
              width: 2,
            },
          );
        }
        appendGeoObjects(extraObjects);
        setGeoPendingPts([]);
        setGeoPendingCurveId(null);
      };

      if (hit?.kind === 'conic') {
        if (geoPendingPts.length > 0) {
          commitTangentsFor(geoPendingPts[0]!, hit.id, []);
        } else {
          setGeoPendingCurveId(hit.id);
        }
        return;
      }
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingCurveId) {
        commitTangentsFor(pid, geoPendingCurveId, created);
      } else {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
      }
      return;
    }

    // 10b. Góc động ∠ABC (3 điểm, đỉnh B — tự chuyển ô vuông khi |góc - 90°| <= 0.5°)
    if (geoTool === 'angle') {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.includes(pid)) return;
      const nextPending = [...geoPendingPts, pid];
      if (nextPending.length < 3) {
        appendGeoObjects(created);
        setGeoPendingPts(nextPending);
      } else {
        const angleId = makeLocalId('ga');
        created.push({
          id: angleId,
          kind: 'geo-angle',
          p1Id: nextPending[0]!,
          vertexId: nextPending[1]!,
          p3Id: nextPending[2]!,
          color: geoColor,
          arcCount: 1,
          showDegrees: true,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
        setGeoSelectedId(angleId);
      }
      return;
    }

    // 10c. Phép đối xứng trục & Phép đối xứng tâm (1 đối tượng + 1 trục hoặc 1 tâm O)
    if (geoTool === 'reflect-line' || geoTool === 'reflect-point') {
      const hitWithPolys = hitTestGeoScene(curScene, rawPt.x, rawPt.y, {
        includePolygons: true,
      });
      if (!geoPendingCurveId) {
        if (
          hitWithPolys &&
          (hitWithPolys.kind === 'point' ||
            hitWithPolys.kind === 'line' ||
            hitWithPolys.kind === 'conic' ||
            hitWithPolys.kind === 'polygon')
        ) {
          setGeoPendingCurveId(hitWithPolys.id);
        }
        return;
      }
      const srcObj = curObjects.find((o) => o.id === geoPendingCurveId);
      if (!srcObj) {
        setGeoPendingCurveId(null);
        return;
      }
      if (
        geoTool === 'reflect-line' &&
        hitWithPolys?.kind === 'line' &&
        hitWithPolys.id !== srcObj.id
      ) {
        const mirrored = buildReflectedGeoObjects(
          srcObj,
          curObjects,
          'reflect-line',
          hitWithPolys.id,
          makeLocalId,
          geoColor,
          geoLineStyle,
        );
        appendGeoObjects(mirrored);
        setGeoPendingCurveId(null);
      } else if (
        geoTool === 'reflect-point' &&
        hitWithPolys?.kind === 'point' &&
        hitWithPolys.id !== srcObj.id
      ) {
        const mirrored = buildReflectedGeoObjects(
          srcObj,
          curObjects,
          'reflect-point',
          hitWithPolys.id,
          makeLocalId,
          geoColor,
          geoLineStyle,
        );
        appendGeoObjects(mirrored);
        setGeoPendingCurveId(null);
      }
      return;
    }

    // 10d. Mẫu đa giác nhanh (Tam giác đều, Hình vuông, Hình thoi, Hình thang cân, Lục giác đều)
    if (
      geoTool === 'poly-equilateral' ||
      geoTool === 'poly-square' ||
      geoTool === 'poly-rhombus' ||
      geoTool === 'poly-trapezoid' ||
      geoTool === 'poly-hexagon'
    ) {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.length === 0) {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
        geoPressStartRef.current = { ptId: pid, x: rawPt.x, y: rawPt.y };
      } else {
        const p1Pos = curScene.points.get(geoPendingPts[0]!) ?? { x: rawPt.x, y: rawPt.y };
        const p2Pos = hit?.kind === 'point' ? { x: hit.x, y: hit.y } : { x: rawPt.x, y: rawPt.y };
        const polyObjs = buildQuickPolygonGeoObjects(
          geoTool,
          geoPendingPts[0]!,
          p1Pos,
          p2Pos,
          curObjects,
          makeLocalId,
          nextGeoPointLabel,
          geoColor,
          geoLineStyle,
        );
        appendGeoObjects(polyObjs);
        setGeoPendingPts([]);
        geoPressStartRef.current = null;
      }
      return;
    }

    // 11. Đa giác / Mặt phẳng tô màu bán trong suốt (khép kín khi bấm lại đỉnh đầu tiên hoặc nút Khép kín)
    if (geoTool === 'polygon') {
      if (geoPendingPts.length >= 3 && hit?.kind === 'point' && hit.id === geoPendingPts[0]) {
        closePendingGeoPolygon();
        return;
      }
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(created);
      if (geoPendingPts.includes(pid)) return;
      appendGeoObjects(created);
      setGeoPendingPts([...geoPendingPts, pid]);
      return;
    }

    // 12. Đường tròn (Tâm & Điểm — hỗ trợ cả chạm 2 lần hoặc nhấn-kéo-thả từ tâm O)
    if (geoTool === 'circle-center-point') {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(
        created,
        geoPendingPts.length === 0 ? ['O', 'I', 'O₁'] : undefined,
      );
      if (geoPendingPts.length === 0) {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
        geoPressStartRef.current = { ptId: pid, x: rawPt.x, y: rawPt.y };
      } else if (geoPendingPts[0] !== pid) {
        created.push({
          id: makeLocalId('gc'),
          kind: 'geo-conic',
          conicMode: 'circle-center-point',
          centerId: geoPendingPts[0]!,
          throughId: pid,
          style: geoLineStyle,
          color: geoColor,
          width: 2.1,
        });
        appendGeoObjects(created);
        setGeoPendingPts([]);
        geoPressStartRef.current = null;
      }
      return;
    }

    // 12b. Nửa đường tròn (2 đầu đường kính A, B) & Parabol hình học (Đỉnh V + điểm P)
    if (geoTool === 'semicircle' || geoTool === 'parabola') {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(
        created,
        geoTool === 'parabola' && geoPendingPts.length === 0 ? ['V', 'I', 'O'] : undefined,
      );
      if (geoPendingPts.length === 0) {
        appendGeoObjects(created);
        setGeoPendingPts([pid]);
        geoPressStartRef.current = { ptId: pid, x: rawPt.x, y: rawPt.y };
      } else if (geoPendingPts[0] !== pid) {
        const conicId = makeLocalId('gc');
        created.push(
          geoTool === 'semicircle'
            ? {
                id: conicId,
                kind: 'geo-conic',
                conicMode: 'semicircle',
                p1Id: geoPendingPts[0]!,
                p2Id: pid,
                style: geoLineStyle,
                color: geoColor,
                width: 2.1,
              }
            : {
                id: conicId,
                kind: 'geo-conic',
                conicMode: 'parabola',
                vertexId: geoPendingPts[0]!,
                passId: pid,
                axisOrientation: 'vertical',
                style: geoLineStyle,
                color: geoColor,
                width: 2.1,
              },
        );
        appendGeoObjects(created);
        setGeoPendingPts([]);
        setGeoSelectedId(conicId);
        geoPressStartRef.current = null;
      }
      return;
    }

    // 13. Đường tròn ngoại tiếp, Nội tiếp tam giác, Cung tròn (O, A, B) & Elip (Tâm + 2 trục)
    if (
      geoTool === 'circle-3pts' ||
      geoTool === 'incircle' ||
      geoTool === 'arc' ||
      geoTool === 'ellipse'
    ) {
      const created: GeoObject[] = [];
      const pid = ensurePointAtCursor(
        created,
        (geoTool === 'ellipse' || geoTool === 'arc') && geoPendingPts.length === 0
          ? ['O', 'I']
          : undefined,
      );
      if (geoPendingPts.includes(pid)) return;
      const nextPending = [...geoPendingPts, pid];
      if (nextPending.length < 3) {
        appendGeoObjects(created);
        setGeoPendingPts(nextPending);
      } else {
        created.push(
          geoTool === 'circle-3pts' || geoTool === 'incircle'
            ? {
                id: makeLocalId('gc'),
                kind: 'geo-conic',
                conicMode: geoTool,
                p1Id: nextPending[0]!,
                p2Id: nextPending[1]!,
                p3Id: nextPending[2]!,
                style: geoLineStyle,
                color: geoColor,
                width: 2.1,
              }
            : geoTool === 'arc'
              ? {
                  id: makeLocalId('gc'),
                  kind: 'geo-conic',
                  conicMode: 'arc',
                  centerId: nextPending[0]!,
                  startId: nextPending[1]!,
                  endId: nextPending[2]!,
                  style: geoLineStyle,
                  color: geoColor,
                  width: 2.1,
                }
              : {
                  id: makeLocalId('gc'),
                  kind: 'geo-conic',
                  conicMode: 'ellipse',
                  centerId: nextPending[0]!,
                  axis1Id: nextPending[1]!,
                  axis2Id: nextPending[2]!,
                  style: geoLineStyle,
                  color: geoColor,
                  width: 2.1,
                },
        );
        appendGeoObjects(created);
        setGeoPendingPts([]);
      }
    }
  };

  const handleGeoPointerMove = (rawPt: InkPoint, shiftKey = false) => {
    setGeoCursor({ x: rawPt.x, y: rawPt.y });

    const drag = geoDragStateRef.current;
    if (drag) {
      if (drag.mode === 'erase') {
        const hit = hitTestGeoScene(geoScene, rawPt.x, rawPt.y, { includePolygons: true });
        if (
          hit &&
          (hit.kind === 'point' ||
            hit.kind === 'line' ||
            hit.kind === 'conic' ||
            hit.kind === 'polygon' ||
            hit.kind === 'angle')
        ) {
          deleteGeoObject(hit.id);
        }
        return;
      }

      if (drag.mode === 'rigid-group') {
        const dx = rawPt.x - drag.lastX;
        const dy = rawPt.y - drag.lastY;
        if (Math.hypot(dx, dy) < 0.8) return;
        drag.lastX = rawPt.x;
        drag.lastY = rawPt.y;
        commitPageMutation((page) => ({
          ...page,
          geoObjects: translateGeoObjectsByTargets(page.geoObjects, [drag.targetId], dx, dy),
        }));
        return;
      }

      if (drag.mode === 'single-point') {
        const dragId = drag.id;
        const curGeoList = activePage.geoObjects ?? [];
        const ptObj = curGeoList.find((o) => o.id === dragId);
        if (ptObj?.kind === 'geo-point') {
          if (ptObj.pointMode === 'free') {
            // Khóa bán kính R cố định khi đường tròn bật `Khóa R` HOẶC người dùng giữ phím Shift
            const circleLock = resolveLockedCircleConstraintForPoint(
              dragId,
              curGeoList,
              geoScene.points,
              shiftKey,
            );
            const nextPos = circleLock
              ? constrainPointToCircleRadius(circleLock.center, rawPt, circleLock.lockedRadius)
                  .point
              : rawPt;
            updateGeoObject(dragId, {
              x: Number(nextPos.x.toFixed(2)),
              y: Number(nextPos.y.toFixed(2)),
            });
          } else if (ptObj.pointMode === 'on-segment') {
            const line = geoScene.lines.get(ptObj.targetId);
            if (line) {
              const dx = line.p2.x - line.p1.x;
              const dy = line.p2.y - line.p1.y;
              const lenSq = dx * dx + dy * dy;
              if (lenSq > 4) {
                const rawT = ((rawPt.x - line.p1.x) * dx + (rawPt.y - line.p1.y) * dy) / lenSq;
                const clampedT = Math.max(0.02, Math.min(0.98, rawT));
                updateGeoObject(dragId, { t: Number(clampedT.toFixed(3)) });
              }
            }
          } else if (ptObj.pointMode === 'on-circle') {
            const conic = geoScene.conics.get(ptObj.targetId);
            if (conic) {
              const dx = rawPt.x - conic.cx;
              const dy = rawPt.y - conic.cy;
              const cosR = Math.cos(-conic.rotation);
              const sinR = Math.sin(-conic.rotation);
              const lx = dx * cosR - dy * sinR;
              const ly = dx * sinR + dy * cosR;
              const angleRad = Math.atan2(ly / Math.max(1, conic.ry), lx / Math.max(1, conic.rx));
              updateGeoObject(dragId, { angleRad });
            }
          }
        }
        return;
      }
    }

    const hit = hitTestGeoScene(geoScene, rawPt.x, rawPt.y, {
      preferIntersection: geoTool === 'intersect',
      skipPoints: geoTool === 'point-on-object',
      includePolygons: geoTool === 'move' || geoTool === 'eraser',
    });
    setGeoHoveredHit(hit);
  };

  const armDrawHoldTimer = useCallback(
    (anchor: { x: number; y: number }) => {
      clearDrawHoldTimer();
      drawHoldAnchorRef.current = anchor;
      drawHoldTimerRef.current = window.setTimeout(() => {
        drawHoldTimerRef.current = null;
        const st = interactionRef.current;
        if (st.mode !== 'draw-stroke' || !st.strokeDraft || st.drawHoldSnapped) return;
        const pts = st.strokeDraft.points;
        if (computeStrokePathLength(pts) < DRAW_HOLD_MIN_STROKE_LENGTH_PX) return;
        const snapped = detectAndSnapShape(pts);
        if (!snapped) return;
        const nextStroke: InkStroke = {
          ...st.strokeDraft,
          points: snapped.points,
          streamline: 0,
        };
        st.strokeDraft = nextStroke;
        st.drawHoldSnapped = true;
        activeStrokeRef.current = nextStroke;
        scheduleActiveLayerRender();
      }, DRAW_HOLD_DURATION_MS);
    },
    [clearDrawHoldTimer, scheduleActiveLayerRender],
  );

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (openPopover) setOpenPopover(null);
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const pointerType: InkPointerType =
      e.pointerType === 'pen' || e.pointerType === 'touch' ? e.pointerType : 'mouse';

    // Palm Rejection 3 thiết bị:
    // - Bút (pen): khóa trạng thái bút chủ động, luôn viết/tẩy bình thường
    // - Ngón tay (touch): khi đã phát hiện bút thì chỉ cuộn 1 ngón hoặc chụm zoom 2 ngón (chặn hoàn toàn nét lem)
    // - Chuột (mouse): vẫn dùng bình thường cho mọi công cụ, chọn và kéo đối tượng
    if (pointerType === 'pen') {
      isPenLockedRef.current = true;
      if (penHoverCursorRef.current !== null) {
        penHoverCursorRef.current = null;
        scheduleActiveLayerRender();
      }
    } else if (pointerType === 'touch') {
      // Từ chối lòng bàn tay diện tích lớn khi đang ở chế độ bút
      if (isPenLockedRef.current && (e.width > 36 || e.height > 36)) {
        return;
      }
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 2 ngón chạm đồng thời -> chuyển ngay sang cử chỉ pinch-zoom + pan an toàn
      if (activeTouchesRef.current.size >= 2) {
        clearDrawHoldTimer();
        if (activeStrokeRef.current) {
          activeStrokeRef.current = null;
          scheduleActiveLayerRender();
        }
        if (pendingEraseIdsRef.current.size > 0) {
          pendingEraseIdsRef.current = new Set();
          setErasingHiddenIds(new Set());
        }
        interactionRef.current = {
          mode: 'pinch-zoom',
          startX: 0,
          startY: 0,
          lastX: 0,
          lastY: 0,
          lastTimeMs: performance.now(),
          strokeDraft: null,
          shapeDraft: null,
          lassoDraft: [],
        };
        return;
      }

      // 1 ngón chạm khi bút đang khóa chủ động -> chỉ cuộn trang (tuyệt đối không vẽ/tẩy)
      if (isPenLockedRef.current) {
        const vp = scrollViewportRef.current;
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'pan-viewport',
          panStartClientX: e.clientX,
          panStartClientY: e.clientY,
          panStartScrollLeft: vp?.scrollLeft ?? 0,
          panStartScrollTop: vp?.scrollTop ?? 0,
        };
        return;
      }
    }

    // Kéo bàn tay (Pan) khi giữ phím Space, nhấn chuột giữa, hoặc chọn công cụ Kéo trang
    if (activeTool === 'pan' || isSpaceHeld || e.button === 1) {
      const vp = scrollViewportRef.current;
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'pan-viewport',
        panStartClientX: e.clientX,
        panStartClientY: e.clientY,
        panStartScrollLeft: vp?.scrollLeft ?? 0,
        panStartScrollTop: vp?.scrollTop ?? 0,
      };
      return;
    }

    const rawPt = toCanvasPoint(e);

    // Tẩy tức thì bằng nút thân/đuôi bút Windows Ink (buttons === 32 hoặc button === 5)
    const isPenTailEraser = pointerType === 'pen' && ((e.buttons & 32) !== 0 || e.button === 5);
    if (isPenTailEraser) {
      pendingEraseIdsRef.current = new Set();
      penHoverCursorRef.current = {
        x: rawPt.x,
        y: rawPt.y,
        radius: eraserSize,
        color: '#EF4444',
        isEraser: true,
        isErasing: true,
      };
      scheduleActiveLayerRender();
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'erase',
        startX: rawPt.x,
        startY: rawPt.y,
        lastX: rawPt.x,
        lastY: rawPt.y,
        lastTimeMs: performance.now(),
        tempPenEraser: true,
        pointerType,
      };
      sweepStrokeErase(rawPt, rawPt);
      return;
    }

    // -1. Chế độ Dựng Hình Động GeoGebra trực tiếp trên trang giấy
    if (activeTool === 'geo') {
      handleGeoPointerDown(rawPt);
      return;
    }

    // 0. Bút Laser tự tan (lớp phủ không phá hủy, 1200ms, không lưu vào vở/Undo/export)
    if (activeTool === 'laser') {
      const now = performance.now();
      isLaserPointerActiveRef.current = true;
      laserPointerHeadRef.current = { x: rawPt.x, y: rawPt.y };
      laserTrailsRef.current.push({
        colorPreset: laserColorPreset,
        points: [{ x: rawPt.x, y: rawPt.y, createdAt: now }],
      });
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'laser',
        startX: rawPt.x,
        startY: rawPt.y,
        lastX: rawPt.x,
        lastY: rawPt.y,
      };
      ensureLaserLoop();
      return;
    }

    // 0b. Công cụ Chèn / Thu khoảng trống (Cắt lát PdfSlice live 60fps -> chốt đúng 1 mốc Undo khi thả tay)
    if (activeTool === 'space-cut') {
      spaceCutInitialPageRef.current = activePage;
      let basePage: InkPage = activePage;
      if (activePage.worksheetBackground && !activePage.pdfBackground) {
        const cachedWs = imageCacheRef.current.get(activePage.worksheetBackground.id);
        const natW = cachedWs?.naturalWidth || dims.width;
        const natH = cachedWs?.naturalHeight || dims.height;
        basePage = convertWorksheetToPdfBackground(activePage, natW, natH, dims.width, dims.height);
      }
      spaceCutBasePageRef.current = basePage;
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'space-cut',
        startX: rawPt.x,
        startY: rawPt.y,
        lastX: rawPt.x,
        lastY: rawPt.y,
        panStartClientY: e.clientY,
      };
      spaceCutPreviewRef.current = { yCut: rawPt.y, deltaY: 0 };
      scheduleActiveLayerRender();
      return;
    }

    // 1. Công cụ chèn chữ / KaTeX
    if (activeTool === 'text') {
      setPendingTextBox({ x: rawPt.x, y: rawPt.y, text: '', isMath: true });
      return;
    }

    // 2. Công cụ Bút viết / Dạ quang
    // Tương tác chuột liền mạch khi đang cầm bút: hit-test nhanh điểm hình học trong 10px -> tạm kéo không cần đổi công cụ
    if (activeTool === 'pen') {
      if (pointerType === 'mouse' && geoObjects.length > 0) {
        const gHit = hitTestGeoScene(geoScene, rawPt.x, rawPt.y, {
          includePolygons: false,
          pointRadius: 10,
          curveRadius: 0,
        });
        if (gHit?.kind === 'point') {
          setGeoSelectedId(gHit.id);
          const ptObj = geoObjects.find((o) => o.id === gHit.id);
          if (
            ptObj?.kind === 'geo-point' &&
            (ptObj.pointMode === 'free' ||
              ptObj.pointMode === 'on-segment' ||
              ptObj.pointMode === 'on-circle')
          ) {
            geoDragStateRef.current = { mode: 'single-point', id: gHit.id };
          } else {
            geoDragStateRef.current = {
              mode: 'rigid-group',
              targetId: gHit.id,
              lastX: rawPt.x,
              lastY: rawPt.y,
            };
          }
          return;
        }
      }

      const host = paperBoxRef.current ?? canvasRef.current;
      const samples = host
        ? extractCoalescedCanvasPoints(
            e.nativeEvent,
            host.getBoundingClientRect(),
            dims.width,
            dims.height,
            performance.now(),
          )
        : [rawPt];
      const firstRaw = samples[0] ?? rawPt;
      const firstCandidate = ruler.visible
        ? (snapPointToRulerEdge(firstRaw.x, firstRaw.y, ruler) ?? firstRaw)
        : firstRaw;

      const filterState = createAdaptiveStrokeFilterState();
      strokeFilterStateRef.current = filterState;
      const streamlineVal = ruler.visible ? 0 : (activePenPreset.streamline ?? 0.58);
      const firstPt =
        pushAdaptiveStrokePoint(filterState, firstCandidate, {
          streamline: streamlineVal,
          pointerType,
        }) ?? firstCandidate;

      const stroke: InkStroke = {
        id: makeLocalId('st'),
        penKind: activePenPreset.penKind,
        lineStyle: activePenPreset.lineStyle ?? 'solid',
        color: activePenPreset.color,
        width: activePenPreset.width,
        opacity:
          activePenPreset.opacity ??
          (activePenPreset.penKind === 'highlighter'
            ? 0.34
            : activePenPreset.penKind === 'pencil'
              ? 0.78
              : 1),
        streamline: streamlineVal,
        pointerType,
        points: [firstPt],
      };
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'draw-stroke',
        startX: firstPt.x,
        startY: firstPt.y,
        lastX: firstPt.x,
        lastY: firstPt.y,
        lastTimeMs: firstPt.timestamp ?? performance.now(),
        tempPenEraser: false,
        drawHoldSnapped: false,
        pointerType,
        strokeDraft: stroke,
      };
      activeStrokeRef.current = stroke;
      scheduleActiveLayerRender();
      if (!ruler.visible) {
        armDrawHoldTimer({ x: firstPt.x, y: firstPt.y });
      }
      return;
    }

    // 3. Công cụ Hình học 2D & Đường nét đứt / Mũi tên / Hệ trục Oxy / Ngoặc nhọn
    if (activeTool === 'shape') {
      const shape: InkShapeItem = {
        id: makeLocalId('sh'),
        kind: activeShape,
        x1: rawPt.x,
        y1: rawPt.y,
        x2: rawPt.x,
        y2: rawPt.y,
        color: shapeStyleDraft.color || activePenPreset.color,
        width: shapeStyleDraft.width,
        borderStyle: shapeStyleDraft.borderStyle,
        fillOpacity: shapeStyleDraft.fillOpacity > 0 ? shapeStyleDraft.fillOpacity : undefined,
      };
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'draw-shape',
        startX: rawPt.x,
        startY: rawPt.y,
        lastX: rawPt.x,
        lastY: rawPt.y,
        shapeDraft: shape,
      };
      setPreviewShape(shape);
      return;
    }

    // 4. Công cụ Tẩy (Stroke Eraser & Segment Eraser đều gom trọn 1 cú quẹt vào đúng 1 mốc Undo khi nhả bút)
    if (activeTool === 'eraser') {
      pendingEraseIdsRef.current = new Set();
      partialEraseInitialPageRef.current = eraserMode === 'stroke' ? null : activePage;
      partialEraseChangedRef.current = false;
      penHoverCursorRef.current = {
        x: rawPt.x,
        y: rawPt.y,
        radius: eraserSize,
        color: '#EF4444',
        isEraser: true,
        isErasing: true,
      };
      scheduleActiveLayerRender();
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'erase',
        startX: rawPt.x,
        startY: rawPt.y,
        lastX: rawPt.x,
        lastY: rawPt.y,
        tempPenEraser: false,
        pointerType,
      };
      if (eraserMode === 'stroke') {
        sweepStrokeErase(rawPt, rawPt);
      } else {
        applyEraseAt(rawPt);
      }
      return;
    }

    // 5. Công cụ Chọn vùng / Con trỏ Di chuyển đa năng / Chèn khoảng trống (Page Spacer)
    if (activeTool === 'select') {
      if (selectionMode === 'spacer') {
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'spacer',
          startX: rawPt.x,
          startY: rawPt.y,
          lastX: rawPt.x,
          lastY: rawPt.y,
        };
        setSpacerLineY(rawPt.y);
        return;
      }

      // Cho phép nắm kéo trực tiếp Điểm (tự do / trượt trên cạnh / trên đường tròn), Đoạn thẳng, Đường tròn, Đa giác ngay ngoài chế độ Dựng hình!
      const curGeoObjects = activePage.geoObjects ?? [];
      if (curGeoObjects.length > 0) {
        const gHit = hitTestGeoScene(geoScene, rawPt.x, rawPt.y, {
          includePolygons: true,
          pointRadius: 16,
          curveRadius: 13,
        });
        if (
          gHit &&
          (gHit.kind === 'point' ||
            gHit.kind === 'line' ||
            gHit.kind === 'conic' ||
            gHit.kind === 'polygon') &&
          !(selectedIds.size > 1 && selectedIds.has(gHit.id))
        ) {
          setGeoSelectedId(gHit.id);
          setSelectedIds(new Set([gHit.id]));
          if (gHit.kind === 'point') {
            const ptObj = curGeoObjects.find((o) => o.id === gHit.id);
            if (
              ptObj?.kind === 'geo-point' &&
              (ptObj.pointMode === 'free' ||
                ptObj.pointMode === 'on-segment' ||
                ptObj.pointMode === 'on-circle')
            ) {
              geoDragStateRef.current = { mode: 'single-point', id: gHit.id };
            } else {
              geoDragStateRef.current = {
                mode: 'rigid-group',
                targetId: gHit.id,
                lastX: rawPt.x,
                lastY: rawPt.y,
              };
            }
          } else {
            geoDragStateRef.current = {
              mode: 'rigid-group',
              targetId: gHit.id,
              lastX: rawPt.x,
              lastY: rawPt.y,
            };
          }
          return;
        }
      }

      setGeoSelectedId(null);

      const hitId = findHitObjectId(rawPt);
      if (hitId) {
        const nextSet = selectedIds.has(hitId) ? selectedIds : new Set([hitId]);
        setSelectedIds(nextSet);
        dragSelectedInitialPageRef.current = activePage;
        dragSelectedChangedRef.current = false;
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'drag-selected',
          startX: rawPt.x,
          startY: rawPt.y,
          lastX: rawPt.x,
          lastY: rawPt.y,
        };
        return;
      }

      setSelectedIds(new Set());
      if (selectionMode === 'lasso') {
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'select-lasso',
          startX: rawPt.x,
          startY: rawPt.y,
          lastX: rawPt.x,
          lastY: rawPt.y,
          lassoDraft: [rawPt],
        };
        lassoPointsRef.current = [rawPt];
        scheduleActiveLayerRender();
      } else {
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'select-rect',
          startX: rawPt.x,
          startY: rawPt.y,
          lastX: rawPt.x,
          lastY: rawPt.y,
        };
        setSelectionRect({ x: rawPt.x, y: rawPt.y, w: 0, h: 0 });
      }
    }
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const state = interactionRef.current;

    // Cử chỉ chạm 2 ngón: đồng thời tịnh tiến (pan) và thu phóng (pinch)
    if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
      if (activeTouchesRef.current.size >= 2) {
        const entries = Array.from(activeTouchesRef.current.entries());
        const [idA, prevA] = entries[0]!;
        const [idB, prevB] = entries[1]!;
        const nextPt = { x: e.clientX, y: e.clientY };
        const currA = e.pointerId === idA ? nextPt : prevA;
        const currB = e.pointerId === idB ? nextPt : prevB;
        activeTouchesRef.current.set(e.pointerId, nextPt);

        const vp = scrollViewportRef.current;
        const pageRect = paperBoxRef.current?.getBoundingClientRect();
        if (vp && pageRect) {
          const oldZoom = zoomRef.current;
          const pinch = computeTwoFingerPinchPan(prevA, prevB, currA, currB, {
            zoom: oldZoom,
            panX: -vp.scrollLeft,
            panY: -vp.scrollTop,
          });
          if (Math.abs(pinch.zoom - oldZoom) >= 1e-4) {
            pendingZoomAnchorRef.current = {
              oldZoom,
              newZoom: pinch.zoom,
              clientX: (prevA.x + prevB.x) / 2,
              clientY: (prevA.y + prevB.y) / 2,
              pageRectLeft: pageRect.left,
              pageRectTop: pageRect.top,
              extraPanX: pinch.deltaMidX,
              extraPanY: pinch.deltaMidY,
            };
            setZoom(pinch.zoom);
          } else {
            vp.scrollLeft = Math.max(0, vp.scrollLeft - pinch.deltaMidX);
            vp.scrollTop = Math.max(0, vp.scrollTop - pinch.deltaMidY);
          }
        }
        return;
      }
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (state.mode === 'pinch-zoom') {
      return;
    }

    if (state.mode === 'pan-viewport') {
      const vp = scrollViewportRef.current;
      if (vp && state.panStartClientX !== undefined && state.panStartClientY !== undefined) {
        vp.scrollLeft = (state.panStartScrollLeft ?? 0) - (e.clientX - state.panStartClientX);
        vp.scrollTop = (state.panStartScrollTop ?? 0) - (e.clientY - state.panStartClientY);
      }
      return;
    }

    // Vòng viền đầu tẩy 1:1 liên tục cho cả chuột (`mouse`) và bút (`pen`) + nút/đuôi bút Windows Ink (`buttons & 32`)
    const isTailEraserHover = e.pointerType === 'pen' && (e.buttons & 32) !== 0;
    if (
      (activeTool === 'eraser' || state.mode === 'erase' || isTailEraserHover) &&
      e.pointerType !== 'touch' &&
      !isSpaceHeld
    ) {
      const hoverPt = toCanvasPoint(e);
      penHoverCursorRef.current = {
        x: hoverPt.x,
        y: hoverPt.y,
        radius: eraserSize,
        color: '#EF4444',
        isEraser: true,
        isErasing: state.mode === 'erase' || isTailEraserHover,
      };
      scheduleActiveLayerRender();
    } else if (e.pointerType === 'pen' && e.buttons === 0 && state.mode === 'none') {
      isPenLockedRef.current = true;
      const hoverPt = toCanvasPoint(e);
      if (activeTool === 'pen') {
        penHoverCursorRef.current = {
          x: hoverPt.x,
          y: hoverPt.y,
          radius: Math.max(2, activePenPreset.width / 2),
          color: activePenPreset.color,
          isEraser: false,
        };
        scheduleActiveLayerRender();
      } else if (penHoverCursorRef.current !== null) {
        penHoverCursorRef.current = null;
        scheduleActiveLayerRender();
      }
    } else if (penHoverCursorRef.current?.isEraser) {
      penHoverCursorRef.current = null;
      scheduleActiveLayerRender();
    }

    if (activeTool === 'geo' || geoDragStateRef.current) {
      handleGeoPointerMove(toCanvasPoint(e), e.shiftKey);
      return;
    }
    if (state.mode === 'none') {
      if (activeTool === 'space-cut') {
        const hoverPt = toCanvasPoint(e);
        spaceCutPreviewRef.current = { yCut: hoverPt.y, deltaY: 0 };
        scheduleActiveLayerRender();
        return;
      }
      if (spaceCutPreviewRef.current !== null) {
        spaceCutPreviewRef.current = null;
        scheduleActiveLayerRender();
      }
      if (activeTool === 'pen' && e.pointerType === 'mouse' && geoObjects.length > 0) {
        const hoverPt = toCanvasPoint(e);
        const hit = hitTestGeoScene(geoScene, hoverPt.x, hoverPt.y, {
          includePolygons: false,
          pointRadius: 10,
          curveRadius: 0,
        });
        setGeoHoveredHit(hit?.kind === 'point' ? hit : null);
        return;
      }
      if (activeTool === 'select' && selectionMode !== 'spacer' && geoObjects.length > 0) {
        const hoverPt = toCanvasPoint(e);
        const hit = hitTestGeoScene(geoScene, hoverPt.x, hoverPt.y, {
          includePolygons: true,
          pointRadius: 16,
          curveRadius: 13,
        });
        setGeoHoveredHit(hit);
      }
      return;
    }
    const rawPt = toCanvasPoint(e);

    if (state.mode === 'laser') {
      laserPointerHeadRef.current = { x: rawPt.x, y: rawPt.y };
      const currentTrail = laserTrailsRef.current[laserTrailsRef.current.length - 1];
      if (currentTrail && Math.hypot(rawPt.x - state.lastX, rawPt.y - state.lastY) >= 1.5) {
        currentTrail.points.push({ x: rawPt.x, y: rawPt.y, createdAt: performance.now() });
        state.lastX = rawPt.x;
        state.lastY = rawPt.y;
      }
      ensureLaserLoop();
      return;
    }

    if (state.mode === 'draw-stroke' && state.strokeDraft) {
      // Nếu nét đã nắn sạch bằng Draw & Hold, giữ ổn định chống rung khi chuẩn bị nhấc bút
      if (state.drawHoldSnapped) {
        return;
      }

      const host = paperBoxRef.current ?? canvasRef.current;
      const samples = host
        ? extractCoalescedCanvasPoints(
            e.nativeEvent,
            host.getBoundingClientRect(),
            dims.width,
            dims.height,
            performance.now(),
          )
        : [rawPt];

      const streamlineVal = ruler.visible ? 0 : (state.strokeDraft.streamline ?? 0.58);
      const pointerType = state.pointerType ?? 'mouse';
      const filterState = strokeFilterStateRef.current;
      const appended: InkPoint[] = [];

      let snappedToRulerInMove = false;
      for (let i = 0; i < samples.length; i += 1) {
        const sample = samples[i]!;
        const snappedCandidate = ruler.visible
          ? snapPointToRulerEdge(sample.x, sample.y, ruler)
          : null;
        if (snappedCandidate) snappedToRulerInMove = true;
        const candidate = snappedCandidate ?? sample;
        const filtered = pushAdaptiveStrokePoint(filterState, candidate, {
          streamline: streamlineVal,
          pointerType,
        });
        if (filtered) {
          appended.push(filtered);
        }
      }

      if (appended.length === 0) return;

      const latest = appended[appended.length - 1]!;
      state.lastX = latest.x;
      state.lastY = latest.y;
      state.lastTimeMs = latest.timestamp ?? performance.now();

      const nextStroke: InkStroke = {
        ...state.strokeDraft,
        points: [...state.strokeDraft.points, ...appended],
      };
      state.strokeDraft = nextStroke;
      activeStrokeRef.current = nextStroke;
      scheduleActiveLayerRender();

      if (ruler.visible && snappedToRulerInMove && nextStroke.points.length >= 2) {
        const firstP = nextStroke.points[0]!;
        if (ruler.mode === 'protractor') {
          const sweep = computeProtractorArcSweepDeg(firstP, latest, ruler);
          if (sweep !== null) {
            setProtractorArcDeg(sweep);
            setRulerMeasurePx(null);
          } else {
            setRulerMeasurePx(Math.hypot(latest.x - firstP.x, latest.y - firstP.y));
            setProtractorArcDeg(null);
          }
        } else {
          setRulerMeasurePx(Math.hypot(latest.x - firstP.x, latest.y - firstP.y));
          setProtractorArcDeg(null);
        }
      }

      // Draw & Hold: nếu đầu bút di chuyển vượt bán kính rung 3px thì dời mốc và đếm lại 380ms
      if (!ruler.visible) {
        const holdAnchor = drawHoldAnchorRef.current;
        if (!holdAnchor || !isPointWithinHoldJitter(holdAnchor, latest, DRAW_HOLD_MAX_JITTER_PX)) {
          armDrawHoldTimer({ x: latest.x, y: latest.y });
        }
      }
      return;
    }

    if (state.mode === 'draw-shape' && state.shapeDraft) {
      const constrained = constrainShapeDraftEnd(
        state.shapeDraft.kind,
        state.startX,
        state.startY,
        rawPt.x,
        rawPt.y,
        e.shiftKey,
      );
      const nextShape: InkShapeItem = {
        ...state.shapeDraft,
        x2: constrained.x2,
        y2: constrained.y2,
      };
      state.shapeDraft = nextShape;
      setPreviewShape(nextShape);
      setShapeMeasureHud({
        x: constrained.x2,
        y: constrained.y2,
        label: constrained.measureLabel,
      });
      return;
    }

    if (state.mode === 'erase') {
      const prevPt: InkPoint = { x: state.lastX, y: state.lastY };
      state.lastX = rawPt.x;
      state.lastY = rawPt.y;
      if (state.tempPenEraser || eraserMode === 'stroke') {
        sweepStrokeErase(prevPt, rawPt);
      } else {
        applyEraseAt(rawPt);
      }
      return;
    }

    if (state.mode === 'drag-selected') {
      const totalDx = rawPt.x - state.startX;
      const totalDy = rawPt.y - state.startY;
      if (Math.hypot(rawPt.x - state.lastX, rawPt.y - state.lastY) < 1) return;
      state.lastX = rawPt.x;
      state.lastY = rawPt.y;
      dragSelectedChangedRef.current = true;
      const initPage = dragSelectedInitialPageRef.current ?? activePage;
      const snap = computeDragSnapAdjustment(
        initPage,
        selectedIds,
        totalDx,
        totalDy,
        { width: dims.width, height: dims.height },
        { disabled: e.altKey },
      );
      snapGuidesRef.current = snap.guides;
      scheduleActiveLayerRender();
      updateActivePageLive(() =>
        translateUnifiedSelectionOnPage(initPage, selectedIds, snap.snappedDx, snap.snappedDy),
      );
      return;
    }

    if (state.mode === 'select-rect') {
      setSelectionRect({
        x: Math.min(state.startX, rawPt.x),
        y: Math.min(state.startY, rawPt.y),
        w: Math.abs(rawPt.x - state.startX),
        h: Math.abs(rawPt.y - state.startY),
      });
      return;
    }

    if (state.mode === 'select-lasso') {
      state.lassoDraft = [...state.lassoDraft, rawPt];
      lassoPointsRef.current = state.lassoDraft;
      scheduleActiveLayerRender();
      return;
    }

    if (state.mode === 'space-cut') {
      const deltaY =
        state.panStartClientY !== undefined
          ? (e.clientY - state.panStartClientY) / Math.max(0.1, zoomRef.current)
          : rawPt.y - state.startY;
      spaceCutPreviewRef.current = {
        yCut: state.startY,
        deltaY,
      };
      scheduleActiveLayerRender();

      const basePage = spaceCutBasePageRef.current;
      if (basePage && spaceCutRafRef.current === null) {
        const cutY = state.startY;
        const minH = baseDims.height;
        spaceCutRafRef.current = window.requestAnimationFrame(() => {
          spaceCutRafRef.current = null;
          const latestPreview = spaceCutPreviewRef.current;
          if (!latestPreview) return;
          if (Math.abs(latestPreview.deltaY) < 2) {
            const init = spaceCutInitialPageRef.current;
            if (init) updateActivePageLive(() => init);
            return;
          }
          updateActivePageLive(() => applySpaceCut(basePage, cutY, latestPreview.deltaY, minH));
        });
      }
      return;
    }

    if (state.mode === 'spacer') {
      setSpacerLineY(rawPt.y);
    }
  };

  const handleCanvasPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    clearDrawHoldTimer();

    if (e.pointerType === 'touch') {
      activeTouchesRef.current.delete(e.pointerId);
      if (interactionRef.current.mode === 'pinch-zoom') {
        if (activeTouchesRef.current.size < 2) {
          interactionRef.current = {
            mode: 'none',
            startX: 0,
            startY: 0,
            lastX: 0,
            lastY: 0,
            lastTimeMs: 0,
            strokeDraft: null,
            shapeDraft: null,
            lassoDraft: [],
          };
        }
        return;
      }
    }

    if (geoDragStateRef.current) {
      geoDragStateRef.current = null;
      return;
    }

    // Hỗ trợ nhấn-kéo-thả liền mạch để vẽ Đoạn thẳng / Đường thẳng / Tia / Vectơ / Đường tròn trong 1 lần kéo
    if (activeTool === 'geo' && geoPressStartRef.current && geoPendingPts.length === 1) {
      const press = geoPressStartRef.current;
      geoPressStartRef.current = null;
      const releasePt = toCanvasPoint(e);
      if (Math.hypot(releasePt.x - press.x, releasePt.y - press.y) >= 22) {
        const curObjects = activePage.geoObjects ?? [];
        const curScene = evaluateGeoScene(curObjects);
        const hit = hitTestGeoScene(curScene, releasePt.x, releasePt.y);
        const created: GeoObject[] = [];
        let endPid: string;
        if (hit?.kind === 'point' && hit.id !== press.ptId) {
          endPid = hit.id;
        } else {
          endPid = makeLocalId('gp');
          created.push({
            id: endPid,
            kind: 'geo-point',
            pointMode: 'free',
            x: Number(releasePt.x.toFixed(2)),
            y: Number(releasePt.y.toFixed(2)),
            label: nextGeoPointLabel(curObjects),
            color: geoColor,
          });
        }
        if (
          geoTool === 'segment' ||
          geoTool === 'line' ||
          geoTool === 'ray' ||
          geoTool === 'vector' ||
          geoTool === 'perp-bisector'
        ) {
          created.push({
            id: makeLocalId('gl'),
            kind: 'geo-line',
            lineMode: geoTool,
            p1Id: press.ptId,
            p2Id: endPid,
            style: geoLineStyle,
            color: geoColor,
            width: 2.2,
          });
          appendGeoObjects(created);
          setGeoPendingPts([]);
          return;
        }
        if (geoTool === 'circle-center-point') {
          created.push({
            id: makeLocalId('gc'),
            kind: 'geo-conic',
            conicMode: 'circle-center-point',
            centerId: press.ptId,
            throughId: endPid,
            style: geoLineStyle,
            color: geoColor,
            width: 2.1,
          });
          appendGeoObjects(created);
          setGeoPendingPts([]);
          return;
        }
        if (geoTool === 'semicircle' || geoTool === 'parabola') {
          created.push(
            geoTool === 'semicircle'
              ? {
                  id: makeLocalId('gc'),
                  kind: 'geo-conic',
                  conicMode: 'semicircle',
                  p1Id: press.ptId,
                  p2Id: endPid,
                  style: geoLineStyle,
                  color: geoColor,
                  width: 2.1,
                }
              : {
                  id: makeLocalId('gc'),
                  kind: 'geo-conic',
                  conicMode: 'parabola',
                  vertexId: press.ptId,
                  passId: endPid,
                  axisOrientation: 'vertical',
                  style: geoLineStyle,
                  color: geoColor,
                  width: 2.1,
                },
          );
          appendGeoObjects(created);
          setGeoPendingPts([]);
          return;
        }
        if (
          geoTool === 'poly-equilateral' ||
          geoTool === 'poly-square' ||
          geoTool === 'poly-rhombus' ||
          geoTool === 'poly-trapezoid' ||
          geoTool === 'poly-hexagon'
        ) {
          const polyObjs = buildQuickPolygonGeoObjects(
            geoTool as GeoQuickPolygonPreset,
            press.ptId,
            { x: press.x, y: press.y },
            releasePt,
            curObjects,
            makeLocalId,
            nextGeoPointLabel,
            geoColor,
            geoLineStyle,
          );
          appendGeoObjects(polyObjs);
          setGeoPendingPts([]);
          return;
        }
      }
    }

    const state = interactionRef.current;
    if (state.mode === 'none') return;
    if (state.mode === 'pan-viewport') {
      interactionRef.current = {
        mode: 'none',
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        lastTimeMs: 0,
        strokeDraft: null,
        shapeDraft: null,
        lassoDraft: [],
      };
      return;
    }
    const rawPt = toCanvasPoint(e);

    if (state.mode === 'laser') {
      isLaserPointerActiveRef.current = false;
      laserPointerHeadRef.current = null;
      interactionRef.current = {
        mode: 'none',
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        lastTimeMs: 0,
        strokeDraft: null,
        shapeDraft: null,
        lassoDraft: [],
      };
      return;
    }
    if (state.mode === 'erase') {
      if (state.tempPenEraser || eraserMode === 'stroke') {
        commitPendingStrokeErase();
      } else {
        commitPendingPartialErase();
      }
      if (activeTool === 'eraser' && !state.tempPenEraser && e.pointerType !== 'touch') {
        penHoverCursorRef.current = {
          x: rawPt.x,
          y: rawPt.y,
          radius: eraserSize,
          color: '#EF4444',
          isEraser: true,
          isErasing: false,
        };
      } else {
        penHoverCursorRef.current = null;
      }
      scheduleActiveLayerRender();
    } else if (state.mode === 'drag-selected') {
      const initSnapshot = dragSelectedInitialPageRef.current;
      const didMove = dragSelectedChangedRef.current;
      dragSelectedInitialPageRef.current = null;
      dragSelectedChangedRef.current = false;
      if (snapGuidesRef.current.length > 0) {
        snapGuidesRef.current = [];
        scheduleActiveLayerRender();
      }
      if (initSnapshot && didMove) {
        commitPageSnapshotToUndo(initSnapshot);
      }
    } else if (state.mode === 'draw-stroke' && state.strokeDraft) {
      setRulerMeasurePx(null);
      setProtractorArcDeg(null);
      const draftPts = state.strokeDraft.points;
      let finalPoints = draftPts;
      if (!state.drawHoldSnapped) {
        const endCandidate = ruler.visible
          ? (snapPointToRulerEdge(rawPt.x, rawPt.y, ruler) ?? rawPt)
          : rawPt;
        const lastDraftPt = draftPts[draftPts.length - 1];
        if (
          lastDraftPt &&
          Math.hypot(endCandidate.x - lastDraftPt.x, endCandidate.y - lastDraftPt.y) >= 1.4
        ) {
          finalPoints = [
            ...draftPts,
            { ...endCandidate, pressure: Math.min(0.45, lastDraftPt.pressure ?? 0.45) },
          ];
        }
      }
      const finished: InkStroke = {
        ...state.strokeDraft,
        points: finalPoints,
      };
      const recognized = state.drawHoldSnapped
        ? null
        : recognizeInkGesture(finished.points, inkMode);
      if (recognized) {
        addShape({
          id: makeLocalId('sh'),
          kind: recognized.kind,
          x1: recognized.x1,
          y1: recognized.y1,
          x2: recognized.x2,
          y2: recognized.y2,
          color: finished.color,
          width: Math.max(1.8, Math.min(6, finished.width)),
        });
      } else {
        addStroke(finished);
      }
      activeStrokeRef.current = null;
      scheduleActiveLayerRender();
    } else if (state.mode === 'draw-shape' && state.shapeDraft) {
      const sh = state.shapeDraft;
      setShapeMeasureHud(null);
      if (Math.hypot(sh.x2 - sh.x1, sh.y2 - sh.y1) >= 6) {
        addShape(sh);
        if (!shapeContinuousDraw) {
          setActiveTool('select');
          setSelectedIds(new Set([sh.id]));
        }
      }
      setPreviewShape(null);
    } else if (state.mode === 'select-rect' && selectionRect) {
      const rx1 = selectionRect.x;
      const ry1 = selectionRect.y;
      const rx2 = selectionRect.x + selectionRect.w;
      const ry2 = selectionRect.y + selectionRect.h;
      const picked = new Set<string>();
      for (const st of activePage.strokes) {
        if (st.points.some((p) => p.x >= rx1 && p.x <= rx2 && p.y >= ry1 && p.y <= ry2)) {
          picked.add(st.id);
        }
      }
      for (const sh of activePage.shapes) {
        const cx = (sh.x1 + sh.x2) / 2;
        const cy = (sh.y1 + sh.y2) / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(sh.id);
      }
      for (const s of activePage.solids3d) {
        const cx = s.x + s.width / 2;
        const cy = s.y + s.height / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(s.id);
      }
      for (const g of activePage.graphs) {
        const cx = g.x + g.width / 2;
        const cy = g.y + g.height / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(g.id);
      }
      for (const vt of activePage.variationTables ?? []) {
        const cx = vt.x + vt.width / 2;
        const cy = vt.y + vt.height / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(vt.id);
      }
      for (const iv of activePage.integralVisuals ?? []) {
        const cx = iv.x + iv.width / 2;
        const cy = iv.y + iv.height / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(iv.id);
      }
      for (const t of activePage.texts) {
        if (t.x >= rx1 && t.x <= rx2 && t.y >= ry1 && t.y <= ry2) picked.add(t.id);
      }
      for (const im of activePage.images) {
        if (im.locked) continue;
        const cx = im.x + im.width / 2;
        const cy = im.y + im.height / 2;
        if (cx >= rx1 && cx <= rx2 && cy >= ry1 && cy <= ry2) picked.add(im.id);
      }
      if (activePage.geoObjects && activePage.geoObjects.length > 0) {
        const gScene = evaluateGeoScene(activePage.geoObjects);
        for (const [id, pt] of gScene.points.entries()) {
          if (pt.x >= rx1 && pt.x <= rx2 && pt.y >= ry1 && pt.y <= ry2) picked.add(id);
        }
        for (const [id, ln] of gScene.lines.entries()) {
          const mx = (ln.p1.x + ln.p2.x) / 2;
          const my = (ln.p1.y + ln.p2.y) / 2;
          if (
            (mx >= rx1 && mx <= rx2 && my >= ry1 && my <= ry2) ||
            (ln.p1.x >= rx1 && ln.p1.x <= rx2 && ln.p1.y >= ry1 && ln.p1.y <= ry2) ||
            (ln.p2.x >= rx1 && ln.p2.x <= rx2 && ln.p2.y >= ry1 && ln.p2.y <= ry2)
          ) {
            picked.add(id);
          }
        }
        for (const [id, cnObj] of gScene.conics.entries()) {
          if (cnObj.cx >= rx1 && cnObj.cx <= rx2 && cnObj.cy >= ry1 && cnObj.cy <= ry2) {
            picked.add(id);
          }
        }
        for (const [id, polyObj] of gScene.polygons.entries()) {
          if (polyObj.vertices.some((v) => v.x >= rx1 && v.x <= rx2 && v.y >= ry1 && v.y <= ry2)) {
            picked.add(id);
          }
        }
      }
      setSelectedIds(picked);
      setSelectionRect(null);
    } else if (state.mode === 'select-lasso') {
      const poly = state.lassoDraft;
      const picked = new Set<string>();
      const dragDist = Math.hypot(rawPt.x - state.startX, rawPt.y - state.startY);
      if (poly.length < 3 || dragDist < 4) {
        // Bấm đơn trong chế độ Lasso (< 4px): tự động chọn ngay đối tượng dưới con trỏ
        const singleHit = hitTestPageObjects(activePage, rawPt);
        if (singleHit) picked.add(singleHit.id);
      } else {
        // Ray-casting + AABB hit-test chuẩn >= 60% điểm (hoặc toàn bộ nếu < 4 điểm)
        for (const strokeId of selectStrokesInLasso(activePage.strokes, poly)) {
          picked.add(strokeId);
        }
        for (const sh of activePage.shapes) {
          if (isPointInPolygon((sh.x1 + sh.x2) / 2, (sh.y1 + sh.y2) / 2, poly)) picked.add(sh.id);
        }
        for (const s of activePage.solids3d) {
          if (isPointInPolygon(s.x + s.width / 2, s.y + s.height / 2, poly)) picked.add(s.id);
        }
        for (const g of activePage.graphs) {
          if (isPointInPolygon(g.x + g.width / 2, g.y + g.height / 2, poly)) picked.add(g.id);
        }
        for (const vt of activePage.variationTables ?? []) {
          if (isPointInPolygon(vt.x + vt.width / 2, vt.y + vt.height / 2, poly)) picked.add(vt.id);
        }
        for (const iv of activePage.integralVisuals ?? []) {
          if (isPointInPolygon(iv.x + iv.width / 2, iv.y + iv.height / 2, poly)) picked.add(iv.id);
        }
        for (const t of activePage.texts) {
          if (isPointInPolygon(t.x, t.y, poly)) picked.add(t.id);
        }
        for (const im of activePage.images) {
          if (im.locked) continue;
          if (isPointInPolygon(im.x + im.width / 2, im.y + im.height / 2, poly)) picked.add(im.id);
        }
        if (activePage.geoObjects && activePage.geoObjects.length > 0) {
          const gScene = evaluateGeoScene(activePage.geoObjects);
          for (const [id, pt] of gScene.points.entries()) {
            if (isPointInPolygon(pt.x, pt.y, poly)) picked.add(id);
          }
          for (const [id, ln] of gScene.lines.entries()) {
            if (
              isPointInPolygon((ln.p1.x + ln.p2.x) / 2, (ln.p1.y + ln.p2.y) / 2, poly) ||
              isPointInPolygon(ln.p1.x, ln.p1.y, poly) ||
              isPointInPolygon(ln.p2.x, ln.p2.y, poly)
            ) {
              picked.add(id);
            }
          }
          for (const [id, cnObj] of gScene.conics.entries()) {
            if (isPointInPolygon(cnObj.cx, cnObj.cy, poly)) picked.add(id);
          }
          for (const [id, polyObj] of gScene.polygons.entries()) {
            if (polyObj.vertices.some((v) => isPointInPolygon(v.x, v.y, poly))) picked.add(id);
          }
        }
      }
      setSelectedIds(picked);
      lassoPointsRef.current = [];
      scheduleActiveLayerRender();
    } else if (state.mode === 'space-cut') {
      if (spaceCutRafRef.current !== null) {
        window.cancelAnimationFrame(spaceCutRafRef.current);
        spaceCutRafRef.current = null;
      }
      const deltaY =
        state.panStartClientY !== undefined
          ? (e.clientY - state.panStartClientY) / Math.max(0.1, zoomRef.current)
          : rawPt.y - state.startY;
      const initialPage = spaceCutInitialPageRef.current;
      const basePage = spaceCutBasePageRef.current;
      spaceCutInitialPageRef.current = null;
      spaceCutBasePageRef.current = null;
      spaceCutPreviewRef.current = null;
      scheduleActiveLayerRender();

      if (Math.abs(deltaY) >= 6 && initialPage && basePage) {
        updateActivePageLive(() => applySpaceCut(basePage, state.startY, deltaY, baseDims.height));
        commitPageSnapshotToUndo(initialPage);
      } else if (initialPage) {
        updateActivePageLive(() => initialPage);
      }
    } else if (state.mode === 'spacer') {
      const dy = rawPt.y - state.startY;
      if (Math.abs(dy) >= 12) {
        commitPageMutation((page) => shiftPageItemsBelowY(page, state.startY, dy));
      }
      setSpacerLineY(null);
    }

    interactionRef.current = {
      mode: 'none',
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      lastTimeMs: 0,
      strokeDraft: null,
      shapeDraft: null,
      lassoDraft: [],
    };
  };

  const getVisibleInsertY = useCallback(
    (fallbackY: number, offset: number, itemHeight = 140): number => {
      const vp = scrollViewportRef.current;
      const host = paperBoxRef.current;
      if (vp && host) {
        const vpRect = vp.getBoundingClientRect();
        const hostRect = host.getBoundingClientRect();
        if (vpRect.height > 40 && hostRect.height > 40) {
          const visibleTop = Math.max(0, (vpRect.top - hostRect.top) / Math.max(0.1, zoom));
          const maxY = Math.max(80, dims.height - itemHeight - 24);
          return Math.round(Math.min(maxY, Math.max(80, visibleTop + 110 + offset)));
        }
      }
      return fallbackY + offset;
    },
    [dims.height, zoom],
  );

  const handleInsertSolid3D = (solidInput: Omit<Ink3DSolidItem, 'id' | 'x' | 'y'>) => {
    const id = makeLocalId('s3d');
    const offset = (activePage.solids3d.length % 4) * 28;
    addSolid3D({
      ...solidInput,
      id,
      x: Math.round(dims.width * 0.5 - solidInput.width / 2) + offset,
      y: getVisibleInsertY(150, offset, solidInput.height),
    });
    setActiveTool('select');
    setSelectedIds(new Set([id]));
  };

  const handleInsertGraph = (graphInput: Omit<InkGraphItem, 'id' | 'x' | 'y'>) => {
    const id = makeLocalId('graph');
    const offset = (activePage.graphs.length % 4) * 24;
    addGraph({
      ...graphInput,
      id,
      x: Math.round(dims.width * 0.5 - graphInput.width / 2) + offset,
      y: getVisibleInsertY(160, offset, graphInput.height),
    });
    setActiveTool('select');
    setSelectedIds(new Set([id]));
  };

  const handleInsertGraphWithVariationTable = (
    graphInput: Omit<InkGraphItem, 'id' | 'x' | 'y'>,
    primaryExpression: string,
  ) => {
    const graphId = makeLocalId('graph');
    const offset = (activePage.graphs.length % 4) * 24;
    const graphX = Math.round(dims.width * 0.5 - graphInput.width / 2) + offset;
    const graphY = getVisibleInsertY(110, offset, graphInput.height);
    addGraph({
      ...graphInput,
      id: graphId,
      x: graphX,
      y: graphY,
    });

    const gen = generateVariationTableFromExpression(primaryExpression);
    if (gen.ok) {
      const vtId = makeLocalId('vt');
      const vtWidth = Math.min(dims.width - 48, Math.max(460, graphInput.width + 60));
      const vtHeight = Math.round(vtWidth * 0.44);
      const vtY = Math.min(
        Math.max(120, dims.height - vtHeight - 24),
        graphY + graphInput.height + 24,
      );
      addVariationTable({
        id: vtId,
        x: Math.max(24, Math.round(dims.width * 0.5 - vtWidth / 2)),
        y: vtY,
        width: vtWidth,
        height: vtHeight,
        mode: 'variation',
        color: graphInput.functions[0]?.color ?? '#111827',
        xLabel: 'x',
        derivativeLabel: "y'",
        valueLabel: 'y',
        xPoints: gen.xPoints,
        pointMarkers: gen.pointMarkers,
        intervalSigns: gen.intervalSigns,
        yValues: gen.yValues,
      });
      setActiveTool('select');
      setSelectedIds(new Set([graphId, vtId]));
      return;
    }

    setActiveTool('select');
    setSelectedIds(new Set([graphId]));
  };

  const insertImageBlobsIntoViewport = useCallback(
    async (files: readonly Blob[]) => {
      if (files.length === 0) return;
      const insertedIds: string[] = [];
      let idx = 0;
      for (const blob of files) {
        const imported = await importImageBlobToCanvasItem(blob);
        if (!imported) continue;
        const stagger = idx * 28;
        const id = makeLocalId('img');
        const targetX = Math.max(
          16,
          Math.min(
            dims.width - imported.width - 16,
            Math.round((dims.width - imported.width) / 2) + (idx % 3) * 18,
          ),
        );
        const targetY = getVisibleInsertY(140, stagger, imported.height);
        addImage({
          id,
          x: targetX,
          y: targetY,
          width: imported.width,
          height: imported.height,
          dataUrl: imported.dataUrl,
        });
        insertedIds.push(id);
        idx += 1;
      }
      if (insertedIds.length > 0) {
        setActiveTool('select');
        setSelectedIds(new Set(insertedIds));
      }
    },
    [addImage, dims.width, getVisibleInsertY],
  );

  const handleUploadCanvasImage = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;
    void insertImageBlobsIntoViewport(files);
  };

  const handleInsertVariationTable = (
    tableInput: Omit<InkVariationTableItem, 'id' | 'x' | 'y'>,
  ) => {
    const id = makeLocalId('vt');
    const offset = ((activePage.variationTables?.length ?? 0) % 4) * 26;
    addVariationTable({
      ...tableInput,
      id,
      x: Math.round(dims.width * 0.5 - tableInput.width / 2) + offset,
      y: getVisibleInsertY(160, offset, tableInput.height),
    });
    setActiveTool('select');
    setSelectedIds(new Set([id]));
  };

  const handleInsertIntegralVisual = (
    visualInput: Omit<InkIntegralVisualItem, 'id' | 'x' | 'y'>,
  ) => {
    const id = makeLocalId('intg');
    const offset = ((activePage.integralVisuals?.length ?? 0) % 4) * 26;
    addIntegralVisual({
      ...visualInput,
      id,
      x: Math.round(dims.width * 0.5 - visualInput.width / 2) + offset,
      y: getVisibleInsertY(165, offset, visualInput.height),
    });
    setActiveTool('select');
    setSelectedIds(new Set([id]));
  };

  const handleAlignUnifiedSelection = useCallback(
    (alignment: ObjectAlignmentKind) => {
      if (selectedIds.size < 2) return;
      commitPageMutation((page) => alignUnifiedSelectionOnPage(page, selectedIds, alignment));
    },
    [commitPageMutation, selectedIds],
  );

  const handleDistributeUnifiedSelection = useCallback(
    (axis: ObjectDistributeAxis) => {
      if (selectedIds.size < 3) return;
      commitPageMutation((page) => distributeUnifiedSelectionOnPage(page, selectedIds, axis));
    },
    [commitPageMutation, selectedIds],
  );

  const handleReorderObjectZOrder = useCallback(
    (objectId: string, action: VisualZOrderAction) => {
      commitPageMutation((page) => reorderVisualObjectZOrder(page, objectId, action));
    },
    [commitPageMutation],
  );

  const updateImageById = useCallback(
    (imageId: string, updater: (im: InkPage['images'][number]) => InkPage['images'][number]) => {
      commitPageMutation((page) => ({
        ...page,
        images: page.images.map((im) => (im.id === imageId ? updater(im) : im)),
      }));
    },
    [commitPageMutation],
  );

  const showClipboardNotice = useCallback((message: string) => {
    setClipboardToast(message);
    if (clipboardToastTimerRef.current !== null) {
      window.clearTimeout(clipboardToastTimerRef.current);
    }
    clipboardToastTimerRef.current = window.setTimeout(() => {
      setClipboardToast(null);
      clipboardToastTimerRef.current = null;
    }, 2200);
  }, []);

  const handleCopyMathObjectPng = useCallback(
    async (objectId: string) => {
      const res = await copyMathObjectPngToClipboard(activePage, objectId, {
        scale: 2,
        transparent: true,
        smartDarkBoard,
        imageCache: imageCacheRef.current,
      });
      if (!res.ok) return;
      showClipboardNotice(
        res.method === 'clipboard'
          ? 'Đã chép ảnh PNG 2× nền trong suốt (Ctrl+V để dán)'
          : 'Đã tải ảnh PNG 2× về máy',
      );
    },
    [activePage, showClipboardNotice, smartDarkBoard],
  );

  const handleDownloadMathObjectPng = useCallback(
    (objectId: string) => {
      const exported = exportMathObjectToPngDataUrl(activePage, objectId, {
        scale: 2,
        smartDarkBoard,
        imageCache: imageCacheRef.current,
      });
      if (exported) downloadMathObjectPng(exported);
    },
    [activePage, smartDarkBoard],
  );

  const handleExportLuink = useCallback(async () => {
    const json = await serializeNotebookToLuinkJson(activeNotebook);
    downloadLuinkFile(buildSafeLuinkFilename(activeNotebook.title), json);
  }, [activeNotebook]);

  const handleImportLuinkFile = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      void file.text().then(async (rawText) => {
        try {
          const parsedNb = await parseLuinkJsonToNotebook(rawText);
          importNotebookSnapshot(parsedNb, activeNotebook.folderId ?? null);
          setVisiblePageIndex(0);
        } catch {
          // Bỏ qua tệp không hợp lệ
        }
      });
    },
    [activeNotebook.folderId, importNotebookSnapshot],
  );

  const renderActivePageExportDataUrl = useCallback((): string | null => {
    const scale = 1.5;
    const offscreen = document.createElement('canvas');
    offscreen.width = Math.round(dims.width * scale);
    offscreen.height = Math.round(dims.height * scale);
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) {
      return canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
    }
    offCtx.setTransform(scale, 0, 0, scale, 0, 0);
    renderInkPageToCanvas(offCtx, {
      width: dims.width,
      height: dims.height,
      paper: activeNotebook.paper,
      page: activePage,
      imageCache: imageCacheRef.current,
      pdfAssetCache: pdfAssetCacheRef.current,
      skipScreenMathTexts: false,
    });
    return offscreen.toDataURL('image/png');
  }, [activeNotebook.paper, activePage, dims.height, dims.width]);

  const handleCopyGeoScenePng = useCallback(async () => {
    const res = await copyGeoScenePngToClipboard(activePage, {
      scale: 2,
      transparent: true,
      smartDarkBoard,
    });
    if (!res.ok) return;
    showClipboardNotice(
      res.method === 'clipboard'
        ? 'Đã chép hình dựng GeoGebra PNG 2× nền trong suốt (Ctrl+V để dán)'
        : 'Đã tải ảnh PNG 2× hình dựng GeoGebra về máy',
    );
  }, [activePage, showClipboardNotice, smartDarkBoard]);

  const handleExportPng = () => {
    const dataUrl = renderActivePageExportDataUrl();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${activeNotebook.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'bang-viet-toan'}-trang-${activeNotebook.activePageIndex + 1}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyPagePng = async () => {
    const dataUrl = renderActivePageExportDataUrl();
    if (!dataUrl) return;
    const canWrite =
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined';
    if (canWrite) {
      try {
        const comma = dataUrl.indexOf(',');
        const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'image/png' });
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showClipboardNotice('Đã chép ảnh PNG trang hiện tại vào Clipboard (Ctrl+V để dán)');
        return;
      } catch {
        // Rơi về tải file PNG nếu trình duyệt chặn quyền Clipboard
      }
    }
    handleExportPng();
    showClipboardNotice('Đã tải ảnh PNG trang hiện tại về máy');
  };

  const handleExportNotebookPdf = async (cfg?: PdfExportExecutionConfig) => {
    if (isExportingPdf || activeNotebook.pages.length === 0) return;
    setIsExportingPdf(true);
    setPdfExportProgress({
      current: 1,
      total: cfg?.pageIndices?.length ?? activeNotebook.pages.length,
    });
    try {
      const loadImage = async (id: string, rawUrl: string): Promise<void> => {
        const existing = imageCacheRef.current.get(id);
        if (existing && existing.complete && existing.naturalWidth > 0) {
          return;
        }
        const resolvedUrl = await resolveMediaDataUrl(rawUrl);
        if (!resolvedUrl) return;
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            imageCacheRef.current.set(id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = resolvedUrl;
        });
      };

      const pdfBytes = await exportNotebookToPdfBytes({
        notebook: activeNotebook,
        imageCache: imageCacheRef.current,
        scale: cfg?.scale ?? 1.5,
        pageIndices: cfg?.pageIndices,
        smartDarkBoard: cfg?.smartDarkBoard ?? false,
        includeFooterPageNumbers: cfg?.includeFooterPageNumbers ?? false,
        onProgress: (current, total) => setPdfExportProgress({ current, total }),
        preloadPageImages: async (pg) => {
          const tasks: Promise<void>[] = pg.images.map((im) => loadImage(im.id, im.dataUrl));
          if (pg.worksheetBackground) {
            tasks.push(loadImage(pg.worksheetBackground.id, pg.worksheetBackground.dataUrl));
          }
          if (tasks.length > 0) await Promise.all(tasks);
        },
      });

      const safeTitle =
        activeNotebook.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'vo-toan-hoc';
      downloadPdfFile(pdfBytes, `${safeTitle}.pdf`);
      setPdfExportModalOpen(false);
    } finally {
      setIsExportingPdf(false);
      setPdfExportProgress(null);
    }
  };

  const handleCanvasDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    setIsFileDragOver(false);
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length === 0) return;
    e.preventDefault();
    const pdfFile = files.find(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (pdfFile) {
      setDroppedPdfFile(pdfFile);
      setPdfImportModalOpen(true);
      return;
    }
    const imgFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imgFiles.length > 0) {
      void insertImageBlobsIntoViewport(imgFiles);
    }
  };

  const toggleZenMode = useCallback(() => {
    setInkZenMode(!isInkZenMode);
  }, [isInkZenMode, setInkZenMode]);

  const scrollToPageIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(activeNotebook.pages.length - 1, index));
      selectPage(clamped);
      setVisiblePageIndex(clamped);
      window.requestAnimationFrame(() => {
        const el = pageWrapperRefs.current.get(clamped);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    },
    [activeNotebook.pages.length, selectPage],
  );

  // Đồng bộ số trang hiện tại khi người dùng cuộn dọc qua nhiều trang
  const scrollTrackRafRef = useRef<number | null>(null);
  const handleViewportScroll = useCallback(() => {
    if (scrollTrackRafRef.current !== null) return;
    scrollTrackRafRef.current = window.requestAnimationFrame(() => {
      scrollTrackRafRef.current = null;
      const vp = scrollViewportRef.current;
      if (!vp || activeNotebook.pages.length <= 1) return;
      const vpRect = vp.getBoundingClientRect();
      const vpCenterY = vpRect.top + vpRect.height * 0.42;
      let bestIdx = visiblePageIndex;
      let bestDist = Number.POSITIVE_INFINITY;
      pageWrapperRefs.current.forEach((node, idx) => {
        const r = node.getBoundingClientRect();
        const centerY = (r.top + r.bottom) / 2;
        const dist = Math.abs(centerY - vpCenterY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      if (bestIdx !== visiblePageIndex) {
        setVisiblePageIndex(bestIdx);
      }
    });
  }, [activeNotebook.pages.length, visiblePageIndex]);

  const togglePopover = (key: OpenPopoverKey) => {
    setOpenPopover((prev) => (prev === key ? null : key));
  };

  const selectedSolid = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    return activePage.solids3d.find((s) => s.id === onlyId) ?? null;
  }, [activePage.solids3d, selectedIds]);

  const editingSolid = useMemo(() => {
    if (!editingSolidId) return null;
    return activePage.solids3d.find((s) => s.id === editingSolidId) ?? null;
  }, [activePage.solids3d, editingSolidId]);

  const selectedTable = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    return (activePage.variationTables ?? []).find((t) => t.id === onlyId) ?? null;
  }, [activePage.variationTables, selectedIds]);

  const editingTable = useMemo(() => {
    if (!editingTableId) return null;
    return (activePage.variationTables ?? []).find((t) => t.id === editingTableId) ?? null;
  }, [activePage.variationTables, editingTableId]);

  const selectedGraph = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    return activePage.graphs.find((g) => g.id === onlyId) ?? null;
  }, [activePage.graphs, selectedIds]);

  const editingGraph = useMemo(() => {
    if (!editingGraphId) return null;
    return activePage.graphs.find((g) => g.id === editingGraphId) ?? null;
  }, [activePage.graphs, editingGraphId]);

  const selectedIntegralVisual = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    return (activePage.integralVisuals ?? []).find((iv) => iv.id === onlyId) ?? null;
  }, [activePage.integralVisuals, selectedIds]);

  const editingIntegralVisual = useMemo(() => {
    if (!editingIntegralId) return null;
    return (activePage.integralVisuals ?? []).find((iv) => iv.id === editingIntegralId) ?? null;
  }, [activePage.integralVisuals, editingIntegralId]);

  const liveIntegralVisual = useMemo(() => {
    if (!liveIntegralId) return null;
    return (activePage.integralVisuals ?? []).find((iv) => iv.id === liveIntegralId) ?? null;
  }, [activePage.integralVisuals, liveIntegralId]);

  const liveSolid3DItem = useMemo(() => {
    if (!liveSolid3DId) return null;
    return activePage.solids3d.find((s) => s.id === liveSolid3DId) ?? null;
  }, [activePage.solids3d, liveSolid3DId]);

  const liveGraphItem = useMemo(() => {
    if (!liveGraphId) return null;
    return activePage.graphs.find((g) => g.id === liveGraphId) ?? null;
  }, [activePage.graphs, liveGraphId]);

  const hasAnyLiveStage = Boolean(liveIntegralVisual || liveSolid3DItem || liveGraphItem);

  const selectedText = useMemo<InkTextItem | null>(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    return activePage.texts.find((t) => t.id === onlyId) ?? null;
  }, [activePage.texts, selectedIds]);

  const editingText = useMemo<InkTextItem | null>(() => {
    if (!editingTextId) return null;
    return activePage.texts.find((t) => t.id === editingTextId) ?? null;
  }, [activePage.texts, editingTextId]);

  const editingShape = useMemo<InkShapeItem | null>(() => {
    if (!editingShapeId) return null;
    return activePage.shapes.find((sh) => sh.id === editingShapeId) ?? null;
  }, [activePage.shapes, editingShapeId]);

  const croppingImage = useMemo(() => {
    if (!croppingImageId) return null;
    return activePage.images.find((im) => im.id === croppingImageId) ?? null;
  }, [activePage.images, croppingImageId]);

  const startShapeEndpointDrag = (
    shape: InkShapeItem,
    endpoint: 'p1' | 'p2',
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const basePage = activePage;
    const anchorX = endpoint === 'p1' ? shape.x2 : shape.x1;
    const anchorY = endpoint === 'p1' ? shape.y2 : shape.y1;
    const initMovingX = endpoint === 'p1' ? shape.x1 : shape.x2;
    const initMovingY = endpoint === 'p1' ? shape.y1 : shape.y2;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let changed = false;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / Math.max(0.2, zoom);
      const dy = (ev.clientY - startClientY) / Math.max(0.2, zoom);
      const rawX = Math.max(8, Math.min(dims.width - 8, initMovingX + dx));
      const rawY = Math.max(8, Math.min(dims.height - 8, initMovingY + dy));
      const constrained = constrainShapeDraftEnd(
        shape.kind,
        anchorX,
        anchorY,
        rawX,
        rawY,
        ev.shiftKey,
      );
      changed = true;
      setShapeMeasureHud({
        x: constrained.x2,
        y: constrained.y2,
        label: constrained.measureLabel,
      });
      updateActivePageLive((page) => ({
        ...page,
        shapes: page.shapes.map((sh) =>
          sh.id === shape.id
            ? endpoint === 'p1'
              ? { ...sh, x1: Math.round(constrained.x2), y1: Math.round(constrained.y2) }
              : { ...sh, x2: Math.round(constrained.x2), y2: Math.round(constrained.y2) }
            : sh,
        ),
      }));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setShapeMeasureHud(null);
      if (changed) {
        commitPageSnapshotToUndo(basePage);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const selectedResizable = useMemo(() => {
    if (selectedIds.size !== 1) return null;
    const onlyId = Array.from(selectedIds)[0];
    if (!onlyId) return null;

    const solid = activePage.solids3d.find((s) => s.id === onlyId);
    if (solid) {
      return {
        kind: 'solid3d' as const,
        id: solid.id,
        x: solid.x,
        y: solid.y,
        width: solid.width,
        height: solid.height,
      };
    }

    const table = (activePage.variationTables ?? []).find((t) => t.id === onlyId);
    if (table) {
      return {
        kind: 'variation' as const,
        id: table.id,
        x: table.x,
        y: table.y,
        width: table.width,
        height: table.height,
      };
    }

    const graph = activePage.graphs.find((g) => g.id === onlyId);
    if (graph) {
      return {
        kind: 'graph' as const,
        id: graph.id,
        x: graph.x,
        y: graph.y,
        width: graph.width,
        height: graph.height,
      };
    }

    const integral = (activePage.integralVisuals ?? []).find((iv) => iv.id === onlyId);
    if (integral) {
      return {
        kind: 'integral' as const,
        id: integral.id,
        x: integral.x,
        y: integral.y,
        width: integral.width,
        height: integral.height,
      };
    }

    const image = activePage.images.find((im) => im.id === onlyId);
    if (image) {
      return {
        kind: 'image' as const,
        id: image.id,
        x: image.x,
        y: image.y,
        width: image.width,
        height: image.height,
      };
    }

    const shape = activePage.shapes.find((sh) => sh.id === onlyId);
    if (shape) {
      const minX = Math.min(shape.x1, shape.x2);
      const minY = Math.min(shape.y1, shape.y2);
      const w = Math.max(24, Math.abs(shape.x2 - shape.x1));
      const h = Math.max(24, Math.abs(shape.y2 - shape.y1));
      return {
        kind: 'shape' as const,
        id: shape.id,
        x: minX,
        y: minY,
        width: w,
        height: h,
      };
    }

    return null;
  }, [
    activePage.graphs,
    activePage.images,
    activePage.integralVisuals,
    activePage.shapes,
    activePage.solids3d,
    activePage.variationTables,
    selectedIds,
  ]);

  const handleRotateSelectedSolid = (deltaYaw: number) => {
    if (!selectedSolid) return;
    commitPageMutation((page) => ({
      ...page,
      solids3d: page.solids3d.map((s) =>
        s.id === selectedSolid.id ? { ...s, yaw: (s.yaw + deltaYaw + 360) % 360 } : s,
      ),
    }));
  };

  // Khung biến đổi Lasso hợp nhất cho MỌI nhóm đối tượng (hoặc nét vẽ đơn/nhóm) -> chốt 1 mốc Undo
  const lassoBounds = useMemo(() => {
    if (selectedIds.size === 0) return null;
    if (selectedIds.size === 1 && (selectedResizable || selectedText)) return null;
    return computeUnifiedSelectionBounds(activePage, selectedIds, 8);
  }, [activePage, selectedIds, selectedResizable, selectedText]);

  const handleRecolorSelectedStrokes = useCallback(
    (color: string) => {
      if (selectedIds.size === 0) return;
      commitPageMutation((page) => recolorUnifiedSelectionOnPage(page, selectedIds, color));
    },
    [commitPageMutation, selectedIds],
  );

  const handleDuplicateSelectedStrokes = useCallback(() => {
    if (selectedIds.size === 0) return;
    const dup = duplicateUnifiedSelectionOnPage(activePage, selectedIds, { x: 24, y: 24 });
    if (!dup) return;
    commitPageMutation(() => dup.nextPage);
    setSelectedIds(new Set(dup.duplicatedIds));
  }, [activePage, commitPageMutation, selectedIds]);

  const handleCopySelection = useCallback(() => {
    const clip = extractClipboardFromSelection(activePage, selectedIds);
    if (!clip) return;
    inkClipboardRef.current = { payload: clip, sourcePageId: activePage.id, pasteCount: 0 };
    setHasInternalClipboard(true);
  }, [activePage, selectedIds]);

  const handleCutSelection = useCallback(() => {
    const clip = extractClipboardFromSelection(activePage, selectedIds);
    if (!clip) return;
    inkClipboardRef.current = { payload: clip, sourcePageId: activePage.id, pasteCount: 0 };
    setHasInternalClipboard(true);
    commitPageMutation((page) => deleteUnifiedSelectionOnPage(page, selectedIds));
    setSelectedIds(new Set());
  }, [activePage, commitPageMutation, selectedIds]);

  const handlePasteClipboard = useCallback(() => {
    const entry = inkClipboardRef.current;
    if (!entry) return;
    entry.pasteCount += 1;
    const samePage = entry.sourcePageId === activePage.id;
    const step = samePage ? entry.pasteCount * 24 : (entry.pasteCount - 1) * 20;
    let nextSel = new Set<string>();
    commitPageMutation((page) => {
      const { nextPage, pastedIds } = pasteClipboardOntoPage(page, entry.payload, {
        offset: { x: step, y: step },
      });
      nextSel = new Set(pastedIds);
      return nextPage;
    });
    setActiveTool('select');
    setSelectedIds(nextSel);
  }, [activePage.id, commitPageMutation]);

  const handleRotateUnifiedSelection = useCallback(
    (angleDeg: number) => {
      if (selectedIds.size === 0) return;
      commitPageMutation((page) => rotateUnifiedSelectionOnPage(page, selectedIds, angleDeg));
    },
    [commitPageMutation, selectedIds],
  );

  const handleSnapshotSelectionPng = useCallback(() => {
    if (!lassoBounds) return;
    const pad = 12;
    const cropX = Math.max(0, Math.floor(lassoBounds.minX - pad));
    const cropY = Math.max(0, Math.floor(lassoBounds.minY - pad));
    const cropW = Math.min(dims.width - cropX, Math.ceil(lassoBounds.width + pad * 2));
    const cropH = Math.min(dims.height - cropY, Math.ceil(lassoBounds.height + pad * 2));
    if (cropW < 4 || cropH < 4) return;

    const scale = 2;
    const offscreen = document.createElement('canvas');
    offscreen.width = Math.round(cropW * scale);
    offscreen.height = Math.round(cropH * scale);
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;

    offCtx.setTransform(scale, 0, 0, scale, -cropX * scale, -cropY * scale);
    renderInkPageToCanvas(offCtx, {
      width: dims.width,
      height: dims.height,
      paper: activeNotebook.paper,
      page: activePage,
      imageCache: imageCacheRef.current,
      pdfAssetCache: pdfAssetCacheRef.current,
      smartDarkBoard,
      skipScreenMathTexts: false,
    });

    const triggerDownload = (url: string) => {
      const link = document.createElement('a');
      link.href = url;
      link.download = `vung-chon-trang-${activeNotebook.activePageIndex + 1}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    const flashCopied = () => {
      setSnapshotCopied(true);
      window.setTimeout(() => setSnapshotCopied(false), 1600);
    };

    if (
      typeof offscreen.toBlob === 'function' &&
      typeof navigator !== 'undefined' &&
      typeof ClipboardItem !== 'undefined' &&
      navigator.clipboard?.write
    ) {
      offscreen.toBlob((blob) => {
        if (!blob) return;
        void navigator.clipboard
          .write([new ClipboardItem({ 'image/png': blob })])
          .then(flashCopied)
          .catch(() => {
            triggerDownload(offscreen.toDataURL('image/png'));
            flashCopied();
          });
      }, 'image/png');
    } else {
      triggerDownload(offscreen.toDataURL('image/png'));
      flashCopied();
    }
  }, [
    activeNotebook.activePageIndex,
    activeNotebook.paper,
    activePage,
    dims.height,
    dims.width,
    lassoBounds,
    smartDarkBoard,
  ]);

  const startLassoDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!lassoBounds) return;
    e.stopPropagation();
    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const init = lassoBounds;
    let latestBox: SelectionBoundingBox = init;
    setLassoTransformBox(init);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / zoom;
      const dy = (ev.clientY - startClientY) / zoom;
      latestBox = {
        minX: init.minX + dx,
        minY: init.minY + dy,
        maxX: init.maxX + dx,
        maxY: init.maxY + dy,
        width: init.width,
        height: init.height,
      };
      setLassoTransformBox(latestBox);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLassoTransformBox(null);
      const dx = latestBox.minX - init.minX;
      const dy = latestBox.minY - init.minY;
      if (Math.hypot(dx, dy) >= 1.5) {
        commitPageMutation((page) => translateUnifiedSelectionOnPage(page, selectedIds, dx, dy));
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startLassoCornerScale = (
    corner: 'nw' | 'ne' | 'sw' | 'se',
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (!lassoBounds) return;
    e.stopPropagation();
    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const init = lassoBounds;
    let latestBox: SelectionBoundingBox = init;
    setLassoTransformBox(init);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / zoom;
      const dy = (ev.clientY - startClientY) / zoom;
      const nextW = Math.max(18, init.width + (corner.includes('e') ? dx : -dx));
      const nextH = Math.max(18, init.height + (corner.includes('s') ? dy : -dy));
      const nextMinX = corner.includes('w') ? init.maxX - nextW : init.minX;
      const nextMinY = corner.includes('n') ? init.maxY - nextH : init.minY;
      latestBox = {
        minX: nextMinX,
        minY: nextMinY,
        maxX: nextMinX + nextW,
        maxY: nextMinY + nextH,
        width: nextW,
        height: nextH,
      };
      setLassoTransformBox(latestBox);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLassoTransformBox(null);
      if (
        Math.abs(latestBox.minX - init.minX) >= 1 ||
        Math.abs(latestBox.minY - init.minY) >= 1 ||
        Math.abs(latestBox.width - init.width) >= 1 ||
        Math.abs(latestBox.height - init.height) >= 1
      ) {
        commitPageMutation((page) =>
          scaleUnifiedSelectionOnPage(page, selectedIds, init, latestBox),
        );
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const applyResizedBox = useCallback(
    (box: {
      readonly id: string;
      readonly kind: 'solid3d' | 'graph' | 'variation' | 'integral' | 'image' | 'shape';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    }) => {
      commitPageMutation((page) => {
        if (box.kind === 'solid3d') {
          return {
            ...page,
            solids3d: page.solids3d.map((s) =>
              s.id === box.id
                ? {
                    ...s,
                    x: Math.round(box.x),
                    y: Math.round(box.y),
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  }
                : s,
            ),
          };
        }
        if (box.kind === 'variation') {
          return {
            ...page,
            variationTables: (page.variationTables ?? []).map((t) =>
              t.id === box.id
                ? {
                    ...t,
                    x: Math.round(box.x),
                    y: Math.round(box.y),
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  }
                : t,
            ),
          };
        }
        if (box.kind === 'integral') {
          return {
            ...page,
            integralVisuals: (page.integralVisuals ?? []).map((iv) =>
              iv.id === box.id
                ? {
                    ...iv,
                    x: Math.round(box.x),
                    y: Math.round(box.y),
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  }
                : iv,
            ),
          };
        }
        if (box.kind === 'graph') {
          return {
            ...page,
            graphs: page.graphs.map((g) =>
              g.id === box.id
                ? {
                    ...g,
                    x: Math.round(box.x),
                    y: Math.round(box.y),
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  }
                : g,
            ),
          };
        }
        if (box.kind === 'image') {
          return {
            ...page,
            images: page.images.map((im) =>
              im.id === box.id
                ? {
                    ...im,
                    x: Math.round(box.x),
                    y: Math.round(box.y),
                    width: Math.round(box.width),
                    height: Math.round(box.height),
                  }
                : im,
            ),
          };
        }
        return {
          ...page,
          shapes: page.shapes.map((sh) => {
            if (sh.id !== box.id) return sh;
            const oldMinX = Math.min(sh.x1, sh.x2);
            const oldMinY = Math.min(sh.y1, sh.y2);
            const oldSpanX = Math.abs(sh.x2 - sh.x1);
            const oldSpanY = Math.abs(sh.y2 - sh.y1);
            const mapX = (val: number) =>
              oldSpanX < 2
                ? box.x + box.width / 2
                : box.x + ((val - oldMinX) / oldSpanX) * box.width;
            const mapY = (val: number) =>
              oldSpanY < 2
                ? box.y + box.height / 2
                : box.y + ((val - oldMinY) / oldSpanY) * box.height;
            return {
              ...sh,
              x1: Math.round(mapX(sh.x1)),
              y1: Math.round(mapY(sh.y1)),
              x2: Math.round(mapX(sh.x2)),
              y2: Math.round(mapY(sh.y2)),
            };
          }),
        };
      });
    },
    [commitPageMutation],
  );

  const handleScaleSelected = (factor: number) => {
    if (!selectedResizable) return;
    const minSize =
      selectedResizable.kind === 'graph' ? 180 : selectedResizable.kind === 'shape' ? 32 : 110;
    const maxW = dims.width - 40;
    const maxH = dims.height - 40;
    const nextW = Math.min(maxW, Math.max(minSize, Math.round(selectedResizable.width * factor)));
    const nextH =
      selectedResizable.kind === 'solid3d'
        ? nextW
        : Math.min(maxH, Math.max(minSize, Math.round(selectedResizable.height * factor)));
    const cx = selectedResizable.x + selectedResizable.width / 2;
    const cy = selectedResizable.y + selectedResizable.height / 2;
    const nextX = Math.max(12, Math.min(dims.width - nextW - 12, Math.round(cx - nextW / 2)));
    const nextY = Math.max(12, Math.min(dims.height - nextH - 12, Math.round(cy - nextH / 2)));
    applyResizedBox({
      ...selectedResizable,
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
    });
  };

  const startCornerResize = (
    corner: 'nw' | 'ne' | 'sw' | 'se',
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (!selectedResizable) return;
    e.stopPropagation();
    e.preventDefault();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const init = { ...selectedResizable };
    const aspect = init.height / Math.max(1, init.width);
    const minSize = init.kind === 'graph' ? 180 : init.kind === 'shape' ? 32 : 110;
    const maxW = dims.width - 32;
    const maxH = dims.height - 32;

    let latestBox = { ...init };
    setResizingBox(latestBox);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / zoom;
      const dy = (ev.clientY - startClientY) / zoom;

      let nextW = init.width + (corner.includes('e') ? dx : -dx);
      let nextH = init.height + (corner.includes('s') ? dy : -dy);

      if (init.kind === 'solid3d') {
        const size = Math.min(maxW, Math.max(minSize, Math.round(Math.max(nextW, nextH))));
        nextW = size;
        nextH = size;
      } else if (init.kind === 'image') {
        nextW = Math.min(maxW, Math.max(minSize, Math.round(nextW)));
        nextH = Math.min(maxH, Math.max(minSize, Math.round(nextW * aspect)));
      } else {
        nextW = Math.min(maxW, Math.max(minSize, Math.round(nextW)));
        nextH = Math.min(maxH, Math.max(minSize, Math.round(nextH)));
      }

      const nextX = corner.includes('w') ? init.x + (init.width - nextW) : init.x;
      const nextY = corner.includes('n') ? init.y + (init.height - nextH) : init.y;

      latestBox = {
        ...init,
        x: Math.max(8, Math.min(dims.width - nextW - 8, nextX)),
        y: Math.max(8, Math.min(dims.height - nextH - 8, nextY)),
        width: nextW,
        height: nextH,
      };
      setResizingBox(latestBox);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setResizingBox(null);
      if (
        latestBox.x !== init.x ||
        latestBox.y !== init.y ||
        latestBox.width !== init.width ||
        latestBox.height !== init.height
      ) {
        applyResizedBox(latestBox);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      ref={pageHostRef}
      data-testid="math-ink-page"
      className={cn(
        'relative flex flex-col overflow-hidden text-[var(--text-main)] transition-colors',
        isInkZenMode ? 'h-[100dvh]' : 'h-[calc(100dvh-3rem)]',
        smartDarkBoard ? 'bg-[#0B0E14]' : 'bg-[var(--bg-shell)]',
      )}
    >
      <input
        ref={imageUploadRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleUploadCanvasImage}
        className="hidden"
        aria-label="Chèn ảnh vào bảng viết"
      />
      <input
        ref={luinkUploadRef}
        type="file"
        accept=".luink,.json,application/json"
        onChange={handleImportLuinkFile}
        className="hidden"
        aria-label="Mở tệp vở Bảng viết .luink"
      />

      <InkShortcutGuideModal
        open={shortcutGuideOpen}
        smartDarkBoard={smartDarkBoard}
        onClose={() => setShortcutGuideOpen(false)}
      />

      {/* NGĂN KÉO NỔI ≡ (Mặc định ĐÓNG, position: fixed, không làm co giãn canvas) */}
      <InkDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        folders={folders}
        notebooks={bucket.notebooks}
        activeNotebook={activeNotebook}
        onSelectNotebook={selectNotebook}
        onCreateNotebook={createNotebook}
        onRenameNotebook={renameNotebook}
        onDeleteNotebook={deleteNotebook}
        onMoveNotebook={moveNotebookToFolder}
        onCreateFolder={createFolder}
        onRenameFolder={renameFolder}
        onDeleteFolder={deleteFolder}
        paper={activeNotebook.paper}
        onUpdatePaper={updatePaperConfig}
        smartDarkBoard={smartDarkBoard}
        onToggleSmartDarkBoard={toggleSmartDarkBoard}
        isZenMode={isInkZenMode}
        onToggleZenMode={toggleZenMode}
        onInsertImage={() => imageUploadRef.current?.click()}
        pdfImportSlot={
          <button
            type="button"
            data-testid="drawer-import-pdf-btn"
            onClick={() => {
              setIsDrawerOpen(false);
              setDroppedPdfFile(null);
              setPdfImportModalOpen(true);
            }}
            className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--accent-os)]/40 bg-[var(--accent-os)]/8 px-3 text-xs font-semibold text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)]/14"
          >
            <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Nhập tệp PDF (tự luận / lề nháp phải)</span>
          </button>
        }
        onExportPng={handleExportPng}
        onCopyPagePng={() => void handleCopyPagePng()}
        onExportPdf={() => setPdfExportModalOpen(true)}
        isExportingPdf={isExportingPdf}
        onExportLuink={() => void handleExportLuink()}
        onImportLuink={() => luinkUploadRef.current?.click()}
        onOpenShortcutGuide={() => setShortcutGuideOpen(true)}
      />

      {/* THANH CÔNG CỤ NỔI 1 TẦNG */}
      <InkFloatingToolbar
        isDrawerOpen={isDrawerOpen}
        onToggleDrawer={() => setIsDrawerOpen((o) => !o)}
        canUndo={undoCount > 0}
        canRedo={redoCount > 0}
        onUndo={undo}
        onRedo={redo}
        penPresets={penPresets}
        activePenPreset={activePenPreset}
        onSelectPenPreset={(presetId) => {
          selectPenPreset(presetId);
          setActiveTool('pen');
        }}
        onUpdateActivePenPreset={updateActivePenPreset}
        inkMode={inkMode}
        onChangeInkMode={setInkMode}
        activeTool={activeTool}
        selectionMode={selectionMode}
        eraserMode={eraserMode}
        eraserSize={eraserSize}
        onSelectTool={(tool) => {
          setOpenPopover(null);
          setActiveTool(tool);
        }}
        onSelectLassoTool={() => {
          setOpenPopover(null);
          setSelectionMode('lasso');
          setActiveTool('select');
        }}
        onSelectSelectionMode={(mode) => {
          setOpenPopover(null);
          setSelectionMode(mode);
          setActiveTool('select');
        }}
        onSelectEraserMode={setEraserMode}
        onChangeEraserSize={setEraserSize}
        onClearActivePage={clearActivePage}
        activeMathPopover={
          openPopover === 'formula' ||
          openPopover === 'graph' ||
          openPopover === 'solid3d' ||
          openPopover === 'variation' ||
          openPopover === 'integral' ||
          openPopover === 'shapes'
            ? openPopover
            : null
        }
        onOpenMathTool={(kind) => {
          if (kind === 'geo') {
            setOpenPopover(null);
            setGeoPendingPts([]);
            setGeoPendingCurveId(null);
            setActiveTool((prev) => (prev === 'geo' ? 'pen' : 'geo'));
          } else if (kind === 'formula') {
            setEditingTextId(selectedText ? selectedText.id : null);
            togglePopover('formula');
          } else if (kind === 'graph') {
            setEditingGraphId(selectedGraph ? selectedGraph.id : null);
            togglePopover('graph');
          } else if (kind === 'solid3d') {
            setEditingSolidId(null);
            togglePopover('solid3d');
          } else if (kind === 'variation') {
            setEditingTableId(null);
            togglePopover('variation');
          } else if (kind === 'integral') {
            setEditingIntegralId(selectedIntegralVisual ? selectedIntegralVisual.id : null);
            togglePopover('integral');
          } else if (kind === 'shapes') {
            setEditingShapeId(null);
            togglePopover('shapes');
          } else if (kind === 'ruler') {
            setRuler((r) => ({ ...r, visible: !r.visible }));
          } else if (kind === 'curtain') {
            setCurtain((prev) =>
              prev === null
                ? {
                    mode: 'vertical',
                    y: Math.round(dims.height * 0.34),
                    x: Math.round(dims.width * 0.56),
                    spotlight: {
                      x: Math.round(dims.width * 0.16),
                      y: Math.round(dims.height * 0.18),
                      width: Math.round(dims.width * 0.68),
                      height: 220,
                    },
                  }
                : null,
            );
          }
        }}
        rulerVisible={ruler.visible}
        curtainActive={curtain !== null}
        isZenMode={isInkZenMode}
        onToggleZenMode={toggleZenMode}
        onToggleSmartDarkBoard={toggleSmartDarkBoard}
        onOpenShortcutGuide={() => setShortcutGuideOpen(true)}
        onInsertImage={() => imageUploadRef.current?.click()}
        smartDarkBoard={smartDarkBoard}
        spaceInsertSlot={
          <button
            type="button"
            data-testid="ink-space-cut-btn"
            aria-pressed={activeTool === 'space-cut'}
            aria-label="Chèn hoặc thu khoảng trống cắt lát PDF (Phím tắt S)"
            title="Chèn / thu khoảng trống (PdfSlice · kéo xuống mở khe, kéo lên thu khe · phím S)"
            onClick={() => {
              setOpenPopover(null);
              setActiveTool((prev) => (prev === 'space-cut' ? 'pen' : 'space-cut'));
            }}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
              activeTool === 'space-cut'
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'text-slate-200 hover:bg-slate-700/70'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
            )}
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </button>
        }
      />

      {/* HỘP THOẠI NHẬP PDF CLIENT-SIDE (nạp lười — chỉ tải khi mở hộp thoại) */}
      {pdfImportModalOpen && (
        <Suspense
          fallback={<MathInkPopoverFallback label="Đang tải trình nhập PDF" variant="modal" />}
        >
          <LazyPdfImportModal
            open={pdfImportModalOpen}
            initialFile={droppedPdfFile}
            basePageWidth={baseDims.width}
            onImported={(importedPages) => {
              addPagesWithPdfBackgrounds(importedPages);
              setPdfImportModalOpen(false);
              setDroppedPdfFile(null);
            }}
            onClose={() => {
              setPdfImportModalOpen(false);
              setDroppedPdfFile(null);
            }}
          />
        </Suspense>
      )}

      {pdfExportModalOpen && (
        <Suspense
          fallback={<MathInkPopoverFallback label="Đang mở hộp thoại xuất PDF" variant="modal" />}
        >
          <LazyPdfExportModal
            open={pdfExportModalOpen}
            notebookTitle={activeNotebook.title}
            totalPages={activeNotebook.pages.length}
            activePageIndex={activeNotebook.activePageIndex}
            currentSmartDarkBoard={smartDarkBoard}
            isExporting={isExportingPdf}
            progress={pdfExportProgress}
            onConfirmExport={(cfg) => void handleExportNotebookPdf(cfg)}
            onClose={() => {
              if (!isExportingPdf) setPdfExportModalOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* HỘP CÔNG CỤ TOÁN HỌC NEO RÌA PHẢI (Công thức / Đồ thị / Hình 3D / Bảng biến thiên — hỗ trợ thu gọn thành thanh tiêu đề) */}
      {openPopover === 'formula' && (
        <InkFormulaEditorPopover
          key={editingText?.id ?? 'new-formula'}
          initialItem={editingText}
          defaultColor={activePenPreset.color}
          smartDarkBoard={smartDarkBoard}
          onSave={(payload) => {
            if (editingText) {
              updateText(editingText.id, payload);
            } else {
              const id = makeLocalId('txt');
              const offset = (activePage.texts.length % 6) * 28;
              addText({
                id,
                x: Math.round(dims.width * 0.24) + (offset % 56),
                y: getVisibleInsertY(165, offset, 64),
                ...payload,
              });
              setActiveTool('select');
              setSelectedIds(new Set([id]));
            }
            setEditingTextId(null);
            setOpenPopover(null);
          }}
          onDelete={
            editingText
              ? () => {
                  deleteText(editingText.id);
                  setSelectedIds(new Set());
                  setEditingTextId(null);
                  setOpenPopover(null);
                }
              : undefined
          }
          onClose={() => {
            setEditingTextId(null);
            setOpenPopover(null);
          }}
        />
      )}

      {openPopover === 'solid3d' && (
        <Suspense fallback={<MathInkPopoverFallback label="Đang tải công cụ Hình 3D" />}>
          <LazySolid3DPopover
            key={editingSolid?.id ?? 'new-solid'}
            initialSolid={editingSolid}
            smartDarkBoard={smartDarkBoard}
            onInsert={handleInsertSolid3D}
            onUpdateExisting={(solidId, patch) => {
              updateSolid3D(solidId, patch);
              setEditingSolidId(null);
            }}
            onClose={() => {
              setEditingSolidId(null);
              setOpenPopover(null);
            }}
          />
        </Suspense>
      )}

      {openPopover === 'graph' && (
        <Suspense fallback={<MathInkPopoverFallback label="Đang tải trình vẽ đồ thị" />}>
          <LazyFunctionGraphPopover
            key={editingGraph?.id ?? 'new-graph'}
            initialGraph={editingGraph}
            smartDarkBoard={smartDarkBoard}
            onInsert={handleInsertGraph}
            onInsertWithVariationTable={handleInsertGraphWithVariationTable}
            onUpdateExisting={(graphId, patch) => {
              updateGraph(graphId, patch);
              setEditingGraphId(null);
            }}
            onClose={() => {
              setEditingGraphId(null);
              setOpenPopover(null);
            }}
          />
        </Suspense>
      )}

      {openPopover === 'integral' && (
        <Suspense fallback={<MathInkPopoverFallback label="Đang tải mô phỏng tích phân" />}>
          <LazyIntegralVisualizerPopover
            key={editingIntegralVisual?.id ?? 'new-integral'}
            initialItem={editingIntegralVisual}
            smartDarkBoard={smartDarkBoard}
            onInsert={handleInsertIntegralVisual}
            onUpdateExisting={(itemId, patch) => {
              updateIntegralVisual(itemId, patch);
              setEditingIntegralId(null);
            }}
            onClose={() => {
              setEditingIntegralId(null);
              setOpenPopover(null);
            }}
          />
        </Suspense>
      )}

      {openPopover === 'variation' && (
        <Suspense fallback={<MathInkPopoverFallback label="Đang tải bảng biến thiên" />}>
          <LazyVariationTablePopover
            key={editingTable?.id ?? 'new-vt'}
            initialTable={editingTable}
            smartDarkBoard={smartDarkBoard}
            onInsert={handleInsertVariationTable}
            onUpdateExisting={(tableId, patch) => {
              updateVariationTable(tableId, patch);
              setEditingTableId(null);
            }}
            onClose={() => {
              setEditingTableId(null);
              setOpenPopover(null);
            }}
          />
        </Suspense>
      )}

      {openPopover === 'shapes' && (
        <ShapeStudioPanel
          activeShape={activeShape}
          styleDraft={shapeStyleDraft}
          continuousDraw={shapeContinuousDraw}
          editingShape={editingShape}
          smartDarkBoard={smartDarkBoard}
          onSelectShape={(kind) => {
            setActiveShape(kind);
            setActiveTool('shape');
          }}
          onChangeStyleDraft={(patch) =>
            setShapeStyleDraft((prev) => ({
              ...prev,
              ...patch,
            }))
          }
          onToggleContinuousDraw={setShapeContinuousDraw}
          onUpdateEditingShape={(patch) => {
            if (!editingShape) return;
            commitPageMutation((page) => ({
              ...page,
              shapes: page.shapes.map((sh) =>
                sh.id === editingShape.id ? { ...sh, ...patch } : sh,
              ),
            }));
          }}
          onSelectTextTool={() => {
            setEditingShapeId(null);
            setActiveTool('text');
            setOpenPopover(null);
          }}
          onClose={() => {
            setEditingShapeId(null);
            setOpenPopover(null);
          }}
        />
      )}

      {/* THANH CÔNG CỤ DỰNG HÌNH ĐỘNG KIỂU GEOGEBRA (nạp lười khi bật chế độ Dựng hình) */}
      {activeTool === 'geo' && (
        <div className="pt-14">
          <Suspense
            fallback={<MathInkPopoverFallback label="Đang tải thanh dựng hình" variant="toolbar" />}
          >
            <LazyGeoGebraToolbar
              activeGeoTool={geoTool}
              onSelectGeoTool={(tool) => {
                setGeoTool(tool);
                setGeoPendingPts([]);
                setGeoPendingCurveId(null);
              }}
              lineStyle={geoLineStyle}
              onChangeLineStyle={setGeoLineStyle}
              color={geoColor}
              onChangeColor={setGeoColor}
              stepHint={geoStepHint}
              pendingCount={geoPendingPts.length + (geoPendingCurveId ? 1 : 0)}
              onCancelPending={() => {
                setGeoPendingPts([]);
                setGeoPendingCurveId(null);
                geoPressStartRef.current = null;
              }}
              onClosePolygon={closePendingGeoPolygon}
              selectedObject={selectedGeoObject}
              selectedCircleRadius={selectedCircleRadius}
              smartDarkBoard={smartDarkBoard}
              onUpdateSelected={(patch) => {
                if (geoSelectedId) updateGeoObject(geoSelectedId, patch);
              }}
              onDeleteSelected={() => {
                if (geoSelectedId) deleteGeoObject(geoSelectedId);
              }}
              hasGeoObjects={(activePage.geoObjects?.length ?? 0) > 0}
              onCopyGeoPng={() => void handleCopyGeoScenePng()}
              onExitGeoMode={() => {
                setGeoPendingPts([]);
                setGeoPendingCurveId(null);
                setGeoHoveredHit(null);
                setActiveTool('pen');
              }}
            />
          </Suspense>
        </div>
      )}

      {/* KHU VỰC VIẾT TRÀN VIỀN 100% CHIỀU RỘNG + CUỘN DỌC LIỀN MẠCH */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            ref={scrollViewportRef}
            data-testid="math-ink-scroll-viewport"
            onScroll={handleViewportScroll}
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes('Files')) {
                e.preventDefault();
                if (!isFileDragOver) setIsFileDragOver(true);
              }
            }}
            onDragLeave={(e) => {
              if (e.currentTarget === e.target) {
                setIsFileDragOver(false);
              }
            }}
            onDrop={handleCanvasDrop}
            className={cn(
              'os-thin-scrollbar relative flex-1 overflow-auto px-4 pb-24 sm:px-8',
              activeTool !== 'geo' ? 'pt-16' : 'pt-5',
            )}
          >
            {/* MÀN PHỦ DROPZONE TRỰC QUAN KHI KÉO-THẢ NHIỀU ẢNH ĐỀ BÀI HOẶC TỆP PDF */}
            {isFileDragOver && (
              <div
                data-testid="ink-file-dropzone-overlay"
                className="pointer-events-none sticky top-4 z-45 mx-auto mb-3 flex max-w-lg items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-[var(--accent-os)] bg-[var(--bg-workspace)]/95 px-5 py-3.5 text-xs font-semibold text-[var(--accent-os)] shadow-xl backdrop-blur-md"
              >
                <ImagePlus className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>Thả một hoặc nhiều ảnh đề bài / tệp PDF vào trang hiện tại</span>
              </div>
            )}
            {/* THẺ ĐỀ BÀI GHIM NỔI TỪ BÀI GIẢNG (Nháp trên Bảng viết ↗) */}
            {pinnedExercise && (
              <aside
                data-testid="ink-pinned-exercise-card"
                aria-label={`Đề bài đang nháp: ${pinnedExercise.exerciseLabel}`}
                className="sticky top-2 z-30 mx-auto mb-4 w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 shadow-lg backdrop-blur-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--accent-os)]/12 px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--accent-os)]">
                      {pinnedExercise.exerciseLabel}
                    </span>
                    <span className="truncate text-xs font-semibold text-[var(--text-main)]">
                      {pinnedExercise.exerciseTitle || pinnedExercise.lessonTitle}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="ink-handoff-mark-done-btn"
                      aria-pressed={pinnedExerciseStatus === 'done'}
                      onClick={() =>
                        setExerciseStatus(
                          pinnedExercise.lessonId,
                          pinnedExercise.exerciseId,
                          pinnedExerciseStatus === 'done' ? 'todo' : 'done',
                        )
                      }
                      className={cn(
                        'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition-colors',
                        pinnedExerciseStatus === 'done'
                          ? 'border-[#1B5E4A] bg-[#1B5E4A] text-white dark:border-[#52B394] dark:bg-[#1B5E4A]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#1B5E4A] hover:text-[#1B5E4A]',
                      )}
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        {pinnedExerciseStatus === 'done' ? 'Đã giải xong' : 'Đánh dấu đã giải'}
                      </span>
                    </button>

                    <Link
                      to={pinnedExercise.returnPath}
                      data-testid="ink-handoff-return-btn"
                      className="inline-flex h-6 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
                    >
                      <ArrowLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Quay lại bài giảng</span>
                    </Link>

                    <button
                      type="button"
                      data-testid="ink-handoff-collapse-btn"
                      onClick={() => setIsPinnedExerciseCollapsed((prev) => !prev)}
                      aria-expanded={!isPinnedExerciseCollapsed}
                      aria-label={isPinnedExerciseCollapsed ? 'Mở rộng đề bài' : 'Thu gọn đề bài'}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
                    >
                      {isPinnedExerciseCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      data-testid="ink-handoff-close-btn"
                      onClick={() => {
                        clearExerciseHandoff();
                        setPinnedExercise(null);
                      }}
                      aria-label="Đóng thẻ đề bài ghim"
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {!isPinnedExerciseCollapsed && (
                  <div
                    data-testid="ink-pinned-exercise-body"
                    className="os-thin-scrollbar max-h-44 overflow-y-auto px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-line text-[var(--text-main)]"
                  >
                    <InlineMathText text={pinnedExercise.promptText} />
                  </div>
                )}
              </aside>
            )}

            {/* Thanh thao tác nhanh khi chọn Điểm / Đường / Hình bằng con trỏ ngoài chế độ Dựng hình */}
            {activeTool === 'select' && selectedGeoObject && (
              <div
                data-testid="ink-geo-quick-bar"
                className="sticky top-2 z-20 mx-auto mb-3 flex w-fit flex-wrap items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 px-3 py-1.5 text-[12px] shadow-lg backdrop-blur-md"
              >
                <span className="font-semibold text-[var(--accent-os)]">
                  {selectedGeoObject.kind === 'geo-point'
                    ? 'Điểm'
                    : selectedGeoObject.kind === 'geo-line'
                      ? 'Đường / Đoạn'
                      : selectedGeoObject.kind === 'geo-conic'
                        ? 'Đường tròn / Elip'
                        : 'Đa giác'}
                </span>

                {selectedGeoObject.kind === 'geo-point' && (
                  <>
                    <input
                      type="text"
                      maxLength={8}
                      value={selectedGeoObject.label}
                      onChange={(e) =>
                        updateGeoObject(selectedGeoObject.id, { label: e.target.value })
                      }
                      className="h-7 w-14 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-center font-serif text-[12.5px] font-bold text-[var(--text-main)] italic outline-none focus:border-[var(--accent-os)]"
                      aria-label="Đổi tên điểm"
                      title="Đổi tên điểm (ví dụ A, B, M, H...)"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateGeoObject(selectedGeoObject.id, {
                          showLabel: selectedGeoObject.showLabel === false,
                        })
                      }
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-main)]"
                      title={
                        selectedGeoObject.showLabel === false ? 'Hiện tên điểm' : 'Ẩn tên điểm'
                      }
                    >
                      {selectedGeoObject.showLabel === false ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Tên</span>
                    </button>
                  </>
                )}

                {(selectedGeoObject.kind === 'geo-line' ||
                  selectedGeoObject.kind === 'geo-conic') && (
                  <button
                    type="button"
                    onClick={() =>
                      updateGeoObject(selectedGeoObject.id, {
                        style: selectedGeoObject.style === 'dashed' ? 'solid' : 'dashed',
                      })
                    }
                    className="inline-flex h-7 cursor-pointer items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[11.5px] font-medium text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]"
                    title="Chuyển nhanh giữa nét liền và nét đứt"
                  >
                    {selectedGeoObject.style === 'dashed' ? 'Nét đứt' : 'Nét liền'}
                  </button>
                )}

                <span className="h-4 w-px bg-[var(--border-hairline)]" />

                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('geo');
                    setGeoTool('move');
                  }}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-[11.5px] font-semibold text-blue-700 hover:bg-blue-100"
                  title="Mở thanh Dựng hình để dựng thêm vuông góc, trung điểm, đường tròn..."
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dựng hình</span>
                </button>

                <button
                  type="button"
                  data-testid="ink-geo-quick-delete"
                  onClick={() => {
                    deleteGeoObject(selectedGeoObject.id);
                    setSelectedIds(new Set());
                  }}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11.5px] font-semibold text-rose-700 hover:bg-rose-100"
                  title="Xóa đối tượng đang chọn (hoặc nhấn Delete)"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xóa</span>
                </button>
              </div>
            )}

            {/* Thanh nổi cho Bút Laser tự tan */}
            {activeTool === 'laser' && (
              <div
                data-testid="ink-laser-bar"
                className="sticky top-2 z-20 mx-auto mb-3 flex w-fit flex-wrap items-center gap-2 rounded-full border border-[#FF4D4F]/35 bg-[var(--bg-workspace)]/95 px-3.5 py-1.5 text-xs shadow-lg backdrop-blur-md dark:border-[#FF6B6B]/40"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#D9363E] dark:text-[#FF6B6B]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF4D4F] dark:bg-[#FF6B6B]" />
                  <span>Bút Laser tự tan (1.2s · phím L)</span>
                </span>
                <div className="flex items-center gap-1 border-l border-[var(--border-hairline)] pl-2">
                  {LASER_COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLaserColorPreset(opt.id)}
                      title={opt.label}
                      aria-label={`Màu tia laser: ${opt.label}`}
                      aria-pressed={laserColorPreset === opt.id}
                      style={{
                        backgroundColor:
                          opt.id === 'default'
                            ? isDarkHexColor(activeNotebook.paper.backgroundColor)
                              ? LASER_DARK_CORE_COLOR
                              : LASER_LIGHT_CORE_COLOR
                            : opt.swatch,
                      }}
                      className={cn(
                        'h-4 w-4 cursor-pointer rounded-full border border-white/60 transition-transform hover:scale-110 active:scale-95',
                        laserColorPreset === opt.id &&
                          'ring-2 ring-[var(--text-main)] ring-offset-1',
                      )}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTool('pen')}
                  className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium transition-colors hover:text-[var(--accent-os)]"
                >
                  Quay lại bút
                </button>
              </div>
            )}

            {/* Dải gợi ý công cụ đang bật (Bàn tay / Chèn chữ tại điểm click / Cắt lát khoảng trống) */}
            {(activeTool === 'pan' || activeTool === 'text' || activeTool === 'space-cut') && (
              <div
                data-testid="ink-tool-hint-bar"
                className="sticky top-2 z-20 mx-auto mb-3 flex w-fit flex-wrap items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 px-3.5 py-1.5 text-xs shadow-md backdrop-blur-md"
              >
                <span className="font-medium text-[var(--text-main)]">
                  {activeTool === 'pan'
                    ? 'Bàn tay kéo trang (H) — giữ chuột và kéo để trượt mặt giấy'
                    : activeTool === 'text'
                      ? 'Chèn chữ / Công thức (T) — bấm vào vị trí bất kỳ trên trang để viết'
                      : 'Cắt lát khoảng trống (S) — kéo xuống để mở khe làm bài, kéo lên để thu gọn'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTool('pen')}
                  className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium transition-colors hover:text-[var(--accent-os)]"
                >
                  Quay lại bút (Esc)
                </button>
              </div>
            )}

            {/* Thanh nổi thao tác nhanh khi đang chọn đối tượng (Di chuyển, Thu/Phóng, Xoay, Dựng hình 3D, Bảng biến thiên, Xóa) */}
            {selectedIds.size > 0 && !lassoBounds && (
              <div
                data-testid="ink-selection-bar"
                className="sticky top-2 z-20 mx-auto mb-3 flex w-fit flex-wrap items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 px-3.5 py-1.5 text-xs shadow-lg backdrop-blur-md"
              >
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-os)]">
                  Đang chọn {selectedIds.size} mục · Kéo để di chuyển
                </span>

                {selectedResizable && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-scale-down"
                      onClick={() => handleScaleSelected(0.85)}
                      title="Thu nhỏ đối tượng (-15%)"
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                      <span>Thu nhỏ</span>
                    </button>
                    <button
                      type="button"
                      data-testid="selected-scale-up"
                      onClick={() => handleScaleSelected(1.15)}
                      title="Phóng to đối tượng (+15%)"
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Phóng to</span>
                    </button>
                  </div>
                )}

                {selectedSolid && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-edit-solid-btn"
                      onClick={() => {
                        setEditingSolidId(selectedSolid.id);
                        setOpenPopover('solid3d');
                      }}
                      title="Đổi tên đỉnh, bật/tắt nhãn, thêm trung điểm / trọng tâm / đường cao"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#1D4F6E]/40 bg-[#F3F8FB] px-2 py-0.5 text-[10.5px] font-semibold text-[#1D4F6E] hover:bg-[#E4F0F7] dark:border-[#64A8D1]/35 dark:bg-[#131C22] dark:text-[#64A8D1]"
                    >
                      <Compass className="h-3 w-3" aria-hidden="true" />
                      <span>Chỉnh đỉnh / Dựng hình</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRotateSelectedSolid(-15)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                    >
                      <RotateCw className="h-3 w-3 -scale-x-100" aria-hidden="true" />
                      <span>-15°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRotateSelectedSolid(15)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      <span>+15°</span>
                    </button>
                  </div>
                )}

                {selectedTable && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-edit-vt-btn"
                      onClick={() => {
                        setEditingTableId(selectedTable.id);
                        setOpenPopover('variation');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8C5828]/40 bg-[#FDF8F3] px-2 py-0.5 text-[10.5px] font-semibold text-[#8C5828] hover:bg-[#F5EADC] dark:border-[#D4AF6A]/35 dark:bg-[#1D1813] dark:text-[#D4AF6A]"
                    >
                      <Table2 className="h-3 w-3" aria-hidden="true" />
                      <span>Chỉnh bảng</span>
                    </button>
                  </div>
                )}

                {selectedGraph && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-edit-graph-btn"
                      onClick={() => {
                        setEditingGraphId(selectedGraph.id);
                        setOpenPopover('graph');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#1B5E4A]/40 bg-[#F2F9F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#1B5E4A] hover:bg-[#E2F3EC] dark:border-[#52B394]/35 dark:bg-[#111F1A] dark:text-[#52B394]"
                    >
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      <span>Chỉnh đồ thị</span>
                    </button>
                  </div>
                )}

                {selectedIntegralVisual && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-live-integral-btn"
                      onClick={() => {
                        setOpenPopover(null);
                        setLiveIntegralId(selectedIntegralVisual.id);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      <span>Trình diễn</span>
                    </button>
                    <button
                      type="button"
                      data-testid="selected-edit-integral-btn"
                      onClick={() => {
                        setLiveIntegralId(null);
                        setEditingIntegralId(selectedIntegralVisual.id);
                        setOpenPopover('integral');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#0F766E]/40 bg-[#F0FDFA] px-2 py-0.5 text-[10.5px] font-semibold text-[#0F766E] hover:bg-[#CCFBF1] dark:border-[#2DD4BF]/35 dark:bg-[#0D211F] dark:text-[#5EEAD4]"
                    >
                      <span aria-hidden="true" className="font-serif text-xs leading-none italic">
                        ∫
                      </span>
                      <span>Chỉnh tích phân</span>
                    </button>
                  </div>
                )}

                {selectedText && (
                  <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                    <button
                      type="button"
                      data-testid="selected-edit-text-btn"
                      onClick={() => {
                        setEditingTextId(selectedText.id);
                        setOpenPopover('formula');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#6D28D9]/40 bg-[#F6F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#6D28D9] hover:bg-[#EDE7FE] dark:border-[#A78BFA]/35 dark:bg-[#191528] dark:text-[#C4B5FD]"
                    >
                      <Sigma className="h-3 w-3" aria-hidden="true" />
                      <span>Sửa công thức</span>
                    </button>
                    <button
                      type="button"
                      data-testid="selected-text-smaller"
                      onClick={() =>
                        updateText(selectedText.id, {
                          fontSize: Math.max(12, selectedText.fontSize - 3),
                        })
                      }
                      className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10.5px] hover:text-[var(--accent-os)]"
                    >
                      - Cỡ
                    </button>
                    <button
                      type="button"
                      data-testid="selected-text-larger"
                      onClick={() =>
                        updateText(selectedText.id, {
                          fontSize: Math.min(48, selectedText.fontSize + 3),
                        })
                      }
                      className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10.5px] hover:text-[var(--accent-os)]"
                    >
                      + Cỡ
                    </button>
                  </div>
                )}

                <div className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] pl-1.5">
                  <button
                    type="button"
                    data-testid="selected-copy-btn"
                    onClick={handleCopySelection}
                    title="Sao chép vào Clipboard nội bộ (Ctrl+C)"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Sao chép</span>
                  </button>
                  <button
                    type="button"
                    data-testid="selected-duplicate-btn"
                    onClick={handleDuplicateSelectedStrokes}
                    title="Nhân bản tại chỗ (Ctrl+D)"
                    className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-medium hover:text-[var(--accent-os)]"
                  >
                    Nhân bản
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="selected-delete-btn"
                  onClick={() => {
                    commitPageMutation((page) => deleteUnifiedSelectionOnPage(page, selectedIds));
                    setSelectedIds(new Set());
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#8F3D35] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#7A322B]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Xóa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  aria-label="Bỏ chọn"
                  className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* CUỘN DỌC LIỀN MẠCH NHIỀU TRANG (khoảng hở 20px, tọa độ cục bộ theo trang, render vùng nhìn ±1 trang) */}
            <div className="mx-auto flex w-fit flex-col items-center gap-5">
              {activeNotebook.pages.map((pg, pageIdx) => {
                const isCurrentActivePage = pageIdx === activeNotebook.activePageIndex;
                if (!isCurrentActivePage) {
                  return (
                    <div
                      key={pg.id}
                      ref={(el) => {
                        if (el) pageWrapperRefs.current.set(pageIdx, el);
                        else pageWrapperRefs.current.delete(pageIdx);
                      }}
                    >
                      <InkPassivePageCanvas
                        page={pg}
                        pageIndex={pageIdx}
                        width={getEffectivePageWidth(pg, activeNotebook.paper.orientation)}
                        height={getEffectivePageHeight(pg, activeNotebook.paper.orientation)}
                        zoom={zoom}
                        paper={activeNotebook.paper}
                        smartDarkBoard={smartDarkBoard}
                        isNearViewport={Math.abs(pageIdx - visiblePageIndex) <= 1}
                        imageCacheRef={imageCacheRef}
                        imageCacheTick={imageCacheTick}
                        pdfAssetCacheRef={pdfAssetCacheRef}
                        pdfAssetTick={pdfAssetTick}
                        onActivate={(idx) => {
                          selectPage(idx);
                          setVisiblePageIndex(idx);
                        }}
                      />
                    </div>
                  );
                }

                const activeLassoBox = lassoTransformBox ?? lassoBounds;

                return (
                  <div
                    key={pg.id}
                    ref={(el) => {
                      if (el) pageWrapperRefs.current.set(pageIdx, el);
                      else pageWrapperRefs.current.delete(pageIdx);
                    }}
                  >
                    <div
                      ref={paperBoxRef}
                      className="relative touch-none overflow-hidden rounded-lg border border-[var(--border-hairline)] shadow-[0_18px_46px_-22px_rgba(17,26,24,0.3)]"
                      style={{
                        width: Math.round(dims.width * zoom),
                        height: Math.round(dims.height * zoom),
                        backgroundColor: smartDarkBoard
                          ? SMART_DARK_BOARD_BG
                          : activeNotebook.paper.backgroundColor,
                      }}
                    >
                      {/* Lớp tĩnh (Static Layer): áp CSS transform mượt 60fps trong lúc đang zoom, vẽ lại vector sau 120ms */}
                      <canvas
                        ref={canvasRef}
                        data-testid="math-ink-canvas"
                        onPointerDown={handleCanvasPointerDown}
                        onPointerMove={handleCanvasPointerMove}
                        onPointerUp={handleCanvasPointerUp}
                        onPointerCancel={handleCanvasPointerUp}
                        onDoubleClick={(e) => {
                          const host = paperBoxRef.current ?? canvasRef.current;
                          if (!host) return;
                          const rect = host.getBoundingClientRect();
                          const x =
                            ((e.clientX - rect.left) / Math.max(1, rect.width)) * dims.width;
                          const y =
                            ((e.clientY - rect.top) / Math.max(1, rect.height)) * dims.height;
                          const hit = hitTestPageObjects(
                            activePage,
                            { x, y },
                            { includeStrokes: false },
                          );
                          if (hit) {
                            if (hit.kind === 'image') {
                              setSelectedIds(new Set([hit.id]));
                              setCroppingImageId(hit.id);
                            } else {
                              openInPlaceEditorForId(hit.id);
                            }
                          }
                        }}
                        onPointerLeave={() => {
                          if (
                            penHoverCursorRef.current !== null ||
                            spaceCutPreviewRef.current !== null
                          ) {
                            penHoverCursorRef.current = null;
                            spaceCutPreviewRef.current = null;
                            scheduleActiveLayerRender();
                          }
                          if (
                            activeTool === 'geo' ||
                            activeTool === 'select' ||
                            activeTool === 'pen'
                          ) {
                            setGeoHoveredHit(null);
                            setGeoCursor(null);
                          }
                        }}
                        style={
                          Math.abs(zoom - settledZoom) > 1e-4
                            ? {
                                width: dims.width * settledZoom,
                                height: dims.height * settledZoom,
                                transform: `scale(${zoom / settledZoom})`,
                                transformOrigin: '0 0',
                                willChange: 'transform',
                              }
                            : undefined
                        }
                        className={cn(
                          'block h-full w-full touch-none select-none',
                          (activeTool === 'pan' || isSpaceHeld) &&
                            'cursor-grab active:cursor-grabbing',
                          activeTool === 'pen' &&
                            !isSpaceHeld &&
                            (geoHoveredHit?.kind === 'point'
                              ? 'cursor-grab active:cursor-grabbing'
                              : 'cursor-crosshair'),
                          activeTool === 'shape' && !isSpaceHeld && 'cursor-crosshair',
                          activeTool === 'laser' && !isSpaceHeld && 'cursor-crosshair',
                          activeTool === 'space-cut' && !isSpaceHeld && 'cursor-row-resize',
                          activeTool === 'eraser' && !isSpaceHeld && 'cursor-none',
                          activeTool === 'select' &&
                            !isSpaceHeld &&
                            (geoHoveredHit
                              ? 'cursor-grab active:cursor-grabbing'
                              : selectionMode === 'lasso'
                                ? 'cursor-crosshair'
                                : 'cursor-default'),
                          activeTool === 'text' && !isSpaceHeld && 'cursor-text',
                          activeTool === 'geo' &&
                            !isSpaceHeld &&
                            (geoTool === 'move'
                              ? geoHoveredHit
                                ? 'cursor-grab active:cursor-grabbing'
                                : 'cursor-default'
                              : geoTool === 'eraser'
                                ? 'cursor-cell'
                                : 'cursor-crosshair'),
                        )}
                      />

                      {/* Lớp động (Active Stroke Layer): desynchronized 2D canvas, chỉ vẽ nét đang kéo, vùng Lasso & con trỏ bút hover */}
                      <canvas
                        ref={activeCanvasRef}
                        data-testid="math-ink-active-canvas"
                        className="pointer-events-none absolute inset-0 z-12 h-full w-full touch-none"
                      />

                      {/* Lớp phủ tia Laser trình chiếu 60fps (trong suốt, không chặn con trỏ) */}
                      <canvas
                        ref={laserCanvasRef}
                        data-testid="math-ink-laser-canvas"
                        className="pointer-events-none absolute inset-0 z-15 h-full w-full"
                      />

                      {/* Khung khoanh chọn Lasso: kéo dời, thu phóng 4 góc & thanh mini đổi màu / nhân bản / xóa */}
                      {activeLassoBox && (
                        <div
                          data-testid="ink-lasso-selection-box"
                          onPointerDown={startLassoDrag}
                          style={{
                            left: `${(activeLassoBox.minX / dims.width) * 100}%`,
                            top: `${(activeLassoBox.minY / dims.height) * 100}%`,
                            width: `${(Math.max(18, activeLassoBox.width) / dims.width) * 100}%`,
                            height: `${(Math.max(18, activeLassoBox.height) / dims.height) * 100}%`,
                          }}
                          className="absolute z-18 cursor-move rounded-md border-2 border-dashed border-[#2563EB] bg-[#2563EB]/6"
                        >
                          {/* Thanh mini nổi gọn trên khung chọn (tự lật xuống dưới nếu sát mép trên) */}
                          <div
                            data-testid="ink-lasso-mini-bar"
                            onPointerDown={(ev) => ev.stopPropagation()}
                            className={cn(
                              'absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 px-2 py-1 shadow-lg backdrop-blur-md',
                              activeLassoBox.minY < 56 ? '-bottom-11' : '-top-11',
                            )}
                          >
                            {LASSO_QUICK_COLORS.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                aria-label={`Đổi màu nét chọn sang ${hex}`}
                                title="Đổi màu nhanh"
                                onClick={() => handleRecolorSelectedStrokes(hex)}
                                style={{ backgroundColor: hex }}
                                className="h-4 w-4 cursor-pointer rounded-full border border-black/20 transition-transform hover:scale-120"
                              />
                            ))}
                            <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
                            <button
                              type="button"
                              data-testid="lasso-rotate-ccw-btn"
                              onClick={() => handleRotateUnifiedSelection(-15)}
                              title="Xoay nét & hình chọn -15°"
                              aria-label="Xoay vùng chọn -15 độ"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                            >
                              <RotateCw className="h-3.5 w-3.5 -scale-x-100" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-testid="lasso-rotate-cw-btn"
                              onClick={() => handleRotateUnifiedSelection(15)}
                              title="Xoay nét & hình chọn +15°"
                              aria-label="Xoay vùng chọn +15 độ"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                            >
                              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
                            {selectedIds.size >= 2 && (
                              <>
                                <button
                                  type="button"
                                  data-testid="align-selected-left"
                                  onClick={() => handleAlignUnifiedSelection('left')}
                                  title="Căn mép trái các đối tượng chọn"
                                  aria-label="Căn mép trái các đối tượng chọn"
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                >
                                  <AlignStartHorizontal
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  data-testid="align-selected-center-x"
                                  onClick={() => handleAlignUnifiedSelection('center-x')}
                                  title="Căn giữa ngang các đối tượng chọn"
                                  aria-label="Căn giữa ngang các đối tượng chọn"
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                >
                                  <AlignCenterHorizontal
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  data-testid="align-selected-right"
                                  onClick={() => handleAlignUnifiedSelection('right')}
                                  title="Căn mép phải các đối tượng chọn"
                                  aria-label="Căn mép phải các đối tượng chọn"
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                >
                                  <AlignEndHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  data-testid="align-selected-center-y"
                                  onClick={() => handleAlignUnifiedSelection('center-y')}
                                  title="Căn thẳng hàng dọc (giữa Y) các đối tượng chọn"
                                  aria-label="Căn giữa dọc các đối tượng chọn"
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                >
                                  <AlignCenterVertical className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                {selectedIds.size >= 3 && (
                                  <>
                                    <button
                                      type="button"
                                      data-testid="distribute-selected-horizontal"
                                      onClick={() => handleDistributeUnifiedSelection('horizontal')}
                                      title="Phân bố khoảng cách đều nhau theo chiều ngang"
                                      aria-label="Phân bố đều theo chiều ngang"
                                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                    >
                                      <AlignHorizontalSpaceAround
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                    <button
                                      type="button"
                                      data-testid="distribute-selected-vertical"
                                      onClick={() => handleDistributeUnifiedSelection('vertical')}
                                      title="Phân bố khoảng cách đều nhau theo chiều dọc"
                                      aria-label="Phân bố đều theo chiều dọc"
                                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                    >
                                      <AlignVerticalSpaceAround
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </>
                                )}
                                <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
                              </>
                            )}
                            <button
                              type="button"
                              data-testid="lasso-copy-btn"
                              onClick={handleCopySelection}
                              title="Sao chép cụm chọn sang trang khác (Ctrl+C)"
                              aria-label="Sao chép cụm chọn (Ctrl+C)"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-testid="lasso-cut-btn"
                              onClick={handleCutSelection}
                              title="Cắt cụm chọn (Ctrl+X)"
                              aria-label="Cắt cụm chọn (Ctrl+X)"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                            >
                              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-testid="lasso-duplicate-btn"
                              onClick={handleDuplicateSelectedStrokes}
                              title="Nhân bản cụm đang chọn (Ctrl+D)"
                              aria-label="Nhân bản cụm đang chọn (Ctrl+D)"
                              className="inline-flex h-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              data-testid="lasso-snapshot-btn"
                              onClick={handleSnapshotSelectionPng}
                              title={
                                snapshotCopied
                                  ? 'Đã sao chép ảnh vùng chọn!'
                                  : 'Chụp & sao chép vùng chọn thành ảnh PNG'
                              }
                              aria-label="Sao chép vùng chọn thành ảnh PNG"
                              className={cn(
                                'inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors',
                                snapshotCopied
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]',
                              )}
                            >
                              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-testid="lasso-delete-btn"
                              onClick={() => {
                                commitPageMutation((page) =>
                                  deleteUnifiedSelectionOnPage(page, selectedIds),
                                );
                                setSelectedIds(new Set());
                              }}
                              title="Xóa toàn bộ cụm đang chọn (Delete)"
                              aria-label="Xóa cụm đang chọn"
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#DC2626] hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            data-testid="lasso-handle-nw"
                            aria-label="Thu phóng vùng chọn góc trên trái"
                            onPointerDown={(ev) => startLassoCornerScale('nw', ev)}
                            className="absolute -top-2 -left-2 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-[#2563EB] shadow-sm"
                          />
                          <button
                            type="button"
                            data-testid="lasso-handle-ne"
                            aria-label="Thu phóng vùng chọn góc trên phải"
                            onPointerDown={(ev) => startLassoCornerScale('ne', ev)}
                            className="absolute -top-2 -right-2 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-white bg-[#2563EB] shadow-sm"
                          />
                          <button
                            type="button"
                            data-testid="lasso-handle-sw"
                            aria-label="Thu phóng vùng chọn góc dưới trái"
                            onPointerDown={(ev) => startLassoCornerScale('sw', ev)}
                            className="absolute -bottom-2 -left-2 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-white bg-[#2563EB] shadow-sm"
                          />
                          <button
                            type="button"
                            data-testid="lasso-handle-se"
                            aria-label="Thu phóng vùng chọn góc dưới phải"
                            onPointerDown={(ev) => startLassoCornerScale('se', ev)}
                            className="absolute -right-2 -bottom-2 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-[#2563EB] shadow-sm"
                          />
                        </div>
                      )}

                      {/* Nút hover góc trên phải thẻ Tích phân / Khối 3D / Đồ thị để vào ngay Chế độ Trình diễn 60fps */}
                      {activeTool === 'select' &&
                        !hasAnyLiveStage &&
                        (activePage.integralVisuals ?? []).map((iv) => (
                          <button
                            key={`live-trigger-${iv.id}`}
                            type="button"
                            data-testid={`integral-corner-live-btn-${iv.id}`}
                            onPointerDown={(ev) => ev.stopPropagation()}
                            onClick={() => {
                              setOpenPopover(null);
                              setSelectedIds(new Set([iv.id]));
                              setLiveIntegralId(iv.id);
                            }}
                            style={{
                              left: `${((iv.x + iv.width - 28) / dims.width) * 100}%`,
                              top: `${((iv.y + 3) / dims.height) * 100}%`,
                            }}
                            title="▶ Trình diễn chuyển động trực tiếp 60fps"
                            aria-label="Trình diễn chuyển động trực tiếp"
                            className="pointer-events-auto absolute z-15 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-emerald-600/85 text-white opacity-60 shadow-sm transition-all hover:scale-110 hover:opacity-100 print:hidden"
                          >
                            <Play className="h-2.5 w-2.5 translate-x-[0.5px]" aria-hidden="true" />
                          </button>
                        ))}

                      {/* Sân khấu trình diễn 60fps cục bộ cho Tích phân / Hình 3D / Đồ thị f(x) */}
                      {liveIntegralVisual && (
                        <IntegralLiveStageOverlay
                          key={liveIntegralVisual.id}
                          item={liveIntegralVisual}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          onCommitAndClose={(itemId, patch) => {
                            updateIntegralVisual(itemId, patch);
                            setLiveIntegralId(null);
                          }}
                        />
                      )}

                      {liveSolid3DItem && (
                        <Solid3DLiveStageOverlay
                          key={liveSolid3DItem.id}
                          item={liveSolid3DItem}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          onCommitAndClose={(itemId, patch) => {
                            updateSolid3D(itemId, patch);
                            setLiveSolid3DId(null);
                          }}
                        />
                      )}

                      {liveGraphItem && (
                        <GraphLiveStageOverlay
                          key={liveGraphItem.id}
                          item={liveGraphItem}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          onCommitAndClose={(itemId, patch) => {
                            updateGraph(itemId, patch);
                            setLiveGraphId(null);
                          }}
                        />
                      )}

                      {/* Huy hiệu đo trực tiếp khi đang kéo vẽ hoặc chỉnh đầu mút Hình 2D / Vectơ */}
                      {shapeMeasureHud && (
                        <div
                          data-testid="shape-live-measure-badge"
                          style={{
                            left: `${Math.min(92, Math.max(6, (shapeMeasureHud.x / dims.width) * 100))}%`,
                            top: `${Math.max(2, ((shapeMeasureHud.y - 26) / dims.height) * 100)}%`,
                          }}
                          className="pointer-events-none absolute z-25 -translate-x-1/2 rounded-full bg-[#17332C] px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-white shadow-md"
                        >
                          {shapeMeasureHud.label}
                        </div>
                      )}

                      {/* Nút mở khóa góc nhỏ cho các ảnh đề đang khóa làm nền (chỉ hiện khi ở chế độ Chọn V) */}
                      {activeTool === 'select' &&
                        activePage.images
                          .filter((im) => im.locked)
                          .map((im) => (
                            <button
                              key={`unlock-${im.id}`}
                              type="button"
                              data-testid={`locked-image-unlock-btn-${im.id}`}
                              onPointerDown={(ev) => ev.stopPropagation()}
                              onClick={() => {
                                updateImageById(im.id, (cur) => ({ ...cur, locked: false }));
                                setSelectedIds(new Set([im.id]));
                              }}
                              style={{
                                left: `${((im.x + im.width - 28) / dims.width) * 100}%`,
                                top: `${((im.y + 4) / dims.height) * 100}%`,
                              }}
                              title="Ảnh đang khóa làm nền · Bấm để mở khóa chỉnh sửa"
                              aria-label="Mở khóa ảnh nền"
                              className="pointer-events-auto absolute z-16 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/60 bg-slate-900/75 text-amber-300 opacity-75 shadow-sm transition-all hover:scale-110 hover:opacity-100 print:hidden"
                            >
                              <Unlock className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ))}

                      {/* Sân khấu cắt ảnh không phá hủy trực tiếp trên trang */}
                      {croppingImage && (
                        <InkImageCropOverlay
                          key={croppingImage.id}
                          image={croppingImage}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          onApplyCrop={(nextCrop: NormalizedImageCrop) => {
                            updateImageById(croppingImage.id, (cur) =>
                              applyNonDestructiveImageCrop(cur, nextCrop),
                            );
                            setCroppingImageId(null);
                          }}
                          onResetCrop={() => {
                            updateImageById(croppingImage.id, (cur) =>
                              resetNonDestructiveImageCrop(cur),
                            );
                            setCroppingImageId(null);
                          }}
                          onCancel={() => setCroppingImageId(null)}
                        />
                      )}

                      {/* Khung thu/phóng trực tiếp 4 góc (hoặc 2 tay nắm đầu-cuối cho vectơ/đoạn thẳng) + thanh mini */}
                      {(resizingBox ?? selectedResizable) &&
                        !hasAnyLiveStage &&
                        !croppingImage &&
                        (() => {
                          const box = resizingBox ?? selectedResizable!;
                          const canEditInPlace = Boolean(getEditableObjectKind(activePage, box.id));
                          const canExportPng =
                            box.kind === 'solid3d' ||
                            box.kind === 'graph' ||
                            box.kind === 'variation' ||
                            box.kind === 'integral' ||
                            box.kind === 'shape' ||
                            box.kind === 'image';
                          const selectedImageItem =
                            box.kind === 'image'
                              ? (activePage.images.find((im) => im.id === box.id) ?? null)
                              : null;
                          const selectedShapeObj =
                            box.kind === 'shape'
                              ? (activePage.shapes.find((sh) => sh.id === box.id) ?? null)
                              : null;
                          const is1DShape = Boolean(
                            selectedShapeObj && is1DDirectionalShape(selectedShapeObj.kind),
                          );
                          return (
                            <div
                              data-testid="ink-resize-frame"
                              style={{
                                left: `${(box.x / dims.width) * 100}%`,
                                top: `${(box.y / dims.height) * 100}%`,
                                width: `${(box.width / dims.width) * 100}%`,
                                height: `${(box.height / dims.height) * 100}%`,
                              }}
                              className={cn(
                                'pointer-events-none absolute z-10 rounded-md',
                                is1DShape
                                  ? 'border border-transparent'
                                  : 'border-2 border-dashed border-[var(--accent-os)]/75',
                              )}
                            >
                              {!resizingBox && (
                                <div
                                  data-testid="object-selection-mini-bar"
                                  onPointerDown={(ev) => ev.stopPropagation()}
                                  className={cn(
                                    'pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 px-2 py-1 shadow-lg backdrop-blur-md',
                                    box.y < 52 ? '-bottom-10' : '-top-10',
                                  )}
                                >
                                  {(box.kind === 'integral' ||
                                    box.kind === 'solid3d' ||
                                    box.kind === 'graph') && (
                                    <button
                                      type="button"
                                      data-testid="object-mini-live-btn"
                                      onClick={() => {
                                        setOpenPopover(null);
                                        if (box.kind === 'integral') setLiveIntegralId(box.id);
                                        else if (box.kind === 'solid3d') setLiveSolid3DId(box.id);
                                        else if (box.kind === 'graph') setLiveGraphId(box.id);
                                      }}
                                      title={
                                        box.kind === 'solid3d'
                                          ? 'Xoay 3D trực tiếp 60fps ngay trên trang'
                                          : box.kind === 'graph'
                                            ? 'Trượt tiếp tuyến x₀, tham số m & Pan/Zoom trực tiếp trên đồ thị'
                                            : 'Trình diễn chuyển động 60fps & xoay 3D trực tiếp trên trang'
                                      }
                                      className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-emerald-600 px-2 text-[11px] font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-95"
                                    >
                                      <Play className="h-3 w-3" aria-hidden="true" />
                                      <span>
                                        {box.kind === 'solid3d' ? 'Xoay 3D' : 'Trình diễn'}
                                      </span>
                                    </button>
                                  )}
                                  {selectedImageItem && (
                                    <>
                                      <button
                                        type="button"
                                        data-testid="object-mini-crop-btn"
                                        onClick={() => setCroppingImageId(selectedImageItem.id)}
                                        title="Cắt gọn ảnh trực tiếp trên trang (hoặc nhấp đúp)"
                                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-os)]/12 px-2 text-[11px] font-semibold whitespace-nowrap text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)] hover:text-white"
                                      >
                                        <Crop className="h-3 w-3" aria-hidden="true" />
                                        <span>Cắt</span>
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-blend-btn"
                                        aria-pressed={selectedImageItem.blendMode === 'paper-blend'}
                                        onClick={() =>
                                          updateImageById(selectedImageItem.id, (cur) => ({
                                            ...cur,
                                            blendMode:
                                              cur.blendMode === 'paper-blend'
                                                ? 'normal'
                                                : 'paper-blend',
                                          }))
                                        }
                                        title="Hòa trộn nền trắng đề bài vào giấy ô li / tự đảo nền tối trên Bảng tối"
                                        className={cn(
                                          'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold whitespace-nowrap transition-colors',
                                          selectedImageItem.blendMode === 'paper-blend'
                                            ? 'bg-[var(--accent-os)] text-white'
                                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]',
                                        )}
                                      >
                                        <Blend className="h-3 w-3" aria-hidden="true" />
                                        <span>Hòa trộn</span>
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-rotate90-btn"
                                        onClick={() =>
                                          updateImageById(selectedImageItem.id, (cur) =>
                                            rotateInkImageBy90(cur, 1),
                                          )
                                        }
                                        title="Xoay ảnh +90°"
                                        aria-label="Xoay ảnh 90 độ"
                                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                      >
                                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-flipx-btn"
                                        aria-pressed={Boolean(selectedImageItem.flipX)}
                                        onClick={() =>
                                          updateImageById(selectedImageItem.id, (cur) => ({
                                            ...cur,
                                            flipX: !cur.flipX,
                                          }))
                                        }
                                        title="Lật ngang ảnh"
                                        aria-label="Lật ngang ảnh"
                                        className={cn(
                                          'inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors',
                                          selectedImageItem.flipX
                                            ? 'bg-[var(--accent-os)]/15 text-[var(--accent-os)]'
                                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]',
                                        )}
                                      >
                                        <FlipHorizontal2
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-opacity-btn"
                                        onClick={() =>
                                          updateImageById(selectedImageItem.id, (cur) => {
                                            const curOp = cur.opacity ?? 1;
                                            const nextOp =
                                              curOp > 0.9 ? 0.68 : curOp > 0.5 ? 0.42 : 1;
                                            return { ...cur, opacity: nextOp };
                                          })
                                        }
                                        title="Đổi nhanh độ mờ ảnh (100% → 68% → 42%)"
                                        className="inline-flex h-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                      >
                                        {Math.round((selectedImageItem.opacity ?? 1) * 100)}%
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-lock-btn"
                                        onClick={() => {
                                          updateImageById(selectedImageItem.id, (cur) => ({
                                            ...cur,
                                            locked: true,
                                          }));
                                          setSelectedIds(new Set());
                                        }}
                                        title="Khóa ảnh làm nền để viết tay / Lasso bên trên không bị kéo lệch"
                                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-amber-600"
                                      >
                                        <Lock className="h-3 w-3" aria-hidden="true" />
                                        <span>Khóa nền</span>
                                      </button>
                                      <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
                                    </>
                                  )}
                                  {canEditInPlace && (
                                    <button
                                      type="button"
                                      data-testid="object-mini-edit-btn"
                                      onClick={() => openInPlaceEditorForId(box.id)}
                                      title="Sửa cấu hình đối tượng tại chỗ (hoặc nhấp đúp)"
                                      className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-os)]/12 px-2 text-[11px] font-semibold text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)] hover:text-white"
                                    >
                                      <Pencil className="h-3 w-3" aria-hidden="true" />
                                      <span>Sửa</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    data-testid="object-mini-z-front-btn"
                                    onClick={() => handleReorderObjectZOrder(box.id, 'front')}
                                    title="Đưa lên lớp trên cùng (Ctrl+])"
                                    aria-label="Đưa đối tượng lên lớp trên cùng"
                                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                  >
                                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    data-testid="object-mini-z-back-btn"
                                    onClick={() => handleReorderObjectZOrder(box.id, 'back')}
                                    title="Đẩy xuống lớp dưới cùng (Ctrl+[)"
                                    aria-label="Đẩy đối tượng xuống lớp dưới cùng"
                                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  {canExportPng && (
                                    <>
                                      <button
                                        type="button"
                                        data-testid="object-mini-copy-png-btn"
                                        onClick={() => void handleCopyMathObjectPng(box.id)}
                                        title="Chép ảnh PNG 2× nền trong suốt vào Clipboard (dán Ctrl+V vào Word/PPT)"
                                        aria-label="Chép ảnh PNG đối tượng vào Clipboard"
                                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                      >
                                        <ClipboardCopy className="h-3 w-3" aria-hidden="true" />
                                        <span>Chép PNG</span>
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="object-mini-export-png-btn"
                                        onClick={() => handleDownloadMathObjectPng(box.id)}
                                        title="Tải ảnh PNG sắc nét 2× DPI nền giấy riêng đối tượng này"
                                        aria-label="Tải ảnh PNG đối tượng đang chọn"
                                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                      >
                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    data-testid="object-mini-duplicate-btn"
                                    onClick={handleDuplicateSelectedStrokes}
                                    title="Nhân bản đối tượng (Ctrl+D)"
                                    aria-label="Nhân bản đối tượng (Ctrl+D)"
                                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-os)]"
                                  >
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    data-testid="object-mini-delete-btn"
                                    onClick={() => {
                                      commitPageMutation((page) =>
                                        deleteUnifiedSelectionOnPage(page, selectedIds),
                                      );
                                      setSelectedIds(new Set());
                                    }}
                                    title="Xóa đối tượng đang chọn (Delete)"
                                    aria-label="Xóa đối tượng đang chọn"
                                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#DC2626] hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                              {resizingBox && (
                                <div className="absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-[#17332C] px-1.5 py-0.5 font-mono text-[9.5px] whitespace-nowrap text-white shadow-sm">
                                  {Math.round(box.width)} × {Math.round(box.height)} px
                                </div>
                              )}
                              {is1DShape && selectedShapeObj ? (
                                <>
                                  <button
                                    type="button"
                                    data-testid="shape-endpoint-p1"
                                    aria-label="Kéo điểm đầu đoạn thẳng hoặc vectơ"
                                    title="Kéo điểm đầu (giữ Shift bắt góc 15°)"
                                    onPointerDown={(e) =>
                                      startShapeEndpointDrag(selectedShapeObj, 'p1', e)
                                    }
                                    style={{
                                      left: `${((selectedShapeObj.x1 - box.x) / Math.max(1, box.width)) * 100}%`,
                                      top: `${((selectedShapeObj.y1 - box.y) / Math.max(1, box.height)) * 100}%`,
                                    }}
                                    className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-125 active:cursor-grabbing"
                                  />
                                  <button
                                    type="button"
                                    data-testid="shape-endpoint-p2"
                                    aria-label="Kéo điểm cuối đoạn thẳng hoặc vectơ"
                                    title="Kéo điểm cuối (giữ Shift bắt góc 15°)"
                                    onPointerDown={(e) =>
                                      startShapeEndpointDrag(selectedShapeObj, 'p2', e)
                                    }
                                    style={{
                                      left: `${((selectedShapeObj.x2 - box.x) / Math.max(1, box.width)) * 100}%`,
                                      top: `${((selectedShapeObj.y2 - box.y) / Math.max(1, box.height)) * 100}%`,
                                    }}
                                    className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[#2563EB] shadow-md transition-transform hover:scale-125 active:cursor-grabbing"
                                  />
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    data-testid="resize-handle-nw"
                                    aria-label="Kéo góc trên trái để thu phóng"
                                    onPointerDown={(e) => startCornerResize('nw', e)}
                                    className="pointer-events-auto absolute -top-2 -left-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-125"
                                  />
                                  <button
                                    type="button"
                                    data-testid="resize-handle-ne"
                                    aria-label="Kéo góc trên phải để thu phóng"
                                    onPointerDown={(e) => startCornerResize('ne', e)}
                                    className="pointer-events-auto absolute -top-2 -right-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-125"
                                  />
                                  <button
                                    type="button"
                                    data-testid="resize-handle-sw"
                                    aria-label="Kéo góc dưới trái để thu phóng"
                                    onPointerDown={(e) => startCornerResize('sw', e)}
                                    className="pointer-events-auto absolute -bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-125"
                                  />
                                  <button
                                    type="button"
                                    data-testid="resize-handle-se"
                                    aria-label="Kéo góc dưới phải để thu phóng"
                                    onPointerDown={(e) => startCornerResize('se', e)}
                                    className="pointer-events-auto absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-125"
                                  />
                                </>
                              )}
                            </div>
                          );
                        })()}

                      {/* Lớp phủ công thức KaTeX & nhãn văn bản tương tác (chống bão Undo 60Hz khi kéo) */}
                      <InkTextOverlayLayer
                        texts={activePage.texts}
                        pageWidth={dims.width}
                        pageHeight={dims.height}
                        zoom={zoom}
                        selectedIds={selectedIds}
                        isInteractiveMode={activeTool === 'select' || activeTool === 'text'}
                        smartDarkBoard={smartDarkBoard}
                        onSelectSingle={(id) => setSelectedIds(new Set([id]))}
                        onEditFormula={(id) => {
                          setSelectedIds(new Set([id]));
                          setEditingTextId(id);
                          setOpenPopover('formula');
                        }}
                        onCommitMove={(id, nextX, nextY) => {
                          updateText(id, { x: nextX, y: nextY });
                        }}
                        onCycleBoxStyle={(id, nextStyle: InkTextBoxStyle) => {
                          updateText(id, { boxStyle: nextStyle });
                        }}
                        onCopyFormulaPng={(id) => {
                          void handleCopyMathObjectPng(id);
                        }}
                        onDuplicateFormula={(id) => {
                          const dup = duplicateUnifiedSelectionOnPage(activePage, new Set([id]), {
                            x: 24,
                            y: 24,
                          });
                          if (dup) {
                            commitPageMutation(() => dup.nextPage);
                            setSelectedIds(new Set(dup.duplicatedIds));
                          }
                        }}
                        onDeleteFormula={(id) => {
                          deleteText(id);
                          setSelectedIds(new Set());
                        }}
                      />

                      {/* Màn che bài giảng 3 chế độ (Rèm dọc / Che cột phải / Đèn rọi Spotlight · Alt+R) */}
                      {curtain !== null && (
                        <InkTeachingCurtain
                          curtain={curtain}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          onChange={setCurtain}
                          onClose={() => setCurtain(null)}
                        />
                      )}

                      {/* Hộp Công thức Toán học trực quan ngay tại vị trí vừa click (khi dùng công cụ Chữ / KaTeX) */}
                      {pendingTextBox && (
                        <div
                          style={{
                            left: `${Math.max(2, Math.min(48, (pendingTextBox.x / dims.width) * 100))}%`,
                            top: `${Math.max(2, Math.min(46, (pendingTextBox.y / dims.height) * 100))}%`,
                          }}
                          className="absolute z-30"
                        >
                          <InkFormulaEditorPopover
                            defaultColor={activePenPreset.color}
                            onSave={(payload) => {
                              const id = makeLocalId('txt');
                              addText({
                                id,
                                x: Math.round(pendingTextBox.x),
                                y: Math.round(pendingTextBox.y),
                                ...payload,
                              });
                              setPendingTextBox(null);
                              setSelectedIds(new Set([id]));
                            }}
                            onClose={() => setPendingTextBox(null)}
                          />
                        </div>
                      )}

                      {/* THƯỚC KẺ TƯƠNG TÁC TOÁN HỌC NÂNG CẤP (VẠCH CM, 2 TAY NẮM XOAY BẮT GÓC 15°, ĐO CHIỀU DÀI) */}
                      {ruler.visible && (
                        <InkCanvasRuler
                          ruler={ruler}
                          pageWidth={dims.width}
                          pageHeight={dims.height}
                          zoom={zoom}
                          smartDarkBoard={smartDarkBoard}
                          activeMeasuredPx={rulerMeasurePx}
                          activeArcSweepDeg={protractorArcDeg}
                          onChange={setRuler}
                          onClose={() => {
                            setRulerMeasurePx(null);
                            setProtractorArcDeg(null);
                            setRuler((r) => ({ ...r, visible: false }));
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Nút + Thêm trang gọn ở cuối dòng cuộn dọc liền mạch */}
              <button
                type="button"
                data-testid="continuous-add-page-btn"
                onClick={() => {
                  addPage();
                  setVisiblePageIndex(activeNotebook.pages.length);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-workspace)]/85 px-5 text-xs font-semibold text-[var(--text-secondary)] shadow-2xs transition-colors hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm trang mới</span>
              </button>
            </div>
          </div>

          {/* THANH NỔI GÓC DƯỚI PHẢI: VIÊN THUỐC TRANG (< Trang 1/n > + Trang) + ZOOM TỰ DO */}
          <div
            data-testid="ink-viewport-hud"
            className="pointer-events-none absolute right-4 bottom-4 z-30 flex items-center gap-2"
          >
            {/* Nút Dán nhanh Clipboard liên trang (chỉ hiện khi đã Sao chép / Cắt) */}
            {hasInternalClipboard && (
              <button
                type="button"
                data-testid="hud-paste-clipboard-btn"
                onClick={handlePasteClipboard}
                title="Dán cụm đối tượng đã sao chép vào trang hiện tại (Ctrl+V)"
                className="pointer-events-auto inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--accent-os)]/50 bg-[var(--bg-workspace)]/95 px-3 text-xs font-semibold text-[var(--accent-os)] shadow-lg backdrop-blur-md transition-transform hover:scale-103 active:scale-97"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dán vào trang (Ctrl+V)</span>
              </button>
            )}

            {/* Cụm Chuyển trang nhanh + bấm vào Trang 1/n để mở bảng quản lý / đảo thứ tự / xóa trang */}
            <div
              ref={pagesPillAnchorRef}
              className="pointer-events-auto relative flex items-center gap-0.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 p-1 shadow-lg backdrop-blur-md"
            >
              <button
                type="button"
                data-testid="hud-prev-page"
                onClick={() => {
                  if (activeNotebook.activePageIndex > 0) {
                    scrollToPageIndex(activeNotebook.activePageIndex - 1);
                  }
                }}
                disabled={activeNotebook.activePageIndex <= 0}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-35"
                title="Trang trước (PageUp)"
                aria-label="Trang trước"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="hud-pages-toggle"
                onClick={() => togglePopover('pages')}
                title="Bấm để mở danh sách trang, nhảy nhanh, đảo thứ tự hoặc xóa trang"
                aria-label="Mở bảng quản lý trang"
                className="min-w-[74px] cursor-pointer rounded-lg px-2 py-1 text-center font-mono text-[12px] font-semibold text-[var(--text-main)] select-none hover:bg-[var(--bg-surface)]"
              >
                Trang {Math.min(visiblePageIndex + 1, activeNotebook.pages.length)}/
                {activeNotebook.pages.length}
              </button>
              <button
                type="button"
                data-testid="hud-next-page"
                onClick={() => {
                  if (activeNotebook.activePageIndex < activeNotebook.pages.length - 1) {
                    scrollToPageIndex(activeNotebook.activePageIndex + 1);
                  }
                }}
                disabled={activeNotebook.activePageIndex >= activeNotebook.pages.length - 1}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-35"
                title="Trang sau (PageDown)"
                aria-label="Trang sau"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
              <button
                type="button"
                data-testid="hud-add-page"
                onClick={() => {
                  addPage();
                  setVisiblePageIndex(activeNotebook.pages.length);
                }}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-[var(--accent-os)] hover:bg-[var(--accent-os)]/10"
                title="Thêm trang mới vào cuối vở"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Trang</span>
              </button>

              {openPopover === 'pages' && (
                <ToolbarPopoverAnchor
                  anchorRef={pagesPillAnchorRef}
                  preferAlign="right"
                  preferPlacement="top"
                >
                  <div
                    data-testid="ink-pages-popover"
                    className="w-[312px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3 text-[var(--text-main)] shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold">
                        Danh sách trang ({activeNotebook.pages.length})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid="hud-pages-overview-btn"
                          onClick={() => {
                            setOpenPopover(null);
                            setPageOverviewOpen(true);
                          }}
                          title="Mở lưới quản lý toàn bộ trang (kéo thả đổi thứ tự, chèn trang)"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)] hover:text-[var(--accent-os)]"
                        >
                          <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                          <span>Lưới</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addPage();
                            setVisiblePageIndex(activeNotebook.pages.length);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-os)] px-2 py-0.5 text-[11px] font-semibold text-white"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Thêm</span>
                        </button>
                      </div>
                    </div>
                    <div className="os-thin-scrollbar max-h-[300px] space-y-1.5 overflow-y-auto pr-0.5">
                      {activeNotebook.pages.map((pg, idx) => {
                        const isActive = idx === activeNotebook.activePageIndex;
                        const count =
                          pg.strokes.length +
                          pg.shapes.length +
                          pg.solids3d.length +
                          pg.graphs.length +
                          (pg.variationTables?.length ?? 0) +
                          (pg.integralVisuals?.length ?? 0) +
                          (pg.geoObjects?.length ?? 0) +
                          pg.texts.length +
                          pg.images.length;
                        return (
                          <div
                            key={pg.id}
                            className={cn(
                              'flex items-center justify-between gap-2 rounded-xl border px-2 py-1.5',
                              isActive
                                ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/8'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                scrollToPageIndex(idx);
                                setOpenPopover(null);
                              }}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                            >
                              <InkPageThumbnailCanvas
                                page={pg}
                                paper={activeNotebook.paper}
                                smartDarkBoard={smartDarkBoard}
                              />
                              <span className="flex min-w-0 flex-col">
                                <span className="font-mono text-xs font-semibold">
                                  Trang {idx + 1}
                                </span>
                                <span className="text-[10.5px] text-[var(--text-muted)]">
                                  {count > 0 ? `${count} phần tử` : 'Trang trống'}
                                </span>
                              </span>
                            </button>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => reorderPage(idx, idx - 1)}
                                aria-label={`Đưa Trang ${idx + 1} lên trên`}
                                title="Đưa lên trên"
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] disabled:opacity-30"
                              >
                                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === activeNotebook.pages.length - 1}
                                onClick={() => reorderPage(idx, idx + 1)}
                                aria-label={`Đưa Trang ${idx + 1} xuống dưới`}
                                title="Đưa xuống dưới"
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] disabled:opacity-30"
                              >
                                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicatePageAt(idx)}
                                aria-label={`Nhân bản Trang ${idx + 1}`}
                                title="Nhân bản trang"
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-workspace)]"
                              >
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              </button>
                              {activeNotebook.pages.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => deletePage(idx)}
                                  aria-label={`Xóa Trang ${idx + 1}`}
                                  title="Xóa trang"
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </ToolbarPopoverAnchor>
              )}
            </div>

            {/* Cụm Zoom tự do 35%–300% + Popover mở hướng lên trên */}
            <div
              ref={zoomAnchorRef}
              data-testid="ink-zoom-control"
              className="pointer-events-auto relative flex items-center gap-0.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 p-1 shadow-lg backdrop-blur-md"
            >
              <button
                type="button"
                data-testid="ink-zoom-out"
                onClick={() => setZoom((z) => clampZoom(z - 0.1))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                title="Thu nhỏ (-10%, hoặc Ctrl + -)"
                aria-label="Thu nhỏ trang"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                data-testid="ink-zoom-input"
                aria-label="Tỉ lệ thu phóng trang (%)"
                value={zoomInputDraft ?? `${Math.round(zoom * 100)}%`}
                onFocus={(e) => {
                  setZoomInputDraft(String(Math.round(zoom * 100)));
                  e.currentTarget.select();
                }}
                onChange={(e) => setZoomInputDraft(e.target.value)}
                onBlur={() => {
                  if (zoomInputDraft !== null) {
                    const parsed = Number.parseInt(zoomInputDraft.replace(/[^\d]/g, ''), 10);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      setZoom(clampZoom(parsed / 100));
                    }
                    setZoomInputDraft(null);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (zoomInputDraft !== null) {
                      const parsed = Number.parseInt(zoomInputDraft.replace(/[^\d]/g, ''), 10);
                      if (Number.isFinite(parsed) && parsed > 0) {
                        setZoom(clampZoom(parsed / 100));
                      }
                      setZoomInputDraft(null);
                    }
                    e.currentTarget.blur();
                  } else if (e.key === 'Escape') {
                    setZoomInputDraft(null);
                    e.currentTarget.blur();
                  }
                }}
                className="h-7 w-[52px] rounded-md bg-transparent text-center font-mono text-[12.5px] font-semibold text-[var(--text-main)] outline-none focus:bg-[var(--bg-surface)] focus:ring-1 focus:ring-[var(--accent-os)]"
                title="Nhập tỉ lệ % tùy ý (35–300%) rồi nhấn Enter"
              />
              <button
                type="button"
                data-testid="ink-zoom-menu-btn"
                onClick={() => setOpenPopover((p) => (p === 'zoom' ? null : 'zoom'))}
                className="inline-flex h-7 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
                title="Tùy chỉnh tỉ lệ Zoom (thanh trượt, vừa chiều ngang, vừa trang)"
                aria-label="Mở bảng chọn tỉ lệ thu phóng"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="ink-zoom-in"
                onClick={() => setZoom((z) => clampZoom(z + 0.1))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                title="Phóng to (+10%, hoặc Ctrl + +)"
                aria-label="Phóng to trang"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
              <button
                type="button"
                data-testid="hud-shortcuts-btn"
                onClick={() => setShortcutGuideOpen(true)}
                title="Bảng tra cứu phím tắt & cử chỉ (?)"
                aria-label="Mở bảng tra cứu phím tắt"
                className="inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
              >
                <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {openPopover === 'zoom' && (
                <ToolbarPopoverAnchor
                  anchorRef={zoomAnchorRef}
                  preferAlign="right"
                  preferPlacement="top"
                >
                  <div
                    data-testid="ink-zoom-popover"
                    className="w-[268px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[12px] font-bold text-[var(--text-main)]">
                        Thu phóng trang giấy
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-[var(--accent-os)]">
                        {Math.round(zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="ink-zoom-slider"
                      min={35}
                      max={300}
                      step={5}
                      value={Math.round(zoom * 100)}
                      onChange={(e) => setZoom(clampZoom(Number(e.target.value) / 100))}
                      className="mb-3 w-full cursor-pointer accent-[var(--accent-os)]"
                      aria-label="Thanh trượt tỉ lệ thu phóng trang"
                    />
                    <div className="mb-2.5 grid grid-cols-3 gap-1.5">
                      {[0.5, 0.75, 1, 1.25, 1.5, 2, 2.5].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setZoom(preset);
                            setOpenPopover(null);
                          }}
                          className={`cursor-pointer rounded-lg border px-2 py-1 font-mono text-[12px] font-medium transition-colors ${
                            Math.abs(zoom - preset) < 0.02
                              ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]'
                          }`}
                        >
                          {Math.round(preset * 100)}%
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                      <button
                        type="button"
                        data-testid="ink-zoom-fit-width"
                        onClick={() => {
                          fitZoomToWidth();
                          setOpenPopover(null);
                        }}
                        className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]"
                      >
                        Vừa chiều ngang
                      </button>
                      <button
                        type="button"
                        data-testid="ink-zoom-fit-page"
                        onClick={() => {
                          fitZoomToPage();
                          setOpenPopover(null);
                        }}
                        className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]"
                      >
                        Vừa trọn trang
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] leading-snug text-[var(--text-muted)]">
                      Mẹo: Giữ{' '}
                      <kbd className="rounded bg-[var(--bg-surface)] px-1 font-mono">Ctrl</kbd> +
                      lăn chuột để zoom mượt; giữ{' '}
                      <kbd className="rounded bg-[var(--bg-surface)] px-1 font-mono">Space</kbd> +
                      kéo để di chuyển trang.
                    </p>
                  </div>
                </ToolbarPopoverAnchor>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL LƯỚI QUẢN LÝ TOÀN BỘ TRANG (KÉO THẢ SẮP XẾP & CHÈN TRANG TẠI VỊ TRÍ) */}
      <InkPageOverviewModal
        open={pageOverviewOpen}
        pages={activeNotebook.pages}
        activePageIndex={activeNotebook.activePageIndex}
        paper={activeNotebook.paper}
        smartDarkBoard={smartDarkBoard}
        onSelectPage={(idx) => scrollToPageIndex(idx)}
        onInsertPageAfter={(afterIdx) => {
          insertPageAt(afterIdx);
          setVisiblePageIndex(afterIdx + 1);
        }}
        onDuplicatePageAt={(idx) => {
          duplicatePageAt(idx);
          setVisiblePageIndex(idx + 1);
        }}
        onReorderPage={(fromIdx, toIdx) => reorderPage(fromIdx, toIdx)}
        onDeletePage={(idx) => deletePage(idx)}
        onClose={() => setPageOverviewOpen(false)}
      />

      {/* TOAST XÁC NHẬN SAO CHÉP PNG 2× VÀO CLIPBOARD */}
      {clipboardToast && (
        <div
          role="status"
          data-testid="ink-clipboard-toast"
          className="pointer-events-none fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0F172A]/92 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md print:hidden"
        >
          {clipboardToast}
        </div>
      )}
    </div>
  );
}

export default MathInkPage;
