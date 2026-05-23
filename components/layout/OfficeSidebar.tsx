"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

const NAV_ITEMS = [
  { label: "Dashboard",    href: "/workspace" },
  { label: "Integrations", href: "/workspace/integrations" },
  { label: "History",      href: "/workspace/history" },
  { label: "Account",      href: "/workspace/account" },
  { label: "Settings",     href: "/workspace/settings" },
];

export default function OfficeSidebar() {
  const pathname = usePathname();

  return (
    <aside className="office-sidebar" aria-label="Workspace navigation">
      <div className="office-logo">
        <Image src="/assets/adlume-sygnet.svg" alt="" width={25} height={25} />
        <strong>AdLume</strong>
      </div>

      <nav className="office-nav">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={pathname === item.href || (item.href !== "/workspace" && pathname.startsWith(item.href)) ? "active" : ""}
          >
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="office-sidebar-bottom">
        <Link href="/">
          <span>Back to Audit</span>
        </Link>
      </div>
    </aside>
  );
}
