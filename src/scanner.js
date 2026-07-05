import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

// Tags that make up a WCAG 2.2 Level AA audit. axe-core rolls the lower
// levels/versions forward, so AA at 2.2 means "everything up to and
// including 2.2 AA".
const WCAG_22_AA_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
];

/**
 * Load a URL in headless Chromium and run a full WCAG 2.2 AA axe-core scan.
 *
 * @param {string} url - Absolute URL of the page to scan.
 * @param {object} [options]
 * @param {number} [options.timeout=30000] - Navigation timeout in ms.
 * @returns {Promise<import('axe-core').AxeResults>} Raw axe results.
 */
export async function scanUrl(url, { timeout = 30000 } = {}) {
  // Allow pointing at a system/pre-installed Chromium (e.g. in CI or a
  // sandbox) instead of Playwright's managed download.
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || undefined;

  // Honour standard proxy environment variables so the scanner works behind
  // corporate/CI egress proxies.
  const proxyServer = process.env.HTTPS_PROXY || process.env.https_proxy;
  const proxy = proxyServer
    ? { server: proxyServer, bypass: 'localhost, 127.0.0.1, ::1' }
    : undefined;

  const browser = await chromium.launch({ headless: true, executablePath, proxy });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(url, { waitUntil: 'load', timeout });
    // Give client-rendered content a moment to settle before auditing.
    await page.waitForLoadState('networkidle', { timeout }).catch(() => {});

    const results = await new AxeBuilder({ page })
      .withTags(WCAG_22_AA_TAGS)
      .analyze();

    return results;
  } finally {
    await browser.close();
  }
}
