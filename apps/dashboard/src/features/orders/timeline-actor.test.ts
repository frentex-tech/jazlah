import assert from 'node:assert/strict';
import { timelineActor } from './types.ts';

const kitchen = { ar: 'مطبخ جزلة التجريبي', en: 'Jazlah Test Kitchen' };
assert.equal(timelineActor({ kind: 'cooking_ready', actorName: kitchen.ar }, kitchen, 'en'), 'Jazlah Test Kitchen');
assert.equal(timelineActor({ kind: 'cooking_started', actorName: kitchen.ar }, kitchen, 'ar'), kitchen.ar);
assert.equal(timelineActor({ kind: 'status_changed', actorName: 'سارة' }, kitchen, 'en'), 'سارة'); // staff names stay as sent
assert.equal(timelineActor({ kind: 'cooking_received', actorName: 'مطبخ آخر' }, kitchen, 'en'), 'مطبخ آخر'); // not the job's kitchen
assert.equal(timelineActor({ kind: 'cooking_ready', actorName: kitchen.ar }, null, 'en'), kitchen.ar);
console.log('timeline-actor: ok');
