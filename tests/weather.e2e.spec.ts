import { test, expect } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

const WEATHER_EMAIL = process.env.WEATHER_EMAIL as string | undefined;
const WEATHER_PASSWORD = process.env.WEATHER_PASSWORD as string | undefined;

test.describe('Weather.com E2E', () => {
  test('Sign in, search Seattle, open first result, see TemperatureValue', async ({ page, context }) => {
    if (!WEATHER_EMAIL || !WEATHER_PASSWORD) {
      test.fail(true, 'WEATHER_EMAIL/WEATHER_PASSWORD env vars are required');
    }

    // 1) Open home page
    await page.goto('/');

    // 2) Sign In flow: accept consent if present, then open and complete login
    // Cookie/consent variants
    const consentSelectors = [
      'button:has-text("Accept All")',
      'button:has-text("Accept")',
      'button:has-text("AGREE")',
      'button[aria-label*="Accept" i]'
    ];
    for (const sel of consentSelectors) {
      const btn = page.locator(sel).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        break;
      }
    }

    const signInLocators = [
      '[data-testid="SignInButton"]',
      'a[href*="sign-in" i]',
      'a[href*="signin" i]',
      'a[href*="login" i]',
      'button:has-text("Sign In")',
      'button:has-text("Log In")',
      'a:has-text("Sign In")',
      'a:has-text("Log In")'
    ];
    let signInClicked = false;
    for (const sel of signInLocators) {
      const el = page.locator(sel).first();
      if (await el.isVisible().catch(() => false)) {
        await Promise.all([
          page.waitForLoadState('domcontentloaded').catch(() => {}),
          el.click({ timeout: 5000 }).catch(() => {}),
        ]);
        signInClicked = true;
        break;
      }
    }

    // Try direct navigate fallback if no visible trigger
    if (!signInClicked) {
      await page.goto('https://weather.com/account/sign-in', { waitUntil: 'domcontentloaded' }).catch(() => {});
    }

    // Locate login form on main page or inside an iframe/new origin
    const emailSelectors = '#username, input[type="email"][name="username"], input[name="username"], input[id*="email" i]';
    const passwordSelectors = '#password, input[type="password"][name="password"], input[name="password"], input[id*="password" i]';

    async function findLoginFrame() {
      // Check main frame first
      if (await page.locator(emailSelectors).first().isVisible().catch(() => false)) return page.mainFrame();
      // Then check child frames (e.g., SSO/profile weather)
      for (const frame of page.frames()) {
        if (await frame.locator(emailSelectors).first().isVisible().catch(() => false)) return frame;
      }
      return undefined;
    }

    const frame = await test.step('Wait for login form', async () => {
      const start = Date.now();
      let target;
      while (Date.now() - start < 20000) {
        target = await findLoginFrame();
        if (target) break;
        await page.waitForTimeout(500);
      }
      return target;
    });

    expect(frame, 'Login form did not appear').toBeTruthy();
    const emailField = frame!.locator(emailSelectors).first();
    const passwordField = frame!.locator(passwordSelectors).first();

    await emailField.fill(WEATHER_EMAIL!);
    await passwordField.fill(WEATHER_PASSWORD!);

    const submit = frame!.locator('button[type="submit"], button[name="action"], button:has-text("Sign In"), button:has-text("Log In")').first();
    await submit.click();

    // Wait for successful sign-in indicator or navigation back
    const signedInIndicator = page.locator('[data-testid="AccountIcon"], [data-testid="Avatar"], a:has-text("Sign Out"), a:has-text("Log Out")');
    await Promise.race([
      signedInIndicator.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {}),
      page.waitForURL(/weather\.com\/?$/i, { timeout: 30000 }).catch(() => {}),
      page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {})
    ]);

    // 3) Perform a search for "Seattle"
    // 3) Search for "Seattle"
    const searchInputCandidates = [
      '#LocationSearch_input',
      '[data-testid="SearchBox"] input',
      'input[placeholder*="Search" i]',
      'input[id*="search" i]'
    ];
    let searchInput;
    for (const sel of searchInputCandidates) {
      const el = page.locator(sel).first();
      if (await el.isVisible().catch(() => false)) { searchInput = el; break; }
    }
    if (!searchInput) {
      const searchOpenBtn = page.locator('[data-testid="SearchBox"] button, button[aria-label*="Search" i]').first();
      if (await searchOpenBtn.isVisible().catch(() => false)) await searchOpenBtn.click().catch(() => {});
      searchInput = page.locator('#LocationSearch_input, [data-testid="SearchBox"] input').first();
    }

    await searchInput!.waitFor({ state: 'visible', timeout: 15000 });
    await searchInput!.fill('Seattle');

    // 4) Select the first result from typeahead or search results
    const typeaheadFirst = page.locator('ul[role="listbox"] a, [id^="LocationSearch_listbox"] a').first();
    const todayLinkFirst = page.locator('a[href*="/weather/today/"]').first();

    if (await typeaheadFirst.isVisible().catch(() => false)) {
      await typeaheadFirst.click();
    } else if (await todayLinkFirst.isVisible().catch(() => false)) {
      await todayLinkFirst.click();
    } else {
      await searchInput!.press('Enter');
      const searchResultFirst = page.locator('a[href*="/weather/today/"]').first();
      await searchResultFirst.waitFor({ state: 'visible', timeout: 20000 });
      await searchResultFirst.click();
    }

    // 5) Validate TemperatureValue is present on the location page
    const temperature = page.locator('[data-testid="TemperatureValue"]');
    await expect(temperature.first()).toBeVisible({ timeout: 30000 });
  });
});


