import { RepositoryOrderOccasionWindows } from './repository-order-occasion-windows';

it('answers the request’s window, null when there is no such request', async () => {
  const window = { start: '12:00', end: '14:00' };
  const windows = new RepositoryOrderOccasionWindows({
    findForAdmin: (id: string) =>
      Promise.resolve(
        // a unit test's partial double: only `window` is read
        id === 'request-1' ? ({ window } as never) : null,
      ),
  });
  expect(await windows.windowOf('request-1')).toEqual(window);
  expect(await windows.windowOf('request-2')).toBeNull();
});
