import { selectNotificationCopy } from './select-notification-copy';
it('selects English explicitly and falls back to Arabic for missing/unknown locale', () => {
  const ar = { title: 'جاهز', body: 'جاهز' };
  const en = { title: 'Ready', body: 'Ready' };
  expect(selectNotificationCopy('en', ar, en)).toBe(en);
  for (const locale of ['ar', undefined, 'unknown'])
    expect(selectNotificationCopy(locale, ar, en)).toBe(ar);
});
