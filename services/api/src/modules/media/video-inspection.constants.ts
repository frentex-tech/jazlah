/** Only metadata is read through the existing bounded prefix storage operation. */
export const VIDEO_INSPECTION = {
  maxPrefixBytes: 1024 * 1024,
  maxBoxes: 4096,
} as const;
