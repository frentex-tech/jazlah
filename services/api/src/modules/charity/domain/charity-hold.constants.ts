/** How long a pending contribution holds its shares while its payment runs. */
export const CHARITY_HOLD_MS = 15 * 60 * 1000;

/** How many expired holds one run of the expiry job releases. */
export const CHARITY_HOLD_BATCH = 200;
