---
name: file-upload-storage
description: Secure file upload and Supabase Storage usage in JobTrack — CV versions, immutable CV snapshots, interview preparation documents, signed URLs. Use when handling any uploaded file.
---
# File Upload and Storage

## Purpose
Private, validated, immutable-where-required file storage.

## When to use
CV upload/download/delete, snapshot creation, interview attachments, import files.

## Required workflow
1. Receive the `File` in a server action (body limit 12 MB in `next.config.ts`).
2. `validateUpload(file, allowedKinds)` — size ≤ 10 MB and magic-byte detection (`%PDF`, `PK` + `word/` for DOCX, PNG/JPEG signatures).
3. Store at `<bucket>/<user_id>/<uuid>.<ext>` — buckets `cvs`, `cv-snapshots`, `interview-docs` are private; storage RLS allows only the owner's folder.
4. Snapshot: on associating a CV with a job, `createCvSnapshot()` copies the object to `cv-snapshots/<user_id>/<job_id>/<uuid>.<ext>`, computes SHA-256 and inserts an immutable `job_cv_snapshots` row.
5. Downloads/previews: `createSignedUrl(path, 120)`.

## Best practices
- Keep the original filename only as metadata (sanitised), never as the storage key.
- Delete the storage object when the DB row is deleted (in the same action, DB first, then storage; log orphan on failure).
- `cv-snapshots` objects are never overwritten (`upsert: false`).

## Common mistakes
- Trusting `file.type` from the browser.
- Public buckets or long-lived signed URLs.
- Deleting a CV version and breaking a historical application (snapshots are separate copies — keep it that way).

## Validation checklist
- [ ] Upload of a renamed .exe as .pdf is rejected
- [ ] Deleting a CV version leaves job snapshots downloadable
- [ ] Another user's path returns 403/empty
