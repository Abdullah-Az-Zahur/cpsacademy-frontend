"use client";

import { useEffect, useState } from "react";

type ResetRequest = {
  id: string;
  email: string;
  requestedAt: string;
};

export default function PasswordResetRequests() {
  const [requests, setRequests] = useState<ResetRequest[]>([]);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyRequest, setBusyRequest] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadRequests() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/password-reset-requests");
      const result = (await response.json()) as { data?: ResetRequest[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load reset requests");
      setRequests(result.data ?? []);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load reset requests");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRequests();
  }, []);

  async function resolveRequest(requestId: string) {
    const password = passwords[requestId] ?? "";
    if (password.length < 6) {
      setMessage("Temporary password must be at least 6 characters.");
      return;
    }
    setBusyRequest(requestId);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/password-reset-requests/${requestId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not reset password");
      setRequests((current) => current.filter((item) => item.id !== requestId));
      setPasswords((current) => ({ ...current, [requestId]: "" }));
      setMessage("Temporary password set. Share it privately with the account owner.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not reset password");
    } finally {
      setBusyRequest(null);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Password reset requests</h2>
        <p className="mt-1 text-sm text-gray-600">
          Set a temporary password, then give it to the account owner through a private channel.
        </p>
      </div>
      {message && <p role="status" className="rounded bg-blue-50 p-3 text-sm">{message}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-gray-500">No pending password reset requests.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <form
              key={request.id}
              onSubmit={(event) => {
                event.preventDefault();
                void resolveRequest(request.id);
              }}
              className="space-y-3 rounded-lg border p-4"
            >
              <div>
                <h3 className="font-medium">{request.email}</h3>
                <p className="text-xs text-gray-500">
                  Requested {new Date(request.requestedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  required
                  value={passwords[request.id] ?? ""}
                  onChange={(event) => setPasswords((current) => ({
                    ...current,
                    [request.id]: event.target.value,
                  }))}
                  placeholder="Temporary password (6+ characters)"
                  aria-label={`Temporary password for ${request.email}`}
                  className="min-w-60 flex-1 rounded border p-2"
                />
                <button
                  type="submit"
                  disabled={busyRequest === request.id}
                  className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  {busyRequest === request.id ? "Resetting..." : "Set temporary password"}
                </button>
              </div>
            </form>
          ))}
        </div>
      )}
    </section>
  );
}
