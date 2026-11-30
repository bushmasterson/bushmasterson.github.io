import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  '/',
  '/about/',
  '/projects/',
  '/rules/',
  '/social/',
  '/uses/',
  '/snake/',
  '/terminal/',
  '/404.html',
];

for (const route of routes) {
  test(`${route} loads without browser errors or accessibility violations`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('h1').first()).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
    expect(response?.status()).toBe(200);
  });
}

test('dark theme passes the contrast accessibility scan', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));

  for (const route of ['/', '/projects/', '/social/', '/snake/']) {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, route).toEqual([]);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('essential content and navigation remain available', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('#boot')).toBeHidden();
    await expect(page.locator('.page-nav a[href="/about/"]')).toBeVisible();
    await expect(page.locator('noscript').first()).toBeAttached();
  });
});

test('main layouts fit narrow, tablet, and widescreen viewports', async ({
  page,
}) => {
  const viewports = [
    { width: 320, height: 740 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
    { width: 1920, height: 1080 },
  ];

  for (const route of ['/', '/about/', '/projects/', '/snake/', '/terminal/']) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const dimensions = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));

      expect(
        dimensions.document,
        `${route} at ${viewport.width}px`,
      ).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
});

test('site navigation stays keyboard accessible and shortcuts do not hijack controls', async ({
  page,
  browserName,
}) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const themeToggle = page.locator('#theme-toggle');
  await themeToggle.focus();
  const initialTheme = await page.locator('html').getAttribute('data-theme');
  await page.keyboard.press('t');
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    initialTheme ?? '',
  );

  await page.locator('body').click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('t');
  await expect(page.locator('html')).not.toHaveAttribute(
    'data-theme',
    initialTheme ?? '',
  );

  await page.goto('/terminal/', { waitUntil: 'domcontentloaded' });
  const terminalInput = page.locator('.term-input');
  await terminalInput.focus();
  await terminalInput.evaluate((element) => {
    element.addEventListener(
      'keydown',
      (event) => {
        document.documentElement.dataset['tabAllowed'] = String(
          !event.defaultPrevented,
        );
      },
      { once: true },
    );
  });
  await page.keyboard.press('Tab');
  await expect(page.locator('html')).toHaveAttribute(
    'data-tab-allowed',
    'true',
  );
  if (browserName !== 'webkit') {
    await expect(page.locator('.page-nav a').first()).toBeFocused();
  }
});

test('project filters update the visible list and address bar', async ({
  page,
}) => {
  await page.goto('/projects/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'python' }).click();

  await expect(page.locator('#bush-math')).toBeVisible();
  await expect(page.locator('#bushnews')).toBeHidden();
  await expect(page).toHaveURL(/filter=python/);
  await expect(page.locator('.projects-count-num')).toHaveText('1');
});

test('game-over dialog traps focus and Escape returns focus to the game', async ({
  page,
}) => {
  await page.goto('/snake/', { waitUntil: 'domcontentloaded' });
  const dialog = page.locator('#snake-gameover');
  const restart = page.locator('#snake-gameover-restart');
  const canvas = page.locator('#snake-canvas');

  await dialog.evaluate((element) => {
    element.removeAttribute('hidden');
    element.classList.add('is-visible');
  });
  await restart.focus();
  await page.keyboard.press('Tab');
  await expect(restart).toBeFocused();
  await page.keyboard.press('Escape');

  await expect(dialog).not.toHaveClass(/is-visible/);
  await expect(canvas).toBeFocused();
});

test('reduced-motion and forced-colors preferences are respected', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Forced-color emulation is Chromium-only.',
  );

  await page.emulateMedia({
    reducedMotion: 'reduce',
    forcedColors: 'active',
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#particles-canvas')).toBeHidden();
  const focusOutline = await page
    .locator('#theme-toggle')
    .evaluate((element) => {
      element.focus();
      return getComputedStyle(element).outlineStyle;
    });
  expect(focusOutline).not.toBe('none');
});
