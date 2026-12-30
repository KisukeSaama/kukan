import { describe, expect, it } from 'vitest';
import { DEFAULT_PROJECT_NAME, normalizeProjectName } from './project-name';

describe('Nom du projet', () => {
  it('retire les espaces aux extrémités et conserve les accents', () => {
    expect(normalizeProjectName('  Atelier des Érables  ')).toBe(
      'Atelier des Érables',
    );
  });

  it.each(['', '   '])(
    'rétablit le nom par défaut pour une saisie vide (%j)',
    (name) => {
      expect(normalizeProjectName(name)).toBe(DEFAULT_PROJECT_NAME);
    },
  );
});
