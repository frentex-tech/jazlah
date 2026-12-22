# Jazlah — How to follow the project

**For management:** open the live dashboard at **https://frentex-tech.github.io/jazlah/**. It updates automatically every 6 hours and whenever a task is closed, edited, assigned or a PR is merged. The pinned issue *📊 Project progress dashboard* links to it. It shows:
- overall progress of the whole project: the v1.0.0 launch scope, the v1.1 parts and the website, each issue counted once and weighted by task size (M for issues outside the plan files). A closed issue counts in full; an open one counts the share of its `- [x]` boxes, so ticking a box moves the page. Issues closed as not planned are out of scope. An open issue with an open linked PR (Closes/Fixes/Resolves/Refs) or the `in-progress` label shows under In Progress and counts at least 50%. A task listed in v11-parts.json counts in its v1.1 part only, not in the v1.0 launch. The current part is the `current` field in that file.
- the v1.0 launch on its own, and each sprint
- the six parts of update v1.1 and the website phases, read from [v11-parts.json](v11-parts.json) (keep it in sync with the v1.1 table in STATUS.md)
- what each team member has delivered (tasks done, PRs merged, size points)
- what is waiting on the client
- everything completed in the last 7 days

**The board** (GitHub Project *Jazlah — Delivery Board*) shows every task as a card:

| Column | Meaning |
|---|---|
| Backlog | Planned for a later sprint |
| Todo | In the current sprint, not started |
| In Progress | Someone is working on it (the assignee) |
| In Review | PR is open; the author is self-reviewing and waiting for CI, then merges it |
| QA | Merged and being checked on the staging environment |
| Done | Finished and verified |

**Suggested views** (tabs on the board):
1. **Sprint board:** Board layout, grouped by Status, filtered to the current milestone.
2. **Roadmap by sprint:** Table grouped by Milestone, showing sub-issue progress.
3. **Epics:** Table filtered to `type:Epic`, with the sub-issues progress column. Shows each module's % complete.
4. **By person:** Board grouped by Assignees, filtered to `-status:Done`.
5. **Waiting on client:** Table filtered to `label:needs-client is:open`.

**Structure:** 7 sprints to launch, then post-launch. Each module is an **Epic**, split into **tasks** (sub-issues), each with exact deliverables, acceptance criteria and dependencies. The full written plan lives in `docs/delivery/` in the repository.
