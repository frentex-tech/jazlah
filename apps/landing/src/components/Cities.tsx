'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_CITIES, withCities } from '@/cities';
import type { Locale } from '@/site';

const Cities = createContext(DEFAULT_CITIES);

export function CitiesProvider({ cities, children }: { cities: readonly string[]; children: ReactNode }) {
  return <Cities.Provider value={cities}>{children}</Cities.Provider>;
}

/** A sentence that names the cities we deliver to today. */
export function CitiesText({ lang, text = '{cities}' }: { lang: Locale; text?: string }) {
  return withCities(text, useContext(Cities), lang);
}
