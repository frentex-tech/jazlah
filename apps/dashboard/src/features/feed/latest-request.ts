/**
 * Guards async reads so a slow older response never overwrites a newer one, and nothing applies after dispose().
 */
export function createLatestGate() {
  let seq = 0;
  let disposed = false;
  return {
    /** Starts a new request and returns a predicate that is true only while it is still the latest and not disposed. */
    next(): () => boolean {
      const id = ++seq;
      return () => !disposed && id === seq;
    },
    /** Invalidates any in-flight request (e.g. on unmount). */
    dispose() {
      disposed = true;
    },
  };
}
