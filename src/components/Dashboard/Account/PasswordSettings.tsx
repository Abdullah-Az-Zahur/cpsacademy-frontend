"use client";

import { useState } from "react";

export default function PasswordSettings() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(result.error || "Could not change password");
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated successfully.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not change password");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-lg space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Change password</h2>
        <p className="mt-1 text-sm text-gray-600">Confirm your current password before choosing a new one.</p>
      </div>
      <form onSubmit={changePassword} className="space-y-3">
        <label className="grid gap-1 text-sm">
          Current password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="rounded border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          New password (at least 6 characters)
          <input
            type="password"
            autoComplete="new-password"
            minLength={6}
            maxLength={128}
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="rounded border p-2"
          />
        </label>
        <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
          {saving ? "Updating..." : "Update password"}
        </button>
      </form>
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>
  );
}
