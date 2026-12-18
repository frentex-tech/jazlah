'use client';

import { createContext, useContext } from 'react';
import { ALL_OFF, type FeatureFlags } from './types';

// The panel's flags as the layout read them, for client entry points outside the side nav (the settings tabs).
const Ctx = createContext<FeatureFlags>(ALL_OFF);
export const FeaturesProvider = ({ value, children }: { value: FeatureFlags; children: React.ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export const useFeatures = () => useContext(Ctx);
