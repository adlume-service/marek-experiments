const screens = {
  start: document.querySelector("#start-screen"),
  connect: document.querySelector("#connect-screen"),
  loading: document.querySelector("#loading-screen"),
  result: document.querySelector("#result-screen"),
  implementation: document.querySelector("#implementation-screen"),
};

const AUDIT_REQUEST_TIMEOUT_MS = 45000;

const form = document.querySelector("#intake-form");
const websiteUrlInput = document.querySelector("#website-url");
const auditToolCards = document.querySelectorAll(".audit-tool-card");
const channelChips = document.querySelectorAll(".channel-chip");
const unlockSummary = document.querySelector("#unlock-summary");
const toolCount = document.querySelector("#tool-count");
const progressRing = document.querySelector(".progress-ring");
const backToStart = document.querySelector("#back-to-start");
const skipConnect = document.querySelector("#skip-connect");
const startAuditButton = document.querySelector("#start-audit-button");
const apiStatus = document.querySelector("#api-status");
const providerStatus = document.querySelector("#provider-status");
const connectSlackButton = document.querySelector("#connect-slack-button");
const slackCardStatus = document.querySelector("#slack-card-status");
const starterToolCards = document.querySelectorAll(".starter-tool-card");
const starterToolsSummary = document.querySelector("#starter-tools-summary");
const startSlackTool = document.querySelector("#start-slack-tool");
const startSlackStatus = document.querySelector("#start-slack-status");
const resetDemoStateButton = document.querySelector("#reset-demo-state");
const runFullAuditButton = document.querySelector("#run-full-audit");
const progress = document.querySelector("#loading-progress");
const loadingTitle = document.querySelector("#loading-title");
const loadingNote = document.querySelector("#loading-note");
const loadingChannelLabel = document.querySelector("#loading-channel-label");
const analysisSteps = document.querySelectorAll("[data-analysis-step]");
const auditHeadline = document.querySelector("#audit-headline");
const auditSummaryText = document.querySelector("#audit-summary-text");
const auditScoreTitle = document.querySelector("#audit-score-title");
const auditScoreCopy = document.querySelector("#audit-score-copy");
const auditScoreGauge = document.querySelector("#audit-score-gauge");
const auditScoreValue = document.querySelector("#audit-score-value");
const auditScoreLabel = document.querySelector("#audit-score-label");
const auditSectionGrid = document.querySelector("#audit-section-grid");
const auditToPlanButton = document.querySelector("#audit-to-plan-button");
const auditNextActionCopy = document.querySelector("#audit-next-action-copy");
const downloadPdfButton = document.querySelector("#download-pdf-button");
const websiteScreenshot = document.querySelector("#website-screenshot");
const screenshotEmpty = document.querySelector("#screenshot-empty");
const screenStatus = document.querySelector("#screen-status");
const auditStateSummary = document.querySelector("#audit-state-summary");
const auditReportMeta = document.querySelector("#audit-report-meta");
const currentStateList = document.querySelector("#current-state-list");
const providerProofList = document.querySelector("#provider-proof-list");
const integrationPromptList = document.querySelector("#integration-prompt-list");
const repairPlanList = document.querySelector("#repair-plan-list");
const auditSourceTabs = document.querySelectorAll(".audit-source-tab");
const auditTabPanel = document.querySelector("#audit-tab-panel");
const companyContextPanel = document.querySelector("#company-context-panel");
const pilotReviewPanel = document.querySelector("#pilot-review-panel");
const officeNavLinks = document.querySelectorAll(".office-result-shell .office-nav a[href^='#panel-']");
const officePages = document.querySelectorAll(".office-result-shell .office-main > .office-page[id^='panel-']");
const resultNavItems = document.querySelectorAll("[data-result-view]");
const resultPanels = document.querySelectorAll("[data-result-panel]");
const resultIntegrationsPanel = document.querySelector("#result-integrations-panel");
const resultPlanTitle = document.querySelector("#result-plan-title");
const resultPlanCopy = document.querySelector("#result-plan-copy");
const resultPlanSummary = document.querySelector("#result-plan-summary");
const resultPlanList = document.querySelector("#result-plan-list");
const auditPrimaryActionsList = document.querySelector("#audit-primary-actions-list");
const operatorActionPreview = document.querySelector("#operator-action-preview");
const fixQueueControls = document.querySelector("#fix-queue-controls");
const fixSelectAllButton = document.querySelector("#fix-select-all-button");
const fixClearSelectionButton = document.querySelector("#fix-clear-selection-button");
const planCommsCard = document.querySelector("#plan-comms-card");
const planSlackButton = document.querySelector("#plan-slack-button");
const roadmapNextButton = document.querySelector("#roadmap-next-button");
const roadmapNextCopy = document.querySelector("#roadmap-next-copy");
const actionTitleNodes = [
  document.querySelector("#action-1-title"),
  document.querySelector("#action-2-title"),
  document.querySelector("#action-3-title"),
];
const actionCopyNodes = [
  document.querySelector("#action-1-copy"),
  document.querySelector("#action-2-copy"),
  document.querySelector("#action-3-copy"),
];
const backButton = document.querySelector("#back-button");
const approveButton = document.querySelector("#approve-button");
const editPlanButton = document.querySelector("#edit-plan-button");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatFeed = document.querySelector("#chat-feed");
const floatingChat = document.querySelector("#floating-chat");
const floatingChatToggle = document.querySelector("#floating-chat-toggle");
const floatingChatPanel = document.querySelector("#floating-chat-panel");
const floatingChatClose = document.querySelector("#floating-chat-close");
const activityFeed = document.querySelector("#activity-feed");
const consoleState = document.querySelector("#console-state");
const taskStatusList = document.querySelector("#task-status-list");
const executionLabel = document.querySelector("#execution-label");
const executionHeroTitle = document.querySelector("#execution-hero-title");
const executionTitle = document.querySelector("#execution-title");
const executionCopy = document.querySelector("#execution-copy");
const roadmapTaskTable = document.querySelector("#roadmap-task-table");
const roadmapScopeCount = document.querySelector("#roadmap-scope-count");
const roadmapFirstMove = document.querySelector("#roadmap-first-move");
const roadmapBoardCopy = document.querySelector("#roadmap-board-copy");
const approvalOutcomeList = document.querySelector("#approval-outcome-list");
const executionCommsCard = document.querySelector("#execution-comms-card");
const executionSlackButton = document.querySelector("#execution-slack-button");
const watchReportPanel = document.querySelector("#watch-report-panel");
const executionActionRegistry = document.querySelector("#execution-action-registry");
const memoryList = document.querySelector("#memory-list");
const workspaceChannelStatus = document.querySelector("#workspace-channel-status");
const workspaceChannelCopy = document.querySelector("#workspace-channel-copy");
const workspaceConnectionCount = document.querySelector("#workspace-connection-count");
const workspaceConnectionList = document.querySelector("#workspace-connection-list");
const workspaceContextSummary = document.querySelector("#workspace-context-summary");
const toast = document.querySelector("#toast");
const taskModal = document.querySelector("#task-modal");
const taskModalTitle = document.querySelector("#task-modal-title");
const taskModalStatus = document.querySelector("#task-modal-status");
const taskModalSummary = document.querySelector("#task-modal-summary");
const taskModalBody = document.querySelector("#task-modal-body");
const taskModalClose = document.querySelector("#task-modal-close");
const taskModalDone = document.querySelector("#task-modal-done");
const taskModalHold = document.querySelector("#task-modal-hold");
const taskModalBackdrop = document.querySelector("[data-task-modal-close]");
const routes = {
  "#connect": "connect",
  "#loading": "loading",
  "#result": "result",
  "#implementation": "implementation",
};

let selectedNotificationChannel = "Slack";
let latestAudit = null;
let latestExecution = null;
let latestSlackStatus = null;
let latestIntegrationStatus = null;
let latestDecisionContext = null;
let latestPilotReview = null;
let activeAuditTab = "website";
let activeResultView = "audit";
let latestFixIssues = [];
let selectedFixIssueIds = new Set();
let lumyBoardTimers = new Map();
let activeTaskModalId = "";
let lumyBoardAuditId = "";
let fixSelectionAuditId = "";
const fetchedDecisionContextIds = new Set();
const selectedStarterTools = new Set();
const resultViewKeys = new Set(["audit", "plan", "integrations", "context"]);
const fullAuditTools = new Set(["Google Ads", "Meta Ads"]);
const fullAuditToolKeys = {
  "Google Ads": "google_ads",
  "Meta Ads": "meta_ads",
};
const connectorKeys = {
  "Google Ads": "google",
  "Meta Ads": "meta",
  Slack: "slack",
};
const providerLabels = {
  google: "Google Ads",
  meta: "Meta Ads",
  slack: "Slack",
};
const CONNECTION_STATE_KEY = "lumy_connection_state_v1";
const OFFICE_CONTEXT_STATE_KEY = "lumy_office_context_mock_v1";
const OFFICE_CONTEXT_FIELDS = [
  {
    id: "offer",
    label: "Offer",
    question: "What does this company sell?",
    answer: "AI performance marketing operator for companies that already run paid ads and want the work handled for them.",
  },
  {
    id: "persona",
    label: "Persona",
    question: "Who is the primary customer?",
    answer: "Busy business owner, founder, or marketer who is responsible for paid acquisition but does not want another dashboard or more manual work.",
  },
  {
    id: "usp",
    label: "USP",
    question: "Why should that customer choose this company?",
    answer: "Lumy finds the most important performance marketing issues, explains them in plain business language, asks for approval when needed, and moves the work forward.",
  },
  {
    id: "primary_conversion",
    label: "Conversion",
    question: "What is the primary conversion event?",
    answer: "Client-specific business result: lead, purchase, registration, ticket purchase, demo request, or another confirmed revenue-driving action.",
  },
  {
    id: "meta_event_mapping",
    label: "Event mapping",
    question: "Which ad-platform event most likely represents the primary business conversion?",
    answer: "Must be confirmed per client before CPA, ROAS, scaling, pausing, or budget decisions. If mapping is unclear, Lumy should fix tracking first.",
  },
  {
    id: "pricing_model",
    label: "Pricing",
    question: "What pricing, trial, or commercial model is visible?",
    answer: "Usage/credit-based product with a possible higher-touch managed tier after the pilot. Exact tiers are not frozen yet.",
  },
  {
    id: "market",
    label: "Market",
    question: "Which geography or segment appears targeted?",
    answer: "SMBs and micro/mid-market companies with active ad accounts, especially teams without strong in-house performance capacity.",
  },
  {
    id: "active_channels",
    label: "Channels",
    question: "Which acquisition channels are active or connected?",
    answer: "Website, Slack/email, Google Ads, Meta Ads, GA4, GTM, and later other communication or commerce sources when needed.",
  },
  {
    id: "budget",
    label: "Budget",
    question: "What paid-media budget or spend is visible?",
    answer: "Client-specific. Lumy must never change budget or bidding strategy without approval and trusted conversion data.",
  },
  {
    id: "campaign_focus",
    label: "Campaign focus",
    question: "What campaign objective or message is being pushed?",
    answer: "First fix tracking and conversion proof, then review account structure, search terms, wasted spend, landing pages, and creative quality.",
  },
  {
    id: "tracking_stack",
    label: "Tracking",
    question: "Which tracking and analytics sources are visible?",
    answer: "Website, GA4, GTM, ad-platform conversion actions, pixels, and server-side tracking where needed.",
  },
  {
    id: "proof",
    label: "Proof",
    question: "What proof, guarantees, or trust signals are visible?",
    answer: "Audit findings, approved changes, safety history, recurring checks, and simple business updates that show work is happening.",
  },
  {
    id: "constraints",
    label: "Constraints",
    question: "What should Lumy avoid changing without separate approval?",
    answer: "No external writes, budget changes, tracking publishes, or client-facing claims without approval. Communicate without performance jargon.",
  },
];

function readConnectionState() {
  try {
    return JSON.parse(window.localStorage.getItem(CONNECTION_STATE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeConnectionState(state) {
  window.localStorage.setItem(CONNECTION_STATE_KEY, JSON.stringify(state));
}

function clearConnectionState() {
  window.localStorage.removeItem(CONNECTION_STATE_KEY);
}

function connectionKeyForTool(tool) {
  return connectorKeys[tool] || String(tool || "").toLowerCase();
}

function connectorRecord(tool) {
  return readConnectionState()[connectionKeyForTool(tool)] || {};
}

function setConnectorStatus(tool, status) {
  const key = connectionKeyForTool(tool);
  const state = readConnectionState();
  state[key] = { ...(state[key] || {}), status, updated_at: new Date().toISOString() };
  writeConnectionState(state);
}

function markConnectorStarted(tool) {
  setConnectorStatus(tool, "started");
}

function markConnectorConnected(tool) {
  setConnectorStatus(tool, "connected");
}

function hasConnectorIntent(tool) {
  return ["started", "connected"].includes(connectorRecord(tool).status);
}

function isConnectorConnected(tool) {
  return connectorRecord(tool).status === "connected";
}

const loadingSteps = [
  ["Fetching the website.", "Lumy is requesting the URL and following redirects."],
  ["Extracting page signals.", "Reading title, headings, CTA text, forms, links, and visible scripts."],
  ["Capturing a screenshot.", "Taking a browser screenshot when Playwright is available."],
  ["Running the audit.", "Using OpenAI/Anthropic if configured, otherwise a deterministic fallback."],
  ["Preparing actions.", "Turning the audit into approval-ready operator actions."],
];

function showScreen(name) {
  Object.entries(screens).forEach(([key, node]) => {
    node.classList.toggle("active", key === name);
  });
  document.body.dataset.screen = name;
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  if (name === "result") setOfficePage(window.location.hash);
}

function setOfficePage(hash = "") {
  if (!officePages.length) return;
  const requestedId = String(hash || "").replace("#", "");
  const target = [...officePages].find((page) => page.id === requestedId) || document.querySelector("#panel-workspace");
  officePages.forEach((page) => {
    page.hidden = page !== target;
  });
  officeNavLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${target.id}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (target?.id === "panel-context") renderCompanyContext(latestAudit);
}

function setResultView(view = "audit") {
  const nextView = resultViewKeys.has(view) ? view : "audit";
  activeResultView = nextView;
  resultNavItems.forEach((button) => {
    const active = button.dataset.resultView === nextView;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  resultPanels.forEach((panel) => {
    const active = panel.dataset.resultPanel === nextView;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  });
  if (nextView === "context" && latestAudit) renderCompanyContext(latestAudit);
  if (nextView === "integrations") renderResultIntegrations();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function applyConnectionSignalsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  let changed = false;
  let connectedLabel = "";
  const connectedProviders = [];

  if (params.get("slack") === "connected") {
    markConnectorConnected("Slack");
    connectedLabel = "Slack connected.";
    connectedProviders.push("slack");
    params.delete("slack");
    changed = true;
  }

  const adsStatus = params.get("ads") || "";
  const adsMatch = adsStatus.match(/^(google|meta)_connected$/);
  if (adsMatch) {
    const label = providerLabels[adsMatch[1]];
    markConnectorConnected(label);
    connectedLabel = `${label} connected.`;
    connectedProviders.push(adsMatch[1]);
    params.delete("ads");
    changed = true;
  }

  if (changed) {
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
    if (connectedLabel) window.setTimeout(() => showToast(connectedLabel), 80);
    connectedProviders.forEach((provider) => notifyConnectorConnected(provider));
  }
}

function slackWelcomeStorageKey(status = {}) {
  return `lumy_slack_welcome_${status.account_id || "connected"}`;
}

function readStoredFlag(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return "";
  }
}

function writeStoredFlag(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Local storage is only a duplicate-send guard; server state is authoritative.
  }
}

function clearStoredFlag(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // No-op.
  }
}

async function notifyConnectorConnected(provider, options = {}) {
  try {
    const response = await fetch("/api/integrations/connected", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    });
    const result = await response.json().catch(() => ({ ok: false }));
    if (provider === "slack" && !options.silent) {
      if (result.ok && result.notification?.status === "sent") {
        showToast("Lumy sent you a Slack message.");
      } else if (!result.ok) {
        showToast("Slack connected. Lumy could not send a message yet.");
      }
    }
    return result;
  } catch {
    // A missed welcome message should not block the user from continuing the audit.
    if (provider === "slack" && !options.silent) {
      showToast("Slack connected. Lumy could not send a message yet.");
    }
    return { ok: false };
  }
}

function maybeNotifySlackWelcome(status = {}) {
  if (!status?.connected || !status?.channel_configured) return;
  const key = slackWelcomeStorageKey(status);
  const stored = readStoredFlag(key);
  if (stored === "sent" || stored === "pending") return;
  writeStoredFlag(key, "pending");
  notifyConnectorConnected("slack", { silent: true }).then((result) => {
    if (result.ok) {
      writeStoredFlag(key, "sent");
      if (result.notification?.status === "sent") showToast("Lumy sent you a Slack message.");
      return;
    }
    clearStoredFlag(key);
  }).catch(() => {
    clearStoredFlag(key);
  });
}

function setApiStatus(label, online = true) {
  if (!apiStatus) return;
  apiStatus.textContent = label;
  apiStatus.classList.toggle("offline", !online);
}

function setNotificationChannel(label) {
  selectedNotificationChannel = label;
  channelChips.forEach((chip) => chip.classList.toggle("selected", chip.dataset.channel === label));
  if (loadingChannelLabel) loadingChannelLabel.textContent = label;
}

function starterToolsLabel() {
  const tools = [...selectedStarterTools];
  return tools.length ? `Website scan + ${tools.join(" + ")}` : "Website scan";
}

function selectedStarterToolsPayload() {
  const tools = new Set(selectedStarterTools);
  Object.keys(fullAuditToolKeys).forEach((tool) => {
    if (isReadableFullAuditTool(tool)) tools.add(tool);
  });
  return [...tools];
}

function eventBreakdownText(breakdown = {}, objectives = []) {
  const keys = [
    ["purchases", "purchases"],
    ["leads", "leads"],
    ["registration", "signups"],
    ["add_to_cart", "add to cart"],
    ["initiate_checkout", "checkouts"],
  ];
  const parts = keys
    .map(([key, label]) => Number.isFinite(breakdown[key]) ? `${breakdown[key]} ${label}` : "")
    .filter(Boolean);
  const objective = objectives[0]?.objective ? `Objective: ${objectives[0].objective}.` : "";
  return [objective, parts.join("; ")].filter(Boolean).join(" ");
}

function connectedFullAuditSourceCount() {
  return Object.keys(fullAuditToolKeys).filter((tool) => isReadableFullAuditTool(tool)).length;
}

function authConnectedAdsSourceCount() {
  return Object.keys(fullAuditToolKeys).filter((tool) => adsProviderForTool(tool)?.connected).length;
}

function hasFullAuditSource() {
  return connectedFullAuditSourceCount() > 0;
}

function adsProviderForTool(tool) {
  const key = fullAuditToolKeys[tool];
  return key ? latestIntegrationStatus?.ads?.providers?.[key] || null : null;
}

function providerReadableForUser(tool, provider = adsProviderForTool(tool)) {
  if (!provider?.readable) return false;
  if (latestIntegrationStatus?.auth_provider === "pipedream" || provider.auth_provider === "pipedream") return true;
  if (isConnectorConnected(tool)) return true;
  if (hasConnectorIntent(tool)) {
    markConnectorConnected(tool);
    return true;
  }
  return false;
}

function isReadableFullAuditTool(tool) {
  const provider = adsProviderForTool(tool);
  if (provider) return providerReadableForUser(tool, provider);
  return selectedStarterTools.has(tool) && fullAuditTools.has(tool);
}

function readableFullAuditLabels() {
  return Object.keys(fullAuditToolKeys).filter((tool) => isReadableFullAuditTool(tool));
}

function statusTextForStarterTool(tool, selected) {
  const provider = adsProviderForTool(tool);
  if (provider) {
    return "";
  }
  return selected ? "" : "";
}

function connectorCardsForTool(tool) {
  return [
    ...document.querySelectorAll(`[data-start-tool="${tool}"]`),
    ...document.querySelectorAll(`[data-audit-tool="${tool}"]`),
  ];
}

function setConnectorCardsBusy(tool, busy) {
  connectorCardsForTool(tool).forEach((card) => {
    card.classList.toggle("connecting", busy);
    card.setAttribute("aria-busy", busy ? "true" : "false");
  });
}

function setStarterToolState(card, selected) {
  const tool = card.dataset.startTool;
  const status = card.querySelector("em");
  card.classList.toggle("tool-selected", selected);
  if (selected) {
    selectedStarterTools.add(tool);
    if (status) status.textContent = statusTextForStarterTool(tool, true);
  } else {
    selectedStarterTools.delete(tool);
    if (status) status.textContent = statusTextForStarterTool(tool, false) || card.dataset.defaultStatus || "";
  }
}

function updateStarterToolsSummary() {
  const connectedFullSources = connectedFullAuditSourceCount();
  const fillPercent = Math.round((connectedFullSources / fullAuditTools.size) * 100);
  const fullReady = hasFullAuditSource();
  if (!starterToolsSummary) return;
  if (runFullAuditButton) {
    runFullAuditButton.disabled = !fullReady;
    runFullAuditButton.style.setProperty("--full-audit-fill", `${fillPercent}%`);
    runFullAuditButton.dataset.fillState = connectedFullSources === fullAuditTools.size
      ? "complete"
      : fullReady ? "partial" : "empty";
    runFullAuditButton.setAttribute(
      "aria-label",
      `Run full audit: ${connectedFullSources} of ${fullAuditTools.size} data sources connected.`,
    );
  }
  if (fullReady) {
    const sourceLabel = readableFullAuditLabels().join(" + ");
    starterToolsSummary.textContent = `Full audit ready: Website scan + ${sourceLabel}.`;
    return;
  }
  if (authConnectedAdsSourceCount() > 0) {
    starterToolsSummary.textContent = "Ad account connected. Data read setup is still pending.";
    return;
  }
  starterToolsSummary.textContent = selectedStarterTools.size
    ? "Add Google Ads or Meta Ads for live campaign data. Mock operator mode is available now."
    : "Connect Google Ads or Meta Ads to unlock live operator data.";
}

function resetApprovalCta() {
  if (!roadmapNextButton) return;
  roadmapNextButton.disabled = false;
  roadmapNextButton.textContent = "Approve actions";
  roadmapNextButton.dataset.approvalState = "ready";
  updatePlanApprovalGate();
}

function markApprovalCtaApproved() {
  if (!roadmapNextButton) return;
  roadmapNextButton.disabled = false;
  roadmapNextButton.textContent = "View status";
  roadmapNextButton.dataset.approvalState = "approved";
  if (roadmapNextCopy) roadmapNextCopy.textContent = "Actions approved. Lumy will update Slack; details stay in the log.";
  updatePlanApprovalGate();
}

function slackReadyForApproval() {
  return Boolean(latestSlackStatus?.connected && latestSlackStatus?.channel_configured);
}

function slackTaskFromExecution() {
  return (latestExecution?.tasks || []).find((task) => task.type === "send_slack_update") || null;
}

function slackWaitingFromExecution() {
  const task = slackTaskFromExecution();
  return Boolean(task && task.execution?.status !== "done");
}

function renderCommunicationCard(card, slackButton, teamsButton, hasPlanSurface) {
  if (!card) return;
  const slackConnected = slackReadyForApproval();
  const slackWaiting = slackWaitingFromExecution();
  const shouldShow = hasPlanSurface && (!slackConnected || slackWaiting);
  card.hidden = !shouldShow;
  if (!shouldShow) return;

  const label = card.querySelector("span");
  const title = card.querySelector("strong");
  const copy = card.querySelector("p");

  card.dataset.state = slackWaiting ? "waiting" : "optional";
  const waitingWithoutSlack = slackWaiting && !slackConnected;
  if (label) label.textContent = slackWaiting && slackConnected ? "Slack update" : "Slack";
  if (title) {
    title.textContent = waitingWithoutSlack
      ? "Connect Slack to send the update."
      : slackWaiting
        ? "Send the Slack update."
        : "Connect Slack for updates.";
  }
  if (copy) {
    copy.textContent = waitingWithoutSlack
      ? "Connect Slack so Lumy can send the update where the client already works."
      : slackWaiting
        ? "Send a short Slack update for the current work."
        : "Slack is the main channel. The panel is only for setup and details.";
  }
  if (slackButton) {
    slackButton.disabled = false;
    slackButton.textContent = slackWaiting && slackConnected ? "Send update" : "Connect Slack";
  }
  if (teamsButton) teamsButton.hidden = true;
}

function renderPlanCommunicationPrompt() {
  const hasPlanSurface = Boolean(latestAudit || latestExecution);
  renderCommunicationCard(planCommsCard, planSlackButton, null, hasPlanSurface);
  if (!executionCommsCard) return;
  executionCommsCard.hidden = true;
  if (slackReadyForApproval() && slackWaitingFromExecution()) {
    renderCommunicationCard(executionCommsCard, executionSlackButton, null, hasPlanSurface);
  }
}

function updatePlanApprovalGate() {
  if (!roadmapNextButton) return;
  if (latestExecution) {
    roadmapNextButton.disabled = false;
    if (slackWaitingFromExecution() && slackReadyForApproval()) {
      roadmapNextButton.textContent = "Send update";
      roadmapNextButton.dataset.approvalState = "notify_slack";
      if (roadmapNextCopy) roadmapNextCopy.textContent = "Send the short Slack update when it is useful.";
    } else {
      roadmapNextButton.textContent = "View details";
      roadmapNextButton.dataset.approvalState = "approved";
      if (roadmapNextCopy) {
        roadmapNextCopy.textContent = slackWaitingFromExecution()
          ? "Connect Slack to move updates out of the panel."
          : "Panel is ready. Slack/email carry the updates.";
      }
    }
    renderPlanCommunicationPrompt();
    return;
  }
  if (!latestAudit) {
    roadmapNextButton.disabled = true;
    roadmapNextButton.textContent = "Approve actions";
    roadmapNextButton.dataset.approvalState = "ready";
    if (roadmapNextCopy) roadmapNextCopy.textContent = "Run an operator check to choose the first actions.";
    renderPlanCommunicationPrompt();
    return;
  }
  roadmapNextButton.disabled = false;
  roadmapNextButton.textContent = "Approve actions";
  roadmapNextButton.dataset.approvalState = "ready";
  if (roadmapNextCopy) {
    roadmapNextCopy.textContent = "Approve once. Lumi takes the first step and reports back.";
  }
  renderPlanCommunicationPrompt();
  updateFixSelectionUi();
}

function updateAdsCardsFromIntegrations(status) {
  latestIntegrationStatus = status;
  Object.entries(fullAuditToolKeys).forEach(([tool, key]) => {
    const provider = status?.ads?.providers?.[key];
    if (!provider) return;
    const cards = [
      ...document.querySelectorAll(`[data-start-tool="${tool}"]`),
      ...document.querySelectorAll(`[data-audit-tool="${tool}"]`),
    ];
    cards.forEach((card) => {
      const readable = providerReadableForUser(tool, provider);
      const connected = Boolean(provider.connected);
      card.classList.toggle("connected", readable || connected);
      card.classList.toggle("needs-connection", !connected && !readable);
      card.dataset.connectionState = readable ? "ready" : connected ? "connected" : "needs_connection";
      const label = card.querySelector("em");
      if (label) {
        label.textContent = readable ? "Ready" : connected ? "Connected" : provider.oauth_configured === false ? "Setup needed" : "Connect";
      }
    });
    if (providerReadableForUser(tool, provider)) selectedStarterTools.add(tool);
    else selectedStarterTools.delete(tool);
  });
  updateStarterToolsSummary();
  updateUnlockSummary();
  renderResultIntegrations();
}

function updateUnlockSummary() {
  const selectedTools = [...auditToolCards].filter((card) => card.classList.contains("connected"));
  const connectedCount = selectedTools.length;
  const totalTools = auditToolCards.length || 4;
  const degrees = Math.round((connectedCount / totalTools) * 360);
  if (toolCount) toolCount.textContent = `${connectedCount}/${totalTools}`;
  if (progressRing) {
    progressRing.style.background = `conic-gradient(var(--chartreuse) ${degrees}deg, rgba(255, 255, 255, 0.08) ${degrees}deg 360deg)`;
  }
  const readySources = readableFullAuditLabels();
  if (readySources.length) {
    unlockSummary.textContent = `${readySources.join(", ")} ready for campaign data. Writes still need approval.`;
    return;
  }
  const connectedSources = Object.keys(fullAuditToolKeys).filter((tool) => adsProviderForTool(tool)?.connected);
  if (connectedSources.length) {
    unlockSummary.textContent = `${connectedSources.join(", ")} connected. Adapter data setup is still pending.`;
    return;
  }
  if (!connectedCount) {
    unlockSummary.textContent = "Website scan works now. Connect Google Ads or Meta Ads to unlock live campaign data.";
    return;
  }
  unlockSummary.textContent = `${selectedTools.map((card) => card.dataset.auditTool).join(", ")} connected. Other provider actions stay approval-gated.`;
}

function renderSlackStatus(status) {
  latestSlackStatus = status;
  if (!connectSlackButton || !slackCardStatus) return;
  const connected = Boolean(status?.connected && status?.channel_configured);
  const slackStarterCards = [...document.querySelectorAll(`[data-start-tool="Slack"]`)];
  connectSlackButton.classList.toggle("connected", connected);
  if (connected) {
    markConnectorConnected("Slack");
    slackCardStatus.textContent = "Connected";
    maybeNotifySlackWelcome(status);
    slackStarterCards.forEach((card) => {
      card.classList.add("connected");
      card.classList.remove("tool-selected");
      const label = card.querySelector("em");
      if (label) label.textContent = "Connected";
    });
    if (startSlackTool) {
      selectedStarterTools.add("Slack");
    }
    updateStarterToolsSummary();
    updatePlanApprovalGate();
    renderResultIntegrations();
    return;
  }
  slackCardStatus.textContent = status?.oauth_configured ? "Connect" : "Setup needed";
  slackStarterCards.forEach((card) => {
    card.classList.remove("connected");
    const label = card.querySelector("em");
    if (label && !card.classList.contains("tool-selected")) {
      label.textContent = status?.oauth_configured ? "Connect" : "Setup needed";
    }
  });
  updateStarterToolsSummary();
  updatePlanApprovalGate();
  renderResultIntegrations();
}

function addMessage(author, text) {
  const node = document.createElement("div");
  const paragraph = document.createElement("p");
  node.className = `message ${author}`;
  paragraph.textContent = text;
  node.appendChild(paragraph);
  chatFeed.appendChild(node);
  chatFeed.scrollTop = chatFeed.scrollHeight;
  return node;
}

function addUserNoteToPlan(text) {
  const firstSection = document.querySelector(".roadmap-notes");
  if (!firstSection) return;
  const item = document.createElement("div");
  const itemTitle = document.createElement("strong");
  const itemBody = document.createElement("p");
  item.className = "audit-decision-card";
  itemTitle.textContent = "User note";
  itemBody.contentEditable = "true";
  itemBody.textContent = text;
  item.appendChild(itemTitle);
  item.appendChild(itemBody);
  firstSection.appendChild(item);
}

function addActivity(message, state = "active") {
  if (!activityFeed) return;
  const row = document.createElement("div");
  const marker = document.createElement("span");
  const body = document.createElement("p");
  const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  row.className = `activity-row ${state}`;
  body.innerHTML = `<strong>${time}</strong> ${message}`;
  row.appendChild(marker);
  row.appendChild(body);
  activityFeed.appendChild(row);
  activityFeed.scrollTop = activityFeed.scrollHeight;
}

function resetActivityLog(audit) {
  if (!activityFeed) return;
  activityFeed.innerHTML = "";
  if (!audit) return;
  addActivity("Website audit completed.", "done");
  addActivity("Operator action queue prepared.", "done");
}

function renderList(node, items) {
  if (!node) return;
  node.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    node.appendChild(li);
  });
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderExecutionOperatorModel(payload = {}) {
  if (executionActionRegistry) {
    const firstTask = (payload.tasks || []).find((task) => task.type !== "send_slack_update");
    const title = firstTask?.title || (payload.audit_id ? "Fix in progress" : "Waiting for approval");
    const summary = firstTask?.execution?.artifact?.summary
      || firstTask?.execution?.result
      || (payload.audit_id ? "Lumy is preparing the approved work." : "Approve a fix to start.");
    executionActionRegistry.innerHTML = `
      <span>Now</span>
      <h4>${escapeHtml(title)}</h4>
      <p>${escapeHtml(summary)}</p>
    `;
  }
  if (consoleState) consoleState.textContent = `operator model ready for ${payload.audit_id || "mock audit"}`;
}

function shortText(value, max = 150) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}...`;
}

function hostLabel(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value || "website";
  }
}

function humanFinding(text) {
  const value = String(text || "");
  const lower = value.toLowerCase();
  if (lower.includes("gtm") || lower.includes("ga4") || lower.includes("meta pixel")) {
    return "Tracking is unclear.";
  }
  return shortText(value || "No clear blocker found.", 92);
}

function humanReason(text) {
  const value = String(text || "");
  const lower = value.toLowerCase();
  if (lower.includes("gtm") || lower.includes("ga4") || lower.includes("meta pixel")) {
    return "Needed before budget decisions.";
  }
  if (lower.includes("paid traffic") || lower.includes("budget allocation")) return "Turn the scan into a go/no-go note.";
  if (lower.includes("report") || lower.includes("slack")) return "Share ready or blocked status.";
  return shortText(value || "Connect ad account data before stronger claims.", 96);
}

function humanTaskTitle(text) {
  const value = String(text || "");
  const lower = value.toLowerCase();
  if (lower.includes("connect google ads proof")) return "Connect Google Ads";
  if (lower.includes("connect meta ads proof")) return "Connect Meta Ads";
  if (lower.includes("conversion proof")) return value.replace(/conversion proof/ig, "conversion tracking");
  if (lower === "check tracking" || lower === "verify tracking") return "Verify conversion tracking";
  if (lower.includes("watch") || lower.includes("recurring")) return "Weekly check";
  if (lower.includes("paid traffic") || lower.includes("readiness")) return "Draft readiness note";
  if (lower.includes("slack") || lower.includes("summary")) return "Send Slack update";
  return shortText(value, 56);
}

function providerStatusLabel(status) {
  if (status === "available") return "available";
  if (status === "partial") return "partial";
  if (status === "requested_not_connected") return "missing";
  return "not requested";
}

function statusClass(status) {
  if (["ok", "available", "captured"].includes(status)) return "ok";
  if (["partial", "warning", "fallback"].includes(status)) return "warning";
  if (["issue", "missing", "requested_not_connected"].includes(status)) return "issue";
  return "muted";
}

function addChecklistRow(node, { label, status, title, copy, details = [] }) {
  if (!node) return;
  const row = document.createElement("div");
  row.className = `checklist-row ${statusClass(status)}`;
  const badge = document.createElement("span");
  const body = document.createElement("div");
  const heading = document.createElement("strong");
  const paragraph = document.createElement("p");
  badge.textContent = label;
  heading.textContent = title;
  paragraph.textContent = copy;
  body.appendChild(heading);
  body.appendChild(paragraph);
  if (details.length) {
    const list = document.createElement("ul");
    details.slice(0, 3).forEach((detail) => {
      const item = document.createElement("li");
      item.textContent = detail;
      list.appendChild(item);
    });
    body.appendChild(list);
  }
  row.appendChild(badge);
  row.appendChild(body);
  node.appendChild(row);
}

function renderAuditMeta(audit, output) {
  if (!auditReportMeta) return;
  const evidence = providerEvidenceState(audit);
  const taskCount = Math.min(output.tasks?.length || 1, 4);
  const screenshotStatus = audit.website?.screenshot?.status === "captured" ? "Screenshot captured" : "Screenshot missing";
  const providerStatus = evidence.status === "available"
    ? "Ads data present"
    : evidence.status === "partial"
      ? "Partial account data"
      : "Ads data missing";
  auditReportMeta.innerHTML = "";
  [screenshotStatus, providerStatus, `${taskCount} actions`].forEach((label) => {
    const item = document.createElement("span");
    item.textContent = label;
    auditReportMeta.appendChild(item);
  });
}

function signalsState(audit) {
  return audit.website?.signals || {};
}

function providerEvidenceState(audit) {
  return audit.provider_evidence || { status: "not_requested", requested_sources: [], available_sources: [], missing_fields: [], claims: [] };
}

function providerItem(audit, provider) {
  return providerEvidenceState(audit).items?.find((item) => item.provider === provider) || null;
}

function tabProvider(tab) {
  return {
    google: "Google Ads",
    meta: "Meta Ads",
    gtm: "GTM",
    ga4: "GA4",
  }[tab] || null;
}

function sourceAvailability(audit, tab) {
  if (tab === "website") return "available";
  if (tab === "analytics") {
    const signals = signalsState(audit);
    const hints = signals.trackingHints || {};
    const hasHint = Boolean(hints.gtm || hints.ga4 || hints.metaPixel);
    const hasProvider = ["GTM", "GA4"].some((provider) => {
      const item = providerItem(audit, provider);
      return item && ["available", "partial"].includes(item.status);
    });
    if (hasProvider) return "available";
    if (hasHint) return "partial";
    return "missing";
  }
  const provider = tabProvider(tab);
  const item = provider ? providerItem(audit, provider) : null;
  if (item && ["available", "partial"].includes(item.status)) return item.status;
  if (audit.selected_sources?.includes(provider)) return "missing";
  return "not_connected";
}

function tableRow(status, item, evidence, next) {
  return { status, item, evidence, next };
}

function websiteRows(audit) {
  const signals = signalsState(audit);
  const hints = signals.trackingHints || {};
  return [
    tableRow(
      signals.title ? "OK" : "Missing",
      "Page identity",
      signals.title ? `Title: ${signals.title}` : "No title extracted.",
      signals.title ? "No action needed." : "Add a clear page title."
    ),
    tableRow(
      signals.ctas?.length ? "OK" : "Missing",
      "CTA",
      signals.ctas?.length ? signals.ctas.slice(0, 4).join(", ") : "No strong CTA text found.",
      signals.ctas?.length ? "Map primary CTA to conversion event." : "Add a visible primary CTA."
    ),
    tableRow(
      hints.gtm || hints.ga4 || hints.metaPixel ? "Check" : "Missing",
      "Tracking hints",
      `Tag manager: ${hints.gtm ? "visible" : "not visible"}; analytics tag: ${hints.ga4 ? "visible" : "not visible"}; Meta Pixel: ${hints.metaPixel ? "visible" : "not visible"}.`,
      "Verify the real event path before budget decisions."
    ),
    tableRow(
      signals.forms ? "OK" : "Check",
      "Lead capture",
      signals.forms ? "Form detected in public HTML." : "No form detected in public HTML.",
      signals.forms ? "Confirm form submit event." : "Confirm CTA destination and lead event."
    ),
  ];
}

function providerRows(audit, provider) {
  const item = providerItem(audit, provider);
  if (!item || !["available", "partial"].includes(item.status)) return [];
  if (provider === "GA4") {
    return [
      tableRow("OK", "Property", item.property_id || "Property id missing.", item.property_id ? "Use as measurement context." : "Add property id to snapshot."),
      tableRow("OK", "Traffic", `${item.metrics?.active_users ?? "n/a"} active users; ${item.metrics?.sessions ?? "n/a"} sessions.`, "Compare against paid traffic volume."),
      tableRow(item.metrics?.key_events !== null ? "OK" : "Missing", "Key events", `${item.metrics?.key_events ?? "Missing"} key events.`, "Map key event to the primary conversion."),
    ];
  }
  const conversionBreakdown = item.data_quality?.conversion_breakdown || {};
  const objectiveSummary = item.data_quality?.objective_summary || [];
  const rows = [
    tableRow("OK", "Spend", `${item.metrics?.spend ?? "n/a"} ${item.metrics?.currency || ""}`.trim(), "Use spend as budget context."),
    tableRow("OK", "Traffic", `${item.metrics?.clicks ?? "n/a"} clicks; ${item.metrics?.impressions ?? "n/a"} impressions.`, "Check whether traffic volume is enough for decisions."),
  ];
  if (provider === "Meta Ads") {
    rows.push(
      tableRow(
        Object.keys(conversionBreakdown).length ? "Review" : "Missing",
        "Event breakdown",
        Object.keys(conversionBreakdown).length
          ? eventBreakdownText(conversionBreakdown, objectiveSummary)
          : "No Meta event breakdown available.",
        "Use this as context, not as a budget decision until mapped.",
      ),
    );
  }
  rows.push(
    tableRow(
      item.metrics?.conversions !== null ? (item.data_quality?.efficiency_claims === "blocked_until_mapping_validated" ? "Review" : "OK") : "Missing",
      "Conversions / results",
      item.data_quality?.efficiency_claims === "blocked_until_mapping_validated"
        ? `${item.metrics?.conversions ?? "Missing"} reported; mapping needs validation.`
        : `${item.metrics?.conversions ?? "Missing"} reported.`,
      item.data_quality?.efficiency_claims === "blocked_until_mapping_validated"
        ? "Validate the business event before CPA/ROAS decisions."
        : "Confirm event quality before scaling.",
    ),
    tableRow(item.top_campaigns?.length ? "OK" : "Missing", "Campaign view", item.top_campaigns?.[0]?.label || "No campaign breakdown.", "Review top campaign before recommendations."),
  );
  return rows;
}

function missingSourcePanel(audit, tab) {
  const provider = tabProvider(tab);
  const selected = audit.selected_sources?.includes(provider);
  const wrap = document.createElement("div");
  const title = document.createElement("h4");
  const copy = document.createElement("p");
  const button = document.createElement("button");
  wrap.className = "missing-source-panel";
  title.textContent = `${provider} is not connected`;
  copy.textContent = selected
    ? `${provider} was selected, but this run does not have readable account data.`
    : `Connect ${provider} to turn this tab from assumptions into account-backed data.`;
  button.type = "button";
  button.className = "secondary-action";
  button.textContent = fullAuditTools.has(provider) ? "Open connector" : "View integrations";
  button.addEventListener("click", () => {
    setResultView("integrations");
    if (fullAuditTools.has(provider)) startConnector(provider);
  });
  wrap.appendChild(title);
  wrap.appendChild(copy);
  wrap.appendChild(button);
  return wrap;
}

function compactContextList(items, limit = 8) {
  return [...new Set((items || [])
    .map((item) => String(item || "").replace(/\s+/g, " ").trim())
    .filter(Boolean))]
    .slice(0, limit);
}

function contextProviderDetail(item = {}) {
  const metrics = item.metrics || {};
  const parts = [];
  if (Number.isFinite(metrics.spend)) parts.push(`${metrics.spend} ${metrics.currency || ""}`.trim());
  if (Number.isFinite(metrics.clicks)) parts.push(`${metrics.clicks} clicks`);
  if (Number.isFinite(metrics.impressions)) parts.push(`${metrics.impressions} impressions`);
  if (Number.isFinite(metrics.conversions)) parts.push(`${metrics.conversions} conversions/results`);
  if (Number.isFinite(metrics.key_events)) parts.push(`${metrics.key_events} key events`);
  if (parts.length) return parts.join("; ");
  if (item.claims?.[0]?.text) return item.claims[0].text;
  if (item.missing_fields?.length) return item.missing_fields[0];
  return `${item.status || "unknown"} evidence`;
}

function metaMappingBlocked(audit) {
  const meta = providerItem(audit, "Meta Ads");
  return meta?.data_quality?.efficiency_claims === "blocked_until_mapping_validated";
}

function anomalyFlag(severity, title, detail, next) {
  return { severity, title, detail, next };
}

function detectClientAnomalies(audit) {
  const evidence = providerEvidenceState(audit);
  const signals = signalsState(audit);
  const hints = signals.trackingHints || {};
  const flags = [];
  (evidence.items || []).forEach((item) => {
    const metrics = item.metrics || {};
    const provider = item.provider || "Provider";
    const spend = Number(metrics.spend || 0);
    const conversions = Number(metrics.conversions ?? metrics.results ?? 0);
    if (spend > 0 && item.data_quality?.efficiency_claims === "blocked_until_mapping_validated") {
      flags.push(anomalyFlag(
        "high",
        `${provider} spend has unvalidated conversions`,
        `${provider} reports spend, but conversion mapping is not validated.`,
        "Validate the business event before CPA, ROAS, scale, or hold recommendations.",
      ));
    }
    if (spend > 0 && conversions === 0) {
      flags.push(anomalyFlag(
        "high",
        `${provider} spend has zero reported conversions`,
        `${provider} has spend but no reported conversions/results in this evidence set.`,
        "Check tracking, landing page fit, and campaign objective before more spend.",
      ));
    }
    const topSpend = Number(item.top_campaigns?.[0]?.spend || 0);
    if (spend > 0 && topSpend / spend >= 0.6) {
      flags.push(anomalyFlag(
        "medium",
        `${provider} spend is concentrated`,
        `${item.top_campaigns[0].label || "Top campaign"} carries at least 60% of visible spend.`,
        "Review the top campaign before changing account-level budget.",
      ));
    }
    if (item.status === "requested_not_connected") {
      flags.push(anomalyFlag(
        "medium",
        `${provider} proof is missing`,
        `${provider} was requested, but no readable evidence was loaded.`,
        "Connect or import this source before relying on full-audit conclusions.",
      ));
    }
  });
  if (!hints.gtm && !hints.ga4 && !hints.metaPixel) {
    flags.push(anomalyFlag(
      "medium",
      "Tracking is not visible in public HTML",
      "The scan did not find public website tracking hints.",
      "Verify the real event path before treating this as a budget-ready audit.",
    ));
  }
  if (signals.ctas?.length && !signals.forms) {
    flags.push(anomalyFlag(
      "low",
      "CTA exists but public form is not detected",
      "The page has CTA text, but no form was found in public HTML.",
      "Confirm the CTA destination and lead event.",
    ));
  }
  const seen = new Set();
  return flags.filter((flag) => {
    const key = `${flag.severity}:${flag.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
}

function buildClientDecisionContext(audit) {
  const evidence = providerEvidenceState(audit);
  const signals = signalsState(audit);
  const sourceSummary = [
    {
      label: "Website",
      status: "available",
      detail: signals.title ? `Title: ${signals.title}` : `Scanned ${audit.url || "website"}`,
    },
    ...(evidence.items || []).map((item) => ({
      label: item.provider || "Provider",
      status: item.status || "unknown",
      detail: contextProviderDetail(item),
    })),
  ];
  const known = new Set(sourceSummary.map((source) => source.label));
  (audit.selected_sources || [])
    .filter((source) => ["Google Ads", "Meta Ads"].includes(source) && !known.has(source))
    .forEach((source) => {
      sourceSummary.push({
        label: source,
        status: "missing",
        detail: "Selected for this run, but no readable account proof was loaded.",
      });
    });

  const hints = signals.trackingHints || {};
  const assumptions = [
    "Provider data is treated as decision evidence first.",
    "Any external account write waits for explicit approval.",
    !evidence.available_sources?.length ? "Paid-media decisions are not supported by account evidence in this run." : "",
    evidence.status === "partial" ? "The audit has partial provider proof, so missing sources may change the action priority." : "",
    metaMappingBlocked(audit) ? "Meta conversion numbers are context only until the business event mapping is validated." : "",
    !hints.gtm && !hints.ga4 && !hints.metaPixel ? "Public HTML does not prove website conversion tracking." : "",
  ];
  const missingProof = [
    ...(audit.audit?.missing_data || []),
    ...(evidence.missing_fields || []),
    metaMappingBlocked(audit) ? "Validated mapping between Meta reported events and the business conversion." : "",
  ];
  const blockedActions = [
    "No Google Ads or Meta Ads writes from this approval.",
    "No budget, CPA, ROAS, or scaling decision until conversion mapping is confirmed.",
    "Slack messages are limited to connected, fix-ready, approved, and needs-action status updates.",
    metaMappingBlocked(audit) ? "Do not use Meta CPA/ROAS as a recommendation input until event mapping is verified." : "",
  ];

  return {
    audit_id: audit.audit_id,
    url: audit.url || "",
    source_summary: sourceSummary.slice(0, 8),
    anomaly_flags: detectClientAnomalies(audit),
    assumptions: compactContextList(assumptions, 8),
    missing_proof: compactContextList(missingProof.length ? missingProof : ["No critical proof gap captured by the audit."], 10),
    blocked_actions: compactContextList(blockedActions, 8),
    user_notes: "",
  };
}

function contextStatusText(status) {
  if (status === "available") return "ready";
  if (status === "partial") return "partial";
  if (status === "missing" || status === "requested_not_connected") return "missing";
  return "check";
}

function appendContextList(parent, items) {
  const list = document.createElement("ul");
  items.forEach((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    list.appendChild(item);
  });
  parent.appendChild(list);
}

function appendContextBlock(parent, title, items) {
  const block = document.createElement("div");
  const heading = document.createElement("h4");
  block.className = "context-block";
  heading.textContent = title;
  block.appendChild(heading);
  appendContextList(block, items);
  parent.appendChild(block);
}

async function loadDecisionContext(auditId) {
  const response = await fetch(`/api/context?audit_id=${encodeURIComponent(auditId)}`);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Context load failed.");
  latestDecisionContext = payload.context;
  if (latestAudit?.audit_id === auditId) renderCompanyContext(latestAudit);
}

function companyContextStatusLabel(status) {
  if (status === "confirmed") return "Confirmed";
  if (status === "inferred") return "Inferred";
  return "Missing";
}

function readOfficeContextState() {
  try {
    return JSON.parse(window.localStorage.getItem(OFFICE_CONTEXT_STATE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeOfficeContextState(answers) {
  window.localStorage.setItem(OFFICE_CONTEXT_STATE_KEY, JSON.stringify({ answers, updated_at: new Date().toISOString() }));
}

function renderOfficeContextFallback() {
  if (!companyContextPanel) return;
  const saved = readOfficeContextState();
  const answers = saved.answers || {};
  const summary = document.createElement("div");
  const grid = document.createElement("div");
  const actions = document.createElement("div");
  const save = document.createElement("button");
  const status = document.createElement("span");

  companyContextPanel.innerHTML = "";
  summary.className = "company-context-summary";
  summary.innerHTML = `
    <strong>${OFFICE_CONTEXT_FIELDS.length}/${OFFICE_CONTEXT_FIELDS.length} fields</strong>
    <span>${saved.updated_at ? "Edited locally" : "Default mock context"}</span>
  `;

  grid.className = "company-context-grid";
  OFFICE_CONTEXT_FIELDS.forEach((field) => {
    const card = document.createElement("article");
    const head = document.createElement("div");
    const label = document.createElement("span");
    const state = document.createElement("em");
    const prompt = document.createElement("strong");
    const textarea = document.createElement("textarea");

    card.className = "company-question-card confirmed";
    card.dataset.questionId = field.id;
    head.className = "company-question-head";
    label.textContent = field.label;
    state.textContent = "Editable";
    prompt.textContent = field.question;
    textarea.value = answers[field.id] || field.answer;
    textarea.maxLength = 1200;
    textarea.rows = 3;
    textarea.dataset.companyContextAnswer = field.id;

    head.appendChild(label);
    head.appendChild(state);
    card.appendChild(head);
    card.appendChild(prompt);
    card.appendChild(textarea);
    grid.appendChild(card);
  });

  actions.className = "company-context-actions";
  save.type = "button";
  save.className = "secondary-action";
  save.textContent = "Save context";
  status.textContent = saved.updated_at ? "Loaded from local mock." : "Editable mock context.";
  save.addEventListener("click", () => {
    const nextAnswers = {};
    companyContextPanel.querySelectorAll("[data-company-context-answer]").forEach((input) => {
      nextAnswers[input.dataset.companyContextAnswer] = input.value;
    });
    writeOfficeContextState(nextAnswers);
    status.textContent = "Saved locally.";
    showToast("Context saved locally.");
  });

  actions.appendChild(save);
  actions.appendChild(status);
  companyContextPanel.appendChild(summary);
  companyContextPanel.appendChild(grid);
  companyContextPanel.appendChild(actions);
}

function renderCompanyContext(audit) {
  if (!companyContextPanel) return;
  if (!audit?.audit_id) {
    renderOfficeContextFallback();
    return;
  }
  const context = latestDecisionContext?.audit_id === audit.audit_id ? latestDecisionContext : null;
  if (!context?.company_context) {
    companyContextPanel.innerHTML = "<p>Building company context from available sources.</p>";
    if (!fetchedDecisionContextIds.has(audit.audit_id)) {
      fetchedDecisionContextIds.add(audit.audit_id);
      loadDecisionContext(audit.audit_id).catch((error) => {
        companyContextPanel.innerHTML = `<p>${error.message}</p>`;
      });
    }
    return;
  }

  const companyContext = context.company_context;
  const summary = document.createElement("div");
  const grid = document.createElement("div");
  const actions = document.createElement("div");
  const save = document.createElement("button");
  const status = document.createElement("span");

  companyContextPanel.innerHTML = "";
  summary.className = "company-context-summary";
  summary.innerHTML = `
    <strong>${companyContext.completion.answered}/${companyContext.completion.total} answered</strong>
    <span>${companyContext.completion.confirmed} confirmed · ${companyContext.completion.missing} missing</span>
  `;

  grid.className = "company-context-grid";
  (companyContext.questions || []).forEach((question) => {
    const card = document.createElement("article");
    const head = document.createElement("div");
    const label = document.createElement("span");
    const state = document.createElement("em");
    const prompt = document.createElement("strong");
    const textarea = document.createElement("textarea");
    const evidence = document.createElement("p");

    card.className = `company-question-card ${question.status}`;
    card.dataset.questionId = question.id;
    head.className = "company-question-head";
    label.textContent = question.label;
    state.textContent = companyContextStatusLabel(question.status);
    if (question.id === "meta_event_mapping" && question.status === "inferred") {
      state.textContent = "Lumy inferred";
    }
    prompt.textContent = question.question;
    textarea.value = question.user_answer || question.inferred_answer || question.answer || "";
    textarea.placeholder = question.id === "meta_event_mapping"
      ? "Lumy will infer this first. Edit only if the event is wrong."
      : question.missing || "Add client-confirmed context.";
    textarea.maxLength = 1200;
    textarea.rows = 3;
    textarea.dataset.companyContextAnswer = question.id;
    evidence.className = "company-question-evidence";
    evidence.textContent = (question.evidence || [])
      .map((item) => `${item.source}: ${item.detail}`)
      .filter(Boolean)
      .slice(0, 2)
      .join(" · ");

    head.appendChild(label);
    head.appendChild(state);
    card.appendChild(head);
    card.appendChild(prompt);
    card.appendChild(textarea);
    if (evidence.textContent) card.appendChild(evidence);
    grid.appendChild(card);
  });

  actions.className = "company-context-actions";
  save.type = "button";
  save.className = "secondary-action";
  save.textContent = "Save company context";
  status.textContent = context.updated_at ? "Context loaded." : "Generated from sources.";
  save.addEventListener("click", async () => {
    const answers = {};
    companyContextPanel.querySelectorAll("[data-company-context-answer]").forEach((input) => {
      answers[input.dataset.companyContextAnswer] = input.value;
    });
    save.disabled = true;
    status.textContent = "Saving...";
    try {
      const response = await fetch("/api/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit_id: audit.audit_id, answers }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Context save failed.");
      latestDecisionContext = payload.context;
      renderCompanyContext(audit);
      showToast("Company context saved.");
    } catch (error) {
      status.textContent = error.message;
    } finally {
      save.disabled = false;
    }
  });
  actions.appendChild(save);
  actions.appendChild(status);

  companyContextPanel.appendChild(summary);
  companyContextPanel.appendChild(grid);
  companyContextPanel.appendChild(actions);
}

function integrationRowForTool(tool) {
  if (fullAuditTools.has(tool)) {
    const provider = adsProviderForTool(tool);
    const readable = providerReadableForUser(tool, provider);
    const connected = Boolean(provider?.connected);
    const managedInPipeboard = provider?.auth_provider === "pipeboard";
    const mockMode = Boolean(provider?.mock_mode || provider?.auth_provider === "mock");
    return {
      tool,
      badge: tool === "Google Ads" ? "G" : "M",
      state: readable ? "ready" : connected || mockMode ? "needs-action" : "missing",
      status: readable
        ? (provider?.status_label || "Ready")
        : mockMode
          ? (provider?.status_label || "Handoff mock")
          : connected
            ? "Connected"
            : (provider?.oauth_configured === false ? "Setup needed" : "Needs OAuth"),
      detail: readable
        ? "Ready for the next audit."
        : mockMode
          ? (provider?.detail_label || "Real connector is parked for implementation; Lumy uses demo context in this MVP.")
          : connected
          ? "Data read setup is still pending."
          : managedInPipeboard
            ? "Reconnect or select the account in Pipeboard."
            : "Connect this source.",
      action: readable ? "Reconnect" : (provider?.action_label || (managedInPipeboard ? "Open Pipeboard" : "Open connector")),
      onClick: () => startConnector(tool),
    };
  }

  if (tool === "Slack") {
    const connected = Boolean(latestSlackStatus?.connected && latestSlackStatus?.channel_configured);
    return {
      tool,
      badge: "S",
      state: connected ? "ready" : "missing",
      status: connected ? (latestSlackStatus?.status_label || "Ready") : (latestSlackStatus?.oauth_configured === false ? "Setup needed" : "Needs OAuth"),
      detail: connected
        ? "Slack messages are ready."
        : "Connect Slack for fix updates.",
      action: connected ? "Reconnect" : "Open Slack",
      onClick: () => startConnector("Slack"),
    };
  }

  return {
    tool,
    badge: "?",
    state: "missing",
    status: "Unavailable",
    detail: "This connector is outside the current MVP workflow.",
  };
}

function renderResultIntegrations() {
  if (!resultIntegrationsPanel) return;
  resultIntegrationsPanel.innerHTML = "";
  ["Google Ads", "Meta Ads", "Slack"].forEach((tool) => {
    const item = integrationRowForTool(tool);
    const row = document.createElement("article");
    const logo = document.createElement("span");
    const body = document.createElement("div");
    const head = document.createElement("div");
    const title = document.createElement("strong");
    const status = document.createElement("em");
    const detail = document.createElement("p");

    row.className = `result-integration-row ${item.state}`;
    logo.className = "result-integration-logo";
    logo.textContent = item.badge;
    title.textContent = item.tool;
    status.textContent = item.status;
    detail.textContent = item.detail;
    head.appendChild(title);
    head.appendChild(status);
    body.appendChild(head);
    body.appendChild(detail);
    row.appendChild(logo);
    row.appendChild(body);

    if (item.onClick) {
      const action = document.createElement("button");
      action.type = "button";
      action.className = "secondary-action compact";
      action.textContent = item.action;
      action.addEventListener("click", item.onClick);
      row.appendChild(action);
    }

    resultIntegrationsPanel.appendChild(row);
  });
}

function auditCheck(status, title, detail = "", next = "") {
  return {
    status,
    title: shortText(title, 82),
    detail: shortText(detail, 110),
    next: shortText(next, 110),
  };
}

function flattenSectionChecks(sections = []) {
  return sections.flatMap((section) => section.checks || []);
}

function checkValue(check = {}) {
  if (check.status === "pass") return 1;
  if (check.status === "review") return 0.5;
  return 0;
}

function scoreFromSections(sections = []) {
  const checks = flattenSectionChecks(sections);
  if (!checks.length) return 0;
  const score = checks.reduce((sum, check) => sum + checkValue(check), 0) / checks.length;
  return Math.max(0, Math.min(100, Math.round(score * 100)));
}

function sectionStatus(checks = []) {
  if (checks.some((check) => check.status === "fail")) return "fail";
  if (checks.some((check) => check.status === "review")) return "review";
  return "pass";
}

function sourceScoreStatus(score) {
  if (score >= 75) return "pass";
  if (score >= 45) return "review";
  return "fail";
}

function checkedCount(sections = []) {
  const checks = flattenSectionChecks(sections);
  return {
    passed: checks.filter((check) => check.status === "pass").length,
    total: checks.length,
  };
}

function hasWebsiteText(signals = {}, pattern) {
  const text = [
    signals.title,
    signals.description,
    ...(signals.headings?.h1 || []),
    ...(signals.headings?.h2 || []),
    ...(signals.ctas || []),
    signals.textSample,
    signals.renderedSourceText,
  ].filter(Boolean).join(" ");
  return pattern.test(text);
}

function hasMetricValue(value) {
  return value !== null && value !== undefined && value !== "" && value !== "n/a";
}

function websiteAuditSections(audit) {
  const signals = signalsState(audit);
  const hints = signals.trackingHints || {};
  const h1 = signals.headings?.h1 || [];
  const h2 = signals.headings?.h2 || [];
  const links = signals.links || [];
  const ctas = signals.ctas || [];
  const hasHttps = /^https:\/\//i.test(audit.website?.finalUrl || audit.url || "");
  const screenshotCaptured = audit.website?.screenshot?.status === "captured";
  const hasTrust = hasWebsiteText(signals, /case study|testimonial|opini|review|client|customer|trusted|logo|wynik|result|proof/i);
  const hasPrivacy = links.some((link) => /privacy|cookie|terms|polityka|prywatno/i.test(`${link.href || ""} ${link.text || ""}`));
  const hasContact = hasWebsiteText(signals, /contact|kontakt|email|phone|telefon|address|adres|book|demo/i);

  return [
    {
      title: "First impression",
      checks: [
        auditCheck(signals.title ? "pass" : "fail", "Page title", signals.title || "Missing.", "Add a clear title."),
        auditCheck(h1.length ? "pass" : "fail", "H1 headline", h1[0] || "No H1 found.", "Add one clear benefit headline."),
        auditCheck(ctas.length ? "pass" : "fail", "Primary CTA", ctas.slice(0, 2).join(", ") || "No CTA found.", "Make the next action obvious."),
      ],
    },
    {
      title: "Conversion path",
      checks: [
        auditCheck(signals.conversionSignals ? "pass" : "review", "Conversion language", signals.conversionSignals ? "Visible." : "Needs confirmation.", "Name the expected conversion."),
        auditCheck(signals.forms ? "pass" : "review", "Lead capture", signals.forms ? `${signals.forms} form(s).` : "No form in public HTML.", "Confirm CTA destination."),
        auditCheck(hints.gtm || hints.ga4 || hints.metaPixel ? "review" : "fail", "Tracking hint", hints.gtm || hints.ga4 || hints.metaPixel ? "Some tags visible." : "No website tracking hint.", "Verify the real event."),
      ],
    },
    {
      title: "SEO basics",
      checks: [
        auditCheck(signals.description ? "pass" : "review", "Meta description", signals.description || "Not extracted.", "Add a clear SERP promise."),
        auditCheck(h1.length === 1 ? "pass" : h1.length ? "review" : "fail", "H1 structure", h1.length ? `${h1.length} H1 found.` : "No H1.", "Keep one main H1."),
        auditCheck((signals.wordCount || 0) >= 250 ? "pass" : "review", "Content depth", `${signals.wordCount || 0} words.`, "Add proof and specifics if thin."),
      ],
    },
    {
      title: "Speed and technical",
      checks: [
        auditCheck(hasHttps ? "pass" : "fail", "HTTPS", hasHttps ? "Secure URL." : "Non-HTTPS URL.", "Use HTTPS."),
        auditCheck(screenshotCaptured ? "pass" : "review", "Visual capture", screenshotCaptured ? "Captured." : "Screenshot missing.", "Re-run with browser capture."),
        auditCheck("review", "Core Web Vitals", "Not measured yet.", "Add PageSpeed/CrUX proof."),
      ],
    },
    {
      title: "Trust",
      checks: [
        auditCheck(hasTrust ? "pass" : "review", "Proof", hasTrust ? "Trust signal found." : "Proof not obvious.", "Add logos, results, or testimonials."),
        auditCheck(hasContact ? "pass" : "review", "Contact path", hasContact ? "Contact/demo signal found." : "Contact path unclear.", "Show what happens after CTA."),
        auditCheck(hasPrivacy ? "pass" : "review", "Privacy/cookies", hasPrivacy ? "Legal link found." : "Legal link not found in scan.", "Add visible privacy/cookies link."),
      ],
    },
  ].map((section) => ({ ...section, status: sectionStatus(section.checks) }));
}

function paidAuditSections(audit, provider) {
  const item = providerItem(audit, provider);
  const readable = Boolean(item && ["available", "partial"].includes(item.status));
  const metrics = item?.metrics || {};
  const dataQuality = item?.data_quality || {};
  const conversionBreakdown = dataQuality.conversion_breakdown || {};
  const hasEventBreakdown = Object.keys(conversionBreakdown).length > 0;
  const mappingBlocked = dataQuality.efficiency_claims === "blocked_until_mapping_validated";
  const topCampaign = item?.top_campaigns?.[0]?.label || "";
  const objective = (dataQuality.objective_summary || []).slice(0, 1).join(", ");

  return [
    {
      title: "Account data",
      checks: [
        auditCheck(readable ? "pass" : "fail", "Read-only account", readable ? "Connected." : "No readable account.", "Open connector."),
        auditCheck(hasMetricValue(metrics.spend) ? "pass" : "fail", "Spend", hasMetricValue(metrics.spend) ? `${metrics.spend} ${metrics.currency || ""}`.trim() : "Missing.", "Pull spend."),
        auditCheck(hasMetricValue(metrics.clicks) || hasMetricValue(metrics.impressions) ? "pass" : "fail", "Traffic", `${metrics.clicks ?? "n/a"} clicks · ${metrics.impressions ?? "n/a"} impressions`, "Pull clicks and impressions."),
      ],
    },
    {
      title: "Conversion tracking",
      checks: [
        auditCheck(hasMetricValue(metrics.conversions) ? (mappingBlocked ? "review" : "pass") : "fail", "Reported result", hasMetricValue(metrics.conversions) ? `${metrics.conversions} reported.` : "Missing.", "Validate business event."),
        auditCheck(provider === "Meta Ads" ? (hasEventBreakdown ? "review" : "fail") : "review", provider === "Meta Ads" ? "Event breakdown" : "Conversion action", provider === "Meta Ads" ? (hasEventBreakdown ? eventBreakdownText(conversionBreakdown, dataQuality.objective_summary || []) : "Missing.") : "Needs action mapping.", "Map to the primary conversion."),
        auditCheck(mappingBlocked ? "fail" : readable ? "review" : "fail", "CPA/ROAS safety", mappingBlocked ? "Mapping blocked." : readable ? "Needs final check." : "No account data.", "Do not scale before mapping."),
      ],
    },
    {
      title: "Campaign context",
      checks: [
        auditCheck(topCampaign ? "pass" : "review", "Top campaign", topCampaign || "No breakdown.", "Review highest-spend campaign."),
        auditCheck(provider === "Meta Ads" ? (objective ? "pass" : "review") : "review", provider === "Meta Ads" ? "Objective" : "Bidding context", objective || "Not extracted.", "Confirm optimization target."),
        auditCheck(readable ? "review" : "fail", "Next action", readable ? "Enough for supervised actions." : "Needs OAuth.", "Prepare one repair action."),
      ],
    },
  ].map((section) => ({ ...section, status: sectionStatus(section.checks) }));
}

function analyticsAuditSections(audit) {
  const signals = signalsState(audit);
  const hints = signals.trackingHints || {};
  const ga4Item = providerItem(audit, "GA4");
  const gtmItem = providerItem(audit, "GTM");
  const ga4Readable = Boolean(ga4Item && ["available", "partial"].includes(ga4Item.status));
  const gtmReadable = Boolean(gtmItem && ["available", "partial"].includes(gtmItem.status));
  const keyEvents = ga4Item?.metrics?.key_events;

  return [
    {
      title: "Tags",
      checks: [
        auditCheck(hints.gtm || gtmReadable ? "pass" : "fail", "Tag manager hint", hints.gtm || gtmReadable ? "Visible/provided." : "Not visible.", "Verify the event path."),
        auditCheck(hints.ga4 || ga4Readable ? "pass" : "fail", "Analytics tag hint", hints.ga4 || ga4Readable ? "Visible/provided." : "Not visible.", "Verify the analytics property."),
        auditCheck(hints.metaPixel ? "pass" : "fail", "Meta Pixel", hints.metaPixel ? "Visible." : "Not visible.", "Verify pixel firing."),
      ],
    },
    {
      title: "Measurement",
      checks: [
        auditCheck(ga4Readable ? "pass" : hints.ga4 ? "review" : "fail", "Analytics property", ga4Item?.property_id || (hints.ga4 ? "Public hint only." : "Missing."), "Verify conversion tracking before decisions."),
        auditCheck(hasMetricValue(keyEvents) ? "pass" : "review", "Key events", hasMetricValue(keyEvents) ? `${keyEvents} key events.` : "Not proven.", "Map key event."),
        auditCheck(signals.forms || signals.conversionSignals ? "review" : "fail", "Form/CTA tracking", signals.forms ? "Form exists." : signals.conversionSignals ? "CTA language exists." : "No surface.", "Confirm submit/click event."),
      ],
    },
    {
      title: "Decision safety",
      checks: [
        auditCheck(hints.gtm && hints.ga4 ? "review" : "fail", "Source of truth", hints.gtm && hints.ga4 ? "Likely present." : "Not enough proof.", "Pick primary conversion source."),
        auditCheck("review", "Attribution match", "Not compared yet.", "Compare website tracking vs ad platforms."),
        auditCheck("review", "Autonomy gate", "Writes stay blocked.", "Require approval for account changes."),
      ],
    },
  ].map((section) => ({ ...section, status: sectionStatus(section.checks) }));
}

function auditSourceModels(audit, output = {}) {
  if (Array.isArray(output.audit_scorecard?.sections) && output.audit_scorecard.sections.length) {
    return output.audit_scorecard.sections.map((source) => ({
      key: source.key,
      label: source.label,
      sections: (source.groups || []).map((group) => ({
        title: group.title,
        status: group.status,
        checks: group.checks || [],
      })),
      weight: source.weight || 0,
      score: source.score || 0,
      passed: source.passed || 0,
      total: source.total || 0,
      status: source.status || sourceScoreStatus(source.score || 0),
    }));
  }
  const websiteSections = websiteAuditSections(audit);
  const metaSections = paidAuditSections(audit, "Meta Ads");
  const googleSections = paidAuditSections(audit, "Google Ads");
  const analyticsSections = analyticsAuditSections(audit);
  const models = [
    { key: "website", label: "Website", sections: websiteSections, weight: 0.35 },
    { key: "meta", label: "Meta Ads", sections: metaSections, weight: 0.2 },
    { key: "google", label: "Google Ads", sections: googleSections, weight: 0.2 },
    { key: "analytics", label: "Website tracking", sections: analyticsSections, weight: 0.25 },
  ];
  return models.map((model) => {
    const score = scoreFromSections(model.sections);
    const counts = checkedCount(model.sections);
    const missingPenalty = model.key === "analytics" ? Math.min((output.missing_data || []).length * 2, 8) : 0;
    const adjustedScore = Math.max(0, score - missingPenalty);
    return {
      ...model,
      score: adjustedScore,
      passed: counts.passed,
      total: counts.total,
      status: sourceScoreStatus(adjustedScore),
    };
  });
}

function auditReadinessScore(audit, output = {}) {
  if (Number.isFinite(output.audit_scorecard?.score)) return output.audit_scorecard.score;
  const sources = auditSourceModels(audit, output);
  const weighted = sources.reduce((sum, source) => sum + source.score * source.weight, 0);
  const findingPenalty = Math.min((output.findings || []).filter((finding) => ["critical", "high"].includes(finding.severity)).length * 4, 12);
  return Math.max(1, Math.min(100, Math.round(weighted - findingPenalty)));
}

function auditScoreBand(score) {
  if (score >= 85) return { key: "ready", label: "Healthy", copy: "Ready for automation" };
  if (score >= 65) return { key: "ready", label: "Good", copy: "Small fixes needed" };
  if (score >= 45) return { key: "review", label: "Needs work", copy: "Fix before scaling" };
  if (score >= 25) return { key: "weak", label: "Poor", copy: "Setup issues found" };
  return { key: "weak", label: "Critical", copy: "Do not scale yet" };
}

function renderAuditScorecard(audit, output) {
  if (!auditScoreGauge || !auditSectionGrid) return;
  const score = auditReadinessScore(audit, output);
  const band = auditScoreBand(score);
  const sourceModels = auditSourceModels(audit, output);
  auditScoreGauge.style.setProperty("--score", String(score));
  auditScoreGauge.dataset.band = band.key;
  auditScoreValue.textContent = String(score);
  auditScoreLabel.textContent = band.label;
  auditScoreTitle.textContent = audit.url || hostLabel(audit.url);
  auditScoreCopy.textContent = band.copy;

  auditSectionGrid.innerHTML = "";
  sourceModels.forEach((source) => {
    const card = document.createElement("article");
    const gauge = document.createElement("span");
    const value = document.createElement("strong");
    const body = document.createElement("div");
    const title = document.createElement("h4");
    const meta = document.createElement("p");
    const status = document.createElement("em");
    card.className = "audit-source-score-card";
    card.dataset.status = source.status;
    gauge.className = "audit-mini-gauge";
    gauge.style.setProperty("--score", String(source.score));
    value.textContent = String(source.score);
    title.textContent = source.label;
    meta.textContent = `${source.passed}/${source.total}`;
    status.textContent = source.status === "pass" ? "Ready" : source.status === "review" ? "Review" : "Fix";
    gauge.appendChild(value);
    body.appendChild(title);
    body.appendChild(meta);
    card.appendChild(gauge);
    card.appendChild(body);
    card.appendChild(status);
    auditSectionGrid.appendChild(card);
  });
}

function renderAuditCheckRow(check) {
  const row = document.createElement("div");
  const mark = document.createElement("span");
  const body = document.createElement("div");
  const title = document.createElement("strong");
  const detail = document.createElement("p");
  const next = document.createElement("em");
  const reviewBadge = document.createElement("small");
  row.className = "audit-task-row";
  row.dataset.status = check.status;
  mark.textContent = check.status === "pass" ? "✓" : check.status === "fail" ? "×" : "!";
  title.textContent = check.title;
  detail.textContent = check.detail || "";
  next.textContent = check.next || "";
  reviewBadge.className = "manual-review-badge";
  reviewBadge.textContent = "Needs manual review";
  body.appendChild(title);
  if (detail.textContent) body.appendChild(detail);
  if (check.manual_review_required) body.appendChild(reviewBadge);
  row.appendChild(mark);
  row.appendChild(body);
  if (next.textContent) row.appendChild(next);
  return row;
}

function renderAuditTabs(audit) {
  if (!auditTabPanel) return;
  const models = auditSourceModels(audit, audit.audit || {});
  const modelByKey = new Map(models.map((model) => [model.key, model]));
  if (!modelByKey.has(activeAuditTab)) activeAuditTab = "website";

  auditSourceTabs.forEach((button) => {
    const model = modelByKey.get(button.dataset.auditTab);
    button.classList.toggle("active", button.dataset.auditTab === activeAuditTab);
    button.dataset.status = model?.status || "fail";
    button.textContent = model ? model.label : button.textContent;
  });

  const model = modelByKey.get(activeAuditTab) || models[0];
  auditTabPanel.innerHTML = "";
  const heading = document.createElement("div");
  const title = document.createElement("h3");
  const copy = document.createElement("p");
  heading.className = "audit-tab-heading compact";
  title.textContent = model.label;
  copy.textContent = `${model.passed}/${model.total} checks passed`;
  heading.appendChild(title);
  heading.appendChild(copy);
  auditTabPanel.appendChild(heading);

  const list = document.createElement("div");
  list.className = "audit-accordion-list";
  model.sections.forEach((section, index) => {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const dot = document.createElement("span");
    const titleNode = document.createElement("strong");
    const count = document.createElement("em");
    const checks = section.checks || [];
    const passed = checks.filter((check) => check.status === "pass").length;
    details.className = "audit-accordion-card";
    details.dataset.status = section.status;
    if (index === 0) details.open = true;
    dot.textContent = section.status === "pass" ? "✓" : section.status === "fail" ? "×" : "!";
    titleNode.textContent = section.title;
    count.textContent = `${passed}/${checks.length}`;
    summary.appendChild(dot);
    summary.appendChild(titleNode);
    summary.appendChild(count);
    details.appendChild(summary);
    checks.forEach((check) => details.appendChild(renderAuditCheckRow(check)));
    list.appendChild(details);
  });
  auditTabPanel.appendChild(list);
}

function renderCurrentState(audit, output) {
  if (!currentStateList) return;
  const signals = signalsState(audit);
  const evidence = providerEvidenceState(audit);
  const gaps = output.what_does_not_work || [];
  const works = output.what_works || [];
  const missingData = output.missing_data || [];
  const selectedSources = audit.selected_sources || [];
  const trackingHints = signals.trackingHints || {};
  const hasTrackingHint = Boolean(trackingHints.gtm || trackingHints.ga4 || trackingHints.metaPixel);
  const hasAdsData = evidence.available_sources?.some((source) => ["Google Ads", "Meta Ads"].includes(source));
  const hasCta = Boolean(signals.ctas?.length);
  const hasForm = Boolean(signals.forms);
  const hasScreenshot = audit.website?.screenshot?.status === "captured";

  currentStateList.innerHTML = "";
  addChecklistRow(currentStateList, {
    label: hasCta ? "OK" : "MISS",
    status: hasCta ? "ok" : "issue",
    title: "Website and CTA",
    copy: hasCta ? "The public page has visible CTA signals to audit." : "The public page does not expose a strong CTA signal.",
    details: [
      signals.title ? `Title: ${signals.title}` : "",
      signals.ctas?.length ? `CTA candidates: ${signals.ctas.slice(0, 3).join(", ")}` : "",
      hasForm ? "Form detected on page." : "No form detected in public HTML.",
    ].filter(Boolean),
  });
  addChecklistRow(currentStateList, {
    label: hasTrackingHint ? "CHECK" : "FIX",
    status: hasTrackingHint ? "warning" : "issue",
    title: "Tracking and conversion events",
    copy: hasTrackingHint
      ? "Some tracking hints are visible, but the real conversion setup still needs account proof."
      : "Public HTML does not clearly prove website conversion tracking.",
    details: [
      `Tag manager: ${trackingHints.gtm ? "visible" : "not visible"}`,
      `Analytics tag: ${trackingHints.ga4 ? "visible" : "not visible"}`,
      `Meta Pixel: ${trackingHints.metaPixel ? "visible" : "not visible"}`,
    ],
  });
  addChecklistRow(currentStateList, {
    label: hasAdsData ? "OK" : selectedSources.length ? "MISS" : "NONE",
    status: hasAdsData ? "ok" : "issue",
    title: "Ad account evidence",
    copy: hasAdsData
      ? `${evidence.available_sources.filter((source) => ["Google Ads", "Meta Ads"].includes(source)).join(" + ")} data is available for this audit.`
      : "Google Ads / Meta Ads performance data is not available in this run.",
    details: [
      selectedSources.length ? `Requested: ${selectedSources.join(", ")}` : "No full-audit source selected.",
      evidence.missing_fields?.find((field) => field.includes("Google Ads")) || "",
      evidence.missing_fields?.find((field) => field.includes("Meta Ads")) || "",
    ].filter(Boolean),
  });
  addChecklistRow(currentStateList, {
    label: evidence.status === "available" && !gaps.length ? "READY" : "BLOCK",
    status: evidence.status === "available" && !gaps.length ? "ok" : "warning",
    title: "Decision readiness",
    copy: evidence.status === "available"
      ? "Provider proof exists, but the checklist should still be reviewed before budget changes."
      : "This is not enough to scale or change budget without more account proof.",
    details: [
      `Provider data: ${providerStatusLabel(evidence.status)}`,
      hasScreenshot ? "Screenshot captured." : "Screenshot not captured in this runtime.",
      missingData[0] || works[0] || "",
    ].filter(Boolean),
  });
}

function renderProviderProof(audit) {
  if (!providerProofList) return;
  const evidence = providerEvidenceState(audit);
  const selected = new Set(audit.selected_sources || []);
  const available = new Set(evidence.available_sources || []);
  const sources = ["Google Ads", "Meta Ads"];
  providerProofList.innerHTML = "";
  sources.forEach((source) => {
    const item = document.createElement("div");
    const strong = document.createElement("strong");
    const span = document.createElement("span");
    const isAvailable = available.has(source);
    const isSelected = selected.has(source);
    item.className = `proof-source ${isAvailable ? "ok" : isSelected ? "missing" : "muted"}`;
    strong.textContent = source;
    span.textContent = isAvailable ? "data present" : isSelected ? "selected, no data" : "not selected";
    item.appendChild(strong);
    item.appendChild(span);
    providerProofList.appendChild(item);
  });
}

function renderIntegrationPrompts(audit) {
  if (!integrationPromptList) return;
  const evidence = providerEvidenceState(audit);
  const available = new Set(evidence.available_sources || []);
  const selected = new Set(audit.selected_sources || []);
  const missingPrimary = ["Google Ads", "Meta Ads"].filter((source) => !available.has(source));
  integrationPromptList.innerHTML = "";
  if (!missingPrimary.length) {
    const item = document.createElement("p");
    item.textContent = "Primary ad-account proof is available for this run.";
    integrationPromptList.appendChild(item);
    return;
  }
  missingPrimary.forEach((source) => {
    const row = document.createElement("div");
    const copy = document.createElement("span");
    const link = document.createElement("a");
    row.className = "inline-connect-item";
    copy.textContent = selected.has(source) ? `${source} selected, but no data loaded.` : `${source} missing.`;
    link.href = "#connect";
    link.textContent = "Connect";
    row.appendChild(copy);
    row.appendChild(link);
    integrationPromptList.appendChild(row);
  });
}

function repairTaskTitle(task, index) {
  if (task?.title) return humanTaskTitle(task.title);
  if (task?.type === "prepare_tracking_checklist") return "Verify conversion tracking";
  if (task?.type === "draft_campaign_change") return "Write budget go/no-go note";
  if (task?.type === "send_slack_update") return "Send status update";
  if (task?.type === "recurring_watch") return "Weekly check";
  return humanTaskTitle(`Repair step ${index + 1}`);
}

function repairTaskCopy(task, output) {
  if (task?.outcome) return task.outcome;
  if (task?.type === "prepare_tracking_checklist") return "Confirm conversion event mapping across the website, Google Ads, and Meta before budget decisions.";
  if (task?.type === "draft_campaign_change") return "Turn missing data into a clear scale / hold / fix recommendation.";
  if (task?.type === "send_slack_update") return "Share current state and blockers with the team.";
  if (task?.type === "recurring_watch") return "Check weekly for new blockers and questions that need your confirmation.";
  return humanReason(task?.why || output.primary_blocker || "Review the missing data before approval.");
}

function renderRepairPlan(output) {
  if (!repairPlanList) return;
  const tasks = output.tasks?.length ? output.tasks : [
    { title: "Review audit evidence", why: output.primary_blocker, type: "requires_manual_action" },
  ];
  repairPlanList.innerHTML = "";
  tasks.slice(0, 4).forEach((task, index) => {
    const row = document.createElement("div");
    const number = document.createElement("span");
    const body = document.createElement("div");
    const title = document.createElement("strong");
    const copy = document.createElement("p");
    row.className = `repair-step ${index === 0 ? "active" : ""}`;
    number.textContent = String(index + 1).padStart(2, "0");
    title.textContent = repairTaskTitle(task, index);
    copy.textContent = repairTaskCopy(task, output);
    copy.contentEditable = "true";
    body.appendChild(title);
    body.appendChild(copy);
    row.appendChild(number);
    row.appendChild(body);
    repairPlanList.appendChild(row);
  });
}

function renderAudit(audit) {
  if (latestAudit?.audit_id !== audit.audit_id) latestDecisionContext = null;
  latestAudit = audit;
  latestExecution = null;
  latestPilotReview = null;
  resetApprovalCta();
  const output = audit.audit || {};
  const screenshot = audit.website?.screenshot || {};
  const gaps = output.what_does_not_work || [];
  const tasks = output.tasks || [];
  const primaryBlocker = output.primary_blocker || gaps[0] || "No clear blocker found.";
  const providerEvidence = providerEvidenceState(audit);
  const issueCount = gaps.length + (providerEvidence.missing_fields?.length || 0);
  const taskCount = Math.min(tasks.length || 1, 4);

  auditHeadline.textContent = `Audit: ${hostLabel(audit.url)}`;
  auditSummaryText.textContent = issueCount
    ? `${issueCount} checks need attention. Lumy has turned the most important ones into operator actions.`
    : "No major blockers found. Lumy will still prepare monitoring actions and client updates.";
  if (auditStateSummary) auditStateSummary.textContent = "Open full checklist";
  if (roadmapNextCopy) {
    roadmapNextCopy.textContent = `${taskCount} action${taskCount === 1 ? "" : "s"} ready. Lumi will pick the first move and ask once.`;
  }
  renderAuditScorecard(audit, output);

  if (websiteScreenshot && screenshotEmpty && screenStatus) {
    if (screenshot.status === "captured" && screenshot.path) {
      websiteScreenshot.src = screenshot.path;
      websiteScreenshot.classList.remove("fallback-shot");
      websiteScreenshot.alt = "Website screenshot captured by Lumy";
      websiteScreenshot.style.display = "block";
      screenshotEmpty.style.display = "none";
      screenStatus.textContent = "Captured";
    } else {
      websiteScreenshot.removeAttribute("src");
      websiteScreenshot.style.display = "none";
      screenshotEmpty.style.display = "grid";
      screenshotEmpty.innerHTML = "<strong>Screenshot not captured.</strong><span>Public page scan still completed.</span>";
      screenStatus.textContent = "Not captured";
    }
  }

  renderAuditTabs(audit);
  renderCompanyContext(audit);
  renderResultIntegrations();
  renderResultPlan(audit, output);
  renderRepairPlan(output);

  tasks.slice(0, 3).forEach((task, index) => {
    if (actionTitleNodes[index]) actionTitleNodes[index].textContent = humanTaskTitle(task.title || `Action ${index + 1}`);
    if (actionCopyNodes[index]) actionCopyNodes[index].textContent = humanReason(task.why || "No rationale provided.");
  });

  resetActivityLog(audit);
  setFloatingChatOpen(false);
}

async function downloadAuditPdf() {
  if (!latestAudit?.audit_id) {
    showToast("Run an audit first.");
    return;
  }
  const originalLabel = downloadPdfButton?.textContent || "Download PDF";
  if (downloadPdfButton) {
    downloadPdfButton.disabled = true;
    downloadPdfButton.textContent = "Preparing PDF";
  }
  try {
    const response = await fetch(`/api/audit/pdf?audit_id=${encodeURIComponent(latestAudit.audit_id)}`);
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || `PDF export failed with ${response.status}`);
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lumy-audit-${latestAudit.audit_id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    showToast("Audit PDF downloaded.");
  } finally {
    if (downloadPdfButton) {
      downloadPdfButton.disabled = false;
      downloadPdfButton.textContent = originalLabel;
    }
  }
}

async function runAudit(mode = "site") {
  const url = websiteUrlInput.value.trim();
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), AUDIT_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch("/api/audit/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        url,
        mode,
        selected_sources: selectedStarterToolsPayload(),
        notify_slack: true,
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `Audit failed with ${response.status}`);
    renderAudit(payload);
    setResultView("audit");
    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Audit timed out. Try again or start with a simpler website scan.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function loadHealth() {
  try {
    const [healthResponse, providerResponse, slackResponse, integrationResponse] = await Promise.all([
      fetch("/api/health"),
      fetch("/api/providers/status"),
      fetch("/api/slack/status"),
      fetch("/api/integrations/status"),
    ]);
    const health = await healthResponse.json();
    const providers = await providerResponse.json();
    const slack = await slackResponse.json();
    const integrations = await integrationResponse.json();
    setApiStatus(health.llm?.includes("fallback") ? "fallback engine" : `${health.llm_provider || "llm"} engine`, true);
    renderSlackStatus(slack);
    updateAdsCardsFromIntegrations(integrations);
    updateUnlockSummary();
    const authProvider = integrations.auth_provider === "pipedream"
      ? "Pipedream self-service"
      : integrations.auth_provider === "hybrid"
        ? "Hybrid self-service"
        : `Auth: ${integrations.auth_provider || "legacy"}`;
    const googleAdsStatus = isReadableFullAuditTool("Google Ads")
      ? `Google Ads: ${integrations.ads?.providers?.google_ads?.status_label || "Connected"}`
      : integrations.ads?.providers?.google_ads?.connected
      ? "Google Ads: connected"
      : integrations.ads?.providers?.google_ads?.oauth_configured === false
      ? "Google Ads: setup needed"
      : providers.adapters?.google_ads_api_readonly?.configured
      ? "Google Ads: API ready"
      : providers.adapters?.google_ads_manual_snapshot?.configured
        ? "Google Ads: snapshot ready"
        : "Google Ads: not linked";
    const metaAdsStatus = isReadableFullAuditTool("Meta Ads")
      ? `Meta Ads: ${integrations.ads?.providers?.meta_ads?.status_label || "Connected"}`
      : integrations.ads?.providers?.meta_ads?.connected
      ? "Meta Ads: connected"
      : integrations.ads?.providers?.meta_ads?.oauth_configured === false
      ? "Meta Ads: setup needed"
      : providers.adapters?.meta_marketing_api_readonly?.configured
      ? "Meta Ads: API ready"
      : providers.adapters?.meta_ads_manual_snapshot?.configured
        ? "Meta Ads: snapshot ready"
        : "Meta Ads: not linked";
    const slackConnected = integrations.slack?.connected && integrations.slack?.channel_configured;
    providerStatus.textContent = `${authProvider}. Slack: ${slackConnected ? integrations.slack?.status_label || "connected" : integrations.slack?.oauth_configured === false ? "setup needed" : "not linked"}. ${googleAdsStatus}. ${metaAdsStatus}. Website tracking is checked from the page scan.`;
  } catch {
    setApiStatus("server offline", false);
    providerStatus.textContent = "Local server is offline. Run npm run dev.";
  }
}

async function hydrateSharedStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const auditId = params.get("audit_id") || "";
  const requestedView = resultViewKeys.has(params.get("view")) ? params.get("view") : "";
  if (!auditId && window.location.hash !== "#implementation") return;

  try {
    const endpoint = `/api/plan/status${auditId ? `?audit_id=${encodeURIComponent(auditId)}` : ""}`;
    const response = await fetch(endpoint);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Fix status not found.");
    if (payload.audit) renderAudit(payload.audit);
    if (payload.execution) {
      latestExecution = payload.execution;
      renderExecution(payload.execution);
      markApprovalCtaApproved();
      if (window.location.hash === "#implementation") showScreen("implementation");
      else if (requestedView) {
        showScreen("result");
        setResultView(requestedView);
      } else {
        showScreen("implementation");
      }
    } else if (payload.audit && (window.location.hash === "#implementation" || window.location.hash === "#result" || requestedView)) {
      showScreen("result");
      if (requestedView) setResultView(requestedView);
    }
  } catch (error) {
    showToast(error.message);
  }
}

function runLoading(mode = "site") {
  if (mode === "full" && !hasFullAuditSource()) {
    showToast("Connect Google Ads or Meta Ads to run a full audit.");
    return;
  }
  showScreen("loading");
  if (loadingChannelLabel) {
    loadingChannelLabel.textContent = mode === "full" ? starterToolsLabel() : "Website scan";
  }
  progress.style.width = "0%";
  analysisSteps.forEach((node) => node.classList.remove("active", "done"));
  if (analysisSteps[0]) analysisSteps[0].classList.add("active");
  let step = 0;

  const timer = window.setInterval(async () => {
    step += 1;
    const percent = Math.min(Math.round((step / loadingSteps.length) * 100), 100);
    const content = loadingSteps[Math.min(step, loadingSteps.length - 1)];
    progress.style.width = `${percent}%`;
    loadingTitle.textContent = content[0];
    loadingNote.textContent = content[1];
    analysisSteps.forEach((node, index) => {
      node.classList.toggle("done", index < step);
      node.classList.toggle("active", index === step);
    });

    if (step >= loadingSteps.length) {
      window.clearInterval(timer);
      try {
        await runAudit(mode);
        showScreen("result");
      } catch (error) {
        showScreen("start");
        showToast(error.message);
      }
    }
  }, 700);
}

async function approvePlan(triggerButton = null) {
  if (!latestAudit) {
    showToast("Run an audit first.");
    return;
  }
  if (!selectedFixIssueIds.size) {
    showToast("Select at least one action.");
    return;
  }
  if (latestExecution) {
    showScreen("implementation");
    return;
  }
  const previousLabel = triggerButton?.textContent || "";
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = "Starting fix...";
  }
  const response = await fetch("/api/plan/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      audit_id: latestAudit.audit_id,
      selected_fix_ids: [...selectedFixIssueIds],
    }),
  });
  const payload = await response.json();
  if (!response.ok) {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = previousLabel;
    }
    throw new Error(payload.error || "Action queue failed.");
  }
  latestExecution = payload;
  renderExecution(payload);
  markApprovalCtaApproved();
  showScreen("implementation");
}

async function sendPlanSlackStatus(triggerButton = null) {
  if (!latestExecution?.audit_id) {
    showToast("Queue actions first.");
    return;
  }
  if (!slackReadyForApproval()) {
    if (latestSlackStatus?.oauth_configured) startConnector("Slack");
    else showToast("Slack is not configured in this runtime.");
    return;
  }
  const previousLabel = triggerButton?.textContent || "";
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = "Sending...";
  }
  try {
    const response = await fetch("/api/plan/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audit_id: latestExecution.audit_id }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Slack status failed.");
    latestExecution = payload;
    renderExecution(payload);
    markApprovalCtaApproved();
    showScreen("implementation");
    showToast("Slack status sent.");
  } finally {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = previousLabel;
      updatePlanApprovalGate();
    }
  }
}

async function updateTaskStatus(taskId, action) {
  if (!latestExecution?.audit_id) throw new Error("Queue actions before changing task status.");
  const response = await fetch("/api/tasks/update", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audit_id: latestExecution.audit_id, task_id: taskId, action }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Action update failed.");
  latestExecution = payload.execution;
  renderExecution(latestExecution);
  showToast(`Action ${taskStatusText(payload.task.board_status || payload.task.operator_status)}.`);
  if (taskModal && !taskModal.hidden) closeTaskModal();
}

async function runLumyTaskStep(taskId, step) {
  if (!latestExecution?.audit_id) throw new Error("Queue actions before Lumy can work.");
  const response = await fetch("/api/tasks/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audit_id: latestExecution.audit_id, task_id: taskId, step }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Action run failed.");
  latestExecution = payload.execution;
  renderExecution(latestExecution);
  return payload.task;
}

async function askLumy(message) {
  if (!latestAudit) {
    return "Run an audit first. I need a current website scan before I can answer from context.";
  }
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audit_id: latestAudit.audit_id, message }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Chat failed.");
  return payload.reply;
}

function buildRepairPlanSteps(tasks) {
  if (tasks?.length) {
    const steps = tasks.map((task, index) => {
      const status = task.operator_status || (task.execution?.status === "needs_attention" ? "blocked" : task.execution?.status || "pending_approval");
      return {
        label: task.type === "send_slack_update" ? "Slack" : task.cadence === "recurring" || task.type === "recurring_watch" ? "Weekly" : "One-time",
        priority: task.risk || (index === 0 ? "Critical" : "Review"),
        effort: taskStatusText(status),
        status,
        title: repairTaskTitle(task, index),
        why: task.why || repairTaskCopy(task, latestAudit?.audit || {}),
        outcome: task.outcome || repairTaskCopy(task, latestAudit?.audit || {}),
        actions: taskActionsForType(task),
        done: taskDoneWhen(task),
        manualReviewRequired: Boolean(task.manual_review_required || task.manualReviewRequired || task.type === "requires_manual_action"),
        task,
      };
    });
    if (!tasks.some((task) => task.type === "recurring_watch" || task.cadence === "recurring")) {
      steps.push({
        label: "Weekly",
        priority: "Check",
        effort: "Weekly",
        status: "approved",
        title: "Weekly check by Lumy",
        why: "Lumy should keep looking for broken tracking, stale data, and questions that need your confirmation.",
        outcome: "A weekly check is queued when you fix all safe items.",
        actions: [
          "Check the account weekly after the first operator actions.",
          "Send Slack status when Slack is connected.",
          "Escalate blockers that need your confirmation.",
        ],
        done: "The weekly check is registered and ready to report blockers.",
        manualReviewRequired: false,
        task: null,
      });
    }
    return steps;
  }

  const hasSlackTask = tasks.some((task) => task.type === "send_slack_update");
  const evidence = latestAudit ? providerEvidenceState(latestAudit) : {};
  const availableSources = new Set(evidence.available_sources || []);
  const missingAdSources = ["Google Ads", "Meta Ads"].filter((source) => !availableSources.has(source));
  const sourceProofTitle = missingAdSources.length
    ? `Connect ${missingAdSources.join(" + ")}`
    : "Use connected ad account data";
  const sourceProofActions = missingAdSources.length
    ? [
      ...missingAdSources.map((source) => `Connect or import ${source} decision data.`),
      "Compare spend, clicks, and conversions against the website event map.",
    ]
    : [
      "Use the connected ad data as decision context.",
      "Compare spend, clicks, and conversions against the website event map.",
      "Keep write actions behind approval.",
    ];
  const sourceProofDone = missingAdSources.length
    ? "The next audit includes the missing account-backed evidence."
    : "Account-backed evidence is present and ready for approval decisions.";
  return [
    {
      label: "Today",
      priority: "Critical",
      effort: "30-60 min",
      title: "Confirm the conversion blocker",
      why: "The audit cannot prove clean conversion tracking from the public scan. Treat budget decisions as blocked until this is verified.",
      actions: [
        "Open the website event path, Google Ads, and Meta Ads and confirm which conversion event is primary.",
        "Map every main CTA to the expected event.",
        "Mark whether the issue is missing tracking, wrong event mapping, or missing account access.",
      ],
      done: "One source of truth exists for the primary conversion event and each CTA.",
      manualReviewRequired: true,
    },
    {
      label: "Today",
      priority: "Quick win",
      effort: "1-2 h",
      title: "Fix the first obvious funnel leak",
      why: "Like the sample audit, quick wins should remove the biggest trust or conversion break before deeper analysis.",
      actions: [
        "Use the audit findings to identify the highest-impact website issue.",
        "Create the smallest implementation task with owner and acceptance criteria.",
        "Re-run the site audit after the fix.",
      ],
      done: "The first blocker is either fixed or explicitly marked as waiting on implementation.",
      manualReviewRequired: true,
    },
    {
      label: "This week",
      priority: "Setup",
      effort: "Half day",
      title: sourceProofTitle,
      why: "Website-only audits produce assumptions. Google Ads and Meta Ads data turns actions into better decisions.",
      actions: sourceProofActions,
      done: sourceProofDone,
      manualReviewRequired: false,
    },
    {
      label: "Every week",
      priority: "Heartbeat",
      effort: "15 min",
      title: "Run a weekly conversion check",
      why: "This should not end after one fix. Weekly checks catch broken events, stale pages, and new blockers.",
      actions: [
        "Review conversion volume and tracking errors.",
        "Check whether any CTA or landing page changed.",
        "Send a short status update to the selected channel.",
      ],
      done: hasSlackTask ? "A weekly status can be sent once the communication channel is connected." : "Weekly status is logged in the audit history.",
      manualReviewRequired: false,
    },
    {
      label: "After 14 days",
      priority: "Decision",
      effort: "30 min",
      title: "Decide: scale, fix, or hold",
      why: "Two weeks is enough to validate whether the actions improved measurement and campaign confidence.",
      actions: [
        "Compare pre-fix and post-fix conversion evidence.",
        "Write a scale / fix / hold recommendation.",
        "Only then approve any external ad account change.",
      ],
      done: "There is a clear next decision with evidence and a separate approval gate.",
      manualReviewRequired: true,
    },
  ];
}

function taskStatusText(status) {
  return {
    pending_approval: "To do",
    approved: "Approved",
    to_do: "To do",
    todo: "To do",
    in_progress: "In progress",
    needs_review: "Review",
    needs_action: "Needs action",
    blocked: "Blocked",
    done: "Done",
    queued: "To do",
    needs_attention: "Waiting",
  }[status] || "Check";
}

function taskActionsForType(task) {
  if (Array.isArray(task.actions) && task.actions.length) return task.actions.slice(0, 4);
  if (task.type === "prepare_tracking_checklist") {
    return [
      "Confirm the primary conversion event across the website, Google Ads, and Meta.",
      "Check whether the event name matches the business conversion.",
      "Keep CPA/ROAS decisions blocked until mapping is validated.",
    ];
  }
  if (task.type === "draft_campaign_change") {
    return [
      "Turn the blocker into a scale / fix / hold note.",
      "Use only connected account evidence and confirmed company context.",
      "Keep external campaign writes behind a separate approval.",
    ];
  }
  if (task.type === "send_slack_update") {
    return [
      "Send the approved status to the connected workspace.",
      "Include the primary blocker, first anomaly, and missing data.",
    ];
  }
  if (task.type === "recurring_watch") {
    return [
      "Check the account weekly after the first operator actions.",
      "Send Slack status when Slack is connected.",
      "Escalate blockers that need human confirmation.",
    ];
  }
  return [
    task.why || "Review the audit finding.",
    "Mark the next state before external action.",
  ];
}

function taskDoneWhen(task) {
  if (task.done) return task.done;
  if (task.type === "prepare_tracking_checklist") return "The primary conversion event and CTA mapping are confirmed.";
  if (task.type === "draft_campaign_change") return "A decision note exists, with account writes still blocked.";
  if (task.type === "send_slack_update") return "The workspace has the current plan status or the task is marked blocked.";
  if (task.type === "recurring_watch") return "The weekly check is registered and ready to report blockers.";
  return "The task is approved, blocked, or marked done.";
}

function addPlanBlock(parent, title, content) {
  const block = document.createElement("div");
  const heading = document.createElement("h4");
  heading.textContent = title;
  block.className = "plan-detail-block";
  block.appendChild(heading);
  if (Array.isArray(content)) {
    const list = document.createElement("ul");
    content.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    });
    block.appendChild(list);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    block.appendChild(paragraph);
  }
  parent.appendChild(block);
}

function planStepOutcome(step) {
  if (step.outcome) return shortText(step.outcome, 86);
  const type = step.task?.type;
  if (type === "prepare_tracking_checklist") return "Confirm the real conversion before any budget decision.";
  if (type === "draft_campaign_change") return "Create a supervised scale / fix / hold recommendation.";
  if (type === "send_slack_update") return "Send the plan status if chat is connected.";
  if (step.done) return shortText(step.done, 86);
  return "Resolve the audit blocker with the smallest next action.";
}

function taskKey(task = {}, index = 0) {
  return String(task.id || task.task_id || index + 1);
}

function normalizeBoardStatus(status = "") {
  const raw = String(status || "").trim().toLowerCase();
  if (["todo", "to_do", "pending", "pending_approval", "approved", "queued"].includes(raw)) return "todo";
  if (["blocked", "needs_attention", "needs_review", "needs_action"].includes(raw)) return "needs_action";
  if (raw === "in_progress") return "in_progress";
  if (raw === "done") return "done";
  return "";
}

function taskRequiresAction(task = {}) {
  if (normalizeBoardStatus(task.board_status) === "needs_action") return true;
  const raw = String(task.operator_status || task.execution?.status || "").toLowerCase();
  const adapterKind = task.execution?.adapter?.kind || taskExecutionKindFromType(task);
  if (["blocked", "needs_attention", "needs_review"].includes(raw)) return true;
  if (["connector_required", "external_write_required"].includes(adapterKind)) return true;
  if (task.manual_review_required && task.execution?.status === "done" && !task.completed_at) return true;
  return false;
}

function taskCanStayInProgress(task = {}) {
  return task.type === "recurring_watch" || task.execution?.adapter?.kind === "recurring_watch";
}

function taskCanBePreparedByLumy(task = {}) {
  return task.execution?.adapter?.can_auto_prepare !== false;
}

function initialBoardStatus(task = {}) {
  const raw = String(task.operator_status || task.execution?.status || "pending_approval").toLowerCase();
  if (raw === "done" && task.completed_at) return "done";
  if (raw === "in_progress") return "in_progress";
  if (taskCanStayInProgress(task)) return "in_progress";
  if (taskRequiresAction(task) && taskCanBePreparedByLumy(task) && !task.completed_at) return "todo";
  if (taskRequiresAction(task)) return "needs_action";
  if (["pending_approval", "approved", "queued", "pending"].includes(raw)) return "todo";
  if (raw === "done" && !task.completed_at && taskCanBePreparedByLumy(task)) return "todo";
  if (raw === "done") return "done";
  return "todo";
}

function executionTaskStatus(task = {}) {
  return normalizeBoardStatus(task.board_status) || initialBoardStatus(task);
}

function executionBucketKey(task = {}) {
  return executionTaskStatus(task);
}

function taskWorkLabel(task = {}) {
  const adapterKind = task.execution?.adapter?.kind || taskExecutionKindFromType(task);
  if (adapterKind === "draft_only") return "Draft";
  if (adapterKind === "connector_required") return "Source";
  if (adapterKind === "external_write_required") return "Proposal";
  if (adapterKind === "recurring_watch") return "Watch";
  if (task.manual_review_required) return "Review";
  return "Action";
}

function taskExecutionKindFromType(task = {}) {
  if (task.type === "recurring_watch") return "recurring_watch";
  if (task.type === "connector_required") return "connector_required";
  if (task.type === "external_write_required") return "external_write_required";
  if (["prepare_tracking_checklist", "draft_campaign_change"].includes(task.type)) return "draft_only";
  return "manual_action";
}

function executionTaskCopy(task = {}) {
  const status = executionTaskStatus(task);
  const artifact = task.execution?.artifact;
  if (status === "done") return artifact?.summary || "Prepared and marked done.";
  if (status === "needs_action") return task.execution?.result || artifact?.summary || "Waiting for your action.";
  if (status === "in_progress") return artifact?.summary || "Lumy is preparing this task.";
  if (task.type === "recurring_watch") return "Read-only weekly check registered.";
  if (task.type === "connector_required") return "Waiting for source access.";
  return artifact?.summary || task.outcome || "Ready for Lumy.";
}

function executionTaskWorkDetail(task = {}) {
  const adapter = task.execution?.adapter || {};
  const writePolicy = adapter.write_policy ? ` Policy: ${adapter.write_policy.replace(/_/g, " ")}.` : "";
  if (adapter.kind === "draft_only") {
    return `Reads the selected audit check, prepares a local draft or checklist, and stops before any external write.${writePolicy}`;
  }
  if (adapter.kind === "connector_required") {
    return `Marks the source gap and waits for a source connection before the action can be completed.${writePolicy}`;
  }
  if (adapter.kind === "external_write_required") {
    return `Keeps the proposed account change blocked until a separate approval exists.${writePolicy}`;
  }
  if (adapter.kind === "recurring_watch" || task.type === "recurring_watch") {
    return `Registers the check loop so Lumy can report blockers later without changing accounts.${writePolicy}`;
  }
  if (task.manual_review_required) {
    return `Prepares the next step, then asks for human review before marking it done.${writePolicy}`;
  }
  return `Turns the selected issue into the smallest safe operator action Lumy can prepare now.${writePolicy}`;
}

function appendTaskModalBlock(title, content) {
  if (!taskModalBody || (!content && !Array.isArray(content))) return;
  const block = document.createElement("div");
  const heading = document.createElement("span");
  heading.textContent = title;
  block.className = "task-modal-block";
  block.appendChild(heading);
  if (Array.isArray(content)) {
    const list = document.createElement("ul");
    content.filter(Boolean).slice(0, 5).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
    if (list.children.length) block.appendChild(list);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    block.appendChild(paragraph);
  }
  if (block.children.length > 1) taskModalBody.appendChild(block);
}

function openTaskModal(task = {}, index = 0) {
  if (!taskModal || !taskModalTitle || !taskModalBody) return;
  const key = taskKey(task, index);
  activeTaskModalId = key;
  const status = executionTaskStatus(task);
  taskModal.dataset.taskId = key;
  taskModalTitle.textContent = repairTaskTitle(task, index);
  if (taskModalStatus) taskModalStatus.textContent = taskStatusText(status);
  if (taskModalSummary) taskModalSummary.textContent = executionTaskCopy(task);
  taskModalBody.innerHTML = "";
  appendTaskModalBlock("What Lumy does", executionTaskWorkDetail(task));
  appendTaskModalBlock("Why", task.why || task.outcome || task.execution?.artifact?.summary || "");
  appendTaskModalBlock("Next checks", task.actions || []);
  appendTaskModalBlock("Done when", task.done || "You confirm the action is resolved or intentionally held.");
  if (taskModalDone) taskModalDone.hidden = status === "done";
  if (taskModalHold) taskModalHold.hidden = status === "done";
  taskModal.hidden = false;
  document.body.classList.add("modal-open");
  taskModalClose?.focus();
}

function closeTaskModal() {
  if (!taskModal) return;
  taskModal.hidden = true;
  taskModal.removeAttribute("data-task-id");
  activeTaskModalId = "";
  document.body.classList.remove("modal-open");
}

function renderExecutionTaskCard(task = {}, index = 0) {
  const status = executionTaskStatus(task);
  const card = document.createElement("article");
  const head = document.createElement("div");
  const badge = document.createElement("span");
  const title = document.createElement("button");
  card.className = "execution-task-card";
  card.dataset.state = status;
  card.dataset.taskId = taskKey(task, index);
  head.className = "execution-task-head";
  badge.textContent = String(index + 1).padStart(2, "0");
  head.appendChild(badge);
  title.type = "button";
  title.className = "execution-task-open";
  title.textContent = repairTaskTitle(task, index);
  title.addEventListener("click", () => openTaskModal(task, index));
  card.title = executionTaskWorkDetail(task);
  card.appendChild(head);
  card.appendChild(title);
  if (status !== "done") {
    const controls = document.createElement("div");
    controls.className = "execution-task-actions";
    [
      ["done", "Mark done"],
      ["block", status === "blocked" ? "Keep on hold" : "Hold"],
    ].forEach(([action, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `task-action-button ${action === "block" ? "block" : ""}`;
      button.textContent = label;
      button.addEventListener("click", () => {
        updateTaskStatus(task.id || String(index + 1), action).catch((error) => showToast(error.message));
      });
      controls.appendChild(button);
    });
    card.appendChild(controls);
  }
  return card;
}

function renderExecutionBoard(tasks = []) {
  const board = document.createElement("div");
  const buckets = [
    { key: "todo", title: "To do", empty: "Nothing waiting." },
    { key: "in_progress", title: "In progress", empty: "Lumy is idle." },
    { key: "needs_action", title: "Needs action", empty: "No blockers." },
    { key: "done", title: "Done", empty: "Nothing completed yet." },
  ];
  board.className = "execution-board";
  buckets.forEach((bucket) => {
    const column = document.createElement("section");
    const header = document.createElement("div");
    const title = document.createElement("strong");
    const count = document.createElement("span");
    const list = document.createElement("div");
    const bucketTasks = tasks.filter((task) => executionBucketKey(task) === bucket.key);
    column.className = "execution-column";
    column.dataset.bucket = bucket.key;
    header.className = "execution-column-head";
    title.textContent = bucket.title;
    count.textContent = String(bucketTasks.length);
    header.appendChild(title);
    header.appendChild(count);
    list.className = "execution-column-list";
    if (!bucketTasks.length) {
      const empty = document.createElement("p");
      empty.className = "execution-empty";
      empty.textContent = bucket.empty;
      list.appendChild(empty);
    } else {
      bucketTasks.forEach((task) => list.appendChild(renderExecutionTaskCard(task, tasks.indexOf(task))));
    }
    column.appendChild(header);
    column.appendChild(list);
    board.appendChild(column);
  });
  return board;
}

function clearLumyBoardTimers() {
  lumyBoardTimers.forEach((timer) => window.clearTimeout(timer));
  lumyBoardTimers = new Map();
}

function latestActionableTask(taskId = "") {
  const tasks = latestExecution?.tasks || [];
  return tasks.find((task, index) => task.type !== "send_slack_update" && taskKey(task, index) === taskId) || null;
}

function scheduleLumyBoardRunner(tasks = []) {
  const activeTask = tasks.find((task) => executionTaskStatus(task) === "in_progress" && !taskCanStayInProgress(task));
  if (activeTask) return;
  const candidates = tasks.filter((task, index) => (
    executionTaskStatus(task) === "todo"
    && taskCanBePreparedByLumy(task)
    && !lumyBoardTimers.has(taskKey(task, index))
  ));
  const nextTask = candidates[0];
  if (!nextTask) return;
  const key = taskKey(nextTask, tasks.indexOf(nextTask));
  const startTimer = window.setTimeout(async () => {
    try {
      await runLumyTaskStep(key, "start");
      const currentTask = latestActionableTask(key);
      if (currentTask && executionTaskStatus(currentTask) === "in_progress" && !taskCanStayInProgress(currentTask)) {
        const finishTimer = window.setTimeout(async () => {
          try {
            await runLumyTaskStep(key, "finish");
          } catch (error) {
            showToast(error.message);
          } finally {
            lumyBoardTimers.delete(key);
          }
        }, 1400);
        lumyBoardTimers.set(key, finishTimer);
        return;
      }
    } catch (error) {
      showToast(error.message);
    } finally {
      if (lumyBoardTimers.get(key) === startTimer) lumyBoardTimers.delete(key);
    }
  }, 800);
  lumyBoardTimers.set(key, startTimer);
}

function renderPlanStep(step, index) {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  const badge = document.createElement("span");
  const body = document.createElement("div");
  const title = document.createElement("strong");
  const meta = document.createElement("em");
  const effort = document.createElement("span");
  const detailBody = document.createElement("div");
  details.className = "roadmap-accordion";
  badge.className = "plan-step-badge";
  badge.textContent = String(index + 1).padStart(2, "0");
  title.textContent = step.title;
  meta.textContent = planStepOutcome(step);
  effort.className = "plan-step-effort";
  effort.textContent = step.effort;
  body.appendChild(title);
  body.appendChild(meta);
  summary.appendChild(badge);
  summary.appendChild(body);
  summary.appendChild(effort);
  detailBody.className = "roadmap-accordion-body";
  if (step.manualReviewRequired) {
    const manual = document.createElement("span");
    manual.className = "manual-review-badge plan";
    manual.textContent = "Needs manual review";
    detailBody.appendChild(manual);
  }
  addPlanBlock(detailBody, "Why this matters", step.why || "This resolves the audit blocker before any account change.");
  addPlanBlock(detailBody, "Action", (step.actions || []).slice(0, 3));
  addPlanBlock(detailBody, "Definition of done", step.done);
  if (step.task) {
    const controls = document.createElement("div");
    const result = document.createElement("p");
    const artifact = step.task.execution?.artifact;
    controls.className = "task-action-bar";
    ["approve", "block", "done"].forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `task-action-button ${action}`;
      button.textContent = action === "approve" ? "Approve task" : action === "block" ? "Block" : "Mark done";
      button.addEventListener("click", (event) => {
        event.preventDefault();
        updateTaskStatus(step.task.id || String(index + 1), action).catch((error) => showToast(error.message));
      });
      controls.appendChild(button);
    });
    result.className = "task-execution-note";
    result.textContent = artifact?.summary || step.task.execution?.result || "Waiting for your task decision.";
    controls.appendChild(result);
    if (artifact?.preview) {
      const output = document.createElement("details");
      const outputSummary = document.createElement("summary");
      const pre = document.createElement("pre");
      output.className = "task-output-preview";
      outputSummary.textContent = "Prepared output";
      pre.textContent = artifact.preview;
      output.appendChild(outputSummary);
      output.appendChild(pre);
      controls.appendChild(output);
    }
    detailBody.appendChild(controls);
  }
  details.appendChild(summary);
  details.appendChild(detailBody);
  if (step.status) {
    effort.dataset.state = step.status;
    details.dataset.taskState = step.status;
  }
  return details;
}

function fixIssueId(source = "", section = "", check = {}) {
  return [source, section, check.id || check.title || ""]
    .map((part) => String(part || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""))
    .filter(Boolean)
    .join("__");
}

function sourceReadableForIssues(source = {}) {
  return Boolean((source.groups || [])
    .flatMap((group) => group.checks || [])
    .some((check) => check.id?.endsWith("_readable") && check.status === "pass"));
}

function shouldShowFixIssue(source = {}, group = {}, check = {}) {
  if (!check || check.status === "pass") return false;
  if (["Google Ads", "Meta Ads"].includes(source.label) && !sourceReadableForIssues(source)) return false;
  return true;
}

function collectFixIssues(audit = {}) {
  const sources = audit.audit?.audit_scorecard?.sections || [];
  const issues = [];
  sources.forEach((source) => {
    (source.groups || []).forEach((group) => {
      (group.checks || []).forEach((check) => {
        if (!shouldShowFixIssue(source, group, check)) return;
        issues.push({
          id: fixIssueId(source.label, group.title, check),
          source: cleanFixText(source.label),
          section: plainFixSectionTitle(group.title),
          status: check.status,
          title: cleanFixText(check.title || "Audit check"),
          detail: cleanFixText(check.detail || ""),
          next: cleanFixText(check.next || ""),
          severity: check.severity || "medium",
          manualReviewRequired: Boolean(check.manual_review_required),
          checkId: check.id || "",
        });
      });
    });
  });
  const statusRank = { fail: 0, review: 1, pass: 2 };
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 };
  return issues.sort((a, b) => {
    const statusDelta = (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9);
    if (statusDelta) return statusDelta;
    const severityDelta = (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9);
    if (severityDelta) return severityDelta;
    return `${a.source} ${a.section} ${a.title}`.localeCompare(`${b.source} ${b.section} ${b.title}`);
  });
}

function cleanFixText(value = "") {
  return String(value || "")
    .replace(/account proof/gi, "account data")
    .replace(/conversion proof/gi, "conversion tracking")
    .replace(/analytics property proof/gi, "analytics property")
    .replace(/final proof/gi, "final check")
    .replace(/missing proof/gi, "missing evidence")
    .replace(/primary ad-account proof/gi, "ad account data")
    .replace(/\bproof\b/gi, "evidence")
    .replace(/supervised plan/gi, "supervised actions")
    .trim();
}

function plainFixSectionTitle(title = "") {
  const cleaned = cleanFixText(title);
  if (/account data/i.test(cleaned)) return "account data";
  if (/conversion tracking/i.test(cleaned)) return "conversion tracking";
  if (/campaign context/i.test(cleaned)) return "campaign setup";
  if (/decision safety/i.test(cleaned)) return "decision safety";
  return cleaned || "audit checks";
}

function recommendedFixIssueIds(audit = {}, issues = []) {
  const recommendedCheckIds = new Set((audit.audit?.tasks || [])
    .flatMap((task) => [...(task.check_ids || []), task.check_id])
    .filter(Boolean));
  const recommended = issues
    .filter((issue) => recommendedCheckIds.has(issue.checkId))
    .map((issue) => issue.id);
  return recommended.length ? recommended.slice(0, 5) : issues.slice(0, 5).map((issue) => issue.id);
}

function updateFixSelectionUi() {
  const selectedCount = latestFixIssues.filter((issue) => selectedFixIssueIds.has(issue.id)).length;
  if (roadmapNextButton) {
    roadmapNextButton.disabled = !latestAudit || selectedCount === 0;
    roadmapNextButton.textContent = selectedCount === 0
      ? "Select actions"
      : "Approve and let Lumy work";
  }
  if (roadmapNextCopy) {
    roadmapNextCopy.textContent = selectedCount
      ? "Lumy will take the first step, keep recurring checks running, and report back in Slack."
      : "Select at least one action before approving.";
  }
  resultPlanList?.querySelectorAll("input[data-fix-issue-id]").forEach((input) => {
    input.checked = selectedFixIssueIds.has(input.dataset.fixIssueId);
  });
  const visibleTopIssueCount = Math.min(latestFixIssues.length, 3);
  resultPlanSummary?.querySelector("[data-fix-selected]")?.replaceChildren(document.createTextNode(`${visibleTopIssueCount} ready`));
}

function renderFixIssueRow(issue = {}) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const mark = document.createElement("span");
  const body = document.createElement("div");
  const title = document.createElement("strong");
  const copy = document.createElement("p");
  const meta = document.createElement("em");
  label.className = "fix-issue-row";
  label.dataset.status = issue.status;
  input.type = "checkbox";
  input.dataset.fixIssueId = issue.id;
  input.checked = selectedFixIssueIds.has(issue.id);
  input.addEventListener("change", () => {
    if (input.checked) selectedFixIssueIds.add(issue.id);
    else selectedFixIssueIds.delete(issue.id);
    updateFixSelectionUi();
  });
  mark.className = "fix-issue-status";
  mark.textContent = issue.status === "fail" ? "Fix" : "Review";
  title.textContent = issue.title;
  copy.textContent = issue.next || issue.detail || "Review this audit issue.";
  meta.textContent = [issue.source, issue.section, issue.manualReviewRequired ? "Needs manual review" : ""].filter(Boolean).join(" / ");
  body.appendChild(title);
  body.appendChild(copy);
  body.appendChild(meta);
  label.appendChild(input);
  label.appendChild(mark);
  label.appendChild(body);
  return label;
}

function renderFixIssueGroup(groupKey, issues) {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  const title = document.createElement("strong");
  const count = document.createElement("em");
  details.className = "fix-issue-group";
  details.open = issues.some((issue) => selectedFixIssueIds.has(issue.id));
  title.textContent = groupKey;
  count.textContent = `${issues.length} check${issues.length === 1 ? "" : "s"}`;
  summary.appendChild(title);
  summary.appendChild(count);
  details.appendChild(summary);
  issues.forEach((issue) => details.appendChild(renderFixIssueRow(issue)));
  return details;
}

function issueBusinessImpact(issue = {}) {
  const text = `${issue.source || ""} ${issue.section || ""} ${issue.title || ""}`.toLowerCase();
  if (text.includes("tracking") || text.includes("conversion") || text.includes("gtm") || text.includes("ga4")) {
    return "You cannot reliably see which ads create real leads or sales.";
  }
  if (text.includes("google") || text.includes("search") || text.includes("keyword")) {
    return "Budget can keep going to low-intent traffic.";
  }
  if (text.includes("meta") || text.includes("creative") || text.includes("campaign")) {
    return "The account may spend without a clear business signal.";
  }
  if (text.includes("website") || text.includes("landing") || text.includes("cta")) {
    return "People may drop before they convert.";
  }
  return "This can waste budget or hide the next best move.";
}

function issueFixAction(issue = {}) {
  const next = cleanFixText(issue.next || issue.detail || "");
  if (next) return next;
  return "Lumy will prepare the fix, ask for approval, and keep external changes gated.";
}

function renderTopIssueCard(issue = {}, index = 0) {
  const card = document.createElement("article");
  const number = document.createElement("span");
  const body = document.createElement("div");
  const title = document.createElement("strong");
  const impact = document.createElement("p");
  const action = document.createElement("p");
  const button = document.createElement("button");
  card.className = "top-issue-card";
  card.dataset.status = issue.status || "review";
  number.textContent = String(index + 1).padStart(2, "0");
  title.textContent = cleanFixText(issue.title || "Issue to fix");
  impact.innerHTML = `<b>Impact:</b> ${escapeHtml(issueBusinessImpact(issue))}`;
  action.innerHTML = `<b>Lumy will:</b> ${escapeHtml(issueFixAction(issue))}`;
  button.className = "primary-action compact";
  button.type = "button";
  button.textContent = "Fix this";
  button.addEventListener("click", () => {
    selectedFixIssueIds = new Set([issue.id]);
    approvePlan(button).catch((error) => showToast(error.message));
  });
  body.appendChild(title);
  body.appendChild(impact);
  body.appendChild(action);
  card.appendChild(number);
  card.appendChild(body);
  card.appendChild(button);
  return card;
}

function renderTopIssues(container, issues = []) {
  if (!container) return;
  container.innerHTML = "";
  if (!issues.length) {
    const empty = document.createElement("p");
    empty.className = "fix-empty-state";
    empty.textContent = "No operator actions needed from the current audit.";
    container.appendChild(empty);
    return;
  }
  issues.forEach((issue, index) => container.appendChild(renderTopIssueCard(issue, index)));
}

function renderResultPlan(audit, output = {}) {
  if (!resultPlanList || !resultPlanSummary) return;
  latestFixIssues = collectFixIssues(audit);
  if (fixSelectionAuditId !== audit.audit_id) {
    fixSelectionAuditId = audit.audit_id;
    selectedFixIssueIds = new Set(recommendedFixIssueIds(audit, latestFixIssues));
  }

  if (resultPlanTitle) resultPlanTitle.textContent = "Fix the biggest issues first";
  if (resultPlanCopy) resultPlanCopy.textContent = "Start with the three problems most likely to waste budget or block good decisions.";
  if (auditNextActionCopy) {
    auditNextActionCopy.textContent = `${latestFixIssues.length} check${latestFixIssues.length === 1 ? "" : "s"} need attention. Start with the top issues.`;
  }

  resultPlanSummary.innerHTML = "";
  const topIssues = latestFixIssues.slice(0, 3);
  const card = document.createElement("div");
  const label = document.createElement("span");
  const value = document.createElement("strong");
  card.className = "result-plan-summary-item";
  label.textContent = "Top issues";
  value.textContent = `${topIssues.length || latestFixIssues.length || 0} ready`;
  value.dataset.fixSelected = "true";
  card.appendChild(label);
  card.appendChild(value);
  resultPlanSummary.appendChild(card);

  if (fixQueueControls) fixQueueControls.hidden = true;
  renderTopIssues(resultPlanList, topIssues);
  renderTopIssues(auditPrimaryActionsList, topIssues);
  updatePlanApprovalGate();
  updateFixSelectionUi();
}

function pilotStatusText(status) {
  return {
    pass: "Pass",
    review: "Review",
    fail: "Fail",
    complete: "Complete",
    draft: "Draft",
  }[status] || "Review";
}

function appendPilotScopeField(parent, { name, label, value, placeholder = "" }) {
  const field = document.createElement("label");
  const span = document.createElement("span");
  const input = document.createElement("input");
  field.className = "pilot-field";
  span.textContent = label;
  input.name = name;
  input.type = "text";
  input.value = value || "";
  input.placeholder = placeholder;
  field.appendChild(span);
  field.appendChild(input);
  parent.appendChild(field);
}

function renderPilotReviewPanel(review = {}) {
  if (!pilotReviewPanel) return;
  latestPilotReview = review;
  pilotReviewPanel.innerHTML = "";

  const form = document.createElement("form");
  const summary = document.createElement("div");
  const score = document.createElement("div");
  const qualityStatus = document.createElement("div");
  const feedbackStatus = document.createElement("div");
  const scope = review.scope || {};
  const feedback = review.feedback || {};
  const quality = review.quality || {};

  form.className = "pilot-review-form";
  summary.className = "pilot-summary-grid";
  [
    ["Score", review.summary?.score === null || review.summary?.score === undefined ? "--" : `${review.summary.score}/100`],
    ["Quality", pilotStatusText(quality.status)],
    ["Feedback", feedback.complete ? "Complete" : `${feedback.answered || 0}/5`],
  ].forEach(([label, value], index) => {
    const item = index === 0 ? score : index === 1 ? qualityStatus : feedbackStatus;
    const span = document.createElement("span");
    const strong = document.createElement("strong");
    item.className = "pilot-summary-item";
    span.textContent = label;
    strong.textContent = value;
    item.appendChild(span);
    item.appendChild(strong);
    summary.appendChild(item);
  });
  pilotReviewPanel.appendChild(summary);

  const scopeGrid = document.createElement("div");
  const scopeTitle = document.createElement("h4");
  const sources = document.createElement("p");
  scopeGrid.className = "pilot-scope-grid";
  scopeTitle.textContent = "Pilot scope";
  appendPilotScopeField(scopeGrid, { name: "client_name", label: "Client", value: scope.client_name || "AdLume" });
  appendPilotScopeField(scopeGrid, { name: "account_name", label: "Account", value: scope.account_name || "", placeholder: "Ad account / workspace" });
  appendPilotScopeField(scopeGrid, { name: "date_range", label: "Date range", value: scope.date_range || "", placeholder: "e.g. last 14 days" });
  appendPilotScopeField(scopeGrid, { name: "website_url", label: "Website", value: scope.website_url || latestAudit?.url || "" });
  sources.className = "pilot-source-line";
  sources.textContent = `Sources: ${(scope.selected_sources || latestAudit?.selected_sources || []).join(", ") || "Website scan"}`;
  form.appendChild(scopeTitle);
  form.appendChild(scopeGrid);
  form.appendChild(sources);

  const qualityTitle = document.createElement("h4");
  const qualityGrid = document.createElement("div");
  qualityTitle.textContent = "Quality bar";
  qualityGrid.className = "pilot-quality-grid";
  (quality.checks || []).forEach((check) => {
    const item = document.createElement("label");
    const checkbox = document.createElement("input");
    const body = document.createElement("div");
    const title = document.createElement("strong");
    const detail = document.createElement("p");
    item.className = "pilot-quality-item";
    item.dataset.status = check.pass ? "pass" : check.critical ? "fail" : "review";
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(check.pass);
    checkbox.dataset.pilotQualityId = check.id;
    title.textContent = `${check.label}${check.critical ? " · critical" : ""}`;
    detail.textContent = check.detail || "";
    body.appendChild(title);
    body.appendChild(detail);
    item.appendChild(checkbox);
    item.appendChild(body);
    qualityGrid.appendChild(item);
  });
  form.appendChild(qualityTitle);
  form.appendChild(qualityGrid);

  const feedbackTitle = document.createElement("h4");
  const feedbackGrid = document.createElement("div");
  feedbackTitle.textContent = "Post-audit feedback";
  feedbackGrid.className = "pilot-feedback-grid";
  (feedback.questions || []).forEach((question) => {
    const label = document.createElement("label");
    const span = document.createElement("span");
    const textarea = document.createElement("textarea");
    label.className = "pilot-feedback-field";
    span.textContent = question.question;
    textarea.dataset.pilotFeedbackId = question.id;
    textarea.rows = 3;
    textarea.value = feedback.values?.[question.id] || "";
    label.appendChild(span);
    label.appendChild(textarea);
    feedbackGrid.appendChild(label);
  });
  form.appendChild(feedbackTitle);
  form.appendChild(feedbackGrid);

  const actions = document.createElement("div");
  const status = document.createElement("span");
  const button = document.createElement("button");
  actions.className = "pilot-review-actions";
  status.textContent = review.updated_at ? "Pilot review saved." : "Not saved yet.";
  button.className = "secondary-action compact";
  button.type = "submit";
  button.textContent = "Save review";
  actions.appendChild(status);
  actions.appendChild(button);
  form.appendChild(actions);
  form.addEventListener("submit", submitPilotReview);
  pilotReviewPanel.appendChild(form);
}

async function hydratePilotReview(audit) {
  if (!pilotReviewPanel || !audit?.audit_id) return;
  pilotReviewPanel.innerHTML = "<p>Loading pilot review.</p>";
  try {
    const response = await fetch(`/api/pilot/review?audit_id=${encodeURIComponent(audit.audit_id)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Pilot review not found.");
    renderPilotReviewPanel(payload);
  } catch (error) {
    pilotReviewPanel.innerHTML = "";
    const message = document.createElement("p");
    message.textContent = error.message;
    pilotReviewPanel.appendChild(message);
  }
}

async function submitPilotReview(event) {
  event.preventDefault();
  if (!latestAudit?.audit_id) {
    showToast("Run an audit first.");
    return;
  }
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  const status = form.querySelector(".pilot-review-actions span");
  const feedback = {};
  form.querySelectorAll("[data-pilot-feedback-id]").forEach((textarea) => {
    feedback[textarea.dataset.pilotFeedbackId] = textarea.value;
  });
  const qualityChecks = [...form.querySelectorAll("[data-pilot-quality-id]")].map((checkbox) => ({
    id: checkbox.dataset.pilotQualityId,
    pass: checkbox.checked,
  }));
  const body = {
    audit_id: latestAudit.audit_id,
    scope: {
      client_name: form.elements.client_name?.value || "",
      account_name: form.elements.account_name?.value || "",
      date_range: form.elements.date_range?.value || "",
      website_url: form.elements.website_url?.value || latestAudit.url || "",
      selected_sources: latestPilotReview?.scope?.selected_sources || latestAudit.selected_sources || [],
    },
    quality_checks: qualityChecks,
    feedback,
  };
  const previous = button?.textContent || "";
  if (button) {
    button.disabled = true;
    button.textContent = "Saving...";
  }
  if (status) status.textContent = "Saving pilot review.";
  try {
    const response = await fetch("/api/pilot/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Pilot review save failed.");
    renderPilotReviewPanel(payload);
    showToast("Pilot review saved.");
  } catch (error) {
    if (status) status.textContent = error.message;
    showToast(error.message);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = previous;
    }
  }
}

function renderApprovalOutcomes() {
  if (!approvalOutcomeList) return;
  approvalOutcomeList.hidden = true;
  approvalOutcomeList.innerHTML = "";
}

function renderExecutionOutcomes() {
  if (!approvalOutcomeList) return;
  approvalOutcomeList.hidden = true;
  approvalOutcomeList.innerHTML = "";
}

function renderWatchReport(report) {
  if (!watchReportPanel) return;
  watchReportPanel.hidden = false;
  watchReportPanel.innerHTML = "";
  const header = document.createElement("div");
  const title = document.createElement("strong");
  const meta = document.createElement("span");
  header.className = "watch-report-head";
  title.textContent = `Check: ${report.status || "review"}`;
  meta.textContent = `${report.summary?.checks || 0} checks · no account writes`;
  header.appendChild(title);
  header.appendChild(meta);
  watchReportPanel.appendChild(header);

  const list = document.createElement("div");
  list.className = "watch-check-list";
  (report.checks || []).slice(0, 4).forEach((check) => {
    const item = document.createElement("article");
    const severity = document.createElement("span");
    const body = document.createElement("div");
    const heading = document.createElement("strong");
    const copy = document.createElement("p");
    item.className = `watch-check ${check.severity || "low"}`;
    severity.textContent = check.severity || "check";
    heading.textContent = check.title || "Check";
    copy.textContent = check.next || check.detail || "Review this item.";
    body.appendChild(heading);
    body.appendChild(copy);
    item.appendChild(severity);
    item.appendChild(body);
    list.appendChild(item);
  });
  if (!list.children.length) {
    const empty = document.createElement("p");
    empty.textContent = "No active watch issues.";
    list.appendChild(empty);
  }
  watchReportPanel.appendChild(list);
}

function workspaceListRow(title, status, detail = "") {
  const row = document.createElement("div");
  const name = document.createElement("strong");
  const value = document.createElement("span");
  name.textContent = title;
  value.textContent = status;
  row.appendChild(name);
  row.appendChild(value);
  if (detail) {
    const copy = document.createElement("p");
    copy.textContent = detail;
    row.appendChild(copy);
  }
  return row;
}

function workspaceConnectionRows(payload = {}) {
  const audit = latestAudit || payload.audit || {};
  const tracking = audit.website?.signals?.trackingHints || {};
  const googleProvider = adsProviderForTool("Google Ads");
  const metaProvider = adsProviderForTool("Meta Ads");
  const googleReady = googleProvider ? providerReadableForUser("Google Ads", googleProvider) : false;
  const metaReady = metaProvider ? providerReadableForUser("Meta Ads", metaProvider) : false;
  const slackConnected = slackReadyForApproval();
  return [
    ["Website", audit.url ? "Ready" : "Not checked", audit.url ? hostLabel(audit.url) : ""],
    ["Slack", slackConnected ? "Connected" : "Not connected", slackConnected ? "Primary updates" : "Main channel not connected"],
    ["Google Ads", googleReady ? "Ready" : googleProvider?.connected ? "Connected" : "Not connected", googleReady ? "Readable data" : ""],
    ["Meta Ads", metaReady ? "Ready" : metaProvider?.connected ? "Connected" : "Not connected", metaReady ? "Readable data" : ""],
    ["GTM", tracking.gtm ? "Visible" : "Not connected", tracking.gtm ? "Seen on website" : ""],
    ["GA4", tracking.ga4 ? "Visible" : "Not connected", tracking.ga4 ? "Seen on website" : ""],
  ];
}

function renderWorkspaceConnections(payload = {}) {
  const rows = workspaceConnectionRows(payload);
  const connectedCount = rows.filter(([, status]) => ["Ready", "Connected", "Visible"].includes(status)).length;
  if (workspaceConnectionCount) {
    workspaceConnectionCount.textContent = `${connectedCount} connected`;
  }
  if (workspaceChannelStatus) {
    workspaceChannelStatus.textContent = slackReadyForApproval() ? "Slack connected" : "Slack not connected";
  }
  if (workspaceChannelCopy) {
    workspaceChannelCopy.textContent = slackReadyForApproval()
      ? "Lumy can send short updates there."
      : "Email/Slack should carry the daily updates.";
  }
  if (!workspaceConnectionList) return;
  workspaceConnectionList.innerHTML = "";
  rows.forEach(([title, status, detail]) => {
    workspaceConnectionList.appendChild(workspaceListRow(title, status, detail));
  });
}

function renderWorkspaceContext(payload = {}) {
  if (!workspaceContextSummary) return;
  const audit = latestAudit || payload.audit || {};
  const blocker = audit.audit?.primary_blocker || "No audit context yet.";
  const score = audit.audit?.audit_scorecard?.overall_score;
  workspaceContextSummary.innerHTML = "";
  workspaceContextSummary.appendChild(workspaceListRow("Company", audit.url ? hostLabel(audit.url) : "Not set", audit.url || ""));
  workspaceContextSummary.appendChild(workspaceListRow("Primary context", audit.audit?.primary_blocker ? "Set" : "Missing", shortText(blocker, 110)));
  workspaceContextSummary.appendChild(workspaceListRow("Audit score", typeof score === "number" ? `${score}/100` : "Not scored"));
}

function renderWorkspaceHistory(payload = {}) {
  if (!taskStatusList) return;
  const tasks = payload.tasks || [];
  const slackTask = tasks.find((task) => task.type === "send_slack_update");
  const workCount = tasks.filter((task) => task.type !== "send_slack_update").length;
  const entries = [
    ["Audit", payload.audit_id ? "Created" : "Waiting", payload.audit_id || "Run an audit first."],
    ["Approval", payload.approved_at ? "Recorded" : "Not approved", payload.approved_at || ""],
    ["Slack/email", slackTask?.execution?.status === "done" ? "Update sent" : slackTask ? "Update queued" : "No update yet", slackTask?.execution?.result || ""],
    ["Account changes", "None", `${workCount} internal record${workCount === 1 ? "" : "s"} prepared. No external write is shown here.`],
  ];
  taskStatusList.innerHTML = "";
  entries.forEach(([title, status, detail]) => {
    const item = document.createElement("div");
    const label = document.createElement("span");
    const heading = document.createElement("strong");
    const copy = document.createElement("p");
    label.textContent = status;
    heading.textContent = title;
    copy.textContent = detail || "No details.";
    item.appendChild(label);
    item.appendChild(heading);
    item.appendChild(copy);
    taskStatusList.appendChild(item);
  });
}

function renderWorkspaceRecords(payload = {}) {
  if (!memoryList) return;
  memoryList.innerHTML = "";
  [
    ["Audit", payload.audit_id ? "Saved" : "Not created", payload.audit_id ? `demo/state/audits/${payload.audit_id}.json` : ""],
    ["Approvals", payload.audit_id ? "Saved" : "Not created", payload.audit_id ? `demo/state/approvals/${payload.audit_id}.json` : ""],
    ["History log", "Available", "demo/state/decisions.jsonl"],
  ].forEach(([title, status, detail]) => {
    memoryList.appendChild(workspaceListRow(title, status, detail));
  });
}

function renderExecution(payload) {
  if (!taskStatusList) return;
  const tasks = payload.tasks || [];
  if (payload.audit_id && payload.audit_id !== lumyBoardAuditId) {
    clearLumyBoardTimers();
    lumyBoardAuditId = payload.audit_id;
  }
  const slackTask = tasks.find((task) => task.type === "send_slack_update");
  const slackDone = slackTask?.execution?.status === "done";
  const slackNeedsAttention = slackTask?.execution?.status === "needs_attention";
  renderExecutionOutcomes(tasks, slackDone, slackNeedsAttention);
  renderWorkspaceConnections(payload);
  renderWorkspaceContext(payload);
  renderWorkspaceHistory(payload);
  renderWorkspaceRecords(payload);

  if (roadmapBoardCopy) {
    roadmapBoardCopy.textContent = "Sources Lumy can read. Setup only.";
  }

  if (executionLabel) executionLabel.textContent = "Account dashboard";
  if (executionHeroTitle) executionHeroTitle.textContent = "Your marketing setup.";
  if (executionTitle) executionTitle.textContent = "Connected sources";
  if (executionCopy) {
    executionCopy.textContent = "Setup, context, billing, and history. Daily work happens in Slack/email.";
  }
  if (consoleState) consoleState.textContent = slackDone ? "slack sent" : "approved";
  addActivity(slackDone ? "Operator log created and Slack update sent." : "Operator log created.", "done");

  updatePlanApprovalGate();
}

async function startConnector(tool) {
  const provider = tool === "Slack"
    ? { provider: "slack", oauth_configured: latestSlackStatus?.oauth_configured }
    : adsProviderForTool(tool);
  if (!provider) {
    showToast(`${tool} is not available yet.`);
    return;
  }
  if (provider.oauth_configured === false) {
    showToast(`${tool} connector is not configured yet.`);
    return;
  }
  if (provider.mock_mode || provider.auth_provider === "mock") {
    showToast(provider.detail_label || `${tool} real connector is parked for implementation in this MVP.`);
    await loadHealth();
    return;
  }
  markConnectorStarted(tool);
  setConnectorCardsBusy(tool, true);

  try {
    const response = await fetch(`/api/integrations/connect?provider=${encodeURIComponent(provider.provider)}&mode=json`, {
      headers: { Accept: "application/json" },
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Connector handoff failed.");

    if (payload.authorization_url) {
      window.location.href = payload.authorization_url;
      return;
    }

    if (payload.status === "mock_pending_implementation" || payload.auth_provider === "mock") {
      showToast(payload.message || `${tool} real connector is parked for implementation in this MVP.`);
      await loadHealth();
      return;
    }

    const externalUrl = payload.external_url || payload.management_url || payload.connect_url;
    if (externalUrl) {
      showToast(payload.message || `${tool} is managed outside Lumy. Opening the connector now.`);
      window.location.href = externalUrl;
      return;
    }

    if (payload.status === "configured_externally" || payload.return_path) {
      showToast(payload.message || `${tool} is managed outside Lumy. Refreshing the connection status.`);
      await loadHealth();
      return;
    }

    if (payload.status === "already_connected") {
      markConnectorConnected(tool);
      await loadHealth();
      showToast(`${tool} is ready.`);
      return;
    }

    throw new Error("Connector did not return an authorization action.");
  } catch (error) {
    showToast(error.message);
  } finally {
    setConnectorCardsBusy(tool, false);
  }
}

async function resetDemoConnections() {
  const accepted = window.confirm("Reset this tester flow? This clears local state, Lumy Slack, and tester-scoped ad connections when reset is enabled on the server.");
  if (!accepted) return;

  clearConnectionState();
  selectedStarterTools.clear();
  latestAudit = null;
  latestExecution = null;
  latestDecisionContext = null;
  latestPilotReview = null;
  fetchedDecisionContextIds.clear();
  activeAuditTab = "website";
  resetApprovalCta();
  showScreen("start");

  try {
    const response = await fetch("/api/tester/reset-connections", { method: "POST" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Reset failed.");
    await loadHealth();
    updateUnlockSummary();
    updateStarterToolsSummary();
    showToast(payload.reset?.pipedream === "external_user_deleted" ? "Reset done. Pipedream tester cleared." : "Reset done.");
  } catch (error) {
    await loadHealth();
    showToast(error.message);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runLoading("site");
});

backToStart.addEventListener("click", () => {
  showScreen("start");
});
resetDemoStateButton?.addEventListener("click", () => resetDemoConnections());
skipConnect.addEventListener("click", () => runLoading("site"));
startAuditButton.addEventListener("click", () => runLoading("site"));
runFullAuditButton?.addEventListener("click", () => runLoading("full"));
auditSourceTabs.forEach((button) => {
  button.addEventListener("click", () => {
    activeAuditTab = button.dataset.auditTab || "website";
    if (latestAudit) renderAuditTabs(latestAudit);
  });
});
resultNavItems.forEach((button) => {
  button.addEventListener("click", () => setResultView(button.dataset.resultView));
});
auditToPlanButton?.addEventListener("click", () => setResultView("plan"));
downloadPdfButton?.addEventListener("click", () => downloadAuditPdf().catch((error) => showToast(error.message)));
fixSelectAllButton?.addEventListener("click", () => {
  selectedFixIssueIds = new Set(latestFixIssues.map((issue) => issue.id));
  updateFixSelectionUi();
});
fixClearSelectionButton?.addEventListener("click", () => {
  selectedFixIssueIds.clear();
  updateFixSelectionUi();
});
backButton?.addEventListener("click", () => {
  showScreen("start");
});
approveButton?.addEventListener("click", () => approvePlan(approveButton).catch((error) => showToast(error.message)));
roadmapNextButton?.addEventListener("click", () => {
  if (roadmapNextButton.dataset.approvalState === "connect_slack") {
    startConnector("Slack");
    return;
  }
  if (roadmapNextButton.dataset.approvalState === "notify_slack") {
    sendPlanSlackStatus(roadmapNextButton).catch((error) => showToast(error.message));
    return;
  }
  if (roadmapNextButton.dataset.approvalState === "slack_unavailable") {
    showToast("Slack is not configured in this runtime.");
    return;
  }
  if (roadmapNextButton.dataset.approvalState === "approved") {
    showScreen("implementation");
    return;
  }
  approvePlan(roadmapNextButton).catch((error) => showToast(error.message));
});
function handleSlackCommsClick(triggerButton = null) {
  if (slackReadyForApproval() && slackWaitingFromExecution()) {
    sendPlanSlackStatus(triggerButton).catch((error) => showToast(error.message));
    return;
  }
  if (slackReadyForApproval()) {
    showToast("Slack is connected.");
    return;
  }
  startConnector("Slack");
}

planSlackButton?.addEventListener("click", () => handleSlackCommsClick(planSlackButton));
executionSlackButton?.addEventListener("click", () => handleSlackCommsClick(executionSlackButton));
editPlanButton?.addEventListener("click", () => {
  showScreen("result");
  setResultView("audit");
});
taskModalClose?.addEventListener("click", () => closeTaskModal());
taskModalBackdrop?.addEventListener("click", () => closeTaskModal());
taskModalDone?.addEventListener("click", () => {
  if (!activeTaskModalId) return;
  updateTaskStatus(activeTaskModalId, "done").catch((error) => showToast(error.message));
});
taskModalHold?.addEventListener("click", () => {
  if (!activeTaskModalId) return;
  updateTaskStatus(activeTaskModalId, "block").catch((error) => showToast(error.message));
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && taskModal && !taskModal.hidden) closeTaskModal();
});
auditToolCards.forEach((card) => {
  card.addEventListener("click", () => {
    if (card.dataset.auditTool === "Slack") {
      startConnector("Slack");
      return;
    }
    if (fullAuditTools.has(card.dataset.auditTool)) {
      startConnector(card.dataset.auditTool);
      return;
    }
    showToast(`${card.dataset.auditTool} is outside the current Google/Meta/Slack workflow.`);
  });
});

starterToolCards.forEach((card) => {
  card.addEventListener("click", () => {
    if (card.dataset.startTool === "Slack") {
      startConnector("Slack");
      return;
    }
    if (fullAuditTools.has(card.dataset.startTool)) {
      startConnector(card.dataset.startTool);
      return;
    }
    setStarterToolState(card, !card.classList.contains("tool-selected"));
    updateStarterToolsSummary();
  });
});

channelChips.forEach((chip) => {
  chip.addEventListener("click", () => setNotificationChannel(chip.dataset.channel));
});

function setFloatingChatOpen(open) {
  if (!floatingChat || !floatingChatToggle || !floatingChatPanel) return;
  floatingChat.classList.toggle("open", open);
  floatingChatToggle.setAttribute("aria-expanded", String(open));
  floatingChatPanel.setAttribute("aria-hidden", String(!open));
  if (open) window.setTimeout(() => chatInput?.focus(), 40);
}

floatingChatToggle?.addEventListener("click", () => {
  setFloatingChatOpen(!floatingChat?.classList.contains("open"));
});

floatingChatClose?.addEventListener("click", () => {
  setFloatingChatOpen(false);
});

async function submitChatMessage(text) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return;
  addMessage("user", cleanText);
  addUserNoteToPlan(cleanText);
  chatInput.value = "";
  const pending = addMessage("lumy", "Checking the current audit context.");
  try {
    const reply = await askLumy(cleanText);
    pending.querySelector("p").textContent = reply;
  } catch (error) {
    pending.querySelector("p").textContent = error.message;
  }
}

chatForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = chatInput.value;
  if (!text) return;
  await submitChatMessage(text);
});

document.querySelectorAll("[data-chat-prompt]").forEach((button) => {
  button.addEventListener("click", async () => {
    await submitChatMessage(button.dataset.chatPrompt || "");
  });
});

document.querySelectorAll(".edit-section").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.closest(".audit-panel, .mission-panel, .audit-section, .roadmap-card, .compact-plan-card, .repair-plan-card");
    const editable = section?.querySelector("[contenteditable='true']");
    if (editable) {
      editable.focus();
      showToast("You can edit the action directly in the plan.");
    }
  });
});

function routeFromHash() {
  const nextScreen = routes[window.location.hash];
  if (nextScreen) {
    showScreen(nextScreen);
    return;
  }
  if (window.location.hash.startsWith("#panel-")) {
    showScreen("result");
    setOfficePage(window.location.hash);
  }
}

applyConnectionSignalsFromUrl();
routeFromHash();
window.addEventListener("hashchange", routeFromHash);
if (!routes[window.location.hash] && !window.location.hash.startsWith("#panel-")) document.body.dataset.screen = "start";
setNotificationChannel(selectedNotificationChannel);
updateUnlockSummary();
updateStarterToolsSummary();
loadHealth();
hydrateSharedStateFromUrl();
