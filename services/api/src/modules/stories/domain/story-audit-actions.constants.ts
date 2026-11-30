/** The audit actions of the stories module (AuditLogWriter): every admin review of a story. */
export const STORY_AUDIT = {
  approved: { action: 'stories.story.approved', entity: 'story' },
  rejected: { action: 'stories.story.rejected', entity: 'story' },
} as const;
