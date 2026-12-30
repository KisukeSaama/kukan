export interface Point2 {
  readonly x: number;
  readonly y: number;
}

export interface Point3 extends Point2 {
  readonly z: number;
}

export interface ViewTransform {
  readonly originPx: Point2;
  readonly pixelsPerMm: number;
}

export function mmToMeters(mm: number): number {
  return mm / 1_000;
}

export function metersToMm(meters: number): number {
  return meters * 1_000;
}

export function squareMmToSquareMeters(squareMm: number): number {
  return squareMm / 1_000_000;
}

export function roundMillimeters(value: number): number {
  const magnitude = Math.round(Math.abs(value));
  if (!Number.isSafeInteger(magnitude)) {
    throw new RangeError('Millimeters must round to a safe integer');
  }
  return value < 0 && magnitude !== 0 ? -magnitude : magnitude;
}

export function planToScene(point: Point2, elevationMm = 0): Point3 {
  return {
    x: mmToMeters(point.x),
    y: mmToMeters(elevationMm),
    z: mmToMeters(point.y),
  };
}

export function sceneToPlan(point: Point3): {
  point: Point2;
  elevationMm: number;
} {
  return {
    point: { x: metersToMm(point.x), y: metersToMm(point.z) },
    elevationMm: metersToMm(point.y),
  };
}

function assertViewTransform({ originPx, pixelsPerMm }: ViewTransform): void {
  if (
    !Number.isFinite(pixelsPerMm) ||
    pixelsPerMm <= 0 ||
    !Number.isFinite(originPx.x) ||
    !Number.isFinite(originPx.y)
  ) {
    throw new RangeError(
      'A view transform requires a positive finite scale and a finite origin',
    );
  }
}

export function worldToScreen(point: Point2, view: ViewTransform): Point2 {
  assertViewTransform(view);
  return {
    x: view.originPx.x + point.x * view.pixelsPerMm,
    y: view.originPx.y + point.y * view.pixelsPerMm,
  };
}

export function screenToWorld(point: Point2, view: ViewTransform): Point2 {
  assertViewTransform(view);
  return {
    x: (point.x - view.originPx.x) / view.pixelsPerMm,
    y: (point.y - view.originPx.y) / view.pixelsPerMm,
  };
}
