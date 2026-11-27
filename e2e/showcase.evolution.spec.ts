import { expect, test } from '@playwright/test';
import { expectSearchParam, getPokemonSelector, openMockedShowcase } from './common/showcase';

test('loads the complete evolution line from a middle member and navigates to another', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });

    await expect(line.getByRole('button', { name: 'Ivysaur (current Pokémon)' })).toHaveAttribute('aria-current', 'true');
    await expect(line.getByRole('button', { name: 'Bulbasaur' })).toBeVisible();
    await expect(line.getByRole('button', { name: 'Venusaur' })).toBeVisible();
    await expect(line).toContainText('Level 16+');
    await expect(line).toContainText('Level 32+');
    const levelUp = line.getByText('Level Up', { exact: true }).first();
    const levelRequirement = line.getByText('Level 16+', { exact: true });
    const levelUpBox = await levelUp.boundingBox();
    const levelBox = await levelRequirement.boundingBox();
    expect(levelUpBox).not.toBeNull();
    expect(levelBox).not.toBeNull();
    expect(levelBox!.y).toBeGreaterThanOrEqual(levelUpBox!.y + levelUpBox!.height);
    await line.getByRole('button', { name: 'Venusaur' }).click();
    await expectSearchParam(page, 'pokemon', 'venusaur');
    await expect(getPokemonSelector(page)).toHaveValue(/venusaur/i);
    await expect(line.getByRole('button', { name: 'Venusaur (current Pokémon)' })).toBeVisible();
});

test('shows branching paths and evolution conditions from a final evolution', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });

    await expect(line.getByRole('button', { name: 'Eevee' })).toHaveCount(2);
    await expect(line.getByRole('button', { name: 'Jolteon' })).toBeVisible();
    await expect(line.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
    await expect(line).toContainText('Water Stone');
    await expect(line).toContainText('Thunder Stone');
    const centerX = async (selector: ReturnType<typeof line.getByRole>) => {
        const box = await selector.boundingBox();
        expect(box).not.toBeNull();
        return box!.x + box!.width / 2;
    };
    const firstEevee = await centerX(line.getByRole('button', { name: 'Eevee' }).first());
    const secondEevee = await centerX(line.getByRole('button', { name: 'Eevee' }).last());
    const vaporeon = await centerX(line.getByRole('button', { name: 'Vaporeon (current Pokémon)' }));
    const jolteon = await centerX(line.getByRole('button', { name: 'Jolteon' }));
    const waterCondition = await centerX(line.getByText('Water Stone', { exact: true }).locator('xpath=..'));
    const thunderCondition = await centerX(line.getByText('Thunder Stone', { exact: true }).locator('xpath=..'));
    expect(firstEevee).toBeCloseTo(secondEevee, 0);
    expect(vaporeon).toBeCloseTo(jolteon, 0);
    expect(waterCondition).toBeCloseTo(thunderCondition, 0);
});

test('groups each branching evolution with its alternative methods', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    const resource = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${name}/` });
    const evolution = (name: string, items: string[]) => ({
        species: resource(name),
        evolution_details: items.map((item) => ({ trigger: resource('use-item'), item: resource(item) })),
        evolves_to: [],
    });
    await page.route('https://pokeapi.co/api/v2/evolution-chain/3/', async (route) => {
        await route.fulfill({ json: { chain: {
            species: resource('eevee'),
            evolution_details: [],
            evolves_to: [
                evolution('vaporeon', ['water-stone', 'leaf-stone']),
                evolution('jolteon', ['thunder-stone', 'ice-stone']),
            ],
        } } });
    });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const parents = line.getByRole('button', { name: 'Eevee', exact: true });
    await expect(parents).toHaveCount(4);
    const rows = await parents.locator('xpath=../..').allTextContents();
    expect(rows.map((text) => text.replace(/\s+/g, ' '))).toEqual([
        expect.stringContaining('Water Stone'),
        expect.stringContaining('Leaf Stone'),
        expect.stringContaining('Thunder Stone'),
        expect.stringContaining('Ice Stone'),
    ]);
    await expect(parents.nth(1).locator('xpath=../..').getByRole('button', {
        name: 'Vaporeon (current Pokémon)',
    })).toBeVisible();
    await expect(parents.nth(3).locator('xpath=../..').getByRole('button', { name: 'Jolteon' })).toBeVisible();
    const breedingCard = page.getByText('Egg Groups', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    await expect(breedingCard.locator('xpath=preceding-sibling::*[1]')).toContainText('Base Experience');
});

test('keeps breeding on the left when one evolution has alternative rows', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    const resource = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${name}/` });
    await page.route('https://pokeapi.co/api/v2/evolution-chain/3/', async (route) => {
        await route.fulfill({ json: { chain: {
            species: resource('eevee'),
            evolution_details: [],
            evolves_to: [{
                species: resource('vaporeon'),
                evolution_details: ['water-stone', 'leaf-stone'].map((item) => ({
                    trigger: resource('use-item'), item: resource(item),
                })),
                evolves_to: [],
            }],
        } } });
    });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await expect(line.getByRole('button', { name: 'Eevee' })).toHaveCount(2);
    const breedingCard = page.getByText('Egg Groups', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    await expect(breedingCard.locator('xpath=preceding-sibling::*[1]')).toContainText('Base Experience');
});

test('displays each combination of alternative methods as a complete evolution path', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    const resource = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${name}/` });
    const levelAt = (name: string) => ({
        trigger: resource('level-up'),
        location: resource(name),
        near_special_rock: true,
        required_pokemon_form: resource('eevee'),
    });
    const forest = levelAt('eterna-forest');
    await page.route('https://pokeapi.co/api/v2/evolution-chain/3/', async (route) => {
        await route.fulfill({ json: { chain: {
            species: resource('eevee'),
            evolution_details: [],
            evolves_to: [{
                species: resource('vaporeon'),
                evolution_details: [forest, forest, levelAt('pinwheel-forest')],
                evolves_to: [
                    {
                        species: resource('ivysaur'),
                        evolution_details: [
                            { trigger: resource('level-up'), min_level: 20, required_pokemon_form: resource('vaporeon') },
                            {
                                trigger: resource('use-item'),
                                item: resource('leaf-stone'),
                                required_pokemon_form: resource('vaporeon-galar'),
                            },
                            { trigger: resource('level-up'), item: resource('sun-stone') },
                        ],
                        evolves_to: [],
                    },
                    {
                        species: resource('venusaur'),
                        evolution_details: [{ trigger: resource('level-up'), min_level: 30 }],
                        evolves_to: [],
                    },
                ],
            }],
        } } });
    });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const parents = line.getByRole('button', { name: 'Eevee', exact: true });
    await expect(parents).toHaveCount(8);
    const rows = parents.locator('xpath=../..');
    const rowTexts = (await rows.allTextContents()).map((text) => text.replace(/\s+/g, ' '));
    expect(rowTexts.map((text) => [
        text.includes('Eterna Forest') ? 'Eterna' : 'Pinwheel',
        text.includes('Ivysaur') ? 'Ivysaur' : 'Venusaur',
        ['Level 20+', 'Leaf Stone', 'Sun Stone', 'Level 30+'].find((method) => text.includes(method)),
    ])).toEqual([
        ['Eterna', 'Ivysaur', 'Level 20+'],
        ['Eterna', 'Ivysaur', 'Leaf Stone'],
        ['Eterna', 'Ivysaur', 'Sun Stone'],
        ['Pinwheel', 'Ivysaur', 'Level 20+'],
        ['Pinwheel', 'Ivysaur', 'Leaf Stone'],
        ['Pinwheel', 'Ivysaur', 'Sun Stone'],
        ['Eterna', 'Venusaur', 'Level 30+'],
        ['Pinwheel', 'Venusaur', 'Level 30+'],
    ]);
    for (const row of await rows.all()) {
        await expect(row.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
        await expect(row).toContainText('Near a special rock');
    }
    await expect(line.getByText('From Eevee', { exact: true })).toHaveCount(0);
    await expect(line.getByText('From Vaporeon', { exact: true })).toHaveCount(0);
    const itemAlternative = line.getByText('Leaf Stone', { exact: true }).first().locator('xpath=../..');
    await expect(itemAlternative.getByText('Use Item', { exact: true })).toBeVisible();
    await expect(itemAlternative.getByText('Use Leaf Stone', { exact: true })).toHaveCount(0);
    await expect(line.getByText('Use Sun Stone', { exact: true })).toHaveCount(2);
    await expect(itemAlternative.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
    await expect(itemAlternative.getByRole('button', { name: 'Ivysaur' })).toBeVisible();
    await expect(itemAlternative.getByRole('button', { name: 'Eevee' })).toBeVisible();
    await expect(itemAlternative.getByText('From Galarian Vaporeon', { exact: true })).toBeVisible();
    await expect(line.getByText('At Pinwheel Forest', { exact: true })).toHaveCount(4);
    await expect(line.getByText('At Eterna Forest', { exact: true })).toHaveCount(4);
    await expect(line.getByText('OR', { exact: true })).toHaveCount(0);

    await itemAlternative.getByRole('button', { name: 'Ivysaur' }).click();
    await expectSearchParam(page, 'pokemon', 'ivysaur');
    await expect(getPokemonSelector(page)).toHaveValue(/ivysaur/i);
});

test('evolution paths fill the card and distribute their members with space around', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const row = line.getByRole('button', { name: 'Bulbasaur' }).locator('xpath=../..');
    await expect(row).toHaveCSS('justify-content', 'space-around');
    const layout = await row.evaluate((element) => {
        const rowRect = element.getBoundingClientRect();
        const lineRect = element.closest('section')!.getBoundingClientRect();
        const items = Array.from(element.children, (child) => child.getBoundingClientRect());
        return {
            rowWidth: rowRect.width,
            lineWidth: lineRect.width,
            centers: items.map((item) => item.left + item.width / 2 - rowRect.left),
            sameLine: items.every((item) => item.top < items[0].bottom && item.bottom > items[0].top),
        };
    });
    expect(layout.sameLine).toBe(true);
    expect(layout.rowWidth).toBeCloseTo(layout.lineWidth, 0);
    const distance = layout.centers[1] - layout.centers[0];
    expect(layout.centers[0]).toBeGreaterThan(0);
    expect(layout.rowWidth - layout.centers[layout.centers.length - 1]).toBeCloseTo(layout.centers[0], 0);
    for (let i = 2; i < layout.centers.length; i += 1)
        expect(layout.centers[i] - layout.centers[i - 1]).toBeCloseTo(distance, 0);
});

test('reports a chain failure and retries', async ({ page }) => {
    await openMockedShowcase(page);
    let attempts = 0;
    await page.route('https://pokeapi.co/api/v2/evolution-chain/1/', async (route) => {
        attempts += 1;
        if (attempts === 1) await route.fulfill({ status: 503 });
        else await route.fallback();
    });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await expect(line.getByRole('alert')).toContainText('503');
    await line.getByRole('button', { name: 'Retry' }).click();
    await expect(line.getByRole('button', { name: 'Ivysaur' })).toBeVisible();
});

test('shows a single species when it has no evolutions', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'charmander' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await expect(line.getByRole('button', { name: 'Charmander (current Pokémon)' })).toBeVisible();
    await expect(line.getByRole('button')).toHaveCount(1);
    await expect(line).not.toContainText('This Pokémon does not evolve.');
});

test('does not stretch a short evolution card to match the left column', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page, { pokemon: 'charmander' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await expect(line.getByRole('button', { name: 'Charmander (current Pokémon)' })).toBeVisible();
    const card = line.locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    const leftColumn = page.getByText('Base Experience', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]/..');
    const lineBox = await line.boundingBox();
    const cardBox = await card.boundingBox();
    const leftBox = await leftColumn.boundingBox();
    expect(lineBox).not.toBeNull();
    expect(cardBox).not.toBeNull();
    expect(leftBox).not.toBeNull();
    expect(leftBox!.height).toBeGreaterThan(cardBox!.height);
    expect(cardBox!.y + cardBox!.height - (lineBox!.y + lineBox!.height)).toBeCloseTo(16, 0);
});

test('keeps the breeding card below training across Pokemon and screen sizes', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    const breedingCard = page.getByText('Egg Groups', { exact: true })
        .locator('xpath=ancestor::*[contains(@class, "MuiPaper-root")][1]');
    const previousCard = breedingCard.locator('xpath=preceding-sibling::*[1]');

    await expect(line.getByRole('button', { name: 'Ivysaur (current Pokémon)' })).toBeVisible();
    await expect(previousCard).toContainText('Base Experience');
    await page.setViewportSize({ width: 800, height: 1000 });
    await expect(previousCard).toContainText('Base Experience');
    await page.setViewportSize({ width: 1600, height: 1000 });
    await expect(previousCard).toContainText('Base Experience');

    await getPokemonSelector(page).fill('vaporeon');
    await page.getByRole('option', { name: 'Vaporeon', exact: true }).click();
    await expect(line.getByRole('button', { name: 'Jolteon' })).toBeVisible();
    await expect(previousCard).toContainText('Base Experience');

    await getPokemonSelector(page).fill('charmander');
    await page.getByRole('option', { name: 'Charmander', exact: true }).click();
    await expect(line.getByRole('button', { name: 'Charmander (current Pokémon)' })).toBeVisible();
    await expect(previousCard).toContainText('Base Experience');
});

test('switches to the selected species chain without showing the previous chain', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'ivysaur' });
    await page.getByRole('tab', { name: 'Description' }).click();
    const line = page.getByRole('region', { name: 'Evolution line' });
    await expect(line.getByRole('button', { name: 'Bulbasaur' })).toBeVisible();

    await getPokemonSelector(page).fill('pikachu');
    await page.getByRole('option', { name: 'Pikachu', exact: true }).click();
    await expect(line.getByRole('button', { name: 'Raichu' })).toBeVisible();
    await expect(line.getByRole('button', { name: 'Bulbasaur' })).toHaveCount(0);
    await expect(line).toContainText('Thunder Stone');
});
