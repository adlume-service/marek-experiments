import ChannelSelector from "@/components/workspace/ChannelSelector";

/* Inline SVG icons for the integration cards */
function SlackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
      <path fill="#e01e5a" d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52z"/>
      <path fill="#e01e5a" d="M6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z"/>
      <path fill="#36c5f0" d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834z"/>
      <path fill="#36c5f0" d="M8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z"/>
      <path fill="#2eb67d" d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834z"/>
      <path fill="#2eb67d" d="M17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312z"/>
      <path fill="#ecb22e" d="M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52z"/>
      <path fill="#ecb22e" d="M15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/>
    </svg>
  );
}

function GoogleAdsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
      <path fill="#4285F4" d="M16.539 4.5l-5.073 8.786L8.394 8.2 13.466 0z"/>
      <path fill="#FBBC04" d="M0 17.5A3.5 3.5 0 0 0 3.5 21 3.5 3.5 0 0 0 7 17.5 3.5 3.5 0 0 0 3.5 14 3.5 3.5 0 0 0 0 17.5z"/>
      <path fill="#34A853" d="M8.394 8.2l-3.073 5.3L0 17.5h7l8.461-14.643z"/>
      <path fill="#EA4335" d="M24 17.5A3.5 3.5 0 0 1 20.5 21a3.5 3.5 0 0 1-3.5-3.5l5.073-8.786L24 7z"/>
      <path fill="#EA4335" d="M21.927 8.714L16.539 4.5l-3.073 5.3 5.385 9.33A3.5 3.5 0 0 0 24 17.5a3.5 3.5 0 0 0-2.073-8.786z"/>
    </svg>
  );
}

function MetaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
      <path fill="#0866FF" d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z"/>
    </svg>
  );
}

const INTEGRATIONS = [
  { type: "mark",   mark: "W",  name: "Website",    status: "connected",     detail: "Ready" },
  { type: "icon",   icon: <SlackIcon />,      name: "Slack",      status: "connect",       detail: "Setup needed" },
  { type: "icon",   icon: <GoogleAdsIcon />,  name: "Google Ads", status: "connect",       detail: "Setup needed" },
  { type: "icon",   icon: <MetaIcon />,       name: "Meta Ads",   status: "connect",       detail: "Setup needed" },
  { type: "mark",   mark: "GA", name: "GA4",        status: "not_connected", detail: "Not connected" },
  { type: "mark",   mark: "TM", name: "GTM",        status: "not_connected", detail: "Not connected" },
] as const;

export default function IntegrationsPage() {
  return (
    <div className="office-page">
      <header className="office-page-head compact">
        <h2>Integrations</h2>
        <p>Connect only what Lumy needs to understand the business, read performance, and report through the right channel.</p>
      </header>

      <div className="office-integration-grid essential-grid">
        {INTEGRATIONS.map((integ) => {
          const isConnected = integ.status === "connected";
          const isButton = integ.status === "connect";
          const Tag = isButton ? "button" : "article";
          return (
            <Tag
              key={integ.name}
              {...(isButton ? { type: "button" as const } : {})}
              className={`office-integration-card${isConnected ? " connected" : ""}${isButton ? " starter-tool-card" : ""}`}
            >
              {integ.type === "mark" ? (
                <span className="office-app-mark">{integ.mark}</span>
              ) : (
                <span className="integration-logo" style={{ display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 9, background: "rgba(255,255,255,0.92)" }} aria-hidden="true">
                  {integ.icon}
                </span>
              )}
              <strong>{integ.name}</strong>
              <em>{integ.detail}</em>
            </Tag>
          );
        })}
      </div>

      <section className="compact-section" aria-label="Communication channel">
        <header className="office-page-head compact">
          <h2>Communication</h2>
          <p>Where Lumy sends recommendations and waits for approvals.</p>
        </header>
        <ChannelSelector defaultSelected="slack" />
      </section>
    </div>
  );
}
