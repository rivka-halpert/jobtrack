export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type FileKind = "pdf" | "docx" | "png" | "jpeg" | "txt";

export const MIME_BY_KIND: Record<FileKind, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpeg: "image/jpeg",
  txt: "text/plain",
};

export const EXT_BY_KIND: Record<FileKind, string> = { pdf: "pdf", docx: "docx", png: "png", jpeg: "jpg", txt: "txt" };

function startsWith(bytes: Uint8Array, sig: number[], offset = 0) {
  return sig.every((b, i) => bytes[offset + i] === b);
}

function containsAscii(bytes: Uint8Array, text: string, limit = bytes.length) {
  const needle = Array.from(text, (c) => c.charCodeAt(0));
  const end = Math.min(limit, bytes.length) - needle.length;
  outer: for (let i = 0; i <= end; i++) {
    for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/** Detect the real file type from its content (never trust the extension or browser MIME). */
export function detectKind(bytes: Uint8Array): FileKind | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  // DOCX = ZIP container with a "word/" part and [Content_Types].xml
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) && containsAscii(bytes, "word/") && containsAscii(bytes, "[Content_Types].xml")) {
    return "docx";
  }
  return null;
}

/** Plain UTF-8 text without NUL bytes (used only where text uploads are allowed). */
function looksLikeText(bytes: Uint8Array): boolean {
  const sample = bytes.subarray(0, 4096);
  if (sample.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(sample.length === bytes.length ? sample : bytes.subarray(0, 4096 - 4));
    return true;
  } catch {
    return false;
  }
}

export type UploadValidation =
  | { ok: true; kind: FileKind; mime: string; bytes: Uint8Array; safeName: string }
  | { ok: false; error: "fileEmpty" | "fileTooLarge" | "fileType" };

export function sanitizeFileName(name: string, fallbackExt: string): string {
  const base = name
    .normalize("NFC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
  return base || `file.${fallbackExt}`;
}

export async function validateUpload(
  file: File | null | undefined,
  allowed: readonly FileKind[],
  maxBytes = MAX_UPLOAD_BYTES,
): Promise<UploadValidation> {
  if (!file || file.size === 0) return { ok: false, error: "fileEmpty" };
  if (file.size > maxBytes) return { ok: false, error: "fileTooLarge" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  let kind = detectKind(bytes);
  if (!kind && allowed.includes("txt") && looksLikeText(bytes)) kind = "txt";
  if (!kind || !allowed.includes(kind)) return { ok: false, error: "fileType" };
  return { ok: true, kind, mime: MIME_BY_KIND[kind], bytes, safeName: sanitizeFileName(file.name, EXT_BY_KIND[kind]) };
}
