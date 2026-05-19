const ADS_SOURCES = [
  { key: "google_ads", provider: "google", label: "Google Ads" },
  { key: "meta_ads", provider: "meta", label: "Meta Ads" },
];

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function asBoolean(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (["true", "yes", "1", "connected", "ready", "completed"].includes(value.toLowerCase())) return true;
    if (["false", "no", "0", "disconnected", "pending"].includes(value.toLowerCase())) return false;
  }
  return fallback;
}

function providerFromObject(value, provider) {
  if (!value || typeof value !== "object") return {};
  if (value[provider] && typeof value[provider] === "object") return value[provider];
  if (value.providers?.[provider] && typeof value.providers[provider] === "object") return value.providers[provider];
  if (value.platforms?.[provider] && typeof value.platforms[provider] === "object") return value.platforms[provider];
  if (value.adPlatforms?.[provider] && typeof value.adPlatforms[provider] === "object") return value.adPlatforms[provider];
  if (Array.isArray(value.providers)) {
    return value.providers.find((item) => item?.provider === provider || item?.platform === provider || item?.key === provider) || {};
  }
  return {};
}

function accountsFrom(value, provider) {
  if (!value || typeof value !== "object") return [];
  const scoped = providerFromObject(value, provider);
  const raw = Array.isArray(scoped?.accounts)
    ? scoped.accounts
    : Array.isArray(value.accounts)
      ? value.accounts
      : Array.isArray(value.data)
        ? value.data
        : [];
  return raw.filter((account) => {
    if (!account?.provider && !account?.platform) return true;
    return account.provider === provider || account.platform === provider;
  });
}

function selectedAccountsCount(accounts) {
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
} = {}) {
  const configured = Boolean(bridgeStatus?.configured);
  const source = configured ? (bridgeStatus.mode || "flyweel") : "not_configured";
  const providers = {};

  for (const sourceConfig of ADS_SOURCES) {
    const setup = providerFromObject(setupStatus, sourceConfig.provider);
    const accountScope = providerFromObject(accountStatus, sourceConfig.provider);
    const connection = providerFromObject(connectionStatus, sourceConfig.provider);
    const accounts = accountsFrom(accountStatus, sourceConfig.provider);

    const totalAccounts = asNumber(firstDefined(
      setup.totalAccounts,
      setup.total_accounts,
      accountScope.totalAccounts,
      accountScope.total_accounts,
      accounts.length,
    ), 0);
    const selectedAccountCount = asNumber(firstDefined(
      setup.selectedAccounts,
      setup.selected_account_count,
      setup.selectedAccountCount,
      accountScope.selectedAccounts,
      accountScope.selected_account_count,
      accountScope.selectedAccountCount,
      selectedAccountsCount(accounts),
    ), 0);
    const connected = asBoolean(firstDefined(
      setup.connected,
      connection.connected,
      accountScope.connected,
      totalAccounts > 0 ? true : undefined,
    ), false);
    const syncStatus = cleanString(firstDefined(
      setup.syncStatus,
      setup.sync_status,
      accountScope.syncStatus,
      accountScope.sync_status,
    ));
    const lastSync = cleanString(firstDefined(
      setup.lastSync,
      setup.last_sync,
      setup.lastSyncAt,
      accountScope.lastSync,
      accountScope.last_sync,
      accountScope.lastSyncAt,
    ));
    const readable = connected && selectedAccountCount > 0;
    const missing = [];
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

  const readableSources = Object.values(providers).filter((provider) => provider.readable);
  return {
    kind: "ads_readiness",
    source,
    configured,
    runtime_available: configured && !runtimeError,
    runtime_error: runtimeError || null,
    active_ads_provider: providerStatus,
    full_audit_ready: readableSources.length > 0,
    readable_sources: readableSources.map((provider) => provider.label),
    providers,
    write_policy: "read_only",
  };
}
