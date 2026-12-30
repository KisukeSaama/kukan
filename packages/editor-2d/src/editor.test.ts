import { applyCommands, createPlanDocument } from '@kukan/core';
import { screenToWorld, worldToScreen, type Point2 } from '@kukan/geometry';
import { describe, expect, it } from 'vitest';
import {
  buildWallCommands,
  getDrawingPoint,
  rectangleCorners,
} from './drawing.ts';
import { gridStepForScale, INITIAL_VIEW, zoomAt } from './view.ts';

const start = { x: 0, y: 0 };
const opposite = { x: 5_000, y: 4_000 };

function drawRectangle(points: readonly Point2[], bySegments: boolean) {
  let document = createPlanDocument('test', 'Rectangle de test', 'ground');
  let id = 0;
  const nextId = () => `id-${++id}`;
  const paths = bySegments
    ? points.map((point, index) => [point, points[(index + 1) % points.length]])
    : [points];
  for (const path of paths) {
    const result = applyCommands(
      document,
      buildWallCommands(
        document,
        'ground',
        document.vertices,
        path,
        !bySegments,
        nextId,
      ),
    );
    if (!result.ok)
      throw new Error('Expected a valid rectangle', { cause: result.error });
    document = result.document;
  }
  return document;
}

describe('Tracé sur le document métier', () => {
  it('réutilise les sommets et produit quatre axes uniques par les deux méthodes', () => {
    const points = rectangleCorners(start, opposite);
    for (const bySegments of [true, false]) {
      const { vertices, walls } = drawRectangle(points, bySegments);
      expect(vertices.map(({ x, y }) => ({ x, y }))).toEqual(points);
      expect(walls).toHaveLength(4);
      const axes = walls.map(({ startVertexId, endVertexId }, index) => {
        expect(startVertexId).toBe(vertices[index].id);
        expect(endVertexId).toBe(vertices[(index + 1) % vertices.length].id);
        return [startVertexId, endVertexId].sort().join('/');
      });
      expect(new Set(axes).size).toBe(4);
    }
  });
});

describe('Projection et capture du plan', () => {
  it('maintient le monde sous le pointeur et la cote après un zoom décentré', () => {
    const anchor = { x: 417, y: 279 };
    const view = zoomAt(INITIAL_VIEW, anchor, 1.8);
    const before = screenToWorld(anchor, INITIAL_VIEW);
    const after = screenToWorld(anchor, view);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(gridStepForScale(INITIAL_VIEW.pixelsPerMm)).toBe(100);
    expect(gridStepForScale(view.pixelsPerMm)).toBe(100);
    expect(gridStepForScale(0.25)).toBe(50);
    expect(gridStepForScale(0.04)).toBe(500);
    expect(
      getDrawingPoint(worldToScreen(opposite, view), view, [], 100).point,
    ).toEqual(opposite);
  });

  it('privilégie un sommet proche à la grille et maintient l’axe avec Maj', () => {
    const vertex = { id: 'existing', levelId: 'ground', x: 281, y: 36 };
    const pointer = worldToScreen({ x: 300, y: 42 }, INITIAL_VIEW);
    expect(getDrawingPoint(pointer, INITIAL_VIEW, [vertex], 100)).toEqual({
      point: { x: 281, y: 36 },
      snappedToVertex: true,
    });
    expect(
      getDrawingPoint(pointer, INITIAL_VIEW, [vertex], 100, { x: 10, y: 17 }),
    ).toEqual({
      point: { x: 300, y: 17 },
      snappedToVertex: false,
    });
  });
});
