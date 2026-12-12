import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ReadWax } from "./match";
import { READ_SCHEMA, readAnswer, scanPrompt, type ScanGroup } from "./read";

/** A failure worded for the skier; the screen shows `message` as it is. */
export class ScanError extends Error {}

export type PhotoType = "image/jpeg" | "image/png" | "image/webp";

/**
 * Sends one photo to Claude and returns what it read off the labels. It only
 * reads: which wax each one is, is decided by match.ts against the shared list.
 * The photo is not kept anywhere by the app.
 */
export async function readPhoto(base64: string, mediaType: PhotoType, group: ScanGroup, brands: string[]): Promise<ReadWax[]> {
  const client = new Anthropic();
  let response;
  try {
    response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // A refused request is retried on another model, server side.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: READ_SCHEMA } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            { type: "text", text: scanPrompt(group, brands) },
          ],
        },
      ],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new ScanError("The AI key in Vercel was refused. Check ANTHROPIC_API_KEY.");
    if (e instanceof Anthropic.RateLimitError) throw new ScanError("The AI service is busy. Try again in a minute.");
    if (e instanceof Anthropic.BadRequestError) throw new ScanError(`The AI service could not take this photo: ${e.message}`);
    if (e instanceof Anthropic.APIError) throw new ScanError(`The AI service had a problem (${e.status ?? "no answer"}). Try again.`);
    throw new ScanError("Could not reach the AI service. Check the connection and try again.");
  }
  if (response.stop_reason === "refusal") throw new ScanError("The AI service declined to read this photo.");
  if (response.stop_reason === "max_tokens") throw new ScanError("The answer was cut short. Try a photo with fewer waxes.");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new ScanError("The AI service sent no answer. Try again.");
  try {
    return readAnswer(JSON.parse(textBlock.text));
  } catch {
    throw new ScanError("The AI service's answer could not be read. Try again.");
  }
}
