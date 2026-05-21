"use client";

export default function IntegrationPanel() {
  return (
    <div className="w-[min(100%,690px)] mt-[18px] grid gap-3" aria-label="Integrations">

      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-0.5 border-b border-white/[0.12] px-0.5">
        <div className="min-w-0">
          <span className="text-primary-two text-[15px] font-[760] leading-[1.2]">Integrations</span>
          <strong className="block text-white/50 text-[12px] font-[500] text-right">
            Website scan works without connections.
          </strong>
        </div>
        <button
          className="flex-none min-h-[34px] px-[14px] border border-[var(--line)] rounded-full bg-white/[0.025] text-muted text-[12px] font-[900] cursor-pointer hover:border-primary-three/55 hover:text-primary-two transition-colors"
          type="button"
        >
          Reset
        </button>
      </div>

      {/* Full audit section */}
      <div className="grid gap-[7px]">
        <div className="flex items-center gap-2 min-h-[18px] text-white/[0.86] text-[12px] font-[800]">
          <span className="leading-none">Full audit</span>
          <em className="not-italic text-white/[0.42] text-[11px] font-[650]">Data sources</em>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
          <ToolCard name="Google Ads">
            <GoogleAdsIcon />
          </ToolCard>
          <ToolCard name="Meta Ads">
            <MetaIcon />
          </ToolCard>
        </div>
      </div>

      {/* Communication section */}
      <div className="grid gap-[7px]">
        <div className="flex items-center gap-2 min-h-[18px] text-white/[0.86] text-[12px] font-[800]">
          <span className="leading-none">Communication</span>
          <em className="not-italic text-white/[0.42] text-[11px] font-[650]">Updates</em>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
          <ToolCard name="Slack">
            <SlackIcon />
          </ToolCard>
        </div>
      </div>
    </div>
  );
}

function ToolCard({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <button
      className="grid gap-[10px] items-center min-h-[66px] p-[10px_11px] border border-white/[0.14] rounded-[14px] bg-[rgba(12,12,13,0.46)] text-primary-two text-left cursor-pointer backdrop-blur-[18px] hover:border-primary-three/[0.38] hover:bg-primary-three/[0.055] transition-colors"
      style={{ gridTemplateColumns: "34px minmax(0,1fr)", gridTemplateRows: "auto auto" }}
      type="button"
      data-start-tool={name}
    >
      {/* Logo */}
      <span className="row-span-2 grid place-items-center w-[34px] h-[34px] rounded-[11px] bg-white/[0.95] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
        {children}
      </span>
      <strong className="min-w-0 overflow-wrap-anywhere text-[14px] leading-[1.05]">{name}</strong>
      <em className="not-italic min-w-0 mt-[3px] text-primary-three text-[11px] font-[750] empty:hidden" />
    </button>
  );
}

function GoogleAdsIcon() {
  return (
    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" focusable="false">
      <path className="fill-[#4285f4]" d="M9.6 4.4 3.3 15.4a3.3 3.3 0 0 0 5.7 3.3L15.3 7.8A3.3 3.3 0 0 0 9.6 4.4Z" />
      <path className="fill-[#34a853]" d="M14.3 4.4a3.3 3.3 0 0 1 4.5 1.2l3.9 6.8a3.3 3.3 0 1 1-5.7 3.3L13.1 8.9a3.3 3.3 0 0 1 1.2-4.5Z" />
      <circle className="fill-[#fbbc04]" cx="6.2" cy="17.2" r="3.2" />
    </svg>
  );
}

function MetaIcon() {
  return (
    <svg className="w-[22px] h-[22px] text-[#0866ff]" viewBox="0 0 24 24" focusable="false">
      <path fill="currentColor" d="M4 14.1C4.9 9.7 7 6.5 9.4 6.5c1.5 0 2.7 1 4.1 3.1 1.4-2.1 2.6-3.1 4.1-3.1 2.4 0 4.5 3.2 5.4 7.6.6 3-.2 4.9-2.1 4.9-1.5 0-2.8-1.1-5.1-4.2l-2.3-3.1-2.3 3.1C8.9 17.9 7.6 19 6.1 19c-1.9 0-2.7-1.9-2.1-4.9Z" />
    </svg>
  );
}

function SlackIcon() {
  return (
    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" focusable="false">
      <path className="fill-[#36c5f0]" d="M9.2 3a2 2 0 0 1 0 4h-2a2 2 0 1 1 0-4h2Z" />
      <path className="fill-[#2eb67d]" d="M21 9.2a2 2 0 0 1-4 0v-2a2 2 0 1 1 4 0v2Z" />
      <path className="fill-[#ecb22e]" d="M14.8 21a2 2 0 0 1 0-4h2a2 2 0 1 1 0 4h-2Z" />
      <path className="fill-[#e01e5a]" d="M3 14.8a2 2 0 0 1 4 0v2a2 2 0 1 1-4 0v-2Z" />
      <path className="fill-[#2eb67d]" d="M11 5a2 2 0 0 1 4 0v6h-4V5Z" />
      <path className="fill-[#ecb22e]" d="M19 11a2 2 0 0 1 0 4h-6v-4h6Z" />
      <path className="fill-[#e01e5a]" d="M13 19a2 2 0 0 1-4 0v-6h4v6Z" />
      <path className="fill-[#36c5f0]" d="M5 13a2 2 0 0 1 0-4h6v4H5Z" />
    </svg>
  );
}
