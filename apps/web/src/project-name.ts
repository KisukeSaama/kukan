export const DEFAULT_PROJECT_NAME = 'Projet sans titre';

export function normalizeProjectName(name: string): string {
  return name.trim() || DEFAULT_PROJECT_NAME;
}
