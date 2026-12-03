import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://api.thegreenwebfoundation.org/api/v3/greencheck/**', route =>
    route.fulfill({ json: { green: true } }),
  );
});

test('dismisses the sidebar only when clicking outside it or toggling the tab', async ({ page }) => {
  await page.goto('/');
  const sidebar = page.locator('.co2');
  const tab = sidebar.locator('summary');

  await tab.click();
  await expect(sidebar).toHaveAttribute('open', '');

  await sidebar.getByRole('heading', { name: 'Sustainability' }).click();
  await expect(sidebar).toHaveAttribute('open', '');

  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await expect(sidebar).not.toHaveAttribute('open');

  await tab.click();
  await expect(sidebar).toHaveAttribute('open', '');
  await tab.click();
  await expect(sidebar).not.toHaveAttribute('open');
});

for (const cached of [false, true]) {
  test(`shows emissions for a ${cached ? 'fully cached' : 'network'} load`, async ({ page }) => {
    await page.addInitScript(({ cached }) => {
      Object.defineProperty(performance, 'getEntriesByType', {
        value: (type: string) => type === 'navigation'
          ? [{ transferSize: cached ? 0 : 1_000_000, encodedBodySize: 1_000_000 }]
          : [],
      });
    }, { cached });

    await page.goto('/');
    await page.locator('.co2 summary').click();

    await expect(page.locator('#result')).toHaveText(
      cached ? '0.00 g CO₂ for this page load' : /\d+\.\d{2} g CO₂ for this page load/,
    );
    if (!cached) {
      await expect(page.locator('#result')).not.toContainText('0.00 g');
    }
    await expect(page.locator('#hosting')).toHaveText('Result: Green hosting');
  });
}

test('reports hidden timing data rather than claiming zero emissions', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(performance, 'getEntriesByType', {
      value: () => [{ transferSize: 0, encodedBodySize: 0 }],
    });
  });
  await page.goto('/');
  await page.locator('.co2 summary').click();

  await expect(page.locator('#result')).toHaveText('Emissions estimate unavailable');
  await expect(page.locator('#hosting')).toHaveText('Result: Green hosting');
});
