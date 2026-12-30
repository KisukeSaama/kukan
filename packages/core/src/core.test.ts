import {
  distance,
  mmToMeters,
  planToScene,
  polygonArea,
  squareMmToSquareMeters,
} from '@kukan/geometry';
import { describe, expect, it } from 'vitest';
import { createRectangleFixture } from './fixtures.ts';
import {
  applyCommands,
  createPlanDocument,
  DEFAULT_WALL_MATERIAL_ID,
  planDocumentSchema,
  type CommandResult,
  type DocumentCommand,
  type PlanDocument,
} from './index.ts';

function committed(result: CommandResult): PlanDocument {
  if (!result.ok)
    throw new Error('Expected a valid transaction', { cause: result.error });
  return result.document;
}

function rejectDocument(result: CommandResult, reason: string, params = {}) {
  expect(result).toMatchObject({
    ok: false,
    error: {
      kind: 'invalid-document',
      issues: expect.arrayContaining([
        expect.objectContaining({ params: { reason, ...params } }),
      ]),
    },
  });
}

function extraWall(
  start: { x: number; y: number },
  end: { x: number; y: number },
  levelId = 'ground',
): Extract<DocumentCommand, { type: 'add-wall' }> {
  return {
    type: 'add-wall',
    wall: {
      id: 'extra-wall',
      levelId,
      thickness: { mm: 150, origin: 'default' },
      height: { mm: 2_500, origin: 'default' },
      leftMaterialId: DEFAULT_WALL_MATERIAL_ID,
      rightMaterialId: DEFAULT_WALL_MATERIAL_ID,
    },
    start: { kind: 'new', id: 'extra-start', point: start },
    end: { kind: 'new', id: 'extra-end', point: end },
  };
}

describe('Document versionné', () => {
  it('valide un plan vide et retrouve le même document après un aller-retour JSON', () => {
    const empty = createPlanDocument('empty', 'Vide', 'ground');
    expect(empty).toMatchObject({
      version: 1,
      levels: [{ id: 'ground' }],
      vertices: [],
      walls: [],
    });
    const document = createRectangleFixture();
    const renamed = committed(
      applyCommands(document, [{ type: 'rename-document', name: 'Atelier' }]),
    );
    expect(renamed.name).toBe('Atelier');
    expect(renamed.walls).toEqual(document.walls);
    expect(
      planDocumentSchema.parse(JSON.parse(JSON.stringify(renamed))),
    ).toEqual(renamed);
    expect(document.name).toBe('Rectangle de référence');
  });

  it('refuse une version inconnue, les valeurs décimales et les champs étrangers', () => {
    const document = createRectangleFixture();
    expect(
      planDocumentSchema.safeParse({ ...document, version: 2 }).success,
    ).toBe(false);
    expect(
      planDocumentSchema.safeParse({ ...document, camera: {} }).success,
    ).toBe(false);
    document.vertices[0].x = 0.25;
    expect(planDocumentSchema.safeParse(document).success).toBe(false);
    document.vertices[0].x = Number.MAX_SAFE_INTEGER + 1;
    expect(planDocumentSchema.safeParse(document).success).toBe(false);
  });

  it('signale les références et identifiants invalides lors de la lecture', () => {
    const document = createRectangleFixture();
    document.vertices[0].levelId = 'missing-level';
    document.vertices[1].id = document.vertices[2].id;
    document.walls[0].rightMaterialId = 'missing-material';
    const result = planDocumentSchema.safeParse(document);
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map(({ path }) => path)).toEqual(
      expect.arrayContaining([
        ['vertices', 0, 'levelId'],
        ['vertices', 2, 'id'],
        ['walls', 0, 'startVertexId'],
        ['walls', 0, 'endVertexId'],
        ['walls', 0, 'rightMaterialId'],
      ]),
    );
  });
});

describe('Rectangle de référence', () => {
  it('mesure quatre sommets, quatre murs, 18 m de périmètre et 20 m² sur axes', () => {
    const { vertices, walls } = createRectangleFixture();
    expect(vertices).toHaveLength(4);
    expect(walls).toHaveLength(4);
    const byId = new Map(vertices.map((vertex) => [vertex.id, vertex]));
    let perimeterMm = 0;
    const contour = walls.map((wall, index) => {
      expect(wall.thickness).toEqual({ mm: 150, origin: 'stated' });
      expect(wall.height).toEqual({ mm: 2_500, origin: 'stated' });
      expect(wall.endVertexId).toBe(
        walls[(index + 1) % walls.length].startVertexId,
      );
      const start = byId.get(wall.startVertexId)!;
      const end = byId.get(wall.endVertexId)!;
      perimeterMm += distance(start, end);
      return start;
    });

    expect(mmToMeters(perimeterMm)).toBe(18);
    expect(squareMmToSquareMeters(polygonArea(contour))).toBe(20);
    const corner = byId.get('se')!;
    expect(corner).toMatchObject({ x: 5_000, y: 4_000 });
    expect(planToScene(corner)).toEqual({ x: 5, y: 0, z: 4 });
  });
});

describe('Commandes sur les murs', () => {
  it('déplace un sommet puis un mur en conservant les références des voisins', () => {
    const document = createRectangleFixture();
    const result = committed(
      applyCommands(document, [
        { type: 'move-vertex', vertexId: 'ne', point: { x: 5_200, y: 0 } },
        { type: 'move-wall', wallId: 'wall-nw', delta: { x: 0, y: -300 } },
      ]),
    );

    expect(result.vertices).toEqual([
      { id: 'nw', levelId: 'ground', x: 0, y: -300 },
      { id: 'ne', levelId: 'ground', x: 5_200, y: -300 },
      ...document.vertices.slice(2),
    ]);
    expect(result.walls).toEqual(document.walls);
    expect(document).toEqual(createRectangleFixture());
  });

  it('supprime uniquement les sommets devenus orphelins par cette suppression', () => {
    const document = createRectangleFixture();
    const afterOne = committed(
      applyCommands(document, [{ type: 'remove-wall', wallId: 'wall-nw' }]),
    );
    expect(afterOne.vertices).toEqual(document.vertices);
    expect(afterOne.walls).toHaveLength(3);

    const afterTwo = committed(
      applyCommands(afterOne, [{ type: 'remove-wall', wallId: 'wall-ne' }]),
    );
    expect(afterTwo.vertices.map(({ id }) => id)).toEqual(['nw', 'se', 'sw']);
    expect(afterTwo.walls.map(({ id }) => id)).toEqual(['wall-se', 'wall-sw']);
    expect(document.walls).toHaveLength(4);
  });

  it('refuse une translation fractionnaire avant l’addition aux coordonnées entières', () => {
    const document = createRectangleFixture();
    expect(
      applyCommands(document, [
        { type: 'move-wall', wallId: 'wall-nw', delta: { x: 0.25, y: 0 } },
      ]),
    ).toEqual({
      ok: false,
      error: { kind: 'invalid-wall-delta', id: 'wall-nw', commandIndex: 0 },
    });
    expect(document).toEqual(createRectangleFixture());
  });

  it('conserve les sommets réutilisés pour remplacer un mur dans la même transaction', () => {
    const document = createRectangleFixture();
    const isolated = committed(
      applyCommands(document, [
        { type: 'remove-wall', wallId: 'wall-ne' },
        { type: 'remove-wall', wallId: 'wall-se' },
        { type: 'remove-wall', wallId: 'wall-sw' },
      ]),
    );
    const result = committed(
      applyCommands(isolated, [
        { type: 'remove-wall', wallId: 'wall-nw' },
        {
          ...extraWall({ x: 0, y: 0 }, { x: 0, y: 0 }),
          start: { kind: 'existing', id: 'nw' },
          end: { kind: 'existing', id: 'ne' },
        },
      ]),
    );
    expect(result.vertices).toEqual(isolated.vertices);
    expect(result.walls.map(({ id }) => id)).toEqual(['extra-wall']);
  });

  it('permute les faces à l’inversion pour garder le matériau du même côté physique', () => {
    const document = createRectangleFixture();
    document.materials.push({ id: 'blue', name: 'Bleu', color: '#31556F' });
    document.walls[0].leftMaterialId = 'blue';
    const result = committed(
      applyCommands(document, [{ type: 'reverse-wall', wallId: 'wall-nw' }]),
    );
    expect(result.walls[0]).toMatchObject({
      id: 'wall-nw',
      startVertexId: 'ne',
      endVertexId: 'nw',
      leftMaterialId: DEFAULT_WALL_MATERIAL_ID,
      rightMaterialId: 'blue',
    });
    expect(result.vertices).toEqual(document.vertices);
    expect(
      committed(
        applyCommands(result, [{ type: 'reverse-wall', wallId: 'wall-nw' }]),
      ),
    ).toEqual(document);
  });

  it('rejette un doublon inversé et annule entièrement la transaction', () => {
    const document = createRectangleFixture();
    const result = applyCommands(document, [
      { type: 'move-vertex', vertexId: 'ne', point: { x: 5_300, y: 0 } },
      {
        ...extraWall({ x: 0, y: 0 }, { x: 0, y: 0 }),
        start: { kind: 'existing', id: 'ne' },
        end: { kind: 'existing', id: 'nw' },
      },
    ]);
    rejectDocument(result, 'duplicate-wall', { otherWallId: 'wall-nw' });
    expect(document).toEqual(createRectangleFixture());
  });

  it('refuse les segments nuls créés ou produits par un déplacement', () => {
    const document = createRectangleFixture();
    rejectDocument(
      applyCommands(document, [extraWall({ x: 10, y: 20 }, { x: 10, y: 20 })]),
      'zero-length-wall',
    );
    rejectDocument(
      applyCommands(document, [
        { type: 'move-vertex', vertexId: 'ne', point: { x: 0, y: 0 } },
      ]),
      'zero-length-wall',
    );
  });

  it('refuse les références de commande inconnues et les identifiants de sommet réemployés', () => {
    const document = createRectangleFixture();
    const extra = extraWall({ x: 0, y: -100 }, { x: 0, y: -300 });
    expect(
      applyCommands(document, [
        { ...extra, end: { kind: 'existing', id: 'absent' } },
      ]),
    ).toEqual({
      ok: false,
      error: { kind: 'unknown-vertex', id: 'absent', commandIndex: 0 },
    });
    expect(
      applyCommands(document, [
        {
          ...extra,
          start: {
            ...extra.start,
            kind: 'new',
            id: 'nw',
            point: { x: 0, y: 0 },
          },
        },
      ]),
    ).toEqual({
      ok: false,
      error: { kind: 'vertex-id-in-use', id: 'nw', commandIndex: 0 },
    });
    expect(document).toEqual(createRectangleFixture());
  });

  it.each([
    ['cross', { x: 1_000, y: -100 }, { x: 1_000, y: 100 }],
    ['touch', { x: 1_000, y: 0 }, { x: 1_000, y: -100 }],
    ['touch', { x: 0, y: 0 }, { x: -100, y: -100 }],
    ['overlap', { x: 100, y: 0 }, { x: 700, y: 0 }],
  ])(
    'refuse les contacts non pris en charge de type %s',
    (kind, start, end) => {
      const document = createRectangleFixture();
      rejectDocument(
        applyCommands(document, [extraWall(start, end)]),
        'unsupported-intersection',
        {
          kind,
          otherWallId: 'wall-nw',
        },
      );
      expect(document.vertices).toHaveLength(4);
    },
  );

  it('refuse un contact créé par déplacement, même entre murs voisins', () => {
    const document = createRectangleFixture();
    rejectDocument(
      applyCommands(document, [
        { type: 'move-vertex', vertexId: 'ne', point: { x: 0, y: 3_000 } },
      ]),
      'unsupported-intersection',
      { kind: 'overlap', otherWallId: 'wall-nw' },
    );
    expect(document).toEqual(createRectangleFixture());
  });

  it('accepte une prolongation colinéaire avec sommet partagé et sépare les niveaux', () => {
    const document = createRectangleFixture();
    document.levels.push({ id: 'upper', name: 'Étage', elevationMm: 2_800 });
    const extension = extraWall({ x: 0, y: 0 }, { x: -400, y: 0 });
    const result = committed(
      applyCommands(document, [
        { ...extension, start: { kind: 'existing', id: 'nw' } },
      ]),
    );
    expect(result.vertices).toHaveLength(5);
    const upper = extraWall({ x: 0, y: 0 }, { x: 5_000, y: 0 }, 'upper');
    expect(committed(applyCommands(document, [upper])).walls).toHaveLength(5);
    rejectDocument(
      applyCommands(document, [
        { ...upper, start: { kind: 'existing', id: 'nw' } },
      ]),
      'vertex-on-other-level',
    );
  });
});
