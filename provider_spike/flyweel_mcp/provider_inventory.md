# Provider Inventory - Flyweel MCP

> Date: 2026-05-11
> Status: selected as primary ads evidence provider path for MVP

## MCP Tools Seen

Read/setup:

- `get_setup_status`
- `get_connection_status`
- `list_ad_accounts`
- `get_sync_status`

Account actions:

- `connect_ad_platform`
- `select_ad_accounts`
- `trigger_sync`

Analytics:

- `query_metrics`

## Supported Providers

- Google Ads
- Meta Ads
- TikTok Ads

## Metrics Available

Core ads metrics include:

- spend
- impressions
- clicks
- conversions
- reach
- ctr
- cpc
- cpm
- conversion_rate
- cost_per_conversion

Extended metrics are also available, including leads, purchases, purchase ROAS, video metrics, and Google-specific conversion/value metrics.

## Dimensions Available

Ads dimensions include:

- channel
- account
- campaign
- campaign_id
- campaign_status
- objective
- currency
- date
- week
- month

## MVP Query Shape

Default Lumy full-audit query:

```json
{
  "dataSource": "ads",
  "metrics": ["spend", "impressions", "clicks", "conversions", "ctr", "cpc", "cost_per_conversion", "purchase_roas", "leads", "purchases"],
  "dimensions": ["channel", "account", "campaign", "campaign_id", "objective", "currency"],
  "dateRange": { "preset": "last_14_days" },
  "orderBy": { "column": "spend", "direction": "desc" },
  "limit": 50
}
```

## Runtime Gap

The MCP is available to Codex in this session.

The Node app now has a generic runtime bridge client:

- `LUMY_FLYWEEL_BRIDGE_URL`
- `LUMY_FLYWEEL_BRIDGE_TOKEN`

Expected contract:

```http
POST {LUMY_FLYWEEL_BRIDGE_URL}
Authorization: Bearer {LUMY_FLYWEEL_BRIDGE_TOKEN}
Content-Type: application/json
```

Body:

```json
{
  "queries": [
    {
      "dataSource": "ads",
      "metrics": ["spend"],
      "dateRange": { "preset": "last_14_days" }
    }
  ]
}
```

Response:

- same shape as Flyweel MCP `query_metrics`.

Production still needs an actual bridge endpoint/token before Cloud Run can use Flyweel data.
