import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { allowedReportActions } from './allowed-report-actions';
import { assertReportAction } from './assert-report-action';
import { nextReportStatus } from './next-report-status';
import { REPORT_ACTIONS } from './report-actions.constants';
import { REPORT_STATUSES } from './report-statuses.constants';
import type { ReportAction } from './report-action.type';
import type { ReportActionContext } from './report-action-context.type';
import type { ReportStatus } from './report-status.type';

const context = (
  status: ReportStatus,
  over: Partial<ReportActionContext> = {},
): ReportActionContext => ({
  status,
  hasWarned: false,
  reportedUserBanned: false,
  contextRemovable: true,
  ...over,
});

describe('nextReportStatus', () => {
  // Contract §3.2: every (status, action) pair, null where the action doesn't start.
  const table: Record<
    ReportStatus,
    Record<ReportAction, ReportStatus | null>
  > = {
    open: {
      remove_content: 'in_review',
      warn: 'in_review',
      ban: 'actioned',
      close: null,
      dismiss: 'dismissed',
    },
    in_review: {
      remove_content: 'in_review',
      warn: 'in_review',
      ban: 'actioned',
      close: 'actioned',
      dismiss: null,
    },
    actioned: {
      remove_content: null,
      warn: null,
      ban: null,
      close: null,
      dismiss: null,
    },
    dismissed: {
      remove_content: null,
      warn: null,
      ban: null,
      close: null,
      dismiss: null,
    },
  };

  const cases = REPORT_STATUSES.flatMap((status) =>
    REPORT_ACTIONS.map(
      (action): [ReportStatus, ReportAction, ReportStatus | null] => [
        status,
        action,
        table[status][action],
      ],
    ),
  );

  it.each(cases)('%s + %s → %s', (status, action, to) => {
    expect(nextReportStatus(status, action)).toBe(to);
  });
});

describe('allowedReportActions', () => {
  it.each<[string, ReportActionContext, ReportAction[]]>([
    [
      'open: everything but close',
      context('open'),
      ['remove_content', 'warn', 'ban', 'dismiss'],
    ],
    [
      'in_review: everything but dismiss',
      context('in_review'),
      ['remove_content', 'warn', 'ban', 'close'],
    ],
    [
      'warn only once',
      context('in_review', { hasWarned: true }),
      ['remove_content', 'ban', 'close'],
    ],
    [
      'no ban while banned',
      context('open', { reportedUserBanned: true }),
      ['remove_content', 'warn', 'dismiss'],
    ],
    [
      'no removal once the post is gone',
      context('in_review', { contextRemovable: false }),
      ['warn', 'ban', 'close'],
    ],
    [
      'the way out stays when nothing else does',
      context('in_review', {
        hasWarned: true,
        reportedUserBanned: true,
        contextRemovable: false,
      }),
      ['close'],
    ],
    [
      'open with nothing else keeps dismiss',
      context('open', {
        hasWarned: true,
        reportedUserBanned: true,
        contextRemovable: false,
      }),
      ['dismiss'],
    ],
    ['actioned is final', context('actioned'), []],
    ['dismissed is final', context('dismissed'), []],
  ])('%s', (_, given, allowed) => {
    expect(allowedReportActions(given)).toEqual(allowed);
  });
});

describe('assertReportAction', () => {
  it('answers the next status of an allowed action', () => {
    expect(assertReportAction(context('open'), 'warn')).toBe('in_review');
    expect(assertReportAction(context('in_review'), 'close')).toBe('actioned');
  });

  it.each<[ReportActionContext, ReportAction]>([
    [context('open'), 'close'],
    [context('in_review'), 'dismiss'],
    [context('in_review', { hasWarned: true }), 'warn'],
    [context('open', { reportedUserBanned: true }), 'ban'],
    [context('open', { contextRemovable: false }), 'remove_content'],
    [context('dismissed'), 'ban'],
  ])('refuses %o + %s with REPORT_ACTION_NOT_ALLOWED', (given, action) => {
    const thrown = (() => {
      try {
        assertReportAction(given, action);
      } catch (error) {
        return error;
      }
    })();
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({
      code: ErrorCode.REPORT_ACTION_NOT_ALLOWED,
      status: 409,
      details: { status: given.status, action },
    });
  });
});
