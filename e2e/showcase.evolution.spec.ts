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
    const waterCondition = await centerX(line.getByText('Use Water Stone', { exact: true }).locator('xpath=..'));
    const thunderCondition = await centerX(line.getByText('Use Thunder Stone', { exact: true }).locator('xpath=..'));
    expect(firstEevee).toBeCloseTo(secondEevee, 0);
    expect(vaporeon).toBeCloseTo(jolteon, 0);
    expect(waterCondition).toBeCloseTo(thunderCondition, 0);
});

test('displays alternative evolution methods as separate parent-to-child rows', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'vaporeon' });
    const resource = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${name}/` });
    const levelAt = (name: string) => ({
        trigger: resource('level-up'),
        location: resource(name),
        near_special_rock: true,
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
                            { trigger: resource('level-up'), min_level: 20 },
                            { trigger: resource('use-item'), item: resource('leaf-stone') },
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
    const alternative = line.getByText('At Pinwheel Forest', { exact: true }).locator('xpath=../..');
    await expect(alternative.getByRole('button', { name: 'Eevee' })).toBeVisible();
    await expect(alternative.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
    await expect(alternative.getByRole('button', { name: 'Ivysaur' })).toHaveCount(0);
    await expect(alternative).toContainText('Near a special rock');
    const itemAlternative = line.getByText('Use Leaf Stone', { exact: true }).locator('xpath=../..');
    await expect(itemAlternative.getByRole('button', { name: 'Vaporeon (current Pokémon)' })).toBeVisible();
    await expect(itemAlternative.getByRole('button', { name: 'Ivysaur' })).toBeVisible();
    await expect(itemAlternative.getByRole('button', { name: 'Eevee' })).toHaveCount(0);
    await expect(line.getByText('At Pinwheel Forest', { exact: true })).toHaveCount(1);
    await expect(line.getByText('At Eterna Forest', { exact: true })).toHaveCount(2);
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
    await expect(line).toContainText('This Pokémon does not evolve.');
    await expect(line.getByRole('button', { name: 'Charmander (current Pokémon)' })).toBeVisible();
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
