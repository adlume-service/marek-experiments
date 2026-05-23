import Link from "next/link";

export default function WorkspacePage() {
  return (
    <div className="office-page">
      <header className="office-page-head">
        <span>Workspace</span>
        <h1>Dashboard</h1>
        <p>Overview of your AdLume setup and recent activity.</p>
      </header>

      <div className="office-setup-panel">
        <div className="office-setup-progress">
          <span style={{ width: "52%" }} />
        </div>

        <article className="office-setup-card">
          <div>
            <span>Step 1</span>
            <h2>Review what Lumy knows.</h2>
            <p>
              Confirm company context so recommendations stay on-brand and scoped to the right
              conversion goals.
            </p>
          </div>
          <Link className="office-action-link" href="/workspace/integrations">
            Review context
          </Link>
        </article>

        <article className="office-setup-card">
          <div>
            <span>Step 2</span>
            <h2>Connect your ad channels.</h2>
            <p>
              Link Google Ads, Meta Ads, and Slack so Lumy can gather evidence and send
              approval-gated recommendations.
            </p>
          </div>
          <Link className="office-action-link" href="/workspace/integrations">
            Connect sources
          </Link>
        </article>

        <article className="office-setup-card">
          <div>
            <span>Step 3</span>
            <h2>Run your first audit.</h2>
            <p>
              Paste a landing page URL and Lumy will produce a scored audit with a prioritised fix
              queue.
            </p>
          </div>
          <Link className="office-action-link primary" href="/">
            Start audit
          </Link>
        </article>
      </div>

      <section className="compact-section">
        <div className="office-summary-grid">
          <article>
            <span>Audits run</span>
            <strong>—</strong>
            <p>No audits yet.</p>
          </article>
          <article>
            <span>Open tasks</span>
            <strong>—</strong>
            <p>Run an audit to generate tasks.</p>
          </article>
          <article>
            <span>Integrations</span>
            <strong>1 / 4</strong>
            <p>Website connected. Ads not linked.</p>
          </article>
        </div>
      </section>
    </div>
  );
}
