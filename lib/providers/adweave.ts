const ADWEAVE_ENDPOINT = "https://mcp.adweave.ai/meta-ads-mcp";
const PROTOCOL_VERSION = "2025-06-18";

const ADWEAVE_READ_ONLY_TOOLS = new Set([
  "tool_get_ad_accounts",
  "tool_get_account_info",
  "tool_get_campaigns",
  "tool_get_adsets",
  "tool_get_ads",
  "tool_get_insights",
]);

interface McpTool { name: string; description?: string; }
interface McpCallResult { content?: Array<{ type: string; text?: string }>; isError?: boolean; }

interface AdweaveOptions {
  apiToken?: string;
  endpoint?: string;
}

async function mcpRequest(
  endpoint: string,
  token: string,
  method: string,
  params: Record<string, unknown> = {}
): Promise<unknown> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "MCP-Protocol-Version": PROTOCOL_VERSION,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`AdWeave ${method} failed: ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { result?: unknown; error?: { message?: string } };
  if (json.error) throw new Error(`AdWeave error: ${json.error.message ?? JSON.stringify(json.error)}`);
  return json.result;
}

function extractText(result: McpCallResult | null): string {
  if (!result?.content) return "";
  return result.content
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text!)
    .join("\n");
}

export class AdweaveMetaProvider {
  private token: string;
  private endpoint: string;

  constructor(options: AdweaveOptions = {}) {
    this.token = options.apiToken ?? process.env.ADWEAVE_API_TOKEN ?? "";
    this.endpoint = options.endpoint ?? ADWEAVE_ENDPOINT;
  }

  async listReadTools(): Promise<McpTool[]> {
    const result = (await mcpRequest(this.endpoint, this.token, "tools/list", {})) as { tools?: McpTool[] };
    return (result?.tools ?? []).filter((t) => ADWEAVE_READ_ONLY_TOOLS.has(t.name));
  }

  async call(toolName: string, args: Record<string, unknown>): Promise<string> {
    if (!ADWEAVE_READ_ONLY_TOOLS.has(toolName)) throw new Error(`Non-read tool blocked: ${toolName}`);
    const result = (await mcpRequest(this.endpoint, this.token, "tools/call", {
      name: toolName,
      arguments: args,
    })) as McpCallResult;
    return extractText(result);
  }

  async getAdAccounts(): Promise<string> {
    return this.call("tool_get_ad_accounts", {});
  }

  async getAccountInfo(adAccountId: string): Promise<string> {
    return this.call("tool_get_account_info", { ad_account_id: adAccountId });
  }

  async getCampaigns(adAccountId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.call("tool_get_campaigns", { ad_account_id: adAccountId, ...args });
  }

  async getInsights(adAccountId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.call("tool_get_insights", { ad_account_id: adAccountId, ...args });
  }
}
