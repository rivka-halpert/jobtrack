import { describe, expect, it } from "vitest";
import { detectKind, sanitizeFileName, validateUpload } from "./validate";

const pdf = new TextEncoder().encode("%PDF-1.7\n%âãÏÓ\n1 0 obj");
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const docx = new TextEncoder().encode("PK\u0003\u0004....[Content_Types].xml....word/document.xml");
const zip = new TextEncoder().encode("PK\u0003\u0004....something.txt");
const exe = new TextEncoder().encode("MZ\u0090\u0000 this program cannot be run");

const file = (bytes: Uint8Array, name: string, type = "application/pdf") => new File([bytes as unknown as BlobPart], name, { type });

describe("detectKind", () => {
  it("detects by magic bytes", () => {
    expect(detectKind(pdf)).toBe("pdf");
    expect(detectKind(png)).toBe("png");
    expect(detectKind(jpeg)).toBe("jpeg");
    expect(detectKind(docx)).toBe("docx");
  });
  it("rejects generic zip and executables", () => {
    expect(detectKind(zip)).toBeNull();
    expect(detectKind(exe)).toBeNull();
  });
});

describe("validateUpload", () => {
  it("accepts allowed types regardless of the claimed MIME", async () => {
    const res = await validateUpload(file(pdf, "cv.pdf", "image/png"), ["pdf", "docx"]);
    expect(res).toMatchObject({ ok: true, kind: "pdf", mime: "application/pdf" });
  });

  it("rejects an executable renamed to .pdf", async () => {
    expect(await validateUpload(file(exe, "cv.pdf"), ["pdf"])).toEqual({ ok: false, error: "fileType" });
  });

  it("rejects disallowed kinds, empty and oversized files", async () => {
    expect(await validateUpload(file(png, "a.png"), ["pdf", "docx"])).toEqual({ ok: false, error: "fileType" });
    expect(await validateUpload(file(new Uint8Array(), "a.pdf"), ["pdf"])).toEqual({ ok: false, error: "fileEmpty" });
    expect(await validateUpload(file(pdf, "a.pdf"), ["pdf"], 5)).toEqual({ ok: false, error: "fileTooLarge" });
    expect(await validateUpload(null, ["pdf"])).toEqual({ ok: false, error: "fileEmpty" });
  });

  it("accepts plain text only when allowed", async () => {
    const txt = new TextEncoder().encode("משרת פיתוח Full-Stack");
    expect((await validateUpload(file(txt, "a.txt", "text/plain"), ["pdf"])).ok).toBe(false);
    expect(await validateUpload(file(txt, "a.txt", "text/plain"), ["txt"])).toMatchObject({ ok: true, kind: "txt" });
  });
});

describe("sanitizeFileName", () => {
  it("removes path separators and control characters but keeps Hebrew", () => {
    expect(sanitizeFileName("../../etc/passwd", "pdf")).toBe(".._.._etc_passwd");
    expect(sanitizeFileName("קורות חיים\u0000.pdf", "pdf")).toBe("קורות חיים_.pdf");
    expect(sanitizeFileName("   ", "pdf")).toBe("file.pdf");
  });
});
