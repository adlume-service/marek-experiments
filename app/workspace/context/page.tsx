import ContextDocument from "@/components/workspace/ContextDocument";

export default function ContextPage() {
  return (
    <div className="office-page">
      <header className="office-page-head compact">
        <h2>Context</h2>
        <p>What Lumy knows about this business — confirm or fill gaps before deeper automation.</p>
      </header>

      <article className="context-document">
        <ContextDocument />
      </article>
    </div>
  );
}
