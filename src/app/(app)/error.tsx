"use client";

import { ErrorScreen } from "@/components/error-screen";

// Inside the signed-in screens, so the tab bar stays and every tab still works.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
