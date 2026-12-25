import { checkDecisionReason } from './check-decision-reason';
import { checkReportActionInput } from './check-report-action-input';
import { toModerationNote } from './to-moderation-note';
import type { ReportActionInput } from './report-action-input.type';

const long = 'x'.repeat(501);
const max = 'x'.repeat(500);

describe('toModerationNote', () => {
  it.each([
    [null, null],
    [undefined, null],
    ['   ', null],
    ['  سبب  ', 'سبب'],
  ])('%p → %p', (given, stored) => {
    expect(toModerationNote(given)).toBe(stored);
  });
});

describe('checkDecisionReason', () => {
  it.each([
    ['a code with no note', { reasonCode: 'fraud', note: null }, []],
    ['other with a note', { reasonCode: 'other', note: 'سبب' }, []],
    ['500 characters', { reasonCode: 'fraud', note: ` ${max} ` }, []],
    [
      'other without a note',
      { reasonCode: 'other', note: '  ' },
      [{ field: 'note', constraints: ['isNotEmpty'] }],
    ],
    [
      'a note over 500',
      { reasonCode: 'other', note: long },
      [{ field: 'note', constraints: ['maxLength'] }],
    ],
  ])('%s', (_, reason, errors) => {
    expect(checkDecisionReason(reason)).toEqual(errors);
  });
});

describe('checkReportActionInput', () => {
  it.each<[string, ReportActionInput, unknown[]]>([
    [
      'remove_content with a code',
      { action: 'remove_content', reasonCode: 'misleading', note: null },
      [],
    ],
    [
      'remove_content without a code',
      { action: 'remove_content', reasonCode: null, note: null },
      [{ field: 'reasonCode', constraints: ['isDefined'] }],
    ],
    [
      'remove_content with a code §3.5 does not list',
      { action: 'remove_content', reasonCode: 'spam', note: null },
      [{ field: 'reasonCode', constraints: ['isIn'] }],
    ],
    [
      'remove_content with other and no note',
      { action: 'remove_content', reasonCode: 'other', note: ' ' },
      [{ field: 'note', constraints: ['isNotEmpty'] }],
    ],
    [
      'remove_content with other and a note',
      { action: 'remove_content', reasonCode: 'other', note: 'سبب' },
      [],
    ],
    [
      'ban with a note',
      { action: 'ban', reasonCode: null, note: 'احتيال متكرر' },
      [],
    ],
    [
      'ban without a note',
      { action: 'ban', reasonCode: null, note: null },
      [{ field: 'note', constraints: ['isNotEmpty'] }],
    ],
    [
      'ban with a code and a long note',
      { action: 'ban', reasonCode: 'fraud', note: long },
      [
        { field: 'reasonCode', constraints: ['isEmpty'] },
        { field: 'note', constraints: ['maxLength'] },
      ],
    ],
    ['warn with nothing', { action: 'warn', reasonCode: null, note: null }, []],
    [
      'close with a note',
      { action: 'close', reasonCode: null, note: 'تم' },
      [],
    ],
    [
      'dismiss with a code',
      { action: 'dismiss', reasonCode: 'other', note: null },
      [{ field: 'reasonCode', constraints: ['isEmpty'] }],
    ],
    [
      'warn with a long note',
      { action: 'warn', reasonCode: null, note: long },
      [{ field: 'note', constraints: ['maxLength'] }],
    ],
  ])('%s', (_, input, errors) => {
    expect(checkReportActionInput(input)).toEqual(errors);
  });
});
