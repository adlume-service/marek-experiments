const HISTORY_ITEMS = [
  {
    datetime: "2026-05-20T14:20",
    label: "May 20, 2026 · 14:20",
    source: "Google Ads · Search",
    description: "Added 12 irrelevant search terms as negative keywords after approval.",
  },
  {
    datetime: "2026-05-20T11:45",
    label: "May 20, 2026 · 11:45",
    source: "Google Tag Manager · Draft workspace",
    description: "Prepared a purchase conversion tag and trigger. Not published yet.",
  },
  {
    datetime: "2026-05-19T09:30",
    label: "May 19, 2026 · 09:30",
    source: "Meta Ads · Campaigns",
    description: "Flagged CPA anomaly on Retargeting campaign — spend 2.4× above goal.",
  },
  {
    datetime: "2026-05-18T16:05",
    label: "May 18, 2026 · 16:05",
    source: "Audit · Website scan",
    description: "Full audit completed. Score: 61/100. 3 critical issues found.",
  },
];

export default function HistoryPage() {
  return (
    <div className="office-page">
      <header className="office-page-head compact">
        <h2>History</h2>
        <p>A record of what Lumy changed, where it happened, and when it was approved.</p>
      </header>

      <div className="history-log">
        {HISTORY_ITEMS.map((item, i) => (
          <article key={i}>
            <time dateTime={item.datetime}>{item.label}</time>
            <strong>{item.source}</strong>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
