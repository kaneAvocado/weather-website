## Weather.com E2E (Playwright)

### Requirements

- Node.js 18+
- PowerShell/Terminal

### Install

```bash
npm i
npx playwright install
```

### Environment variables

Create a `.env` file next to `package.json` and set:

```bash
WEATHER_EMAIL=your_email@example.com
WEATHER_PASSWORD=your_password
```

> Never commit real credentials.

### Run tests

```bash
npm run test:e2e
```

Headed mode:

```bash
npm run test:e2e:headed
```

UI mode:

```bash
npm run test:e2e:ui
```

### What the test does

1. Opens `https://weather.com/`
2. Signs in with email/password from `.env`
3. Searches for city "Seattle"
4. Clicks the first result
5. Verifies the element `[data-testid="TemperatureValue"]` is present

### Stability notes

- Selectors may vary by region/cookie consent banners. The test includes resilient fallbacks.
- If UI changes, update locators in `tests/weather.e2e.spec.ts`.
