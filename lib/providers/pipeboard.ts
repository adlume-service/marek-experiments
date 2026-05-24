const DEFAULT_ENDPOINTS = {
  meta: "https://meta-ads.mcp.pipeboard.co/",
  google: "https://google-ads.mcp.pipeboard.co/",
};

const PROTOCOL_VERSION = "2025-06-18";

const META_READ_ONLY_TOOLS = new Set([
  "get_ad_accounts",
  "get_account_info",
  "get_campaigns",
  "get_adsets",
  "get_ads",
  "get_insights",
  "bulk_get_insights",
]);

const GOOGLE_READ_ONLY_TOOLS = new Set([
  "execute_google_ads_gaql_query",
  "get_google_ads_account_info",
  "get_google_ads_ad_group_metrics",
  "get_google_ads_ad_groups",
  "get_google_ads_ad_metrics",
  "get_google_ads_ads",
  "get_google_ads_auction_insights",
  "get_google_ads_audiences",
  "get_google_ads_bidding_strategy_report",
  "get_google_ads_campaign_metrics",
  "get_google_ads_campaigns",
  "get_google_ads_device_performance",
  "get_google_ads_extensions",
  "get_google_ads_geo_performance",
  "get_google_ads_hour_of_day_performance",
  "get_google_ads_keyword_metrics",
  "get_google_ads_keywords",
  "get_google_ads_negative_keywords",
  "get_google_ads_pmax_asset_groups",
  "get_google_ads_search_terms_report",
  "list_google_ads_assets",
  "list_google_ads_customers",
  "list_google_ads_email_reports",
  "query_google_ads_api_docs",
]);

interface PipeboardOptions {
  apiToken?: string;
  metaEndpoint?: string;
  googleEndpoint?: string;
}

interface McpTool { name: string; description?: string; inputSchema?: unknown; }
interface McpCallResult { content?: Array<{ type: string; text?: string }>; isError?: boolean; }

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
  if (!res.ok) throw new Error(`Pipeboard ${method} failed: ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { result?: unknown; error?: { message?: string } };
  if (json.error) throw new Error(`Pipeboard error: ${json.error.message ?? JSON.stringify(json.error)}`);
  return json.result;
}

function extractText(result: McpCallResult | null): string {
  if (!result?.content) return "";
  return result.content
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text!)
    .join("\n");
}

export class PipeboardAdsProvider {
  private token: string;
  private metaEndpoint: string;
  private googleEndpoint: string;

  constructor(options: PipeboardOptions = {}) {
    this.token = options.apiToken ?? process.env.PIPEBOARD_API_TOKEN ?? "";
    this.metaEndpoint = options.metaEndpoint ?? DEFAULT_ENDPOINTS.meta;
    this.googleEndpoint = options.googleEndpoint ?? DEFAULT_ENDPOINTS.google;
  }

  async metaListTools(): Promise<McpTool[]> {
    const result = (await mcpRequest(this.metaEndpoint, this.token, "tools/list", {})) as { tools?: McpTool[] };
    return (result?.tools ?? []).filter((t) => META_READ_ONLY_TOOLS.has(t.name));
  }

  async googleListTools(): Promise<McpTool[]> {
    const result = (await mcpRequest(this.googleEndpoint, this.token, "tools/list", {})) as { tools?: McpTool[] };
    return (result?.tools ?? []).filter((t) => GOOGLE_READ_ONLY_TOOLS.has(t.name));
  }

  async metaCall(toolName: string, args: Record<string, unknown>): Promise<string> {
    if (!META_READ_ONLY_TOOLS.has(toolName)) throw new Error(`Non-read tool blocked: ${toolName}`);
    const result = (await mcpRequest(this.metaEndpoint, this.token, "tools/call", {
      name: toolName,
      arguments: args,
    })) as McpCallResult;
    return extractText(result);
  }

  async googleCall(toolName: string, args: Record<string, unknown>): Promise<string> {
    if (!GOOGLE_READ_ONLY_TOOLS.has(toolName)) throw new Error(`Non-read tool blocked: ${toolName}`);
    const result = (await mcpRequest(this.googleEndpoint, this.token, "tools/call", {
      name: toolName,
      arguments: args,
    })) as McpCallResult;
    return extractText(result);
  }

  async getMetaAdAccounts(args: Record<string, unknown> = {}): Promise<string> {
    return this.metaCall("get_ad_accounts", args);
  }

  async getMetaCampaigns(adAccountId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.metaCall("get_campaigns", { ad_account_id: adAccountId, ...args });
  }

  async getMetaInsights(adAccountId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.metaCall("bulk_get_insights", { ad_account_id: adAccountId, ...args });
  }

  async getGoogleCustomers(args: Record<string, unknown> = {}): Promise<string> {
    return this.googleCall("list_google_ads_customers", args);
  }

  async getGoogleCampaigns(customerId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.googleCall("get_google_ads_campaigns", { customer_id: customerId, ...args });
  }

  async getGoogleCampaignMetrics(customerId: string, args: Record<string, unknown> = {}): Promise<string> {
    return this.googleCall("get_google_ads_campaign_metrics", { customer_id: customerId, ...args });
  }
}
