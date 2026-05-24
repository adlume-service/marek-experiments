interface AdsSource {
  key: string;
  provider: string;
  label: string;
}

interface StatusInput {
  setupStatus?: Record<string, unknown>;
  accountStatus?: Record<string, unknown>;
  connectionStatus?: Record<string, unknown>;
  bridgeStatus?: Record<string, unknown>;
  providerStatus?: Record<string, unknown>;
  runtimeError?: string;
}

interface ProviderReadiness {
  key: string;
  provider: string;
  label: string;
  connected: boolean;
  readable: boolean;
  selected_account_count: number;
  total_accounts: number;
  last_sync: string | null;
  sync_status: string | null;
  status_label: string;
  action_label: string;
  missing: string[];
  source: string;
  connect_url_available: boolean;
  write_policy: string;
}

export interface AdsReadiness {
  kind: "ads_readiness";
  source: string;
  configured: boolean;
  runtime_available: boolean;
  runtime_error: string | null;
  active_ads_provider: Record<string, unknown>;
  full_audit_ready: boolean;
  readable_sources: string[];
  providers: Record<string, ProviderReadiness>;
  write_policy: string;
}

const ADS_SOURCES: AdsSource[] = [
  { key: "google_ads", provider: "google", label: "Google Ads" },
  { key: "meta_ads",   provider: "meta",   label: "Meta Ads" },
];

function cleanString(value: unknown, fallback = ""): string {
  const cleaned = String(value ?? "").trim();
  return cleaned || fallback;
}

function firstDefined(...values: unknown[]): unknown {
  return values.find((v) => v !== undefined && v !== null && v !== "");
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (["true", "yes", "1", "connected", "ready", "completed"].includes(value.toLowerCase())) return true;
    if (["false", "no", "0", "disconnected", "pending"].includes(value.toLowerCase())) return false;
  }
  return fallback;
}

function providerFromObject(value: unknown, provider: string): Record<string, unknown> {
  if (!value || typeof value !== "object") return {};
  const obj = value as Record<string, unknown>;
  if (obj[provider] && typeof obj[provider] === "object") return obj[provider] as Record<string, unknown>;
  const providers = obj.providers as Record<string, unknown> | unknown[];
  if (providers && !Array.isArray(providers) && typeof providers === "object") {
    const prov = (providers as Record<string, unknown>)[provider];
    if (prov && typeof prov === "object") return prov as Record<string, unknown>;
  }
  const platforms = (obj.platforms as Record<string, unknown>)?.[provider];
  if (platforms && typeof platforms === "object") return platforms as Record<string, unknown>;
  const adPlatforms = (obj.adPlatforms as Record<string, unknown>)?.[provider];
  if (adPlatforms && typeof adPlatforms === "object") return adPlatforms as Record<string, unknown>;
  if (Array.isArray(providers)) {
    const found = (providers as Record<string, unknown>[]).find(
      (item) => item?.provider === provider || item?.platform === provider || item?.key === provider,
    );
    return found ?? {};
  }
  return {};
}

function accountsFrom(value: unknown, provider: string): Record<string, unknown>[] {
  if (!value || typeof value !== "object") return [];
  const scoped = providerFromObject(value, provider);
  const obj = value as Record<string, unknown>;
  const raw = Array.isArray(scoped?.accounts)
    ? (scoped.accounts as Record<string, unknown>[])
    : Array.isArray(obj.accounts)
      ? (obj.accounts as Record<string, unknown>[])
      : Array.isArray(obj.data)
        ? (obj.data as Record<string, unknown>[])
        : [];
  return raw.filter((account) => {
    if (!account?.provider && !account?.platform) return true;
    return account.provider === provider || account.platform === provider;
  });
}

function selectedAccountsCount(accounts: Record<string, unknown>[]): number {
  return accounts.filter((account) => {
    if (account?.selected !== undefined) return Boolean(account.selected);
    if (account?.isSelected !== undefined) return Boolean(account.isSelected);
    if (account?.is_selected !== undefined) return Boolean(account.is_selected);
    return false;
  }).length;
}

export function normalizeAdsIntegrationReadiness({
  setupStatus = {},
  accountStatus = {},
  connectionStatus = {},
  bridgeStatus = {},
  providerStatus = {},
  runtimeError = "",
}: StatusInput = {}): AdsReadiness {
  const configured = Boolean((bridgeStatus as Record<string, unknown>)?.configured);
  const source = configured
    ? (cleanString((bridgeStatus as Record<string, unknown>).mode) || "flyweel")
    : "not_configured";
  const providers: Record<string, ProviderReadiness> = {};

  for (const sourceConfig of ADS_SOURCES) {
    const setup = providerFromObject(setupStatus, sourceConfig.provider);
    const accountScope = providerFromObject(accountStatus, sourceConfig.provider);
    const connection = providerFromObject(connectionStatus, sourceConfig.provider);
    const accounts = accountsFrom(accountStatus, sourceConfig.provider);

    const totalAccounts = asNumber(firstDefined(
      setup.totalAccounts, setup.total_accounts,
      accountScope.totalAccounts, accountScope.total_accounts,
      accounts.length,
    ), 0);

    const selectedAccountCount = asNumber(firstDefined(
      setup.selectedAccounts, setup.selected_account_count, setup.selectedAccountCount,
      accountScope.selectedAccounts, accountScope.selected_account_count, accountScope.selectedAccountCount,
      selectedAccountsCount(accounts),
    ), 0);

    const connected = asBoolean(firstDefined(
      setup.connected,
      connection.connected,
      accountScope.connected,
      totalAccounts > 0 ? true : undefined,
    ), false);

    const syncStatus = cleanString(firstDefined(
      setup.syncStatus, setup.sync_status,
      accountScope.syncStatus, accountScope.sync_status,
    ));

    const lastSync = cleanString(firstDefined(
      setup.lastSync, setup.last_sync, setup.lastSyncAt,
      accountScope.lastSync, accountScope.last_sync, accountScope.lastSyncAt,
    ));

    const readable = connected && selectedAccountCount > 0;
    const missing: string[] = [];
    if (!configured) missing.push("flyweel_runtime");
    if (configured && !connected) missing.push("oauth_connection");
    if (connected && selectedAccountCount < 1) missing.push("selected_account");

    let statusLabel = "Not configured";
    let actionLabel = "Configure Flyweel MCP";

    if (runtimeError) {
      statusLabel = "Status unavailable";
      actionLabel = "Check MCP runtime";
    } else if (readable) {
      statusLabel = `Connected · ${selectedAccountCount} account${selectedAccountCount === 1 ? "" : "s"}`;
      actionLabel = "Ready for full audit";
    } else if (connected) {
      statusLabel = "Connected · no account selected";
      actionLabel = "Select account in Flyweel";
    } else if (configured) {
      statusLabel = "Connect required";
      actionLabel = "Connect in Flyweel";
    }

    providers[sourceConfig.key] = {
      key: sourceConfig.key,
      provider: sourceConfig.provider,
      label: sourceConfig.label,
      connected,
      readable,
      selected_account_count: selectedAccountCount,
      total_accounts: totalAccounts,
      last_sync: lastSync || null,
      sync_status: syncStatus || null,
      status_label: statusLabel,
      action_label: actionLabel,
      missing,
      source,
      connect_url_available: configured && !connected,
      write_policy: "read_only",
    };
  }

  const readableSources = Object.values(providers).filter((p) => p.readable);

  return {
    kind: "ads_readiness",
    source,
    configured,
    runtime_available: configured && !runtimeError,
    runtime_error: runtimeError || null,
    active_ads_provider: providerStatus as Record<string, unknown>,
    full_audit_ready: readableSources.length > 0,
    readable_sources: readableSources.map((p) => p.label),
    providers,
    write_policy: "read_only",
  };
}
