import {
  DEFAULT_WALL_MATERIAL_ID,
  type DocumentCommand,
  type PlanDocument,
  type Vertex,
  type Wall,
} from '@kukan/core';
import {
  distanceToSegment,
  mmToMeters,
  roundMillimeters,
  screenToWorld,
  snapScreenPoint,
  worldToScreen,
  type Point2,
  type ViewTransform,
} from '@kukan/geometry';

export type DrawingTool = 'select' | 'wall' | 'rectangle';
export const DEFAULT_THICKNESS_MM = 150;
const SNAP_RADIUS_PX = 9;
const meters = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

export interface WallAxis {
  wall: Wall;
  start: Vertex;
  end: Vertex;
}

export function formatPlanLength(mm: number): string {
  return `${meters.format(mmToMeters(mm))} m`;
}

export function samePoint(a: Point2, b: Point2): boolean {
  return a.x === b.x && a.y === b.y;
}

export function getWallAxes(
  document: PlanDocument,
  vertices: readonly Vertex[],
  levelId: string,
): WallAxis[] {
  const byId = new Map(vertices.map((vertex) => [vertex.id, vertex]));
  const axes: WallAxis[] = [];
  for (const wall of document.walls) {
    if (wall.levelId !== levelId) continue;
    const start = byId.get(wall.startVertexId);
    const end = byId.get(wall.endVertexId);
    if (start && end) axes.push({ wall, start, end });
  }
  return axes;
}

export function findWallAt(
  cursorPx: Point2,
  view: ViewTransform,
  axes: readonly WallAxis[],
): string | null {
  let closestWall: string | null = null;
  let closestDistance = Infinity;
  const point = screenToWorld(cursorPx, view);
  for (const axis of axes) {
    const distance = distanceToSegment(point, axis);
    const distancePx = distance * view.pixelsPerMm;
    const radius = Math.max(6, (axis.wall.thickness.mm * view.pixelsPerMm) / 2);
    if (distancePx <= radius && distancePx < closestDistance) {
      closestDistance = distancePx;
      closestWall = axis.wall.id;
    }
  }
  return closestWall;
}

export function findVertexAt(
  cursorPx: Point2,
  view: ViewTransform,
  vertices: readonly Vertex[],
): Vertex | undefined {
  const hit = snapScreenPoint(cursorPx, view, {
    vertices,
    radiusPx: SNAP_RADIUS_PX,
  });
  return hit.kind === 'vertex'
    ? vertices.find(({ id }) => id === hit.vertexId)
    : undefined;
}

export function getDrawingPoint(
  screen: Point2,
  view: ViewTransform,
  vertices: readonly Vertex[],
  gridStepMm: number | undefined,
  orthogonalTo?: Point2,
): { point: Point2; snappedToVertex: boolean } {
  const world = screenToWorld(screen, view);
  const fixedAxis = orthogonalTo
    ? Math.abs(world.x - orthogonalTo.x) >= Math.abs(world.y - orthogonalTo.y)
      ? 'y'
      : 'x'
    : undefined;
  const eligibleVertices =
    fixedAxis && orthogonalTo
      ? vertices.filter(
          (vertex) => vertex[fixedAxis] === orthogonalTo[fixedAxis],
        )
      : vertices;
  const snapped = snapScreenPoint(screen, view, {
    vertices: eligibleVertices,
    radiusPx: SNAP_RADIUS_PX,
    gridStepMm,
  });
  const point = {
    x: roundMillimeters(snapped.point.x),
    y: roundMillimeters(snapped.point.y),
  };
  if (fixedAxis && orthogonalTo) point[fixedAxis] = orthogonalTo[fixedAxis];
  return {
    point,
    snappedToVertex:
      snapped.kind === 'vertex' ||
      eligibleVertices.some((vertex) => samePoint(vertex, point)),
  };
}

export function rectangleCorners(start: Point2, end: Point2): Point2[] {
  return [start, { x: end.x, y: start.y }, end, { x: start.x, y: end.y }];
}

export function buildWallCommands(
  document: PlanDocument,
  levelId: string,
  vertices: readonly Vertex[],
  points: readonly Point2[],
  closed: boolean,
  nextId: () => string = () => crypto.randomUUID(),
): DocumentCommand[] {
  const materialId =
    document.materials.find(({ id }) => id === DEFAULT_WALL_MATERIAL_ID)?.id ??
    document.materials[0]?.id ??
    DEFAULT_WALL_MATERIAL_ID;
  const endpoints = points.map((point) => {
    const existing = vertices.find((vertex) => samePoint(vertex, point));
    return { point, id: existing?.id ?? nextId(), exists: Boolean(existing) };
  });

  function useEndpoint(index: number) {
    const endpoint = endpoints[index];
    if (endpoint.exists) return { kind: 'existing', id: endpoint.id } as const;
    endpoint.exists = true;
    return { kind: 'new', id: endpoint.id, point: endpoint.point } as const;
  }

  const edgeCount = closed ? points.length : points.length - 1;
  return Array.from({ length: edgeCount }, (_, index): DocumentCommand => ({
    type: 'add-wall',
    wall: {
      id: nextId(),
      levelId,
      thickness: { mm: DEFAULT_THICKNESS_MM, origin: 'default' },
      height: { mm: 2_500, origin: 'default' },
      leftMaterialId: materialId,
      rightMaterialId: materialId,
    },
    start: useEndpoint(index),
    end: useEndpoint((index + 1) % points.length),
  }));
}

export function screenPoints(
  points: readonly Point2[],
  view: ViewTransform,
): number[] {
  return points.flatMap((point) => {
    const { x, y } = worldToScreen(point, view);
    return [x, y];
  });
}
