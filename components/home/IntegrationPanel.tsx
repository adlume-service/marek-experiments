"use client";

export default function IntegrationPanel() {
  return (
    <div className="starter-tools" aria-label="Integrations">
      <div className="starter-tools-head">
        <div>
          <span>Integrations</span>
          <strong>Website scan works without connections.</strong>
        </div>
        <button className="tester-reset-action" type="button">Reset</button>
      </div>

      <div className="starter-tool-section">
        <div className="starter-tool-section-head">
          <span>Full audit</span>
          <em>Data sources</em>
        </div>
        <div className="starter-tool-grid full-audit-tools">
          <button className="starter-tool-card" type="button" data-start-tool="Google Ads">
            <span className="integration-logo logo-google-ads" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path className="ads-blue" d="M9.6 4.4 3.3 15.4a3.3 3.3 0 0 0 5.7 3.3L15.3 7.8A3.3 3.3 0 0 0 9.6 4.4Z" />
                <path className="ads-green" d="M14.3 4.4a3.3 3.3 0 0 1 4.5 1.2l3.9 6.8a3.3 3.3 0 1 1-5.7 3.3L13.1 8.9a3.3 3.3 0 0 1 1.2-4.5Z" />
                <circle className="ads-yellow" cx="6.2" cy="17.2" r="3.2" />
              </svg>
            </span>
            <strong>Google Ads</strong>
            <em></em>
          </button>
          <button className="starter-tool-card" type="button" data-start-tool="Meta Ads">
            <span className="integration-logo logo-meta" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M4 14.1C4.9 9.7 7 6.5 9.4 6.5c1.5 0 2.7 1 4.1 3.1 1.4-2.1 2.6-3.1 4.1-3.1 2.4 0 4.5 3.2 5.4 7.6.6 3-.2 4.9-2.1 4.9-1.5 0-2.8-1.1-5.1-4.2l-2.3-3.1-2.3 3.1C8.9 17.9 7.6 19 6.1 19c-1.9 0-2.7-1.9-2.1-4.9Z" />
              </svg>
            </span>
            <strong>Meta Ads</strong>
            <em></em>
          </button>
        </div>
      </div>

      <div className="starter-tool-section">
        <div className="starter-tool-section-head">
          <span>Communication</span>
          <em>Updates</em>
        </div>
        <div className="starter-tool-grid communication-tools">
          <button className="starter-tool-card" type="button" data-start-tool="Slack">
            <span className="integration-logo logo-slack" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path className="slack-a" d="M9.2 3a2 2 0 0 1 0 4h-2a2 2 0 1 1 0-4h2Z" />
                <path className="slack-b" d="M21 9.2a2 2 0 0 1-4 0v-2a2 2 0 1 1 4 0v2Z" />
                <path className="slack-c" d="M14.8 21a2 2 0 0 1 0-4h2a2 2 0 1 1 0 4h-2Z" />
                <path className="slack-d" d="M3 14.8a2 2 0 0 1 4 0v2a2 2 0 1 1-4 0v-2Z" />
                <path className="slack-b" d="M11 5a2 2 0 0 1 4 0v6h-4V5Z" />
                <path className="slack-c" d="M19 11a2 2 0 0 1 0 4h-6v-4h6Z" />
                <path className="slack-d" d="M13 19a2 2 0 0 1-4 0v-6h4v6Z" />
                <path className="slack-a" d="M5 13a2 2 0 0 1 0-4h6v4H5Z" />
              </svg>
            </span>
            <strong>Slack</strong>
            <em></em>
          </button>
        </div>
      </div>
    </div>
  );
}
