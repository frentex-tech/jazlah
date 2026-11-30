import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Chooses an option of the DS Select (components/ui/select.tsx): by value, or `{ label }`. Opens the list again until
 * the option is there, so it also waits for options that load (categories, vendors) and for a tap before hydration.
 */
export async function pick(field: Locator, choice: string | { label: string }, timeout = 15_000) {
  const page = field.page();
  const list = page.getByRole('listbox');
  const option = typeof choice === 'string' ? list.locator(`[role=option][data-value="${choice}"]`) : list.getByRole('option', { name: choice.label, exact: true });
  await expect(async () => {
    if (!(await list.isVisible())) await field.click({ timeout: 2_000 });
    try {
      await option.click({ timeout: 1_500 });
    } catch (e) {
      await page.keyboard.press('Escape');
      throw e;
    }
  }).toPass({ timeout });
  await expect(list).toBeHidden();
}

/** Picks 'YYYY-MM-DD' on the DS DatePicker (components/ui/date-picker.tsx), paging months towards it. */
export async function pickDate(field: Locator, date: string) {
  const page = field.page();
  const grid = page.getByRole('grid');
  await expect(async () => {
    await field.click({ timeout: 2_000 });
    await expect(grid).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  for (let i = 0; i < 36 && !(await grid.locator(`[data-date="${date}"]`).count()); i++) {
    const first = (await grid.locator('[data-date]').first().getAttribute('data-date'))!;
    await page.getByRole('button', { name: date < first ? /الشهر السابق|Previous month/ : /الشهر التالي|Next month/ }).click();
  }
  await grid.locator(`[data-date="${date}"]`).click();
  await expect(grid).toBeHidden();
}

/** The coupon form's date-time fields: 'YYYY-MM-DDTHH:mm'. */
export async function fillDateTime(scope: Page | Locator, label: string, value: string) {
  const [date, time] = value.split('T') as [string, string];
  await pickDate(scope.getByLabel(label, { exact: true }), date);
  await scope.getByLabel(`الوقت: ${label}`).fill(time);
}
