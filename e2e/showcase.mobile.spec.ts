import { type Locator, expect, test } from '@playwright/test';
import {
    expectSearchParam,
    getMovesGrid,
    getPokemonSelector,
    mockShowcaseApi,
    openMockedShowcase,
    waitForMoveRows,
} from './common/showcase';

const expectWithinViewport = async (locator: Locator) => {
    const box = await locator.boundingBox();
    const viewport = locator.page().viewportSize();

    expect(box).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
};

const swipeLeft = async (locator: Locator) => {
    const box = await locator.boundingBox();
    expect(box).not.toBeNull();

    const y = box!.y + Math.min(120, box!.height / 2);
    await locator.dispatchEvent('pointerdown', {
        bubbles: true,
        clientX: box!.x + box!.width - 24,
        clientY: y,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'touch',
    });
    await locator.dispatchEvent('pointerup', {
        bubbles: true,
        clientX: box!.x + 24,
        clientY: y,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'touch',
    });
};

for (const { resource, name, label, params, value } of [
    { resource: 'ability', name: 'overgrow', label: 'Ability', params: { ability: 'overgrow' }, value: 'Overgrow' },
    { resource: 'item', name: 'oran-berry', label: 'Item', params: { item: 'oran-berry' }, value: 'Oran Berry' },
    { resource: 'move', name: 'tackle', label: 'Move', params: { move: 'tackle' }, value: 'Tackle' },
]) {
    test(`mobile ${resource} dialog keeps full-page and close controls clear of the title`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await openMockedShowcase(page, { pokemon: 'bulbasaur', ...params });
        const dialog = page.getByRole('dialog');
        const title = dialog.locator('.MuiDialogTitle-root');
        const fullPage = dialog.getByRole('link', { name: `Open ${resource} full page` });
        const close = dialog.getByRole('button', { name: `close ${resource} info` });
        await expect(fullPage).toBeVisible();
        await expectWithinViewport(fullPage);
        await expectWithinViewport(close);
        const titleText = await title.locator(':scope > :first-child').boundingBox();
        const fullPageBox = await fullPage.boundingBox();
        const closeBox = await close.boundingBox();
        expect(titleText!.x + titleText!.width).toBeLessThanOrEqual(fullPageBox!.x);
        expect(fullPageBox!.x + fullPageBox!.width).toBeLessThanOrEqual(closeBox!.x);
        await fullPage.click();
        await expect(page).toHaveURL(new RegExp(`/showcase/${resource === 'ability' ? 'abilities' : `${resource}s`}\\?${resource}=${name}$`));
        await expect(page.getByRole('combobox', { name: label })).toHaveValue(value);
        await page.goBack();
        await expect(dialog).toBeVisible();
        await close.click();
        await expect(dialog).toBeHidden();
    });
}

test('mobile item modal stacks details and wild holders and supports swipe navigation', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    await page.getByRole('button', { name: 'Open item info for Oran Berry' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('oran-berry has fixture flavor text.')).toBeVisible();
    await expectWithinViewport(dialog);
    const details = await dialog.getByText('Short effect', { exact: true }).boundingBox();
    const holders = await dialog.getByText('Pokémon that hold Oran Berry in the wild').boundingBox();
    expect(holders!.y).toBeGreaterThan(details!.y);
    await expect(dialog.getByLabel('Go to Ivysaur showcase page')).toBeVisible();
    await swipeLeft(dialog.locator('.MuiDialogContent-root'));
    await expectSearchParam(page, 'item', 'miracle-seed');
    await expect(dialog.getByText('No known Pokémon hold Miracle Seed in the wild.')).toBeVisible();
    await dialog.getByRole('button', { name: 'close item info' }).click();
    await expect(dialog).toBeHidden();
});

test('mobile header uses drawer navigation and footer carousel controls', async ({ page }) => {
    await mockShowcaseApi(page);
    await page.goto('/');
    await expect(page.getByText('FULL-STACK DEVELOPER')).toBeVisible();

    const header = page.locator('header');
    await expect(header.getByRole('button', { name: 'open navigation menu' })).toBeVisible();
    await expect(header.getByLabel('light theme')).toBeVisible();
    await expect(header.getByLabel(/tutorial (on|off)/)).toHaveCount(0);
    await expect(header.getByText('Home', { exact: true })).toBeHidden();

    const footer = page.locator('footer');
    const scrollLeft = footer.getByRole('button', { name: 'Scroll technologies left' });
    const scrollRight = footer.getByRole('button', { name: 'Scroll technologies right' });
    await expect(scrollLeft).toBeDisabled();
    await expect(scrollRight).toBeEnabled();
    await scrollRight.click();
    await expect(scrollLeft).toBeEnabled();

    await header.getByRole('button', { name: 'open navigation menu' }).click();
    const sectionsToggle = page.getByRole('button', { name: 'Showcase sections' });
    await sectionsToggle.click();
    const sections = page.getByRole('navigation', { name: 'Showcase sections' });
    await expect(sections.getByRole('link', { name: 'Pokémon' })).toHaveAttribute('href', '/showcase');
    expect((await sections.getByRole('link', { name: 'Pokémon' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(sections.locator('.MuiDivider-root')).toBeVisible();
    await expect(sections.getByRole('link', { name: 'Extended Ignore List' }))
        .toHaveAttribute('href', 'https://github.com/MichaelLavin778/ExtendedIgnoreList');
    await expect(sections.getByRole('link', { name: 'UnPolledScape' }))
        .toHaveAttribute('href', 'https://github.com/MichaelLavin778/UnPolledScape');
    for (const name of ['Abilities', 'Items', 'Moves'])
        await expect(sections.getByRole('link', { name, exact: true }).locator('svg[aria-hidden="true"]')).toBeVisible();
    await sections.getByRole('link', { name: 'Items' }).click();
    await expect(sections).toBeHidden();
    await expect(page.getByRole('combobox', { name: 'Item' })).toHaveValue('Oran Berry');
    const nextItem = page.getByRole('button', { name: 'Next Item: Miracle Seed' });
    await expectWithinViewport(nextItem);
    await nextItem.click();
    await expect(page.getByRole('heading', { name: 'Miracle Seed', exact: true })).toBeVisible();
    await header.getByRole('button', { name: 'open navigation menu' }).click();
    await sectionsToggle.click();
    await expect(sections).toBeHidden();
    const resumeLink = page.getByRole('link', { name: 'Resume', exact: true });
    await expect(resumeLink).toBeVisible();
    await resumeLink.click();
    await expect(page).toHaveURL(/\/resume$/);
    await header.getByRole('button', { name: 'open navigation menu' }).click();
    await sectionsToggle.click();
    await sections.getByRole('link', { name: 'Pokémon' }).click();
    await expect(page).toHaveURL('/showcase');
    await page.goto('/');
    await header.getByRole('button', { name: 'open navigation menu' }).click();
    await page.getByRole('link', { name: 'Showcase', exact: true }).click();
    await expect(page).toHaveURL('/showcase');

    await page.goto('/showcase/?pokemon=ivysaur&tab=description');
    await expect(page).toHaveURL(/\/showcase\/\?pokemon=ivysaur&tab=description$/);
    const currentUrl = page.url();
    await header.getByRole('button', { name: 'open navigation menu' }).click();
    await sectionsToggle.click();
    await sections.getByRole('link', { name: 'Pokémon' }).click();
    await expect(page).toHaveURL(currentUrl);
    await header.getByRole('button', { name: 'open navigation menu' }).click();
    await page.getByRole('link', { name: 'Showcase', exact: true }).click();
    await expect(page).toHaveURL(currentUrl);
});

test('mobile showcase stacks navigation and keeps moves controls within the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openMockedShowcase(page, { pokemon: 'pikachu' });
    await waitForMoveRows(page);

    const selector = getPokemonSelector(page);
    await expect(selector).toHaveAttribute('autocorrect', 'off');
    const previousPokemon = page.getByRole('button', { name: 'Previous Pokemon: Arbok' });
    const nextPokemon = page.getByRole('button', { name: 'Next Pokemon: Raichu' });

    const selectorBox = await selector.boundingBox();
    const previousBox = await previousPokemon.boundingBox();
    const nextBox = await nextPokemon.boundingBox();

    expect(selectorBox).not.toBeNull();
    expect(previousBox).not.toBeNull();
    expect(nextBox).not.toBeNull();
    expect(selectorBox!.y + selectorBox!.height).toBeLessThan(previousBox!.y);
    expect(Math.abs(previousBox!.y - nextBox!.y)).toBeLessThanOrEqual(1);

    const grid = getMovesGrid(page);
    const gridBox = await grid.boundingBox();
    expect(gridBox).not.toBeNull();
    expect(gridBox!.height).toBeGreaterThanOrEqual(419);

    for (const name of ['Level', 'TM', 'Egg', 'Tutor']) {
        const filter = page.getByRole('button', { name, exact: true });
        await expect(filter).toBeVisible();
        await expectWithinViewport(filter);
    }
    const clearFilters = page.getByRole('button', { name: 'Refresh sorts and filters' });
    await expect(clearFilters).toBeVisible();
    await expectWithinViewport(clearFilters);
    const clearBox = await clearFilters.boundingBox();
    const tutorBox = await page.getByRole('button', { name: 'Tutor', exact: true }).boundingBox();
    expect(clearBox).not.toBeNull();
    expect(tutorBox).not.toBeNull();
    expect(Math.abs(
        clearBox!.y + clearBox!.height / 2 - (tutorBox!.y + tutorBox!.height / 2)
    )).toBeLessThanOrEqual(1);

    await page.getByRole('button', { name: 'TM', exact: true }).click();
    await expect(grid.getByLabel('Open move info for Swords Dance')).toBeVisible();
});

test('mobile evolution paths fit the viewport and navigate', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const jolteon = line.getByRole('button', { name: 'Jolteon' });
    await expect(jolteon).toBeVisible();
    await expectWithinViewport(line);
    await expectWithinViewport(jolteon);
    const eggGroups = page.getByText('Egg Groups', { exact: true });
    await expect(eggGroups).toBeVisible();
    await expectWithinViewport(eggGroups.locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]'));
    await expect(eggGroups.locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]/preceding-sibling::*[1]'))
        .toContainText('Base Experience');
    await jolteon.click();
    await expectSearchParam(page, 'pokemon', 'jolteon');
    await expect(line.getByRole('button', { name: 'Jolteon (current Pokémon)' })).toBeVisible();
});

test('mobile evolution alternatives have separate rows within the viewport', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    const species = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${name}/` });
    await page.route('https://pokeapi.co/api/v2/evolution-chain/3/', async (route) => {
        await route.fulfill({ json: { chain: {
            species: species('eevee'),
            evolution_details: [],
            evolves_to: [{
                species: species('vaporeon'),
                evolution_details: [
                    { trigger: species('level-up'), location: species('eterna-forest') },
                    { trigger: species('use-item'), item: species('leaf-stone') },
                ],
                evolves_to: [{
                    species: species('ivysaur'),
                    evolution_details: [{ trigger: species('level-up'), min_level: 20 }],
                    evolves_to: [],
                }],
            }],
        } } });
    });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const row = line.getByText('Leaf Stone', { exact: true }).locator('xpath=../..');
    await expect(row.getByRole('button', { name: 'Eevee' })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Ivysaur' })).toBeVisible();
    await expect(row.getByText('Level 20+', { exact: true })).toBeVisible();
    await expectWithinViewport(row);
    await expect(line.getByText('OR', { exact: true })).toHaveCount(0);
});

test('mobile three-stage evolution keeps each Pokémon within the viewport', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    for (const name of ['Bulbasaur', 'Ivysaur (current Pokémon)', 'Venusaur']) {
        const pokemon = line.getByRole('button', { name, exact: true });
        await expect(pokemon).toBeVisible();
        await expectWithinViewport(pokemon);
    }
});

test('mobile move modal fits the viewport and supports touch swipe navigation', async ({ page }) => {
    await openMockedShowcase(page);
    await waitForMoveRows(page);

    await getMovesGrid(page).getByLabel('Open move info for Tackle').click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Tackle', { exact: true })).toBeVisible();
    await expectWithinViewport(dialog);

    await swipeLeft(dialog.locator('.MuiDialogContent-root'));
    await expectSearchParam(page, 'move', 'growl');
    await expect(dialog.getByText('Growl', { exact: true })).toBeVisible();
});

test('mobile ability modal fits the viewport and supports touch swipe navigation', async ({ page }) => {
    await openMockedShowcase(page);

    await page.getByLabel('Open ability info for Overgrow').click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Overgrow', { exact: true })).toBeVisible();
    await expectWithinViewport(dialog);

    await swipeLeft(dialog.locator('.MuiDialogContent-root'));
    await expectSearchParam(page, 'ability', 'chlorophyll');
    await expect(dialog.getByText('Chlorophyll', { exact: true })).toBeVisible();
});

test('mobile type modal stacks matchup table columns vertically', async ({ page }) => {
    await openMockedShowcase(page);

    await page.getByRole('button', { name: 'Open type matchup info for grass and poison' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Clear' })).toBeVisible();
    const expectCellsStacked = async (tableName: string, testIds: string[]) => {
        const table = dialog.getByRole('table', { name: tableName });
        const boxes = await Promise.all(testIds.map(async testId => {
            const cell = table.getByTestId(testId);
            await expect(cell).toBeVisible();
            return cell.boundingBox();
        }));

        boxes.forEach(box => expect(box).not.toBeNull());
        for (let index = 1; index < boxes.length; index += 1) {
            expect(boxes[index]!.y).toBeGreaterThan(boxes[index - 1]!.y);
            expect(Math.abs(boxes[index]!.x - boxes[index - 1]!.x)).toBeLessThanOrEqual(1);
        }
    };

    await expectCellsStacked(
        'grass offensive type matchups',
        ['offensive-x2', 'offensive-x0_5', 'offensive-x0']
    );
    await expectCellsStacked(
        'defensive type matchups',
        ['defensive-x2', 'defensive-x0_5', 'defensive-x0']
    );
});
