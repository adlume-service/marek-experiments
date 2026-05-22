# Dev Ticket Set - Lumy Operator MVP

> Date: 2026-05-19.
> Status: implementation handoff for the GitHub mockup; Functional Taskboard v1 is deployed on Cloud Run revision `adlume-vision-mvp-00038-6hx` and ready for review.
> Source UI: `index.html`, `app.js`, `styles.css`.
> Product rule: Lumy can prepare read-only checks, drafts, and local artifacts. It must not write to Google Ads, Meta Ads, GTM, Slack, or email without a separate approval gate.

## Epic

Turn the current mockup into an implementable workflow:

1. user runs an audit,
2. Lumy shows source-level checks,
3. user selects fixes,
4. user approves selected fixes,
5. Lumy creates a task board,
6. user sees what is waiting, what Lumy is doing, what needs action, and what is done.

Non-goals:

- public self-serve launch,
- billing,
- multi-client workspace,
- auto-write to ad or tracking accounts,
- full autonomous optimization,
- custom commercial promises in UI copy.

## GitHub handoff status

Implemented and deployed:

- taskboard columns: `To do`, `In progress`, `Needs action`, `Done`,
- persisted task lifecycle through `board_status` and `/api/tasks/run`,
- lightweight task cards with details moved into the modal,
- manual `Mark done` and `Hold` actions update board state,
- responsive desktop/mobile QA passed locally,
- production smoke passed on revision `adlume-vision-mvp-00038-6hx`.

Still approval-gated:

- future Cloud Run deploys,
- Slack sends outside the approved test flow,
- provider mutations,
- any ad/tracking account write path.

## Ticket 1 - Start and source readiness

Owner: frontend/backend.

Scope:

- keep the first screen focused on one URL command,
- show Website as always runnable,
- show Google Ads / Meta Ads as data sources for full audit,
- show Slack as optional updates, not a blocker.

Acceptance criteria:

- `Run site audit` works without integrations,
- `Run full audit` unlocks only when Google Ads or Meta Ads is readable,
- source states use short labels: `Ready`, `Connect`, `Setup needed`,
- the first screen does not explain internal provider details.

## Ticket 2 - Audit scorecard

Owner: backend/frontend.

Scope:

- render one overall score,
- render source scores for Website, Meta Ads, Google Ads, and Website tracking,
- expose failed/review checks as the raw material for fixes.

Acceptance criteria:

- every numeric or performance claim has source evidence or missing-data language,
- unknown tracking blocks budget/scale recommendations,
- the primary CTA after audit is `Fix issues`,
- PDF export remains a secondary action.

## Ticket 3 - Fix selection queue

Owner: frontend/backend.

Scope:

- show `Select -> Approve -> Prepare -> Review` workflow before the fix list,
- preselect recommended fixes from the scorecard,
- let user select all, clear all, or choose individual checks,
- group checks by source and section.

Acceptance criteria:

- each row has status `Fix` or `Review`,
- manual-review items are visible,
- approval button is disabled when no fixes are selected,
- copy says approval creates local tasks and does not change Google or Meta.

## Ticket 4 - Approval gate

Owner: frontend/backend.

Scope:

- `Approve selected fixes` sends selected fix IDs to `/api/plan/approve`,
- backend creates tasks only for selected checks plus the recurring watch task,
- approval records selected fix IDs and decision log entry.

Acceptance criteria:

- approval creates task artifacts and an operator board,
- Slack notification is optional and can fail without breaking the board,
- no ad account write path is callable from this gate,
- user can return from execution view back to fixes.

## Ticket 5 - Lumy work board

Owner: frontend/backend.

Scope:

- split tasks into columns: `To do`, `In progress`, `Needs action`, `Done`,
- keep board cards lightweight: task title plus `Mark done` and `Hold`,
- open task details in a modal when the user clicks the task title,
- persist `board_status` on each task so refreshes do not reset the workflow,
- move tasks automatically as Lumy starts or finishes local work through `/api/tasks/run`.

Acceptance criteria:

- task cards do not repeat long explanation copy,
- task detail modal explains what Lumy is doing, why it matters, next checks, and done criteria,
- tasks that Lumy can prepare start in `To do`, move to `In progress`, then land in `Done` or `Needs action`,
- API/source blockers land in `Needs action`,
- manual tasks can be held or marked done,
- backend `task_summary.board` exposes counts for `to_do`, `in_progress`, `needs_action`, and `done`.

## Ticket 6 - Task adapter safety

Owner: backend.

Scope:

- keep task types behind adapter modes:
  - `draft_only`,
  - `connector_required`,
  - `external_write_required`,
  - `manual_action`,
  - `recurring_watch`.

Acceptance criteria:

- `draft_only` can produce local artifacts and finish,
- `connector_required` stays blocked until read-only connection exists,
- `external_write_required` is blocked and requires a separate approval,
- recurring watch never changes ad accounts.

## Ticket 7 - Optional Slack updates

Owner: backend/frontend.

Scope:

- Slack is a progress channel, not required to approve fixes,
- plan approval may attempt one status message,
- if Slack is not connected, UI still shows the task board.

Acceptance criteria:

- no Slack send to non-test workspace without approval,
- failed Slack send becomes `needs_attention` / blocked communication task,
- board copy remains useful without Slack.

## Ticket 8 - QA and handoff

Owner: CTO/dev.

Scope:

- verify the mockup path locally,
- keep responsive states clean,
- keep docs aligned with current workflow.

Acceptance criteria:

- `npm run check` passes,
- local browser review covers start, audit, fix selection, approval, and work board,
- no duplicate or contradictory copy around `Plan`, `Fixes`, `Approve`, and `Lumy is working`,
- GitHub handoff references this file plus `START_HERE.md` and `docs/ROADMAP.md`.

## Release gate

Do not present the mockup as ready for implementation if:

- the user cannot tell what happens after approving fixes,
- Lumy appears to change accounts automatically,
- the same status message appears in multiple places with different meanings,
- task detail modal does not explain what Lumy is preparing,
- missing data is hidden or softened.
