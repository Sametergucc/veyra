"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, BriefcaseBusiness, ChartCandlestick,
  Compass, LayoutDashboard, MessageCircle, MoreHorizontal, Radio, Search,
  Settings, Users, Wallet,
} from "lucide-react";
import { ExperienceSwitch } from "./demo-experience";
import { VeyraLogo } from "@/components/veyra-logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePreferences } from "@/lib/preferences";

const routes = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/discover", "Keşfet", Compass],
  ["/markets", "Piyasalar", ChartCandlestick],
  ["/social", "Sosyal", Users],
  ["/portfolio", "Portföy", BriefcaseBusiness],
] as const;
const tools = [
  ["/assistant", "Asistan", MessageCircle],
  ["/settings", "Ayarlar", Settings],
] as const;
const mobileTools = [...tools, ["/social", "Sosyal", Users]] as const;

export const modeLabels = {
  devnet: "Solana devnet",
  paper: "Demo · Sanal USDC",
  "mainnet-read-only": "Mainnet read-only",
};

export function Navigation({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { mode } = usePreferences();
  const [search, setSearch] = useState(false);
  const [mobileMore, setMobileMore] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
      if (e.key === "Escape") setSearch(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  if (path === "/") return <>{children}</>;
  const allRoutes = [...routes, ...tools];
  const results = allRoutes.filter(([, title]) =>
    title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="app-frame">
      <aside className="app-sidebar">
        <Link href="/" className="brand" aria-label="Veyra anasayfa">
          <VeyraLogo />
        </Link>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="nav-section-label">Workspace</span>
          {routes.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" /><span>{label}</span>
            </Link>
          ))}
          <span className="nav-section-label nav-tools-label">Tools</span>
          {tools.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-network-dot" aria-hidden="true" />
          <span><strong>{modeLabels[mode]}</strong><small>{mode === "devnet" ? "Devnet üzerinde imza" : mode === "paper" ? "Sanal işlem" : "Salt okunur"}</small></span>
          <Activity size={15} aria-hidden="true" />
        </div>
      </aside>
      <div className="app-workspace">
        <header className="app-topbar">
          <div className="topbar-network"><Radio size={14} aria-hidden="true" /><span>{modeLabels[mode]}</span></div>
          <div className="topbar-actions">
            <button className="global-search" onClick={() => setSearch(true)} aria-label="Search pages">
              <Search size={15} /><span>Ara</span><kbd>Ctrl / ⌘ K</kbd>
            </button>
            <Link className="topbar-wallet" href="/settings"><Wallet size={15} /><span>Cüzdan</span><ArrowUpRight size={13} /></Link>
            <ExperienceSwitch />
          </div>
        </header>
        <main key={mode} className="shell" data-view={path.slice(1)}>{children}</main>
      </div>
      <nav className="mobile-navigation" aria-label="Mobile navigation">
        {routes.slice(0, 3).map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
            <Icon size={19} aria-hidden="true" /><span>{label}</span>
          </Link>
        ))}
        <Link href="/portfolio" aria-current={path === "/portfolio" ? "page" : undefined}>
          <BriefcaseBusiness size={19} aria-hidden="true" /><span>Portföy</span>
        </Link>
        <button className="mobile-more-trigger" aria-expanded={mobileMore} onClick={() => setMobileMore((value) => !value)}>
          <MoreHorizontal size={19} aria-hidden="true" /><span>Diğer</span>
        </button>
      </nav>
      {mobileMore && <nav className="mobile-more-menu" aria-label="More navigation">
        {mobileTools.map(([href, label, Icon]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setMobileMore(false)}><Icon size={17} />{label}</Link>)}
      </nav>}
      {search && (
        <div id="command-search" onMouseDown={(e) => { if (e.target === e.currentTarget) setSearch(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Global search">
            <label>Find a page<input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type a destination" /></label>
            {results.map(([href, title, Icon]) => <Link key={href} href={href} onClick={() => setSearch(false)}><Icon size={16} />{title}</Link>)}
            <small>Esc to close · Search pages</small>
          </div>
        </div>
      )}
    </div>
  );
}



