"use client";

import { useEffect, useState } from "react";

type AccessRequest = {
  id: string;
  email: string;
  username: string;
  requestedRole: "developer" | "social_media_manager";
  requestedAt: string;
};

export default function AccessRequests() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRequest, setBusyRequest] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadRequests() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/access-requests");
      const result = (await response.json()) as { data?: AccessRequest[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load access requests");
      setRequests(result.data ?? []);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load access requests");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRequests();
  }, []);

  async function resolveRequest(requestId: string, action: "approve" | "reject") {
    setBusyRequest(requestId);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/access-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update access request");
      setRequests((current) => current.filter((request) => request.id !== requestId));
      setMessage(action === "approve" ? "Role approved. The user should sign in again to refresh access." : "Role request rejected.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not update access request");
    } finally {
      setBusyRequest(null);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Staff role requests</h2>
        <p className="mt-1 text-sm text-gray-600">
          New accounts stay normal users until you approve their requested role.
        </p>
      </div>
      {message && <p role="status" className="rounded bg-blue-50 p-3 text-sm">{message}</p>}
      {loading ? (
        <p className="text-sm text-gray-500">Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-gray-500">No pending staff role requests.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <article key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <h3 className="font-medium">{request.username}</h3>
                <p className="text-sm text-gray-600">{request.email}</p>
                <p className="text-sm">
                  Requested: {request.requestedRole === "developer" ? "Developer" : "Social Media Manager"}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(request.requestedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyRequest === request.id}
                  onClick={() => void resolveRequest(request.id, "approve")}
                  className="rounded bg-green-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busyRequest === request.id}
                  onClick={() => void resolveRequest(request.id, "reject")}
                  className="rounded border border-red-300 px-3 py-2 text-sm text-red-700 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
