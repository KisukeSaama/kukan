import type { CommandResult, DocumentCommand, Vertex, Wall } from '@kukan/core';
import {
  distance,
  metersToMm,
  mmToMeters,
  roundMillimeters,
  segmentAngleDegrees,
} from '@kukan/geometry';
import { useId, useState } from 'react';
import { formatMeasurement, parseFrenchDecimal } from './measurements';

interface MeasurementFieldProps {
  label: string;
  value: number;
  unit: string;
  precision?: number;
  onCommit: (value: number) => string | undefined;
}

function MeasurementField({
  label,
  value,
  unit,
  precision = 3,
  onCommit,
}: MeasurementFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<{
    text: string;
    base: number;
    error?: string;
  } | null>(null);
  if (draft && draft.base !== value) setDraft(null);
  const active = draft?.base === value ? draft : null;
  const text = active?.text ?? formatMeasurement(value, precision);
  const error = active?.error;

  function commit() {
    if (!active) return;
    if (active.text === formatMeasurement(value, precision)) {
      setDraft(null);
      return;
    }
    const parsed = parseFrenchDecimal(active.text);
    const issue =
      parsed === null ? 'Saisissez un nombre décimal.' : onCommit(parsed);
    setDraft(issue ? { ...active, error: issue } : null);
  }

  return (
    <div className="wall-field">
      <label htmlFor={id}>{label}</label>
      <div className="wall-input">
        <input
          id={id}
          value={text}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-unit ${id}-error` : `${id}-unit`}
          onChange={(event) =>
            setDraft({ text: event.target.value, base: value })
          }
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              commit();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              setDraft(null);
            }
          }}
        />
        <span id={`${id}-unit`}>{unit}</span>
      </div>
      {error && (
        <span id={`${id}-error`} className="wall-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

interface WallInspectorProps {
  wall: Wall;
  start: Vertex;
  end: Vertex;
  number: number;
  transact: (commands: readonly DocumentCommand[]) => CommandResult;
}

export function WallInspector({
  wall,
  start,
  end,
  number,
  transact,
}: WallInspectorProps) {
  function commit(command: DocumentCommand): string | undefined {
    const result = transact([command]);
    if (result.ok) return;
    if (result.error.kind === 'invalid-document') {
      for (const issue of result.error.issues) {
        if (issue.code !== 'custom') continue;
        if (issue.params?.reason === 'unsupported-intersection') {
          return 'Cette modification crée une intersection non prise en charge.';
        }
        if (issue.params?.reason === 'zero-length-wall')
          return 'Un mur aurait une longueur nulle.';
        if (issue.params?.reason === 'duplicate-wall')
          return 'Cette modification crée un mur en double.';
      }
    }
    return 'Cette modification est hors des limites du plan.';
  }

  function commitMillimeters(
    mm: number,
    positive: boolean,
    commandFor: (value: number) => DocumentCommand,
  ): string | undefined {
    let rounded;
    try {
      rounded = roundMillimeters(mm);
    } catch (error) {
      if (error instanceof RangeError)
        return 'La valeur est hors des limites du plan.';
      throw error;
    }
    if (positive && rounded <= 0) return 'Saisissez une valeur positive.';
    return commit(commandFor(rounded));
  }

  const wallId = wall.id;
  return (
    <div className="wall-summary">
      <h3>Mur {number}</h3>
      <fieldset className="wall-fields">
        <legend>Position du départ</legend>
        {(['x', 'y'] as const).map((axis) => (
          <MeasurementField
            key={axis}
            label={axis.toUpperCase()}
            unit="m"
            value={mmToMeters(start[axis])}
            onCommit={(value) =>
              commitMillimeters(metersToMm(value), false, (mm) => ({
                type: 'move-wall',
                wallId,
                delta: { x: 0, y: 0, [axis]: mm - start[axis] },
              }))
            }
          />
        ))}
      </fieldset>
      <fieldset className="wall-fields">
        <legend>Dimensions</legend>
        <MeasurementField
          label="Longueur sur axe"
          value={mmToMeters(distance(start, end))}
          unit="m"
          onCommit={(value) =>
            commitMillimeters(metersToMm(value), true, (mm) => ({
              type: 'reshape-wall',
              wallId,
              change: { kind: 'length', mm },
            }))
          }
        />
        <MeasurementField
          label="Angle"
          value={segmentAngleDegrees({ start, end }) ?? 0}
          precision={2}
          unit="°"
          onCommit={(degrees) =>
            commit({
              type: 'reshape-wall',
              wallId,
              change: { kind: 'angle', degrees },
            })
          }
        />
        <MeasurementField
          label="Épaisseur"
          value={wall.thickness.mm}
          precision={0}
          unit="mm"
          onCommit={(value) =>
            commitMillimeters(value, true, (mm) => ({
              type: 'set-wall-dimension',
              wallId,
              dimension: 'thickness',
              mm,
            }))
          }
        />
        <MeasurementField
          label="Hauteur"
          value={mmToMeters(wall.height.mm)}
          unit="m"
          onCommit={(value) =>
            commitMillimeters(metersToMm(value), true, (mm) => ({
              type: 'set-wall-dimension',
              wallId,
              dimension: 'height',
              mm,
            }))
          }
        />
      </fieldset>
    </div>
  );
}
