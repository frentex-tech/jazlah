import { hoursText } from './hours-text';

it.each([
  [1, 'ساعة', '1 hour'],
  [2, 'ساعتين', '2 hours'],
  [3, '3 ساعات', '3 hours'],
  [10, '10 ساعات', '10 hours'],
  [11, '11 ساعة', '11 hours'],
  [48, '48 ساعة', '48 hours'],
])('%i hours read «%s» / "%s"', (hours, ar, en) => {
  expect(hoursText(hours, 'ar')).toBe(ar);
  expect(hoursText(hours, 'en')).toBe(en);
});
