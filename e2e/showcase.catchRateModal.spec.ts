import { expect, test } from '@playwright/test';
import { mockShowcaseApi, openMockedShowcase } from './common/showcase';

test('catch rate color changes from red through yellow to green in both themes', async ({ page }) => {
    await mockShowcaseApi(page, { bulbasaur: 3, ivysaur: 128, venusaur: 255 });
    await page.goto('/showcase?pokemon=bulbasaur&tab=description');
    const trigger = page.getByRole('button', { name: 'Open catch rate calculator' });
    const readColor = async () => trigger.evaluate(element => {
        const color = getComputedStyle(element).color;
        const values = color.match(/\d+/g);
        if (!values || values.length < 3) throw new Error(`Unexpected color: ${color}`);
        return values.slice(0, 3).map(Number);
    });
    const luminance = (rgb: number[]) => rgb.map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    for (const [name, display, channel, rate] of [
        ['Bulbasaur', '3 (0.4%)', 'red', 3], ['Ivysaur', '128 (16.7%)', 'yellow', 128],
        ['Venusaur', '255 (33.3%)', 'green', 255],
    ] as const) {
        await expect(trigger).toHaveText(display);
        for (const theme of ['light', 'dark']) {
            const [r, g, b] = await readColor();
            if (channel === 'red') expect(r).toBeGreaterThan(g * 2);
            if (channel === 'yellow') {
                expect(Math.abs(r - g)).toBeLessThan(5);
                expect(r).toBeGreaterThan(b * 2);
            }
            if (channel === 'green') expect(g).toBeGreaterThan(r * 2);
            const background = theme === 'light' ? [255, 255, 255] : [41, 41, 41];
            const [lighter, darker] = [luminance([r, g, b]), luminance(background)].sort((a, b) => b - a);
            expect((lighter + 0.05) / (darker + 0.05)).toBeGreaterThanOrEqual(4.5);
            const previousColor = await page.evaluate(({ hue, lightness }) => {
                const sample = document.createElement('span');
                sample.style.color = `hsl(${hue}, 85%, ${lightness}%)`;
                document.body.appendChild(sample);
                const color = getComputedStyle(sample).color;
                sample.remove();
                return color;
            }, { hue: Math.round(rate * 120 / 255), lightness: theme === 'light' ? 24 : 70 });
            if (theme === 'dark') await expect(trigger).toHaveCSS('color', previousColor);
            else {
                const previousChannels = previousColor.match(/\d+/g);
                if (!previousChannels) throw new Error(`Unexpected color: ${previousColor}`);
                expect(luminance([r, g, b])).toBeGreaterThan(luminance(previousChannels.slice(0, 3).map(Number)));
            }
            await expect(trigger.locator('.MuiTypography-body2')).toHaveCSS('color', `rgb(${r}, ${g}, ${b})`);
            await page.getByLabel(`${theme} theme`).click();
        }
        if (name !== 'Venusaur') await page.getByRole('button', { name: /Next Pokemon:/ }).click();
    }
    await trigger.click();
    await expect(page.getByRole('dialog', { name: 'Catch Rate: Venusaur' })).toBeVisible();
});

test('Catch Rate opens with the selected form data and plots remaining HP from full to nearly zero', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openMockedShowcase(page, { pokemon: 'voltorb-hisui', tab: 'description' });
    await page.getByText('Catch Rate', { exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const trigger = page.getByRole('button', { name: 'Open catch rate calculator' });
    await trigger.focus();
    await trigger.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Catch Rate: Hisuian Voltorb' });
    const titleSprite = dialog.getByRole('heading', { name: /Catch Rate: Hisuian Voltorb/ }).locator('img');
    await expect(titleSprite).toHaveAttribute('src', /\/voltorb-hisui-front-default\.png$/);
    await expect(titleSprite).toBeVisible();
    const chart = dialog.getByRole('img', { name: 'Estimated catch chance by remaining HP' });
    await expect(chart).toBeVisible();
    await expect(chart.locator('title')).toHaveCount(0);
    await expect(chart).not.toHaveAttribute('title');
    await expect(dialog.getByRole('spinbutton', { name: 'Base Speed' })).toHaveValue('45');
    await expect(dialog.getByRole('spinbutton', { name: 'Weight (kg)' })).toHaveValue('1029.9');
    await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await expect(dialog.getByRole('checkbox', { name: 'Poké Ball', exact: true })).toBeChecked();
    const ballOptions = dialog.locator('fieldset');
    await expect(ballOptions.locator('img')).toHaveCount(10);
    for (const checkbox of await ballOptions.getByRole('checkbox').all()) {
        const label = checkbox.locator('xpath=ancestor::label');
        const ballName = await label.innerText();
        const sprite = label.locator('img');
        await expect(sprite).toHaveAttribute('src',
            `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${ballName.trim().toLowerCase().replace('é', 'e').replaceAll(' ', '-')}.png`);
        await expect(sprite).toBeVisible();
    }
    await expect(dialog.locator('svg desc')).toHaveText('Poké Ball: 5.9% at full HP, 17.5% at 1% HP.');
    const yTicks = dialog.locator('.MuiChartsAxis-directionY .MuiChartsAxis-tickLabel');
    await expect(yTicks).toHaveText(['0%', '5%', '10%', '15%', '20%']);
    const ticks = dialog.locator('.MuiChartsAxis-directionX .MuiChartsAxis-tickLabel');
    const full = ticks.filter({ hasText: /^100%$/ });
    const nearZero = ticks.filter({ hasText: /^1%$/ });
    await expect(full).toBeVisible();
    await expect(nearZero).toBeVisible();
    expect((await full.boundingBox())!.x).toBeLessThan((await nearZero.boundingBox())!.x);
    await chart.hover({ position: { x: 150, y: 100 } });
    const tooltip = page.locator('.MuiChartsTooltip-table');
    await expect(tooltip.locator('caption')).toHaveText(/^\d+% HP$/);
    await expect(tooltip).toContainText('Poké Ball');
    await expect(tooltip.locator('.MuiChartsTooltip-valueCell')).toHaveText(/^\d+\.\d%$/);
    await dialog.getByRole('checkbox', { name: 'Master Ball' }).check();
    const masterLine = dialog.locator('path[data-series="Master Ball"]');
    await expect(masterLine).toHaveAttribute('d', /^M.+L/);
    const bounds = await masterLine.evaluate((path: SVGPathElement) => {
        const { width, height } = path.getBBox();
        return { width, height };
    });
    expect(bounds.width).toBeGreaterThan(0);
    expect(bounds.height).toBe(0);
    await expect(dialog.locator('svg desc')).toContainText('Master Ball: 100.0% at full HP, 100.0% at 1% HP.');
    await expect(yTicks).toHaveText(['0%', '25%', '50%', '75%', '100%']);
    await dialog.getByRole('checkbox', { name: 'Poké Ball', exact: true }).uncheck();
    await expect(dialog.locator('path[data-series="Poké Ball"]')).toHaveCount(0);
    await dialog.getByRole('checkbox', { name: 'Master Ball' }).uncheck();
    await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(chart).toBeVisible();
    await expect(full).toBeVisible();
    await expect(nearZero).toBeVisible();
    await expect(dialog.locator('path[data-series]')).toHaveCount(0);
    await expect(yTicks).toHaveText(['0%', '20%', '40%', '60%', '80%', '100%']);
    await dialog.getByRole('checkbox', { name: 'Poké Ball', exact: true }).check();
    await expect(dialog.locator('svg desc')).toHaveText('Poké Ball: 5.9% at full HP, 17.5% at 1% HP.');
    await expect(yTicks).toHaveText(['0%', '5%', '10%', '15%', '20%']);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
});

test('catch curves keep their ball colors as the selection changes', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    await page.getByRole('button', { name: 'Open catch rate calculator' }).click();
    const dialog = page.getByRole('dialog');
    const pokeBall = dialog.getByRole('checkbox', { name: 'Poké Ball', exact: true });
    await pokeBall.uncheck();
    for (const [ball, color] of [
        ['Ultra Ball', 'rgb(176, 145, 0)'], ['Great Ball', 'rgb(51, 122, 202)'], ['Poké Ball', 'rgb(222, 65, 65)'],
    ]) {
        const option = dialog.locator('label').filter({ hasText: ball });
        await option.getByRole('checkbox', { name: ball, exact: true }).check();
        await expect(dialog.locator(`path[data-series="${ball}"]`)).toHaveCSS('stroke', color);
        await expect(option.locator('.MuiCheckbox-root')).toHaveCSS('color', color);
    }
    await expect(dialog.locator('path[data-series="Ultra Ball"]')).toHaveCSS('stroke', 'rgb(176, 145, 0)');
});

test('identical catch curves take turns painting the shared line', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    await page.getByRole('button', { name: 'Open catch rate calculator' }).click();
    const dialog = page.getByRole('dialog');
    const paintedDashes = (count: number) => dialog.locator('path[data-series]').evaluateAll(
        (paths: SVGPathElement[], samples) => Array.from({ length: samples }, (_, i) => {
            const point = paths[0].getPointAtLength(4 + i * 8);
            return paths.filter(path => path.isPointInStroke(point)).map(path => path.dataset.series);
        }), count,
    );
    const timer = dialog.getByRole('checkbox', { name: 'Timer Ball' });
    await timer.check();
    await expect.poll(() => paintedDashes(4)).toEqual([['Poké Ball'], ['Timer Ball'], ['Poké Ball'], ['Timer Ball']]);
    await dialog.getByRole('checkbox', { name: 'Fast Ball' }).check();
    await expect.poll(() => paintedDashes(6)).toEqual([
        ['Poké Ball'], ['Timer Ball'], ['Fast Ball'], ['Poké Ball'], ['Timer Ball'], ['Fast Ball'],
    ]);
    await dialog.getByRole('spinbutton', { name: 'Base Speed' }).fill('100');
    await expect(dialog.locator('path[data-series="Fast Ball"]')).toHaveCSS('stroke-dasharray', 'none');
    await expect.poll(() => paintedDashes(2)).toEqual([['Poké Ball'], ['Timer Ball']]);
    await timer.uncheck();
    await expect(dialog.locator('path[data-series="Poké Ball"]')).toHaveCSS('stroke-dasharray', 'none');
});

test('catch curves respond to turn, status and ball-specific stats', async ({ page }) => {
    await openMockedShowcase(page, { pokemon: 'bulbasaur', tab: 'description' });
    await page.getByRole('button', { name: 'Open catch rate calculator' }).click();
    const dialog = page.getByRole('dialog');
    const summary = dialog.locator('svg desc');
    for (const ball of ['Quick Ball', 'Timer Ball', 'Fast Ball', 'Heavy Ball', 'Nest Ball'])
        await dialog.getByRole('checkbox', { name: ball }).check();
    await expect(summary).toContainText('Quick Ball: 29.4% at full HP');
    await expect(summary).toContainText('Timer Ball: 5.9% at full HP');
    await dialog.getByRole('spinbutton', { name: 'Battle turn' }).fill('11');
    await expect(summary).toContainText('Quick Ball: 5.9% at full HP');
    await expect(summary).toContainText('Timer Ball: 23.5% at full HP');
    await dialog.getByRole('spinbutton', { name: 'Wild Pokémon level' }).fill('1');
    await expect(summary).toContainText('Nest Ball: 23.5% at full HP');
    await dialog.getByRole('spinbutton', { name: 'Base Speed' }).fill('100');
    await expect(summary).toContainText('Fast Ball: 23.5% at full HP');
    await dialog.getByRole('spinbutton', { name: 'Weight (kg)' }).fill('200');
    await expect(summary).toContainText('Heavy Ball: 8.5% at full HP');
    const statusSelect = dialog.getByRole('combobox', { name: 'Status' });
    await statusSelect.click();
    for (const [name, label] of [
        ['Burned', 'BRN'], ['Paralyzed', 'PAR'], ['Frozen', 'FRZ'], ['Poisoned', 'PSN'], ['Asleep', 'SLP'],
    ])
        await expect(page.getByRole('option', { name, exact: true })).toContainText(label);
    await page.getByRole('option', { name: 'Asleep', exact: true }).click();
    await expect(statusSelect).toContainText('SLP');
    await expect(summary).toContainText('Poké Ball: 14.7% at full HP, 43.8% at 1% HP.');
    await expect(summary).toContainText('Timer Ball: 58.8% at full HP, 100.0% at 1% HP.');
    await dialog.getByRole('spinbutton', { name: 'Battle turn' }).fill('0');
    await expect(dialog.getByRole('status')).toContainText('Enter a valid battle turn');
    await dialog.getByRole('spinbutton', { name: 'Battle turn' }).fill('2');
    await expect(summary).toContainText('Timer Ball: 19.1% at full HP');
    await dialog.getByRole('button', { name: 'Close catch rate' }).click();
    await page.getByRole('button', { name: 'Next Pokemon: Ivysaur' }).click();
    await page.getByRole('button', { name: 'Open catch rate calculator' }).click();
    await expect(summary).toHaveText('Poké Ball: 0.0% at full HP, 0.0% at 1% HP.');
    await expect(dialog.getByRole('heading', { name: /Catch Rate: Ivysaur/ }).locator('img')).toHaveCount(0);
    await expect(dialog.getByRole('spinbutton', { name: 'Weight (kg)' })).toHaveValue('7');
    const yTicks = dialog.locator('.MuiChartsAxis-directionY .MuiChartsAxis-tickLabel');
    await dialog.getByRole('checkbox', { name: 'Heavy Ball' }).check();
    await expect(summary).toContainText('Heavy Ball: 0.1% at full HP, 0.4% at 1% HP.');
    await expect(yTicks).toHaveText(['0%', '0.1%', '0.2%', '0.3%', '0.4%']);
    await dialog.getByRole('combobox', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'Asleep', exact: true }).click();
    await expect(summary).toContainText('Heavy Ball: 0.3% at full HP, 1.0% at 1% HP.');
    await expect(yTicks).toHaveText(['0%', '0.25%', '0.5%', '0.75%', '1%']);
});
