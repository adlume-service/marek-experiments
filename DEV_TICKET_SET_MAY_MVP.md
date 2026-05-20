# Dev Ticket Set - Lumy Operator MVP

> Date: 2026-05-20.
> Status: v1 taskboard ticket set is historical; v2 operator ticket set starts below.
> Source UI: `index.html`, `app.js`, `styles.css`.
> Current source of truth: `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md`.
> Product rule: every external change requires Marek approval in the pilot. Read-only-only is no longer the target model.

## V2 Epic - Agency Operator

Turn the current MVP into a proactive operator for existing ad accounts:

1. client/operator connects Website, Google Ads, Meta Ads, GA4, GTM, and Slack/email where available,
2. Lumy runs takeover audit and recurring checks,
3. Lumy produces prioritized findings instead of a huge raw task list,
4. each finding becomes an executable or assisted action proposal,
5. Lumy generates two explanations:
   - operator brief for Marek with technical details, source, risk, preview/diff,
   - end-customer message in plain business language,
6. Marek approves, edits, or rejects,
7. Lumy executes through MCP/API where possible, otherwise prepares assisted/manual instructions,
8. Lumy verifies and logs the result.

### Frozen decisions

- First pilot candidate: Compani, but implementation cannot hardcode Compani.
- First approval layer: Marek approves all external changes.
- Main client surface: Slack/email. The panel is passive admin: connections, context, settings, billing, and history.
- Client communication: Slack/email messages must be in English, short, non-technical, and explain business impact.
- Recurring task source: `data/task-taxonomy.json`, exported from `/Users/marekdabrowski/Downloads/Task list with weight.xlsx`.
- Target repo for GitHub handoff: current `marek-experiments`.

### V2 non-goals

- public self-serve launch,
- billing/pricing implementation,
- full multi-client workspace,
- full autonomy without Marek approval,
- pretending automation exists where the adapter only supports manual work,
- sending real client messages without explicit approval.

## Ticket V2-1 - Slack-first operator surface

Owner: frontend/backend.

Scope:

- make Slack/email the primary client interaction surface,
- keep the panel as passive admin, not a daily dashboard or work queue,
- show only the highest-priority finding in default Slack updates,
- keep source evidence and implementation records available for Marek/Dawid/Lukasz without showing an operational board to the client.

Acceptance criteria:

- user can understand the next action from a Slack message without reading the full audit catalog,
- no default screen shows hundreds of tasks,
- every Slack update follows: one issue, business impact, next step, approval safety,
- panel language does not imply work is happening there. Work communication happens in Slack/email.

## Ticket V2-2 - Action Registry

Owner: backend.

Scope:

- create action registry contract for Google Ads, Meta Ads, GTM, GA4, Slack/email, and internal actions,
- each action defines provider, required inputs, preconditions, risk metadata, preview/diff availability, approval policy, execution adapter, verification step, and log fields,
- support execution modes: `auto_execute`, `assisted_execute`, `manual_execute`.

Acceptance criteria:

- every proposed action maps to one registry action,
- missing adapter becomes manual fallback, not fake automation,
- all external writes require Marek approval,
- execution log records approved_by, approved_at, adapter, payload/diff, result, verification, and errors.

## Ticket V2-3 - Provider execution spike

Owner: backend.

Scope:

- evaluate Google Ads write path: direct Google Ads API, Pipedream Connect Proxy, Composio Google Ads, and any better MCP candidate,
- evaluate Meta Ads write path: direct Meta Marketing API, Composio MetaAds, and any better MCP/CLI candidate,
- validate GTM write path through GTM/STAPE-style MCP,
- classify actions from `Task list with weight.xlsx` as `auto_execute`, `assisted_execute`, or `manual_execute`.

Acceptance criteria:

- documented provider matrix exists in repo,
- at least one GTM action path supports diagnosis + plan + implementation route,
- Google/Meta first executable actions are chosen from evidence, not guesses,
- if campaign/ad creation is not feasible through MCP in this sprint, manual fallback is explicit.

## Ticket V2-4 - Task taxonomy import/model

Owner: backend/frontend.

Scope:

- model task rows from `data/task-taxonomy.json`,
- cover Google Ads recurring, Meta Ads recurring, Google audit/setup, and Meta audit/setup,
- preserve frequency, category, weight, definition of done, steps, and API availability where present.

Acceptance criteria:

- recurring loop uses taxonomy-derived checks,
- tasks can be scheduled from a recommendation,
- each task can produce operator-facing and client-facing copy,
- task list can be filtered by platform, category, frequency, and execution mode.

## Ticket V2-5 - Client communication bridge

Owner: frontend/backend/copy.

Scope:

- generate two message layers for every important recommendation:
  - operator brief for Marek,
  - plain-language client message for end customer,
- remove unnecessary CTR/CPC/CPA jargon from client mode unless explained,
- business framing must explain impact, risk, next action, and expected update.

Acceptance criteria:

- tracking issue example explains lost confidence in sales/lead attribution, not just missing tags,
- report example explains business outcome, not only metric movements,
- client message is short enough for Slack/email,
- Marek can edit before sending.

## Ticket V2-6 - Approval and scheduled recurring loop

Owner: backend/frontend.

Scope:

- support approve/edit/reject/ask why for recommendations,
- support `schedule weekly` / `pause schedule` style flow,
- scheduled recurring checks produce recommendations or status updates,
- external writes still require approval.

Acceptance criteria:

- schedule records frequency, next_run, source data, action type, and owner,
- scheduled runs do not spam the user with low-value findings,
- Marek can approve a schedule separately from approving a write,
- Slack/email command or UI action can show current scheduled tasks.

## Ticket V2-7 - First executable/assisted action set

Owner: backend/frontend.

Scope:

- implement first small action set after provider spike:
  - GTM tracking diagnosis + repair proposal + implementation path,
  - Google search terms / negative keyword recommendation,
  - Google or Meta spend-without-result review,
  - Meta creative/ad fatigue review,
  - Slack/email approval and status update.

Acceptance criteria:

- each action has preview/diff or clear manual fallback,
- each action generates client-facing explanation,
- each action logs outcome,
- no campaign/account mutation happens without Marek approval.

## Historical V1 Epic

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

## Ticket 7 - Slack updates

Owner: backend/frontend.

Scope:

- Slack is the primary progress channel for the client,
- plan approval may attempt one short status message,
- if Slack is not connected, the panel remains usable as setup/history fallback.

Acceptance criteria:

- no Slack send to non-test workspace without approval,
- failed Slack send becomes `needs_attention` / blocked communication task,
- panel copy remains useful without becoming the operational workflow.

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

## Private tester QA findings - 2026-05-19

Owner: frontend/backend.

Status: Marek manual production review, after GitHub handoff.

Priority order:

1. **P0 - Connector state trust.**
   - After `Reset`, Meta Ads can still show `Connected` because the MVP Meta path uses the shared Flyweel workspace and the reset does not revoke Flyweel provider access.
   - Fix either the behavior or the copy: reset must not imply it cleared external provider state if the provider cannot be revoked.
   - Remove the confusing moment where tools briefly look disconnected and then flip to connected. Use a loading/syncing state until `/api/integrations/status` is authoritative.
2. **P0 - Fix queue explosion.**
   - Current review showed `229` need-attention items and `211` manual-review items. That is not usable as an operator workflow.
   - Fix queue must surface a small prioritized work set, not the raw audit/check catalog.
   - `Select all` / `Clear all` must be visible as primary queue controls, not feel hidden or secondary.
   - Acceptance target: default queue should show max 5-10 prioritized fixes unless the user opens an advanced/source drill-down.
3. **P1 - Status language consistency.**
   - Google Ads showed `Ready`, Meta Ads showed `Connected`, Slack showed `Connected`. This reads as inconsistent when all are usable.
   - Define one status model and apply it consistently across first screen, result integrations, and task board.
   - Recommended labels: `Connected`, `Needs setup`, `Syncing`, `Unavailable`. Use `Ready` only for non-account checks such as Website scan if needed.
4. **P1 - Result integrations UI polish.**
   - The result integrations screen feels unfinished visually.
   - Improve spacing, card hierarchy, icon treatment, status chips, and copy.
   - Avoid mixed states like `Connected` plus `Data read setup is still pending` unless there is a clear secondary explanation.
5. **P1 - Explain what "Lumy is working" really means.**
   - The task board must not imply external autonomous work.
   - Copy should say this is safe local work: drafts, checklists, decision notes, and read-only checks.
   - If a task has no real artifact or adapter output, do not present it as completed work.
6. **P1 - Slack message language and clarity.**
   - Slack output currently mixes Polish and English and is not clear enough.
   - Product surface is intentionally English-only for this MVP.
   - Slack messages need one clear structure: one issue, why it matters for the business, next step, approval safety.
7. **P2 - Slack workspace limitation.**
   - In the current private app flow, workspace switching may not be available from Slack OAuth.
   - Document the expected testing path: install into Marek's workspace, or prepare app distribution / separate workspace install before external tester review.
8. **P0 - Secrets handoff to Lukasz/Dawid.**
   - Do not paste raw keys into chat, Slack, GitHub, docs, or email.
   - Share only Secret Manager names and access instructions, or grant `secretmanager.secretAccessor` on the specific GCP secrets after explicit approval.
   - Current known GCP Secret Manager names are listed in `DATA/api-inventory.md`.

## Release gate

Do not present the mockup as ready for implementation if:

- the user cannot tell what happens after approving fixes,
- Lumy appears to change accounts automatically,
- the same status message appears in multiple places with different meanings,
- task detail modal does not explain what Lumy is preparing,
- missing data is hidden or softened.
