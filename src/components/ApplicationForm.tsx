"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "@/lib/applications";
import {
  ApiRequestError,
  type Application,
  type ApplicationInput,
  getDocumentUrl,
  uploadFile,
} from "@/lib/api";
import { documentName, formatFileSize } from "@/lib/format";
import { useToast } from "@/components/Toast";

/**
 * One form powers both "add" and "edit".
 *
 * The edit page previously rendered its own copy of these fields with a Save
 * button that had no onClick handler at all — it was impossible to update an
 * application. Sharing the component means both pages stay in step and both get
 * validation, upload handling and dirty-state tracking.
 */

export type ApplicationFormValues = {
  company: string;
  role: string;
  status: ApplicationStatus;
  location: string;
  salary: string;
  source: string;
  dateApplied: string;
  nextFollowUp: string;
  interviewDate: string;
  interviewTime: string;
  jobUrl: string;
  contactName: string;
  contactEmail: string;
  notes: string;
  resumeUrl: string;
  coverLetterUrl: string;
};

export const EMPTY_FORM: ApplicationFormValues = {
  company: "",
  role: "",
  status: "Applied",
  location: "",
  salary: "",
  source: "",
  dateApplied: "",
  nextFollowUp: "",
  interviewDate: "",
  interviewTime: "",
  jobUrl: "",
  contactName: "",
  contactEmail: "",
  notes: "",
  resumeUrl: "",
  coverLetterUrl: "",
};

export function toFormValues(application: Application): ApplicationFormValues {
  return {
    company: application.company,
    role: application.role,
    status: application.status,
    location: application.location ?? "",
    salary: application.salary ?? "",
    source: application.source ?? "",
    dateApplied: application.dateApplied ?? "",
    nextFollowUp: application.nextFollowUp ?? "",
    interviewDate: application.interviewDate ?? "",
    interviewTime: application.interviewTime ?? "",
    jobUrl: application.jobUrl ?? "",
    contactName: application.contactName ?? "",
    contactEmail: application.contactEmail ?? "",
    notes: application.notes ?? "",
    resumeUrl: application.resumeUrl ?? "",
    coverLetterUrl: application.coverLetterUrl ?? "",
  };
}

const SOURCE_SUGGESTIONS = [
  "LinkedIn",
  "Company site",
  "Referral",
  "Recruiter",
  "Indeed",
  "Job board",
  "Networking",
];

const inputClass =
  "mt-2 w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm outline-none transition focus:border-foreground/40";

type Props = {
  initialValues?: ApplicationFormValues;
  submitLabel: string;
  onSubmit: (values: ApplicationInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  isLoading?: boolean;
  cancelHref: string;
};

export default function ApplicationForm({
  initialValues = EMPTY_FORM,
  submitLabel,
  onSubmit,
  onDelete,
  isLoading = false,
  cancelHref,
}: Props) {
  const { toast } = useToast();
  const [values, setValues] = useState<ApplicationFormValues>(initialValues);
  const [baseline, setBaseline] = useState<ApplicationFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ApplicationFormValues, string>>>({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState<"resume" | "cover_letter" | null>(null);

  // Re-seed once the async fetch on the edit page resolves.
  const [seeded, setSeeded] = useState(initialValues);
  if (seeded !== initialValues) {
    setSeeded(initialValues);
    setValues(initialValues);
    setBaseline(initialValues);
  }

  const isDirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(baseline),
    [values, baseline]
  );

  const set = <K extends keyof ApplicationFormValues>(
    key: K,
    value: ApplicationFormValues[K]
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = (): boolean => {
    const errors: Partial<Record<keyof ApplicationFormValues, string>> = {};

    if (!values.company.trim()) errors.company = "Company is required.";
    if (!values.role.trim()) errors.role = "Role is required.";

    if (values.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail)) {
      errors.contactEmail = "Enter a valid email address.";
    }

    if (values.jobUrl.trim()) {
      const candidate = /^https?:\/\//i.test(values.jobUrl)
        ? values.jobUrl
        : `https://${values.jobUrl}`;
      try {
        new URL(candidate);
      } catch {
        errors.jobUrl = "Enter a valid URL.";
      }
    }

    if (values.interviewTime && !values.interviewDate) {
      errors.interviewDate = "Add the interview date too.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");

    if (!validate()) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        company: values.company.trim(),
        role: values.role.trim(),
        status: values.status,
        location: values.location.trim(),
        salary: values.salary.trim(),
        source: values.source.trim(),
        dateApplied: values.dateApplied,
        nextFollowUp: values.nextFollowUp,
        interviewDate: values.interviewDate,
        interviewTime: values.interviewTime,
        jobUrl: values.jobUrl.trim(),
        contactName: values.contactName.trim(),
        contactEmail: values.contactEmail.trim(),
        notes: values.notes.trim(),
        resumeUrl: values.resumeUrl,
        coverLetterUrl: values.coverLetterUrl,
      });
      setBaseline(values);
    } catch (error) {
      setFormError(
        error instanceof ApiRequestError || error instanceof Error
          ? error.message
          : "Could not save the application."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpload = async (
    kind: "resume" | "cover_letter",
    file: File | null
  ) => {
    if (!file) return;
    setUploading(kind);
    try {
      const uploaded = await uploadFile(file, kind);
      set(
        kind === "resume" ? "resumeUrl" : "coverLetterUrl",
        uploaded.path
      );
      toast(`${file.name} (${formatFileSize(uploaded.size)}) uploaded.`, "success");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Upload failed.",
        "error"
      );
    } finally {
      setUploading(null);
    }
  };

  const openDocument = async (path: string) => {
    try {
      const { url } = await getDocumentUrl(path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not open the file.", "error");
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    const confirmed = window.confirm(
      `Delete the ${values.role || "application"} at ${values.company || "this company"}? This cannot be undone.`
    );
    if (!confirmed) return;

    setIsSaving(true);
    try {
      await onDelete();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not delete.");
      setIsSaving(false);
    }
  };

  const busy = isLoading || isSaving;

  return (
    <form className="grid gap-6 lg:grid-cols-[2fr_1fr]" onSubmit={handleSubmit} noValidate>
      <div className="space-y-6">
        <section className="space-y-4 rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">The role</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Company" error={fieldErrors.company} required>
              <input
                className={inputClass}
                placeholder="Nova Tech"
                value={values.company}
                onChange={(event) => set("company", event.target.value)}
                disabled={busy}
                autoComplete="organization"
              />
            </Field>
            <Field label="Role" error={fieldErrors.role} required>
              <input
                className={inputClass}
                placeholder="Frontend Engineer"
                value={values.role}
                onChange={(event) => set("role", event.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Status">
              <select
                className={inputClass}
                value={values.status}
                onChange={(event) => set("status", event.target.value as ApplicationStatus)}
                disabled={busy}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Location">
              <input
                className={inputClass}
                placeholder="Remote · Berlin"
                value={values.location}
                onChange={(event) => set("location", event.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Salary range">
              <input
                className={inputClass}
                placeholder="€60k – €75k"
                value={values.salary}
                onChange={(event) => set("salary", event.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Source" hint="Where you found the posting">
              <input
                className={inputClass}
                list="application-sources"
                placeholder="LinkedIn"
                value={values.source}
                onChange={(event) => set("source", event.target.value)}
                disabled={busy}
              />
              <datalist id="application-sources">
                {SOURCE_SUGGESTIONS.map((source) => (
                  <option key={source} value={source} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field label="Job posting URL" error={fieldErrors.jobUrl}>
            <input
              className={inputClass}
              placeholder="https://company.com/jobs/123"
              value={values.jobUrl}
              onChange={(event) => set("jobUrl", event.target.value)}
              disabled={busy}
              inputMode="url"
            />
          </Field>
        </section>

        <section className="space-y-4 rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Contact</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Contact name">
              <input
                className={inputClass}
                placeholder="Recruiter or hiring manager"
                value={values.contactName}
                onChange={(event) => set("contactName", event.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Contact email" error={fieldErrors.contactEmail}>
              <input
                className={inputClass}
                type="email"
                placeholder="name@company.com"
                value={values.contactEmail}
                onChange={(event) => set("contactEmail", event.target.value)}
                disabled={busy}
                autoComplete="off"
              />
            </Field>
          </div>
        </section>

        <section className="space-y-4 rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Notes</h2>
          <Field label="Notes" hint="What you discussed, what happens next">
            <textarea
              className={inputClass}
              rows={5}
              value={values.notes}
              onChange={(event) => set("notes", event.target.value)}
              disabled={busy}
              maxLength={2000}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">
              {values.notes.length}/2000
            </p>
          </Field>
        </section>

        <section className="space-y-4 rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Documents</h2>
          <p className="text-xs text-muted-foreground">
            PDF, DOC, DOCX or TXT, up to 5 MB. Files are private to your account.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <DocumentField
              label="Resume"
              value={values.resumeUrl}
              busy={busy || uploading === "resume"}
              uploading={uploading === "resume"}
              onSelect={(file) => handleUpload("resume", file)}
              onOpen={openDocument}
              onClear={() => set("resumeUrl", "")}
            />
            <DocumentField
              label="Cover letter"
              value={values.coverLetterUrl}
              busy={busy || uploading === "cover_letter"}
              uploading={uploading === "cover_letter"}
              onSelect={(file) => handleUpload("cover_letter", file)}
              onOpen={openDocument}
              onClear={() => set("coverLetterUrl", "")}
            />
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="space-y-4 rounded-card border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Dates</h2>
          <Field label="Date applied">
            <input
              className={inputClass}
              type="date"
              value={values.dateApplied}
              onChange={(event) => set("dateApplied", event.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label="Next follow-up">
            <input
              className={inputClass}
              type="date"
              value={values.nextFollowUp}
              onChange={(event) => set("nextFollowUp", event.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label="Interview date" error={fieldErrors.interviewDate}>
            <input
              className={inputClass}
              type="date"
              value={values.interviewDate}
              onChange={(event) => set("interviewDate", event.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label="Interview time">
            <input
              className={inputClass}
              type="time"
              value={values.interviewTime}
              onChange={(event) => set("interviewTime", event.target.value)}
              disabled={busy}
            />
          </Field>
        </section>

        <section className="space-y-3 rounded-card border border-border bg-card p-6">
          {formError ? (
            <p
              role="alert"
              className="rounded-2xl bg-status-rejected px-4 py-3 text-sm text-status-rejected-foreground"
            >
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy || (Boolean(onDelete) && !isDirty)}
            className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)] transition disabled:opacity-50"
          >
            {isSaving ? "Saving…" : onDelete && !isDirty ? "No changes" : submitLabel}
          </button>

          <Link
            href={cancelHref}
            className="block w-full rounded-2xl border border-border px-5 py-3 text-center text-sm font-semibold"
          >
            Cancel
          </Link>

          {onDelete ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className="w-full rounded-2xl border border-status-rejected-foreground/30 bg-status-rejected px-5 py-3 text-sm font-semibold text-status-rejected-foreground transition disabled:opacity-50"
            >
              Delete application
            </button>
          ) : null}
        </section>
      </aside>
    </form>
  );
}

function Field({
  label,
  hint,
  error,
  required = false,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium">
      <span>
        {label}
        {required ? <span className="text-status-rejected-foreground"> *</span> : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-normal text-status-rejected-foreground">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

function DocumentField({
  label,
  value,
  busy,
  uploading,
  onSelect,
  onOpen,
  onClear,
}: {
  label: string;
  value: string;
  busy: boolean;
  uploading: boolean;
  onSelect: (file: File | null) => void;
  onOpen: (path: string) => void;
  onClear: () => void;
}) {
  const isRemote = /^https?:\/\//i.test(value);

  return (
    <div className="text-sm font-medium">
      <span>{label}</span>
      {value ? (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-border bg-secondary px-4 py-3">
          <span className="truncate text-xs font-normal" title={documentName(value)}>
            {documentName(value)}
          </span>
          <span className="flex shrink-0 gap-2">
            {isRemote ? (
              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold"
              >
                Open
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(value)}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold"
              >
                Open
              </button>
            )}
            <button
              type="button"
              onClick={onClear}
              disabled={busy}
              className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold disabled:opacity-50"
            >
              Remove
            </button>
          </span>
        </div>
      ) : (
        <input
          className="mt-2 w-full rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-semibold"
          type="file"
          accept=".pdf,.doc,.docx,.txt"
          disabled={busy}
          onChange={(event) => onSelect(event.target.files?.[0] ?? null)}
        />
      )}
      {uploading ? (
        <span className="mt-1 block text-xs font-normal text-muted-foreground">
          Uploading…
        </span>
      ) : null}
    </div>
  );
}
