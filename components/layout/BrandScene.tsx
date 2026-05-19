"use client";

export default function BrandScene() {
  return (
    <div className="brand-scene" aria-hidden="true">
      <video className="brand-scene-video" autoPlay muted loop playsInline preload="metadata">
        <source src="/assets/adlume-bg-flow.mp4" type="video/mp4" />
        <source src="/assets/adlume-bg.webm" type="video/webm" />
      </video>
    </div>
  );
}
