import ChannelSelector from "@/components/workspace/ChannelSelector";

const INTEGRATIONS = [
  {
    name: "Google Ads",
    logoClass: "logo-google-ads",
    status: "not_connected",
    detail: "Connect to unlock spend, campaign health, and keyword data.",
  },
  {
    name: "Meta Ads",
    logoClass: "logo-meta",
    status: "not_connected",
    detail: "Connect to unlock ad performance and audience insights.",
  },
  {
    name: "Google Analytics",
    logoClass: "logo-ga4",
    status: "not_connected",
    detail: "Connect to unlock session and conversion data.",
  },
  {
    name: "Google Tag Manager",
    logoClass: "logo-gtm",
    status: "not_connected",
    detail: "Connect for tag read/write and conversion tracking setup.",
  },
  {
    name: "Website",
    logoClass: "logo-website",
    status: "readable",
    detail: "Public page data and screenshot ready.",
  },
  {
    name: "Pipeboard",
    logoClass: "logo-pipeboard",
    status: "not_connected",
    detail: "Managed OAuth for Meta Ads and Google Ads via Pipeboard MCP.",
  },
];

export default function IntegrationsPage() {
  return (
    <div className="office-page">
      <header className="office-page-head">
        <span>Integrations</span>
        <h1>Sources</h1>
        <p>Read-only evidence sources. Account writes stay approval-gated.</p>
      </header>

      <section>
        <div className="office-page-head compact">
          <h2>Communication channel</h2>
          <p>Choose where Lumy sends recommendations and waits for approvals.</p>
        </div>
        <ChannelSelector defaultSelected="slack" />
      </section>

      <section className="compact-section">
        <div className="office-page-head compact">
          <h2>Ad accounts &amp; data sources</h2>
        </div>
        <div className="office-integration-grid">
          {INTEGRATIONS.map((integ) => (
            <button
              key={integ.name}
              type="button"
              className={`office-integration-card${integ.status === "readable" ? " connected" : ""}`}
            >
              <span className={`integration-logo ${integ.logoClass}`} aria-hidden="true" />
              <strong>{integ.name}</strong>
              <em>{integ.status === "readable" ? "Connected" : "Connect"}</em>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
