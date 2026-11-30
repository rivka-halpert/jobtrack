import type { FollowUpContext } from "@/lib/ai/prompts";
import type { FollowUpMessage } from "@/lib/ai/schemas";

/** Deterministic follow-up draft used when no AI provider is configured. */
export function templateFollowUp(c: FollowUpContext): FollowUpMessage {
  const short = c.channel !== "email";
  if (c.language === "he") {
    const greeting = c.recipientName ? `שלום ${c.recipientName},` : "שלום רב,";
    const when = c.appliedAt ? ` שהגשתי ב-${c.appliedAt.split("-").reverse().join(".")}` : "";
    const body = short
      ? `${greeting}\nרציתי להתעניין במועמדות שלי לתפקיד ${c.jobTitle} ב-${c.company}${when}. אני עדיין מאוד מעוניין/ת בתפקיד ואשמח לשמוע אם יש עדכון.\nתודה!\n${c.userName ?? "[שם]"}`
      : `${greeting}\n\nאני פונה בנוגע למועמדות שלי לתפקיד ${c.jobTitle} ב-${c.company}${when}.\nאני עדיין מאוד מעוניין/ת בתפקיד ומאמין/ה שהניסיון שלי יכול לתרום לצוות. אשמח לדעת אם יש עדכון לגבי התהליך או השלבים הבאים.\n\n${c.tone === "formal" ? "בברכה" : "תודה רבה ויום נעים"},\n${c.userName ?? "[שם]"}`;
    return { subject: short ? "" : `מעקב: מועמדות לתפקיד ${c.jobTitle}`, body };
  }
  const greeting = c.recipientName ? `${c.tone === "formal" ? "Dear" : "Hi"} ${c.recipientName},` : c.tone === "formal" ? "Dear Hiring Team," : "Hi there,";
  const when = c.appliedAt ? ` on ${c.appliedAt}` : "";
  const body = short
    ? `${greeting}\nI wanted to follow up on my application for the ${c.jobTitle} role at ${c.company}${when}. I'm still very interested and would love to hear about any update.\nThanks!\n${c.userName ?? "[Name]"}`
    : `${greeting}\n\nI'm writing to follow up on my application for the ${c.jobTitle} position at ${c.company}, submitted${when}.\nI remain very interested in the role and believe my experience would be a strong fit for the team. I would appreciate any update on the process or next steps.\n\n${c.tone === "formal" ? "Kind regards" : "Thanks so much"},\n${c.userName ?? "[Name]"}`;
  return { subject: short ? "" : `Following up: ${c.jobTitle} application`, body };
}
