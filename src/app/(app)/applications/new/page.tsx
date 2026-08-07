"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import ApplicationForm, {
  EMPTY_FORM,
  type ApplicationFormValues,
} from "@/components/ApplicationForm";
import { createApplication, type ApplicationInput } from "@/lib/api";
import { todayISO } from "@/lib/format";
import { useToast } from "@/components/Toast";

export default function AddApplicationPage() {
  const router = useRouter();
  const { toast } = useToast();

  // Pre-fill today's date — the overwhelmingly common case.
  const initialValues: ApplicationFormValues = useMemo(
    () => ({ ...EMPTY_FORM, dateApplied: todayISO() }),
    []
  );

  const handleSubmit = async (values: ApplicationInput) => {
    const created = await createApplication(values);
    toast(`Added ${created.role} at ${created.company}.`, "success");
    router.push(`/applications/${created.id}`);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
          New application
        </p>
        <h1 className="font-display text-3xl font-semibold">Add application</h1>
        <p className="text-sm text-muted-foreground">
          Capture the details while they are fresh. Only company and role are required.
        </p>
      </section>

      <ApplicationForm
        initialValues={initialValues}
        submitLabel="Save application"
        onSubmit={handleSubmit}
        cancelHref="/applications"
      />
    </div>
  );
}
