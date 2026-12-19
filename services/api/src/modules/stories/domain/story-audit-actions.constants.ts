/** The audit actions of the stories module (AuditLogWriter): every admin review of a story, Jazlah's own stories and the rules. */
export const STORY_AUDIT = {
  approved: { action: 'stories.story.approved', entity: 'story' },
  rejected: { action: 'stories.story.rejected', entity: 'story' },
  hidden: { action: 'stories.story.hidden', entity: 'story' },
  posted: { action: 'stories.story.posted', entity: 'story' },
  settingsUpdated: {
    action: 'stories.settings.updated',
    entity: 'story_settings',
  },
} as const;
