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
