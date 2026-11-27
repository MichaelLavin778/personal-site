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

    await expect(valueFor('EV Yield')).toHaveText('1 Special Attack');
    await expect(valueFor('Catch Rate')).toHaveText('45');
    await expect(valueFor('Base Friendship')).toHaveText('70');
    await expect(valueFor('Growth Rate')).toHaveText('Medium Slow');
    await expect(valueFor('Held Items')).toHaveText('Oran Berry, Miracle Seed');

    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await expect(valueFor('EV Yield')).toHaveText('1 Attack, 1 Special Defense');
    await expect(valueFor('Catch Rate')).toHaveText('0');
    await expect(valueFor('Base Friendship')).toHaveText('0');
    await expect(valueFor('Growth Rate')).toHaveText('-');
    await expect(valueFor('Held Items')).toHaveText('-');

    await page.getByRole('button', { name: 'Next Pokemon: Venusaur' }).click();
    await expect(valueFor('EV Yield')).toHaveText('None');
});

test('description displays breeding data below a single evolution line on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page);
    await page.getByRole('tab', { name: 'Description' }).click();
    const panel = page.getByRole('tabpanel', { name: 'Description' });
    const valueFor = (label: string) => panel.getByText(label, { exact: true }).locator('xpath=../following-sibling::*');
    const breedingCard = panel.getByText('Egg Groups', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    const rightColumn = breedingCard.locator('xpath=..');
    await expect(breedingCard.getByText('Gender Ratio', { exact: true })).toBeVisible();
    await expect(breedingCard.getByText('Egg Cycles', { exact: true })).toBeVisible();
    await expect(breedingCard.getByRole('region', { name: 'Evolution line' })).toHaveCount(0);
    await expect(rightColumn.getByRole('region', { name: 'Evolution line' })).toBeVisible();
    await expect(rightColumn.getByText('Base Experience', { exact: true })).toHaveCount(0);
    await expect(breedingCard.locator('xpath=preceding-sibling::*[1]'))
        .toContainText('Evolution line');
    const evolutionCard = panel.getByRole('region', { name: 'Evolution line' })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    await expect(evolutionCard).toBeVisible();
    await expect(evolutionCard.locator('xpath=../*')).toHaveCount(2);
    await expect(valueFor('Egg Groups')).toHaveText('Monster, Grass');
    await expect(valueFor('Gender Ratio')).toHaveText('87.5% male, 12.5% female');
    await expect(valueFor('Egg Cycles')).toHaveText('20');

    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('Undiscovered');
    await expect(valueFor('Gender Ratio')).toHaveText('Genderless');
    await expect(valueFor('Egg Cycles')).toHaveText('0');
    await page.getByRole('button', { name: 'Next Pokemon: Venusaur' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('-');
    await expect(valueFor('Gender Ratio')).toHaveText('0% male, 100% female');
    await expect(valueFor('Egg Cycles')).toHaveText('-');
    await page.getByRole('button', { name: 'Next Pokemon: Charmander' }).click();
    await expect(valueFor('Egg Groups')).toHaveText('Water 1, Field');
    await expect(valueFor('Gender Ratio')).toHaveText('100% male, 0% female');
    await page.getByRole('button', { name: 'Next Pokemon: Arbok' }).click();
    await expect(valueFor('Gender Ratio')).toHaveText('-');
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
