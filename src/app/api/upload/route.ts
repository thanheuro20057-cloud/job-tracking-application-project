import { ApiError, jsonOk, requireUser, withApi } from "@/lib/http";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "text/plain": ["txt"],
};

const DOCUMENT_KINDS = new Set(["resume", "cover_letter"]);

/**
 * POST /api/upload — store a resume or cover letter in the private `documents`
 * bucket and return its storage path.
 *
 * Hardening vs. the previous version:
 *  - size and MIME/extension are validated (it accepted any file of any size),
 *  - the filename is generated, never taken from user input (path traversal),
 *  - `upsert` is off so one upload can't silently overwrite another,
 *  - the bucket is private and the response is a path, not a public URL, so
 *    documents are no longer readable by anyone who guesses the link.
 */
export const POST = withApi(async (request: Request) => {
  const { supabase, user } = await requireUser();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    throw new ApiError("bad_request", "Expected multipart form data.");
  }

  const file = formData.get("file");
  const type = String(formData.get("type") ?? "");

  if (!(file instanceof File)) {
    throw new ApiError("validation_failed", "A file is required.");
  }
  if (!DOCUMENT_KINDS.has(type)) {
    throw new ApiError("validation_failed", 'type must be "resume" or "cover_letter".');
  }
  if (file.size === 0) {
    throw new ApiError("validation_failed", "The file is empty.");
  }
  if (file.size > MAX_BYTES) {
    throw new ApiError(
      "validation_failed",
      `File is too large. Maximum size is ${MAX_BYTES / 1024 / 1024} MB.`
    );
  }

  const extension = (file.name.split(".").pop() ?? "").toLowerCase();
  const allowedExtensions = ALLOWED_TYPES[file.type];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    throw new ApiError(
      "validation_failed",
      "Unsupported file type. Upload a PDF, DOC, DOCX, or TXT file."
    );
  }

  // Path is fully server-generated: user id folder (matches the storage RLS
  // policy) + kind + timestamp + random suffix.
  const suffix = crypto.randomUUID().slice(0, 8);
  const path = `${user.id}/${type}_${Date.now()}_${suffix}.${extension}`;

  const { error } = await supabase.storage.from("documents").upload(path, file, {
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw new ApiError("upstream_error", `Upload failed: ${error.message}`);
  }

  return jsonOk({ path, name: file.name, size: file.size }, 201);
});
