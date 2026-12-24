/**
 * The quote expiry leaves a waiting order alone while one of its payments is `initiated`
 * and younger than this (contract §6.1): the order payment window, longer than the
 * attempt window, so a payment still being completed is never cut off.
 */
export const OCCASION_ORDER_WAIT_MS = 15 * 60 * 1000;
