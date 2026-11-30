import { describe, expect, it } from "vitest";
import { smtpFromAddress } from "./index";
import { reminderDigestEmail } from "./templates";
import he from "@/lib/i18n/dictionaries/he";

describe("smtpFromAddress", () => {
  it("replaces the Resend test sender with the SMTP account (Gmail sends only as itself)", () => {
    expect(smtpFromAddress("JobTrack <onboarding@resend.dev>", "jobtrack.app@gmail.com")).toBe("JobTrack <jobtrack.app@gmail.com>");
  });
  it("keeps an explicitly configured sender", () => {
    expect(smtpFromAddress("JobTrack <hello@jobtrack.co.il>", "x@gmail.com")).toBe("JobTrack <hello@jobtrack.co.il>");
  });
});

describe("reminderDigestEmail", () => {
  it("builds an RTL digest with absolute links and escaped titles", () => {
    const m = reminderDigestEmail([{ title: "מעקב <script>", link: "/jobs/1" }], "https://app.example", "he", he);
    expect(m.html).toContain('dir="rtl"');
    expect(m.html).toContain("https://app.example/jobs/1");
    expect(m.html).not.toContain("<script>");
    expect(m.text).toContain("https://app.example/jobs/1");
  });
});
