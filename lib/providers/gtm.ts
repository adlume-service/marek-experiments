const GTM_RESOURCE_TO_TOOL: Record<string, string> = {
  tag: "gtm_tag",
  trigger: "gtm_trigger",
  variable: "gtm_variable",
  built_in_variable: "gtm_built_in_variable",
  gtag_config: "gtm_gtag_config",
  workspace: "gtm_workspace",
  version: "gtm_version",
};

const GTM_RESOURCE_OPERATIONS: Record<string, string[]> = {
  tag:               ["list", "get", "create", "update", "remove", "revert"],
  trigger:           ["list", "get", "create", "update", "remove", "revert"],
  variable:          ["list", "get", "create", "update", "remove", "revert"],
  built_in_variable: ["list", "create", "revert"],
  gtag_config:       ["list", "get", "create", "update", "remove"],
  workspace:         ["list", "get", "create", "update", "remove", "getStatus", "sync", "quickPreview", "createVersion", "resolveConflict"],
  version:           ["live", "get", "publish", "setLatest", "update", "remove", "undelete"],
};

const REGISTRY_ACTION_TO_GTM_OPERATION: Record<string, { resource: string; operation: string }> = {
  gtm_list_workspace:            { resource: "workspace", operation: "list" },
  gtm_create_conversion_tag:     { resource: "tag",       operation: "create" },
  gtm_create_trigger:            { resource: "trigger",   operation: "create" },
  gtm_publish_container_version: { resource: "version",   operation: "publish" },
};

export interface GtmRequest {
  action_id?: string;
  resource?: string;
  operation?: string;
  action?: string;
  accountId?: string;
  account_id?: string;
  containerId?: string;
  container_id?: string;
  workspaceId?: string;
  workspace_id?: string;
  entityId?: string;
  entity_id?: string;
  tagId?: string;
  triggerId?: string;
  variableId?: string;
  gtagConfigId?: string;
  containerVersionId?: string;
  fingerprint?: string;
  createOrUpdateConfig?: Record<string, unknown>;
  config?: Record<string, unknown>;
  page?: number;
  itemsPerPage?: number;
  items_per_page?: number;
  execute?: boolean;
  dry_run?: boolean;
  dryRun?: boolean;
  approval_phrase?: string;
  confirm?: string;
  confirmation?: string;
  requested_by?: string;
  source?: string;
  body?: Record<string, unknown>;
}

export interface GtmResult {
  ok: boolean;
  platform?: string;
  adapter?: string;
  status?: string;
  generated_at?: string;
  resource?: string;
  operation?: string;
  risk_tier?: string;
  requires_approval?: boolean;
  approval_phrase?: string;
  execution_mode?: string;
  executed?: boolean;
  write_policy?: string;
  required_confirmation?: string;
  required_executor?: string;
  data?: unknown;
  result?: unknown;
  error?: string;
  errors?: string[];
  request?: Record<string, unknown>;
  capability?: Record<string, unknown>;
  diff?: Record<string, unknown>;
  verification?: string[];
  manual_fallback?: string;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function cleanString(value: unknown = ""): string {
  return String(value ?? "").trim();
}

function compactObject(value: Record<string, unknown> = {}): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined && item !== null && item !== ""),
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function snakeCase(value: unknown = ""): string {
  return String(value ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

function isReadOperation(resource: string, operation: string): boolean {
  return ["list", "get", "live", "getStatus"].includes(operation)
    || (resource === "workspace" && operation === "quickPreview");
}

function isPublishOperation(resource: string, operation: string): boolean {
  return resource === "version" && operation === "publish";
}

function isRemoveOperation(operation: string): boolean {
  return operation === "remove";
}

function approvalPhraseFor(resource: string, operation: string): string {
  if (isPublishOperation(resource, operation)) return "TAK_GTM_PUBLISH";
  if (isRemoveOperation(operation)) return "TAK_GTM_DELETE";
  if (isReadOperation(resource, operation)) return "";
  return "TAK_GTM_WRITE";
}

function riskTierFor(resource: string, operation: string): string {
  if (["list", "get", "live", "getStatus"].includes(operation)) return "T0";
  if (resource === "workspace" && operation === "quickPreview") return "T1";
  if (resource === "workspace" && operation === "sync") return "T2";
  if (resource === "workspace" && operation === "createVersion") return "T3";
  if (isPublishOperation(resource, operation) || isRemoveOperation(operation)) return "T4";
  if (["create", "update", "revert", "setLatest", "undelete", "resolveConflict"].includes(operation)) return "T3";
  return "T2";
}

function executionModeFor(resource: string, operation: string): string {
  if (["list", "get", "live", "getStatus"].includes(operation)) return "auto_execute";
  if (resource === "workspace" && ["quickPreview", "sync"].includes(operation)) return "auto_execute_after_approval";
  if (isPublishOperation(resource, operation)) return "assisted_execute";
  return "auto_execute_after_approval";
}

function requiresWorkspaceId(resource: string, operation: string): boolean {
  if (resource === "version") return false;
  if (resource === "workspace") return !["create", "list"].includes(operation);
  return true;
}

function requiresEntityId(resource: string, operation: string): boolean {
  if (!["get", "update", "remove", "revert", "publish", "setLatest", "undelete"].includes(operation)) return false;
  return !["workspace", "built_in_variable"].includes(resource);
}

function entityIdField(resource: string): string {
  const map: Record<string, string> = {
    tag: "tagId",
    trigger: "triggerId",
    variable: "variableId",
    gtag_config: "gtagConfigId",
    version: "containerVersionId",
  };
  return map[resource] ?? "";
}

function resourceLabel(resource: string): string {
  return resource.replace(/_/g, " ");
}

function normalizeResourceAndOperation(input: GtmRequest = {}): { resource: string; operation: string } {
  const mapped = REGISTRY_ACTION_TO_GTM_OPERATION[cleanString(input.action_id)];
  const resource = cleanString(input.resource ?? mapped?.resource).toLowerCase();
  const operation = cleanString(input.operation ?? input.action ?? mapped?.operation);
  return { resource, operation };
}

export function listGtmCapabilities(): Array<{ resource: string; operations: string[] }> {
  return Object.entries(GTM_RESOURCE_OPERATIONS).map(([resource, operations]) => ({ resource, operations }));
}

export function listGtmFullCapabilities(): Array<Record<string, unknown>> {
  return Object.entries(GTM_RESOURCE_OPERATIONS).flatMap(([resource, operations]) =>
    operations.map((operation) => {
      const riskTier = riskTierFor(resource, operation);
      const approvalPhrase = approvalPhraseFor(resource, operation);
      return {
        action_id: `gtm_${snakeCase(resource)}_${snakeCase(operation)}`,
        platform: "GTM",
        adapter: "stape_gtm_mcp",
        tool: GTM_RESOURCE_TO_TOOL[resource],
        resource,
        operation,
        risk_tier: riskTier,
        read: ["T0", "T1"].includes(riskTier),
        propose: true,
        dry_run: riskTier !== "T0",
        execute: true,
        verify: true,
        approval_required: Boolean(approvalPhrase),
        approval_phrase: approvalPhrase,
        execution_mode: executionModeFor(resource, operation),
        write_policy: approvalPhrase
          ? "preview_diff_explicit_approval_verify_log"
          : "read_or_preview_no_external_write",
      };
    }),
  );
}

export function normalizeGtmActionRequest(input: GtmRequest = {}): Record<string, unknown> & { errors: string[] } {
  const { resource, operation } = normalizeResourceAndOperation(input);
  const errors: string[] = [];
  if (!GTM_RESOURCE_OPERATIONS[resource]) errors.push(`Unsupported GTM resource: ${resource || "missing"}`);
  if (GTM_RESOURCE_OPERATIONS[resource] && !GTM_RESOURCE_OPERATIONS[resource].includes(operation)) {
    errors.push(`Unsupported GTM ${resource} operation: ${operation || "missing"}`);
  }

  const createOrUpdateConfig = compactObject((input.createOrUpdateConfig ?? input.config ?? {}) as Record<string, unknown>);

  const request = {
    action_id: cleanString(input.action_id),
    resource,
    operation,
    accountId: cleanString(input.accountId ?? input.account_id),
    containerId: cleanString(input.containerId ?? input.container_id),
    workspaceId: cleanString(input.workspaceId ?? input.workspace_id),
    entityId: cleanString(input.entityId ?? input.entity_id ?? input.tagId ?? input.triggerId ?? input.variableId ?? input.gtagConfigId ?? input.containerVersionId),
    fingerprint: cleanString(input.fingerprint),
    createOrUpdateConfig,
    page: input.page,
    itemsPerPage: input.itemsPerPage ?? input.items_per_page,
    execute: input.execute === true,
    dry_run: input.dry_run !== false && input.dryRun !== false,
    approval_phrase: cleanString(input.approval_phrase ?? input.confirm ?? input.confirmation),
    requested_by: cleanString(input.requested_by ?? input.source ?? "operator"),
    errors,
  };

  if (!request.accountId) errors.push("accountId is required");
  if (!request.containerId) errors.push("containerId is required");
  if (requiresWorkspaceId(resource, operation) && !request.workspaceId) errors.push("workspaceId is required");
  if (requiresEntityId(resource, operation) && !request.entityId) errors.push(`${entityIdField(resource) || "entityId"} is required`);
  if (["update", "revert", "publish"].includes(operation) && !request.fingerprint) {
    errors.push("fingerprint is required for optimistic concurrency");
  }
  if (["create", "update"].includes(operation) && !Object.keys(createOrUpdateConfig).length) {
    errors.push("createOrUpdateConfig/config is required");
  }

  return request;
}

export function buildGtmMcpToolCall(input: GtmRequest = {}): { tool: string; args: Record<string, unknown> } {
  const request = normalizeGtmActionRequest(input);
  const tool = GTM_RESOURCE_TO_TOOL[request.resource as string] ?? "";
  const args = compactObject({
    action: request.operation,
    accountId: request.accountId,
    containerId: request.containerId,
    workspaceId: request.workspaceId,
    fingerprint: request.fingerprint,
    createOrUpdateConfig: Object.keys((request.createOrUpdateConfig as Record<string, unknown>) ?? {}).length
      ? request.createOrUpdateConfig
      : undefined,
    page: request.page,
    itemsPerPage: request.itemsPerPage,
  } as Record<string, unknown>);
  const idField = entityIdField(request.resource as string);
  if (idField && request.entityId) args[idField] = request.entityId;
  return { tool, args };
}

export function buildGtmActionProposal(input: GtmRequest = {}): GtmResult {
  const request = normalizeGtmActionRequest(input);
  const hasErrors = (request.errors as string[]).length > 0;
  const riskTier = hasErrors ? "T0" : riskTierFor(request.resource as string, request.operation as string);
  const approvalPhrase = hasErrors ? "" : approvalPhraseFor(request.resource as string, request.operation as string);
  const toolCall = hasErrors ? { tool: "", args: {} } : buildGtmMcpToolCall(request as GtmRequest);
  const requiresApproval = Boolean(approvalPhrase);
  const externalWrite = requiresApproval || !isReadOperation(request.resource as string, request.operation as string);
  const summary = hasErrors
    ? "GTM action request is invalid."
    : `${request.operation} ${resourceLabel(request.resource as string)} in workspace ${request.workspaceId || "container scope"}.`;

  return {
    ok: !hasErrors,
    platform: "GTM",
    adapter: "stape_gtm_mcp",
    status: hasErrors ? "invalid" : "proposal_ready",
    generated_at: new Date().toISOString(),
    request: {
      action_id: request.action_id,
      resource: request.resource,
      operation: request.operation,
      accountId: request.accountId,
      containerId: request.containerId,
      workspaceId: request.workspaceId ?? null,
      entityId: request.entityId ?? null,
      requested_by: request.requested_by,
    },
    capability: {
      tool: toolCall.tool,
      risk_tier: riskTier,
      execution_mode: hasErrors ? "blocked" : executionModeFor(request.resource as string, request.operation as string),
      approval_required: requiresApproval,
      approval_phrase: approvalPhrase,
      external_write: externalWrite,
      publish_step: isPublishOperation(request.resource as string, request.operation as string),
    },
    diff: {
      summary,
      before_required: unique([
        ["update", "remove", "revert"].includes(request.operation as string) ? "Fetch current entity by id and fingerprint before mutation." : "",
        isPublishOperation(request.resource as string, request.operation as string) ? "Fetch container version by id and fingerprint before publish." : "",
        request.operation === "createVersion" ? "Fetch workspace status before creating a version." : "",
      ]),
      proposed_tool_call: toolCall,
      proposed_config: clone((request.createOrUpdateConfig as Record<string, unknown>) ?? {}),
      not_included: [
        "No container publish is bundled with tag/trigger/variable changes.",
        "No ad platform change is bundled with GTM changes.",
      ],
    },
    verification: [
      "Store before/after tool result in action history.",
      "Run GTM quick preview before publish when possible.",
      "Verify the expected event in GTM Preview and GA4/Ads proof source after publish.",
    ],
    manual_fallback: `Open GTM and perform ${request.operation} ${resourceLabel(request.resource as string)} manually using the proposal payload.`,
    errors: request.errors as string[],
  };
}

export async function executeGtmAction(
  input: GtmRequest = {},
  options: { executor?: (toolCall: { tool: string; args: Record<string, unknown> }) => Promise<unknown> } = {},
): Promise<GtmResult> {
  const proposal = buildGtmActionProposal(input);
  if (!proposal.ok) return proposal;

  const shouldExecute = input.execute === true;
  if (!shouldExecute) {
    return {
      ...proposal,
      status: "dry_run_ready",
      executed: false,
      write_policy: "proposal_only_no_external_write",
    };
  }

  const approvalPhrase = (proposal.capability as Record<string, unknown>)?.approval_phrase as string;
  if (approvalPhrase && cleanString(input.approval_phrase ?? input.confirm ?? input.confirmation) !== approvalPhrase) {
    return {
      ...proposal,
      status: "approval_required",
      executed: false,
      write_policy: "blocked_until_explicit_approval",
      required_confirmation: approvalPhrase,
    };
  }

  const executor = options.executor;
  if (typeof executor !== "function") {
    return {
      ...proposal,
      status: "executor_not_configured",
      executed: false,
      write_policy: "blocked_until_runtime_executor_configured",
      required_executor: "stape_gtm_mcp runtime bridge or local MCP executor",
    };
  }

  const toolCall = (proposal.diff as Record<string, unknown>)?.proposed_tool_call as { tool: string; args: Record<string, unknown> };
  const result = await executor(toolCall);
  return {
    ...proposal,
    status: "executed",
    executed: true,
    write_policy: approvalPhrase ? "approved_write_executed_verify_required" : "read_or_preview_executed",
    result,
  };
}

export function gtmFullAdapterStatus(env: NodeJS.ProcessEnv = process.env): Record<string, unknown> {
  return {
    provider: "GTM",
    adapter: "stape_gtm_mcp",
    label: "Full GTM MCP adapter",
    configured: true,
    runtime_executor_configured: cleanString(env.LUMY_GTM_EXECUTOR).toLowerCase() === "stape_mcp_bridge",
    account_id: cleanString(env.LUMY_GTM_ACCOUNT_ID) || null,
    container_id: cleanString(env.LUMY_GTM_CONTAINER_ID) || null,
    workspace_id: cleanString(env.LUMY_GTM_WORKSPACE_ID) || null,
    mode: "full_propose_dry_run_execute_guarded",
    write_policy: "preview_diff_explicit_approval_verify_log",
    approval_phrases: ["TAK_GTM_WRITE", "TAK_GTM_DELETE", "TAK_GTM_PUBLISH"],
    supported_resources: Object.keys(GTM_RESOURCE_OPERATIONS),
    action_count: listGtmFullCapabilities().length,
    notes: [
      "Read inventory was verified on Compani on 2026-05-21.",
      "Runtime can prepare full GTM tool calls now.",
      "Actual writes require explicit confirmation and a configured executor bridge.",
      "Publish is always a separate action.",
    ],
  };
}
