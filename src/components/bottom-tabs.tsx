"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

// The tabs (five from the spec, and Team: the UX plan's layout 3)'s Screens and navigation section. Phone first:
// waxing happens on a bench with one free hand, so every main screen is one
// tap away and every tab is a full 44px target. From lg (1024 px, a laptop or an
// iPad held sideways) the same links are a menu down the left side, with the
// app's name over them and Account under them: a phone bar stretched across a
// desktop screen read as a phone app left on a big screen (UX audit H3).

type Tab = { href: string; label: string; icon: React.ReactNode; match: (path: string) => boolean; wideOnly?: boolean; team?: boolean };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const TABS: Tab[] = [
  {
    href: "/",
    label: "Today",
    // The planner and its step 2 open from Today, so they light Today.
    match: (p) => p === "/" || p.startsWith("/plan/"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  },
  {
    href: "/plan",
    // "Sessions": the sessions under way, opened to wax, ski and rate. Every
    // wax session starts on Today, not here (the owner's call). Not "Wax",
    // which would sit beside "Wax box" and invite mix-ups.
    label: "Sessions",
    match: (p) => p === "/plan" || p.startsWith("/session"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
      </svg>
    ),
  },
  {
    href: "/history",
    label: "History",
    match: (p) => p.startsWith("/history"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    href: "/wax-box",
    label: "Wax box",
    match: (p) => p.startsWith("/wax-box"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <path d="M3 8l9-4 9 4v9l-9 4-9-4z" />
        <path d="M3 8l9 4 9-4M12 12v9" />
      </svg>
    ),
  },
  {
    // Trips, races and organizations (the owner's answer 4 B, a sixth tab):
    // they were under Sessions and Account → Settings.
    href: "/team",
    label: "Team",
    // Hidden for someone who answered "My own skis" on the welcome screen.
    team: true,
    match: (p) => p.startsWith("/team") || p.startsWith("/trips") || p.startsWith("/account/organizations"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0113 0" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M17 14.5a5 5 0 014.5 5.5" />
      </svg>
    ),
  },
  {
    href: "/learn",
    label: "Learn",
    match: (p) => p.startsWith("/learn"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" />
        <path d="M4 21V5M8 7h7" />
      </svg>
    ),
  },
  {
    // Side menu only: on a phone Account is the round icon at the top of Today.
    href: "/account",
    label: "Account",
    wideOnly: true,
    match: (p) => (p.startsWith("/account") && !p.startsWith("/account/organizations")) || p.startsWith("/venues") || p.startsWith("/settings"),
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" {...stroke}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0116 0" />
      </svg>
    ),
  },
];

/** `customers` is where a shop's Customers tab goes; it takes Team's place (the owner's call). */
export function BottomTabs({ team = true, customers }: { team?: boolean; customers?: string }) {
  return <TabBar pathname={usePathname()} team={team} customers={customers} />;
}

/** The bar with no tab marked, drawn while the current path is not yet known. */
export function BottomTabsFallback() {
  return <TabBar pathname={null} />;
}

// While a text box has the keyboard up, the bar is put away. On iPad the
// keyboard shifts the screen, and a bar fixed to the bottom was left floating
// partway up the page once it closed (the owner's screenshot, over a form).
const TYPED = new Set(["text", "search", "email", "password", "number", "tel", "url", "datetime-local", "date", "time"]);
function typingNow(): boolean {
  const el = document.activeElement;
  if (el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && TYPED.has(el.type);
}
function subscribeTyping(onChange: () => void) {
  const out = () => {
    onChange();
    // When the keyboard closes, nudge the page so the browser puts fixed things back.
    setTimeout(() => window.scrollTo(window.scrollX, window.scrollY), 60);
  };
  document.addEventListener("focusin", onChange);
  document.addEventListener("focusout", out);
  return () => {
    document.removeEventListener("focusin", onChange);
    document.removeEventListener("focusout", out);
  };
}

const forShop = (t: Tab, href: string): Tab => {
  if (t.team) return { ...t, href, label: "Customers", match: (p) => t.match(p) || p.startsWith("/account/skiers") };
  return t.href === "/account" ? { ...t, match: (p) => t.match(p) && !p.startsWith("/account/skiers") } : t;
};

/** A shop's Customers comes right after Today (the owner, 30 December 2026); everyone else's order never changes. */
const shopOrder = (tabs: Tab[], href: string) => {
  const [today, ...rest] = tabs.map((t) => forShop(t, href));
  return [today, ...rest.filter((t) => t.team), ...rest.filter((t) => !t.team)];
};

function TabBar({ pathname, team = true, customers }: { pathname: string | null; team?: boolean; customers?: string }) {
  const shown = team ? TABS : TABS.filter((t) => !t.team);
  const tabs = customers ? shopOrder(shown, customers) : shown;
  const typing = useSyncExternalStore(subscribeTyping, typingNow, () => false);
  return (
    <nav
      aria-label="Main"
      // Hidden by moving it off the bottom edge, not removed, so nothing on the page jumps.
      // The side menu (lg) has no keyboard to make room for, so it never moves.
      className={`fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] transition-transform print:hidden lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:w-56 lg:translate-y-0 lg:border-t-0 lg:border-r lg:pb-0 ${
        typing ? "translate-y-full" : ""
      }`}
    >
      <p className="hidden px-5 pt-6 pb-4 font-display text-xl font-bold lg:block">My Wax Planner</p>
      <ul className={`mx-auto grid max-w-xl ${team ? "grid-cols-6" : "grid-cols-5"} lg:mx-0 lg:max-w-none lg:grid-cols-1 lg:gap-1 lg:px-3`}>
        {tabs.map((tab) => {
          const active = pathname !== null && tab.match(pathname);
          return (
            <li key={tab.label} className={tab.wideOnly ? "hidden lg:block" : undefined}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs active:bg-tile lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-lg lg:px-3 lg:text-base ${
                  active ? "font-semibold text-accent lg:bg-tile" : "text-muted lg:text-ink"
                }`}
              >
                {tab.icon}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
