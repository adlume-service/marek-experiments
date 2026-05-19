# Provider Inventory - Live Google Ads / Meta Ads

> Date: 2026-05-11
> Status: local code boundary ready, credentials not configured

## Google Ads

Adapter:

- `google_ads_api_readonly`

Required configuration:

- `LUMY_GOOGLE_ADS_CUSTOMER_ID`
- `LUMY_GOOGLE_ADS_DEVELOPER_TOKEN`
- Either `LUMY_GOOGLE_ADS_ACCESS_TOKEN` for short-lived local tests or:
  - `LUMY_GOOGLE_ADS_REFRESH_TOKEN`
  - `LUMY_GOOGLE_ADS_CLIENT_ID`
  - `LUMY_GOOGLE_ADS_CLIENT_SECRET`

Optional:

- `LUMY_GOOGLE_ADS_LOGIN_CUSTOMER_ID`
- `LUMY_GOOGLE_ADS_API_VERSION`
- `LUMY_GOOGLE_ADS_CURRENCY`
- `LUMY_GOOGLE_ADS_GAQL`

Read endpoint:

- `POST https://googleads.googleapis.com/{version}/customers/{customerId}/googleAds:search`

Default query:

- Campaign-level spend, clicks, impressions, and conversions for the last 14 days.

Headers:

- `Authorization: Bearer <access token>`
- `developer-token: <developer token>`
- Optional `login-customer-id`

Write capability:

- None.

## Meta Ads

Adapter:

- `meta_marketing_api_readonly`

Required configuration:

- `LUMY_META_ADS_ACCOUNT_ID`
- `LUMY_META_ADS_ACCESS_TOKEN`

Optional:

- `LUMY_META_GRAPH_VERSION`
- `LUMY_META_ADS_DATE_PRESET`
- `LUMY_META_ADS_CURRENCY`

Read endpoints:

- `GET https://graph.facebook.com/{version}/{act_account_id}?fields=currency`
- `GET https://graph.facebook.com/{version}/{act_account_id}/insights`

Default insights:

- Campaign-level spend, impressions, clicks, and actions for `last_14d`.

Write capability:

- None.

## Runtime Behavior

Priority:

1. Use live API adapter if required live env is configured.
2. Otherwise use manual snapshot adapter if snapshot path is configured.
3. Otherwise return `requested_not_connected` with explicit missing fields.

Output:

- Normalized `provider_evidence` with `claims`, `metrics`, `top_campaigns`, `missing_fields`, and `source_type`.
