import BrandScene from "@/components/layout/BrandScene";
import Header from "@/components/layout/Header";
import UrlForm from "@/components/home/UrlForm";
import IntegrationPanel from "@/components/home/IntegrationPanel";

export default function HomePage() {
  return (
    <div className="relative overflow-hidden min-h-screen px-[clamp(16px,3.5vw,52px)] pt-7 pb-[42px]">
      <BrandScene />
      <Header />
      <main>
        <div className="relative z-[1] grid place-items-center w-[min(100%,1010px)] min-h-[calc(100vh-150px)] pt-[38px] pb-[82px] mx-auto max-[620px]:items-start max-[620px]:pt-[58px]">
          <section className="w-[min(100%,720px)]" aria-label="Run website audit">
            <h1 className="max-w-[670px] font-figtree text-[clamp(34px,4.4vw,56px)] font-[360] leading-[1.08] m-0 text-primary-two max-[620px]:text-[36px]">
              From first click to campaign in minutes.{" "}
              <span className="hero-gradient-text">Try for free.</span>
            </h1>
            <UrlForm />
            <IntegrationPanel />
          </section>
        </div>
      </main>
    </div>
  );
}
