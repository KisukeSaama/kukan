import { describe, expect, it } from 'vitest';
import {
  distance,
  distanceToSegment,
  intersectSegments,
  leftUnitNormal,
  metersToMm,
  planToScene,
  polygonArea,
  projectPointToLine,
  projectPointToSegment,
  roundMillimeters,
  sceneToPlan,
  screenToWorld,
  segmentAngleDegrees,
  snapScreenPoint,
  worldToScreen,
  type Segment,
} from './index.ts';

function segment(x1: number, y1: number, x2: number, y2: number): Segment {
  return { start: { x: x1, y: y1 }, end: { x: x2, y: y2 } };
}

describe('Unités et repères', () => {
  it('convertit le plan en mètres et retrouve le plan et l’altitude', () => {
    expect(planToScene({ x: 5_000, y: 4_000 })).toEqual({ x: 5, y: 0, z: 4 });
    expect(sceneToPlan(planToScene({ x: -125.5, y: 8.25 }, 2_500))).toEqual({
      point: { x: -125.5, y: 8.25 },
      elevationMm: 2_500,
    });
    expect(metersToMm(0.0005)).toBe(0.5);
  });

  it('arrondit au millimètre à la frontière de saisie', () => {
    expect(roundMillimeters(12.5)).toBe(13);
    expect(roundMillimeters(-12.5)).toBe(-13);
    expect(roundMillimeters(-0.49)).toBe(0);
    expect(() => roundMillimeters(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      RangeError,
    );
  });

  it('inverse une transformation avec zoom et translation sans arrondir', () => {
    const view = { originPx: { x: -80, y: 15 }, pixelsPerMm: 0.125 };
    const point = { x: 1_200.25, y: -560.5 };
    const screen = worldToScreen(point, view);
    expect(screen).toEqual({ x: 70.03125, y: -55.0625 });
    expect(screenToWorld(screen, view)).toEqual(point);
    expect(() => screenToWorld(screen, { ...view, pixelsPerMm: 0 })).toThrow(
      RangeError,
    );
  });
});

describe('Mesures et projections', () => {
  it('distingue projection sur la droite et projection bornée sur le segment', () => {
    const axis = segment(0, 0, 40, 0);
    expect(projectPointToLine({ x: 10, y: 4 }, axis)).toEqual({
      point: { x: 10, y: 0 },
      t: 0.25,
    });
    expect(projectPointToLine({ x: 44, y: 3 }, axis)).toEqual({
      point: { x: 44, y: 0 },
      t: 1.1,
    });
    expect(projectPointToSegment({ x: 44, y: 3 }, axis)).toEqual({
      point: { x: 40, y: 0 },
      t: 1,
    });
    expect(distanceToSegment({ x: 44, y: 3 }, axis)).toBe(5);
    expect(distance({ x: 3, y: 4 }, axis.start)).toBe(5);
    expect(projectPointToLine(axis.start, segment(1, 2, 1, 2))).toBeNull();
    expect(projectPointToSegment(axis.start, segment(1, 2, 1, 2))).toEqual({
      point: { x: 1, y: 2 },
      t: 0,
    });
  });

  it('mesure les angles horaires du plan et définit le côté gauche physique', () => {
    expect(segmentAngleDegrees(segment(0, 0, 1, 1))).toBe(45);
    expect(segmentAngleDegrees(segment(0, 0, 0, -1))).toBe(270);
    expect(segmentAngleDegrees(segment(1, 1, 1, 1))).toBeNull();
    expect(leftUnitNormal(segment(0, 0, 2, 0))).toEqual({ x: 0, y: -1 });
    expect(leftUnitNormal(segment(2, 0, 0, 0))).toEqual({ x: 0, y: 1 });
  });

  it('calcule l’aire du contour dans les deux sens', () => {
    const contour = [
      { x: 10, y: 3 },
      { x: 20, y: 3 },
      { x: 20, y: 7 },
      { x: 10, y: 7 },
    ];
    expect(polygonArea(contour)).toBe(40);
    expect(polygonArea(contour.toReversed())).toBe(40);
  });
});

describe('Intersections des axes', () => {
  it('localise un croisement ayant une coordonnée fractionnaire', () => {
    expect(
      intersectSegments(segment(0, 0, 5, 0), segment(0, -2, 5, 2)),
    ).toEqual({
      kind: 'cross',
      point: { x: 2.5, y: 0 },
    });
  });

  it('distingue un croisement de la colinéarité lorsque les produits arrondis coïncident', () => {
    const n = 1_000_000_000;
    expect(
      intersectSegments(segment(0, 0, n, n - 1), segment(n - 1, n - 2, 1, 1)),
    ).toEqual({
      kind: 'cross',
      point: { x: n / 2, y: (n - 1) / 2 },
    });
  });

  it.each([segment(4, 0, 4, 7), segment(4, 0, 9, 0), segment(4, 0, 4, 0)])(
    'repère les contacts en un point',
    (other) => {
      expect(intersectSegments(segment(0, 0, 4, 0), other)).toEqual({
        kind: 'touch',
        point: { x: 4, y: 0 },
      });
    },
  );

  it('repère le recouvrement colinéaire quel que soit le sens', () => {
    expect(intersectSegments(segment(4, 0, 0, 0), segment(7, 0, 2, 0))).toEqual(
      {
        kind: 'overlap',
        segment: segment(2, 0, 4, 0),
      },
    );
  });

  it('préserve un petit écart et ignore un contact hors des bornes', () => {
    expect(
      intersectSegments(segment(0, 0, 4, 0), segment(0, 1e-10, 4, 1e-10)),
    ).toEqual({ kind: 'none' });
    expect(intersectSegments(segment(0, 0, 4, 0), segment(5, 0, 7, 0))).toEqual(
      { kind: 'none' },
    );
    expect(
      intersectSegments(segment(0, 0, 4, 0), segment(5, -2, 5, 2)),
    ).toEqual({ kind: 'none' });
  });
});

describe('Capture du pointeur', () => {
  const vertices = [
    { id: 'first', x: 100, y: 200 },
    { id: 'second', x: 116, y: 200 },
  ];
  const view = { originPx: { x: 40, y: 30 }, pixelsPerMm: 0.5 };
  const options = { vertices, radiusPx: 4, gridStepMm: 100 };

  it('privilégie le sommet le plus proche à l’intérieur du rayon écran', () => {
    expect(snapScreenPoint({ x: 97, y: 130 }, view, options)).toEqual({
      kind: 'vertex',
      vertexId: 'second',
      point: { x: 116, y: 200 },
    });
    expect(snapScreenPoint({ x: 94, y: 130 }, view, options)).toMatchObject({
      kind: 'vertex',
      vertexId: 'first',
    });
    expect(
      snapScreenPoint({ x: 146, y: 230 }, { ...view, pixelsPerMm: 1 }, options),
    ).toEqual({
      kind: 'grid',
      point: { x: 100, y: 200 },
    });
  });

  it('utilise le point exact sans grille, et arrondit la grille de façon symétrique', () => {
    expect(
      snapScreenPoint({ x: 40.25, y: 31 }, view, { vertices, radiusPx: 4 }),
    ).toEqual({
      kind: 'none',
      point: { x: 0.5, y: 2 },
    });
    expect(snapScreenPoint({ x: 15, y: 55 }, view, options)).toEqual({
      kind: 'grid',
      point: { x: -100, y: 100 },
    });
  });
});
