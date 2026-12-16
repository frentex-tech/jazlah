import type { AUTH_OTP_DELIVERIES } from './auth-otp-deliveries.constants';

/** One of the supported customer OTP delivery modes. */
export type AuthOtpDelivery = (typeof AUTH_OTP_DELIVERIES)[number];
