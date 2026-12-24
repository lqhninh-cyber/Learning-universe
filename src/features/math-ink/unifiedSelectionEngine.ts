import {
  evaluateGeoScene,
  hitTestGeoScene,
  removeGeoObjectsWithCascade,
  translateGeoObjectsByTargets,
} from './geoEngine';
import { doesCircleHitStroke, doesShapeHitPoint } from './inkRecognition';
import type { Point2D, SelectionBoundingBox } from './lassoEngine';
import type {
  GeoConicObject,
  GeoLineObject,
  GeoObject,
  GeoPointObject,
  GeoPolygonObject,
  Ink3DSolidItem,
  InkGraphItem,
  InkImageItem,
  InkIntegralVisualItem,
  InkPage,
  InkShapeItem,
  InkStroke,
  InkTextItem,
  InkVariationTableItem,
} from './types';

export interface InkClipboardPayload {
  readonly strokes: readonly InkStroke[];
  readonly shapes: readonly InkShapeItem[];
  readonly texts: readonly InkTextItem[];
  readonly graphs: readonly InkGraphItem[];
  readonly solids3d: readonly Ink3DSolidItem[];
  readonly variationTables: readonly InkVariationTableItem[];
  readonly integralVisuals: readonly InkIntegralVisualItem[];
  readonly images: readonly InkImageItem[];
  readonly geoObjects: readonly GeoObject[];
  readonly bounds: SelectionBoundingBox;
}

function makeFreshId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function estimateTextItemBox(t: InkTextItem): {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
} {
  const cleanLen = Math.max(2, t.text.replace(/\\[a-zA-Z]+/g, 'X').length);
  const estW = Math.max(36, Math.min(420, cleanLen * t.fontSize * 0.52));
  const estH = Math.max(22, t.fontSize * 1.45);
  return {
    minX: t.x - 4,
    minY: t.y - estH * 0.78,
    maxX: t.x + estW,
    maxY: t.y + estH * 0.35,
  };
}

/**
 * Tính khung bao hợp nhất (AABB) cho MỌI loại đối tượng đang được chọn trên trang:
 * nét viết tay, công thức KaTeX, hình 2D, đồ thị f(x), khối 3D, bảng biến thiên,
 * biểu đồ giao hoán / mục tiêu Affine, ảnh đính kèm và đối tượng dựng hình GeoGebra.
 */
export function computeUnifiedSelectionBounds(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  padding = 8,
): SelectionBoundingBox | null {
  if (selectedIds.size === 0) return null;

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let hasAny = false;

  const includePoint = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    hasAny = true;
  };

  const includeRect = (x: number, y: number, w: number, h: number) => {
    includePoint(x, y);
    includePoint(x + w, y + h);
  };

  for (const st of page.strokes) {
    if (!selectedIds.has(st.id)) continue;
    const half = st.width / 2;
    for (const pt of st.points) {
      includePoint(pt.x - half, pt.y - half);
      includePoint(pt.x + half, pt.y + half);
    }
  }

  for (const sh of page.shapes) {
    if (!selectedIds.has(sh.id)) continue;
    includePoint(Math.min(sh.x1, sh.x2), Math.min(sh.y1, sh.y2));
    includePoint(Math.max(sh.x1, sh.x2), Math.max(sh.y1, sh.y2));
  }

  for (const t of page.texts) {
    if (!selectedIds.has(t.id)) continue;
    const tb = estimateTextItemBox(t);
    includePoint(tb.minX, tb.minY);
    includePoint(tb.maxX, tb.maxY);
  }

  for (const g of page.graphs) {
    if (selectedIds.has(g.id)) includeRect(g.x, g.y, g.width, g.height);
  }

  for (const s of page.solids3d) {
    if (selectedIds.has(s.id)) includeRect(s.x, s.y, s.width, s.height);
  }

  for (const vt of page.variationTables ?? []) {
    if (selectedIds.has(vt.id)) includeRect(vt.x, vt.y, vt.width, vt.height);
  }

  for (const iv of page.integralVisuals ?? []) {
    if (selectedIds.has(iv.id)) includeRect(iv.x, iv.y, iv.width, iv.height);
  }

  for (const im of page.images) {
    if (selectedIds.has(im.id)) includeRect(im.x, im.y, im.width, im.height);
  }

  const geoList = page.geoObjects ?? [];
  if (geoList.length > 0) {
    const hasSelectedGeo = geoList.some((g) => selectedIds.has(g.id));
    if (hasSelectedGeo) {
      const scene = evaluateGeoScene(geoList);
      for (const [id, pt] of scene.points.entries()) {
        if (selectedIds.has(id)) includeRect(pt.x - 6, pt.y - 6, 12, 12);
      }
      for (const [id, ln] of scene.lines.entries()) {
        if (selectedIds.has(id)) {
          includePoint(ln.p1.x, ln.p1.y);
          includePoint(ln.p2.x, ln.p2.y);
        }
      }
      for (const [id, cn] of scene.conics.entries()) {
        if (selectedIds.has(id)) {
          includeRect(cn.cx - cn.rx, cn.cy - cn.ry, cn.rx * 2, cn.ry * 2);
        }
      }
    }
  }

  if (!hasAny) return null;

  const pMinX = minX - padding;
  const pMinY = minY - padding;
  const pMaxX = maxX + padding;
  const pMaxY = maxY + padding;
  return {
    minX: pMinX,
    minY: pMinY,
    maxX: pMaxX,
    maxY: pMaxY,
    width: Math.max(1, pMaxX - pMinX),
    height: Math.max(1, pMaxY - pMinY),
  };
}

/**
 * Dịch chuyển đồng bộ toàn bộ phần tử đang chọn trên trang (bao gồm cả biểu đồ Đại số/Affine).
 */
export function translateUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  dx: number,
  dy: number,
): InkPage {
  if (selectedIds.size === 0 || (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01)) return page;

  return {
    ...page,
    strokes: page.strokes.map((st) =>
      selectedIds.has(st.id)
        ? { ...st, points: st.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) }
        : st,
    ),
    shapes: page.shapes.map((sh) =>
      selectedIds.has(sh.id)
        ? { ...sh, x1: sh.x1 + dx, y1: sh.y1 + dy, x2: sh.x2 + dx, y2: sh.y2 + dy }
        : sh,
    ),
    solids3d: page.solids3d.map((s) =>
      selectedIds.has(s.id) ? { ...s, x: s.x + dx, y: s.y + dy } : s,
    ),
    graphs: page.graphs.map((g) =>
      selectedIds.has(g.id) ? { ...g, x: g.x + dx, y: g.y + dy } : g,
    ),
    variationTables: (page.variationTables ?? []).map((t) =>
      selectedIds.has(t.id) ? { ...t, x: t.x + dx, y: t.y + dy } : t,
    ),
    integralVisuals: (page.integralVisuals ?? []).map((iv) =>
      selectedIds.has(iv.id) ? { ...iv, x: iv.x + dx, y: iv.y + dy } : iv,
    ),
    geoObjects: translateGeoObjectsByTargets(page.geoObjects, selectedIds, dx, dy),
    texts: page.texts.map((t) => (selectedIds.has(t.id) ? { ...t, x: t.x + dx, y: t.y + dy } : t)),
    images: page.images.map((im) =>
      selectedIds.has(im.id) ? { ...im, x: im.x + dx, y: im.y + dy } : im,
    ),
  };
}

/**
 * Thu phóng đồng bộ toàn bộ nhóm phần tử đang chọn từ khung `fromBox` sang `toBox`.
 */
export function scaleUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  fromBox: SelectionBoundingBox,
  toBox: SelectionBoundingBox,
): InkPage {
  if (selectedIds.size === 0) return page;
  const safeFromW = Math.max(1e-3, fromBox.width);
  const safeFromH = Math.max(1e-3, fromBox.height);
  const sx = toBox.width / safeFromW;
  const sy = toBox.height / safeFromH;
  const uniformScale = Math.sqrt(Math.abs(sx * sy));

  const mapX = (x: number) => toBox.minX + (x - fromBox.minX) * sx;
  const mapY = (y: number) => toBox.minY + (y - fromBox.minY) * sy;

  return {
    ...page,
    strokes: page.strokes.map((st) =>
      selectedIds.has(st.id)
        ? {
            ...st,
            width: Math.max(0.8, Math.min(28, Number((st.width * uniformScale).toFixed(2)))),
            points: st.points.map((p) => ({ ...p, x: mapX(p.x), y: mapY(p.y) })),
          }
        : st,
    ),
    shapes: page.shapes.map((sh) =>
      selectedIds.has(sh.id)
        ? {
            ...sh,
            x1: mapX(sh.x1),
            y1: mapY(sh.y1),
            x2: mapX(sh.x2),
            y2: mapY(sh.y2),
          }
        : sh,
    ),
    texts: page.texts.map((t) =>
      selectedIds.has(t.id)
        ? {
            ...t,
            x: Math.round(mapX(t.x)),
            y: Math.round(mapY(t.y)),
            fontSize: Math.max(12, Math.min(64, Math.round(t.fontSize * uniformScale))),
          }
        : t,
    ),
    graphs: page.graphs.map((g) =>
      selectedIds.has(g.id)
        ? {
            ...g,
            x: Math.round(mapX(g.x)),
            y: Math.round(mapY(g.y)),
            width: Math.max(180, Math.round(g.width * sx)),
            height: Math.max(140, Math.round(g.height * sy)),
          }
        : g,
    ),
    solids3d: page.solids3d.map((s) =>
      selectedIds.has(s.id)
        ? {
            ...s,
            x: Math.round(mapX(s.x)),
            y: Math.round(mapY(s.y)),
            width: Math.max(150, Math.round(s.width * sx)),
            height: Math.max(150, Math.round(s.height * sy)),
          }
        : s,
    ),
    variationTables: (page.variationTables ?? []).map((vt) =>
      selectedIds.has(vt.id)
        ? {
            ...vt,
            x: Math.round(mapX(vt.x)),
            y: Math.round(mapY(vt.y)),
            width: Math.max(220, Math.round(vt.width * sx)),
            height: Math.max(120, Math.round(vt.height * sy)),
          }
        : vt,
    ),
    integralVisuals: (page.integralVisuals ?? []).map((iv) =>
      selectedIds.has(iv.id)
        ? {
            ...iv,
            x: Math.round(mapX(iv.x)),
            y: Math.round(mapY(iv.y)),
            width: Math.max(240, Math.round(iv.width * sx)),
            height: Math.max(170, Math.round(iv.height * sy)),
          }
        : iv,
    ),
    images: page.images.map((im) =>
      selectedIds.has(im.id)
        ? {
            ...im,
            x: Math.round(mapX(im.x)),
            y: Math.round(mapY(im.y)),
            width: Math.max(60, Math.round(im.width * sx)),
            height: Math.max(60, Math.round(im.height * sy)),
          }
        : im,
    ),
    geoObjects: (page.geoObjects ?? []).map((obj) =>
      obj.kind === 'geo-point' && obj.pointMode === 'free' && selectedIds.has(obj.id)
        ? {
            ...obj,
            x: Number(mapX(obj.x).toFixed(2)),
            y: Number(mapY(obj.y).toFixed(2)),
          }
        : obj,
    ),
  };
}

/**
 * Xoay các nét viết tay, hình 2D và tọa độ công thức đang chọn quanh tâm khung bao một góc `angleDeg` (độ).
 */
export function rotateUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  angleDeg: number,
  pivotOverride?: Point2D,
): InkPage {
  if (selectedIds.size === 0 || Math.abs(angleDeg) < 0.01) return page;
  const bounds = computeUnifiedSelectionBounds(page, selectedIds, 0);
  if (!bounds) return page;

  const cx = pivotOverride?.x ?? (bounds.minX + bounds.maxX) / 2;
  const cy = pivotOverride?.y ?? (bounds.minY + bounds.maxY) / 2;
  const rad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const rot = (x: number, y: number): Point2D => {
    const dx = x - cx;
    const dy = y - cy;
    return {
      x: cx + dx * cosA - dy * sinA,
      y: cy + dx * sinA + dy * cosA,
    };
  };

  return {
    ...page,
    strokes: page.strokes.map((st) =>
      selectedIds.has(st.id)
        ? {
            ...st,
            points: st.points.map((p) => {
              const r = rot(p.x, p.y);
              return { ...p, x: r.x, y: r.y };
            }),
          }
        : st,
    ),
    shapes: page.shapes.map((sh) => {
      if (!selectedIds.has(sh.id)) return sh;
      const p1 = rot(sh.x1, sh.y1);
      const p2 = rot(sh.x2, sh.y2);
      return { ...sh, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    }),
    geoObjects: (page.geoObjects ?? []).map((obj) => {
      if (obj.kind === 'geo-point' && obj.pointMode === 'free' && selectedIds.has(obj.id)) {
        const r = rot(obj.x, obj.y);
        return { ...obj, x: Number(r.x.toFixed(2)), y: Number(r.y.toFixed(2)) };
      }
      return obj;
    }),
  };
}

/**
 * Xóa đồng bộ toàn bộ phần tử đang chọn (kèm xóa dây chuyền ràng buộc GeoGebra an toàn).
 */
export function deleteUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
): InkPage {
  if (selectedIds.size === 0) return page;
  const origGeo = page.geoObjects ?? [];
  const nextGeo = origGeo.length > 0 ? removeGeoObjectsWithCascade(origGeo, selectedIds) : origGeo;

  return {
    ...page,
    strokes: page.strokes.filter((s) => !selectedIds.has(s.id)),
    shapes: page.shapes.filter((sh) => !selectedIds.has(sh.id)),
    texts: page.texts.filter((t) => !selectedIds.has(t.id)),
    graphs: page.graphs.filter((g) => !selectedIds.has(g.id)),
    solids3d: page.solids3d.filter((s) => !selectedIds.has(s.id)),
    variationTables: (page.variationTables ?? []).filter((vt) => !selectedIds.has(vt.id)),
    integralVisuals: (page.integralVisuals ?? []).filter((iv) => !selectedIds.has(iv.id)),
    images: page.images.filter((im) => !selectedIds.has(im.id)),
    geoObjects: nextGeo,
  };
}

/**
 * Đổi màu đồng bộ cho mọi phần tử hỗ trợ màu trong vùng chọn (nét mực, hình 2D, công thức, BBT, sơ đồ Đại số, khối 3D).
 */
export function recolorUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  color: string,
): InkPage {
  if (selectedIds.size === 0) return page;
  return {
    ...page,
    strokes: page.strokes.map((st) => (selectedIds.has(st.id) ? { ...st, color } : st)),
    shapes: page.shapes.map((sh) => (selectedIds.has(sh.id) ? { ...sh, color } : sh)),
    texts: page.texts.map((t) => (selectedIds.has(t.id) ? { ...t, color } : t)),
    solids3d: page.solids3d.map((s) => (selectedIds.has(s.id) ? { ...s, color } : s)),
    variationTables: (page.variationTables ?? []).map((vt) =>
      selectedIds.has(vt.id) ? { ...vt, color } : vt,
    ),
    integralVisuals: (page.integralVisuals ?? []).map((iv) =>
      selectedIds.has(iv.id) ? { ...iv, color } : iv,
    ),
  };
}

function collectClosedGeoSubgraph(
  allGeo: readonly GeoObject[],
  selectedIds: ReadonlySet<string>,
): readonly GeoObject[] {
  if (allGeo.length === 0) return [];
  const byId = new Map(allGeo.map((o) => [o.id, o]));
  const included = new Set<string>();

  const ensureWithDeps = (id: string) => {
    if (included.has(id)) return;
    const obj = byId.get(id);
    if (!obj) return;
    included.add(id);

    if (obj.kind === 'geo-point') {
      if (obj.pointMode === 'on-segment' || obj.pointMode === 'on-circle') {
        ensureWithDeps(obj.targetId);
      } else if (obj.pointMode === 'midpoint') {
        ensureWithDeps(obj.p1Id);
        ensureWithDeps(obj.p2Id);
      } else if (obj.pointMode === 'centroid') {
        obj.pointIds.forEach(ensureWithDeps);
      } else if (obj.pointMode === 'intersection') {
        ensureWithDeps(obj.obj1Id);
        ensureWithDeps(obj.obj2Id);
      } else if (obj.pointMode === 'projection') {
        ensureWithDeps(obj.sourcePointId);
        ensureWithDeps(obj.lineId);
      } else if (obj.pointMode === 'tangent-touch') {
        ensureWithDeps(obj.throughPointId);
        ensureWithDeps(obj.circleId);
      } else if (obj.pointMode === 'reflect-line') {
        ensureWithDeps(obj.sourcePointId);
        ensureWithDeps(obj.axisLineId);
      } else if (obj.pointMode === 'reflect-point') {
        ensureWithDeps(obj.sourcePointId);
        ensureWithDeps(obj.centerPointId);
      }
    } else if (obj.kind === 'geo-line') {
      if ('p1Id' in obj && 'p2Id' in obj) {
        ensureWithDeps(obj.p1Id);
        ensureWithDeps(obj.p2Id);
      } else if ('throughPointId' in obj && 'refLineId' in obj) {
        ensureWithDeps(obj.throughPointId);
        ensureWithDeps(obj.refLineId);
      } else if (obj.lineMode === 'angle-bisector') {
        ensureWithDeps(obj.p1Id);
        ensureWithDeps(obj.vertexId);
        ensureWithDeps(obj.p3Id);
      } else if (obj.lineMode === 'tangent') {
        ensureWithDeps(obj.throughPointId);
        ensureWithDeps(obj.circleId);
      }
    } else if (obj.kind === 'geo-conic') {
      if (obj.conicMode === 'circle-center-point') {
        ensureWithDeps(obj.centerId);
        ensureWithDeps(obj.throughId);
      } else if (obj.conicMode === 'circle-3pts' || obj.conicMode === 'incircle') {
        ensureWithDeps(obj.p1Id);
        ensureWithDeps(obj.p2Id);
        ensureWithDeps(obj.p3Id);
      } else if (obj.conicMode === 'semicircle') {
        ensureWithDeps(obj.p1Id);
        ensureWithDeps(obj.p2Id);
      } else if (obj.conicMode === 'arc') {
        ensureWithDeps(obj.centerId);
        ensureWithDeps(obj.startId);
        ensureWithDeps(obj.endId);
      } else if (obj.conicMode === 'parabola') {
        ensureWithDeps(obj.vertexId);
        ensureWithDeps(obj.passId);
      } else if (obj.conicMode === 'ellipse') {
        ensureWithDeps(obj.centerId);
        ensureWithDeps(obj.axis1Id);
        ensureWithDeps(obj.axis2Id);
      }
    } else if (obj.kind === 'geo-polygon') {
      obj.pointIds.forEach(ensureWithDeps);
    } else if (obj.kind === 'geo-angle') {
      ensureWithDeps(obj.p1Id);
      ensureWithDeps(obj.vertexId);
      ensureWithDeps(obj.p3Id);
    }
  };

  for (const id of selectedIds) {
    if (byId.has(id)) ensureWithDeps(id);
  }

  return allGeo.filter((o) => included.has(o.id));
}

function cloneGeoSubgraphWithRemappedIds(
  geoObjects: readonly GeoObject[],
  dx: number,
  dy: number,
): readonly GeoObject[] {
  if (geoObjects.length === 0) return [];
  const idMap = new Map<string, string>();
  for (const obj of geoObjects) {
    idMap.set(obj.id, makeFreshId('geo'));
  }
  const mapId = (oldId: string) => idMap.get(oldId) ?? oldId;

  return geoObjects.map((obj): GeoObject => {
    const id = mapId(obj.id);
    if (obj.kind === 'geo-point') {
      if (obj.pointMode === 'free') {
        return {
          ...obj,
          id,
          x: Number((obj.x + dx).toFixed(2)),
          y: Number((obj.y + dy).toFixed(2)),
        };
      }
      if (obj.pointMode === 'on-segment' || obj.pointMode === 'on-circle') {
        return { ...obj, id, targetId: mapId(obj.targetId) };
      }
      if (obj.pointMode === 'midpoint') {
        return { ...obj, id, p1Id: mapId(obj.p1Id), p2Id: mapId(obj.p2Id) };
      }
      if (obj.pointMode === 'centroid') {
        return { ...obj, id, pointIds: obj.pointIds.map(mapId) };
      }
      if (obj.pointMode === 'intersection') {
        return { ...obj, id, obj1Id: mapId(obj.obj1Id), obj2Id: mapId(obj.obj2Id) };
      }
      if (obj.pointMode === 'projection') {
        return { ...obj, id, sourcePointId: mapId(obj.sourcePointId), lineId: mapId(obj.lineId) };
      }
      if (obj.pointMode === 'tangent-touch') {
        return {
          ...obj,
          id,
          throughPointId: mapId(obj.throughPointId),
          circleId: mapId(obj.circleId),
        };
      }
      if (obj.pointMode === 'reflect-line') {
        return {
          ...obj,
          id,
          sourcePointId: mapId(obj.sourcePointId),
          axisLineId: mapId(obj.axisLineId),
        };
      }
      return {
        ...obj,
        id,
        sourcePointId: mapId(obj.sourcePointId),
        centerPointId: mapId(obj.centerPointId),
      } satisfies GeoPointObject;
    }

    if (obj.kind === 'geo-line') {
      if ('p1Id' in obj && 'p2Id' in obj) {
        return { ...obj, id, p1Id: mapId(obj.p1Id), p2Id: mapId(obj.p2Id) };
      }
      if ('throughPointId' in obj && 'refLineId' in obj) {
        return {
          ...obj,
          id,
          throughPointId: mapId(obj.throughPointId),
          refLineId: mapId(obj.refLineId),
        };
      }
      if (obj.lineMode === 'angle-bisector') {
        return {
          ...obj,
          id,
          p1Id: mapId(obj.p1Id),
          vertexId: mapId(obj.vertexId),
          p3Id: mapId(obj.p3Id),
        };
      }
      return {
        ...obj,
        id,
        throughPointId: mapId(obj.throughPointId),
        circleId: mapId(obj.circleId),
      } satisfies GeoLineObject;
    }

    if (obj.kind === 'geo-conic') {
      switch (obj.conicMode) {
        case 'circle-center-point':
          return { ...obj, id, centerId: mapId(obj.centerId), throughId: mapId(obj.throughId) };
        case 'circle-3pts':
        case 'incircle':
          return {
            ...obj,
            id,
            p1Id: mapId(obj.p1Id),
            p2Id: mapId(obj.p2Id),
            p3Id: mapId(obj.p3Id),
          };
        case 'semicircle':
          return { ...obj, id, p1Id: mapId(obj.p1Id), p2Id: mapId(obj.p2Id) };
        case 'arc':
          return {
            ...obj,
            id,
            centerId: mapId(obj.centerId),
            startId: mapId(obj.startId),
            endId: mapId(obj.endId),
          };
        case 'parabola':
          return { ...obj, id, vertexId: mapId(obj.vertexId), passId: mapId(obj.passId) };
        case 'ellipse':
          return {
            ...obj,
            id,
            centerId: mapId(obj.centerId),
            axis1Id: mapId(obj.axis1Id),
            axis2Id: mapId(obj.axis2Id),
          } satisfies GeoConicObject;
      }
    }

    if (obj.kind === 'geo-polygon') {
      return { ...obj, id, pointIds: obj.pointIds.map(mapId) } satisfies GeoPolygonObject;
    }

    return {
      ...obj,
      id,
      p1Id: mapId(obj.p1Id),
      vertexId: mapId(obj.vertexId),
      p3Id: mapId(obj.p3Id),
    };
  });
}

/**
 * Trích xuất toàn bộ phần tử đang chọn thành gói Clipboard nội bộ (hỗ trợ Copy/Cut/Paste liên trang).
 */
export function extractClipboardFromSelection(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
): InkClipboardPayload | null {
  const bounds = computeUnifiedSelectionBounds(page, selectedIds, 0);
  if (!bounds) return null;

  const strokes = page.strokes.filter((s) => selectedIds.has(s.id));
  const shapes = page.shapes.filter((sh) => selectedIds.has(sh.id));
  const texts = page.texts.filter((t) => selectedIds.has(t.id));
  const graphs = page.graphs.filter((g) => selectedIds.has(g.id));
  const solids3d = page.solids3d.filter((s) => selectedIds.has(s.id));
  const variationTables = (page.variationTables ?? []).filter((vt) => selectedIds.has(vt.id));
  const integralVisuals = (page.integralVisuals ?? []).filter((iv) => selectedIds.has(iv.id));
  const images = page.images.filter((im) => selectedIds.has(im.id));
  const geoObjects = collectClosedGeoSubgraph(page.geoObjects ?? [], selectedIds);

  const totalCount =
    strokes.length +
    shapes.length +
    texts.length +
    graphs.length +
    solids3d.length +
    variationTables.length +
    integralVisuals.length +
    images.length +
    geoObjects.length;

  if (totalCount === 0) return null;

  return {
    strokes,
    shapes,
    texts,
    graphs,
    solids3d,
    variationTables,
    integralVisuals,
    images,
    geoObjects,
    bounds,
  };
}

/**
 * Dán gói Clipboard lên trang bất kỳ với bộ ID mới hoàn toàn (bảo toàn ràng buộc GeoGebra nội bộ).
 */
export function pasteClipboardOntoPage(
  page: InkPage,
  payload: InkClipboardPayload,
  options?: {
    readonly targetCenter?: Point2D;
    readonly offset?: Point2D;
  },
): { readonly nextPage: InkPage; readonly pastedIds: ReadonlySet<string> } {
  const srcCenterX = (payload.bounds.minX + payload.bounds.maxX) / 2;
  const srcCenterY = (payload.bounds.minY + payload.bounds.maxY) / 2;

  const dx = options?.targetCenter
    ? options.targetCenter.x - srcCenterX
    : (options?.offset?.x ?? 24);
  const dy = options?.targetCenter
    ? options.targetCenter.y - srcCenterY
    : (options?.offset?.y ?? 24);

  const pastedIds = new Set<string>();

  const newStrokes = payload.strokes.map((st) => {
    const id = makeFreshId('st');
    pastedIds.add(id);
    return {
      ...st,
      id,
      points: st.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
    };
  });

  const newShapes = payload.shapes.map((sh) => {
    const id = makeFreshId('sh');
    pastedIds.add(id);
    return {
      ...sh,
      id,
      x1: sh.x1 + dx,
      y1: sh.y1 + dy,
      x2: sh.x2 + dx,
      y2: sh.y2 + dy,
    };
  });

  const newTexts = payload.texts.map((t) => {
    const id = makeFreshId('txt');
    pastedIds.add(id);
    return {
      ...t,
      id,
      x: Math.round(t.x + dx),
      y: Math.round(t.y + dy),
    };
  });

  const newGraphs = payload.graphs.map((g) => {
    const id = makeFreshId('gr');
    pastedIds.add(id);
    return {
      ...g,
      id,
      x: Math.round(g.x + dx),
      y: Math.round(g.y + dy),
    };
  });

  const newSolids = payload.solids3d.map((s) => {
    const id = makeFreshId('s3d');
    pastedIds.add(id);
    return {
      ...s,
      id,
      x: Math.round(s.x + dx),
      y: Math.round(s.y + dy),
    };
  });

  const newTables = payload.variationTables.map((vt) => {
    const id = makeFreshId('vt');
    pastedIds.add(id);
    return {
      ...vt,
      id,
      x: Math.round(vt.x + dx),
      y: Math.round(vt.y + dy),
    };
  });

  const newIntegrals = payload.integralVisuals.map((iv) => {
    const id = makeFreshId('intg');
    pastedIds.add(id);
    return {
      ...iv,
      id,
      x: Math.round(iv.x + dx),
      y: Math.round(iv.y + dy),
    };
  });

  const newImages = payload.images.map((im) => {
    const id = makeFreshId('img');
    pastedIds.add(id);
    return {
      ...im,
      id,
      x: Math.round(im.x + dx),
      y: Math.round(im.y + dy),
    };
  });

  const newGeo = cloneGeoSubgraphWithRemappedIds(payload.geoObjects, dx, dy);
  for (const g of newGeo) pastedIds.add(g.id);

  const nextPage: InkPage = {
    ...page,
    strokes: [...page.strokes, ...newStrokes],
    shapes: [...page.shapes, ...newShapes],
    texts: [...page.texts, ...newTexts],
    graphs: [...page.graphs, ...newGraphs],
    solids3d: [...page.solids3d, ...newSolids],
    variationTables: [...(page.variationTables ?? []), ...newTables],
    integralVisuals: [...(page.integralVisuals ?? []), ...newIntegrals],
    images: [...page.images, ...newImages],
    geoObjects: [...(page.geoObjects ?? []), ...newGeo],
  };

  return { nextPage, pastedIds };
}

/**
 * Nhân bản tại chỗ toàn bộ nhóm đối tượng đang chọn (`Ctrl+D` hoặc nút Nhân bản trên thanh chọn).
 */
export function duplicateUnifiedSelectionOnPage(
  page: InkPage,
  selectedIds: ReadonlySet<string>,
  offset: Point2D = { x: 24, y: 24 },
): { readonly nextPage: InkPage; readonly duplicatedIds: ReadonlySet<string> } | null {
  const payload = extractClipboardFromSelection(page, selectedIds);
  if (!payload) return null;
  const { nextPage, pastedIds } = pasteClipboardOntoPage(page, payload, { offset });
  return { nextPage, duplicatedIds: pastedIds };
}

export type HitObjectKind =
  | 'text'
  | 'solid3d'
  | 'variationTable'
  | 'integralVisual'
  | 'graph'
  | 'image'
  | 'shape'
  | 'geo'
  | 'stroke';

export interface UnifiedHitResult {
  readonly id: string;
  readonly kind: HitObjectKind;
}

export type EditableObjectPanelKind = 'formula' | 'solid3d' | 'graph' | 'variation' | 'integral';

/**
 * Hit-test hợp nhất cho MỌI loại đối tượng trên trang (ưu tiên đối tượng vẽ sau cùng / z-index cao nhất):
 * Công thức KaTeX, Hình 3D, Bảng biến thiên, Biểu đồ Đại số / Affine, Đồ thị f(x), Ảnh chèn,
 * Hình 2D cơ bản, Đối tượng dựng hình GeoGebra và Nét viết tay.
 */
export function hitTestPageObjects(
  page: InkPage,
  pt: Point2D,
  opts?: { readonly includeStrokes?: boolean },
): UnifiedHitResult | null {
  for (let i = page.texts.length - 1; i >= 0; i -= 1) {
    const t = page.texts[i]!;
    const box = estimateTextItemBox(t);
    if (
      pt.x >= box.minX - 6 &&
      pt.x <= box.maxX + 6 &&
      pt.y >= box.minY - 6 &&
      pt.y <= box.maxY + 6
    ) {
      return { id: t.id, kind: 'text' };
    }
  }

  for (let i = page.solids3d.length - 1; i >= 0; i -= 1) {
    const s = page.solids3d[i]!;
    if (pt.x >= s.x && pt.x <= s.x + s.width && pt.y >= s.y && pt.y <= s.y + s.height) {
      return { id: s.id, kind: 'solid3d' };
    }
  }

  const variationTables = page.variationTables ?? [];
  for (let i = variationTables.length - 1; i >= 0; i -= 1) {
    const vt = variationTables[i]!;
    if (pt.x >= vt.x && pt.x <= vt.x + vt.width && pt.y >= vt.y && pt.y <= vt.y + vt.height) {
      return { id: vt.id, kind: 'variationTable' };
    }
  }

  const integralVisuals = page.integralVisuals ?? [];
  for (let i = integralVisuals.length - 1; i >= 0; i -= 1) {
    const iv = integralVisuals[i]!;
    if (pt.x >= iv.x && pt.x <= iv.x + iv.width && pt.y >= iv.y && pt.y <= iv.y + iv.height) {
      return { id: iv.id, kind: 'integralVisual' };
    }
  }

  for (let i = page.graphs.length - 1; i >= 0; i -= 1) {
    const g = page.graphs[i]!;
    if (pt.x >= g.x && pt.x <= g.x + g.width && pt.y >= g.y && pt.y <= g.y + g.height) {
      return { id: g.id, kind: 'graph' };
    }
  }

  for (let i = page.images.length - 1; i >= 0; i -= 1) {
    const im = page.images[i]!;
    if (pt.x >= im.x && pt.x <= im.x + im.width && pt.y >= im.y && pt.y <= im.y + im.height) {
      return { id: im.id, kind: 'image' };
    }
  }

  for (let i = page.shapes.length - 1; i >= 0; i -= 1) {
    const sh = page.shapes[i]!;
    if (doesShapeHitPoint(sh, pt.x, pt.y, 12)) {
      return { id: sh.id, kind: 'shape' };
    }
  }

  const geoObjects = page.geoObjects ?? [];
  if (geoObjects.length > 0) {
    const gScene = evaluateGeoScene(geoObjects);
    const gHit = hitTestGeoScene(gScene, pt.x, pt.y, {
      includePolygons: true,
      pointRadius: 16,
      curveRadius: 13,
    });
    if (
      gHit &&
      (gHit.kind === 'point' ||
        gHit.kind === 'line' ||
        gHit.kind === 'conic' ||
        gHit.kind === 'polygon')
    ) {
      return { id: gHit.id, kind: 'geo' };
    }
  }

  if (opts?.includeStrokes !== false) {
    for (let i = page.strokes.length - 1; i >= 0; i -= 1) {
      const st = page.strokes[i]!;
      if (doesCircleHitStroke(st, pt.x, pt.y, Math.max(10, st.width / 2 + 5))) {
        return { id: st.id, kind: 'stroke' };
      }
    }
  }

  return null;
}

/**
 * Xác định panel sửa tại chỗ (`DockedMathPanel`) tương ứng cho đối tượng đang chọn.
 */
export function getEditableObjectKind(page: InkPage, id: string): EditableObjectPanelKind | null {
  if (page.texts.some((t) => t.id === id)) return 'formula';
  if (page.solids3d.some((s) => s.id === id)) return 'solid3d';
  if (page.graphs.some((g) => g.id === id)) return 'graph';
  if ((page.variationTables ?? []).some((vt) => vt.id === id)) return 'variation';
  if ((page.integralVisuals ?? []).some((iv) => iv.id === id)) return 'integral';
  return null;
}
