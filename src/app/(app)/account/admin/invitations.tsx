import { createClient } from "@/lib/supabase/server";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CopyLink } from "../copy-link";
import { removeInvite } from "../invite-actions";
import { InviteForm } from "../invite-form";

/**
 * Admins only: who may create an account. Sign-up is by invitation, enforced
 * by the database, so an address has to be on this list before its owner can
 * sign up. Nothing shows for anyone else: the list is not theirs to read.
 */
export async function Invitations() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("signup_invites").select("email, note, created_at, used_at").order("created_at", { ascending: false });
  // A failed read would show an empty list and an open "Invite someone", as if nobody had been invited.
  if (error) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-4" aria-labelledby="invites">
        <h2 id="invites" className="font-display text-lg font-semibold">
          Invitations
        </h2>
        <p role="alert" className="text-sm text-danger">
          The invitation list could not be loaded. Reload the page to try again.
        </p>
      </section>
    );
  }
  const invites = (data ?? []) as { email: string; note: string | null; created_at: string; used_at: string | null }[];
  const waiting = invites.filter((i) => !i.used_at).length;
  return (
    <details className="group rounded-2xl border border-line bg-surface" aria-labelledby="invites">
      <summary className="flex min-h-16 cursor-pointer items-center px-4 py-2 active:bg-tile">
        <span className="flex min-w-0 flex-1 flex-col">
          <span id="invites" className="font-display text-lg font-semibold">
            Invitations
          </span>
          <span className="truncate text-sm text-muted">
            {invites.length} {invites.length === 1 ? "address" : "addresses"}
            {waiting > 0 ? `, ${waiting} not joined yet` : ""}
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-2 px-4 pb-4">
      <p className="text-sm text-muted">
        Only these email addresses can create an account. <strong className="text-ink">No email is sent.</strong> Add someone, then
        send them this link yourself; they tap Create an account and use the address you added. Existing accounts are not affected.
      </p>
      <CopyLink />
      {invites.length > 0 && (
        <ul className="my-3 flex flex-col divide-y divide-line">
          {invites.map((i) => (
            <li key={i.email} className="flex min-h-11 items-center justify-between gap-3 py-1">
              <span className="min-w-0">
                <span className="block truncate font-medium">{i.email}</span>
                <span className="block truncate text-sm text-muted">
                  {[i.used_at ? "Joined" : "Not joined yet", i.note].filter(Boolean).join(" · ")}
                </span>
              </span>
              {!i.used_at && <ConfirmDelete action={removeInvite.bind(null, i.email)} label={i.email} />}
            </li>
          ))}
        </ul>
      )}
      <details open={invites.length === 0}>
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">Invite someone</summary>
        <div className="pt-2">
          <InviteForm />
        </div>
      </details>
      </div>
    </details>
  );
}
