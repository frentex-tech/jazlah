import assert from 'node:assert/strict';
import { readRules, readTiers, RULES } from './types.ts';

const ok = { pointsPerRiyal: '1', storyPublishedPoints: '50', ratingPoints: '10', referralPoints: '0', charityContributionPoints: '20', halalasPerPoint: '10', expiryDays: '365', minimumRedeemPoints: '100', maxRedeemPercent: '30' };
assert.deepEqual(readRules(ok, RULES).value?.expiryDays, 365);
assert.deepEqual(readRules({ ...ok, expiryDays: '29', halalasPerPoint: '' }, RULES).errors, { expiryDays: 'range', halalasPerPoint: 'required' });
assert.deepEqual(readRules({ ...ok, maxRedeemPercent: '30.5' }, RULES).errors, { maxRedeemPercent: 'required' });
assert.deepEqual(readRules({ ...ok, pointsPerRiyal: '101' }, RULES).errors, { pointsPerRiyal: 'range' });
assert.deepEqual(readTiers({ goldTierPoints: '5000', platinumTierPoints: '15000' }).value, { goldTierPoints: 5000, platinumTierPoints: 15000 });
assert.deepEqual(readTiers({ goldTierPoints: '5000', platinumTierPoints: '5000' }).errors, { platinumTierPoints: 'aboveGold' });
assert.deepEqual(readTiers({ goldTierPoints: '0', platinumTierPoints: 'x' }).errors, { goldTierPoints: 'range', platinumTierPoints: 'required' });
console.log('loyalty: ok');
