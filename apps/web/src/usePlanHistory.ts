import {
  commitTransaction,
  createDocumentHistory,
  createPlanDocument,
  redoTransaction,
  undoTransaction,
  type DocumentCommand,
  type DocumentHistory,
} from '@kukan/core';
import { useRef, useState } from 'react';
import { DEFAULT_PROJECT_NAME } from './project-name';

export function usePlanHistory() {
  const [history, setHistory] = useState(() =>
    createDocumentHistory(
      createPlanDocument('local-plan', DEFAULT_PROJECT_NAME, 'ground'),
    ),
  );
  const latest = useRef(history);

  function publish(next: DocumentHistory) {
    if (latest.current !== next) {
      latest.current = next;
      setHistory(next);
    }
    return next.present;
  }

  function transact(commands: readonly DocumentCommand[]) {
    const outcome = commitTransaction(latest.current, commands);
    publish(outcome.history);
    return outcome.result;
  }

  return {
    history,
    transact,
    undo: () => publish(undoTransaction(latest.current)),
    redo: () => publish(redoTransaction(latest.current)),
  };
}
