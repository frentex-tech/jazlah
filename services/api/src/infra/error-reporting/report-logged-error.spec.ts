import { reportLoggedError } from './report-logged-error';

describe('reportLoggedError', () => {
  const error = new Error('boom');

  it('captures an Error logged at error level, as the first argument or its err field', () => {
    const capture = jest.fn();
    reportLoggedError([error, 'failed'], 50, capture);
    reportLoggedError(
      [{ err: error, req: {} }, 'request errored'],
      60,
      capture,
    );
    expect(capture).toHaveBeenCalledTimes(2);
    expect(capture).toHaveBeenNthCalledWith(1, error);
    expect(capture).toHaveBeenNthCalledWith(2, error);
  });

  it('ignores lines below error level and lines without an Error', () => {
    const capture = jest.fn();
    reportLoggedError([{ err: error }], 40, capture);
    reportLoggedError(['just a message'], 50, capture);
    reportLoggedError([{ err: 'not an error' }], 50, capture);
    reportLoggedError([null], 50, capture);
    expect(capture).not.toHaveBeenCalled();
  });
});
