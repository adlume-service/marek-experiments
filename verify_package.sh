#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MANIFEST="$ROOT_DIR/PACKAGE_MANIFEST.json"

fail() {
  printf 'FAIL: %s\n' "$1" >&2
  exit 1
}

require_file() {
  local rel="$1"
  test -f "$ROOT_DIR/$rel" || fail "missing file: $rel"
}

command -v jq >/dev/null 2>&1 || fail "jq is required"

jq empty "$MANIFEST"

jq -e '
  .status == "v2_agency_operator_handoff_ready"
  and (.blocking_gate | type == "string")
  and (.blocking_gate | length > 0)
' "$MANIFEST" >/dev/null || fail "manifest must describe v2 agency operator handoff"

while IFS= read -r rel; do
  require_file "$rel"
done < <(jq -r '.source_mockup_files[], .required_documents[], .audit_template_files[], .provider_spike_template_files[]' "$MANIFEST")

while IFS= read -r rel; do
  require_file "$rel"
  jq empty "$ROOT_DIR/$rel"
done < <(jq -r '.json_files_to_validate[]' "$MANIFEST")

CSV_FILE="$ROOT_DIR/audits/_template/ads_export.csv"
require_file "audits/_template/ads_export.csv"

expected_count="$(jq '.ads_export_required_columns | length' "$MANIFEST")"
actual_count="$(head -n 1 "$CSV_FILE" | awk -F',' '{print NF}')"
test "$actual_count" = "$expected_count" || fail "ads_export.csv header has $actual_count columns, expected $expected_count"

unique_count="$(head -n 1 "$CSV_FILE" | tr ',' '\n' | sort -u | wc -l | tr -d ' ')"
test "$unique_count" = "$expected_count" || fail "ads_export.csv header has duplicate or unexpected columns"

while IFS= read -r col; do
  head -n 1 "$CSV_FILE" | tr ',' '\n' | grep -Fxq "$col" || fail "ads_export.csv missing required column: $col"
done < <(jq -r '.ads_export_required_columns[]' "$MANIFEST")

ALLOWLIST="$ROOT_DIR/provider_spike/_template/read_tools_allowlist.json"
jq -e '
  .default_deny == true
  and (.allowed_tools | length == 0)
  and .max_allowed_tier == "approval_gated_write"
  and .approval_required_before_use == true
  and (.candidate_tools_to_review[0].execution_mode | type == "string")
  and .candidate_tools_to_review[0].requires_marek_approval == true
  and .required_kill_switches.token_revoke_path_known == false
  and .required_kill_switches.endpoint_rotate_path_known == false
  and .required_kill_switches.paid_plan_cancel_path_known == false
' "$ALLOWLIST" >/dev/null || fail "provider allowlist is not v2 approval-gated safe"

printf 'OK: AdLume Vision MVP package verified.\n'
