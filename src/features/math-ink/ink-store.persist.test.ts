import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/utils/safeStorage';
import {
  DEFAULT_INK_FOLDERS,
  INK_GUEST_ACCOUNT_KEY,
  INK_STORE_PERSIST_VERSION,
  sanitizeInkPersistedState,
  selectActiveInkBucket,
  selectActiveInkPage,
  selectActiveNotebook,
  useInkNotebookStore,
} from './ink-store';

describe('ink-store persist migration (v0 -> v1) & defensive sanitizer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useInkNotebookStore.getState().resetInkStore();
  });

  it('migrate dữ liệu legacy version 0 giữ nguyên vở ghi, nét vẽ và nền PDF/slices', async () => {
    const legacyPayload = {
      version: 0,
      state: {
        activeAccountKey: 'user-42',
        buckets: {
          'user-42': {
            folders: [
              {
                id: 'f-custom',
                name: 'Đại số tuyến tính',
                parentId: null,
                color: '#1D4F6E',
                createdAt: '2026-10-01T00:00:00.000Z',
              },
            ],
            notebooks: [
              {
                id: 'nb-pdf-1',
                title: 'Đề cương Giải tích',
                folderId: 'f-custom',
                paper: {
                  pattern: 'math',
                  orientation: 'portrait',
                  backgroundColor: '#FFFFFF',
                  showBorderLines: true,
                },
                pages: [
                  {
                    id: 'pg-pdf-1',
                    strokes: [
                      {
                        id: 's-1',
                        penKind: 'ballpoint',
                        color: '#0F172A',
                        width: 2,
                        points: [
                          { x: 10, y: 20, pressure: 0.5 },
                          { x: 30, y: 40, pressure: 0.6 },
                        ],
                      },
                    ],
                    shapes: [],
                    solids3d: [],
                    graphs: [],
                    texts: [],
                    images: [],
                    // Khóa legacy đã gỡ phải bị bỏ qua an toàn
                    geometryStamps: [{ id: 'legacy-stamp' }],
                    algebraDiagrams: [{ id: 'legacy-diagram' }],
                    pdfBackground: {
                      assetId: 'asset-pdf-123',
                      naturalWidth: 1200,
                      naturalHeight: 1600,
                      drawWidth: 960,
                      drawX: 0,
                      layoutMode: 'margin-right',
                      slices: [{ id: 'sl-1', sy: 0, sh: 600, yCanvas: 0 }],
                    },
                    pageWidth: 1392,
                    pageHeight: 1600,
                  },
                ],
                activePageIndex: 0,
                updatedAt: '2026-10-02T00:00:00.000Z',
              },
            ],
            activeNotebookId: 'nb-pdf-1',
          },
        },
        penPresets: [
          {
            id: 'pen-black',
            penKind: 'ballpoint',
            color: '#0F172A',
            width: 2.2,
          },
        ],
        activePenPresetId: 'pen-black',
      },
    };

    window.localStorage.setItem(STORAGE_KEYS.mathInk, JSON.stringify(legacyPayload));
    await useInkNotebookStore.persist.rehydrate();

    const state = useInkNotebookStore.getState();
    expect(state.activeAccountKey).toBe('user-42');
    const nb = selectActiveNotebook(state);
    expect(nb.id).toBe('nb-pdf-1');
    expect(nb.title).toBe('Đề cương Giải tích');

    const page = selectActiveInkPage(state);
    expect(page.id).toBe('pg-pdf-1');
    expect(page.strokes).toHaveLength(1);
    expect(page.strokes[0]?.points).toHaveLength(2);
    expect(page.pdfBackground?.assetId).toBe('asset-pdf-123');
    expect(page.pdfBackground?.slices).toHaveLength(1);
    expect(page.pageWidth).toBe(1392);
    // Đảm bảo khóa legacy đã gỡ không còn tồn tại trên trang
    expect('geometryStamps' in (page as unknown as Record<string, unknown>)).toBe(false);
    expect('algebraDiagrams' in (page as unknown as Record<string, unknown>)).toBe(false);
    // Đảm bảo danh sách bút cốt lõi vẫn được bổ sung đầy đủ
    expect(state.penPresets.some((p) => p.id === 'hl-amber')).toBe(true);
    expect(state.penPresets.some((p) => p.id === 'pen-dashed')).toBe(true);
  });

  it('phục hồi sạch dữ liệu hỏng một phần (null, NaN, rỗng, activeNotebookId/activePageId mồ côi) không crash', () => {
    const corrupted = {
      activeAccountKey: '',
      buckets: {
        guest: {
          folders: [],
          notebooks: [
            null,
            {
              id: 'nb-ok',
              title: 'Vở hỏng 1 phần',
              paper: { pattern: 'invalid-pattern', orientation: 123 },
              pages: [
                null,
                {
                  id: 'pg-1',
                  strokes: [
                    null,
                    { id: 'bad-nan', points: [{ x: Number.NaN, y: 10 }] },
                    {
                      id: 'mixed-pts',
                      width: Number.NaN,
                      points: [
                        { x: Number.NaN, y: 5 },
                        { x: 12, y: 24 },
                      ],
                    },
                  ],
                  shapes: [null, { id: 'sh-1' }],
                  solids3d: 'not-array',
                  graphs: null,
                  texts: 'bad',
                  images: [{ id: 123, dataUrl: null }],
                  geometryStamps: ['old'],
                  algebraDiagrams: { old: true },
                },
              ],
              activePageIndex: 99,
              activePageId: 'orphan-page-id',
            },
          ],
          activeNotebookId: 'orphan-nb-id',
        },
        emptyBucket: {
          folders: null,
          notebooks: [],
          activeNotebookId: 'none',
        },
      },
      penPresets: [null, { id: 'pen-custom', penKind: 'invalid', width: -5 }],
      activePenPresetId: 'missing-pen',
      undoStack: ['should-not-hydrate'],
    };

    const sanitized = sanitizeInkPersistedState(corrupted);
    expect(sanitized.activeAccountKey).toBe(INK_GUEST_ACCOUNT_KEY);

    const guestBucket = sanitized.buckets.guest!;
    expect(guestBucket.folders.length).toBe(DEFAULT_INK_FOLDERS.length);
    expect(guestBucket.notebooks).toHaveLength(1);
    expect(guestBucket.activeNotebookId).toBe('nb-ok');

    const nb = guestBucket.notebooks[0]!;
    expect(nb.activePageIndex).toBe(0);
    expect(nb.paper.pattern).toBe('math');
    expect(nb.pages).toHaveLength(1);
    expect(nb.pages[0]!.strokes).toHaveLength(1);
    expect(nb.pages[0]!.strokes[0]!.id).toBe('mixed-pts');
    expect(nb.pages[0]!.strokes[0]!.points).toEqual([{ x: 12, y: 24 }]);
    expect(nb.pages[0]!.strokes[0]!.width).toBe(2);
    expect(nb.pages[0]!.shapes).toHaveLength(1);
    expect(nb.pages[0]!.images).toHaveLength(0);

    const emptyBucket = sanitized.buckets.emptyBucket!;
    expect(emptyBucket.folders.length).toBeGreaterThanOrEqual(1);
    expect(emptyBucket.notebooks.length).toBeGreaterThanOrEqual(1);
    expect(emptyBucket.notebooks[0]!.pages.length).toBeGreaterThanOrEqual(1);
    expect(emptyBucket.activeNotebookId).toBe(emptyBucket.notebooks[0]!.id);

    expect(sanitized.activePenPresetId).toBe(sanitized.penPresets[0]!.id);
    expect('undoStack' in (sanitized as unknown as Record<string, unknown>)).toBe(false);
  });

  it('rehydrate dữ liệu version 1 bị hỏng một phần trong localStorage vẫn giữ hoạt động các action của store', async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.mathInk,
      JSON.stringify({
        version: INK_STORE_PERSIST_VERSION,
        state: {
          activeAccountKey: 'guest',
          buckets: {
            guest: {
              folders: [],
              notebooks: [],
              activeNotebookId: 'deleted-id',
            },
          },
          penPresets: null,
          activePenPresetId: null,
        },
      }),
    );

    await useInkNotebookStore.persist.rehydrate();
    const state = useInkNotebookStore.getState();
    const bucket = selectActiveInkBucket(state);
    expect(bucket.folders.length).toBeGreaterThanOrEqual(1);
    expect(bucket.notebooks.length).toBeGreaterThanOrEqual(1);
    expect(typeof state.createNotebook).toBe('function');

    const created = state.createNotebook('Vở sau khi phục hồi');
    expect(selectActiveNotebook(useInkNotebookStore.getState()).id).toBe(created.id);
  });
});
