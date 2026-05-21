import { notFound } from "next/navigation";
import { loadAudit } from "@/lib/storage";
import Header from "@/components/layout/Header";
import BrandScene from "@/components/layout/BrandScene";
import AuditWorkbench from "@/components/audit/AuditWorkbench";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AuditPage({ params }: Props) {
  const { id } = await params;
  const audit = await loadAudit(id);

  if (!audit) notFound();

  return (
    <div className="relative overflow-hidden min-h-screen px-[clamp(16px,3.5vw,52px)] pt-7 pb-[42px]">
      <BrandScene />
      <Header />
      <main className="relative z-[1]">
        <AuditWorkbench audit={audit} />
      </main>
    </div>
  );
}
