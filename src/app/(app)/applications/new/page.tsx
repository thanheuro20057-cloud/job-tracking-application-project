"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createApplication, uploadFile } from "@/lib/api";

export default function AddApplicationPage() {
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("Applied");
<<<<<<< Updated upstream
=======
  const [dateApplied, setDateApplied] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [notes, setNotes] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverLetterFile, setCoverLetterFile] = useState<File | null>(null);
>>>>>>> Stashed changes
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
<<<<<<< Updated upstream
      await createApplication({ company, role, status });
=======
      let resumeUrl: string | undefined;
      let coverLetterUrl: string | undefined;
      if (resumeFile) resumeUrl = await uploadFile(resumeFile, "resume");
      if (coverLetterFile) coverLetterUrl = await uploadFile(coverLetterFile, "cover_letter");

      await createApplication({
        company, role, status, dateApplied, nextFollowUp, notes, jobUrl,
        interviewDate, interviewTime, resumeUrl, coverLetterUrl,
      });
>>>>>>> Stashed changes
      router.push("/applications");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Add application</h1>
        <p className="text-sm text-muted-foreground">Capture the details while they are fresh.</p>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
<<<<<<< Updated upstream
        <form
          id="add-application-form"
          className="space-y-6 rounded-[26px] border border-border bg-card p-6"
          onSubmit={handleSubmit}
        >
=======
        <form id="add-application-form" className="space-y-6 rounded-[26px] border border-border bg-card p-6" onSubmit={handleSubmit}>
>>>>>>> Stashed changes
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium">
              Company
              <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" placeholder="Nova Tech" value={company} onChange={(e) => setCompany(e.target.value)} required />
            </label>
            <label className="text-sm font-medium">
              Role
              <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" placeholder="Frontend Engineer" value={role} onChange={(e) => setRole(e.target.value)} required />
            </label>
            <label className="text-sm font-medium">
              Status
              <select className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option>Applied</option>
                <option>Interview</option>
                <option>Offer</option>
                <option>Rejected</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Date applied
<<<<<<< Updated upstream
              <input
                className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
                type="date"
              />
            </label>
            <label className="text-sm font-medium">
              Next follow-up
              <input
                className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
                type="date"
              />
=======
              <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" type="date" value={dateApplied} onChange={(e) => setDateApplied(e.target.value)} />
            </label>
            <label className="text-sm font-medium">
              Next follow-up
              <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" type="date" value={nextFollowUp} onChange={(e) => setNextFollowUp(e.target.value)} />
>>>>>>> Stashed changes
            </label>
          </div>

          <label className="text-sm font-medium">
            Notes
<<<<<<< Updated upstream
            <textarea
              className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
              rows={4}
              placeholder="What did you discuss? What is next?"
            />
=======
            <textarea className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" rows={4} placeholder="What did you discuss? What is next?" value={notes} onChange={(e) => setNotes(e.target.value)} />
>>>>>>> Stashed changes
          </label>

          <div className="space-y-4 border-t border-border pt-4">
            <h2 className="text-lg font-semibold">Link and interview</h2>
            <label className="text-sm font-medium">
              Job posting URL
<<<<<<< Updated upstream
              <input
                className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
                placeholder="https://company.com/jobs"
              />
=======
              <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" placeholder="https://company.com/jobs" value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} />
>>>>>>> Stashed changes
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">
                Interview date
<<<<<<< Updated upstream
                <input
                  className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
                  type="date"
                />
              </label>
              <label className="text-sm font-medium">
                Interview time
                <input
                  className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
                  type="time"
                />
=======
                <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" type="date" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
              </label>
              <label className="text-sm font-medium">
                Interview time
                <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm" type="time" value={interviewTime} onChange={(e) => setInterviewTime(e.target.value)} />
>>>>>>> Stashed changes
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-4">
            <h2 className="text-lg font-semibold">Documents</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">
                Resume
                <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-2 text-sm" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)} />
              </label>
              <label className="text-sm font-medium">
                Cover letter
                <input className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-2 text-sm" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCoverLetterFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-border bg-[#fde7e5] px-4 py-3 text-sm text-[#9b2c2c]">{error}</div>
          ) : null}
        </form>

        <div className="space-y-6 rounded-[26px] border border-border bg-card p-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Next steps</h2>
            <div className="rounded-2xl border border-border bg-secondary px-4 py-3 text-sm text-muted-foreground">
              Add follow-up and interview details on the left to keep your plan in one place.
            </div>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>1. Confirm recruiter contact</p>
              <p>2. Prepare interview notes</p>
              <p>3. Upload resume and cover letter</p>
            </div>
          </div>
          <button
            className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_24px_rgba(16,20,24,0.2)] disabled:opacity-60"
            type="submit"
            form="add-application-form"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save application"}
          </button>
        </div>
      </section>
    </div>
  );
}
