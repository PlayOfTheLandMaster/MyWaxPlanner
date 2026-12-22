/**
 * Whether the feedback link shows for someone who has not chosen. On for now;
 * the owner may turn it off as the app matures, and this one line does it.
 */
export const FEEDBACK_LINK_DEFAULT = true;

/** profiles.feedback_link: null is no choice of their own. */
export const feedbackLinkOn = (saved: unknown, fallback = FEEDBACK_LINK_DEFAULT): boolean => (typeof saved === "boolean" ? saved : fallback);

/**
 * What Your Preferences saves. The switch is sent with every Save, so a value
 * equal to the default is stored as no choice; otherwise anyone who once
 * changed their home venue would have "chosen" the default for good.
 */
export const storedFeedbackLink = (on: boolean, fallback = FEEDBACK_LINK_DEFAULT): boolean | null => (on === fallback ? null : on);
