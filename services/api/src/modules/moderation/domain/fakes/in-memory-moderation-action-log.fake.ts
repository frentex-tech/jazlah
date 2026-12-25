import type { ModerationStep } from '../moderation-step.type';
import type { NewModerationStep } from '../new-moderation-step.type';
import type { ModerationActionLog } from '../ports/moderation-action-log.port';

/** ModerationActionLog in memory (unit tests only): ids `step-1`…, names from `names`; a second warning on a report throws as the unique index does. */
export class InMemoryModerationActionLog implements ModerationActionLog {
  steps: ModerationStep[] = [];

  constructor(
    private readonly names: ReadonlyMap<string, string> = new Map(),
  ) {}

  append(step: NewModerationStep): Promise<ModerationStep> {
    const { actorId, at, ...rest } = step;
    if (
      step.kind === 'report_warned' &&
      this.steps.some(
        (s) => s.kind === 'report_warned' && s.reportId === step.reportId,
      )
    )
      throw new Error('feed_moderation_actions_warn_key');
    const stored: ModerationStep = {
      ...rest,
      id: `step-${this.steps.length + 1}`,
      actor:
        actorId === null
          ? null
          : { id: actorId, name: this.names.get(actorId) ?? null },
      createdAt: at,
    };
    this.steps.push(stored);
    return Promise.resolve(stored);
  }

  listForReport(reportId: string): Promise<readonly ModerationStep[]> {
    return Promise.resolve(this.steps.filter((s) => s.reportId === reportId));
  }
}
