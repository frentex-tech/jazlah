/** What the adha module writes to the audit log (`action`, with its `entity`). */
export const ADHA_AUDIT = {
  seasonUpdated: { action: 'adha.season.updated', entity: 'adha_season' },
  seasonActivated: { action: 'adha.season.activated', entity: 'adha_season' },
  seasonDeactivated: {
    action: 'adha.season.deactivated',
    entity: 'adha_season',
  },
} as const;
