"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ApplicationForm, {
  EMPTY_FORM,
  toFormValues,
  type ApplicationFormValues,
} from "@/components/ApplicationForm";
import {
  type ApplicationInput,
  deleteApplication,
  getApplicationById,
  updateApplication,
} from "@/lib/api";
import { ErrorState } from "@/components/States";
import { useToast } from "@/components/Toast";

export default function EditApplicationPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const id = typeof params.id === "string" ? params.id : "";

  const [values, setValues] = useState<ApplicationFormValues>(EMPTY_FORM);
  const [title, setTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) {
      setError("That application link is not valid.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const application = await getApplicationById(id);
      setValues(toFormValues(application));
      setTitle(`${application.role} at ${application.company}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this application."
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (input: ApplicationInput) => {
    const updated = await updateApplication(id, input);
    setValues(toFormValues(updated));
    setTitle(`${updated.role} at ${updated.company}`);
    toast("Changes saved.", "success");
    router.refresh();
  };

  const handleDelete = async () => {
    await deleteApplication(id);
    toast("Application deleted.", "success");
    router.push("/applications");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Edit application
          </p>
          <h1 className="font-display text-3xl font-semibold">
            {title || "Update details"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Every change is recorded in the activity timeline.
          </p>
        </div>
        <div className="flex gap-2">
          {id ? (
            <Link
              href={`/applications/${id}`}
              className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold"
            >
              View details
            </Link>
          ) : null}
          <Link
            href="/applications"
            className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold"
          >
            Back to list
          </Link>
        </div>
      </section>

      {error ? (
        <ErrorState message={error} onRetry={id ? load : undefined} isRetrying={isLoading} />
      ) : (
        <ApplicationForm
          initialValues={values}
          submitLabel="Save changes"
          onSubmit={handleSubmit}
          onDelete={handleDelete}
          isLoading={isLoading}
          cancelHref={`/applications/${id}`}
        />
      )}
    </div>
  );
}
