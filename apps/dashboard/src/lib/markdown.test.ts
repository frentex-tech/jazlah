import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocksOf, runsOf } from './markdown.ts';

test('headings, paragraphs and lists', () => {
  assert.deepEqual(blocksOf('# العنوان\n\nسطر أول\nيكمل\n\n- أ\n- ب\n1. واحد\n2. اثنان'), [
    { kind: 'h1', runs: [{ text: 'العنوان' }] },
    { kind: 'p', runs: [{ text: 'سطر أول يكمل' }] },
    { kind: 'ul', items: [[{ text: 'أ' }], [{ text: 'ب' }]] },
    { kind: 'ol', items: [[{ text: 'واحد' }], [{ text: 'اثنان' }]] },
  ]);
});

test('bold and https links only', () => {
  assert.deepEqual(runsOf('اقرأ **الشروط** في [الموقع](https://jazla-sa.com) أو [هنا](javascript:alert(1))'), [
    { text: 'اقرأ ' }, { text: 'الشروط', bold: true }, { text: ' في ' }, { text: 'الموقع', href: 'https://jazla-sa.com' }, { text: ' أو ' }, { text: 'هنا' }, { text: ')' },
  ]);
});

test('markup stays text', () => {
  assert.deepEqual(blocksOf('<script>x</script>'), [{ kind: 'p', runs: [{ text: '<script>x</script>' }] }]);
});
