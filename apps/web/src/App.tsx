import type { PlanDocument } from '@kukan/core';
import {
  Editor2D,
  formatPlanLength,
  getWallAxes,
  isTextEditingTarget,
} from '@kukan/editor-2d';
import { distance } from '@kukan/geometry';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Layers,
  PanelLeft,
  PanelRight,
  Redo2,
  ScanLine,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import { ProjectName } from './ProjectName';
import { usePlanHistory } from './usePlanHistory';
import { WallInspector } from './WallInspector';

export function App() {
  const [isProjectPanelOpen, setProjectPanelOpen] = useState(true);
  const [isInspectorOpen, setInspectorOpen] = useState(true);
  const projectHeading = useRef<HTMLHeadingElement>(null);
  const { history, transact, undo, redo } = usePlanHistory();
  const document = history.present;
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const level = document.levels[0];
  const walls = getWallAxes(
    document,
    document.vertices.filter((vertex) => vertex.levelId === level.id),
    level.id,
  );
  const selectedIndex = walls.findIndex(
    ({ wall }) => wall.id === selectedWallId,
  );
  const selected = walls[selectedIndex];

  function retainSelection(next: PlanDocument) {
    const active = window.document.activeElement;
    if (
      active instanceof HTMLButtonElement &&
      active.dataset.wallId &&
      !next.walls.some(({ id }) => id === active.dataset.wallId)
    ) {
      projectHeading.current?.focus();
    }
    setSelectedWallId((current) =>
      next.walls.some(({ id }) => id === current) ? current : null,
    );
  }

  function deleteWall() {
    if (!selected) return;
    const result = transact([
      { type: 'remove-wall', wallId: selected.wall.id },
    ]);
    if (result.ok) retainSelection(result.document);
  }

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      isTextEditingTarget(event.target)
    )
      return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === 'z') {
      event.preventDefault();
      if (!event.repeat) retainSelection(event.shiftKey ? redo() : undo());
    } else if (event.ctrlKey && key === 'y' && !event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) retainSelection(redo());
    } else if (
      !event.ctrlKey &&
      !event.metaKey &&
      selected &&
      (key === 'delete' || key === 'backspace')
    ) {
      event.preventDefault();
      if (!event.repeat) deleteWall();
    }
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      handleShortcut(event);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="editor">
      <header className="top-bar">
        <div className="brand">
          <ScanLine aria-hidden="true" size={23} strokeWidth={1.7} />
          <span>KŪKAN</span>
        </div>
        <ProjectName
          projectName={document.name}
          onRename={(name) => transact([{ type: 'rename-document', name }])}
        />
        <div className="history-controls" role="group" aria-label="Historique">
          <button
            type="button"
            aria-label="Annuler"
            aria-keyshortcuts="Control+Z Meta+Z"
            title="Annuler (Ctrl/Cmd+Z)"
            aria-disabled={history.past.length === 0}
            onClick={() => retainSelection(undo())}
          >
            <Undo2 aria-hidden="true" size={17} />
          </button>
          <button
            type="button"
            aria-label="Rétablir"
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
            title="Rétablir (Ctrl/Cmd+Maj+Z ou Ctrl+Y)"
            aria-disabled={history.future.length === 0}
            onClick={() => retainSelection(redo())}
          >
            <Redo2 aria-hidden="true" size={17} />
          </button>
        </div>
      </header>

      <div className="view-bar">
        <button
          type="button"
          aria-label="Panneau Projet"
          aria-expanded={isProjectPanelOpen}
          aria-controls="project-panel"
          title={
            isProjectPanelOpen
              ? 'Replier le panneau Projet'
              : 'Déplier le panneau Projet'
          }
          onClick={() => setProjectPanelOpen((open) => !open)}
        >
          <PanelLeft aria-hidden="true" size={18} />
        </button>
        <h1 id="workspace-title">Plan</h1>
        <button
          type="button"
          aria-label="Panneau Inspecteur"
          aria-expanded={isInspectorOpen}
          aria-controls="inspector-panel"
          title={
            isInspectorOpen ? 'Replier l’inspecteur' : 'Déplier l’inspecteur'
          }
          onClick={() => setInspectorOpen((open) => !open)}
        >
          <PanelRight aria-hidden="true" size={18} />
        </button>
      </div>

      <div className="editor-body">
        <aside
          id="project-panel"
          className="side-panel project-panel"
          aria-labelledby="project-title"
          hidden={!isProjectPanelOpen}
        >
          <h2 id="project-title" ref={projectHeading} tabIndex={-1}>
            <Layers aria-hidden="true" size={16} />
            Projet
          </h2>
          <div className="project-level">
            <h3>{level.name}</h3>
            <span>
              {walls.length} {walls.length > 1 ? 'murs' : 'mur'}
            </span>
          </div>
          {walls.length > 0 && (
            <ul className="project-walls" aria-label="Murs du niveau">
              {walls.map(({ wall, start, end }, index) => (
                <li key={wall.id}>
                  <button
                    type="button"
                    data-wall-id={wall.id}
                    aria-pressed={selectedWallId === wall.id}
                    onClick={() => setSelectedWallId(wall.id)}
                  >
                    <span>Mur {index + 1}</span>
                    <span>{formatPlanLength(distance(start, end))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="workspace" aria-labelledby="workspace-title">
          <Editor2D
            document={document}
            levelId={level.id}
            selectedWallId={selectedWallId}
            onCommands={transact}
            onSelectionChange={setSelectedWallId}
          />
        </main>

        <aside
          id="inspector-panel"
          className="side-panel inspector-panel"
          aria-labelledby="inspector-title"
          hidden={!isInspectorOpen}
        >
          <h2 id="inspector-title">
            <SlidersHorizontal aria-hidden="true" size={16} />
            Inspecteur
          </h2>
          {selected ? (
            <WallInspector
              key={selected.wall.id}
              {...selected}
              number={selectedIndex + 1}
              transact={transact}
            />
          ) : (
            <p>Aucune sélection.</p>
          )}
        </aside>
      </div>

      <footer className="status-bar">
        <span>Session locale</span>
        <span>Modifications en mémoire</span>
      </footer>
    </div>
  );
}
