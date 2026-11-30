import { expect, test } from '@playwright/test';
import { verifyFooter, verifyHeader } from './common/helpers';
import { expectSearchParam, getMovesGrid, getPokemonSelector, mockShowcaseApi, openMockedShowcase, waitForMoveRows } from './common/showcase';

test('showcase favicon survives direct navigation and refresh', async ({ page }) => {
    const favicon = page.locator('link[rel="icon"]');
    const expectShowcaseFavicon = () => expect.poll(async () =>
        decodeURIComponent(await favicon.getAttribute('href') ?? '')
    ).toContain('Pokédex Database Title Icon');

    await page.goto('/showcase/');
    await expectShowcaseFavicon();

    await page.reload();
    await expectShowcaseFavicon();
});

test('Showcase menu appears above the open Pokémon dropdown', async ({ page }) => {
    await openMockedShowcase(page);
    await expect(page).toHaveURL(/\/showcase\/?\?pokemon=bulbasaur$/);
    const currentUrl = page.url();
    await getPokemonSelector(page).click();
    const pokemonDropdown = page.getByRole('listbox');
    await expect(pokemonDropdown).toBeVisible();
    await page.locator('header').getByRole('link', { name: 'Showcase', exact: true }).hover();
    const menu = page.getByRole('navigation', { name: 'Showcase sections' });
    await expect(menu).toBeVisible();
    await expect(pokemonDropdown).toBeVisible();
    const menuBox = (await menu.boundingBox())!;
    const dropdownBox = (await pokemonDropdown.boundingBox())!;
    const left = Math.max(menuBox.x, dropdownBox.x);
    const top = Math.max(menuBox.y, dropdownBox.y);
    const right = Math.min(menuBox.x + menuBox.width, dropdownBox.x + dropdownBox.width);
    const bottom = Math.min(menuBox.y + menuBox.height, dropdownBox.y + dropdownBox.height);
    expect(right).toBeGreaterThan(left);
    expect(bottom).toBeGreaterThan(top);
    expect(await menu.evaluate((element, point) =>
        element.contains(document.elementFromPoint(point.x, point.y)),
    { x: (left + right) / 2, y: (top + bottom) / 2 })).toBe(true);
    await menu.getByRole('link', { name: 'Pokémon' }).click();
    await expect(page).toHaveURL(currentUrl);
    await getPokemonSelector(page).click();
    await page.getByRole('option', { name: 'Ivysaur', exact: true }).click();
    await expectSearchParam(page, 'pokemon', 'ivysaur');
});

test('showcase page renders core UX controls and details', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'pikachu' });

    await expect(page.getByRole('button', { name: 'Previous Pokemon: Arbok' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next Pokemon: Raichu' })).toBeVisible();
    // const generationSelector = getGenerationSelector(page);
    // await expect(generationSelector).toHaveText('9');
    // await generationSelector.click();
    // await expect(page.getByRole('option', { name: '1', exact: true })).toBeVisible();
    // await page.keyboard.press('Escape');

    for (const label of [
        'Type',
        'Abilities',
        'Stats',
        'Moves',
    ])
        await expect(page.getByRole('tabpanel', { name: 'Battle' }).getByText(label, { exact: true }).first()).toBeVisible();

    await page.getByRole('tab', { name: 'Description' }).click();
    await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');

    for (const label of [
        'Base Experience',
        'Height',
        'Weight',
        'Cries',
    ])
        await expect(page.getByRole('tabpanel', { name: 'Description' }).getByText(label, { exact: true }).first()).toBeVisible();

    await expect(page.getByRole('tabpanel', { name: 'Description' }).getByRole('button', { name: 'Latest' })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Description' }).getByRole('button', { name: 'Legacy' })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Description' }).getByRole('slider', { name: 'Volume' })).toBeVisible();

    await page.getByRole('tab', { name: 'Battle' }).click();

    await expect(page.getByRole('button', { name: 'series Base' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'series Max' }).click();
    await expect(page.getByRole('button', { name: 'series Max' })).toHaveAttribute('aria-pressed', 'true');

    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Battle' })).toBeVisible();

    await verifyHeader(page);
    await verifyFooter(page);
});

test('shows tabs and card placeholders while the initial Pokemon list loads', async ({ page }) => {
    await mockShowcaseApi(page);
    let releaseList = () => {};
    const listReady = new Promise<void>((resolve) => { releaseList = resolve; });
    await page.route('https://pokeapi.co/api/v2/pokemon-species?*', async (route) => {
        await listReady;
        await route.fallback();
    });

    try {
        await page.goto('/showcase?pokemon=bulbasaur');
        const battle = page.getByRole('tabpanel', { name: 'Battle' });
        await expect(battle).toHaveAttribute('aria-busy', 'true');
        for (const label of ['Type', 'Abilities', 'Stats', 'Moves'])
            await expect(battle.getByText(label, { exact: true }).first()).toBeVisible();
        await expect(battle.locator('.MuiPaper-root')).toHaveCount(2);
        await page.getByRole('tab', { name: 'Description' }).click();
        const description = page.getByRole('tabpanel', { name: 'Description' });
        await expect(description).toHaveAttribute('aria-busy', 'true');
        for (const label of ['Height', 'Base Experience', 'Egg Groups', 'Evolution line'])
            await expect(description.getByText(label, { exact: true })).toBeVisible();
        await expect(description.getByRole('button', { name: 'Latest' })).toBeVisible();
        await expect(description.getByRole('button', { name: 'Latest' })).toBeDisabled();
        await expect(description.getByRole('button', { name: 'Legacy' })).toBeVisible();
        await expect(description.getByRole('button', { name: 'Legacy' })).toBeDisabled();
        for (const label of ['Latest', 'Legacy']) {
            const cry = description.getByRole('group', { name: `${label} cry` });
            await cry.focus();
            await expect(cry).toHaveAccessibleDescription('Loading cry...');
        }
        await expect(description.getByRole('slider', { name: 'Volume' })).toBeVisible();
        await expect(description.locator('.MuiPaper-root')).toHaveCount(4);
    } finally {
        releaseList();
    }

    await expect(page.getByRole('tabpanel', { name: 'Description' })).toHaveAttribute('aria-busy', 'false');
    await expect(page.getByRole('region', { name: 'Evolution line' }).getByRole('button', { name: 'Bulbasaur (current Pokémon)' })).toBeVisible();
});

test('keeps moves and stats controls visible while Pokemon data loads', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await mockShowcaseApi(page);
    let releaseVariant = () => {};
    const variantReady = new Promise<void>((resolve) => { releaseVariant = resolve; });
    await page.route('https://pokeapi.co/api/v2/pokemon/bulbasaur/', async (route) => {
        await variantReady;
        await route.fallback();
    });

    try {
        await page.goto('/showcase?pokemon=bulbasaur');
        const battle = page.getByRole('tabpanel', { name: 'Battle' });
        await expect(battle).toHaveAttribute('aria-busy', 'true');
        for (const label of ['Level', 'TM', 'Egg', 'Tutor'])
            await expect(battle.getByRole('button', { name: label, exact: true })).toBeVisible();
        const grid = getMovesGrid(page);
        for (const label of ['Lv.', 'Move', 'Type', 'Cat.', 'Power', 'Acc.'])
            await expect(grid.getByText(label, { exact: true })).toBeVisible();
        await expect(battle.getByRole('button', { name: 'Go to previous page' })).toBeVisible();
        await expect(battle.getByRole('button', { name: 'Go to next page' })).toBeVisible();
        await expect(battle.getByText('Loading...', { exact: true })).toBeVisible();
        for (const label of ['Base', 'Min', 'Max'])
            await expect(battle.getByRole('button', { name: `series ${label}` })).toBeVisible();
        await expect(battle.locator('code')).toContainText('HP -');
        await expect(battle.locator('.MuiRadarChart-gridDivider').first()).toBeVisible();
        await battle.getByRole('button', { name: 'series Max' }).click();
        await battle.getByRole('button', { name: 'TM', exact: true }).click();
    } finally {
        releaseVariant();
    }

    await expect(page.getByRole('tabpanel', { name: 'Battle' })).toHaveAttribute('aria-busy', 'false');
    await expect(page.getByRole('button', { name: 'series Max' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'TM', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(getMovesGrid(page).getByLabel('Open move info for Swords Dance')).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Battle' }).locator('code')).not.toContainText('HP -');
});

test('keeps description cards visible while a newly selected Pokemon loads', async ({ page }) => {
    await openMockedShowcase(page);
    await page.getByRole('tab', { name: 'Description' }).click();
    const description = page.getByRole('tabpanel', { name: 'Description' });
    const experience = description.getByText('Base Experience', { exact: true })
        .locator('xpath=../following-sibling::*');
    await expect(experience).toHaveText('64');

    let releaseVariant = () => {};
    const variantReady = new Promise<void>((resolve) => { releaseVariant = resolve; });
    await page.route('https://pokeapi.co/api/v2/pokemon/ivysaur/', async (route) => {
        await variantReady;
        await route.fallback();
    });
    try {
        await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
        await expect(description).toHaveAttribute('aria-busy', 'true');
        await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');
        for (const label of ['Height', 'Base Experience', 'Egg Groups', 'Evolution line'])
            await expect(description.getByText(label, { exact: true })).toBeVisible();
        await expect(description.getByRole('button', { name: 'Latest' })).toBeVisible();
        await expect(description.getByRole('button', { name: 'Latest' })).toBeDisabled();
        await expect(description.getByRole('button', { name: 'Legacy' })).toBeDisabled();
        const volume = description.getByRole('slider', { name: 'Volume' });
        await expect(volume).toBeVisible();
        await volume.focus();
        await volume.press('Home');
        await volume.press('ArrowRight');
        await expect(volume).toHaveAttribute('aria-valuenow', '1');
        await expect(experience.locator('.MuiSkeleton-root')).toBeVisible();
        await expect(experience).not.toContainText('64');
    } finally {
        releaseVariant();
    }
    await expect(description).toHaveAttribute('aria-busy', 'false');
    await expect(experience).toHaveText('65');
    await expect(description.getByRole('button', { name: 'Latest' })).toBeEnabled();
    await expect(description.getByRole('button', { name: 'Legacy' })).toBeVisible();
    await expect(description.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '1');
    await expect.poll(() => description.locator('audio').first().evaluate((audio) => (audio as HTMLAudioElement).volume)).toBeCloseTo(0.01);
});

test('explains unavailable cries while keeping both buttons visible', async ({ page }) => {
    await mockShowcaseApi(page);
    await page.route('https://pokeapi.co/api/v2/pokemon/bulbasaur/', async (route) => {
        await route.fulfill({ json: {
            id: 1, name: 'bulbasaur', cries: { latest: null, legacy: 'https://assets.example.test/legacy.ogg' },
        } });
    });
    await page.route('https://pokeapi.co/api/v2/pokemon/ivysaur/', async (route) => {
        await route.fulfill({ json: { id: 2, name: 'ivysaur', cries: { latest: null, legacy: null } } });
    });
    await page.goto('/showcase?pokemon=bulbasaur&tab=description');
    const description = page.getByRole('tabpanel', { name: 'Description' });
    await expect(description).toHaveAttribute('aria-busy', 'false');
    await expect(description.getByRole('button', { name: 'Latest' })).toBeDisabled();
    await expect(description.getByRole('button', { name: 'Legacy' })).toBeEnabled();
    const latestCry = description.getByRole('group', { name: 'Latest cry' });
    await latestCry.focus();
    await expect(latestCry).toHaveAccessibleDescription('No latest cry available for this Pokémon.');

    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await expect(description).toHaveAttribute('aria-busy', 'false');
    await expect(description.getByRole('button', { name: 'Latest' })).toBeDisabled();
    await expect(description.getByRole('button', { name: 'Legacy' })).toBeVisible();
    await expect(description.getByRole('button', { name: 'Legacy' })).toBeDisabled();
    const legacyCry = description.getByRole('group', { name: 'Legacy cry' });
    await legacyCry.focus();
    await expect(legacyCry).toHaveAccessibleDescription('No legacy cry available for this Pokémon.');
    await expect(description.getByRole('slider', { name: 'Volume' })).toBeVisible();
});

test('details tab is stored in the URL and survives reloads and Pokemon changes', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'ivysaur', extra: 'keep' });
    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Description' }).click();
    await expectSearchParam(page, 'tab', 'description');
    await expectSearchParam(page, 'extra', 'keep');

    await page.reload();
    await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Description' })).toBeVisible();
    await page.getByRole('button', { name: 'Next Pokemon: Venusaur' }).click();
    await expectSearchParam(page, 'pokemon', 'venusaur');
    await expectSearchParam(page, 'tab', 'description');
    await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('tab', { name: 'Battle' }).click();
    await expectSearchParam(page, 'tab', 'battle');
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');
});

test('description displays EV yield and species training data', async ({ page }) => {
    await openMockedShowcase(page);
    await page.getByRole('tab', { name: 'Description' }).click();
    const panel = page.getByRole('tabpanel', { name: 'Description' });
    const valueFor = (label: string) => panel.getByText(label, { exact: true }).locator('xpath=../following-sibling::*');
    const trainingCard = panel.getByText('Base Experience', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    const leftColumn = trainingCard.locator('xpath=..');
    for (const label of ['EV Yield', 'Catch Rate', 'Base Friendship', 'Growth Rate', 'Held Items'])
        await expect(trainingCard.getByText(label, { exact: true })).toBeVisible();
    await expect(panel.getByText('Held Items', { exact: true })).toHaveCount(1);
    for (const label of ['Height', 'Weight', 'Cries']) {
        await expect(trainingCard.getByText(label, { exact: true })).toHaveCount(0);
        await expect(leftColumn.getByText(label, { exact: true })).toBeVisible();
    }

    await expect(valueFor('EV Yield')).toHaveText('1 Sp. Att');
    await expect(valueFor('EV Yield').getByText('1 Sp. Att', { exact: true }))
        .toHaveCSS('background-color', 'rgb(102, 216, 246)');
    await expect(valueFor('EV Yield').getByText('1 Sp. Att', { exact: true }))
        .toHaveCSS('color', 'rgb(27, 27, 27)');
    await expect(valueFor('EV Yield').getByText('1 Sp. Att', { exact: true }))
        .toHaveCSS('-webkit-text-stroke-width', '0px');
    await expect(valueFor('Catch Rate')).toHaveText('45 (5.9%)');
    await expect(valueFor('Catch Rate').getByText('(5.9%)', { exact: true })).toHaveCSS('font-size', '14px');
    await expect(valueFor('Base Friendship')).toHaveText('70');
    await expect(valueFor('Growth Rate')).toHaveText('Medium Slow');
    await expect(valueFor('Held Items')).toHaveText('Oran Berry, Miracle Seed');

    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await expect(valueFor('EV Yield')).toHaveText('1 Attack 1 Sp. Def');
    await expect(valueFor('EV Yield').getByText('1 Attack', { exact: true }))
        .toHaveCSS('background-color', 'rgb(245, 222, 105)');
    await expect(valueFor('EV Yield').getByText('1 Sp. Def', { exact: true }))
        .toHaveCSS('background-color', 'rgb(137, 158, 234)');
    await expect(valueFor('Catch Rate')).toHaveText('0 (0.0%)');
    await expect(valueFor('Base Friendship')).toHaveText('0');
    await expect(valueFor('Growth Rate')).toHaveText('-');
    await expect(valueFor('Held Items')).toHaveText('-');

    await page.getByRole('button', { name: 'Next Pokemon: Venusaur' }).click();
    await expect(valueFor('EV Yield')).toHaveText('None');
});

test('description displays breeding data below training on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page);
    await page.getByRole('tab', { name: 'Description' }).click();
    const panel = page.getByRole('tabpanel', { name: 'Description' });
    const valueFor = (label: string) => panel.getByText(label, { exact: true }).locator('xpath=../following-sibling::*');
    const breedingCard = panel.getByText('Egg Groups', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    const leftColumn = breedingCard.locator('xpath=..');
    await expect(breedingCard.getByText('Gender Ratio', { exact: true })).toBeVisible();
    await expect(breedingCard.getByText('Egg Cycles', { exact: true })).toBeVisible();
    await expect(breedingCard.getByRole('region', { name: 'Evolution line' })).toHaveCount(0);
    await expect(leftColumn.getByRole('region', { name: 'Evolution line' })).toHaveCount(0);
    await expect(leftColumn.getByText('Base Experience', { exact: true })).toBeVisible();
    await expect(breedingCard.locator('xpath=preceding-sibling::*[1]'))
        .toContainText('Base Experience');
    const evolutionCard = panel.getByRole('region', { name: 'Evolution line' })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    await expect(evolutionCard).toBeVisible();
    await expect(evolutionCard.locator('xpath=../*')).toHaveCount(1);
    await expect(valueFor('Egg Groups')).toHaveText('Monster, Grass');
    await expect(valueFor('Gender Ratio')).toHaveText('87.5% male | 12.5% female');
    const maleRatio = valueFor('Gender Ratio').getByText('87.5% male', { exact: true });
    const femaleRatio = valueFor('Gender Ratio').getByText('12.5% female', { exact: true });
    await expect(maleRatio).toHaveCSS('color', 'rgb(21, 101, 192)');
    await expect(femaleRatio).toHaveCSS('color', 'rgb(173, 20, 87)');
    await page.getByLabel('light theme').click();
    await expect(maleRatio).toHaveCSS('color', 'rgb(144, 202, 249)');
    await expect(femaleRatio).toHaveCSS('color', 'rgb(244, 143, 177)');
    await page.getByLabel('dark theme').click();
    await expect(valueFor('Egg Cycles')).toHaveText('20');

    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('Undiscovered');
    await expect(valueFor('Gender Ratio')).toHaveText('Genderless');
    await expect(valueFor('Gender Ratio').locator('span')).toHaveCount(0);
    await expect(valueFor('Egg Cycles')).toHaveText('0');
    await page.getByRole('button', { name: 'Next Pokemon: Venusaur' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('-');
    await expect(valueFor('Gender Ratio')).toHaveText('0% male | 100% female');
    await expect(valueFor('Egg Cycles')).toHaveText('-');
    await page.getByRole('button', { name: 'Next Pokemon: Charmander' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('Water 1, Field');
    await expect(valueFor('Gender Ratio')).toHaveText('100% male | 0% female');
    await page.getByRole('button', { name: 'Next Pokemon: Arbok' }).click();
    await expect(valueFor('Gender Ratio')).toHaveText('-');
    await expect(valueFor('Gender Ratio').locator('span')).toHaveCount(0);
});

test('direct tab links work and unknown tabs default to Battle', async ({ page }) => {
    await mockShowcaseApi(page);
    await page.goto('/showcase?pokemon=bulbasaur&tab=description#details');
    await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Battle' }).click();
    await expectSearchParam(page, 'tab', 'battle');
    await expect(page).toHaveURL(/#details$/);

    await page.goto('/showcase?pokemon=bulbasaur&tab=unknown');
    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');
});

test('Pokemon sprite cards render front and back variants with gender and shiny symbols', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'pikachu' });

    const spriteCard = (variant: string) =>
        page.locator(`img[src$="/sprites/pikachu-front-${variant}.png"]`).locator('xpath=../..');

    for (const variant of ['default', 'shiny', 'female', 'shiny-female']) {
        const card = spriteCard(variant);
        await expect(card).toHaveCount(1);
        await expect(card.locator(`img[src$="/sprites/pikachu-back-${variant}.png"]`)).toBeVisible();
    }

    await expect(spriteCard('default')).toContainText('♂');
    await expect(spriteCard('shiny')).toContainText('♂✨');
    await expect(spriteCard('female')).toContainText('♀');
    await expect(spriteCard('shiny-female')).toContainText('♀✨');
});

test('previous and next Pokemon controls update the URL and selector', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'pikachu' });

    await page.getByRole('button', { name: 'Next Pokemon: Raichu' }).click();
    await expectSearchParam(page, 'pokemon', 'raichu');
    await expect(getPokemonSelector(page)).toHaveValue(/raichu/i);

    await page.getByRole('button', { name: 'Previous Pokemon: Pikachu' }).click();
    await expectSearchParam(page, 'pokemon', 'pikachu');
    await expect(getPokemonSelector(page)).toHaveValue(/pikachu/i);
});

test('Pokemon selector updates the URL and details', async ({ page }) => {
    await openMockedShowcase(page);

    const selector = getPokemonSelector(page);
    await selector.fill('charmander');
    await page.getByRole('option', { name: 'Charmander', exact: true }).click();

    await expectSearchParam(page, 'pokemon', 'charmander');
    await expect(selector).toHaveValue(/charmander/i);
    await expect(page.getByLabel('Open ability info for Blaze')).toBeVisible();
});

test('browser history tracks Pokemon selections but not tab changes', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'pikachu', extra: 'keep' });
    const selector = getPokemonSelector(page);
    await selector.fill('charmander');
    await page.getByRole('option', { name: 'Charmander', exact: true }).click();
    await expect(selector).toHaveValue(/charmander/i);
    await page.getByRole('tab', { name: 'Description' }).click();
    await page.getByRole('tab', { name: 'Battle' }).click();
    await page.getByRole('tab', { name: 'Description' }).click();

    await page.goBack();
    await expectSearchParam(page, 'pokemon', 'pikachu');
    await expectSearchParam(page, 'extra', 'keep');
    await expect(selector).toHaveValue(/pikachu/i);
    await expect(page.getByRole('tab', { name: 'Battle' })).toHaveAttribute('aria-selected', 'true');

    await page.goForward();
    await expectSearchParam(page, 'pokemon', 'charmander');
    await expect(selector).toHaveValue(/charmander/i);
    await expect(page.getByRole('tab', { name: 'Description' })).toHaveAttribute('aria-selected', 'true');
});

test('history follows evolution and previous or next navigation without duplicating the current Pokemon', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await line.getByRole('button', { name: 'Venusaur' }).click();
    await expectSearchParam(page, 'pokemon', 'venusaur');
    await line.getByRole('button', { name: 'Venusaur (current Pokémon)' }).click();
    await page.getByRole('button', { name: 'Next Pokemon: Charmander' }).click();
    await expectSearchParam(page, 'pokemon', 'charmander');

    await page.goBack();
    await expectSearchParam(page, 'pokemon', 'venusaur');
    await expect(getPokemonSelector(page)).toHaveValue(/venusaur/i);
    await page.goBack();
    await expectSearchParam(page, 'pokemon', 'ivysaur');
    await expect(getPokemonSelector(page)).toHaveValue(/ivysaur/i);
    await page.goForward();
    await expectSearchParam(page, 'pokemon', 'venusaur');
});

test('returning to showcase reuses cached Pokemon API responses', async ({ page }) => {
    const apiRequestCounts = new Map<string, number>();
    page.on('request', (request) => {
        const { origin, pathname } = new URL(request.url());
        if (origin !== 'https://pokeapi.co') return;

        apiRequestCounts.set(pathname, (apiRequestCounts.get(pathname) ?? 0) + 1);
    });

    await openMockedShowcase(page);
    await waitForMoveRows(page);
    await expect.poll(
        () => [...apiRequestCounts.keys()].filter((pathname) => pathname.startsWith('/api/v2/move/')).length
    ).toBe(20);

    const firstVisitRequestCounts = new Map(apiRequestCounts);

    await page.locator('header').getByText('Home', { exact: true }).click();
    await expect(page).toHaveURL('/');
    await page.locator('header').getByText('Showcase', { exact: true }).click();
    await expect(getPokemonSelector(page)).toHaveValue(/bulbasaur/i);
    await expect(getMovesGrid(page).getByLabel('Open move info for Tackle')).toBeVisible();
    await page.waitForTimeout(250);

    expect(apiRequestCounts).toEqual(firstVisitRequestCounts);
});
