import type { Vertex } from '@kukan/core';
import {
  worldToScreen,
  type Point2,
  type ViewTransform,
} from '@kukan/geometry';
import { Circle, Layer, Line, Stage } from 'react-konva/lib/ReactKonvaCore';
import 'konva/lib/shapes/Circle';
import 'konva/lib/shapes/Line';
import {
  DEFAULT_THICKNESS_MM,
  screenPoints,
  type WallAxis,
} from './drawing.ts';
import type { ViewSize } from './view.ts';

const ACCENT = '#ff793d';

export interface DrawingPreview {
  points: readonly Point2[];
  closed: boolean;
}

interface PlanCanvasProps {
  size: ViewSize;
  view: ViewTransform;
  axes: readonly WallAxis[];
  vertices: readonly Vertex[];
  selectedWallId: string | null;
  gridVisible: boolean;
  preview: DrawingPreview | null;
  cursor: { point: Point2; snappedToVertex: boolean } | null;
}

export function PlanCanvas({
  size,
  view,
  axes,
  vertices,
  selectedWallId,
  gridVisible,
  preview,
  cursor,
}: PlanCanvasProps) {
  if (size.width === 0 || size.height === 0) return null;
  const selected = axes.find(({ wall }) => wall.id === selectedWallId);
  const cursorPx = cursor ? worldToScreen(cursor.point, view) : null;
  const previewPx = preview ? screenPoints(preview.points, view) : [];

  return (
    <Stage width={size.width} height={size.height}>
      <Layer listening={false}>
        {gridVisible && (
          <>
            <Line
              points={[0, view.originPx.y, size.width, view.originPx.y]}
              stroke="#3b4149"
              strokeWidth={1}
            />
            <Line
              points={[view.originPx.x, 0, view.originPx.x, size.height]}
              stroke="#3b4149"
              strokeWidth={1}
            />
          </>
        )}
        {axes.map(({ wall, start, end }) => (
          <Line
            key={wall.id}
            points={screenPoints([start, end], view)}
            stroke="#a9b5bf"
            strokeWidth={wall.thickness.mm * view.pixelsPerMm}
          />
        ))}
        {selected && (
          <Line
            points={screenPoints([selected.start, selected.end], view)}
            stroke={ACCENT}
            strokeWidth={selected.wall.thickness.mm * view.pixelsPerMm}
          />
        )}
        {vertices.map((vertex) => {
          const point = worldToScreen(vertex, view);
          const isSelected =
            selected?.start.id === vertex.id || selected?.end.id === vertex.id;
          return (
            <Circle
              key={vertex.id}
              x={point.x}
              y={point.y}
              radius={isSelected ? 4.5 : 3.5}
              fill={isSelected ? ACCENT : '#d1d9e0'}
              stroke="#111315"
              strokeWidth={1}
            />
          );
        })}
        {preview && (
          <>
            <Line
              points={previewPx}
              closed={preview.closed}
              stroke="#ff793d40"
              strokeWidth={DEFAULT_THICKNESS_MM * view.pixelsPerMm}
            />
            <Line
              points={previewPx}
              closed={preview.closed}
              stroke={ACCENT}
              strokeWidth={1.5}
              dash={[6, 4]}
            />
          </>
        )}
        {cursor && cursorPx && (
          <Circle
            x={cursorPx.x}
            y={cursorPx.y}
            radius={cursor.snappedToVertex ? 6.5 : 3}
            fill={cursor.snappedToVertex ? undefined : ACCENT}
            stroke={ACCENT}
            strokeWidth={1.5}
          />
        )}
      </Layer>
    </Stage>
  );
}
