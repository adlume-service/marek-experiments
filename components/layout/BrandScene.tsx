"use client";

export default function BrandScene() {
  return (
    <div
      className="brand-scene fixed inset-0 z-0 overflow-hidden pointer-events-none bg-surface"
      aria-hidden="true"
    >
      <video
        className="absolute inset-0 w-full h-full min-h-screen object-cover object-center opacity-90 [filter:saturate(1.18)_contrast(1.08)] motion-reduce:hidden"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src="/assets/adlume-bg-flow.mp4" type="video/mp4" />
        <source src="/assets/adlume-bg.webm" type="video/webm" />
      </video>
    </div>
  );
}
