import { intersectSegments } from '@kukan/geometry';
import { z } from 'zod';

export const PLAN_DOCUMENT_VERSION = 1;
export const DEFAULT_WALL_MATERIAL_ID = 'neutral-wall';

const nonBlankString = z.string().regex(/\S/);
const measurement = z.strictObject({
  mm: z.int().positive(),
  origin: z.enum(['measured', 'stated', 'inferred', 'default']),
});

const level = z.strictObject({
  id: nonBlankString,
  name: nonBlankString,
  elevationMm: z.int(),
});

const vertex = z.strictObject({
  id: nonBlankString,
  levelId: nonBlankString,
  x: z.int(),
  y: z.int(),
});

const material = z.strictObject({
  id: nonBlankString,
  name: nonBlankString,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
});

const wall = z.strictObject({
  id: nonBlankString,
  levelId: nonBlankString,
  startVertexId: nonBlankString,
  endVertexId: nonBlankString,
  thickness: measurement,
  height: measurement,
  leftMaterialId: nonBlankString,
  rightMaterialId: nonBlankString,
});

const documentShape = z.strictObject({
  version: z.literal(PLAN_DOCUMENT_VERSION),
  id: nonBlankString,
  name: nonBlankString,
  levels: z.array(level).min(1),
  vertices: z.array(vertex),
  walls: z.array(wall),
  materials: z.array(material),
});

export type Wall = z.infer<typeof wall>;
export type Vertex = z.infer<typeof vertex>;
export type PlanDocument = z.infer<typeof documentShape>;

type EntityCollection = 'levels' | 'vertices' | 'walls' | 'materials';

function indexEntities<T extends { id: string }>(
  entities: readonly T[],
  collection: EntityCollection,
  ctx: z.RefinementCtx,
): Map<string, T> {
  const index = new Map<string, T>();
  for (const [position, entity] of entities.entries()) {
    if (index.has(entity.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [collection, position, 'id'],
        message: 'Duplicate identifier',
        params: { reason: 'duplicate-id' },
      });
    } else {
      index.set(entity.id, entity);
    }
  }
  return index;
}

interface WallAxis {
  wallId: string;
  start: Vertex;
  end: Vertex;
}

export const planDocumentSchema = documentShape.superRefine((document, ctx) => {
  const levels = indexEntities(document.levels, 'levels', ctx);
  const vertices = indexEntities(document.vertices, 'vertices', ctx);
  const materials = indexEntities(document.materials, 'materials', ctx);
  indexEntities(document.walls, 'walls', ctx);

  for (const [index, vertex] of document.vertices.entries()) {
    if (!levels.has(vertex.levelId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['vertices', index, 'levelId'],
        message: 'Unknown level',
        params: { reason: 'unknown-level' },
      });
    }
  }

  const axesByLevel = new Map<string, WallAxis[]>();
  for (const [index, wall] of document.walls.entries()) {
    if (!levels.has(wall.levelId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['walls', index, 'levelId'],
        message: 'Unknown level',
        params: { reason: 'unknown-level' },
      });
    }

    for (const key of ['leftMaterialId', 'rightMaterialId'] as const) {
      if (!materials.has(wall[key])) {
        ctx.addIssue({
          code: 'custom',
          path: ['walls', index, key],
          message: 'Unknown material',
          params: { reason: 'unknown-material' },
        });
      }
    }

    const start = vertices.get(wall.startVertexId);
    const end = vertices.get(wall.endVertexId);
    for (const [key, vertex] of [
      ['startVertexId', start],
      ['endVertexId', end],
    ] as const) {
      if (!vertex || vertex.levelId !== wall.levelId) {
        ctx.addIssue({
          code: 'custom',
          path: ['walls', index, key],
          message: 'Wall endpoint must reference a vertex on the same level',
          params: {
            reason: vertex ? 'vertex-on-other-level' : 'unknown-vertex',
          },
        });
      }
    }
    if (
      !start ||
      !end ||
      start.levelId !== wall.levelId ||
      end.levelId !== wall.levelId
    )
      continue;

    if (start.x === end.x && start.y === end.y) {
      ctx.addIssue({
        code: 'custom',
        path: ['walls', index],
        message: 'Wall axis has zero length',
        params: { reason: 'zero-length-wall' },
      });
      continue;
    }

    const axis = { wallId: wall.id, start, end };
    const others = axesByLevel.get(wall.levelId) ?? [];
    for (const other of others) {
      const sharesStart =
        start.id === other.start.id || start.id === other.end.id;
      const sharesEnd = end.id === other.start.id || end.id === other.end.id;
      if (sharesStart && sharesEnd) {
        ctx.addIssue({
          code: 'custom',
          path: ['walls', index],
          message: 'Duplicate wall between the same vertices',
          params: { reason: 'duplicate-wall', otherWallId: other.wallId },
        });
        continue;
      }

      const intersection = intersectSegments(axis, other);
      if (intersection.kind === 'none') continue;
      if (intersection.kind === 'touch' && (sharesStart || sharesEnd)) continue;

      ctx.addIssue({
        code: 'custom',
        path: ['walls', index],
        message: 'Wall axes may only meet at a shared endpoint',
        params: {
          reason: 'unsupported-intersection',
          kind: intersection.kind,
          otherWallId: other.wallId,
        },
      });
    }
    others.push(axis);
    axesByLevel.set(wall.levelId, others);
  }
});

export function createPlanDocument(
  id: string,
  name: string,
  levelId: string,
): PlanDocument {
  return planDocumentSchema.parse({
    version: PLAN_DOCUMENT_VERSION,
    id,
    name,
    levels: [{ id: levelId, name: 'Rez-de-chaussée', elevationMm: 0 }],
    vertices: [],
    walls: [],
    materials: [
      { id: DEFAULT_WALL_MATERIAL_ID, name: 'Neutre', color: '#D8D4CD' },
    ],
  });
}
