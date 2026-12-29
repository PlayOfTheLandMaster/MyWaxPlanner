import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/current-user";
import { BottomTabs, BottomTabsFallback } from "@/components/bottom-tabs";
import { PageFeedback } from "@/components/feedback/page-feedback";
import { loadFeedbackLink } from "@/lib/app-feedback/load";
import { ReadOnlyBar } from "@/components/plan-notice";
import { loadMyPlan } from "@/lib/plans/load";
import { UpdateBar } from "@/components/update-bar";
import { loadWaxesFor } from "@/lib/profile/waxes-for-load";
import { showsTeam } from "@/lib/profile/waxes-for";
import { customersHref, loadShop } from "@/lib/shop/load";
import { ShopWords } from "@/components/shop/say";

// Every screen in this group needs a signed-in user. This is the page-level
// check; Row Level Security is what actually keeps one skier's data from
// another, so a page that slipped past this would still show nothing.

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Bottom padding = the tab bar's height plus the phone's home-bar
          inset, or the last row of every list sits under the bar. From lg the
          bar is a side menu 14rem wide, so the room is on the left instead. */}
      <div className="flex flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-56">
        {/* Reading the session is request-time work, so it sits behind a
            boundary (a Cache Components rule; reading cookies outside one
            fails the build). */}
        <Suspense fallback={<p className="p-4 text-muted">Loading…</p>}>
          <RequireUser>{children}</RequireUser>
        </Suspense>
        {/* Last on every screen, and nothing waits for it. */}
        <Suspense fallback={null}>
          <Feedback />
        </Suspense>
      </div>
      <Suspense fallback={<BottomTabsFallback />}>
        <Tabs />
      </Suspense>
      <UpdateBar />
    </>
  );
}

/** "Feedback on this page", unless turned off in Your Preferences. */
async function Feedback() {
  const [on, shop] = await Promise.all([loadFeedbackLink(), loadShop()]);
  return on ? (
    <ShopWords shop={shop !== null}>
      <PageFeedback />
    </ShopWords>
  ) : null;
}

/** The tab bar, without Team for someone who waxes only their own skis; a shop has Customers in its place. */
async function Tabs() {
  const [waxesFor, shop] = await Promise.all([loadWaxesFor(), loadShop()]);
  return <BottomTabs team={shop !== null || showsTeam(waxesFor)} customers={shop ? customersHref(shop) : undefined} />;
}

async function RequireUser({ children }: { children: React.ReactNode }) {
  // Read with the user, so the bar arrives with the page and pushes nothing down.
  const [user, , shop] = await Promise.all([currentUser(), loadMyPlan(), loadShop()]);
  if (!user) redirect("/login");
  return (
    <ShopWords shop={shop !== null}>
      <ReadOnlyBar />
      {children}
    </ShopWords>
  );
}
