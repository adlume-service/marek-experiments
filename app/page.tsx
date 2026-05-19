import BrandScene from "@/components/layout/BrandScene";
import Header from "@/components/layout/Header";
import UrlForm from "@/components/home/UrlForm";
import IntegrationPanel from "@/components/home/IntegrationPanel";

export default function HomePage() {
  return (
    <div className="app-shell">
      <BrandScene />
      <Header />
      <main>
        <div className="operator-home single-home">
          <section className="single-command" aria-label="Run website audit">
            <h1>
              From first click to campaign in minutes.{" "}
              <span style={{ color: "var(--chartreuse)" }}>Try for free.</span>
            </h1>
            <UrlForm />
            <IntegrationPanel />
          </section>
        </div>
      </main>
    </div>
  );
}
