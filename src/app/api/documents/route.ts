import { ApiError, jsonOk, requireUser, withApi } from "@/lib/http";

const SIGNED_URL_TTL_SECONDS = 60 * 5;

/**
 * GET /api/documents?path=<storage-path> — mint a short-lived signed URL.
 *
 * The `documents` bucket is private, so this is the only way to read an
 * uploaded file. Ownership is enforced twice: the path must start with the
 * caller's user id, and storage RLS independently rejects other users' objects.
 */
export const GET = withApi(async (request: Request) => {
  const { supabase, user } = await requireUser();

  const path = new URL(request.url).searchParams.get("path")?.trim() ?? "";

  if (!path) {
    throw new ApiError("bad_request", "A document path is required.");
  }
  if (path.includes("..") || path.startsWith("/")) {
    throw new ApiError("bad_request", "Invalid document path.");
  }
  if (!path.startsWith(`${user.id}/`)) {
    // Do not reveal whether the object exists.
    throw new ApiError("not_found", "Document not found.");
  }

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    throw new ApiError("not_found", "Document not found.");
  }

  return jsonOk({ url: data.signedUrl, expiresIn: SIGNED_URL_TTL_SECONDS });
});

/** DELETE /api/documents?path=<storage-path> — remove an uploaded file. */
export const DELETE = withApi(async (request: Request) => {
  const { supabase, user } = await requireUser();

  const path = new URL(request.url).searchParams.get("path")?.trim() ?? "";

  if (!path || path.includes("..") || !path.startsWith(`${user.id}/`)) {
    throw new ApiError("not_found", "Document not found.");
  }

  const { error } = await supabase.storage.from("documents").remove([path]);

  if (error) {
    throw new ApiError("upstream_error", `Could not delete the document: ${error.message}`);
  }

  return jsonOk({ path, deleted: true });
});
