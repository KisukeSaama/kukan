import { expect, test, type Locator, type Page } from '@playwright/test';
import { capture, drag, openPlan } from './plan';

async function openRectangle(page: Page) {
  const plan = await openPlan(page);
  await page.keyboard.press('r');
  await drag(page, plan.point(0, 0), plan.point(500, 400));
  await expect(plan.project.getByText('4 murs', { exact: true })).toBeVisible();
  await page.keyboard.press('v');
  return plan;
}

async function enter(field: Locator, text: string) {
  await field.fill(text);
  await field.press('Enter');
}

test('modifie les mesures françaises et refuse une intersection', async ({
  page,
}, testInfo) => {
  const { project, inspector, errors } = await openRectangle(page);
  await project.getByRole('button', { name: /^Mur 1 / }).click();
  const length = inspector.getByRole('textbox', { name: 'Longueur sur axe' });
  const height = inspector.getByRole('textbox', { name: 'Hauteur' });
  const thickness = inspector.getByRole('textbox', { name: 'Épaisseur' });
  const angle = inspector.getByRole('textbox', { name: 'Angle' });
  const x = inspector.getByRole('textbox', { name: 'X', exact: true });
  const y = inspector.getByRole('textbox', { name: 'Y', exact: true });

  await enter(length, '5,500');
  await expect(length).toHaveValue('5,5');
  await expect(x).toHaveValue('0');
  await expect(y).toHaveValue('0');
  await expect(project.getByRole('button', { name: /^Mur 2 / })).toContainText(
    '4,031 m',
  );
  await enter(angle, '90');
  await expect(angle).toHaveAttribute('aria-invalid', 'true');
  await expect(inspector.getByRole('alert')).toHaveText(
    'Cette modification crée une intersection non prise en charge.',
  );
  await expect(project.getByRole('button', { name: /^Mur 1 / })).toContainText(
    '5,50 m',
  );
  await capture(
    page,
    testInfo,
    'rejected-dimension.png',
    'Modification refusée',
  );
  await angle.press('Escape');
  await expect(angle).toHaveValue('0');

  await enter(x, '-0,1');
  await enter(y, '-0,25');
  await expect(x).toHaveValue('-0,1');
  await expect(y).toHaveValue('-0,25');
  await expect(length).toHaveValue('5,5');
  await enter(angle, '10');
  await expect(angle).toHaveValue('10');
  await enter(thickness, '180,5');
  await expect(thickness).toHaveValue('181');
  await height.fill('2,80');
  await height.press('Tab');
  await expect(height).toHaveValue('2,8');
  await capture(
    page,
    testInfo,
    'editable-inspector.png',
    'Inspecteur des dimensions',
  );
  expect(errors).toEqual([]);
});

test('glisse un sommet partagé en une action puis annule et rétablit la suppression', async ({
  page,
}, testInfo) => {
  const { project, inspector, point, errors } = await openRectangle(page);
  const undo = page.getByRole('button', { name: 'Annuler', exact: true });
  const redo = page.getByRole('button', { name: 'Rétablir', exact: true });
  const first = project.getByRole('button', { name: /^Mur 1 / });
  const second = project.getByRole('button', { name: /^Mur 2 / });

  const corner = point(500, 0);
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x + 30, corner.y, { steps: 5 });
  await expect(first).toContainText('5,00 m');
  await page.mouse.move(corner.x + 50, corner.y, { steps: 5 });
  await page.mouse.up();
  await expect(first).toContainText('5,50 m');
  await expect(second).toContainText('4,031 m');

  await drag(page, point(550, 0), point(0, 0));
  await expect(page.getByRole('status')).toHaveText(
    'Un mur aurait une longueur nulle.',
  );
  await expect(first).toContainText('5,50 m');
  await page.keyboard.press('Delete');
  await expect(project.getByText('3 murs', { exact: true })).toBeVisible();
  await expect(inspector.getByText('Aucune sélection.')).toBeVisible();

  await page.keyboard.press('Control+z');
  await expect(first).toContainText('5,50 m');
  await expect(inspector.getByText('Aucune sélection.')).toBeVisible();
  await undo.click();
  await expect(first).toContainText('5,00 m');
  await expect(second).toContainText('4,00 m');
  await page.keyboard.press('Control+Shift+z');
  await expect(first).toContainText('5,50 m');
  await page.keyboard.press('Control+y');
  await expect(project.getByText('3 murs', { exact: true })).toBeVisible();

  await page.keyboard.press('Meta+z');
  await expect(project.getByText('4 murs', { exact: true })).toBeVisible();
  await first.click();
  const height = inspector.getByRole('textbox', { name: 'Hauteur' });
  await enter(height, '2,7');
  await expect(redo).toBeDisabled();
  await expect(height).toHaveValue('2,7');
  await capture(
    page,
    testInfo,
    'transaction-history.png',
    'Historique et mur après déplacement',
  );
  expect(errors).toEqual([]);
});

test('préserve les raccourcis natifs pendant la saisie et exclut la caméra de l’historique', async ({
  page,
}) => {
  const { project, inspector, point, errors } = await openRectangle(page);
  const first = project.getByRole('button', { name: /^Mur 1 / });
  await drag(page, point(150, 100), point(180, 130), 'middle');
  await page.keyboard.press('f');
  await first.click();
  const height = inspector.getByRole('textbox', { name: 'Hauteur' });
  await height.fill('2,89');
  await height.press('Backspace');
  await expect(height).toHaveValue('2,8');
  await height.press('Control+z');
  await height.press('Delete');
  await expect(project.getByText('4 murs', { exact: true })).toBeVisible();
  await height.press('Escape');
  await expect(height).toHaveValue('2,5');

  await first.focus();
  await page.keyboard.press('Control+z');
  await expect(project.getByText('0 mur', { exact: true })).toBeVisible();
  await page.keyboard.press('Meta+Shift+z');
  await expect(project.getByText('4 murs', { exact: true })).toBeVisible();
  await first.click();
  await page.keyboard.press('Backspace');
  await expect(project.getByText('3 murs', { exact: true })).toBeVisible();
  await expect(project.getByRole('heading', { name: 'Projet' })).toBeFocused();
  expect(errors).toEqual([]);
});
