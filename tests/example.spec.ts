import { test, expect } from '@playwright/test';

test('JobTrail login page is visible', async ({ page }) => {
  await page.goto('http://localhost:4200/login');

  await expect(page).toHaveURL(/login/);

  await expect(
    page.getByRole('textbox', { name: /email/i })
  ).toBeVisible();
});