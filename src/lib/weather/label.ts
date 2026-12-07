/**
 * What to call the weather saved with a session (the owner's call, 7 December
 * 2026). For a moment already past, Open-Meteo's figures are its own record of
 * that hour, not a forecast made beforehand: "Forecast at time of session" on
 * a wax job recorded from last week read wrong. So a past session's card says
 * "Weather at time of session", and only one still to come says "Forecast".
 */
export function weatherHeading(sessionAt: string | Date, now: Date): string {
  const t = new Date(sessionAt).getTime();
  return Number.isFinite(t) && t <= now.getTime() ? "Weather at time of session" : "Forecast for the session";
}
