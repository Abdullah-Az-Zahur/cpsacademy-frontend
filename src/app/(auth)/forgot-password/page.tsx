"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not submit request");
      setMessage(result.message || "Your request was submitted.");
      setEmail("");
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <section className="w-full max-w-md space-y-5 rounded-xl border bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold">Forgot password?</h1>
          <p className="mt-2 text-sm text-gray-600">
            Submit your account email. An administrator will review the request and provide a temporary password.
          </p>
        </div>
        <form onSubmit={submitRequest} className="space-y-4">
          <label className="grid gap-1 text-sm">
            Account email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded border p-2"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Request password reset"}
          </button>
        </form>
        {message && <p role="status" className="rounded bg-green-50 p-3 text-sm">{message}</p>}
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <p className="text-sm text-gray-600">
          <Link href="/login" className="text-blue-700 underline">Back to sign in</Link>
        </p>
      </section>
    </main>
  );
}
