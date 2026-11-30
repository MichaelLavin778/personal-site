import { expect, test } from '@playwright/test';
import { verifyFooter, verifyHeader } from './common/helpers';
import { mockShowcaseApi } from './common/showcase';

test('home page renders core content and navigation', async ({ page }) => {
    await page.goto('/');

    // Title
    await expect(page).toHaveTitle(/Michael Lavin/i);

    // Core content
    await expect(page.getByText('Michael Lavin')).toBeVisible();
    await expect(page.getByText('FULL-STACK DEVELOPER')).toBeVisible();
    await expect(page.getByAltText('Michael Lavin')).toBeVisible();
    const LinkedInButton = page.getByLabel('LinkedIn');
    await expect(LinkedInButton).toBeVisible();
    await expect(LinkedInButton).toHaveAttribute('href', 'https://www.linkedin.com/in/michael-lavin-2373b7198');
    const GitHubButton = page.getByLabel('GitHub');
    await expect(GitHubButton).toBeVisible();
    await expect(GitHubButton).toHaveAttribute('href', 'https://github.com/MichaelLavin778');

    // Header navigation links
    await verifyHeader(page);

    // Footer content
    await verifyFooter(page);
});

test('Showcase hover and keyboard navigation expose the available links without changing the main link', async ({ page }) => {
    await mockShowcaseApi(page);
    await page.goto('/');
    const showcase = page.locator('header').getByRole('link', { name: 'Showcase', exact: true });
    const menu = page.getByRole('navigation', { name: 'Showcase sections' });
    await showcase.hover();
    await expect(menu).toBeVisible();
    await expect(menu.getByText('Pokémon site')).toBeVisible();
    await expect(menu.getByText('RuneLite plugins')).toBeVisible();
    const divider = menu.locator('.MuiDivider-root');
    await expect(divider).toBeVisible();
    const movesBounds = await menu.getByRole('link', { name: 'Moves' }).boundingBox();
    const dividerBounds = await divider.boundingBox();
    const pluginsBounds = await menu.getByText('RuneLite plugins').boundingBox();
    expect(movesBounds!.height).toBeLessThanOrEqual(40);
    expect(dividerBounds!.y).toBeGreaterThanOrEqual(movesBounds!.y + movesBounds!.height);
    expect(pluginsBounds!.y).toBeGreaterThanOrEqual(dividerBounds!.y + dividerBounds!.height);
    await expect(menu.getByRole('link', { name: 'Pokémon' })).toHaveAttribute('href', '/showcase');
    for (const name of ['Pokémon', 'Extended Ignore List']) {
        const icon = menu.getByRole('link', { name, exact: true }).locator('img');
        await expect(icon).toBeVisible();
        await expect(icon).toHaveAttribute('alt', '');
        await expect.poll(() => icon.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    }
    await expect(menu.getByRole('link', { name: 'UnPolledScape' }).locator('svg[aria-hidden="true"]')).toBeVisible();
    for (const name of ['Abilities', 'Items', 'Moves']) {
        const entry = menu.getByRole('link', { name, exact: true });
        await expect(entry).toHaveAttribute('href', `/showcase/${name.toLowerCase()}`);
        await expect(entry.locator('svg[aria-hidden="true"]')).toBeVisible();
    }
    for (const [name, url] of [
        ['Extended Ignore List', 'https://github.com/MichaelLavin778/ExtendedIgnoreList'],
        ['UnPolledScape', 'https://github.com/MichaelLavin778/UnPolledScape'],
    ]) {
        const link = menu.getByRole('link', { name });
        await expect(link).toHaveAttribute('href', url);
        await expect(link).toHaveAttribute('target', '_blank');
    }
    await menu.getByRole('link', { name: 'Pokémon' }).hover();
    await expect(menu).toBeVisible();
    await page.locator('header').getByRole('link', { name: 'Home', exact: true }).hover();
    await expect(menu).toBeHidden();
    await showcase.focus();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(menu.getByRole('link', { name: 'Pokémon' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(showcase).toBeFocused();
    await page.route('https://github.com/MichaelLavin778/ExtendedIgnoreList',
        route => route.fulfill({ status: 200, body: 'Plugin repository' }));
    await showcase.blur();
    await showcase.hover();
    const popupPromise = page.waitForEvent('popup');
    await menu.getByRole('link', { name: 'Extended Ignore List' }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL('https://github.com/MichaelLavin778/ExtendedIgnoreList');
    await popup.close();
    await showcase.hover();
    await menu.getByRole('link', { name: 'Pokémon' }).click();
    await expect(page).toHaveURL('/showcase');
    await page.goto('/');
    await showcase.click();
    await expect(page).toHaveURL('/showcase');
    for (const path of ['/showcase', '/showcase/']) {
        await page.goto(`${path}?pokemon=ivysaur&tab=description`);
        await expect(page).toHaveURL(/\/showcase\/?\?pokemon=ivysaur&tab=description$/);
        const currentUrl = page.url();
        await showcase.hover();
        await menu.getByRole('link', { name: 'Pokémon' }).click();
        await expect(page).toHaveURL(currentUrl);
        await showcase.click();
        await expect(page).toHaveURL(currentUrl);
    }
});
