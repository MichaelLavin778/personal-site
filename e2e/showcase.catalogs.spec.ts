import { type Locator, expect, test } from '@playwright/test';
import { getPokemonSelector, mockShowcaseApi } from './common/showcase';

test.beforeEach(async ({ page }) => { await mockShowcaseApi(page); });

test('catalog menu links preserve selections on trailing-slash routes', async ({ page }) => {
    for (const [path, name, heading] of [
        ['/showcase/abilities/?ability=overgrow', 'Abilities', 'Overgrow'],
        ['/showcase/items/?item=oran-berry', 'Items', 'Oran Berry'],
        ['/showcase/moves/?move=tackle', 'Moves', 'Tackle'],
    ]) {
        await page.goto(path);
        await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
        await expect(page).toHaveURL(path);
        const currentUrl = page.url();
        await page.locator('header').getByRole('link', { name: 'Showcase', exact: true }).hover();
        await page.getByRole('navigation', { name: 'Showcase sections' })
            .getByRole('link', { name, exact: true }).click();
        await expect(page).toHaveURL(currentUrl);
    }
});

for (const theme of ['light', 'dark']) {
    test(`catalog cards match Pokémon cards in ${theme} mode`, async ({ page }) => {
        await page.goto('/showcase?pokemon=bulbasaur');
        await expect(getPokemonSelector(page)).toHaveValue('Bulbasaur');
        if (theme === 'dark') {
            await page.getByRole('button', { name: 'light theme' }).click();
            await page.reload();
            await expect(getPokemonSelector(page)).toHaveValue('Bulbasaur');
        }
        await expect(page.getByRole('button', { name: `${theme} theme` })).toBeVisible();
        const cardStyle = (card: Locator) => card.evaluate(element => {
            const style = getComputedStyle(element);
            return {
                shadow: style.boxShadow,
                background: style.backgroundColor,
                border: style.border,
                radius: style.borderRadius,
                padding: style.padding,
            };
        });
        const pokemonCard = page.getByRole('tabpanel', { name: 'Battle' })
            .getByText('Type', { exact: true }).first()
            .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
        const reference = await cardStyle(pokemonCard);
        expect(reference.shadow).not.toBe('none');

        for (const [path, name, related] of [
            ['/showcase/abilities', 'Overgrow', 'Pokémon with Overgrow'],
            ['/showcase/items', 'Oran Berry', 'Pokémon that hold Oran Berry in the wild'],
            ['/showcase/moves', 'Tackle', 'Pokémon that learn Tackle'],
        ]) {
            await page.goto(path);
            for (const heading of [name, related]) {
                const card = page.getByRole('heading', { name: heading, exact: true })
                    .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
                await expect(card).toBeVisible();
                expect(await cardStyle(card)).toEqual(reference);
            }
        }
    });
}

for (const width of [1280, 750, 390]) {
    test(`catalog navigation matches the Pokémon page at ${width}px`, async ({ page }) => {
        const catalogs = [
            { path: '/showcase/abilities', label: 'Ability', value: 'Overgrow' },
            { path: '/showcase/items', label: 'Item', value: 'Oran Berry' },
            { path: '/showcase/moves', label: 'Move', value: 'Tackle' },
        ];
        const controlBounds = async (label: string) => {
            const controls = [
                page.getByRole('button', { name: new RegExp(`^Previous ${label}`) }),
                page.getByRole('combobox', { name: label }),
                page.getByRole('button', { name: new RegExp(`^Next ${label}`) }),
            ];
            return Promise.all(controls.map(control => control.boundingBox()));
        };

        await page.setViewportSize({ width, height: 900 });
        await page.goto('/showcase?pokemon=bulbasaur');
        await expect(getPokemonSelector(page)).toHaveValue('Bulbasaur');
        const reference = await controlBounds('Pokemon');
        for (const { path, label, value } of catalogs) {
            await page.goto(path);
            await expect(page.getByRole('combobox', { name: label })).toHaveValue(value);
            await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
            const actual = await controlBounds(label);
            for (let i = 0; i < reference.length; i++) {
                expect(actual[i]).not.toBeNull();
                expect(reference[i]).not.toBeNull();
                for (const dimension of ['x', 'y', 'width', 'height'] as const)
                    expect(actual[i]![dimension]).toBeCloseTo(reference[i]![dimension], 0);
            }
            const divider = page.getByRole('main').getByRole('separator');
            await expect(divider).toBeVisible();
            const line = (await divider.boundingBox())!;
            const controlsBottom = Math.max(...actual.map(box => box!.y + box!.height));
            const card = page.getByRole('heading', { name: value, exact: true })
                .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
            await expect(card).toBeVisible();
            const cardBox = (await card.boundingBox())!;
            expect(line.y - controlsBottom).toBeGreaterThanOrEqual(15);
            expect(cardBox.y - (line.y + line.height)).toBeGreaterThanOrEqual(15);
        }
    });
}

test('Abilities browses the full list and related Pokémon without losing the selection', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Showcase', exact: true }).hover();
    await page.getByRole('link', { name: 'Abilities' }).click();
    await expect(page).toHaveTitle('Showcase - Abilities');
    const selector = page.getByRole('combobox', { name: 'Ability' });
    await expect(selector).toHaveValue('Overgrow');
    await expect(page.getByRole('button', { name: 'Previous Ability unavailable' })).toBeDisabled();
    await page.getByRole('button', { name: 'Next Ability: Chlorophyll' }).click();
    await expect(page.getByText('chlorophyll has a fixture effect.')).toBeVisible();
    await selector.fill('driz');
    await page.getByRole('option', { name: 'Drizzle' }).click();
    await expect(page).toHaveURL('/showcase/abilities?ability=drizzle');
    await expect(page.getByRole('button', { name: 'Next Ability unavailable' })).toBeDisabled();
    await expect(page.getByText('Introduced in Generation III')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pokémon with Drizzle' })).toBeVisible();
    const ivysaur = page.getByRole('link', { name: 'Ivysaur', exact: true });
    await expect(ivysaur).toHaveCount(1);
    await ivysaur.click();
    await expect(page).toHaveURL('/showcase?pokemon=ivysaur');
    await expect(getPokemonSelector(page)).toHaveValue('Ivysaur');
    await page.goBack();
    await expect(selector).toHaveValue('Drizzle');
    await page.goBack();
    await expect(selector).toHaveValue('Chlorophyll');
    await page.goForward();
    await expect(selector).toHaveValue('Drizzle');
});

test('Items deep links show English descriptions, sprites, and wild holders after refresh', async ({ page }) => {
    await page.goto('/showcase/items?item=oran-berry');
    await expect(page.getByRole('heading', { name: 'Oran Berry', exact: true })).toBeVisible();
    await page.reload();
    const main = page.getByRole('main');
    await expect(main.getByRole('combobox', { name: 'Item' })).toHaveValue('Oran Berry');
    await expect(main.locator('img')).toHaveAttribute('src', /\/items\/oran-berry\.png$/);
    await expect(main.getByText('Category: Medicine')).toBeVisible();
    await expect(main.getByText('Fling power: 10')).toBeVisible();
    await expect(main.getByText(
        'Used in battle: Catches a wild Pokémon without fail.\n\nIf used in a trainer battle, nothing happens and the ball is lost.',
        { exact: true }
    )).toBeVisible();
    await expect(main).not.toContainText('French');
    await expect(main.getByRole('link', { name: 'Pikachu', exact: true })).toHaveCount(1);
    await main.getByRole('button', { name: 'Next Item: Miracle Seed' }).click();
    await expect(main.getByText('No Pokémon listed.')).toBeVisible();
    await main.getByRole('button', { name: 'Previous Item: Oran Berry' }).click();
    await expect(page).toHaveURL('/showcase/items?item=oran-berry');
});

test('duplicate item names from the API appear once in the catalog selector', async ({ page }) => {
    const duplicateKeyWarnings: string[] = [];
    page.on('console', message => {
        if (message.text().includes('same key')) duplicateKeyWarnings.push(message.text());
    });
    await page.route('https://pokeapi.co/api/v2/item?*', route => route.fulfill({
        json: { results: [
            { name: 'oran-berry', url: 'https://pokeapi.co/api/v2/item/oran-berry/' },
            { name: 'roseli-berry', url: 'https://pokeapi.co/api/v2/item/723/' },
            { name: 'roseli-berry', url: 'https://pokeapi.co/api/v2/item/2279/' },
        ] },
    }));

    await page.goto('/showcase/items?item=oran-berry');
    const selector = page.getByRole('combobox', { name: 'Item' });
    await selector.click();
    await expect(page.getByRole('option', { name: 'Roseli Berry' })).toHaveCount(1);
    expect(duplicateKeyWarnings).toHaveLength(0);
});

test('Moves can recover from an unknown link and show battle stats and learners', async ({ page }) => {
    await page.goto('/showcase/moves?move=unknown-move');
    await expect(page.getByRole('alert')).toContainText('Unknown move: unknown-move');
    const selector = page.getByRole('combobox', { name: 'Move' });
    await selector.fill('double');
    await page.getByRole('option', { name: 'Double-Edge' }).click();
    await expect(page).toHaveURL('/showcase/moves?move=double-edge');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Double-Edge', exact: true })).toBeVisible();
    await expect(main.getByText('normal', { exact: true })).toBeVisible();
    await expect(main.getByText('Physical', { exact: true })).toBeVisible();
    await expect(main.getByText('Power', { exact: true }).locator('..')).toHaveText('Power120');
    await expect(main.getByText('Priority', { exact: true }).locator('..')).toHaveText('Priority0');
    await expect(main.getByRole('heading', { name: 'Pokémon that learn Double-Edge' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Ivysaur' })).toHaveAttribute('href', '/showcase?pokemon=ivysaur');
});

test('switching catalogs never shows entries from the previous catalog while loading', async ({ page }) => {
    await page.goto('/showcase/items?item=oran-berry');
    await expect(page.getByRole('heading', { name: 'Oran Berry', exact: true })).toBeVisible();
    let release!: () => void;
    const ready = new Promise<void>(resolve => { release = resolve; });
    await page.route('https://pokeapi.co/api/v2/move?*', async route => {
        await ready;
        await route.fallback();
    });
    try {
        await page.getByRole('link', { name: 'Showcase', exact: true }).hover();
        await page.getByRole('link', { name: 'Moves', exact: true }).click();
        await expect(page.getByRole('progressbar', { name: 'Loading moves' })).toBeVisible();
        await expect(page.getByRole('combobox', { name: 'Move' })).toHaveValue('');
        await expect(page.getByText('Oran Berry', { exact: true })).toHaveCount(0);
    } finally {
        release();
    }
    await expect(page.getByRole('heading', { name: 'Tackle', exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('combobox', { name: 'Item' })).toHaveValue('Oran Berry');
});

test('failed catalog and detail requests can be retried without loading other entries', async ({ page }) => {
    const api = 'https://pokeapi.co/api/v2';
    const moveRequests: string[] = [];
    page.on('request', request => {
        if (request.url().startsWith(`${api}/move/`)) moveRequests.push(request.url());
    });
    const unavailable = { status: 503, json: {} };
    await page.route(`${api}/move?*`, route => route.fulfill(unavailable), { times: 1 });
    await page.route(`${api}/move/tackle/`, route => route.fulfill(unavailable), { times: 1 });
    await page.goto('/showcase/moves');
    const error = page.getByRole('alert');
    await expect(error).toContainText('Could not load moves: HTTP 503');
    await error.getByRole('button', { name: 'Retry' }).click();
    await expect(error).toContainText('Could not load Tackle');
    await error.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText('tackle has a fixture effect.')).toBeVisible();
    expect(moveRequests).toEqual([`${api}/move/tackle/`, `${api}/move/tackle/`]);
});
