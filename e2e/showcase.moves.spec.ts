import { expect, test } from '@playwright/test';
import { getMovesGrid, mockShowcaseApi, openMockedShowcase, waitForMoveRows } from './common/showcase';

test('keeps the footer visible while move details and the total load', async ({ page }) => {
    await mockShowcaseApi(page);
    let releaseMoves = () => {};
    const movesReady = new Promise<void>((resolve) => { releaseMoves = resolve; });
    await page.route('https://pokeapi.co/api/v2/move/**', async (route) => {
        await movesReady;
        await route.fallback();
    });

    try {
        await page.goto('/showcase?pokemon=bulbasaur');
        await expect(page.getByRole('tabpanel', { name: 'Battle' })).toHaveAttribute('aria-busy', 'false');
        const footer = page.locator('.MuiDataGrid-footerContainer');
        await expect(footer.getByText('Loading...', { exact: true })).toBeVisible();
        await expect(footer.getByRole('button', { name: 'Go to previous page' })).toBeVisible();
        await expect(footer.getByRole('button', { name: 'Go to next page' })).toBeVisible();
        await expect(getMovesGrid(page).getByText('No rows')).toHaveCount(0);
    } finally {
        releaseMoves();
    }

    await waitForMoveRows(page);
    await expect(page.locator('.MuiTablePagination-displayedRows')).toContainText('of');
});

test('loads level-up move details by level before other learn methods', async ({ page }) => {
    await mockShowcaseApi(page);
    const requestOrder: string[] = [];
    let releaseLastLevelMove!: () => void;
    const lastLevelMoveReady = new Promise<void>(resolve => { releaseLastLevelMove = resolve; });
    await page.route('https://pokeapi.co/api/v2/move/**', async route => {
        const moveName = new URL(route.request().url()).pathname.split('/').filter(Boolean).at(-1)!;
        requestOrder.push(moveName);
        if (moveName === 'ingrain') await lastLevelMoveReady;
        await route.fallback();
    });

    try {
        await page.goto('/showcase?pokemon=bulbasaur');
        await expect.poll(() => requestOrder.includes('ingrain'), { timeout: 15_000 }).toBe(true);
        await expect.poll(() => requestOrder.length, { timeout: 15_000 }).toBe(17);
        expect(requestOrder).toEqual([
            'tackle', 'growl', 'vine-whip', 'poison-powder', 'sleep-powder', 'take-down',
            'razor-leaf', 'sweet-scent', 'growth', 'double-edge', 'worry-seed', 'synthesis',
            'seed-bomb', 'energy-ball', 'leech-seed', 'petal-dance', 'ingrain',
        ]);
    } finally {
        releaseLastLevelMove();
    }

    await expect.poll(() => requestOrder.length, { timeout: 15_000 }).toBe(22);
    expect(requestOrder.slice(17)).toEqual([
        'swords-dance', 'curse', 'grass-pledge', 'protect', 'substitute',
    ]);
});

test('moves table filters level, TM, egg, and tutor moves', async ({ page }) => {
    await openMockedShowcase(page);
    await waitForMoveRows(page);

    const grid = getMovesGrid(page);
    const level = page.getByRole('button', { name: 'Level', exact: true });
    const tm = page.getByRole('button', { name: 'TM', exact: true });
    const egg = page.getByRole('button', { name: 'Egg', exact: true });
    const tutor = page.getByRole('button', { name: 'Tutor', exact: true });

    await expect(level).toHaveAttribute('aria-pressed', 'true');
    await expect(grid.getByLabel('Open move info for Tackle')).toBeVisible();

    await tm.click();
    await expect(tm).toHaveAttribute('aria-pressed', 'true');
    const machineRows = grid.locator('.MuiDataGrid-row');
    await expect(machineRows.nth(0).getByLabel('Open move info for Substitute')).toBeVisible();
    await expect(machineRows.nth(1).getByLabel('Open move info for Protect')).toBeVisible();
    await expect(machineRows.nth(2).getByLabel('Open move info for Swords Dance')).toBeVisible();
    await expect(grid.getByText('HM03', { exact: true })).toBeVisible();
    await expect(grid.getByText('TM20', { exact: true })).toBeVisible();
    await expect(grid.getByText('TM100', { exact: true })).toBeVisible();

    await grid.getByRole('columnheader', { name: 'TM' }).click();
    await expect(machineRows.nth(0).getByLabel('Open move info for Swords Dance')).toBeVisible();
    await expect(machineRows.nth(1).getByLabel('Open move info for Protect')).toBeVisible();
    await expect(machineRows.nth(2).getByLabel('Open move info for Substitute')).toBeVisible();

    await egg.click();
    await expect(egg).toHaveAttribute('aria-pressed', 'true');
    await expect(grid.getByLabel('Open move info for Curse')).toBeVisible();

    await tutor.click();
    await expect(tutor).toHaveAttribute('aria-pressed', 'true');
    await expect(grid.getByLabel('Open move info for Grass Pledge')).toBeVisible();

    await level.click();
    await expect(level).toHaveAttribute('aria-pressed', 'true');
    await expect(grid.getByLabel('Open move info for Tackle')).toBeVisible();
});

test('moves table clears the selected filter and sort', async ({ page }) => {
    await openMockedShowcase(page);
    await waitForMoveRows(page);

    const grid = getMovesGrid(page);
    const tm = page.getByRole('button', { name: 'TM', exact: true });
    const clear = page.getByRole('button', { name: 'Refresh sorts and filters' });

    await tm.click();
    await expect(grid.getByLabel('Open move info for Swords Dance')).toBeVisible();
    const moveHeader = grid.getByRole('columnheader', { name: 'Move' });
    await moveHeader.click();
    await expect(moveHeader).toHaveAttribute('aria-sort', 'ascending');
    await clear.hover();
    await expect(page.getByRole('tooltip')).toHaveText('Refresh sorts and filters');

    await clear.click();

    await expect(tm).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Level', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(moveHeader).toHaveAttribute('aria-sort', 'none');
    await expect(grid.getByRole('columnheader', { name: 'Lv.' })).toHaveAttribute('aria-sort', 'ascending');
    await expect(clear).toBeDisabled();
    await expect(grid.getByLabel('Open move info for Tackle')).toBeVisible();
});

test('moves table paginates with footer and wheel controls', async ({ page }) => {
    await openMockedShowcase(page);
    await waitForMoveRows(page);

    const grid = getMovesGrid(page);
    const previousPage = page.getByRole('button', { name: 'Go to previous page' });
    const nextPage = page.getByRole('button', { name: 'Go to next page' });

    await expect(previousPage).toBeDisabled();
    await expect(nextPage).toBeEnabled();

    await nextPage.click();
    await expect(previousPage).toBeEnabled();

    await previousPage.click();
    await expect(previousPage).toBeDisabled();

    await grid.dispatchEvent('wheel', { deltaY: 100 });
    await expect(previousPage).toBeEnabled();

    await grid.dispatchEvent('wheel', { deltaY: -100 });
    await expect(previousPage).toBeDisabled();
});
