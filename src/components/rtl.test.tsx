import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { I18nProvider, useI18n } from "@/lib/i18n/client";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Field } from "@/components/forms/field";
import { Ltr } from "@/components/ltr";
import { EmptyState } from "@/components/empty-state";

function DirProbe() {
  const { dir, locale } = useI18n();
  return <div data-testid="probe" dir={dir} lang={locale} />;
}

const wrap = (locale: "he" | "en", ui: ReactNode) => render(<I18nProvider locale={locale}>{ui}</I18nProvider>);

describe("RTL / LTR rendering", () => {
  it("Hebrew provider exposes rtl and Hebrew labels", () => {
    wrap("he", <><DirProbe /><StatusBadge status="phone_interview" /></>);
    expect(screen.getByTestId("probe")).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("ראיון טלפוני")).toBeInTheDocument();
  });

  it("English provider exposes ltr and English labels", () => {
    wrap("en", <><DirProbe /><StatusBadge status="phone_interview" /></>);
    expect(screen.getByTestId("probe")).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("Phone interview")).toBeInTheDocument();
  });

  it("isolates LTR content (emails/phones) inside Hebrew text", () => {
    wrap("he", <p>טלפון: <Ltr>+972-50-1234567</Ltr>.</p>);
    const bdi = screen.getByText("+972-50-1234567");
    expect(bdi.tagName).toBe("BDI");
    expect(bdi).toHaveAttribute("dir", "ltr");
  });

  it("form fields are labelled and show translated errors in the active language", () => {
    const errors = { name: ["tooLong:200"] };
    const { unmount } = wrap("he", <Field label="שם" name="name" errors={errors} required>{(p) => <input {...p} />}</Field>);
    const input = screen.getByLabelText(/שם/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("ארוך מדי (מקסימום 200 תווים)");
    unmount();
    wrap("en", <Field label="Name" name="name" errors={errors}>{(p) => <input {...p} />}</Field>);
    expect(screen.getByRole("alert")).toHaveTextContent("Too long (max 200 characters)");
  });

  it("components use logical (direction-agnostic) spacing classes", () => {
    const { container } = wrap("he", <EmptyState title="x" description="y" />);
    expect(container.innerHTML).not.toMatch(/\b(ml|mr|pl|pr)-\d|\b(left|right)-\d|text-(left|right)\b/);
  });
});
