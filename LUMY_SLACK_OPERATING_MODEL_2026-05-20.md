# Lumy Slack Operating Model

> Date: 2026-05-20
> Status: source of truth for the Slack/email-first MVP loop
> Owner: Marek + Dawid + Lukasz
> Scope: how Lumy communicates, asks for approval, executes, and logs work when the dashboard is only a setup/safety panel.

## 1. Product promise

AdLume is not another performance dashboard.

The product promise is:

> Performance marketing done for you.

For the end customer, the daily experience should be:

1. connect the needed tools,
2. verify business context,
3. get short Slack/email updates when something matters,
4. approve only simple, well-explained decisions,
5. trust that work is happening in the background,
6. use the panel only for setup, context, integrations, and history.

If a flow forces the customer to manage a taskboard, read a dense audit, or learn performance jargon, it is moving away from the MVP direction.

## 2. User model

Default customer:

- busy SMB owner,
- busy marketer,
- ad hoc person responsible for ads,
- low patience for dashboards,
- high anxiety around AI changing ad accounts,
- wants marketing handled, not explained in detail.

They care about:

- whether marketing is working,
- what is broken,
- what Lumy is doing next,
- whether changes are safe,
- whether someone will tell them if action is needed.

They do not want:

- long reports,
- task boards,
- hundreds of findings,
- jargon-heavy explanations,
- raw CTR/CPA/ROAS talk without business meaning,
- vague "AI found opportunities" messages.

## 3. Two communication modes

### Client mode

Client mode is the primary product surface.

Client mode messages are for nontechnical customers. They explain business impact in plain language and ask for one simple decision only when needed.

Client mode should answer:

- What did Lumy find?
- Why does it matter for the business?
- What will Lumy do?
- Is it safe?
- What does the customer need to do, if anything?

### Operator mode

Operator mode is for Marek during the MVP.

It can include:

- technical cause,
- source evidence,
- proposed diff/payload,
- risk tier,
- adapter mode: `auto_execute`, `assisted_execute`, or `manual_execute`,
- verification step,
- rollback/recovery note.

MVP rule:

> Every external change requires Marek approval, regardless of risk tier.

Future direction:

> Low-risk recurring actions may become autonomous after enough proof, but the MVP must not pretend full autonomy before quality and trust are proven.

## 4. Message principles

Every proactive Lumy message should follow these rules:

1. One main issue per message.
2. Business language first, technical details only behind `why` or panel history.
3. One recommended next action.
4. One clear approval choice if action is required.
5. No dashboard dump.
6. No "5 things need decisions" framing.
7. No confidence theatre. If evidence is missing, say what is missing.
8. No optimization advice when tracking is unvalidated.
9. No external writes without approval and log.
10. Every message must map to a history record.

Preferred product voice:

> I found X and can fix it now.

Bad:

> Your CTR decreased and tCPA learning is unstable. Please review campaign status, bidding, keywords, and conversion tracking.

Good:

> I found that we cannot reliably see which ads create real leads. If we keep optimizing now, the ad platforms may spend money on the wrong traffic. I can repair the conversion measurement first.

## 5. Message anatomy

Every action message should be generated from the same structure:

```text
[Observation]
I found one thing that is blocking/weakening [business outcome].

[Business impact]
This matters because [simple business reason].

[Recommended action]
I recommend [one concrete action].

[Approval]
Reply `approve latest` and I will prepare/run it. Reply `why` for details.

[Safety]
I will log the change in History.
```

In operator mode, the same message also needs the technical payload:

```json
{
  "message_id": "msg_...",
  "mode": "operator",
  "trigger_type": "tracking_blocker",
  "priority": "critical",
  "account": "Compani",
  "source": "gtm_google_ads_ga4",
  "issue": "Primary conversion is not firing",
  "business_impact": "Ad platforms cannot learn which traffic creates purchases/leads.",
  "recommended_action": "Create or repair the conversion tag and trigger, then verify the event.",
  "approval_required": true,
  "risk_tier": "T3",
  "execution_mode": "assisted_execute",
  "commands": ["approve latest", "reject latest", "edit latest: ...", "why"],
  "history_log_id": "hist_..."
}
```

## 6. Bottleneck selection layer

Lumy must not hardcode the first finding.

The first post-audit Slack/email message should come from a cross-source bottleneck diagnosis, not from a fixed scenario like "tracking blocker".

Core rule:

> Lumy runs a cross-source diagnosis, selects the highest-confidence business bottleneck, explains it simply, and proposes one next action.

The selection order is not "tracking first every time". The selection order is:

1. Can we trust the data enough to optimize?
2. Where is money/time most likely leaking?
3. Which issue has the clearest business impact?
4. Which issue can Lumy safely fix or prepare now?
5. Which issue would be risky to ignore?

Use this scoring model for candidate findings:

```text
priority_score =
  severity
  x confidence
  x business_impact
  x fixability
  x safety
```

Where:

- `severity`: how much this can block performance,
- `confidence`: how strong the evidence is,
- `business_impact`: whether it affects leads, purchases, wasted spend, or decision quality,
- `fixability`: whether Lumy can execute, assist, or clearly guide the fix,
- `safety`: whether the next action can be proposed without creating unnecessary risk.

### Candidate bottleneck families

Lumy should choose from these families:

- `tracking_untrusted`: conversion data is broken, missing, duplicated, or unverified.
- `wasted_spend`: spend goes to irrelevant search terms, weak placements, wrong audiences, or campaigns with no business result.
- `campaign_structure`: structure, bidding, goals, budgets, or learning state make optimization unreliable.
- `landing_page`: paid traffic reaches a page with weak CTA, broken conversion path, low trust, or unclear offer.
- `creative`: creative fatigue, weak angles, low relevance, or insufficient asset variety.
- `missing_context`: Lumy lacks one business fact needed to avoid a bad recommendation.
- `stable_account`: no urgent blocker; Lumy should report stability and one watch item, not invent drama.

### Selection examples

If tracking is broken and evidence is strong:

> I found that we cannot reliably see which ads create real leads. I recommend fixing measurement before changing campaigns.

If tracking is good but search terms waste spend:

> I found searches that do not match your business. I recommend excluding the obvious irrelevant terms first.

If traffic looks acceptable but the page blocks conversion:

> I found a page issue that can make paid traffic less effective. I recommend fixing the main conversion path first.

If the account looks stable:

> The account looks stable today. I found one improvement worth watching, but no urgent action is needed.

This layer is mandatory before generating the first proactive Slack/email update. Scenarios below are templates for the selected bottleneck, not a fixed order of operations.

## 7. Trigger policy

Lumy should ping only when there is a reason to interrupt.

Ping when:

- a blocker prevents meaningful optimization,
- spend is likely being wasted,
- a safe action can improve account hygiene,
- a decision is required,
- an approved task was completed,
- a scheduled check found a meaningful change,
- Lumy needs one missing business fact to avoid a bad recommendation.

Do not ping when:

- the finding is low-confidence,
- there are many minor issues with no clear next step,
- a metric changed but no action follows,
- the update is just "I checked and nothing happened",
- the dashboard already contains the information and no action is needed.

When nothing important happens, weekly summary is enough.

## 8. Approval policy

### MVP

All external changes require Marek approval:

- Google Ads,
- Meta Ads,
- GTM,
- GA4,
- Slack/email sent to real client,
- any budget, bid, campaign, tracking, creative, or account write.

The customer can see simplified approvals later, but the MVP approval layer is Marek.

### Approval choices

Supported commands:

- `approve latest`
- `reject latest`
- `edit latest: ...`
- `why`
- `status`
- `schedule weekly`
- `pause schedule`
- `show history`

### Approval output

Every approved action must create:

- approval record,
- execution record,
- verification record,
- history log,
- client-facing message if the customer should be notified.

## 9. First message scenarios

### Scenario A - after setup

```text
I have enough access to start watching the account.

First I will check the account for the biggest bottleneck: measurement, wasted spend, campaign structure, landing page, creative, or missing business context.
```

### Scenario B - first audit completed

```text
I found the most important bottleneck in the account.

[Selected bottleneck in plain business language.]

Reply `approve latest` and I will prepare the next step.
```

### Scenario C - tracking blocker

```text
I found a tracking problem.

Right now we cannot reliably see which ads create purchases or leads, so the platforms may optimize toward the wrong traffic.

I recommend repairing the conversion measurement first. I will prepare the tag/trigger changes and test the event after implementation.

Reply `approve latest` to continue.
```

Operator details:

- show exact missing tag/event/trigger if known,
- show GTM/GA4/Google Ads source evidence,
- block budget/ROAS recommendations until verified.

### Scenario D - irrelevant search terms

```text
I found search traffic that does not match the business.

These searches are unlikely to become customers, so keeping them active can waste budget.

I recommend excluding the obvious irrelevant terms first. I grouped them so this stays easy to review.

Reply `approve latest` to exclude them.
```

Operator details:

- show grouped terms,
- show spend/clicks/conversions if available,
- never include hundreds of raw rows in the Slack message.

### Scenario E - spend without result

```text
I found spend that is not creating a visible business result.

Before we let this continue, I want to check whether this is a tracking issue or a campaign issue.

I recommend reviewing this campaign before it spends more.

Reply `approve latest` and I will prepare the next step.
```

### Scenario F - landing page issue

```text
I found a page issue that can make paid traffic less effective.

People arriving from ads do not get a clear next step quickly enough, so some of the budget may be lost before they convert.

I recommend fixing the main call to action first.
```

### Scenario G - creative fatigue

```text
I found signs that the ads may be getting tired.

The same people are likely seeing similar creatives too often, which can make the campaign less efficient.

I recommend preparing new creative angles before performance drops further.
```

### Scenario H - execution completed

```text
Done.

I made the approved change and logged it in History. I will watch the next results before recommending the next move.
```

### Scenario I - needs one fact

```text
I need one business detail before I recommend the next change.

Which conversion matters most right now: purchases, leads, registrations, or another action?

Once I know that, I can avoid optimizing toward the wrong goal.
```

### Scenario J - weekly summary

```text
This week's account check is complete.

Tracking is stable. I found one small budget leak and one creative issue worth watching. No urgent action is needed today.

I will keep monitoring and only interrupt you if something needs a decision.
```

## 10. Recurring cadence

Suggested starting cadence:

- daily: tracking health, disapproved ads, major spend anomalies,
- every 72h: spend without business result, search terms, campaign pacing,
- weekly: landing page issues, campaign structure, creative fatigue, new opportunities,
- monthly: broader account health review and strategy reset.

The cadence should come from `data/task-taxonomy.json`, but Slack should compress recurring outputs into the few issues that matter.

If a recurring run finds 30 issues, Lumy should not send 30 issues. It should select:

1. one blocker,
2. one safe immediate improvement,
3. one thing to watch.

## 11. Dashboard boundary

The dashboard is not where daily work happens.

The dashboard should contain:

- Workspace setup,
- Integrations,
- editable Context,
- History.

The dashboard should not contain:

- main audit scorecard,
- fix queue,
- taskboard,
- dense source drill-down,
- operational cockpit,
- client-facing chat.

If Lumy needs to reference the dashboard, use it as a log/details fallback:

> I logged the details in History.

Not:

> Open the dashboard to manage these tasks.

## 12. Implementation contract

The first implementation should not try to solve all provider writes.

Build this sequence:

1. Bottleneck selector that ranks candidate findings across tracking, wasted spend, campaign structure, landing page, creative, missing context, and stable account.
2. Message builder for client mode and operator mode.
3. Mock scenarios from section 9.
4. Approval parser for the commands in section 8.
5. Action proposal record with payload from section 5.
6. History log write.
7. Slack command loop on mock data.
8. Connect message builder to real audit/context/task taxonomy.
9. Then connect execution adapters.

Acceptance criteria:

- a user can run an audit and receive one clear Slack next step selected by bottleneck priority, not by a hardcoded scenario,
- `approve latest` creates an approval record,
- execution can be `auto_execute`, `assisted_execute`, or `manual_execute`,
- History shows what Lumy proposed, who approved, what happened, and verification status,
- the customer-facing message has no unnecessary jargon,
- operator mode contains enough technical detail for Marek to approve safely.

## 13. Non-goals

Not now:

- multi-channel automation across every messenger,
- long reports,
- public viral audit product,
- full pricing,
- full autonomous execution without Marek,
- rebuilding the dashboard,
- making the panel a task manager,
- optimizing every check in the taxonomy at once.

The MVP should first prove that Lumy can communicate like a trusted performance operator: short, useful, proactive, approval-safe, and grounded in real account context.
