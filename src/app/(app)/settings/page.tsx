"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      setEmail(user.email ?? "");
      setFullName((user.user_metadata?.full_name as string) ?? "");
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileMsg("");
    setProfileError("");
    setIsSavingProfile(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: fullName } });
    setIsSavingProfile(false);
    if (error) { setProfileError(error.message); return; }
    setProfileMsg("Profile saved.");
  };

  const handleUpdatePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMsg("");
    setPasswordError("");
    if (newPassword !== confirmPassword) { setPasswordError("Passwords do not match"); return; }
    if (newPassword.length < 8) { setPasswordError("Password must be at least 8 characters"); return; }
    setIsSavingPassword(true);
    // Re-authenticate then update (Supabase requires signed-in session)
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
    if (signInErr) { setPasswordError("Current password is incorrect"); setIsSavingPassword(false); return; }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsSavingPassword(false);
    if (error) { setPasswordError(error.message); return; }
    setPasswordMsg("Password updated.");
    setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Account</p>
        <h1 className="text-3xl font-semibold font-[var(--font-space-grotesk)]">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and security.</p>
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Profile</h2>
        <form className="mt-4 space-y-4" onSubmit={handleSaveProfile}>
          <label className="block text-sm font-medium">
            Full name
            <input
              className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input
              className="mt-2 w-full rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground"
              value={email}
              disabled
            />
            <span className="mt-2 block text-xs text-muted-foreground">Email cannot be changed here.</span>
          </label>
          {profileError ? <p className="rounded-2xl bg-[#fde7e5] px-4 py-3 text-sm text-[#9b2c2c]">{profileError}</p> : null}
          {profileMsg ? <p className="rounded-2xl bg-[#e1f4ea] px-4 py-3 text-sm text-[#1f6b4a]">{profileMsg}</p> : null}
          <button
            className="rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            disabled={isSavingProfile}
          >
            {isSavingProfile ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className="rounded-[26px] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Security</h2>
        <form className="mt-4 space-y-4" onSubmit={handleUpdatePassword}>
          <label className="block text-sm font-medium">
            Current password
            <input
              className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
              type="password"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            New password
            <input
              className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
              type="password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Confirm password
            <input
              className="mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm"
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </label>
          {passwordError ? <p className="rounded-2xl bg-[#fde7e5] px-4 py-3 text-sm text-[#9b2c2c]">{passwordError}</p> : null}
          {passwordMsg ? <p className="rounded-2xl bg-[#e1f4ea] px-4 py-3 text-sm text-[#1f6b4a]">{passwordMsg}</p> : null}
          <button
            className="rounded-2xl border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60"
            disabled={isSavingPassword}
          >
            {isSavingPassword ? "Updating..." : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}
