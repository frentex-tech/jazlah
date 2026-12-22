import { ErrorCode } from '@common/errors/error-code.enum';
import {
  assertComplaintWindowOpen,
  isComplaintWindowOpen,
} from './assert-complaint-window-open';

const DELIVERED = new Date('2026-12-18T10:00:00Z');
const HOUR_MS = 3_600_000;
const history = [
  { to: 'new', at: new Date('2026-12-17T10:00:00Z') },
  { to: 'delivered', at: DELIVERED },
];
const at = (ms: number) => new Date(DELIVERED.getTime() + ms);

/** The code `work` throws, or `passed`. */
function codeOf(work: () => void): unknown {
  try {
    work();
    return 'passed';
  } catch (error: unknown) {
    return (error as { code?: unknown }).code;
  }
}

describe('assertComplaintWindowOpen', () => {
  it('lets a complaint through up to the last millisecond of the window', () => {
    expect(
      codeOf(() => assertComplaintWindowOpen(history, 48, at(48 * HOUR_MS))),
    ).toBe('passed');
  });

  it('is COMPLAINT_WINDOW_CLOSED one millisecond after it', () => {
    expect(
      codeOf(() =>
        assertComplaintWindowOpen(history, 48, at(48 * HOUR_MS + 1)),
      ),
    ).toBe(ErrorCode.COMPLAINT_WINDOW_CLOSED);
  });

  it('is COMPLAINT_WINDOW_CLOSED before the order was received', () => {
    expect(
      codeOf(() => assertComplaintWindowOpen(history.slice(0, 1), 48, at(0))),
    ).toBe(ErrorCode.COMPLAINT_WINDOW_CLOSED);
  });

  it('counts from collection for a pickup order', () => {
    expect(
      codeOf(() =>
        assertComplaintWindowOpen(
          [{ to: 'collected', at: DELIVERED }],
          1,
          at(1),
        ),
      ),
    ).toBe('passed');
  });
});

describe('isComplaintWindowOpen', () => {
  it('is open inside the window', () => {
    expect(isComplaintWindowOpen(history, 48, at(HOUR_MS))).toBe(true);
  });

  it('is open at its last millisecond, exactly windowHours after delivery', () => {
    expect(isComplaintWindowOpen(history, 48, at(48 * HOUR_MS))).toBe(true);
  });

  it('is closed one millisecond after it', () => {
    expect(isComplaintWindowOpen(history, 48, at(48 * HOUR_MS + 1))).toBe(
      false,
    );
  });

  it('is closed before the order was received', () => {
    expect(isComplaintWindowOpen(history.slice(0, 1), 48, at(0))).toBe(false);
  });

  it('counts from the last delivery or collection', () => {
    const redelivered = [...history, { to: 'delivered', at: at(10 * HOUR_MS) }];

    expect(isComplaintWindowOpen(redelivered, 48, at(50 * HOUR_MS))).toBe(true);
  });
});
