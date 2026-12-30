import type {
  CommandResult,
  DocumentCommand,
  PlanDocument,
  Vertex,
} from '@kukan/core';
import { distance, worldToScreen, type Point2 } from '@kukan/geometry';
import { BrickWall, Focus, Grid2X2, MousePointer2, Square } from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { PlanCanvas, type DrawingPreview } from './PlanCanvas.tsx';
import {
  buildWallCommands,
  findVertexAt,
  findWallAt,
  formatPlanLength,
  getDrawingPoint,
  getWallAxes,
  rectangleCorners,
  samePoint,
  type DrawingTool,
} from './drawing.ts';
import { isTextEditingTarget } from './keyboard.ts';
import {
  fitWalls,
  gridStepForScale,
  INITIAL_VIEW,
  zoomAt,
  type ViewSize,
} from './view.ts';

const tools = [
  { id: 'select', label: 'Sélection', key: 'V', icon: MousePointer2 },
  { id: 'wall', label: 'Mur', key: 'W', icon: BrickWall },
  { id: 'rectangle', label: 'Rectangle', key: 'R', icon: Square },
] as const;

const hints: Record<DrawingTool, string> = {
  select: 'Cliquez sur un mur ou glissez un sommet.',
  wall: 'Cliquez pour démarrer un mur.',
  rectangle: 'Glissez d’un coin à l’autre.',
};

type Draft =
  | { kind: 'wall'; start: Point2; first: Point2 }
  | { kind: 'rectangle'; start: Point2 };

type Gesture =
  | { kind: 'pan'; id: number; pointer: Point2; origin: Point2 }
  | { kind: 'rectangle'; id: number; pointer: Point2; start: Point2 }
  | {
      kind: 'vertex';
      id: number;
      pointer: Point2;
      vertex: Vertex;
      document: PlanDocument;
    };

interface Editor2DProps {
  document: PlanDocument;
  levelId: string;
  selectedWallId: string | null;
  onCommands: (commands: readonly DocumentCommand[]) => CommandResult;
  onSelectionChange: (id: string | null) => void;
}

function localPoint(
  element: HTMLElement,
  event: { clientX: number; clientY: number },
): Point2 {
  const bounds = element.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function errorText(
  result: Extract<CommandResult, { ok: false }>,
  fallback: string,
): string {
  if (result.error.kind === 'invalid-document') {
    for (const issue of result.error.issues) {
      if (issue.code !== 'custom') continue;
      if (issue.params?.reason === 'duplicate-wall')
        return 'Ce mur existe déjà.';
      if (issue.params?.reason === 'zero-length-wall')
        return 'Un mur aurait une longueur nulle.';
      if (issue.params?.reason === 'unsupported-intersection') {
        return 'Les murs doivent se rejoindre par un sommet partagé.';
      }
    }
  }
  return fallback;
}

export function Editor2D({
  document,
  levelId,
  selectedWallId,
  onCommands,
  onSelectionChange,
}: Editor2DProps) {
  const surface = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const hintId = useId();
  const [size, setSize] = useState<ViewSize>({ width: 0, height: 0 });
  const [view, setView] = useState(INITIAL_VIEW);
  const [gridVisible, setGridVisible] = useState(true);
  const [tool, setTool] = useState<DrawingTool>('select');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pointer, setPointer] = useState<Point2 | null>(null);
  const [orthogonal, setOrthogonal] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [panning, setPanning] = useState(false);
  const [notice, setNotice] = useState('');
  const [vertexPreview, setVertexPreview] = useState<{
    vertex: Vertex;
    document: PlanDocument;
  } | null>(null);
  const gridStep = gridStepForScale(view.pixelsPerMm);
  const vertices = useMemo(
    () => document.vertices.filter((vertex) => vertex.levelId === levelId),
    [document.vertices, levelId],
  );
  const axes = useMemo(
    () => getWallAxes(document, vertices, levelId),
    [document, levelId, vertices],
  );

  function pointAt(screen: Point2, start?: Point2, excludedId?: string) {
    return getDrawingPoint(
      screen,
      view,
      excludedId ? vertices.filter(({ id }) => id !== excludedId) : vertices,
      gridVisible ? gridStep : undefined,
      start,
    );
  }

  const cursor =
    pointer && tool !== 'select' && !panning && !spaceHeld
      ? pointAt(
          pointer,
          orthogonal && draft?.kind === 'wall' ? draft.start : undefined,
        )
      : null;
  let preview: DrawingPreview | null = null;
  let dimension = '';
  if (draft && cursor && !samePoint(draft.start, cursor.point)) {
    if (draft.kind === 'wall') {
      preview = { points: [draft.start, cursor.point], closed: false };
      dimension = formatPlanLength(distance(draft.start, cursor.point));
    } else {
      const width = Math.abs(cursor.point.x - draft.start.x);
      const height = Math.abs(cursor.point.y - draft.start.y);
      if (width > 0 && height > 0) {
        preview = {
          points: rectangleCorners(draft.start, cursor.point),
          closed: true,
        };
        dimension = `${formatPlanLength(width)} × ${formatPlanLength(height)}`;
      }
    }
  }

  function clearDraft() {
    const active = gesture.current;
    if (active && active.kind !== 'pan') {
      gesture.current = null;
      if (surface.current?.hasPointerCapture(active.id))
        surface.current.releasePointerCapture(active.id);
    }
    setDraft(null);
    setVertexPreview(null);
    setNotice('');
  }

  function changeTool(next: DrawingTool) {
    clearDraft();
    setTool(next);
  }

  function recenter() {
    setView(fitWalls(axes, size));
  }

  function commitWalls(points: readonly Point2[], closed: boolean): boolean {
    const result = onCommands(
      buildWallCommands(document, levelId, vertices, points, closed),
    );
    if (!result.ok) {
      setNotice(errorText(result, 'Le tracé ne peut pas être ajouté au plan.'));
      return false;
    }
    setNotice('');
    return true;
  }

  function drawWall(screen: Point2, shiftKey: boolean) {
    setNotice('');
    const { point } = pointAt(
      screen,
      shiftKey && draft?.kind === 'wall' ? draft.start : undefined,
    );
    if (draft?.kind !== 'wall') {
      setDraft({ kind: 'wall', start: point, first: point });
      return;
    }
    if (samePoint(draft.start, point)) return;
    if (commitWalls([draft.start, point], false)) {
      setDraft(
        samePoint(draft.first, point) ? null : { ...draft, start: point },
      );
    }
  }

  const keyDown = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      isTextEditingTarget(target)
    )
      return;

    if (event.key === 'Shift') setOrthogonal(true);
    if (
      event.code === 'Space' &&
      !(
        target instanceof HTMLElement &&
        target.closest('button, a, [role="button"]')
      )
    ) {
      event.preventDefault();
      setSpaceHeld(true);
    }
    if (event.repeat) return;

    const nextTool = tools.find(
      ({ key }) => key.toLowerCase() === event.key.toLowerCase(),
    );
    if (nextTool) changeTool(nextTool.id);
    else if (event.key.toLowerCase() === 'g')
      setGridVisible((visible) => !visible);
    else if (event.key.toLowerCase() === 'f') recenter();
    else if (event.key === 'Escape') clearDraft();
  });

  useEffect(() => {
    const element = surface.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setSize({
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      });
    });
    observer.observe(element);

    function handleWheel(event: WheelEvent) {
      event.preventDefault();
      if (!element || gesture.current) return;
      const anchor = localPoint(element, event);
      const units =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? element.clientHeight
            : 1;
      const factor = Math.exp(-event.deltaY * units * 0.0015);
      setPointer(anchor);
      setView((current) => zoomAt(current, anchor, factor));
    }
    function handleKeyDown(event: KeyboardEvent) {
      keyDown(event);
    }
    function handleKeyUp(event: KeyboardEvent) {
      if (event.key === 'Shift') setOrthogonal(false);
      if (event.code === 'Space') setSpaceHeld(false);
    }
    function resetModifiers() {
      setOrthogonal(false);
      setSpaceHeld(false);
    }

    element.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', resetModifiers);
    return () => {
      observer.disconnect();
      element.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', resetModifiers);
    };
  }, []);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (
      !event.isPrimary ||
      gesture.current ||
      (event.button !== 0 && event.button !== 1)
    )
      return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const point = localPoint(event.currentTarget, event);
    setPointer(point);
    if (event.button === 1 || spaceHeld) {
      gesture.current = {
        kind: 'pan',
        id: event.pointerId,
        pointer: point,
        origin: view.originPx,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setPanning(true);
    } else if (tool === 'wall') {
      drawWall(point, event.shiftKey);
    } else if (tool === 'rectangle') {
      const start = pointAt(point).point;
      gesture.current = {
        kind: 'rectangle',
        id: event.pointerId,
        pointer: point,
        start,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setDraft({ kind: 'rectangle', start });
      setNotice('');
    } else {
      setNotice('');
      const vertex = findVertexAt(point, view, vertices);
      if (!vertex) {
        onSelectionChange(findWallAt(point, view, axes));
        return;
      }
      const incident = axes.filter(
        ({ start, end }) => start.id === vertex.id || end.id === vertex.id,
      );
      if (!incident.some(({ wall }) => wall.id === selectedWallId)) {
        onSelectionChange(incident[0]?.wall.id ?? null);
      }
      gesture.current = {
        kind: 'vertex',
        id: event.pointerId,
        pointer: point,
        vertex,
        document,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function draggedVertex(
    active: Extract<Gesture, { kind: 'vertex' }>,
    pointer: Point2,
  ): Vertex {
    const origin = worldToScreen(active.vertex, view);
    const { point } = pointAt(
      {
        x: origin.x + pointer.x - active.pointer.x,
        y: origin.y + pointer.y - active.pointer.y,
      },
      undefined,
      active.vertex.id,
    );
    return { ...active.vertex, ...point };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    const point = localPoint(event.currentTarget, event);
    setPointer(point);
    const active = gesture.current;
    if (
      active?.kind === 'vertex' &&
      active.id === event.pointerId &&
      active.document === document
    ) {
      if (distance(point, active.pointer) < 3) setVertexPreview(null);
      else setVertexPreview({ vertex: draggedVertex(active, point), document });
    }
    if (active?.kind === 'pan' && active.id === event.pointerId) {
      setView((current) => ({
        ...current,
        originPx: {
          x: active.origin.x + point.x - active.pointer.x,
          y: active.origin.y + point.y - active.pointer.y,
        },
      }));
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (active?.id !== event.pointerId) return;
    gesture.current = null;
    if (active.kind === 'pan') {
      setPanning(false);
      return;
    }
    const screen = localPoint(event.currentTarget, event);
    if (active.kind === 'vertex') {
      setVertexPreview(null);
      if (active.document !== document || distance(screen, active.pointer) < 3)
        return;
      const vertex = draggedVertex(active, screen);
      if (samePoint(active.vertex, vertex)) return;
      const result = onCommands([
        { type: 'move-vertex', vertexId: vertex.id, point: vertex },
      ]);
      if (!result.ok)
        setNotice(errorText(result, 'Le sommet ne peut pas être déplacé.'));
      return;
    }
    const end = pointAt(screen).point;
    setDraft(null);
    if (
      distance(screen, active.pointer) < 3 ||
      active.start.x === end.x ||
      active.start.y === end.y
    )
      return;
    commitWalls(rectangleCorners(active.start, end), true);
  }

  function cancelGesture(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (active?.id !== event.pointerId) return;
    gesture.current = null;
    setPanning(false);
    if (active.kind === 'rectangle') setDraft(null);
    if (active.kind === 'vertex') setVertexPreview(null);
  }

  const dimensionAnchor = cursor ? worldToScreen(cursor.point, view) : null;
  const smallGridPx = gridStep * view.pixelsPerMm;
  const scaleLength = gridStep * 5;
  const hint =
    draft?.kind === 'wall'
      ? 'Cliquez pour continuer · Maj pour tracer droit · Échap pour arrêter'
      : hints[tool];
  const moved =
    vertexPreview?.document === document ? vertexPreview.vertex : null;
  const hoveredVertex =
    pointer && tool === 'select' && !panning
      ? findVertexAt(pointer, view, vertices)
      : undefined;

  return (
    <div className="plan-editor">
      <div
        ref={surface}
        className="plan-surface"
        role="region"
        aria-label="Surface de dessin"
        aria-describedby={hintId}
        tabIndex={0}
        style={{
          cursor: panning
            ? 'grabbing'
            : spaceHeld
              ? 'grab'
              : tool === 'select'
                ? moved
                  ? 'grabbing'
                  : hoveredVertex
                    ? 'grab'
                    : 'default'
                : 'crosshair',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelGesture}
        onLostPointerCapture={cancelGesture}
        onPointerLeave={() => {
          if (!gesture.current) setPointer(null);
        }}
      >
        <div
          className={gridVisible ? 'plan-scene plan-grid' : 'plan-scene'}
          aria-hidden="true"
          style={{
            backgroundPosition: `${view.originPx.x}px ${view.originPx.y}px`,
            backgroundSize: `${smallGridPx * 5}px ${smallGridPx * 5}px, ${smallGridPx * 5}px ${smallGridPx * 5}px, ${smallGridPx}px ${smallGridPx}px, ${smallGridPx}px ${smallGridPx}px`,
          }}
        >
          <PlanCanvas
            size={size}
            view={view}
            axes={
              moved
                ? axes.map((axis) => ({
                    ...axis,
                    start: axis.start.id === moved.id ? moved : axis.start,
                    end: axis.end.id === moved.id ? moved : axis.end,
                  }))
                : axes
            }
            vertices={
              moved
                ? vertices.map((vertex) =>
                    vertex.id === moved.id ? moved : vertex,
                  )
                : vertices
            }
            selectedWallId={selectedWallId}
            gridVisible={gridVisible}
            preview={preview}
            cursor={cursor}
          />
        </div>
      </div>

      <div className="plan-controls" role="group" aria-label="Outils du plan">
        {tools.map(({ id, label, key, icon: Icon }) => (
          <button
            key={id}
            type="button"
            title={`${label} (${key})`}
            aria-keyshortcuts={key}
            aria-pressed={tool === id}
            onClick={(event) => {
              changeTool(id);
              if (event.detail > 0)
                surface.current?.focus({ preventScroll: true });
            }}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
        <span className="plan-controls-divider" aria-hidden="true" />
        <button
          type="button"
          aria-label="Grille"
          title="Grille (G)"
          aria-keyshortcuts="G"
          aria-pressed={gridVisible}
          onClick={() => setGridVisible((visible) => !visible)}
        >
          <Grid2X2 size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Recentrer"
          title="Recentrer (F)"
          aria-keyshortcuts="F"
          onClick={recenter}
        >
          <Focus size={17} aria-hidden="true" />
        </button>
      </div>

      {dimension && dimensionAnchor && (
        <div
          className="plan-dimension"
          style={{
            left: Math.max(
              8,
              Math.min(dimensionAnchor.x + 14, size.width - 156),
            ),
            top: Math.max(
              58,
              Math.min(dimensionAnchor.y - 30, size.height - 65),
            ),
          }}
        >
          {dimension}
        </div>
      )}

      <div className="plan-readout">
        <div
          className="plan-scale"
          role="img"
          aria-label={`Échelle ${formatPlanLength(scaleLength)}`}
        >
          <span>{formatPlanLength(scaleLength)}</span>
          <span
            className="plan-scale-line"
            aria-hidden="true"
            style={{ width: scaleLength * view.pixelsPerMm }}
          />
        </div>
        <p
          id={hintId}
          className={notice ? 'plan-hint plan-notice' : 'plan-hint'}
          role="status"
        >
          {notice || hint}
        </p>
      </div>
    </div>
  );
}
