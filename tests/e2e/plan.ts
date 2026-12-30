import { expect, type Page, type TestInfo } from '@playwright/test';

export async function openPlan(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error')
      errors.push(message.text());
  });
  await page.goto('/');
  const surface = page.getByRole('region', { name: 'Surface de dessin' });
  await expect(surface.locator('canvas')).toBeVisible();
  const bounds = await surface.boundingBox();
  if (!bounds) throw new Error('Surface de dessin introuvable');

  const point = (dx: number, dy: number) => ({
    x: bounds.x + 72 + dx,
    y: bounds.y + 96 + dy,
  });
  return {
    surface,
    project: page.getByRole('complementary', { name: 'Projet' }),
    inspector: page.getByRole('complementary', { name: 'Inspecteur' }),
    point,
    errors,
  };
}

export async function drag(
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
  button: 'left' | 'middle' = 'left',
) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down({ button });
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.mouse.up({ button });
}

export async function capture(
  page: Page,
  testInfo: TestInfo,
  file: string,
  label: string,
) {
  const path = testInfo.outputPath(file);
  await page.screenshot({ path });
  await testInfo.attach(label, { path, contentType: 'image/png' });
}
