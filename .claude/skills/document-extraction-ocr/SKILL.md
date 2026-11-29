---
name: document-extraction-ocr
description: Text extraction from job ads in JobTrack — URL fetching (with SSRF protection and JSON-LD JobPosting parsing), PDF (unpdf), DOCX (mammoth) and image OCR (vision model). Use when working on the "add job from URL / file / image" flows.
---
# OCR and Document Extraction

## Purpose
Turn a job advertisement in any supported form into editable structured fields, failing gracefully.

## When to use
`src/lib/extract/*`, the new-job import flows.

## Required workflow
1. Validate the input: URL scheme http/https; file type by magic bytes; size ≤ 10 MB.
2. URL: `fetchPublicPage()` — DNS-resolve and reject private/loopback/link-local IPs, max 5 redirects (re-check each), 10 s timeout, 3 MB cap. Detect login walls / bot challenges (status 401/403/429/999, captcha markers) and return a typed reason.
3. Prefer structured data: JSON-LD `JobPosting`, then OpenGraph/meta, then readable body text (cheerio, scripts/nav stripped).
4. PDF → `unpdf` `extractText`; DOCX → `mammoth.extractRawText`; image → vision model OCR through the AI provider (PDF with no text layer → also vision).
5. Pass text to `extractJobFields()` (AI) when configured; otherwise pre-fill what structured data gave and let the user complete it.
6. Always land on the editable confirmation form.

## Best practices
- Return `{ ok: false, reason }` with reasons `blocked | auth_required | not_found | timeout | too_large | unsupported | empty`, each with a localized message.
- Keep the original URL on the job.
- Do not store the uploaded import file unless the user saves the job.

## Common mistakes
- Fetching user-provided URLs without SSRF checks.
- Assuming extraction succeeded because HTTP 200 was returned (login walls return 200 too).
- Blocking the UI without a pending state.

## Validation checklist
- [ ] Unit tests for JSON-LD parsing, SSRF IP checks, login-wall detection
- [ ] Unsupported/oversized files rejected with a clear message
- [ ] Manual edit possible after every extraction path
