"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

const NAV_ITEMS = [
  { label: "Workspace",    href: "/workspace" },
  { label: "Integrations", href: "/workspace/integrations" },
  { label: "Context",      href: "/workspace/context" },
  { label: "History",      href: "/workspace/history" },
];

export default function OfficeSidebar() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/workspace") return pathname === "/workspace";
    return pathname.startsWith(href);
  }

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
            className={isActive(item.href) ? "active" : ""}
          >
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
