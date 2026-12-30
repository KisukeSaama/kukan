import type { PlanDocument } from './document.ts';
import {
  applyCommands,
  type CommandResult,
  type DocumentCommand,
} from './commands.ts';

export const HISTORY_LIMIT = 100;

export interface DocumentHistory {
  readonly past: readonly PlanDocument[];
  readonly present: PlanDocument;
  readonly future: readonly PlanDocument[];
}

export function createDocumentHistory(document: PlanDocument): DocumentHistory {
  return { past: [], present: document, future: [] };
}

export function commitTransaction(
  history: DocumentHistory,
  commands: readonly DocumentCommand[],
): { history: DocumentHistory; result: CommandResult } {
  const result = applyCommands(history.present, commands);
  if (!result.ok) return { history, result };
  if (JSON.stringify(result.document) === JSON.stringify(history.present)) {
    return { history, result: { ok: true, document: history.present } };
  }
  return {
    result,
    history: {
      past: [...history.past.slice(1 - HISTORY_LIMIT), history.present],
      present: result.document,
      future: [],
    },
  };
}

export function undoTransaction(history: DocumentHistory): DocumentHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoTransaction(history: DocumentHistory): DocumentHistory {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future };
}
