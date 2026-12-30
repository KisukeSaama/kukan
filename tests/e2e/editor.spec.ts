import { expect, test, type Page } from '@playwright/test';

function captureBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      errors.push(message.text());
    }
  });
  return errors;
}

test('ouvre le plan et permet de renommer le projet', async ({
  page,
}, testInfo) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle('KŪKAN');
  await expect(page.getByRole('main', { name: 'Plan' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    })),
  ).toEqual(page.viewportSize());

  const name = page.getByRole('textbox', { name: 'Nom du projet' });
  const rename = page.getByRole('button', { name: /Renommer le projet/ });
  const confirm = page.getByRole('button', {
    name: 'Valider le nom du projet',
  });
  await expect(rename).toHaveText('Projet sans titre');
  await expect(name).toBeHidden();
  await rename.click();
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Projet sans titre');
  await name.fill('  Atelier des Érables  ');
  const editingScreenshot = testInfo.outputPath('rename.png');
  await page.screenshot({ path: editingScreenshot });
  await testInfo.attach('Renommage avec la coche', {
    path: editingScreenshot,
    contentType: 'image/png',
  });
  await confirm.click();
  await expect(name).toBeHidden();
  await expect(rename).toHaveText('Atelier des Érables');
  await expect(rename).toBeFocused();

  await rename.press('Enter');
  await name.fill('  Salon  ');
  await name.press('Enter');
  await expect(name).toBeHidden();
  await expect(rename).toHaveText('Salon');
  await expect(rename).toBeFocused();

  await rename.press('Enter');
  await name.fill('Brouillon');
  await name.press('Tab');
  await expect(confirm).toBeFocused();
  await expect(name).toBeVisible();
  await confirm.press('Escape');
  await expect(name).toBeHidden();
  await expect(rename).toHaveText('Salon');
  await expect(rename).toBeFocused();
  const screenshotPath = testInfo.outputPath('editor.png');
  await page.screenshot({ path: screenshotPath });
  await testInfo.attach('Éditeur ouvert', {
    path: screenshotPath,
    contentType: 'image/png',
  });
  expect(errors).toEqual([]);
});

test('replie et déplie les deux panneaux indépendamment', async ({
  page,
}, testInfo) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');
  const projectButton = page.getByRole('button', { name: 'Panneau Projet' });
  const inspectorButton = page.getByRole('button', {
    name: 'Panneau Inspecteur',
  });
  const project = page.locator('#project-panel');
  const inspector = page.locator('#inspector-panel');
  const workspace = page.getByRole('main', { name: 'Plan' });

  await expect(project).toBeVisible();
  await expect(inspector).toBeVisible();
  const initialWidth = await workspace.evaluate(
    (element) => element.clientWidth,
  );

  await projectButton.focus();
  await projectButton.press('Space');
  await expect(projectButton).toBeFocused();
  await expect(projectButton).toHaveAttribute('aria-expanded', 'false');
  await expect(project).toBeHidden();
  await expect(inspector).toBeVisible();
  expect(
    await workspace.evaluate((element) => element.clientWidth),
  ).toBeGreaterThan(initialWidth);

  await inspectorButton.click();
  await expect(inspectorButton).toHaveAttribute('aria-expanded', 'false');
  await expect(inspector).toBeHidden();
  await expect(workspace).toBeInViewport({ ratio: 1 });
  expect(await workspace.evaluate((element) => element.clientWidth)).toBe(
    page.viewportSize()?.width,
  );
  const screenshotPath = testInfo.outputPath('panels-closed.png');
  await page.screenshot({ path: screenshotPath });
  await testInfo.attach('Panneaux repliés', {
    path: screenshotPath,
    contentType: 'image/png',
  });

  await projectButton.click();
  await expect(project).toBeVisible();
  await expect(inspector).toBeHidden();
  await inspectorButton.click();
  await expect(inspector).toBeVisible();
  await expect(inspectorButton).toHaveAttribute('aria-expanded', 'true');
  expect(await workspace.evaluate((element) => element.clientWidth)).toBe(
    initialWidth,
  );
  expect(errors).toEqual([]);
});
