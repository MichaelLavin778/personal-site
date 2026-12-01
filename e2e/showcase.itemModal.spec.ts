import { expect, test } from '@playwright/test';
import { expectSearchParam, getPokemonSelector, openMockedShowcase } from './common/showcase';

test('item full-page link follows modal navigation and browser Back restores the dialog', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description', item: 'oran-berry' });
    const dialog = page.getByRole('dialog');
    const fullPage = dialog.getByRole('link', { name: 'Open item full page' });
    await expect(fullPage).toHaveAttribute('href', '/showcase/items?item=oran-berry');
    await dialog.getByRole('button', { name: 'next item' }).click();
    await expect(fullPage).toHaveAttribute('href', '/showcase/items?item=miracle-seed');
    await fullPage.click();
    await expect(page).toHaveURL('/showcase/items?item=miracle-seed');
    await expect(page.getByRole('heading', { name: 'Miracle Seed', exact: true })).toBeVisible();
    await page.goBack();
    await expect(dialog.getByText('Miracle Seed', { exact: true })).toBeVisible();
    await expectSearchParam(page, 'tab', 'description');
    await expectSearchParam(page, 'item', 'miracle-seed');
});

test('held items open with keyboard, show English details, and navigate using cached data', async ({ page }) => {
    let oranRequests = 0;
    page.on('request', (request) => {
        if (request.url() === 'https://pokeapi.co/api/v2/item/oran-berry/') oranRequests += 1;
    });
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    const heldItem = page.getByRole('button', { name: 'Open item info for Oran Berry' });
    await heldItem.focus();
    await heldItem.press('Enter');
    const dialog = page.getByRole('dialog');
    await expectSearchParam(page, 'item', 'oran-berry');
    await expect(dialog.getByText('oran-berry has a fixture short effect.', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Used in battle: Catches a wild Pokémon without fail.\n\nIf used in a trainer battle, nothing happens and the ball is lost.', { exact: true })).toBeVisible();
    await expect(dialog.getByText('oran-berry has fixture flavor text.', { exact: true })).toBeVisible();
    await expect(dialog.locator('img')).toHaveAttribute('src', /\/items\/oran-berry\.png$/);
    await expect(dialog).not.toContainText('French');
    const left = await dialog.getByText('Short effect', { exact: true }).boundingBox();
    const right = await dialog.getByText('Pokémon that hold Oran Berry in the wild').boundingBox();
    expect(right!.x).toBeGreaterThan(left!.x);
    expect(right!.y).toBeCloseTo(left!.y, 0);
    await dialog.getByRole('button', { name: 'next item' }).click();
    await expectSearchParam(page, 'item', 'miracle-seed');
    await expect(dialog.getByText('No known Pokémon hold Miracle Seed in the wild.')).toBeVisible();
    await dialog.getByRole('button', { name: 'previous item' }).click();
    await expect(dialog.getByText('oran-berry has a fixture short effect.', { exact: true })).toBeVisible();
    expect(oranRequests).toBe(1);
    await dialog.locator('.MuiDialogContent-root').dispatchEvent('wheel', { deltaY: 100 });
    await expectSearchParam(page, 'item', 'miracle-seed');
    await dialog.getByRole('button', { name: 'close item info' }).click();
    await expect(dialog).toBeHidden();
    await expectSearchParam(page, 'item', null);
    await expectSearchParam(page, 'tab', 'description');
});

test('item deep links open and survive refresh even with the Battle tab selected', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', item: 'oran-berry' });
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('oran-berry has fixture flavor text.')).toBeVisible();
    await page.reload();
    await expect(dialog.getByText('oran-berry has fixture flavor text.')).toBeVisible();
    await expectSearchParam(page, 'item', 'oran-berry');
    await dialog.getByRole('button', { name: 'close item info' }).click();
    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');
});

test('wild holder links deduplicate species and preserve tabs and browser history', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description', item: 'oran-berry' });
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Go to Ivysaur showcase page')).toHaveCount(1);
    await expect(dialog.getByLabel('Go to Pikachu showcase page')).toHaveCount(1);
    await expect(dialog.getByLabel('Go to Pikachu Rock Star showcase page')).toHaveCount(0);
    await dialog.getByLabel('Go to Ivysaur showcase page').click();
    await expectSearchParam(page, 'pokemon', 'ivysaur');
    await expectSearchParam(page, 'item', null);
    await expectSearchParam(page, 'tab', 'description');
    await expect(dialog).toBeHidden();
    await expect(getPokemonSelector(page)).toHaveValue('Ivysaur');
    await page.goBack();
    await expectSearchParam(page, 'pokemon', 'bulbasaur');
    await expect(dialog.getByText('oran-berry has fixture flavor text.')).toBeVisible();
});

test('item loading and errors remain explicit and a failed request can be retried', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    let release = () => {};
    const ready = new Promise<void>((resolve) => { release = resolve; });
    let requests = 0;
    await page.route('https://pokeapi.co/api/v2/item/oran-berry/', async (route) => {
        requests += 1;
        if (requests === 1) {
            await ready;
            await route.fulfill({ status: 500, json: {} });
        } else await route.fallback();
    });
    await page.getByRole('button', { name: 'Open item info for Oran Berry' }).click();
    const dialog = page.getByRole('dialog');
    try {
        await expect(dialog.getByText('Loading item info...')).toBeVisible();
        await expect(dialog.getByText(/No known Pokémon/)).toHaveCount(0);
    } finally {
        release();
    }
    await expect(dialog.getByRole('alert')).toContainText('Failed to fetch item: 500');
    await expect(dialog.getByText(/No known Pokémon/)).toHaveCount(0);
    expect(requests).toBe(1);
    await dialog.getByRole('button', { name: 'Retry' }).click();
    await expect(dialog.getByText('oran-berry has fixture flavor text.')).toBeVisible();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
});
