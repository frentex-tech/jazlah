import assert from 'node:assert/strict';
import { csvOf } from './csv.ts';

assert.equal(csvOf([['a', 1], ['ب"ج', null]]), '\uFEFF"a","1"\r\n"ب""ج",""');
