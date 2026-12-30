import { expect, test, type Locator, type Page } from '@playwright/test';
import { capture, drag, openPlan } from './plan';

async function zoom(
  page: Page,
  surface: Locator,
  x: number,
  y: number,
  delta: number,
) {
  const scene = surface.locator('.plan-scene');
  const gridBefore = await scene.evaluate(
    (element) => getComputedStyle(element).backgroundSize,
  );
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, delta);
  await expect
    .poll(() =>
      scene.evaluate((element) => getComputedStyle(element).backgroundSize),
    )
    .not.toBe(gridBefore);
}

async function expectReferenceRectangle(project: Locator) {
  await expect(project.getByText('4 murs', { exact: true })).toBeVisible();
  const walls = project.getByRole('listitem');
  await expect(walls).toHaveCount(4);
  for (const [index, length] of [
    '5,00 m',
    '4,00 m',
    '5,00 m',
    '4,00 m',
  ].entries()) {
    await expect(
      walls.nth(index).getByText(`Mur ${index + 1}`, { exact: true }),
    ).toBeVisible();
    await expect(
      walls.nth(index).getByText(length, { exact: true }),
    ).toBeVisible();
  }
}

test('trace quatre murs partagés à la cote et annule le segment en cours', async ({
  page,
}, testInfo) => {
  const { project, inspector, point, errors } = await openPlan(page);
  await page.keyboard.press('w');
  await expect(
    page.getByRole('button', { name: 'Mur', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  await page.mouse.click(point(0, 0).x, point(0, 0).y);
  await page.mouse.move(point(500, 0).x, point(500, 0).y);
  await expect(
    page.getByRole('main').getByText('5,00 m', { exact: true }),
  ).toBeVisible();
  await capture(page, testInfo, 'wall-preview.png', 'Aperçu de la cote');
  for (const [dx, dy] of [
    [500, 0],
    [500, 400],
    [0, 400],
    [6, 0],
  ]) {
    const corner = point(dx, dy);
    await page.mouse.click(corner.x, corner.y);
  }
  await expectReferenceRectangle(project);
  await expect(page.getByRole('status')).toHaveText(
    'Cliquez pour démarrer un mur.',
  );

  await page.mouse.click(point(100, 100).x, point(100, 100).y);
  await page.mouse.move(point(200, 100).x, point(200, 100).y);
  await expect(
    page.getByRole('main').getByText('1,00 m', { exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('main').getByText('1,00 m', { exact: true }),
  ).toBeHidden();
  await page.mouse.click(point(200, 100).x, point(200, 100).y);
  await expectReferenceRectangle(project);

  await page.keyboard.press('v');
  await page.mouse.click(point(250, 0).x, point(250, 0).y);
  await expect(inspector.getByText('Mur 1', { exact: true })).toBeVisible();
  await expect(
    inspector.getByRole('textbox', { name: 'Épaisseur' }),
  ).toHaveValue('150');
  await capture(
    page,
    testInfo,
    'wall-rectangle.png',
    'Rectangle tracé avec les murs',
  );
  expect(errors).toEqual([]);
});

test('dessine le même rectangle au glisser après zoom et refuse une intersection', async ({
  page,
}, testInfo) => {
  const { project, inspector, surface, point, errors } = await openPlan(page);
  const start = point(0, 0);
  await zoom(page, surface, start.x, start.y, -93);
  await page.keyboard.press('r');
  await drag(page, start, point(575, 460));
  await expectReferenceRectangle(project);

  await drag(page, point(-35, 155), point(70, 260));
  await expect(page.getByRole('status')).toHaveText(
    'Les murs doivent se rejoindre par un sommet partagé.',
  );
  await expectReferenceRectangle(project);

  await page.keyboard.press('v');
  const anchor = point(285, 0);
  await zoom(page, surface, anchor.x, anchor.y, -250);
  await page.mouse.click(anchor.x, anchor.y);
  await expect(inspector.getByText('Mur 1', { exact: true })).toBeVisible();
  const scene = surface.locator('.plan-scene');
  const beforeFit = await scene.evaluate(
    (element) => getComputedStyle(element).backgroundPosition,
  );
  await page.keyboard.press('f');
  await expect
    .poll(() =>
      scene.evaluate((element) => getComputedStyle(element).backgroundPosition),
    )
    .not.toBe(beforeFit);
  await expectReferenceRectangle(project);
  await capture(page, testInfo, 'fitted-rectangle.png', 'Rectangle recentré');
  expect(errors).toEqual([]);
});

test('combine Maj, grille, panoramiques et saisie sans activer les raccourcis', async ({
  page,
}) => {
  const { project, inspector, point, errors } = await openPlan(page);
  await page.getByRole('button', { name: 'Mur', exact: true }).click();
  await page.mouse.click(point(100, 100).x, point(100, 100).y);
  await page.keyboard.down('Shift');
  await page.mouse.click(point(300, 137).x, point(300, 137).y);
  await page.keyboard.up('Shift');
  await page.keyboard.press('Escape');
  await expect(project.getByRole('listitem')).toHaveText(['Mur 12,00 m']);

  await drag(page, point(170, 100), point(205, 143), 'middle');
  await page.keyboard.down('Space');
  await drag(page, point(205, 143), point(232, 175));
  await page.keyboard.up('Space');
  await expect(project.getByRole('listitem')).toHaveText(['Mur 12,00 m']);
  await page.keyboard.press('v');
  await page.mouse.click(point(232, 175).x, point(232, 175).y);
  await expect(inspector.getByText('Mur 1', { exact: true })).toBeVisible();

  const grid = page.getByRole('button', { name: 'Grille', exact: true });
  await page.keyboard.press('g');
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: /Renommer le projet/ }).click();
  const input = page.getByRole('textbox', { name: 'Nom du projet' });
  await input.fill('');
  await input.pressSequentially('vwrgf ');
  await expect(input).toHaveValue('vwrgf ');
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByRole('button', { name: 'Sélection', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await input.press('Escape');
  expect(errors).toEqual([]);
});
