import { applyCommands, type DocumentCommand } from './commands.ts';
import {
  createPlanDocument,
  DEFAULT_WALL_MATERIAL_ID,
  type PlanDocument,
} from './document.ts';

export function createRectangleFixture(): PlanDocument {
  const levelId = 'ground';
  const document = createPlanDocument(
    'reference-rectangle',
    'Rectangle de référence',
    levelId,
  );
  const corners = [
    { id: 'nw', point: { x: 0, y: 0 } },
    { id: 'ne', point: { x: 5_000, y: 0 } },
    { id: 'se', point: { x: 5_000, y: 4_000 } },
    { id: 'sw', point: { x: 0, y: 4_000 } },
  ];

  const commands = corners.map((corner, index): DocumentCommand => {
    const next = corners[(index + 1) % corners.length];
    return {
      type: 'add-wall',
      wall: {
        id: `wall-${corner.id}`,
        levelId,
        thickness: { mm: 150, origin: 'stated' },
        height: { mm: 2_500, origin: 'stated' },
        leftMaterialId: DEFAULT_WALL_MATERIAL_ID,
        rightMaterialId: DEFAULT_WALL_MATERIAL_ID,
      },
      start:
        index === 0
          ? { kind: 'new', ...corner }
          : { kind: 'existing', id: corner.id },
      end:
        index === corners.length - 1
          ? { kind: 'existing', id: next.id }
          : { kind: 'new', ...next },
    };
  });

  const result = applyCommands(document, commands);
  if (!result.ok)
    throw new Error('Invalid reference rectangle', { cause: result.error });
  return result.document;
}
