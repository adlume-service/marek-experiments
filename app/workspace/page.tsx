import Link from "next/link";
import ChannelSelector from "@/components/workspace/ChannelSelector";

export default function WorkspacePage() {
  return (
    <div className="office-page">
      <header className="office-page-head">
        <h1>Workspace</h1>
      </header>

      <section className="office-setup-panel" aria-label="Workspace setup">
        <div className="office-setup-progress">
          <span style={{ width: "52%" }} />
        </div>

        <article className="office-setup-card">
          <div>
            <span>Context</span>
            <h2>Review what Lumy knows.</h2>
            <p>
              Check the business, offer, conversion goal, audience, and rules Lumy will use
              before it starts making decisions.
            </p>
          </div>
          <Link className="office-action-link" href="/workspace/context">
            Review context
          </Link>
        </article>

        <article className="office-setup-card">
          <div>
            <span>Integrations</span>
            <h2>Unlock Lumy's full power.</h2>
            <p>
              Connect the ad accounts, analytics, tracking, and communication tools Lumy needs
              to work in the background.
            </p>
          </div>
          <Link className="office-action-link" href="/workspace/integrations">
            Connect tools
          </Link>
        </article>
      </section>

      <section className="office-page compact-section" aria-label="Preferred communication channel">
        <header className="office-page-head compact">
          <h2>Communication</h2>
        </header>
        <ChannelSelector defaultSelected="slack" />
      </section>
    </div>
  );
}
