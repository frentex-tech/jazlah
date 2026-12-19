import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { expect, signInAs, test } from './stub';

// Loyalty (#174) and the Sahm Al-Khair rules on the real build: GET /v1/admin/loyalty/summary, GET/PUT
// /v1/admin/loyalty/settings and GET/PUT /v1/admin/charity/settings.

const rules: Schemas['LoyaltySettingsResponseDto'] = { pointsPerRiyal: 1, storyPublishedPoints: 50, ratingPoints: 10, referralPoints: 20, charityContributionPoints: 20, halalasPerPoint: 10, expiryDays: 365, minimumRedeemPoints: 100, maxRedeemPercent: 30 };
const charity: Schemas['CharitySettingsResponseDto'] = { autoOpenNext: true, nextAnimal: 'camel', nextTotalShares: 7, nextPriceHalalasPerShare: 85000, maxSharesPerContribution: 7 };

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { loyalty: true, charity: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/loyalty/tiers', 200, { goldTierPoints: 5000, platinumTierPoints: 15000 });
});

test('the summary fills the figures, and a save sends UpdateLoyaltySettingsDto with the point value in halalas', async ({ page, api }) => {
  api.on('get', '/v1/admin/loyalty/summary', 200, { issuedPoints: 400000, redeemedPoints: 42150, expiredPoints: 1000, outstandingPoints: 184300, outstandingValueHalalas: 1843000, membersCount: 1284 });
  api.on('get', '/v1/admin/loyalty/settings', 200, rules);
  api.on('put', '/v1/admin/loyalty/settings', 200, ({ body }) => body as Schemas['LoyaltySettingsResponseDto']);
  await page.goto('/admin/loyalty');
  await expect(page.getByRole('region', { name: 'عملاء نشطون بالنقاط' })).toContainText('1,284');
  await page.getByLabel('قيمة النقطة عند الاستبدال').fill('0.25');
  await page.getByLabel('نقاط الإحالة').fill('0');
  await page.getByLabel('نقاط سهم الخير').fill('30');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').getByText('حُفظت قواعد الكسب').last()).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/loyalty/settings').at(-1)?.body).toEqual({ ...rules, halalasPerPoint: 25, referralPoints: 0, charityContributionPoints: 30 });
});

test('VALIDATION_FAILED lands on its field', async ({ page, api }) => {
  api.on('get', '/v1/admin/loyalty/summary', 200, { issuedPoints: 0, redeemedPoints: 0, expiredPoints: 0, outstandingPoints: 0, outstandingValueHalalas: 0, membersCount: 0 });
  api.on('get', '/v1/admin/loyalty/settings', 200, rules);
  api.on('put', '/v1/admin/loyalty/settings', 400, { code: 'VALIDATION_FAILED', message: 'VALIDATION_FAILED', requestId: 'stub', details: [{ field: 'expiryDays', constraints: ['min'] }] });
  await page.goto('/admin/loyalty');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByText('من 30 إلى 3,650')).toBeVisible();
});

test('the Sahm Al-Khair tab sends UpdateCharitySettingsDto', async ({ page, api }) => {
  api.on('get', '/v1/admin/charity/settings', 200, charity);
  api.on('put', '/v1/admin/charity/settings', 200, ({ body }) => body as Schemas['CharitySettingsResponseDto']);
  await page.goto('/admin/settings/charity');
  await page.getByLabel('سعر السهم في الدفعة التالية (ر.س)').fill('900');
  await page.getByRole('switch', { name: 'فتح الدفعة التالية تلقائيًا عند اكتمال الحالية' }).click();
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').getByText('حُفظت قواعد سهم الخير').last()).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/charity/settings').at(-1)?.body).toEqual({ ...charity, autoOpenNext: false, nextPriceHalalasPerShare: 90000 });
});

test('the membership tiers read and save UpdateLoyaltyTiersDto, and aboveGold lands on platinum', async ({ page, api }) => {
  api.on('get', '/v1/admin/loyalty/summary', 200, { issuedPoints: 0, redeemedPoints: 0, expiredPoints: 0, outstandingPoints: 0, outstandingValueHalalas: 0, membersCount: 0 });
  api.on('get', '/v1/admin/loyalty/settings', 200, rules);
  api.on('get', '/v1/admin/loyalty/tiers', 200, { goldTierPoints: 5000, platinumTierPoints: 15000 });
  api.on('put', '/v1/admin/loyalty/tiers', 200, ({ body }) => body as Schemas['LoyaltyTiersResponseDto']);
  await page.goto('/admin/loyalty');
  const tiers = page.getByRole('form', { name: 'مستويات العضوية' });
  await tiers.getByLabel('نقاط المستوى الذهبي').fill('6000');
  await tiers.getByRole('button', { name: 'حفظ المستويات' }).click();
  await expect(page.getByRole('status').getByText('حُفظت مستويات العضوية').last()).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/loyalty/tiers').at(-1)?.body).toEqual({ goldTierPoints: 6000, platinumTierPoints: 15000 });

  api.on('put', '/v1/admin/loyalty/tiers', 400, { code: 'VALIDATION_FAILED', message: 'VALIDATION_FAILED', requestId: 'stub', details: [{ field: 'platinumTierPoints', constraints: ['aboveGold'] }] });
  await tiers.getByRole('button', { name: 'حفظ المستويات' }).click();
  await expect(tiers.getByText('يجب أن تكون أعلى من نقاط المستوى الذهبي')).toBeVisible();
});
