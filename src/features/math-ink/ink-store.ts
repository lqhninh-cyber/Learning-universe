import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mergeInkBuckets } from '@/services/supabase/account-sync';
import { deleteMediaAsset, isInlineImageDataUrl, storeMediaDataUrl } from '@/utils/mediaDb';
import { safeStorage, STORAGE_KEYS } from '@/utils/safeStorage';
import { deleteAssets } from './inkAssetDb';
import {
  DEFAULT_PAPER_CONFIG,
  DEFAULT_PEN_PRESETS,
  type Ink3DSolidItem,
  type InkAlgebraDiagramItem,
  type InkFolder,
  type InkGraphItem,
  type InkImageItem,
  type InkNotebook,
  type InkPage,
  type InkPdfBackground,
  type InkShapeItem,
  type InkStroke,
  type InkTextItem,
  type InkVariationTableItem,
  type InkWorksheetBackground,
  type PaperConfig,
  type PenPreset,
} from './types';

export const INK_GUEST_ACCOUNT_KEY = 'guest';

export interface UserInkBucket {
  readonly folders: readonly InkFolder[];
  readonly notebooks: readonly InkNotebook[];
  readonly activeNotebookId: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlankInkPage(
  id?: string,
  worksheetBackground: InkWorksheetBackground | null = null,
): InkPage {
  return {
    id: id ?? makeId('page'),
    strokes: [],
    shapes: [],
    solids3d: [],
    graphs: [],
    variationTables: [],
    algebraDiagrams: [],
    geoObjects: [],
    texts: [],
    images: [],
    worksheetBackground,
  };
}

function normalizePage(page: InkPage): InkPage {
  if (
    Array.isArray(page.variationTables) &&
    Array.isArray(page.geoObjects) &&
    Array.isArray(page.algebraDiagrams)
  ) {
    return page;
  }
  return {
    ...page,
    variationTables: Array.isArray(page.variationTables) ? page.variationTables : [],
    algebraDiagrams: Array.isArray(page.algebraDiagrams) ? page.algebraDiagrams : [],
    geoObjects: Array.isArray(page.geoObjects) ? page.geoObjects : [],
    worksheetBackground: page.worksheetBackground ?? null,
  };
}

export interface PageHistoryEntry {
  readonly undo: readonly InkPage[];
  readonly redo: readonly InkPage[];
}

const MAX_TRACKED_PAGE_HISTORIES = 10;

function upsertPageHistory(
  history: Readonly<Record<string, PageHistoryEntry>>,
  pageId: string,
  entry: PageHistoryEntry,
): Readonly<Record<string, PageHistoryEntry>> {
  const next: Record<string, PageHistoryEntry> = {};
  const keys = Object.keys(history).filter((k) => k !== pageId);
  const startIdx = Math.max(0, keys.length - (MAX_TRACKED_PAGE_HISTORIES - 1));
  for (let i = startIdx; i < keys.length; i += 1) {
    const k = keys[i]!;
    const val = history[k];
    if (val) next[k] = val;
  }
  next[pageId] = entry;
  return next;
}

export const DEFAULT_INK_FOLDERS: readonly InkFolder[] = Object.freeze([
  {
    id: 'folder-hinh-hoc',
    name: 'Hình học không gian',
    parentId: null,
    color: '#1D4F6E',
    createdAt: '2026-11-22T00:00:00.000Z',
  },
  {
    id: 'folder-giai-tich',
    name: 'Giải tích & Đồ thị',
    parentId: null,
    color: '#1B5E4A',
    createdAt: '2026-11-22T00:00:00.000Z',
  },
  {
    id: 'folder-dai-so',
    name: 'Cấu trúc đại số',
    parentId: null,
    color: '#8C5828',
    createdAt: '2026-11-22T00:00:00.000Z',
  },
  {
    id: 'folder-giang-day',
    name: 'Giáo án & Bài tập',
    parentId: null,
    color: '#8F3D35',
    createdAt: '2026-11-22T00:00:00.000Z',
  },
]);

function createDefaultNotebook(folderId: string | null = 'folder-hinh-hoc'): InkNotebook {
  return {
    id: 'nb-default-math',
    title: 'Vở Toán — Nháp & Hình không gian',
    folderId,
    paper: { ...DEFAULT_PAPER_CONFIG },
    pages: [createBlankInkPage('page-initial-1')],
    activePageIndex: 0,
    updatedAt: '2026-11-22T00:00:00.000Z',
  };
}

const DEFAULT_NOTEBOOK_SINGLETON: InkNotebook = Object.freeze(createDefaultNotebook());
const FALLBACK_INK_BUCKET: UserInkBucket = Object.freeze({
  folders: DEFAULT_INK_FOLDERS,
  notebooks: Object.freeze([DEFAULT_NOTEBOOK_SINGLETON]),
  activeNotebookId: DEFAULT_NOTEBOOK_SINGLETON.id,
});

function createInitialBucket(): UserInkBucket {
  const nb = createDefaultNotebook();
  return {
    folders: [...DEFAULT_INK_FOLDERS],
    notebooks: [nb],
    activeNotebookId: nb.id,
  };
}

function normalizeBucket(raw: UserInkBucket | undefined): UserInkBucket {
  if (!raw) return createInitialBucket();
  const normalizedNotebooks =
    raw.notebooks.length > 0
      ? raw.notebooks.map((nb) => ({
          ...nb,
          pages: nb.pages.map(normalizePage),
        }))
      : [createDefaultNotebook()];
  return {
    folders: Array.isArray(raw.folders) ? raw.folders : [...DEFAULT_INK_FOLDERS],
    notebooks: normalizedNotebooks,
    activeNotebookId: raw.activeNotebookId,
  };
}

function ensureCorePenPresets(presets: readonly PenPreset[] | undefined): readonly PenPreset[] {
  const existing = Array.isArray(presets) && presets.length > 0 ? [...presets] : [];
  const requiredIds = ['pen-black', 'hl-amber', 'pen-dashed'] as const;
  let changed = existing.length === 0;
  for (const id of requiredIds) {
    if (!existing.some((p) => p.id === id)) {
      const fallback = DEFAULT_PEN_PRESETS.find((p) => p.id === id);
      if (fallback) {
        existing.push(fallback);
        changed = true;
      }
    }
  }
  return changed ? existing : (presets ?? DEFAULT_PEN_PRESETS);
}

export interface InkNotebookState {
  readonly activeAccountKey: string;
  readonly buckets: Readonly<Record<string, UserInkBucket>>;
  readonly penPresets: readonly PenPreset[];
  readonly activePenPresetId: string;
  readonly undoStack: readonly InkPage[];
  readonly redoStack: readonly InkPage[];
  readonly pageHistory: Readonly<Record<string, PageHistoryEntry>>;

  setActiveAccount: (userId: string | null) => void;
  migrateGuestInkToAccount: (userId: string) => number;
  mergeCloudInkBucket: (userId: string, cloudBucket: UserInkBucket) => void;

  // Quản lý thư mục đa cấp (Folders & Sub-folders)
  createFolder: (name: string, parentId?: string | null, color?: string) => InkFolder | null;
  renameFolder: (folderId: string, name: string) => void;
  deleteFolder: (folderId: string) => void;
  moveNotebookToFolder: (notebookId: string, folderId: string | null) => void;

  // Quản lý vở ghi chép
  selectNotebook: (notebookId: string) => void;
  createNotebook: (title?: string, folderId?: string | null) => InkNotebook;
  renameNotebook: (notebookId: string, title: string) => void;
  renameActiveNotebook: (title: string) => void;
  deleteNotebook: (notebookId: string) => void;
  importNotebookSnapshot: (notebook: InkNotebook, folderId?: string | null) => InkNotebook;

  // Quản lý trang vở & kiểu giấy
  updatePaperConfig: (patch: Partial<PaperConfig>) => void;
  selectPage: (index: number) => void;
  addPage: () => void;
  duplicateActivePage: () => void;
  deletePage: (index: number) => void;
  reorderPage: (fromIndex: number, toIndex: number) => void;
  clearActivePage: () => void;

  // Chỉnh sửa nội dung trên trang hiện tại
  commitPageMutation: (updater: (page: InkPage) => InkPage) => void;
  updateActivePageLive: (updater: (page: InkPage) => InkPage) => void;
  commitPageSnapshotToUndo: (previousPage: InkPage) => void;
  addStroke: (stroke: InkStroke) => void;
  addShape: (shape: InkShapeItem) => void;
  addSolid3D: (solid: Ink3DSolidItem) => void;
  updateSolid3D: (solidId: string, patch: Partial<Ink3DSolidItem>) => void;
  addGraph: (graph: InkGraphItem) => void;
  updateGraph: (graphId: string, patch: Partial<InkGraphItem>) => void;
  addVariationTable: (table: InkVariationTableItem) => void;
  updateVariationTable: (tableId: string, patch: Partial<InkVariationTableItem>) => void;
  addAlgebraDiagram: (diagram: InkAlgebraDiagramItem) => void;
  updateAlgebraDiagram: (diagramId: string, patch: Partial<InkAlgebraDiagramItem>) => void;
  setWorksheetBackground: (bg: InkWorksheetBackground | null) => void;
  addPagesWithWorksheets: (worksheets: readonly InkWorksheetBackground[]) => void;
  addPagesWithPdfBackgrounds: (
    pages: readonly {
      readonly pdfBackground: InkPdfBackground;
      readonly pageWidth: number;
      readonly pageHeight: number;
    }[],
  ) => void;
  addText: (text: InkTextItem) => void;
  updateText: (textId: string, patch: Partial<InkTextItem>) => void;
  deleteText: (textId: string) => void;
  addImage: (image: InkImageItem) => void;

  undo: () => void;
  redo: () => void;

  selectPenPreset: (presetId: string) => void;
  updateActivePenPreset: (patch: Partial<Omit<PenPreset, 'id'>>) => void;

  resetInkStore: () => void;
}

export function selectActiveInkBucket(state: InkNotebookState): UserInkBucket {
  return state.buckets[state.activeAccountKey] ?? FALLBACK_INK_BUCKET;
}

export function selectActiveInkFolders(state: InkNotebookState): readonly InkFolder[] {
  const bucket = state.buckets[state.activeAccountKey];
  if (!bucket || !Array.isArray(bucket.folders)) return DEFAULT_INK_FOLDERS;
  return bucket.folders;
}

export function selectActiveNotebook(state: InkNotebookState): InkNotebook {
  const bucket = selectActiveInkBucket(state);
  return (
    bucket.notebooks.find((nb) => nb.id === bucket.activeNotebookId) ??
    bucket.notebooks[0] ??
    DEFAULT_NOTEBOOK_SINGLETON
  );
}

export function selectActiveInkPage(state: InkNotebookState): InkPage {
  const nb = selectActiveNotebook(state);
  return nb.pages[nb.activePageIndex] ?? nb.pages[0] ?? DEFAULT_NOTEBOOK_SINGLETON.pages[0]!;
}

export function selectActivePenPreset(state: InkNotebookState): PenPreset {
  return (
    state.penPresets.find((p) => p.id === state.activePenPresetId) ??
    state.penPresets[0] ??
    DEFAULT_PEN_PRESETS[0]!
  );
}

export const useInkNotebookStore = create<InkNotebookState>()(
  persist(
    (set, get) => ({
      activeAccountKey: INK_GUEST_ACCOUNT_KEY,
      buckets: {},
      penPresets: DEFAULT_PEN_PRESETS,
      activePenPresetId: DEFAULT_PEN_PRESETS[0]!.id,
      undoStack: [],
      redoStack: [],
      pageHistory: {},

      setActiveAccount: (userId) => {
        const nextKey = userId?.trim() || INK_GUEST_ACCOUNT_KEY;
        set((state) =>
          state.activeAccountKey === nextKey
            ? state
            : { activeAccountKey: nextKey, undoStack: [], redoStack: [], pageHistory: {} },
        );
      },

      migrateGuestInkToAccount: (userId) => {
        const cleanId = userId.trim();
        if (!cleanId || cleanId === INK_GUEST_ACCOUNT_KEY) return 0;
        const state = get();
        const guest = state.buckets[INK_GUEST_ACCOUNT_KEY];
        if (!guest) return 0;

        // Kiểm tra xem Khách có vở viết tùy chỉnh hoặc đã vẽ/nhập nội dung lên vở mặc định không
        const modifiedNotebooks = guest.notebooks.filter((nb) => {
          if (nb.id !== 'nb-default-math') return true;
          return nb.pages.some(
            (pg) =>
              pg.strokes.length > 0 ||
              pg.shapes.length > 0 ||
              pg.solids3d.length > 0 ||
              pg.graphs.length > 0 ||
              (pg.variationTables?.length ?? 0) > 0 ||
              (pg.stamps?.length ?? 0) > 0 ||
              (pg.geoObjects?.length ?? 0) > 0 ||
              pg.texts.length > 0 ||
              pg.images.length > 0,
          );
        });

        if (modifiedNotebooks.length === 0) return 0;

        const target = normalizeBucket(state.buckets[cleanId]);
        const merged = mergeInkBuckets(target, {
          ...guest,
          notebooks: modifiedNotebooks,
        });

        const nextBuckets = { ...state.buckets, [cleanId]: merged };
        delete nextBuckets[INK_GUEST_ACCOUNT_KEY];
        set({ buckets: nextBuckets });
        return modifiedNotebooks.length;
      },

      mergeCloudInkBucket: (userId, cloudBucket) => {
        const cleanId = userId.trim();
        if (!cleanId || cleanId === INK_GUEST_ACCOUNT_KEY) return;
        set((state) => {
          const local = normalizeBucket(state.buckets[cleanId]);
          const normalizedCloud = normalizeBucket(cloudBucket);
          return {
            buckets: {
              ...state.buckets,
              [cleanId]: mergeInkBuckets(local, normalizedCloud),
            },
          };
        });
      },

      createFolder: (name, parentId = null, color = '#1D4F6E') => {
        const trimmed = name.trim();
        if (!trimmed) return null;

        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const folder: InkFolder = {
          id: makeId('folder'),
          name: trimmed,
          parentId: parentId ?? null,
          color,
          createdAt: new Date().toISOString(),
        };

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              folders: [...bucket.folders, folder],
            },
          },
        });
        return folder;
      },

      renameFolder: (folderId, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              folders: bucket.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)),
            },
          },
        });
      },

      deleteFolder: (folderId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const target = bucket.folders.find((f) => f.id === folderId);
        if (!target) return;

        // Gom tất cả thư mục con cháu để xóa sạch cây thư mục con, nhưng giữ nguyên vở (đẩy lên thư mục cha)
        const toRemove = new Set<string>([folderId]);
        let added = true;
        while (added) {
          added = false;
          for (const f of bucket.folders) {
            if (f.parentId && toRemove.has(f.parentId) && !toRemove.has(f.id)) {
              toRemove.add(f.id);
              added = true;
            }
          }
        }

        const fallbackFolderId = target.parentId ?? null;
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              folders: bucket.folders.filter((f) => !toRemove.has(f.id)),
              notebooks: bucket.notebooks.map((nb) =>
                nb.folderId && toRemove.has(nb.folderId)
                  ? { ...nb, folderId: fallbackFolderId }
                  : nb,
              ),
            },
          },
        });
      },

      moveNotebookToFolder: (notebookId, folderId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === notebookId ? { ...nb, folderId: folderId ?? null } : nb,
              ),
            },
          },
        });
      },

      selectNotebook: (notebookId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        if (!bucket.notebooks.some((n) => n.id === notebookId)) return;
        set({
          buckets: {
            ...state.buckets,
            [key]: { ...bucket, activeNotebookId: notebookId },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      createNotebook: (title, folderId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb = bucket.notebooks.find((n) => n.id === bucket.activeNotebookId);
        const resolvedFolderId =
          folderId !== undefined ? folderId : (activeNb?.folderId ?? bucket.folders[0]?.id ?? null);

        const nb: InkNotebook = {
          id: makeId('nb'),
          title: title?.trim() || `Vở ghi chép ${bucket.notebooks.length + 1}`,
          folderId: resolvedFolderId,
          paper: { ...DEFAULT_PAPER_CONFIG },
          pages: [createBlankInkPage()],
          activePageIndex: 0,
          updatedAt: new Date().toISOString(),
        };
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: [nb, ...bucket.notebooks],
              activeNotebookId: nb.id,
            },
          },
          undoStack: [],
          redoStack: [],
        });
        return nb;
      },

      renameNotebook: (notebookId, title) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === notebookId ? { ...nb, title: trimmed, updatedAt: nowIso } : nb,
              ),
            },
          },
        });
      },

      renameActiveNotebook: (title) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        get().renameNotebook(bucket.activeNotebookId, title);
      },

      deleteNotebook: (notebookId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const targetNb = bucket.notebooks.find((n) => n.id === notebookId);
        if (targetNb) {
          const assetIds = targetNb.pages
            .map((p) => p.pdfBackground?.assetId)
            .filter((id): id is string => Boolean(id));
          if (assetIds.length > 0) {
            void deleteAssets(assetIds);
          }
        }
        const remaining = bucket.notebooks.filter((n) => n.id !== notebookId);
        const nextList = remaining.length > 0 ? remaining : [createDefaultNotebook()];
        const nextActiveId =
          bucket.activeNotebookId === notebookId ? nextList[0]!.id : bucket.activeNotebookId;
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: nextList,
              activeNotebookId: nextActiveId,
            },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      importNotebookSnapshot: (imported, folderId) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();
        const newId = makeId('nb');
        const safePages =
          Array.isArray(imported.pages) && imported.pages.length > 0
            ? imported.pages.map((pg) =>
                normalizePage({
                  ...pg,
                  id: makeId('page'),
                }),
              )
            : [createBlankInkPage()];
        const nb: InkNotebook = {
          id: newId,
          title: (imported.title?.trim() || 'Vở Toán nhập từ tệp').slice(0, 120),
          folderId: folderId !== undefined ? folderId : (imported.folderId ?? null),
          paper: {
            ...DEFAULT_PAPER_CONFIG,
            ...(imported.paper ?? {}),
          },
          pages: safePages,
          activePageIndex: 0,
          updatedAt: nowIso,
        };
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: [nb, ...bucket.notebooks],
              activeNotebookId: nb.id,
            },
          },
          undoStack: [],
          redoStack: [],
          pageHistory: {},
        });
        return nb;
      },

      updatePaperConfig: (patch) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === bucket.activeNotebookId
                  ? { ...nb, paper: { ...nb.paper, ...patch }, updatedAt: nowIso }
                  : nb,
              ),
            },
          },
        });
      },

      selectPage: (index) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const clamped = Math.max(0, Math.min(activeNb.pages.length - 1, index));
        const prevPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;
        const nextPage = activeNb.pages[clamped] ?? activeNb.pages[0]!;

        const savedHistory = upsertPageHistory(state.pageHistory, prevPage.id, {
          undo: state.undoStack,
          redo: state.redoStack,
        });
        const targetEntry =
          nextPage.id === prevPage.id
            ? { undo: state.undoStack, redo: state.redoStack }
            : (savedHistory[nextPage.id] ?? { undo: [], redo: [] });

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === bucket.activeNotebookId ? { ...nb, activePageIndex: clamped } : nb,
              ),
            },
          },
          undoStack: targetEntry.undo,
          redoStack: targetEntry.redo,
          pageHistory: savedHistory,
        });
      },

      addPage: () => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const prevPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;
        const savedHistory = upsertPageHistory(state.pageHistory, prevPage.id, {
          undo: state.undoStack,
          redo: state.redoStack,
        });
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                const nextPages = [...nb.pages, createBlankInkPage()];
                return {
                  ...nb,
                  pages: nextPages,
                  activePageIndex: nextPages.length - 1,
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: [],
          redoStack: [],
          pageHistory: savedHistory,
        });
      },

      duplicateActivePage: () => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                const cur = nb.pages[nb.activePageIndex] ?? nb.pages[0]!;
                const copy: InkPage = { ...cur, id: makeId('page') };
                const nextPages = [...nb.pages];
                nextPages.splice(nb.activePageIndex + 1, 0, copy);
                return {
                  ...nb,
                  pages: nextPages,
                  activePageIndex: nb.activePageIndex + 1,
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      deletePage: (index) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb = bucket.notebooks.find((n) => n.id === bucket.activeNotebookId);
        const doomedPage = activeNb?.pages[index];
        if (doomedPage?.pdfBackground?.assetId) {
          const stillUsedElsewhere =
            activeNb?.pages.some(
              (p, i) =>
                i !== index && p.pdfBackground?.assetId === doomedPage.pdfBackground?.assetId,
            ) ?? false;
          if (!stillUsedElsewhere) {
            void deleteAssets([doomedPage.pdfBackground.assetId]);
          }
        }
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                const filtered = nb.pages.filter((_, i) => i !== index);
                const nextPages = filtered.length > 0 ? filtered : [createBlankInkPage()];
                const nextIdx = Math.min(nb.activePageIndex, nextPages.length - 1);
                return {
                  ...nb,
                  pages: nextPages,
                  activePageIndex: nextIdx,
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      reorderPage: (fromIndex, toIndex) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                if (
                  fromIndex < 0 ||
                  toIndex < 0 ||
                  fromIndex >= nb.pages.length ||
                  toIndex >= nb.pages.length ||
                  fromIndex === toIndex
                ) {
                  return nb;
                }
                const nextPages = [...nb.pages];
                const [moved] = nextPages.splice(fromIndex, 1);
                if (!moved) return nb;
                nextPages.splice(toIndex, 0, moved);
                let nextActive = nb.activePageIndex;
                if (nb.activePageIndex === fromIndex) {
                  nextActive = toIndex;
                } else if (fromIndex < nb.activePageIndex && toIndex >= nb.activePageIndex) {
                  nextActive = nb.activePageIndex - 1;
                } else if (fromIndex > nb.activePageIndex && toIndex <= nb.activePageIndex) {
                  nextActive = nb.activePageIndex + 1;
                }
                return {
                  ...nb,
                  pages: nextPages,
                  activePageIndex: nextActive,
                  updatedAt: nowIso,
                };
              }),
            },
          },
        });
      },

      clearActivePage: () => {
        get().commitPageMutation((page) => {
          const blank = createBlankInkPage(
            page.id,
            page.worksheetBackground?.locked ? page.worksheetBackground : null,
          );
          if (
            !page.pdfBackground &&
            page.pageWidth === undefined &&
            page.pageHeight === undefined
          ) {
            return blank;
          }
          return {
            ...blank,
            ...(page.pdfBackground ? { pdfBackground: page.pdfBackground } : {}),
            ...(page.pageWidth !== undefined ? { pageWidth: page.pageWidth } : {}),
            ...(page.pageHeight !== undefined ? { pageHeight: page.pageHeight } : {}),
          };
        });
      },

      commitPageMutation: (updater) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const currentPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;
        const nextPage = updater(currentPage);
        if (nextPage === currentPage) return;

        const nowIso = new Date().toISOString();
        const nextUndo = [...state.undoStack, currentPage].slice(-40);
        const nextHistory = upsertPageHistory(state.pageHistory, currentPage.id, {
          undo: nextUndo,
          redo: [],
        });

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== activeNb.id) return nb;
                return {
                  ...nb,
                  pages: nb.pages.map((p, idx) => (idx === nb.activePageIndex ? nextPage : p)),
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: nextUndo,
          redoStack: [],
          pageHistory: nextHistory,
        });
      },

      updateActivePageLive: (updater) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const currentPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;
        const nextPage = updater(currentPage);
        if (nextPage === currentPage) return;

        const nowIso = new Date().toISOString();
        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== activeNb.id) return nb;
                return {
                  ...nb,
                  pages: nb.pages.map((p, idx) => (idx === nb.activePageIndex ? nextPage : p)),
                  updatedAt: nowIso,
                };
              }),
            },
          },
        });
      },

      commitPageSnapshotToUndo: (previousPage) => {
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const currentPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;
        if (currentPage === previousPage) return;

        const nextUndo = [...state.undoStack, previousPage].slice(-40);
        const nextHistory = upsertPageHistory(state.pageHistory, currentPage.id, {
          undo: nextUndo,
          redo: [],
        });

        set({
          undoStack: nextUndo,
          redoStack: [],
          pageHistory: nextHistory,
        });
      },

      addStroke: (stroke) => {
        get().commitPageMutation((page) => ({
          ...page,
          strokes: [...page.strokes, stroke],
        }));
      },

      addShape: (shape) => {
        get().commitPageMutation((page) => ({
          ...page,
          shapes: [...page.shapes, shape],
        }));
      },

      addSolid3D: (solid) => {
        get().commitPageMutation((page) => ({
          ...page,
          solids3d: [...page.solids3d, solid],
        }));
      },

      updateSolid3D: (solidId, patch) => {
        get().commitPageMutation((page) => ({
          ...page,
          solids3d: page.solids3d.map((s) => (s.id === solidId ? { ...s, ...patch } : s)),
        }));
      },

      addGraph: (graph) => {
        get().commitPageMutation((page) => ({
          ...page,
          graphs: [...page.graphs, graph],
        }));
      },

      updateGraph: (graphId, patch) => {
        get().commitPageMutation((page) => ({
          ...page,
          graphs: page.graphs.map((g) => (g.id === graphId ? { ...g, ...patch } : g)),
        }));
      },

      addVariationTable: (table) => {
        get().commitPageMutation((page) => ({
          ...page,
          variationTables: [...(page.variationTables ?? []), table],
        }));
      },

      updateVariationTable: (tableId, patch) => {
        get().commitPageMutation((page) => ({
          ...page,
          variationTables: (page.variationTables ?? []).map((t) =>
            t.id === tableId ? { ...t, ...patch } : t,
          ),
        }));
      },

      addAlgebraDiagram: (diagram) => {
        get().commitPageMutation((page) => ({
          ...page,
          algebraDiagrams: [...(page.algebraDiagrams ?? []), diagram],
        }));
      },

      updateAlgebraDiagram: (diagramId, patch) => {
        get().commitPageMutation((page) => ({
          ...page,
          algebraDiagrams: (page.algebraDiagrams ?? []).map((d) =>
            d.id === diagramId ? { ...d, ...patch } : d,
          ),
        }));
      },

      setWorksheetBackground: (bg) => {
        const offloadedBg =
          bg && isInlineImageDataUrl(bg.dataUrl)
            ? { ...bg, dataUrl: storeMediaDataUrl(bg.dataUrl, `ink-ws-${bg.id}`) }
            : bg;
        get().commitPageMutation((page) => {
          if (!offloadedBg && page.worksheetBackground) {
            void deleteMediaAsset(page.worksheetBackground.dataUrl);
          }
          return {
            ...page,
            worksheetBackground: offloadedBg,
          };
        });
      },

      addPagesWithWorksheets: (worksheets) => {
        if (worksheets.length === 0) return;
        const offloadedList = worksheets.map((ws) =>
          isInlineImageDataUrl(ws.dataUrl)
            ? { ...ws, dataUrl: storeMediaDataUrl(ws.dataUrl, `ink-ws-${ws.id}`) }
            : ws,
        );
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                const current = nb.pages[nb.activePageIndex];
                const canReuseCurrent = current && !current.worksheetBackground;
                const [first, ...rest] = offloadedList;
                const updatedPages = [...nb.pages];
                let insertIdx = nb.activePageIndex;

                if (canReuseCurrent && first) {
                  updatedPages[nb.activePageIndex] = {
                    ...current,
                    worksheetBackground: first,
                  };
                  const extraPages = rest.map((ws) => createBlankInkPage(undefined, ws));
                  updatedPages.splice(nb.activePageIndex + 1, 0, ...extraPages);
                } else {
                  const newPages = offloadedList.map((ws) => createBlankInkPage(undefined, ws));
                  insertIdx = nb.activePageIndex + 1;
                  updatedPages.splice(insertIdx, 0, ...newPages);
                }

                return {
                  ...nb,
                  pages: updatedPages,
                  activePageIndex: insertIdx,
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      addPagesWithPdfBackgrounds: (pdfPages) => {
        if (pdfPages.length === 0) return;
        const state = get();
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const nowIso = new Date().toISOString();

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) => {
                if (nb.id !== bucket.activeNotebookId) return nb;
                const activePg = nb.pages[nb.activePageIndex];
                const isActiveBlank =
                  activePg &&
                  activePg.strokes.length === 0 &&
                  activePg.shapes.length === 0 &&
                  activePg.solids3d.length === 0 &&
                  activePg.graphs.length === 0 &&
                  (activePg.variationTables?.length ?? 0) === 0 &&
                  (activePg.geoObjects?.length ?? 0) === 0 &&
                  activePg.texts.length === 0 &&
                  activePg.images.length === 0 &&
                  !activePg.worksheetBackground &&
                  !activePg.pdfBackground;

                const createdPages: InkPage[] = pdfPages.map((entry) => ({
                  ...createBlankInkPage(),
                  pdfBackground: entry.pdfBackground,
                  pageWidth: entry.pageWidth,
                  pageHeight: entry.pageHeight,
                }));

                let nextPages: InkPage[];
                let nextIndex: number;
                if (isActiveBlank && nb.pages.length === 1) {
                  nextPages = createdPages;
                  nextIndex = 0;
                } else {
                  nextPages = [...nb.pages, ...createdPages];
                  nextIndex = nb.pages.length;
                }

                return {
                  ...nb,
                  pages: nextPages,
                  activePageIndex: nextIndex,
                  updatedAt: nowIso,
                };
              }),
            },
          },
          undoStack: [],
          redoStack: [],
        });
      },

      addText: (text) => {
        get().commitPageMutation((page) => ({
          ...page,
          texts: [...page.texts, text],
        }));
      },

      updateText: (textId, patch) => {
        get().commitPageMutation((page) => ({
          ...page,
          texts: page.texts.map((t) => (t.id === textId ? { ...t, ...patch } : t)),
        }));
      },

      deleteText: (textId) => {
        get().commitPageMutation((page) => ({
          ...page,
          texts: page.texts.filter((t) => t.id !== textId),
        }));
      },

      addImage: (image) => {
        const offloadedImage = isInlineImageDataUrl(image.dataUrl)
          ? { ...image, dataUrl: storeMediaDataUrl(image.dataUrl, `ink-img-${image.id}`) }
          : image;
        get().commitPageMutation((page) => ({
          ...page,
          images: [...page.images, offloadedImage],
        }));
      },

      undo: () => {
        const state = get();
        if (state.undoStack.length === 0) return;
        const previousPage = state.undoStack[state.undoStack.length - 1]!;
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const currentPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === activeNb.id
                  ? {
                      ...nb,
                      pages: nb.pages.map((p, idx) =>
                        idx === nb.activePageIndex ? previousPage : p,
                      ),
                    }
                  : nb,
              ),
            },
          },
          undoStack: state.undoStack.slice(0, -1),
          redoStack: [...state.redoStack, currentPage].slice(-40),
          pageHistory: upsertPageHistory(state.pageHistory, currentPage.id, {
            undo: state.undoStack.slice(0, -1),
            redo: [...state.redoStack, currentPage].slice(-40),
          }),
        });
      },

      redo: () => {
        const state = get();
        if (state.redoStack.length === 0) return;
        const nextPage = state.redoStack[state.redoStack.length - 1]!;
        const key = state.activeAccountKey;
        const bucket = normalizeBucket(state.buckets[key]);
        const activeNb =
          bucket.notebooks.find((n) => n.id === bucket.activeNotebookId) ?? bucket.notebooks[0]!;
        const currentPage = activeNb.pages[activeNb.activePageIndex] ?? activeNb.pages[0]!;

        set({
          buckets: {
            ...state.buckets,
            [key]: {
              ...bucket,
              notebooks: bucket.notebooks.map((nb) =>
                nb.id === activeNb.id
                  ? {
                      ...nb,
                      pages: nb.pages.map((p, idx) => (idx === nb.activePageIndex ? nextPage : p)),
                    }
                  : nb,
              ),
            },
          },
          undoStack: [...state.undoStack, currentPage].slice(-40),
          redoStack: state.redoStack.slice(0, -1),
          pageHistory: upsertPageHistory(state.pageHistory, currentPage.id, {
            undo: [...state.undoStack, currentPage].slice(-40),
            redo: state.redoStack.slice(0, -1),
          }),
        });
      },

      selectPenPreset: (presetId) => {
        set((state) => {
          const normalized = ensureCorePenPresets(state.penPresets);
          return {
            penPresets: normalized,
            activePenPresetId: presetId,
          };
        });
      },

      updateActivePenPreset: (patch) => {
        set((state) => ({
          penPresets: state.penPresets.map((preset) =>
            preset.id === state.activePenPresetId ? { ...preset, ...patch } : preset,
          ),
        }));
      },

      resetInkStore: () => {
        set({
          activeAccountKey: INK_GUEST_ACCOUNT_KEY,
          buckets: {},
          penPresets: DEFAULT_PEN_PRESETS,
          activePenPresetId: DEFAULT_PEN_PRESETS[0]!.id,
          undoStack: [],
          redoStack: [],
          pageHistory: {},
        });
      },
    }),
    {
      name: STORAGE_KEYS.mathInk,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => {
        // Lazy-migrate mọi ảnh base64 cũ trong vở Bảng viết sang IndexedDB trước khi ghi localStorage
        let changed = false;
        const nextBuckets: Record<string, UserInkBucket> = {};
        for (const [accountKey, bucket] of Object.entries(state.buckets)) {
          let bucketChanged = false;
          const migratedNotebooks = bucket.notebooks.map((nb) => {
            let nbChanged = false;
            const migratedPages = nb.pages.map((pg) => {
              let pgChanged = false;
              const nextImages = pg.images.map((im) => {
                if (isInlineImageDataUrl(im.dataUrl)) {
                  pgChanged = true;
                  return {
                    ...im,
                    dataUrl: storeMediaDataUrl(im.dataUrl, `ink-img-${pg.id}-${im.id}`),
                  };
                }
                return im;
              });
              let nextBg = pg.worksheetBackground;
              if (nextBg && isInlineImageDataUrl(nextBg.dataUrl)) {
                pgChanged = true;
                nextBg = {
                  ...nextBg,
                  dataUrl: storeMediaDataUrl(nextBg.dataUrl, `ink-ws-${pg.id}-${nextBg.id}`),
                };
              }
              if (pgChanged) {
                nbChanged = true;
                return { ...pg, images: nextImages, worksheetBackground: nextBg };
              }
              return pg;
            });
            if (nbChanged) {
              bucketChanged = true;
              return { ...nb, pages: migratedPages };
            }
            return nb;
          });
          if (bucketChanged) {
            changed = true;
            nextBuckets[accountKey] = { ...bucket, notebooks: migratedNotebooks };
          } else {
            nextBuckets[accountKey] = bucket;
          }
        }
        return {
          activeAccountKey: state.activeAccountKey,
          buckets: changed ? nextBuckets : state.buckets,
          penPresets: state.penPresets,
          activePenPresetId: state.activePenPresetId,
        };
      },
      onRehydrateStorage: () => (rehydrated) => {
        if (!rehydrated) return;
        const normalizedPresets = ensureCorePenPresets(rehydrated.penPresets);
        const presetsChanged = normalizedPresets !== rehydrated.penPresets;
        let hasInline = false;
        for (const bucket of Object.values(rehydrated.buckets)) {
          for (const nb of bucket.notebooks) {
            for (const pg of nb.pages) {
              if (
                pg.images.some((im) => isInlineImageDataUrl(im.dataUrl)) ||
                (pg.worksheetBackground && isInlineImageDataUrl(pg.worksheetBackground.dataUrl))
              ) {
                hasInline = true;
                break;
              }
            }
          }
        }
        if (hasInline || presetsChanged) {
          useInkNotebookStore.setState((s) => ({
            ...(hasInline ? { buckets: { ...s.buckets } } : {}),
            ...(presetsChanged ? { penPresets: normalizedPresets } : {}),
          }));
        }
      },
    },
  ),
);
