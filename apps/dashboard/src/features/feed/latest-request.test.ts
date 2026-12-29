import assert from 'node:assert/strict';
import { createLatestGate } from './latest-request.ts';

async function run() {
  // Reverse-order completion: older response must not overwrite newer one.
  const gate = createLatestGate();
  let count = 0;

  let resolveOld!: (n: number) => void;
  let resolveNew!: (n: number) => void;
  const oldReq = new Promise<number>((r) => {
    resolveOld = r;
  });
  const newReq = new Promise<number>((r) => {
    resolveNew = r;
  });

  const isOldLatest = gate.next();
  const p1 = oldReq.then((n) => {
    if (isOldLatest()) count = n;
  });

  const isNewLatest = gate.next();
  const p2 = newReq.then((n) => {
    if (isNewLatest()) count = n;
  });

  resolveNew(3);
  await p2;
  assert.equal(count, 3);

  resolveOld(9);
  await p1;
  assert.equal(count, 3);

  // Dispose invalidates in-flight requests.
  const isBeforeDispose = gate.next();
  gate.dispose();
  assert.equal(isBeforeDispose(), false);
}

void run();
