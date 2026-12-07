"use client";

import { ErrorScreen } from "@/components/error-screen";

// Everything outside the signed-in screens (sign-in, and a failure in the
// signed-in layout itself, which its own error.tsx does not cover).
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
