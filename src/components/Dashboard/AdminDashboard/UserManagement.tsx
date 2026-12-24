"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/types/user";

type ManagedRole = Exclude<Role, "admin">;
type ManagedUser = {
  id: string;
  email: string;
  username: string;
  role: ManagedRole;
  createdAt: string;
};

const roleOptions: { value: ManagedRole; label: string }[] = [
  { value: "normal_user", label: "Normal user" },
  { value: "student", label: "Student" },
  { value: "developer", label: "Developer" },
  { value: "social_media_manager", label: "Social media manager" },
];

export default function UserManagement() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadUsers() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/users");
      const result = (await response.json()) as { data?: ManagedUser[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load users");
      setUsers(result.data ?? []);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function updateRole(userId: string, role: ManagedRole) {
    setBusyUser(userId);
    setMessage("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update role");
      setUsers((current) => current.map((user) => user.id === userId ? { ...user, role } : user));
      setMessage("Role updated. The user should sign in again to refresh their dashboard.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not update role");
    } finally {
      setBusyUser(null);
    }
  }

  async function resetPassword(userId: string) {
    const password = passwords[userId] ?? "";
    if (password.length < 8) {
      setMessage("Temporary password must be at least 8 characters.");
      return;
    }
    setBusyUser(userId);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not reset password");
      setPasswords((current) => ({ ...current, [userId]: "" }));
      setMessage("Password reset. Share the temporary password with the user privately.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not reset password");
    } finally {
      setBusyUser(null);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">User access</h2>
        <p className="mt-1 text-sm text-gray-600">
          Assign roles here; no need to open MongoDB. The environment-configured admin account is protected and not listed.
        </p>
      </div>
      {message && <p role="status" className="rounded bg-blue-50 p-3 text-sm">{message}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading users...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-gray-500">No registered users yet.</p>
      ) : (
        <div className="space-y-4">
          {users.map((user) => (
            <article key={user.id} className="space-y-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-medium">{user.username}</h3>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>
                <select
                  aria-label={`Role for ${user.email}`}
                  value={user.role}
                  disabled={busyUser === user.id}
                  onChange={(event) => void updateRole(user.id, event.target.value as ManagedRole)}
                  className="rounded border p-2"
                >
                  {roleOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void resetPassword(user.id);
                }}
              >
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  value={passwords[user.id] ?? ""}
                  onChange={(event) => setPasswords((current) => ({
                    ...current,
                    [user.id]: event.target.value,
                  }))}
                  placeholder="Set temporary password"
                  aria-label={`New password for ${user.email}`}
                  className="min-w-60 flex-1 rounded border p-2"
                />
                <button
                  type="submit"
                  disabled={busyUser === user.id}
                  className="rounded border px-3 py-2 text-sm disabled:opacity-50"
                >
                  Reset password
                </button>
              </form>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
