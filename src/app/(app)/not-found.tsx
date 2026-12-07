import { NotFoundScreen } from "@/components/not-found-screen";

// notFound() in a signed-in screen: shown with the tab bar, so every tab still works.
export default function AppNotFound() {
  return <NotFoundScreen />;
}
