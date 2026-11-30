import { expect, test } from '@playwright/test';
import { expectSearchParam, getPokemonSelector, mockShowcaseApi, openMockedShowcase } from './common/showcase';

test('ability full-page link uses the selected canonical name even for numeric API URLs', async ({ page }) => {
    await mockShowcaseApi(page, {}, { numericAbilityUrls: true });
    await page.goto('/showcase?pokemon=bulbasaur&ability=65');
    const dialog = page.getByRole('dialog');
    const fullPage = dialog.getByRole('link', { name: 'Open ability full page' });
    await expect(fullPage).toHaveAttribute('href', '/showcase/abilities?ability=overgrow');
    await fullPage.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/showcase/abilities?ability=overgrow');
    await expect(page.getByRole('heading', { name: 'Overgrow', exact: true })).toBeVisible();
    await page.goBack();
    await expect(dialog.getByText('Overgrow', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'ability', '65');
    await dialog.getByRole('button', { name: 'next ability' }).click();
    await expect(fullPage).toHaveAttribute('href', '/showcase/abilities?ability=chlorophyll');
    await fullPage.click();
    await expect(page).toHaveURL('/showcase/abilities?ability=chlorophyll');
    await expect(page.getByRole('heading', { name: 'Chlorophyll', exact: true })).toBeVisible();
});

test('ability modal opens, navigates between abilities, and closes', async ({ page }) => {
    await openMockedShowcase(page);

    await page.getByLabel('Open ability info for Overgrow').click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Overgrow', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'ability', 'overgrow');

    await dialog.locator('.MuiDialogContent-root').dispatchEvent('wheel', { deltaY: 100 });
    await expect(dialog.getByText('Chlorophyll', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'ability', 'chlorophyll');

    await dialog.getByRole('button', { name: 'close ability info' }).click();
    await expect(dialog).toBeHidden();
    await expectSearchParam(page, 'ability', null);
});

test('ability deep link opens its modal on refresh', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', ability: 'chlorophyll' });

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Chlorophyll', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'ability', 'chlorophyll');

    await page.reload();
    await expect(dialog.getByText('Chlorophyll', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'ability', 'chlorophyll');
});

test('ability modal Pokemon links navigate to another showcase entry', async ({ page }) => {
    await openMockedShowcase(page);

    await page.getByLabel('Open ability info for Overgrow').click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Go to Ivysaur showcase page')).toHaveCount(1);
    await expect(dialog.getByLabel('Go to Pikachu showcase page')).toBeVisible();
    await expect(dialog.getByLabel('Go to Pikachu Rock Star showcase page')).toHaveCount(0);
    await dialog.getByLabel('Go to Ivysaur showcase page').click();

    await expectSearchParam(page, 'pokemon', 'ivysaur');
    await expectSearchParam(page, 'ability', null);
    await expect(dialog).toBeHidden();
    await expect(getPokemonSelector(page)).toHaveValue(/ivysaur/i);
    await page.goBack();
    await expectSearchParam(page, 'pokemon', 'bulbasaur');
    await expect(getPokemonSelector(page)).toHaveValue(/bulbasaur/i);
});
