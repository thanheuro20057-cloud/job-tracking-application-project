export type Application = {
  id: string;
  company: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  dateApplied?: string;
  nextFollowUp?: string;
  notes?: string;
  jobUrl?: string;
  interviewDate?: string;
  interviewTime?: string;
  resumeUrl?: string;
  coverLetterUrl?: string;
};

export const getApplications = async (): Promise<Application[]> => {
  const response = await fetch("/api/applications", { cache: "no-store" });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to load applications");
  }
  const payload = await response.json();
  return payload.data as Application[];
};

export const getApplicationById = async (id: string): Promise<Application> => {
  const response = await fetch(`/api/applications/${id}`, { cache: "no-store" });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to load application");
  }
  const payload = await response.json();
  return payload.data as Application;
};

export const createApplication = async (data: {
  company: string;
  role: string;
  status?: string;
  dateApplied?: string;
  nextFollowUp?: string;
  notes?: string;
  jobUrl?: string;
  interviewDate?: string;
  interviewTime?: string;
  resumeUrl?: string;
  coverLetterUrl?: string;
}): Promise<Application> => {
  const response = await fetch("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to create application");
  }
  const payload = await response.json();
  return payload.data as Application;
};

export const updateApplication = async (
  id: string,
  data: Partial<Omit<Application, "id" | "createdAt">>
): Promise<Application> => {
  const response = await fetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to update application");
  }
  const payload = await response.json();
  return payload.data as Application;
};

export const deleteApplication = async (id: string): Promise<Application> => {
  const response = await fetch(`/api/applications/${id}`, { method: "DELETE" });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to delete application");
  }
  const payload = await response.json();
  return payload.data as Application;
};

export const uploadFile = async (file: File, type: "resume" | "cover_letter"): Promise<string> => {
  const form = new FormData();
  form.append("file", file);
  form.append("type", type);
  const response = await fetch("/api/upload", { method: "POST", body: form });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to upload file");
  }
  const payload = await response.json();
  return payload.url as string;
};
