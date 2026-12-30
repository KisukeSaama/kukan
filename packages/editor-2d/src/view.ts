import {
  screenToWorld,
  type Point2,
  type ViewTransform,
} from '@kukan/geometry';
import type { WallAxis } from './drawing.ts';

export interface ViewSize {
  width: number;
  height: number;
}

export const INITIAL_VIEW: ViewTransform = {
  originPx: { x: 72, y: 96 },
  pixelsPerMm: 0.1,
};
const MIN_SCALE = 0.005;
const MAX_SCALE = 3;
const GRID_STEPS = [5, 10, 20, 50, 100, 200, 500, 1_000, 2_000, 5_000];

export function gridStepForScale(pixelsPerMm: number): number {
  return GRID_STEPS.find((step) => step * pixelsPerMm >= 10) ?? 5_000;
}

export function zoomAt(
  view: ViewTransform,
  anchor: Point2,
  factor: number,
): ViewTransform {
  const pixelsPerMm = Math.max(
    MIN_SCALE,
    Math.min(MAX_SCALE, view.pixelsPerMm * factor),
  );
  const world = screenToWorld(anchor, view);
  return {
    originPx: {
      x: anchor.x - world.x * pixelsPerMm,
      y: anchor.y - world.y * pixelsPerMm,
    },
    pixelsPerMm,
  };
}

export function fitWalls(
  axes: readonly WallAxis[],
  size: ViewSize,
): ViewTransform {
  if (axes.length === 0) return INITIAL_VIEW;

  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const { wall, start, end } of axes) {
    const halfThickness = wall.thickness.mm / 2;
    left = Math.min(left, Math.min(start.x, end.x) - halfThickness);
    top = Math.min(top, Math.min(start.y, end.y) - halfThickness);
    right = Math.max(right, Math.max(start.x, end.x) + halfThickness);
    bottom = Math.max(bottom, Math.max(start.y, end.y) + halfThickness);
  }
  const width = Math.max(1, size.width - 128);
  const height = Math.max(1, size.height - 152);
  const pixelsPerMm = Math.max(
    MIN_SCALE,
    Math.min(1, width / (right - left), height / (bottom - top)),
  );
  return {
    pixelsPerMm,
    originPx: {
      x: size.width / 2 - ((left + right) / 2) * pixelsPerMm,
      y: size.height / 2 + 12 - ((top + bottom) / 2) * pixelsPerMm,
    },
  };
}
