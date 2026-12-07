import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "New password · My Wax Planner" };

// Where a "Forgot password?" link lands (/auth/confirm signs the person in and
// sends them here), and Account's Change password. Signed in either way: the
// proxy sends anyone else to /login.
export default function PasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-5 px-4 py-6">
      <BackLink fallback="/account" fallbackLabel="Account" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <div>
        <h1 className="text-2xl font-bold">Set a new password</h1>
        <p className="mt-1 text-sm text-muted">Type it twice. You stay signed in on this device.</p>
      </div>
      <PasswordForm />
    </main>
  );
}
