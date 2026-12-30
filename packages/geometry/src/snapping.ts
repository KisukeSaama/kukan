import {
  screenToWorld,
  worldToScreen,
  type Point2,
  type ViewTransform,
} from './coordinates.ts';
import { distance } from './segments.ts';

export interface SnapVertex extends Point2 {
  readonly id: string;
}

export type SnapResult =
  | { kind: 'vertex'; vertexId: string; point: Point2 }
  | { kind: 'grid' | 'none'; point: Point2 };

export interface SnapOptions {
  readonly vertices: readonly SnapVertex[];
  readonly radiusPx: number;
  readonly gridStepMm?: number;
}

function snapCoordinate(value: number, step: number): number {
  const magnitude = Math.round(Math.abs(value) / step) * step;
  return value < 0 && magnitude !== 0 ? -magnitude : magnitude;
}

export function snapScreenPoint(
  cursorPx: Point2,
  view: ViewTransform,
  options: SnapOptions,
): SnapResult {
  const { vertices, radiusPx, gridStepMm } = options;
  if (!Number.isFinite(radiusPx) || radiusPx < 0) {
    throw new RangeError('Snap radius must be finite and nonnegative');
  }
  if (
    gridStepMm !== undefined &&
    (!Number.isFinite(gridStepMm) || gridStepMm <= 0)
  ) {
    throw new RangeError('Grid step must be positive and finite');
  }

  const world = screenToWorld(cursorPx, view);
  let nearest: SnapVertex | undefined;
  let nearestDistance = Infinity;
  for (const vertex of vertices) {
    const screenDistance = distance(cursorPx, worldToScreen(vertex, view));
    if (screenDistance <= radiusPx && screenDistance < nearestDistance) {
      nearest = vertex;
      nearestDistance = screenDistance;
    }
  }

  if (nearest) {
    return {
      kind: 'vertex',
      vertexId: nearest.id,
      point: { x: nearest.x, y: nearest.y },
    };
  }
  if (gridStepMm === undefined) return { kind: 'none', point: world };

  return {
    kind: 'grid',
    point: {
      x: snapCoordinate(world.x, gridStepMm),
      y: snapCoordinate(world.y, gridStepMm),
    },
  };
}
