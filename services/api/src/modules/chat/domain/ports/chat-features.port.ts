/** Injection token of the ChatFeatures port. */
export const CHAT_FEATURES = Symbol('CHAT_FEATURES');

/** The feature flags chat reads (`chat`, and `feed` to open), on every call. */
export interface ChatFeatures {
  isEnabled(feature: 'chat' | 'feed'): Promise<boolean>;
}
