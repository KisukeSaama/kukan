import { describe, expect, it } from 'vitest';
import { createRectangleFixture } from './fixtures.ts';
import { applyCommands, type CommandResult } from './commands.ts';
import {
  commitTransaction,
  createDocumentHistory,
  HISTORY_LIMIT,
  redoTransaction,
  undoTransaction,
} from './history.ts';

function documentFrom(result: CommandResult) {
  if (!result.ok)
    throw new Error('Expected a valid transaction', { cause: result.error });
  return result.document;
}

describe('Dimensions transactionnelles', () => {
  it('conserve le départ et déplace le sommet final dans la direction courante', () => {
    const original = createRectangleFixture();
    const changed = documentFrom(
      applyCommands(original, [
        {
          type: 'reshape-wall',
          wallId: 'wall-nw',
          change: { kind: 'angle', degrees: -30 },
        },
        {
          type: 'reshape-wall',
          wallId: 'wall-nw',
          change: { kind: 'length', mm: 4_000 },
        },
      ]),
    );
    expect(changed.vertices[0]).toEqual(original.vertices[0]);
    expect(changed.vertices[1]).toMatchObject({
      id: 'ne',
      x: 3_464,
      y: -2_000,
    });
    expect(changed.walls[1].startVertexId).toBe(changed.vertices[1].id);
    expect(original.vertices[1]).toMatchObject({ x: 5_000, y: 0 });
  });

  it('enregistre les dimensions indiquées et refuse la dégénérescence du plan', () => {
    const original = createRectangleFixture();
    const changed = documentFrom(
      applyCommands(original, [
        {
          type: 'set-wall-dimension',
          wallId: 'wall-nw',
          dimension: 'thickness',
          mm: 180,
        },
        {
          type: 'set-wall-dimension',
          wallId: 'wall-nw',
          dimension: 'height',
          mm: 2_800,
        },
      ]),
    );
    expect(changed.walls[0]).toMatchObject({
      thickness: { mm: 180, origin: 'stated' },
      height: { mm: 2_800, origin: 'stated' },
    });
    expect(changed.vertices).toEqual(original.vertices);
    expect(
      applyCommands(original, [
        {
          type: 'reshape-wall',
          wallId: 'wall-nw',
          change: { kind: 'angle', degrees: 90 },
        },
      ]),
    ).toMatchObject({
      ok: false,
      error: {
        kind: 'invalid-document',
        issues: expect.arrayContaining([
          expect.objectContaining({
            params: expect.objectContaining({
              reason: 'unsupported-intersection',
            }),
          }),
        ]),
      },
    });
    expect(
      applyCommands(original, [
        {
          type: 'reshape-wall',
          wallId: 'wall-nw',
          change: { kind: 'length', mm: 0 },
        },
      ]),
    ).toMatchObject({ ok: false, error: { kind: 'invalid-wall-shape' } });
  });
});

describe('Historique du document', () => {
  it('annule deux transactions, les rétablit et supprime le futur à la première nouvelle modification', () => {
    const start = createDocumentHistory(createRectangleFixture());
    const moved = commitTransaction(start, [
      { type: 'move-vertex', vertexId: 'ne', point: { x: 5_400, y: 0 } },
    ]).history;
    const removed = commitTransaction(moved, [
      { type: 'remove-wall', wallId: 'wall-nw' },
    ]).history;
    const firstUndo = undoTransaction(removed);
    expect(firstUndo.present).toBe(moved.present);
    const secondUndo = undoTransaction(firstUndo);
    expect(secondUndo.present).toBe(start.present);
    expect(redoTransaction(secondUndo).present).toBe(moved.present);
    expect(redoTransaction(firstUndo).present).toBe(removed.present);

    const branch = commitTransaction(secondUndo, [
      { type: 'rename-document', name: 'Autre version' },
    ]).history;
    expect(branch.future).toHaveLength(0);
    expect(redoTransaction(branch)).toBe(branch);
  });

  it('ne consomme aucun état pour une transaction invalide ou sans changement', () => {
    const start = createDocumentHistory(createRectangleFixture());
    const moved = commitTransaction(start, [
      { type: 'rename-document', name: 'Atelier' },
    ]).history;
    const undone = undoTransaction(moved);
    expect(
      commitTransaction(undone, [
        { type: 'move-vertex', vertexId: 'ne', point: { x: 0, y: 0 } },
      ]),
    ).toMatchObject({ history: undone, result: { ok: false } });
    expect(
      commitTransaction(undone, [
        {
          type: 'set-wall-dimension',
          wallId: 'wall-nw',
          dimension: 'height',
          mm: 2_500,
        },
      ]).history,
    ).toBe(undone);
    expect(redoTransaction(undone).present).toBe(moved.present);
  });

  it('borne l’historique à 100 transactions et conserve un lot comme un seul état', () => {
    let history = createDocumentHistory(createRectangleFixture());
    for (let index = 0; index < HISTORY_LIMIT + 5; index += 1) {
      history = commitTransaction(history, [
        { type: 'rename-document', name: `Plan ${index}` },
        {
          type: 'set-wall-dimension',
          wallId: 'wall-nw',
          dimension: 'height',
          mm: 3_000 + index,
        },
      ]).history;
    }

    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(undoTransaction(history).present).toMatchObject({
      name: 'Plan 103',
      walls: expect.arrayContaining([
        expect.objectContaining({
          id: 'wall-nw',
          height: { mm: 3_103, origin: 'stated' },
        }),
      ]),
    });
    for (let index = 0; index < HISTORY_LIMIT; index += 1)
      history = undoTransaction(history);
    expect(history.past).toHaveLength(0);
    expect(history.future).toHaveLength(HISTORY_LIMIT);
    expect(history.present.name).toBe('Plan 4');
  });
});
