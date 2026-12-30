import { orient2d } from 'robust-predicates';
import type { Point2 } from './coordinates.ts';

export interface Segment {
  readonly start: Point2;
  readonly end: Point2;
}

export interface Projection {
  readonly point: Point2;
  readonly t: number;
}

export type SegmentIntersection =
  | { kind: 'none' }
  | { kind: 'touch' | 'cross'; point: Point2 }
  | { kind: 'overlap'; segment: Segment };

export function distance(a: Point2, b: Point2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointAt({ start, end }: Segment, t: number): Point2 {
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
  };
}

export function projectPointToLine(
  point: Point2,
  line: Segment,
): Projection | null {
  const dx = line.end.x - line.start.x;
  const dy = line.end.y - line.start.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;

  const along =
    (point.x - line.start.x) * (dx / length) +
    (point.y - line.start.y) * (dy / length);
  const t = along / length;
  return { point: pointAt(line, t), t };
}

export function projectPointToSegment(
  point: Point2,
  segment: Segment,
): Projection {
  const projection = projectPointToLine(point, segment);
  if (!projection || projection.t <= 0) return { point: segment.start, t: 0 };
  if (projection.t >= 1) return { point: segment.end, t: 1 };
  return projection;
}

export function distanceToSegment(point: Point2, segment: Segment): number {
  return distance(point, projectPointToSegment(point, segment).point);
}

export function segmentAngleDegrees({ start, end }: Segment): number | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return null;

  const degrees = Math.atan2(dy, dx) * (180 / Math.PI);
  return (degrees + 360) % 360;
}

export function leftUnitNormal({ start, end }: Segment): Point2 | null {
  const length = distance(start, end);
  if (length === 0) return null;

  return { x: (end.y - start.y) / length, y: (start.x - end.x) / length };
}

function orientation({ start, end }: Segment, point: Point2): number {
  return orient2d(start.x, start.y, end.x, end.y, point.x, point.y);
}

function withinBounds(point: Point2, { start, end }: Segment): boolean {
  return (
    point.x >= Math.min(start.x, end.x) &&
    point.x <= Math.max(start.x, end.x) &&
    point.y >= Math.min(start.y, end.y) &&
    point.y <= Math.max(start.y, end.y)
  );
}

export function intersectSegments(a: Segment, b: Segment): SegmentIntersection {
  const aStartToB = orientation(b, a.start);
  const aEndToB = orientation(b, a.end);
  const bStartToA = orientation(a, b.start);
  const bEndToA = orientation(a, b.end);

  if (
    Math.sign(aStartToB) * Math.sign(aEndToB) < 0 &&
    Math.sign(bStartToA) * Math.sign(bEndToA) < 0
  ) {
    const fromStart = Math.abs(aStartToB);
    const t = fromStart / (fromStart + Math.abs(aEndToB));
    return { kind: 'cross', point: pointAt(a, t) };
  }

  const contacts = [
    { point: a.start, orientation: aStartToB, other: b },
    { point: a.end, orientation: aEndToB, other: b },
    { point: b.start, orientation: bStartToA, other: a },
    { point: b.end, orientation: bEndToA, other: a },
  ]
    .filter(
      ({ point, orientation, other }) =>
        orientation === 0 && withinBounds(point, other),
    )
    .map(({ point }) => point)
    .sort((first, second) => first.x - second.x || first.y - second.y);

  const start = contacts.at(0);
  const end = contacts.at(-1);
  if (!start || !end) return { kind: 'none' };
  if (start.x === end.x && start.y === end.y)
    return { kind: 'touch', point: start };
  return { kind: 'overlap', segment: { start, end } };
}

export function polygonArea(points: readonly Point2[]): number {
  if (points.length < 3) return 0;

  const origin = points[0];
  let twiceArea = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    twiceArea +=
      (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x);
  }
  return Math.abs(twiceArea) / 2;
}
