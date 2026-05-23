import type { ReactNode } from "react";
import OfficeSidebar from "@/components/layout/OfficeSidebar";

export const metadata = { title: "Workspace — AdLume" };

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="office-shell">
      <OfficeSidebar />
      <main className="office-main">{children}</main>
    </div>
  );
}
