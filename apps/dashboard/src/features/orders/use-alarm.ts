'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrderSummary } from './types';

type Ringing = Pick<OrderSummary, 'id' | 'number'>;

/** Two short tones (no audio file to load or cache). */
function chime(ctx: AudioContext) {
  [880, 660].forEach((hz, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.value = 0.2;
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.2);
    osc.stop(ctx.currentTime + i * 0.2 + 0.18);
  });
}

/**
 * The live board's new-order alarm (VOP-DSH-1): the chime repeats every 3 s while any new order is unacknowledged,
 * and each new order raises one desktop notification. Browsers play audio and ask for notifications only after a user
 * gesture, so the first click anywhere on the page unlocks both.
 */
export function useAlarm(notify: (o: Ringing) => { title: string; body: string }) {
  const [ringing, setRinging] = useState<Ringing[]>([]);
  const ctx = useRef<AudioContext | null>(null);
  const text = useRef(notify);
  text.current = notify;

  useEffect(() => {
    const unlock = () => {
      ctx.current ??= new AudioContext();
      void ctx.current.resume();
      if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    };
    document.addEventListener('pointerdown', unlock);
    return () => {
      document.removeEventListener('pointerdown', unlock);
      void ctx.current?.close();
      ctx.current = null;
    };
  }, []);

  const on = ringing.length > 0;
  useEffect(() => {
    if (!on) return;
    const ring = () => {
      ctx.current ??= new AudioContext(); // suspended until the first click; it plays from then on
      chime(ctx.current);
    };
    ring();
    const id = setInterval(ring, 3_000);
    return () => clearInterval(id);
  }, [on]);

  const ring = useCallback((o: Ringing) => {
    setRinging((r) => (r.some((x) => x.id === o.id) ? r : [...r, o]));
    if ('Notification' in window && Notification.permission === 'granted') {
      const { title, body } = text.current(o);
      new Notification(title, { body, tag: o.id });
    }
  }, []);
  /** One order seen (opened or accepted), or every one. */
  const ack = useCallback((id?: string) => setRinging((r) => (id ? r.filter((x) => x.id !== id) : [])), []);
  return { ringing, ring, ack };
}
