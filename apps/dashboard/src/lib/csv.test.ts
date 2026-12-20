import assert from 'node:assert/strict';
import { csvOf, csvTime } from './csv.ts';

assert.equal(csvOf([['a', 1], ['ب"ج', null]]), '\uFEFF"a","1"\r\n"ب""ج",""');
assert.equal(csvOf([['=HYPERLINK("x")', '+966500', -7680, '-12.5']]), '\uFEFF"\'=HYPERLINK(""x"")","\'+966500","-7680","-12.5"');
assert.equal(csvTime('2026-12-19T22:30:00.000Z'), '2026-12-20 01:30');
