# Provider Go/No-Go - Live Google Ads / Meta Ads

> Date: 2026-05-11
> Decision: PARTIAL GO

## Decision

PARTIAL GO for local read-only adapter code.

NO-GO for production provider configuration until credentials, app setup, and Cloud Run secret deployment are explicitly approved.

## Evidence

- Local Google Ads read-only adapter maps API campaign rows into the existing provider evidence shape.
- Local Meta Ads read-only adapter maps campaign insights into the existing provider evidence shape.
- `/api/providers/status` can expose whether live adapters are configured without exposing secret values.
- Tests cover mocked Google Ads and Meta Ads API responses.

## Still Blocked

- Google Ads OAuth client / refresh token / developer token setup.
- Meta app / access token / ad account permission setup.
- GCP Secret Manager secret creation.
- Cloud Run deploy with provider secrets.
- First real account read.

## Required Approval Before Next Write

Approve one of:

1. `LOCAL AUTH TEST`: configure local `.env` with real provider credentials and run one local read-only audit.
2. `PROD SECRET SETUP`: create GCP Secret Manager secrets and deploy Cloud Run after local proof.

No ad-account writes are part of either option.
