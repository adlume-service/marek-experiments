# Repo Guide — AdLume Vision MVP

This document is the single source of truth for working in this codebase. Read it before writing any code.

---

## What this project is

Lumy is a proactive AI performance marketing operator. The primary interface is **Slack**, not the dashboard. The dashboard handles setup, integrations, editable context, and history only.

User flow: enter website URL → connect Google/Meta Ads → review context in dashboard → interact with Lumy via Slack.

---

## Running locally

```bash
npm install --cache /tmp/adlume-npm-cache
npm run dev
```

App runs at **http://127.0.0.1:5187/** (not 3000).

```bash
npm run build       # production build
npm run lint        # ESLint
npm run check       # custom checks
curl -s http://127.0.0.1:5187/api/health
```

Copy `.env.example` to `.env` before first run. Without API keys the app uses deterministic fallback audits.

---

## Tech stack

| Layer | Tool | Version |
|---|---|---|
| Framework | Next.js App Router | 15.3.2 |
| UI | React | 19 |
| Language | TypeScript | 5 (strict) |
| Styling | Tailwind CSS | 4.1 + custom CSS |
| Class merging | clsx | 2.1.1 |
| Fonts | Figtree (primary), Inter (fallback) | Google Fonts via `next/font` |
| Linting | ESLint | 9 (Next.js config) |
| LLM | OpenAI (primary) / Anthropic (fallback) | via env |

No ORM, no test framework, no state management library.

---

## Project structure

```
app/                    # Next.js App Router — pages and API routes
  layout.tsx            # Root layout, font setup, metadata
  page.tsx              # Home page (URL entry + integration panel)
  globals.css           # Global styles (62k lines — design system)
  workspace/            # Workspace section (context, integrations, history)
  audit/[id]/           # Dynamic audit detail page
  api/                  # API route handlers (see below)

components/             # React components, grouped by feature
  audit/                # AuditWorkbench, PlanView, ScoreGauge, SectionGrid, SourceTabs
  board/                # TaskBoard, TaskCard, TaskModal
  chat/                 # FloatingChat
  home/                 # IntegrationPanel, UrlForm
  layout/               # BrandScene, Header, OfficeSidebar
  loading/              # LumyOperatingOverlay
  watch/                # WatchReport
  workspace/            # ChannelSelector, ContextDocument

lib/                    # Shared logic
  types.ts              # All TypeScript types
  utils.ts              # Helpers
  storage.ts            # Storage abstraction
  audit.ts              # Audit generation logic
  providers/            # Provider adapters (GTM, Pipedream, AdWeave, etc.)

data/                   # Static JSON data
  task-taxonomy.json    # Task definitions for Google/Meta audit
  audit-task-catalog.json

data-base/              # Knowledge base (not code)
  decisions/            # Architecture decision records
  guides/               # Operating guides
  providers/            # Provider docs
  roadmap/              # Product roadmap
  specs/                # Feature specs

demo/state/             # Runtime artifacts (gitignored)
  audits/               # Generated audit JSON files
  latest_audit.json     # Most recent audit

public/                 # Static assets served at root
assets/                 # Internal static assets
styles.css              # Secondary design system CSS (8.2k lines)
```

---

## API routes

| Route | File | Purpose |
|---|---|---|
| `GET /api/health` | `app/api/health/route.ts` | Health check |
| `POST /api/audit` | `app/api/audit/route.ts` | Run audit |
| `GET /api/audit/[id]` | `app/api/audit/[id]/route.ts` | Fetch audit by ID |
| `GET /api/context` | `app/api/context/route.ts` | Context document |
| `GET /api/providers` | `app/api/providers/route.ts` | Provider status |
| `POST /api/providers/gtm` | `app/api/providers/gtm/route.ts` | GTM operations |
| `GET /api/integrations/status` | `app/api/integrations/status/route.ts` | Integration readiness |
| `POST /api/tasks/run` | `app/api/tasks/run/route.ts` | Execute task |
| `POST /api/tasks/update` | `app/api/tasks/update/route.ts` | Update task state |
| `GET /api/watch` | `app/api/watch/route.ts` | Monitoring ops |

All routes use Next.js App Router `route.ts` convention with named exports (`GET`, `POST`, etc.).

---

## How to write styles

### Rule: Tailwind first, custom CSS second

1. **Use Tailwind utility classes** for layout, spacing, typography, and color.
2. **Use custom design tokens** (defined in `tailwind.config.ts`) — never hardcode raw hex values.
3. **Add new component-scoped styles** in `app/globals.css` only when Tailwind utilities are insufficient.
4. **Do not create new CSS files** — `app/globals.css` is the one place for non-Tailwind CSS.
5. `styles.css` at the root is a legacy file — do not add to it.

### Design tokens (Tailwind colors)

```
night       #151516   — primary background
night-2     #1d1d1f   — secondary background
chartreuse  #86ff1d   — primary accent (CTAs, active states)
lemon       #e8ff0d   — secondary accent
blue-soft   #b8ddff   — info / soft highlight
muted       #b8b8b8   — secondary text
muted-2     #808287   — tertiary text
danger      #ff6b5f   — errors / destructive actions
```

### Fonts

```
font-figtree    — primary UI font (headings, body)
font-inter      — secondary / fallback
```

### Shadows and backgrounds

```
shadow-panel      — elevated cards / panels
shadow-bar        — floating bars
bg-night-gradient — dark gradient background
```

---

## How to write code

### TypeScript

- **Strict mode is on.** No `any` without a comment explaining why.
- All shared types live in [lib/types.ts](lib/types.ts). Add new types there, not inline.
- Use `import type` for type-only imports.
- Path alias `@/` maps to the repo root — use it for all non-relative imports.

```ts
// good
import { AuditResult } from "@/lib/types";
import { cn } from "@/lib/utils";

// avoid
import { AuditResult } from "../../lib/types";
```

### React / Next.js components

- All components are `.tsx` files in the matching `components/<feature>/` directory.
- Default export for the component, named exports for sub-components if needed.
- Server Components by default — only add `"use client"` when the component needs browser APIs, event handlers, or hooks.
- Use `clsx` (via a `cn` helper in `lib/utils.ts`) for conditional class names.
- No inline styles. No CSS modules. Tailwind only.

```tsx
// component skeleton
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
}

export default function MyComponent({ className }: Props) {
  return (
    <div className={cn("bg-night-2 rounded-xl p-4", className)}>
      ...
    </div>
  );
}
```

### API routes

- One file per route at `app/api/<resource>/route.ts`.
- Use named exports `GET`, `POST`, etc.
- Return `Response` or `NextResponse` — never throw unhandled errors to the client.
- All provider writes must go through the Action Registry with approval gate (see operating model docs).

```ts
// route skeleton
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    // ...
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
```

### Provider adapters

New provider integrations go in `lib/providers/`. Follow the existing adapter pattern in `lib/providers/ads-provider.ts` and register the new adapter in `lib/providers/registry.ts`.

---

## Important documents

| Document | Location | Purpose |
|---|---|---|
| Agency Operator MVP handoff | [docs/AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md](docs/AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md) | Current MVP scope and decisions |
| Slack operating model | [LUMY_SLACK_OPERATING_MODEL_2026-05-20.md](LUMY_SLACK_OPERATING_MODEL_2026-05-20.md) | How Lumy communicates via Slack |
| Provider spike matrix | [PROVIDER_SPIKE_MATRIX_2026-05-10.md](PROVIDER_SPIKE_MATRIX_2026-05-10.md) | Integration feasibility matrix |
| API inventory | [docs/api-inventory.md](docs/api-inventory.md) | All API endpoints |
| Incidents | [docs/INCIDENTS.md](docs/INCIDENTS.md) | Incident log |
| Architecture decisions | [data-base/decisions/](data-base/decisions/) | ADRs |
| Product roadmap | [data-base/roadmap/](data-base/roadmap/) | Roadmap files |
| Feature specs | [data-base/specs/](data-base/specs/) | Detailed specs |
| Operating guides | [data-base/guides/](data-base/guides/) | Ops runbooks |
| Task taxonomy | [data/task-taxonomy.json](data/task-taxonomy.json) | Google/Meta audit task catalog |

---

## Git workflow

`main` is the stable branch — never commit directly to it.

```bash
# 1. always start from an up-to-date main
git checkout main
git pull origin main

# 2. create a feature branch
git checkout -b your-feature-name

# 3. work, commit freely on your branch

# 4. push and open a PR targeting main
git push -u origin your-feature-name
gh pr create --base main
```

Changes land in `main` only through a merged PR. No direct pushes.

---

## Key constraints

- **Every external provider write requires approval.** No adapter may execute a change without going through the Action Registry → approval gate → verification → log flow.
- **Client-facing messages must explain business impact in plain language.** No performance jargon.
- **Slack is the primary surface.** Dashboard UI is setup/config only.
- **One insight per proactive Lumy message** — no dashboard dumps.
- **All writes require Marek approval** in the pilot phase.
