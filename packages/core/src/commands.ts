import {
  distance,
  roundMillimeters,
  segmentAngleDegrees,
  type Point2,
} from '@kukan/geometry';
import type { z } from 'zod';
import {
  planDocumentSchema,
  type PlanDocument,
  type Vertex,
  type Wall,
} from './document.ts';

type WallEndpoint =
  { kind: 'existing'; id: string } | { kind: 'new'; id: string; point: Point2 };

export type DocumentCommand =
  | { type: 'rename-document'; name: string }
  | {
      type: 'add-wall';
      wall: Omit<Wall, 'startVertexId' | 'endVertexId'>;
      start: WallEndpoint;
      end: WallEndpoint;
    }
  | { type: 'move-vertex'; vertexId: string; point: Point2 }
  | { type: 'move-wall'; wallId: string; delta: Point2 }
  | {
      type: 'reshape-wall';
      wallId: string;
      change:
        { kind: 'length'; mm: number } | { kind: 'angle'; degrees: number };
    }
  | {
      type: 'set-wall-dimension';
      wallId: string;
      dimension: 'thickness' | 'height';
      mm: number;
    }
  | { type: 'remove-wall'; wallId: string }
  | { type: 'reverse-wall'; wallId: string };

interface CommandError {
  kind:
    | 'unknown-wall'
    | 'unknown-vertex'
    | 'vertex-id-in-use'
    | 'invalid-wall-delta'
    | 'invalid-wall-shape';
  id: string;
  commandIndex: number;
}

export type CommandResult =
  | { ok: true; document: PlanDocument }
  | {
      ok: false;
      error:
        | CommandError
        | { kind: 'invalid-document'; issues: readonly z.ZodIssue[] };
    };

function prepareEndpoint(
  endpoint: WallEndpoint,
  levelId: string,
  vertices: Vertex[],
): 'unknown-vertex' | 'vertex-id-in-use' | undefined {
  const exists = vertices.some(({ id }) => id === endpoint.id);
  if (endpoint.kind === 'existing')
    return exists ? undefined : 'unknown-vertex';
  if (exists) return 'vertex-id-in-use';

  vertices.push({
    id: endpoint.id,
    levelId,
    x: endpoint.point.x,
    y: endpoint.point.y,
  });
}

function reshapeWall(
  draft: PlanDocument,
  wall: Wall,
  change: Extract<DocumentCommand, { type: 'reshape-wall' }>['change'],
): boolean {
  const start = draft.vertices.find(({ id }) => id === wall.startVertexId);
  const endIndex = draft.vertices.findIndex(
    ({ id }) => id === wall.endVertexId,
  );
  if (!start || endIndex === -1) return false;
  const end = draft.vertices[endIndex];
  const currentLength = distance(start, end);
  if (!currentLength) return false;

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let x: number;
  let y: number;
  if (change.kind === 'length') {
    if (!Number.isSafeInteger(change.mm) || change.mm <= 0) return false;
    x = start.x + (dx / currentLength) * change.mm;
    y = start.y + (dy / currentLength) * change.mm;
  } else {
    if (!Number.isFinite(change.degrees)) return false;
    const degrees = ((change.degrees % 360) + 360) % 360;
    if (degrees === segmentAngleDegrees({ start, end })) return true;
    const angle = degrees * (Math.PI / 180);
    x = start.x + Math.cos(angle) * currentLength;
    y = start.y + Math.sin(angle) * currentLength;
  }
  try {
    draft.vertices[endIndex] = {
      ...end,
      x: roundMillimeters(x),
      y: roundMillimeters(y),
    };
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export function applyCommands(
  document: PlanDocument,
  commands: readonly DocumentCommand[],
): CommandResult {
  const draft: PlanDocument = {
    ...document,
    vertices: [...document.vertices],
    walls: [...document.walls],
  };
  const removedEndpoints = new Set<string>();

  for (const [commandIndex, command] of commands.entries()) {
    if (command.type === 'rename-document') {
      draft.name = command.name;
      continue;
    }

    if (command.type === 'add-wall') {
      for (const endpoint of [command.start, command.end]) {
        const error = prepareEndpoint(
          endpoint,
          command.wall.levelId,
          draft.vertices,
        );
        if (error)
          return {
            ok: false,
            error: { kind: error, id: endpoint.id, commandIndex },
          };
      }
      draft.walls.push({
        ...command.wall,
        startVertexId: command.start.id,
        endVertexId: command.end.id,
      });
      continue;
    }

    if (command.type === 'move-vertex') {
      const index = draft.vertices.findIndex(
        ({ id }) => id === command.vertexId,
      );
      if (index === -1) {
        return {
          ok: false,
          error: { kind: 'unknown-vertex', id: command.vertexId, commandIndex },
        };
      }
      draft.vertices[index] = {
        ...draft.vertices[index],
        x: command.point.x,
        y: command.point.y,
      };
      continue;
    }

    const index = draft.walls.findIndex(({ id }) => id === command.wallId);
    if (index === -1) {
      return {
        ok: false,
        error: { kind: 'unknown-wall', id: command.wallId, commandIndex },
      };
    }

    const wall = draft.walls[index];
    switch (command.type) {
      case 'move-wall':
        if (
          !Number.isSafeInteger(command.delta.x) ||
          !Number.isSafeInteger(command.delta.y)
        ) {
          return {
            ok: false,
            error: { kind: 'invalid-wall-delta', id: wall.id, commandIndex },
          };
        }
        draft.vertices = draft.vertices.map((vertex) => {
          if (
            vertex.id !== wall.startVertexId &&
            vertex.id !== wall.endVertexId
          )
            return vertex;
          return {
            ...vertex,
            x: vertex.x + command.delta.x,
            y: vertex.y + command.delta.y,
          };
        });
        break;
      case 'reshape-wall':
        if (!reshapeWall(draft, wall, command.change)) {
          return {
            ok: false,
            error: { kind: 'invalid-wall-shape', id: wall.id, commandIndex },
          };
        }
        break;
      case 'set-wall-dimension':
        if (wall[command.dimension].mm !== command.mm) {
          draft.walls[index] = {
            ...wall,
            [command.dimension]: { mm: command.mm, origin: 'stated' },
          };
        }
        break;
      case 'remove-wall':
        draft.walls.splice(index, 1);
        removedEndpoints.add(wall.startVertexId);
        removedEndpoints.add(wall.endVertexId);
        break;
      case 'reverse-wall':
        draft.walls[index] = {
          ...wall,
          startVertexId: wall.endVertexId,
          endVertexId: wall.startVertexId,
          leftMaterialId: wall.rightMaterialId,
          rightMaterialId: wall.leftMaterialId,
        };
        break;
    }
  }

  if (removedEndpoints.size > 0) {
    for (const wall of draft.walls) {
      removedEndpoints.delete(wall.startVertexId);
      removedEndpoints.delete(wall.endVertexId);
    }
    draft.vertices = draft.vertices.filter(
      ({ id }) => !removedEndpoints.has(id),
    );
  }

  const result = planDocumentSchema.safeParse(draft);
  if (!result.success)
    return {
      ok: false,
      error: { kind: 'invalid-document', issues: result.error.issues },
    };
  return { ok: true, document: result.data };
}
