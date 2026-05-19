import test from "node:test";
import assert from "node:assert/strict";
import {
  bridgeConfig,
  callMcpToolViaStdio,
  createBridgeServer,
  normalizeMcpToolResult,
  validateQueryMetricsPayload,
} from "../scripts/flyweel_mcp_bridge.mjs";

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test("normalizes Flyweel MCP text tool result into JSON", () => {
  const result = normalizeMcpToolResult({
    content: [{
      type: "text",
      text: JSON.stringify({ results: [{ success: true, data: { data: [] } }] }),
    }],
  });

  assert.equal(result.results[0].success, true);
});

test("normalizes Flyweel MCP JSON text with a footer", () => {
  const result = normalizeMcpToolResult({
    content: [{
      type: "text",
      text: `${JSON.stringify({ results: [{ success: true, data: { data: [] } }] }, null, 2)}\n\nFor deeper metrics and insights visit flyweel.co`,
    }],
  });

  assert.equal(result.results[0].success, true);
});

test("validates query_metrics bridge payload", () => {
  assert.equal(validateQueryMetricsPayload({ queries: [{ dataSource: "ads" }] }), "");
  assert.equal(validateQueryMetricsPayload({ queries: [] }), "Payload must include a non-empty queries array.");
  assert.equal(validateQueryMetricsPayload(null), "Payload must be a JSON object.");
});

test("Flyweel bridge server protects and forwards query_metrics contract", async () => {
  const calls = [];
  const server = createBridgeServer({
    config: bridgeConfig({
      LUMY_FLYWEEL_BRIDGE_TOKEN: "bridge-secret",
      LUMY_FLYWEEL_MCP_COMMAND: "/tmp/not-needed-for-injected-test",
    }),
    callTool: async (toolName, payload) => {
      calls.push({ toolName, payload });
      return {
        results: [{
          success: true,
          data: {
            data: [{
              channel: "Meta",
              campaign: "Prospecting",
              spend: 100,
            }],
          },
        }],
      };
    },
  });
  const baseUrl = await listen(server);

  try {
    const rejected = await fetch(`${baseUrl}/query_metrics`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ queries: [{ dataSource: "ads" }] }),
    });
    assert.equal(rejected.status, 401);

    const accepted = await fetch(`${baseUrl}/query_metrics`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer bridge-secret",
      },
      body: JSON.stringify({ queries: [{ dataSource: "ads", metrics: ["spend"] }] }),
    });
    const json = await accepted.json();

    assert.equal(accepted.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].toolName, "query_metrics");
    assert.equal(calls[0].payload.queries[0].metrics[0], "spend");
    assert.equal(json.results[0].success, true);
  } finally {
    await close(server);
  }
});

test("Flyweel MCP stdio client fails before spawn if command is missing", async () => {
  await assert.rejects(
    () => callMcpToolViaStdio({
      command: "/tmp/missing-flyweel-command",
      toolName: "query_metrics",
      toolArgs: { queries: [{ dataSource: "ads" }] },
    }),
    /Flyweel MCP command is not available/,
  );
});
