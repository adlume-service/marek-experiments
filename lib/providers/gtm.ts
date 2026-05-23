const GTM_RESOURCE_OPERATIONS: Record<string, string[]> = {
  tag:               ["list", "get", "create", "update", "remove", "revert"],
  trigger:           ["list", "get", "create", "update", "remove", "revert"],
  variable:          ["list", "get", "create", "update", "remove", "revert"],
  built_in_variable: ["list", "create", "revert"],
  gtag_config:       ["list", "get", "create", "update", "remove"],
  workspace:         ["list", "get", "create", "update", "remove", "getStatus", "sync", "quickPreview", "createVersion", "resolveConflict"],
  version:           ["live", "get", "publish", "setLatest", "update", "remove", "undelete"],
};

export interface GtmRequest {
  action_id?: string;
  resource?: string;
  operation?: string;
  container_id?: string;
  workspace_id?: string;
  entity_id?: string;
  body?: Record<string, unknown>;
  approval_phrase?: string;
}

export interface GtmResult {
  ok: boolean;
  resource?: string;
  operation?: string;
  risk_tier?: string;
  requires_approval?: boolean;
  approval_phrase?: string;
  data?: unknown;
  error?: string;
}

function isReadOperation(resource: string, operation: string): boolean {
  return ["list", "get", "live", "getStatus"].includes(operation)
    || (resource === "workspace" && operation === "quickPreview");
}

function isPublishOperation(resource: string, operation: string): boolean {
  return resource === "version" && operation === "publish";
}

function riskTierFor(resource: string, operation: string): string {
  if (["list", "get", "live", "getStatus"].includes(operation)) return "T0";
  if (resource === "workspace" && operation === "quickPreview") return "T1";
  if (resource === "workspace" && operation === "sync") return "T2";
  if (resource === "workspace" && operation === "createVersion") return "T3";
  if (isPublishOperation(resource, operation) || operation === "remove") return "T4";
  if (["create", "update", "revert", "setLatest", "undelete", "resolveConflict"].includes(operation)) return "T3";
  return "T2";
}

function approvalPhraseFor(resource: string, operation: string): string {
  if (isPublishOperation(resource, operation)) return "TAK_GTM_PUBLISH";
  if (operation === "remove") return "TAK_GTM_DELETE";
  if (isReadOperation(resource, operation)) return "";
  return "TAK_GTM_WRITE";
}

function validateRequest(req: GtmRequest): { resource: string; operation: string } | null {
  const resource = (req.resource ?? "").toLowerCase().trim();
  const operation = (req.operation ?? "").trim();
  if (!resource || !operation) return null;
  const allowed = GTM_RESOURCE_OPERATIONS[resource];
  if (!allowed || !allowed.includes(operation)) return null;
  return { resource, operation };
}

export async function executeGtmAction(req: GtmRequest): Promise<GtmResult> {
  const parsed = validateRequest(req);
  if (!parsed) {
    return { ok: false, error: `Unknown resource/operation: ${req.resource}/${req.operation}` };
  }

  const { resource, operation } = parsed;
  const riskTier = riskTierFor(resource, operation);
  const requiresApproval = !isReadOperation(resource, operation);
  const approvalPhrase = approvalPhraseFor(resource, operation);

  if (requiresApproval && req.approval_phrase !== approvalPhrase) {
    return {
      ok: false,
      resource,
      operation,
      risk_tier: riskTier,
      requires_approval: true,
      approval_phrase: approvalPhrase,
      error: `Approval required. Send approval_phrase: "${approvalPhrase}" to proceed.`,
    };
  }

  const gtmToken = process.env.GTM_MCP_TOKEN ?? process.env.STAPE_GTM_TOKEN ?? "";
  const gtmEndpoint = process.env.GTM_MCP_ENDPOINT ?? "https://gtm.mcp.stape.io/";

  if (!gtmToken) {
    return { ok: false, error: "GTM MCP token not configured (GTM_MCP_TOKEN)." };
  }

  const payload: Record<string, unknown> = {
    resource,
    operation,
    container_id: req.container_id,
    workspace_id: req.workspace_id,
    entity_id: req.entity_id,
    ...req.body,
  };

  try {
    const res = await fetch(gtmEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${gtmToken}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: `gtm_${resource}`, arguments: payload } }),
    });
    if (!res.ok) throw new Error(`GTM MCP ${res.status}: ${res.statusText}`);
    const json = (await res.json()) as { result?: unknown; error?: { message?: string } };
    if (json.error) throw new Error(json.error.message ?? JSON.stringify(json.error));
    return { ok: true, resource, operation, risk_tier: riskTier, data: json.result };
  } catch (err) {
    return { ok: false, resource, operation, error: String(err) };
  }
}

export function listGtmCapabilities(): Array<{ resource: string; operations: string[] }> {
  return Object.entries(GTM_RESOURCE_OPERATIONS).map(([resource, operations]) => ({ resource, operations }));
}
