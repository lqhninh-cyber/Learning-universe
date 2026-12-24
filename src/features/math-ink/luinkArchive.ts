import { resolveMediaDataUrl } from '@/utils/mediaDb';
import { getAsset, putAsset, type InkAssetMetadata } from './inkAssetDb';
import { DEFAULT_PAPER_CONFIG, type InkNotebook, type InkPage } from './types';

export const LUINK_ARCHIVE_MAGIC = 'learning-universe.math-ink.v1';

export interface EmbeddedPdfAsset {
  readonly dataUrl: string;
  readonly mimeType: string;
  readonly metadata: InkAssetMetadata;
}

export interface LuinkArchiveDocument {
  readonly magic: typeof LUINK_ARCHIVE_MAGIC;
  readonly exportedAt: string;
  readonly notebook: InkNotebook;
  readonly embeddedPdfAssets?: Readonly<Record<string, EmbeddedPdfAsset>>;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không chuyển đổi được tài sản nhị phân sang DataURL.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Lỗi đọc Blob.'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string, fallbackMime = 'image/webp'): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Dữ liệu tài sản nhúng không đúng định dạng DataURL.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch?.[1] ?? fallbackMime;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Đóng gói trọn vẹn 1 cuốn vở Bảng viết (bao gồm nét vector, công thức KaTeX, khối 3D,
 * dựng hình GeoGebra, đồ thị, sơ đồ Đại số/Affine, ảnh đính kèm và các lát nền PDF)
 * thành chuỗi JSON `.luink` tự chứa 100% để sao lưu hoặc chia sẻ offline.
 */
export async function serializeNotebookToLuinkJson(notebook: InkNotebook): Promise<string> {
  const embeddedPdfAssets: Record<string, EmbeddedPdfAsset> = {};

  const resolvedPages: InkPage[] = await Promise.all(
    notebook.pages.map(async (page) => {
      const resolvedImages = await Promise.all(
        page.images.map(async (im) => {
          const resolved = await resolveMediaDataUrl(im.dataUrl);
          return resolved ? { ...im, dataUrl: resolved } : im;
        }),
      );

      let resolvedWorksheet = page.worksheetBackground ?? null;
      if (resolvedWorksheet) {
        const wsUrl = await resolveMediaDataUrl(resolvedWorksheet.dataUrl);
        if (wsUrl) {
          resolvedWorksheet = { ...resolvedWorksheet, dataUrl: wsUrl };
        }
      }

      const pdfAssetId = page.pdfBackground?.assetId;
      if (pdfAssetId && !embeddedPdfAssets[pdfAssetId]) {
        const rec = await getAsset(pdfAssetId);
        if (rec) {
          const dataUrl = await blobToDataUrl(rec.blob);
          embeddedPdfAssets[pdfAssetId] = {
            dataUrl,
            mimeType: rec.mimeType,
            metadata: {
              width: rec.width,
              height: rec.height,
              mimeType: rec.mimeType,
              createdAt: rec.createdAt,
            },
          };
        }
      }

      return {
        ...page,
        images: resolvedImages,
        worksheetBackground: resolvedWorksheet,
      };
    }),
  );

  const doc: LuinkArchiveDocument = {
    magic: LUINK_ARCHIVE_MAGIC,
    exportedAt: new Date().toISOString(),
    notebook: {
      ...notebook,
      pages: resolvedPages,
    },
    ...(Object.keys(embeddedPdfAssets).length > 0 ? { embeddedPdfAssets } : {}),
  };

  return JSON.stringify(doc, null, 2);
}

/**
 * Giải mã và xác thực tệp `.luink`, khôi phục các tài sản PDF nhúng vào IndexedDB
 * với mã `assetId` mới an toàn để không ghi đè dữ liệu vở hiện có.
 */
export async function parseLuinkJsonToNotebook(jsonText: string): Promise<InkNotebook> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Tệp .luink không phải là dữ liệu JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cấu trúc tệp .luink không hợp lệ.');
  }

  const candidate = parsed as Partial<LuinkArchiveDocument>;
  if (candidate.magic !== LUINK_ARCHIVE_MAGIC || !candidate.notebook) {
    throw new Error('Tệp không đúng định dạng vở Bảng viết (.luink v1).');
  }

  const rawNb = candidate.notebook;
  if (!Array.isArray(rawNb.pages) || rawNb.pages.length === 0) {
    throw new Error('Tệp vở .luink không chứa trang nào.');
  }

  const assetRemap = new Map<string, string>();
  if (candidate.embeddedPdfAssets) {
    for (const [oldAssetId, asset] of Object.entries(candidate.embeddedPdfAssets)) {
      if (!asset?.dataUrl) continue;
      const blob = dataUrlToBlob(asset.dataUrl, asset.mimeType);
      const newAssetId = await putAsset(blob, asset.metadata);
      assetRemap.set(oldAssetId, newAssetId);
    }
  }

  const restoredPages: InkPage[] = rawNb.pages.map((pg, idx) => {
    const nextPdfBg =
      pg.pdfBackground && assetRemap.has(pg.pdfBackground.assetId)
        ? {
            ...pg.pdfBackground,
            assetId: assetRemap.get(pg.pdfBackground.assetId)!,
          }
        : (pg.pdfBackground ?? null);

    return {
      id: pg.id || `page-restored-${idx + 1}`,
      strokes: Array.isArray(pg.strokes) ? pg.strokes : [],
      shapes: Array.isArray(pg.shapes) ? pg.shapes : [],
      solids3d: Array.isArray(pg.solids3d) ? pg.solids3d : [],
      graphs: Array.isArray(pg.graphs) ? pg.graphs : [],
      variationTables: Array.isArray(pg.variationTables) ? pg.variationTables : [],
      integralVisuals: Array.isArray(pg.integralVisuals) ? pg.integralVisuals : [],
      geoObjects: Array.isArray(pg.geoObjects) ? pg.geoObjects : [],
      texts: Array.isArray(pg.texts) ? pg.texts : [],
      images: Array.isArray(pg.images) ? pg.images : [],
      worksheetBackground: pg.worksheetBackground ?? null,
      pdfBackground: nextPdfBg,
      ...(typeof pg.pageWidth === 'number' ? { pageWidth: pg.pageWidth } : {}),
      ...(typeof pg.pageHeight === 'number' ? { pageHeight: pg.pageHeight } : {}),
    };
  });

  return {
    id: rawNb.id || `nb-${Date.now().toString(36)}`,
    title:
      typeof rawNb.title === 'string' && rawNb.title.trim()
        ? rawNb.title.trim()
        : 'Vở Toán đã nhập',
    folderId: rawNb.folderId ?? null,
    paper: {
      ...DEFAULT_PAPER_CONFIG,
      ...(rawNb.paper ?? {}),
    },
    pages: restoredPages,
    activePageIndex: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildSafeLuinkFilename(notebookTitle: string): string {
  const slug = notebookTitle
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `${slug || 'vo-toan-bang-viet'}.luink`;
}

export function downloadLuinkFile(filename: string, jsonContent: string): void {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.luink') ? filename : `${filename}.luink`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
