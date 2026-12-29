import Link from "next/link";
import { headers } from "next/headers";
import QRCode from "qrcode";
import type { SupabaseClient } from "@supabase/supabase-js";
import { feedbackUrl, linkState, originFrom } from "@/lib/feedback/links";
import { RATING_WORDS } from "@/lib/history/vocab";
import { requestFeedback } from "@/app/(app)/session/feedback-actions";
import { loadSay } from "@/lib/shop/load";
import { FeedbackShare, RequestButton } from "./feedback-share";

type Request = { token: string; created_at: string; expires_at: string; used_at: string | null };
type Response = { glide: number; grip: number | null; comment: string | null; created_at: string };

/**
 * Skier feedback on one wax job (Part 3 of the owner's spec): Request
 * feedback makes a link for the job's skier, handed over by Share, Copy link
 * or a QR code, and their answer shows here once sent. Only for a skier with
 * the consent tick on (the owner's call); otherwise it says where to tick it.
 */
export async function FeedbackCard({
  supabase,
  sessionId,
  skierId,
  timeZone,
}: {
  supabase: SupabaseClient;
  sessionId: string;
  skierId: string;
  timeZone: string;
}) {
  const say = await loadSay();
  const [skier, requests, responses] = await Promise.all([
    supabase.from("skiers").select("name, first_name, feedback_consent").eq("id", skierId).maybeSingle(),
    supabase
      .from("feedback_requests")
      .select("token, created_at, expires_at, used_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false }),
    supabase.from("feedback_responses").select("glide, grip, comment, created_at").eq("session_id", sessionId).order("created_at"),
  ]);
  // A side part of the page: say what could not be loaded rather than take the page down.
  if (skier.error || requests.error || responses.error || !skier.data) {
    return (
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold">{say("Skier feedback")}</h2>
        <p className="text-sm text-muted">Could not load the feedback for this wax job.</p>
      </section>
    );
  }
  const name = skier.data.name as string;
  const first = ((skier.data.first_name as string | null)?.trim() || name.split(" ")[0]) as string;
  const answers = (responses.data ?? []) as Response[];
  const latest = ((requests.data ?? []) as Request[])[0] ?? null;
  const now = new Date();
  const state = latest ? linkState(latest, now) : null;
  const date = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(new Date(iso));
  const request = requestFeedback.bind(null, sessionId);

  let open: { url: string; qr: string } | null = null;
  if (latest && state === "open") {
    const url = feedbackUrl(originFrom(await headers()), latest.token);
    const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
    open = { url, qr: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
  }

  return (
    <section aria-labelledby="feedback-h" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <h2 id="feedback-h" className="font-semibold">
        Skier feedback
      </h2>

      {answers.map((a) => (
        <div key={a.created_at} className="rounded-lg bg-tile p-3 text-sm">
          <p>
            <strong>{first}&apos;s answer</strong> · {date(a.created_at)}
          </p>
          <p>
            Glide {a.glide} {RATING_WORDS[a.glide]}
            {a.grip !== null && ` · Grip ${a.grip} ${RATING_WORDS[a.grip]}`}
          </p>
          {a.comment && <p className="whitespace-pre-line">“{a.comment}”</p>}
        </div>
      ))}

      {!skier.data.feedback_consent ? (
        <p className="text-sm text-muted">
          To ask {first}, first tick “May be asked for feedback” under Contact and feedback on{" "}
          <Link href={`/account/skiers/${skierId}`} className="text-link underline">
            {name}&apos;s page
          </Link>
          .
        </p>
      ) : open ? (
        <>
          <p className="text-sm">
            Send this link to {first}. It works once, until {date(latest?.expires_at ?? "")}.
          </p>
          <FeedbackShare url={open.url} firstName={first} qr={open.qr} />
          <RequestButton request={request} label="Make a new link" />
          <p className="text-xs text-muted">A new link stops this one working.</p>
        </>
      ) : (
        <>
          {state === "expired" && <p className="text-sm text-muted">The last link expired without an answer.</p>}
          {answers.length === 0 && state !== "expired" && (
            <p className="text-sm text-muted">
              Ask {first} how the skis went: a link they open on their phone, no sign-in. If you have not rated this job, their answer
              becomes its rating.
            </p>
          )}
          <RequestButton request={request} label={answers.length ? "Ask again" : "Request feedback"} />
        </>
      )}
    </section>
  );
}
