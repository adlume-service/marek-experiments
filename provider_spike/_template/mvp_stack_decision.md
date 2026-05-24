# MVP Stack Decision

> Data:
> Owner:
> Status: draft / approved / rejected

## 1. Decision

Chosen May MVP stack:

-

Decision:

- Concierge v0 only / Provider-backed v1 / Pause provider path

## 2. What We Use

| Layer | Choice | Why |
|---|---|---|
| Intake |  |  |
| Data ingest |  |  |
| Audit engine |  |  |
| LLM plan generation |  |  |
| Approval-loop |  |  |
| Notification |  |  |
| Provider(s) |  |  |

## 3. What We Do Not Use In May

- Paid provider production plan:
- Own OAuth:
- Auto-write tools:
- Public self-serve:
- Full MCP tier:

## 4. Required Approvals Before Use

```text
Paid provider:
TAK / NIE

Provider OAuth:
TAK / NIE

External tester contact:
TAK / NIE

Cloud deploy / secrets:
TAK / NIE

Any auto-write:
TAK / NIE
```

Default if blank: `NIE`.

## 5. Fallback

If provider-backed path blocks the first 5 audits:

- use CSV/manual export,
- keep human-in-loop,
- run Day 1 audit from `audits/_template/`,
- revisit provider stack after real user decisions.
